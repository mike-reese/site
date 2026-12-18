//! Builds the site into `dist/`.
//!
//!     site-build build [--release] [--url URL] [--noindex] [--root DIR] [--out DIR]
//!     site-build dev [--port PORT] [--root DIR]
//!
//! `--release` refuses to build while any `[[confirm: ...]]` draft marker remains.
//! `--url` replaces `site.url` from `content/profile.toml`, for local and preview builds.
//! `--noindex` asks search engines not to index the build.

mod article;
mod content;
mod course;
mod dev;
mod findings;
mod markup;
mod outputs;
mod presentation;
mod release;

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

use anyhow::{Context, Result, bail};
use minijinja::{Environment, Value as Jv, path_loader};
use serde_json::{Value, json};
use site_core::{Experiment, ExperimentGroup, Files, Project, Site, StudyEntry, Track, server_spec};

use crate::content::Content;

fn main() -> Result<()> {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let flag = |name: &str| {
        args.iter()
            .position(|a| a == name)
            .and_then(|i| args.get(i + 1))
            .map(PathBuf::from)
    };
    let root = flag("--root").unwrap_or_else(|| PathBuf::from("."));
    let has = |name: &str| args.iter().any(|a| a == name);
    match args.first().map(String::as_str) {
        Some("build") => {
            let out = flag("--out").unwrap_or_else(|| root.join("dist"));
            let options = Options {
                release: has("--release"),
                url: flag("--url").map(|u| u.to_string_lossy().to_string()),
                noindex: has("--noindex"),
            };
            println!("{}", build(&root, &out, &options)?);
            Ok(())
        }
        Some("dev") => {
            let port = flag("--port")
                .map(|p| p.to_string_lossy().parse())
                .transpose()?
                .unwrap_or(8787);
            dev::run(&root, port)
        }
        _ => bail!(
            "usage: site-build build [--release] [--url URL] [--noindex] [--root DIR] [--out DIR]\n       site-build dev [--port PORT] [--root DIR]"
        ),
    }
}

pub struct Options {
    /// Refuse to build while draft markers remain.
    pub release: bool,
    /// The site's address, instead of `site.url` in `content/profile.toml`.
    pub url: Option<String>,
    /// Ask search engines not to index this build.
    pub noindex: bool,
}

