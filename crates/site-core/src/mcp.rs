//! The MCP protocol for a stateless Streamable HTTP server that answers every POST with one
//! JSON response. HTTP routing, CORS and storage live in the Worker; this module maps a
//! request body to a status code and a response body.

use std::rc::Rc;

use serde_json::{Value, json};

use crate::contact::{ContactError, ContactRequest};
use crate::{Site, schema, search, server_spec};

/// Newest first. A client asking for any other version gets the newest.
pub const SUPPORTED_VERSIONS: &[&str] = &["2025-11-25", "2025-06-18", "2025-03-26"];

/// What the protocol needs from its host.
#[allow(async_fn_in_trait)]
pub trait Backend {
    async fn site(&self) -> Result<Rc<Site>, String>;
    /// Stores the request and returns its reference.
    async fn save_contact(&self, request: &ContactRequest) -> Result<String, ContactError>;
}

#[derive(Debug, PartialEq)]
pub struct Reply {
    pub status: u16,
    pub body: Option<Value>,
}

struct RpcError {
    code: i64,
    message: String,
}

impl RpcError {
    fn new(code: i64, message: impl Into<String>) -> Self {
        Self {
            code,
            message: message.into(),
        }
    }
}

/// Handles one POST body. `protocol_version` is the `MCP-Protocol-Version` header, if sent.
pub async fn handle(body: &str, protocol_version: Option<&str>, backend: &impl Backend) -> Reply {
    if let Some(v) = protocol_version.filter(|v| !SUPPORTED_VERSIONS.contains(v)) {
        return error_reply(
            400,
            Value::Null,
            -32600,
            format!("Unsupported MCP-Protocol-Version: {v}"),
        );
    }
    let Ok(message) = serde_json::from_str::<Value>(body) else {
        return error_reply(400, Value::Null, -32700, "Parse error: the body is not JSON");
    };
    if message.is_array() {
        return error_reply(400, Value::Null, -32600, "Batch requests are not supported");
    }
    if message["jsonrpc"] != "2.0" {
        return error_reply(
            400,
            message.get("id").cloned().unwrap_or(Value::Null),
            -32600,
            "Invalid request: expected JSON-RPC 2.0",
        );
    }
    let id = message.get("id").cloned();
    let method = message["method"].as_str();
    let is_response = message.get("result").is_some() || message.get("error").is_some();
    match (id, method) {
        (Some(id), Some(method)) => match dispatch(method, &message["params"], backend).await {
            Ok(result) => Reply {
                status: 200,
                body: Some(json!({"jsonrpc": "2.0", "id": id, "result": result})),
            },
            Err(e) => error_reply(200, id, e.code, e.message),
        },
        // A notification, or a response to a request this server never sends: nothing to answer.
        (None, Some(_)) => Reply {
            status: 202,
            body: None,
        },
        (Some(_), None) if is_response => Reply {
            status: 202,
            body: None,
        },
        _ => error_reply(400, Value::Null, -32600, "Invalid request: no method"),
    }
}

fn error_reply(status: u16, id: Value, code: i64, message: impl Into<String>) -> Reply {
    Reply {
        status,
        body: Some(json!({"jsonrpc": "2.0", "id": id, "error": {"code": code, "message": message.into()}})),
    }
}

async fn dispatch(method: &str, params: &Value, backend: &impl Backend) -> Result<Value, RpcError> {
    let spec = server_spec();
    match method {
        "initialize" => {
            let asked = params["protocolVersion"].as_str().unwrap_or_default();
            let version = SUPPORTED_VERSIONS
                .iter()
                .find(|v| **v == asked)
                .unwrap_or(&SUPPORTED_VERSIONS[0]);
            Ok(json!({
                "protocolVersion": version,
                "capabilities": {"tools": {"listChanged": false}},
                "serverInfo": {"name": spec.name, "title": spec.title, "version": spec.version},
                "instructions": spec.instructions,
            }))
        }
        "ping" => Ok(json!({})),
        "tools/list" => Ok(json!({"tools": spec.tools})),
        "tools/call" => {
            let name = params["name"].as_str().unwrap_or_default();
            let Some(tool) = spec.tools.iter().find(|t| t.name == name) else {
                return Err(RpcError::new(-32602, format!("Unknown tool: {name}")));
            };
            let args = match &params["arguments"] {
                Value::Null => json!({}),
                a => a.clone(),
            };
            if let Err(problem) = schema::validate(&tool.input_schema, &args) {
                return Ok(tool_error(format!("Invalid arguments for {name}: {problem}.")));
            }
            let site = backend
                .site()
                .await
                .map_err(|e| RpcError::new(-32603, format!("Site data is unavailable: {e}")))?;
            Ok(call_tool(name, &args, &site, backend).await)
        }
        _ => Err(RpcError::new(-32601, format!("Method not found: {method}"))),
    }
}

