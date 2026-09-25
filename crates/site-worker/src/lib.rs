//! The Cloudflare Worker. Static files are served straight from the assets binding; only
//! `/mcp` reaches this code. The protocol itself lives in `site_core::mcp`.

use std::cell::RefCell;
use std::rc::Rc;

use sha2::{Digest, Sha256};
use site_core::Site;
use site_core::contact::{ContactError, ContactRequest};
use site_core::mcp::{self, Backend};
use worker::wasm_bindgen::JsValue;
use worker::*;

/// Contact requests allowed per sender address in any 24 hours.
const DAILY_CONTACT_LIMIT: u32 = 5;

thread_local! {
    /// `data/site.json`, parsed once per isolate.
    static SITE: RefCell<Option<Rc<Site>>> = const { RefCell::new(None) };
}

#[event(fetch)]
async fn fetch(req: Request, env: Env, _ctx: Context) -> Result<Response> {
    if req.path() != "/mcp" {
        return env.assets("ASSETS")?.fetch_request(req).await;
    }
    // The server is public and holds no credentials, so any origin may call it.
    let response = match req.method() {
        Method::Options => Response::empty()?.with_status(204),
        Method::Post => post(req, env).await?,
        Method::Get if accepts_event_stream(&req)? => {
            let mut r = Response::error(
                "This server answers each POST with JSON and offers no event stream.",
                405,
            )?;
            r.headers_mut().set("Allow", "POST, OPTIONS")?;
            r
        }
        // A person who opens the endpoint in a browser gets the instructions page.
        Method::Get => {
            let mut r = Response::empty()?.with_status(302);
            r.headers_mut().set("Location", "/agents/")?;
            r
        }
        _ => Response::error("Use POST.", 405)?,
    };
    cors(response)
}

async fn post(mut req: Request, env: Env) -> Result<Response> {
    let headers = req.headers();
    let version = headers.get("MCP-Protocol-Version")?;
    let backend = WorkerBackend {
        env,
        origin: req.url()?.origin().ascii_serialization(),
        sender: headers.get("CF-Connecting-IP")?.unwrap_or_else(|| "unknown".into()),
        user_agent: headers.get("User-Agent")?,
    };
    let body = req.text().await?;
    let reply = mcp::handle(&body, version.as_deref(), &backend).await;
    let response = match reply.body {
        Some(json) => Response::from_json(&json)?,
        None => Response::empty()?,
    };
    Ok(response.with_status(reply.status))
}

fn accepts_event_stream(req: &Request) -> Result<bool> {
    Ok(req
        .headers()
        .get("Accept")?
        .is_some_and(|a| a.contains("text/event-stream")))
}

fn cors(mut response: Response) -> Result<Response> {
    let h = response.headers_mut();
    h.set("Access-Control-Allow-Origin", "*")?;
    h.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")?;
    h.set(
        "Access-Control-Allow-Headers",
        "Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id, Last-Event-ID",
    )?;
    h.set("Access-Control-Max-Age", "86400")?;
    Ok(response)
}

struct WorkerBackend {
    env: Env,
    origin: String,
    sender: String,
    user_agent: Option<String>,
}

impl Backend for WorkerBackend {
    async fn site(&self) -> std::result::Result<Rc<Site>, String> {
        if let Some(site) = SITE.with(|s| s.borrow().clone()) {
            return Ok(site);
        }
        let assets = self.env.assets("ASSETS").map_err(|e| e.to_string())?;
        let mut response = assets
            .fetch(format!("{}/data/site.json", self.origin), None)
            .await
            .map_err(|e| e.to_string())?;
        if response.status_code() != 200 {
            return Err(format!("data/site.json returned HTTP {}", response.status_code()));
        }
        let site = Rc::new(response.json::<Site>().await.map_err(|e| e.to_string())?);
        SITE.with(|s| *s.borrow_mut() = Some(site.clone()));
        Ok(site)
    }

    async fn save_contact(&self, r: &ContactRequest) -> std::result::Result<String, ContactError> {
        let failed = |e: worker::Error| ContactError::Unavailable(e.to_string());
        let salt = self
            .env
            .secret("CONTACT_SALT")
            .map_err(|_| ContactError::Unavailable("the CONTACT_SALT secret is not set".into()))?
            .to_string();
        let db = self.env.d1("DB").map_err(failed)?;
        let sender = Sha256::digest(format!("{salt}:{}", self.sender))
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect::<String>();

        let recent: Option<u32> = db
            .prepare("SELECT COUNT(*) AS n FROM contact_requests WHERE ip_hash = ?1 AND created_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 day')")
            .bind(&[sender.as_str().into()])
            .map_err(failed)?
            .first(Some("n"))
            .await
            .map_err(failed)?;
        if recent.unwrap_or(0) >= DAILY_CONTACT_LIMIT {
            return Err(ContactError::RateLimited);
        }

        let text = |s: &Option<String>| s.as_deref().map(JsValue::from_str).unwrap_or(JsValue::NULL);
        let id: Option<String> = db
            .prepare(
                "INSERT INTO contact_requests (id, created_at, company, opportunity, reason, confidence, confidence_rationale, \
                 contact_email, contact_name, user_agent, ip_hash) \
                 VALUES (lower(hex(randomblob(8))), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9) \
                 RETURNING id",
            )
            .bind(&[
                r.company.as_str().into(),
                r.opportunity.as_str().into(),
                r.reason.as_str().into(),
                JsValue::from_f64(r.confidence.into()),
                text(&r.confidence_rationale),
                r.contact_email.as_str().into(),
                text(&r.contact_name),
                text(&self.user_agent),
                sender.as_str().into(),
            ])
            .map_err(failed)?
            .first(Some("id"))
            .await
            .map_err(failed)?;
        id.ok_or_else(|| ContactError::Unavailable("the insert returned no id".into()))
    }
}