/// Builds everything into `out` and returns a one-line report.
pub fn build(root: &Path, out: &Path, options: &Options) -> Result<String> {
    let content = content::load(root)?;
    if options.release && !content.drafts.is_empty() {
        bail!(
            "{} draft values still need confirming:\n  {}",
            content.drafts.len(),
            content.drafts.join("\n  ")
        );
    }
    let base = options
        .url
        .clone()
        .unwrap_or_else(|| markup::unmark(&content.profile.site.url))
        .trim_end_matches('/')
        .to_string();
    let spec = server_spec();
    let (site, bodies) = assemble(root, &content, &base)?;

    clear_dir(out)?;
    let mut env = Environment::new();
    env.set_loader(path_loader(root.join("templates")));
    env.add_filter("c", |s: String| Jv::from_safe_string(markup::mark_html(&s)));
    env.add_filter("u", |s: String| markup::unmark(&s));
    env.add_filter("slug", |s: String| {
        s.to_lowercase().split_whitespace().collect::<Vec<_>>().join("-")
    });
    let common = json!({"profile": site.profile, "files": site.files, "base": site.url, "tools": spec.tools,
        "instructions": spec.instructions, "noindex": options.noindex});
    let page = |extra: Value| -> Value {
        let mut ctx = common.clone();
        for (k, v) in extra.as_object().unwrap() {
            ctx[k] = v.clone();
        }
        ctx
    };
    let render = |name: &str, ctx: Value| -> Result<String> { Ok(env.get_template(name)?.render(ctx)?) };
    let write = |path: &str, text: &str| -> Result<()> {
        let target = out.join(path);
        std::fs::create_dir_all(target.parent().unwrap())?;
        let rendered;
        let text = if path.ends_with(".html") {
            rendered = presentation::page(path, text, root, &env).with_context(|| format!("rendering {path}"))?;
            &rendered
        } else {
            text
        };
        std::fs::write(&target, text).with_context(|| format!("writing {}", target.display()))
    };
    let person = outputs::person(&site);
    let mut sitemap = vec![format!("{base}/"), site.files.agents_page.clone()];
    let describe = markup::unmark(&site.profile.headline);

    write(
        "index.html",
        &render(
            "home.html",
            page(json!({
                "title": site.profile.name, "description": describe, "canonical": format!("{base}/"),
                "markdown_url": format!("{base}/index.md"), "og_type": "profile",
                "work": site.work,
                "current": site.current_work(),
                "experiment_groups": site.experiment_groups,
                "self_study": site.self_study,
                // Only tags that some project uses become filters; a row with none is dropped.
                "work_filters": content.profile.work.filters.iter().filter_map(|row| {
                    let tags: Vec<&String> = row.tags.iter().filter(|t| site.work.iter().any(|w| w.tags.contains(t))).collect();
                    (!tags.is_empty()).then(|| json!({"name": row.name, "tags": tags}))
                }).collect::<Vec<_>>(),
                "jsonld": outputs::jsonld(json!({"@type": "ProfilePage", "mainEntity": person})),
            })),
        )?,
    )?;
    let llms = outputs::llms_txt(&site, &spec);
    write("index.md", &llms)?;
    write("llms.txt", &llms)?;
    let track_overrides: BTreeMap<String, BTreeMap<String, String>> = content
        .tracks
        .iter()
        .map(|t| (t.slug.clone(), t.meta.lead_project_summaries.clone()))
        .collect();
    write("llms-full.txt", &outputs::llms_full(&site, &spec, &track_overrides))?;

    for (i, (w, html)) in site.work.iter().zip(&bodies.work).enumerate() {
        let meta = format!("{} · {} · {}", w.org, w.period, w.stack.join(", "));
        // Next project in display order.
        let next = site.work.get(i + 1).map(|x| json!({"title": x.title, "url": x.url}));
        write(
            &format!("work/{}/index.html", w.slug),
            &render(
                "page.html",
                page(json!({
                    "title": format!("{} — {}", w.title, site.profile.name), "description": markup::unmark(&w.summary),
                    "canonical": w.url, "markdown_url": w.markdown_url, "og_type": "article",
                    "crumb": "Work", "crumb_url": "/#work", "heading": w.headline, "meta": meta, "role": w.role,
                    "slug": w.slug, "body": html, "next": next,
                    "jsonld": outputs::jsonld(json!({"@type": "CreativeWork", "name": w.title, "headline": w.headline,
                        "description": markup::unmark(&w.summary), "url": w.url, "author": person, "keywords": w.stack.join(", "),
                        "temporalCoverage": w.period})),
                })),
            )?,
        )?;
        write(
            &format!("work/{}.md", w.slug),
            &format!(
                "# {}\n\n{} · Role: {}\n\n{}\n",
                w.headline,
                meta,
                markup::unmark(&w.role),
                w.markdown
            ),
        )?;
        sitemap.push(w.url.clone());
    }

    for (g, html) in site.experiment_groups.iter().zip(&bodies.groups) {
        let (Some(url), Some(html)) = (&g.url, html) else {
            continue;
        };
        let key = g.id.to_lowercase();
        // A group with a finding is titled by it, and its question follows.
        let (heading, meta) = match &g.finding {
            Some(f) => (f.as_str(), format!("Question: {}", g.question)),
            None => (g.question.as_str(), format!("Hypothesis: {}", g.hypothesis)),
        };
        let mut report = json!({"@type": "Report", "name": format!("{}: {}", g.id, heading), "headline": heading,
            "description": g.hypothesis, "url": url, "author": person});
        if let Some(data) = &g.data_url {
            report["isBasedOn"] = json!({"@type": "Dataset", "name": format!("{} findings", g.id), "contentUrl": data, "encodingFormat": "application/json"});
        }
        write(
            &format!("experiments/{key}/index.html"),
            &render(
                "page.html",
                page(json!({
                    "title": format!("{}: {}", g.id, heading), "description": g.hypothesis, "canonical": url,
                    "markdown_url": g.markdown_url, "og_type": "article", "crumb": format!("Experiments / {}", g.id),
                    "crumb_url": "/#experiments", "heading": heading, "meta": meta, "kind": "experiment",
                    "body": html, "jsonld": outputs::jsonld(report),
                })),
            )?,
        )?;
        write(
            &format!("experiments/{key}.md"),
            &format!(
                "# {}: {heading}\n\n{meta}\n\n{}\n",
                g.id,
                g.markdown.as_deref().unwrap_or_default()
            ),
        )?;
        sitemap.push(url.clone());
    }

    for ((g, e), html) in site.experiments().zip(&bodies.experiments) {
        let (Some(url), Some(html)) = (&e.url, html) else {
            continue;
        };
        let group_path = g
            .url
            .as_ref()
            .map(|_| format!("/experiments/{}/", g.id.to_lowercase()))
            .unwrap_or_else(|| "/#experiments".to_string());
        let mut report = json!({"@type": "Report", "name": format!("{}: {}", e.id, e.title), "headline": e.title,
            "description": e.summary, "datePublished": e.date, "url": url, "author": person});
        if let Some(data) = &e.data_url {
            report["isBasedOn"] = json!({"@type": "Dataset", "name": format!("{} findings", g.id), "contentUrl": data, "encodingFormat": "application/json"});
        }
        write(
            &format!("experiments/{}/index.html", e.id.to_lowercase()),
            &render(
                "page.html",
                page(json!({
                    "title": format!("{}: {}", e.id, e.title), "description": e.summary, "canonical": url,
                    "markdown_url": e.markdown_url, "og_type": "article", "crumb": format!("Experiments / {} / {} · {}", g.id, e.id, e.date),
                    "crumb_url": group_path, "heading": e.title, "meta": format!("{} · Result: {}", e.condition, e.status), "body": html, "kind": "experiment",
                    "context": g.question, "context_url": group_path,
                    "jsonld": outputs::jsonld(report),
                })),
            )?,
        )?;
        write(
            &format!("experiments/{}.md", e.id.to_lowercase()),
            &format!(
                "# {}: {}\n\nCondition: {} · Result: {} · {}\n\n{}\n",
                e.id,
                e.title,
                e.condition,
                e.status,
                e.date,
                e.markdown.as_deref().unwrap_or_default()
            ),
        )?;
        sitemap.push(url.clone());
    }

    for (i, (s, html)) in site.self_study.iter().zip(&bodies.self_study).enumerate() {
        let meta = format!("{} · {} · {}", s.period, s.status, s.stack.join(", "));
        let next = site
            .self_study
            .get(i + 1)
            .map(|x| json!({"title": x.title, "url": x.url}));
        let mut work_ld = json!({
            "@type": "CreativeWork",
            "name": s.title,
            "headline": s.headline,
            "description": markup::unmark(&s.summary),
            "url": s.url,
            "author": person,
            "keywords": s.stack.join(", "),
            "temporalCoverage": s.period,
        });
        if let Some(repo_url) = &s.repo_url {
            work_ld["sameAs"] = json!(markup::unmark(repo_url));
        }
        write(
            &format!("self-study/{}/index.html", s.slug),
            &render(
                "page.html",
                page(json!({
                    "title": format!("{} — {}", s.title, site.profile.name),
                    "description": markup::unmark(&s.summary),
                    "canonical": s.url,
                    "markdown_url": s.markdown_url,
                    "og_type": "article",
                    "crumb": "Self-study",
                    "crumb_url": "/#self-study",
                    "heading": s.headline,
                    "meta": meta,
                    "role": s.focus,
                    "body": html,
                    "next": next,
                    "jsonld": outputs::jsonld(work_ld),
                })),
            )?,
        )?;
        let repo_line = match (&s.repo_label, &s.repo_url) {
            (Some(label), Some(url)) => format!(" · {label}: {}", markup::unmark(url)),
            _ => String::new(),
        };
        write(
            &format!("self-study/{}.md", s.slug),
            &format!(
                "# {}\n\n{} · Focus: {}{repo_line}\n\n{}\n",
                s.headline, meta, s.focus, s.markdown
            ),
        )?;
        sitemap.push(s.url.clone());
    }

    let all_tracks: Vec<Value> = site
        .tracks
        .iter()
        .map(|t| {
            json!({
                "slug": t.slug,
                "short_label": track_short_label(&t.slug),
                "title": t.title,
                "url": t.url,
            })
        })
        .collect();
    for (t, raw) in site.tracks.iter().zip(&content.tracks) {
        let lead_projects: Vec<Value> = t
            .lead_projects
            .iter()
            .filter_map(|slug| site.work.iter().find(|w| &w.slug == slug))
            .map(|w| {
                let summary = raw
                    .meta
                    .lead_project_summaries
                    .get(&w.slug)
                    .map(String::as_str)
                    .unwrap_or(&w.summary);
                json!({
                    "slug": w.slug,
                    "title": w.title,
                    "headline": w.headline,
                    "org": w.org,
                    "period": w.period,
                    "summary": summary,
                    "stack": w.stack,
                    "url": w.url,
                })
            })
            .collect();
        let lead_demos: Vec<Value> = t.lead_demos.iter().map(|url| demo_card(url)).collect();
        let track_ld = json!({
            "@type": "CollectionPage",
            "name": t.title,
            "headline": t.headline,
            "description": markup::unmark(&t.summary),
            "url": t.url,
            "about": person,
        });
        write(
            &format!("tracks/{}/index.html", t.slug),
            &render(
                "track.html",
                page(json!({
                    "title": format!("{} | {}", t.title, site.profile.name),
                    "description": markup::unmark(&t.summary),
                    "canonical": t.url,
                    "markdown_url": t.markdown_url,
                    "og_type": "website",
                    "track": t,
                    "all_tracks": all_tracks,
                    "lead_projects": lead_projects,
                    "lead_demos": lead_demos,
                    "jsonld": outputs::jsonld(track_ld),
                })),
            )?,
        )?;
        write(
            &format!("tracks/{}.md", t.slug),
            &outputs::track_markdown(&site, t, &raw.meta.lead_project_summaries),
        )?;
        sitemap.push(t.url.clone());
    }

    let method_url = format!("{base}/methodology/");
    write(
        "methodology/index.html",
        &render(
            "methodology.html",
            page(json!({
                "title": "How I tested this site and résumé | Mike Reese",
                "description": "What hiring managers remembered, how I changed a line on my résumé and how I plan to measure whether the change helped.",
                "canonical": method_url,
                "og_type": "article",
                "jsonld": outputs::jsonld(json!({"@type":"Article","headline":"How I tested this site and résumé","author":person,"url":method_url})),
            })),
        )?,
    )?;
    sitemap.push(method_url);

    write(
        "agents/index.html",
        &render(
            "agents.html",
            page(json!({
                "title": format!("For AI agents — {}", site.profile.name),
                "description": "Connect an AI assistant to Mike Reese's portfolio over MCP, or read it as llms.txt and JSON.",
                "canonical": site.files.agents_page, "og_type": "website",
                "signatures": spec.tools.iter().map(|t| t.signature()).collect::<Vec<_>>(),
                "jsonld": outputs::jsonld(json!({"@type": "WebPage", "name": "For AI agents", "url": site.files.agents_page, "about": person})),
            })),
        )?,
    )?;
    write(
        "404.html",
        &render(
            "404.html",
            page(
                json!({"title": format!("Not found — {}", site.profile.name), "description": describe,
        "canonical": format!("{base}/"), "og_type": "website", "jsonld": outputs::jsonld(json!({"@type": "WebPage", "name": "Not found"}))}),
            ),
        )?,
    )?;

    write("resume.json", &(serde_json::to_string_pretty(&site.resume)? + "\n"))?;
    write("data/site.json", &serde_json::to_string(&site)?)?;
    write("robots.txt", &outputs::robots(&site, options.noindex))?;
    copy_dir(&root.join("static"), &out.join("static"))?;
    std::fs::copy(root.join("static/favicon.ico"), out.join("favicon.ico"))?;
    copy_dir(&root.join("data/experiments"), &out.join("data/experiments"))?;
    let demos_dir = root.join("demos");
    if demos_dir.is_dir() {
        copy_dir(&demos_dir, &out.join("demos"))?;
        if demos_dir.join("ccv/index.html").is_file() {
            write(
                "_headers",
                "/demos/ccv/\n  Cache-Control: public, max-age=0, must-revalidate, no-transform\n",
            )?;
        }
        let mut demo_slugs: Vec<String> = std::fs::read_dir(&demos_dir)?
            .filter_map(|e| e.ok())
            .filter_map(|entry| {
                let path = entry.path();
                if path.is_dir() && path.join("index.html").is_file() {
                    entry.file_name().into_string().ok()
                } else {
                    None
                }
            })
            .collect();
        demo_slugs.sort();
        for slug in demo_slugs {
            let file = out.join("demos").join(&slug).join("index.html");
            let source = std::fs::read_to_string(&file)?;
            let demo =
                presentation::demo(&source, &slug, &env, &common).with_context(|| format!("rendering demo {slug}"))?;
            std::fs::write(&file, demo)?;
            sitemap.push(format!("{base}/demos/{slug}/"));
        }
    }
    write("sitemap.xml", &outputs::sitemap(&sitemap))?;
    let manifest = release::write(out, &base, &sitemap)?;

    let drafts = if content.drafts.is_empty() {
        String::from("no drafts")
    } else {
        format!("{} draft values to confirm before --release", content.drafts.len())
    };
    Ok(format!(
        "built {} pages into {} ({drafts}), release manifest {}",
        sitemap.len(),
        out.display(),
        manifest.display()
    ))
}