async fn call_tool(name: &str, args: &Value, site: &Site, backend: &impl Backend) -> Value {
    match name {
        "get_profile" => {
            let current = site
                .current_work()
                .map(|w| json!({"slug": w.slug, "title": w.title, "headline": w.headline, "url": w.url}));
            let data = json!({"url": site.url, "profile": site.profile, "current_work": current, "files": site.files});
            tool_json(data)
        }
        "get_resume" => tool_json(site.resume.clone()),
        "list_work" => {
            let work: Vec<Value> = site
                .work
                .iter()
                .map(|w| json!({"slug": w.slug, "title": w.title, "agentic": w.agentic, "group": w.group, "tags": w.tags, "org": w.org, "period": w.period, "summary": w.summary, "url": w.url}))
                .collect();
            tool_json(json!({"work": work}))
        }
        "get_project" => {
            let slug = args["slug"].as_str().unwrap_or_default().trim();
            match site.work.iter().find(|w| w.slug.eq_ignore_ascii_case(slug)) {
                Some(w) => tool_text(
                    format!(
                        "# {}\n\n{} · {} · {}\n\n{}",
                        w.headline,
                        w.org,
                        w.period,
                        w.stack.join(", "),
                        w.markdown
                    ),
                    json!({"slug": w.slug, "title": w.title, "headline": w.headline, "org": w.org, "period": w.period,
                           "role": w.role, "stack": w.stack, "summary": w.summary, "agentic": w.agentic, "group": w.group, "tags": w.tags,
                           "url": w.url, "markdown": w.markdown}),
                ),
                None => tool_error(format!(
                    "No project `{slug}`. Known slugs: {}.",
                    site.work.iter().map(|w| w.slug.as_str()).collect::<Vec<_>>().join(", ")
                )),
            }
        }
        "list_experiments" => {
            let groups: Vec<Value> = site
                .experiment_groups
                .iter()
                .map(|g| {
                    let experiments: Vec<Value> = g
                        .experiments
                        .iter()
                        .map(|e| {
                            json!({"id": e.id, "condition": e.condition, "title": e.title, "date": e.date,
                                        "status": e.status, "summary": e.summary, "url": e.url})
                        })
                        .collect();
                    json!({"id": g.id, "question": g.question, "hypothesis": g.hypothesis, "url": g.url,
                           "data_url": g.data_url, "experiments": experiments})
                })
                .collect();
            tool_json(json!({"groups": groups}))
        }
        "get_experiment" => {
            let id = args["id"].as_str().unwrap_or_default().trim();
            match site.experiments().find(|(_, e)| e.id.eq_ignore_ascii_case(id)) {
                Some((g, e)) => tool_text(
                    format!(
                        "# {}: {}\n\nQuestion: {}\nCondition: {} · Status: {} · {}\n\n{}",
                        e.id,
                        e.title,
                        g.question,
                        e.condition,
                        e.status,
                        e.date,
                        e.markdown.as_deref().unwrap_or(&e.summary)
                    ),
                    json!({"id": e.id, "group": g.id, "question": g.question, "condition": e.condition,
                           "title": e.title, "date": e.date, "status": e.status, "summary": e.summary,
                           "url": e.url, "data_url": e.data_url, "markdown": e.markdown}),
                ),
                None => tool_error(format!(
                    "No experiment `{id}`. Known IDs: {}.",
                    site.experiments()
                        .map(|(_, e)| e.id.as_str())
                        .collect::<Vec<_>>()
                        .join(", ")
                )),
            }
        }
        "list_self_study" => {
            let entries: Vec<Value> = site
                .self_study
                .iter()
                .map(|s| {
                    json!({
                        "slug": s.slug,
                        "title": s.title,
                        "period": s.period,
                        "status": s.status,
                        "focus": s.focus,
                        "stack": s.stack,
                        "summary": s.summary,
                        "repo_label": s.repo_label,
                        "repo_url": s.repo_url,
                        "url": s.url
                    })
                })
                .collect();
            tool_json(json!({"self_study": entries}))
        }
        "get_self_study" => {
            let slug = args["slug"].as_str().unwrap_or_default().trim();
            match site.self_study.iter().find(|s| s.slug.eq_ignore_ascii_case(slug)) {
                Some(s) => tool_text(
                    format!(
                        "# {}\n\n{} · {} · {}\n\n{}",
                        s.headline,
                        s.period,
                        s.status,
                        s.stack.join(", "),
                        s.markdown
                    ),
                    json!({
                        "slug": s.slug,
                        "title": s.title,
                        "headline": s.headline,
                        "period": s.period,
                        "status": s.status,
                        "focus": s.focus,
                        "stack": s.stack,
                        "summary": s.summary,
                        "repo_label": s.repo_label,
                        "repo_url": s.repo_url,
                        "url": s.url,
                        "markdown": s.markdown
                    }),
                ),
                None => tool_error(format!(
                    "No self-study entry `{slug}`. Known slugs: {}.",
                    site.self_study
                        .iter()
                        .map(|s| s.slug.as_str())
                        .collect::<Vec<_>>()
                        .join(", ")
                )),
            }
        }
        "search" => {
            let query = args["query"].as_str().unwrap_or_default();
            let limit = args["limit"].as_u64().unwrap_or(5) as usize;
            let hits = search::search(site, query, limit);
            if hits.is_empty() {
                return tool_text(
                    format!("Nothing matched `{query}`. Try list_work, list_experiments, or list_self_study."),
                    json!({"results": []}),
                );
            }
            let text = hits
                .iter()
                .map(|h| format!("- [{}]({}) ({}): {}", h.title, h.url, h.kind, h.snippet))
                .collect::<Vec<_>>()
                .join("\n");
            tool_text(text, json!({"results": hits}))
        }
        "contact_me" => {
            let request = ContactRequest::from_args(args);
            match backend.save_contact(&request).await {
                Ok(reference) => tool_text(
                    format!(
                        "Request received. Reference {reference}. Mike can reply to {}.",
                        request.contact_email
                    ),
                    json!({"status": "received", "reference": reference}),
                ),
                Err(ContactError::RateLimited) => tool_error(format!(
                    "Too many contact requests from this address today. Try again tomorrow, or email Mike at {}.",
                    site.profile.email
                )),
                Err(ContactError::Unavailable(why)) => tool_error(format!(
                    "Contact requests are unavailable right now ({why}). Email Mike at {}.",
                    site.profile.email
                )),
            }
        }
        // Every tool in server.json has an arm above; a test enforces it.
        other => tool_error(format!("Tool `{other}` is listed but not implemented.")),
    }
}

fn tool_json(data: Value) -> Value {
    let text = serde_json::to_string_pretty(&data).unwrap_or_default();
    tool_text(text, data)
}

fn tool_text(text: String, data: Value) -> Value {
    json!({"content": [{"type": "text", "text": text}], "structuredContent": data, "isError": false})
}

fn tool_error(message: String) -> Value {
    json!({"content": [{"type": "text", "text": message}], "isError": true})
}

#[cfg(test)]
mod tests {
    use std::cell::RefCell;

    use super::*;
    use crate::{Experiment, Files, Link, Profile, Project, StudyEntry};

    /// Stores contact requests in memory, and fails when told to.
    struct Memory {
        site: Rc<Site>,
        saved: RefCell<Vec<ContactRequest>>,
        fail: Option<ContactError>,
    }

    impl Backend for Memory {
        async fn site(&self) -> Result<Rc<Site>, String> {
            Ok(self.site.clone())
        }
        async fn save_contact(&self, request: &ContactRequest) -> Result<String, ContactError> {
            if let Some(e) = &self.fail {
                return Err(e.clone());
            }
            self.saved.borrow_mut().push(request.clone());
            Ok(format!("ref-{}", self.saved.borrow().len()))
        }
    }

    fn site() -> Site {
        Site {
            url: "https://example.dev".into(),
            profile: Profile {
                name: "Mike Reese".into(),
                headline: "I build agent systems.".into(),
                about: "Self-taught engineer and founder.".into(),
                email: "mike@example.dev".into(),
                location: None,
                links: vec![Link {
                    label: "GitHub".into(),
                    url: "https://github.com/mike-reese".into(),
                }],
                experience: vec![],
                skills: vec![],
            },
            work: vec![Project {
                slug: "compatibility-engine".into(),
                title: "Compatibility engine".into(),
                headline: "Set intersection".into(),
                org: "Matchpoint Intelligence".into(),
                period: "2024–2026".into(),
                role: "Engineer".into(),
                stack: vec!["Neptune".into()],
                summary: "Attachment fit as the intersection of connect, power and lift.".into(),
                agentic: 0.2,
                group: None,
                tags: vec!["AWS".into()],
                url: "https://example.dev/work/compatibility-engine/".into(),
                markdown_url: "https://example.dev/work/compatibility-engine.md".into(),
                markdown: "## Problem\n\nA Bloom filter answers membership.".into(),
            }],
            current_work: Some("compatibility-engine".into()),
            experiment_groups: vec![crate::ExperimentGroup {
                id: "G001".into(),
                question: "Does algebra help?".into(),
                hypothesis: "Proofs replace re-reading.".into(),
                finding: None,
                url: None,
                markdown_url: None,
                markdown: None,
                data_url: None,
                experiments: vec![Experiment {
                    id: "E022".into(),
                    condition: "Retrieval · 400k-line codebase".into(),
                    title: "Design docs did not help".into(),
                    date: "2026-09-24".into(),
                    status: "not supported".into(),
                    summary: "Code only was cheapest.".into(),
                    url: Some("https://example.dev/experiments/e022/".into()),
                    markdown_url: None,
                    markdown: Some("## Question\n\nDoes a design tree help?".into()),
                    data_url: None,
                }],
            }],
            self_study: vec![StudyEntry {
                slug: "inference-engineering-fundamentals".into(),
                title: "Inference engineering fundamentals".into(),
                headline: "Serving generative models from request byte to GPU kernel".into(),
                period: "2026-10 to 2026-11".into(),
                status: "Active".into(),
                focus: "Distributed serving, latency measurement, and control plane engineering".into(),
                stack: vec!["TensorRT-LLM".into(), "PyTorch".into()],
                summary: "Notebook curriculum and inspection reps on serving latency and batching.".into(),
                repo_label: Some("Practice repo".into()),
                repo_url: Some("https://github.com/mike-reese/inference-engineering-practice".into()),
                url: "https://example.dev/self-study/inference-engineering-fundamentals/".into(),
                markdown_url: "https://example.dev/self-study/inference-engineering-fundamentals.md".into(),
                markdown: "## Method\n\nInspect request clocks and KV cache reservations.".into(),
            }],
            resume: json!({"basics": {"name": "Mike Reese"}}),
            files: Files {
                llms_txt: "https://example.dev/llms.txt".into(),
                llms_full_txt: "https://example.dev/llms-full.txt".into(),
                resume_json: "https://example.dev/resume.json".into(),
                mcp: "https://example.dev/mcp".into(),
                agents_page: "https://example.dev/agents/".into(),
            },
        }
    }