struct Bodies {
    work: Vec<String>,
    experiments: Vec<Option<String>>,
    groups: Vec<Option<String>>,
    self_study: Vec<String>,
}

/// Builds the `Site` that `data/site.json` and the MCP server share, plus each page's HTML body.
fn assemble(root: &Path, content: &Content, base: &str) -> Result<(Site, Bodies)> {
    let files = Files {
        llms_txt: format!("{base}/llms.txt"),
        llms_full_txt: format!("{base}/llms-full.txt"),
        resume_json: format!("{base}/resume.json"),
        mcp: format!("{base}/mcp"),
        agents_page: format!("{base}/agents/"),
    };
    let mut work = Vec::new();
    let mut work_html = Vec::new();
    for p in &content.work {
        let m = &p.meta;
        work_html.push(markup::markdown_to_html(&p.body));
        work.push(Project {
            slug: p.slug.clone(),
            title: m.title.clone(),
            headline: m.headline.clone(),
            org: m.org.clone(),
            period: m.period.clone(),
            role: m.role.clone(),
            stack: m.stack.clone(),
            summary: m.summary.clone(),
            agentic: m.agentic,
            group: m.group.clone(),
            tags: m.tags.clone(),
            url: format!("{base}/work/{}/", p.slug),
            markdown_url: format!("{base}/work/{}.md", p.slug),
            markdown: markup::absolutize(&p.body, base),
        });
    }

    let mut experiment_groups = Vec::new();
    let mut experiment_html = Vec::new();
    let mut group_html = Vec::new();
    for g in &content.experiment_groups {
        let dir = format!("content/experiments/{}", g.id);
        let findings = g
            .data
            .as_ref()
            .map(|path| findings::load(root, path, &g.arms))
            .transpose()
            .with_context(|| format!("loading the findings of {}", g.id))?;
        if let Some(f) = &findings
            && let Some(c) = f
                .data
                .conditions
                .iter()
                .find(|c| !g.experiments.iter().any(|p| p.meta.id == c.id))
        {
            bail!("{}: condition {} has no file in {dir}/", f.path, c.id);
        }
        // Root-relative, for links between the group page and its conditions.
        let paths: BTreeMap<String, String> = g
            .experiments
            .iter()
            .filter(|p| p.meta.page && !p.body.is_empty())
            .map(|p| (p.meta.id.clone(), format!("/experiments/{}/", p.meta.id.to_lowercase())))
            .collect();
        let mut experiments = Vec::new();
        for p in &g.experiments {
            let m = &p.meta;
            let key = m.id.to_lowercase();
            let label = format!("{dir}/{}.md", p.slug);
            let found = findings.as_ref().and_then(|f| f.condition(&m.id).map(|c| (f, c)));
            let (condition, status, body) = match found {
                Some((f, c)) => {
                    if m.condition.is_some() || m.status.is_some() {
                        bail!("{label}: `condition` and `status` come from {}; remove them", f.path);
                    }
                    let html = f
                        .condition_page(c, &p.body, &m.given, true)
                        .with_context(|| label.clone())?;
                    let md = f.condition_page(c, &p.body, &m.given, false)?;
                    (
                        c.label.clone(),
                        findings::verdict(&c.verdict).to_lowercase(),
                        (html, md),
                    )
                }
                None => {
                    if p.body.contains("{{") {
                        bail!("{label}: markers need a condition `{}` in the group's data", m.id);
                    }
                    let condition = m.condition.clone().with_context(|| {
                        format!(
                            "{label}: needs `condition`, or a condition `{}` in the group's data",
                            m.id
                        )
                    })?;
                    let status = m.status.clone().with_context(|| {
                        format!("{label}: needs `status`, or a condition `{}` in the group's data", m.id)
                    })?;
                    (condition, status, (p.body.clone(), p.body.clone()))
                }
            };
            let page = m.page && !p.body.is_empty();
            let (html, md) = body;
            experiment_html.push(page.then(|| markup::markdown_to_html(&html)));
            experiments.push(Experiment {
                id: m.id.clone(),
                condition,
                title: m.title.clone(),
                date: m.date.clone(),
                status,
                summary: m.summary.clone(),
                url: page.then(|| format!("{base}/experiments/{key}/")),
                markdown_url: page.then(|| format!("{base}/experiments/{key}.md")),
                markdown: page.then(|| markup::absolutize(&md, base)),
                data_url: found.map(|(f, _)| format!("{base}/{}", f.path)),
            });
        }
        let group_body = match (&g.body, &findings) {
            (Some(body), Some(f)) => Some((
                f.group_page(body, &g.hypothesis, &paths, true)
                    .with_context(|| format!("{dir}/group.md"))?,
                f.group_page(body, &g.hypothesis, &paths, false)?,
            )),
            (Some(body), None) if body.contains("{{") => {
                bail!("{dir}/group.md: markers need `data` in group.toml")
            }
            (Some(body), None) => Some((body.clone(), body.clone())),
            (None, _) => None,
        };
        let key = g.id.to_lowercase();
        if experiments.iter().any(|e| e.id.to_lowercase() == key) {
            bail!("{dir}: an experiment id matches the group id {}", g.id);
        }
        group_html.push(group_body.as_ref().map(|(html, _)| markup::markdown_to_html(html)));
        experiment_groups.push(ExperimentGroup {
            id: g.id.clone(),
            question: g.question.clone(),
            hypothesis: g.hypothesis.clone(),
            finding: g.finding.clone(),
            url: group_body.as_ref().map(|_| format!("{base}/experiments/{key}/")),
            markdown_url: group_body.as_ref().map(|_| format!("{base}/experiments/{key}.md")),
            markdown: group_body.map(|(_, md)| markup::absolutize(&md, base)),
            data_url: findings.as_ref().map(|f| format!("{base}/{}", f.path)),
            experiments,
        });
    }

    let mut self_study = Vec::new();
    let mut self_study_html = Vec::new();
    for s in &content.self_study {
        let m = &s.meta;
        self_study_html.push(markup::markdown_to_html(&s.body));
        self_study.push(StudyEntry {
            slug: s.slug.clone(),
            title: m.title.clone(),
            headline: m.headline.clone(),
            period: m.period.clone(),
            status: m.status.clone(),
            focus: m.focus.clone(),
            stack: m.stack.clone(),
            summary: m.summary.clone(),
            repo_label: m.repo_label.clone(),
            repo_url: m.repo_url.clone(),
            url: format!("{base}/self-study/{}/", s.slug),
            markdown_url: format!("{base}/self-study/{}.md", s.slug),
            markdown: markup::absolutize(&s.body, base),
        });
    }

    let absolutize_path = |path: &str| {
        let clean = markup::unmark(path);
        if clean.starts_with("http://") || clean.starts_with("https://") {
            clean
        } else if clean.starts_with('/') {
            format!("{base}{clean}")
        } else {
            format!("{base}/{clean}")
        }
    };
    let tracks: Vec<Track> = content
        .tracks
        .iter()
        .map(|t| {
            let m = &t.meta;
            Track {
                slug: t.slug.clone(),
                title: m.title.clone(),
                headline: m.headline.clone(),
                audience: m.audience.clone(),
                summary: m.summary.clone(),
                lead_projects: m.lead_projects.clone(),
                lead_demos: m.lead_demos.iter().map(|d| absolutize_path(d)).collect(),
                suppressed_topics: m.suppressed_topics.clone(),
                proof_points: m.proof_points.clone(),
                gaps: m.gaps.clone(),
                resume_url: absolutize_path(&m.resume_url),
                url: format!("{base}/tracks/{}/", t.slug),
                markdown_url: format!("{base}/tracks/{}.md", t.slug),
            }
        })
        .collect();

    let mut site = Site {
        url: base.to_string(),
        profile: content.profile.profile.clone(),
        work,
        current_work: content.profile.work.current.clone(),
        experiment_groups,
        self_study,
        tracks,
        resume: Value::Null,
        files,
    };
    site.resume = outputs::resume(&site);
    Ok((
        site,
        Bodies {
            work: work_html,
            experiments: experiment_html,
            groups: group_html,
            self_study: self_study_html,
        },
    ))
}