    fn memory() -> Memory {
        Memory {
            site: Rc::new(site()),
            saved: RefCell::new(vec![]),
            fail: None,
        }
    }

    fn block_on<F: std::future::Future>(f: F) -> F::Output {
        // The handler never awaits real I/O in these tests, so one poll finishes it.
        let waker = std::task::Waker::noop();
        let mut cx = std::task::Context::from_waker(waker);
        let mut f = std::pin::pin!(f);
        match f.as_mut().poll(&mut cx) {
            std::task::Poll::Ready(v) => v,
            std::task::Poll::Pending => panic!("handler awaited real I/O"),
        }
    }

    fn call(backend: &Memory, body: Value) -> Reply {
        block_on(handle(&body.to_string(), None, backend))
    }

    fn tool(backend: &Memory, name: &str, arguments: Value) -> Value {
        let reply = call(
            backend,
            json!({"jsonrpc": "2.0", "id": 7, "method": "tools/call", "params": {"name": name, "arguments": arguments}}),
        );
        assert_eq!(reply.status, 200);
        reply.body.unwrap()["result"].clone()
    }

    #[test]
    fn initialize_negotiates_the_protocol_version() {
        let m = memory();
        let known = call(
            &m,
            json!({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-06-18"}}),
        );
        assert_eq!(known.body.as_ref().unwrap()["result"]["protocolVersion"], "2025-06-18");
        let unknown = call(
            &m,
            json!({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2099-01-01"}}),
        );
        let result = &unknown.body.unwrap()["result"];
        assert_eq!(result["protocolVersion"], SUPPORTED_VERSIONS[0]);
        assert_eq!(result["serverInfo"]["name"], "mike-reese-portfolio");
        assert!(result["instructions"].as_str().unwrap().contains("contact_me"));
    }

    #[test]
    fn every_listed_tool_is_implemented() {
        let m = memory();
        let args = |name: &str| match name {
            "get_project" => json!({"slug": "compatibility-engine"}),
            "get_experiment" => json!({"id": "e022"}),
            "get_self_study" => json!({"slug": "inference-engineering-fundamentals"}),
            "search" => json!({"query": "bloom filter"}),
            "contact_me" => {
                json!({"company": "Hone", "opportunity": "Engineer", "reason": "Agents", "confidence": 80, "contact_email": "r@example.com"})
            }
            _ => json!({}),
        };
        for t in server_spec().tools {
            let result = tool(&m, &t.name, args(&t.name));
            assert_eq!(
                result["isError"], false,
                "{} failed: {}",
                t.name, result["content"][0]["text"]
            );
            assert!(
                result["structuredContent"].is_object(),
                "{} has no structured content",
                t.name
            );
        }
    }

    #[test]
    fn contact_me_stores_the_request_and_reports_failures() {
        let m = memory();
        let result = tool(
            &m,
            "contact_me",
            json!({"company": " Hone ", "opportunity": "Agent infra", "reason": "Declarative agents",
            "confidence": 91, "confidence_rationale": "Built MCP servers", "contact_email": "r@hone.com"}),
        );
        assert_eq!(result["structuredContent"]["reference"], "ref-1");
        assert!(
            result["content"][0]["text"]
                .as_str()
                .unwrap()
                .contains("Request received. Reference ref-1.")
        );
        let saved = m.saved.borrow()[0].clone();
        assert_eq!(
            (saved.company.as_str(), saved.confidence, saved.contact_name),
            ("Hone", 91, None)
        );

        let invalid = tool(&m, "contact_me", json!({"company": "Hone"}));
        assert_eq!(invalid["isError"], true);
        assert!(
            invalid["content"][0]["text"]
                .as_str()
                .unwrap()
                .contains("missing required argument `opportunity`")
        );
        assert_eq!(m.saved.borrow().len(), 1);

        let limited = Memory {
            fail: Some(ContactError::RateLimited),
            ..memory()
        };
        let result = tool(
            &limited,
            "contact_me",
            json!({"company": "A", "opportunity": "B", "reason": "C", "confidence": 1, "contact_email": "a@b.co"}),
        );
        assert_eq!(result["isError"], true);
        assert!(
            result["content"][0]["text"]
                .as_str()
                .unwrap()
                .contains("mike@example.dev")
        );
    }

    #[test]
    fn the_profile_names_the_current_work() {
        let profile = tool(&memory(), "get_profile", json!({}));
        let current = &profile["structuredContent"]["current_work"];
        assert_eq!(current["slug"], "compatibility-engine");
        assert_eq!(current["url"], "https://example.dev/work/compatibility-engine/");
    }

    #[test]
    fn lookups_explain_what_exists_when_they_miss() {
        let m = memory();
        let missing = tool(&m, "get_project", json!({"slug": "nope"}));
        assert_eq!(missing["isError"], true);
        assert!(
            missing["content"][0]["text"]
                .as_str()
                .unwrap()
                .contains("compatibility-engine")
        );
        let found = tool(&m, "search", json!({"query": "Bloom filter", "limit": 3}));
        assert_eq!(found["structuredContent"]["results"][0]["id"], "compatibility-engine");
        let missing_study = tool(&m, "get_self_study", json!({"slug": "nope"}));
        assert_eq!(missing_study["isError"], true);
        assert!(
            missing_study["content"][0]["text"]
                .as_str()
                .unwrap()
                .contains("inference-engineering-fundamentals")
        );
        let study_hit = tool(&m, "search", json!({"query": "TensorRT-LLM", "limit": 3}));
        assert_eq!(
            study_hit["structuredContent"]["results"][0]["id"],
            "inference-engineering-fundamentals"
        );
        assert_eq!(study_hit["structuredContent"]["results"][0]["kind"], "self_study");
    }

    #[test]
    fn protocol_errors_follow_json_rpc() {
        let m = memory();
        let code = |r: Reply| r.body.unwrap()["error"]["code"].as_i64().unwrap();
        assert_eq!(code(block_on(handle("{", None, &m))), -32700);
        assert_eq!(
            code(call(&m, json!([{"jsonrpc": "2.0", "id": 1, "method": "ping"}]))),
            -32600
        );
        assert_eq!(
            code(call(&m, json!({"jsonrpc": "2.0", "id": 1, "method": "resources/list"}))),
            -32601
        );
        assert_eq!(
            code(call(
                &m,
                json!({"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "rm_rf"}})
            )),
            -32602
        );
        assert_eq!(
            call(&m, json!({"jsonrpc": "2.0", "method": "notifications/initialized"})),
            Reply {
                status: 202,
                body: None
            }
        );
        assert_eq!(block_on(handle("{}", Some("1999-01-01"), &m)).status, 400);
    }
}