fn track_short_label(slug: &str) -> &'static str {
    match slug {
        "agents" => "Agents",
        "fde" => "FDE",
        "devprod" => "DevProd",
        "gtm" => "GTM",
        "devrel" => "DevRel",
        _ => "Track",
    }
}

fn demo_card(url: &str) -> Value {
    let (kicker, title, description) = if url.ends_with("/demos/inference/") {
        (
            "DEMO · TRT-LLM",
            "Inference Roofline Lab",
            "CS-4 vs GB300 roofline bounds plus measured RTX 5060 Ti TensorRT-LLM trace replay.",
        )
    } else if url.ends_with("/demos/eval-lab/") {
        (
            "DEMO · G001",
            "Preregistered Eval Lab",
            "Interactive G001 threshold explorer with replicate noise floor and p-hacking toggle.",
        )
    } else if url.ends_with("/demos/merge-train/") {
        (
            "DEMO · TLA+ & WASM",
            "Speculative Merge Train",
            "Rust-WASM O(log B) wave bisection, LocalCi.tla mutation counterexamples, and Ed25519 receipts.",
        )
    } else if url.contains("/work/storefront-fitment-filter/#bloom-demo") {
        (
            "DEMO · 1e-6 FP",
            "Bloom Fitment Filter",
            "In-browser catalog filtering over 5,000+ configurations with live false-positive controls.",
        )
    } else if url.ends_with("/agents/") {
        (
            "LIVE ENDPOINT · /MCP",
            "Executable MCP Console",
            "Run live JSON-RPC 2.0 tool calls against the 16-tool Cloudflare Worker WASM server.",
        )
    } else {
        (
            "INTERACTIVE DEMO",
            "Open live artifact",
            "Inspect the runnable artifact directly in the browser.",
        )
    };
    json!({
        "kicker": kicker,
        "title": title,
        "description": description,
        "url": url,
    })
}

/// Empties `dir` but keeps the directory itself, so `wrangler dev` keeps serving it across rebuilds.
fn clear_dir(dir: &Path) -> Result<()> {
    std::fs::create_dir_all(dir)?;
    for entry in std::fs::read_dir(dir)? {
        let path = entry?.path();
        if path.is_dir() {
            std::fs::remove_dir_all(&path)
        } else {
            std::fs::remove_file(&path)
        }
        .with_context(|| format!("clearing {}", path.display()))?;
    }
    Ok(())
}

fn copy_dir(from: &Path, to: &Path) -> Result<()> {
    if !from.exists() {
        return Ok(());
    }
    std::fs::create_dir_all(to)?;
    for entry in std::fs::read_dir(from)? {
        let entry = entry?;
        let target = to.join(entry.file_name());
        if entry.file_type()?.is_dir() {
            copy_dir(&entry.path(), &target)?;
        } else {
            std::fs::copy(entry.path(), &target)?;
        }
    }
    Ok(())
}
