//! The machine-readable files: llms.txt, llms-full.txt, resume.json, JSON-LD, sitemap, robots.

use std::collections::BTreeMap;

use serde_json::{Value, json};
use site_core::{ServerSpec, Site, Track};

use crate::markup::unmark;

/// The home page as Markdown. It follows the llms.txt format (H1, summary quote, sections of
/// links), so it serves as both `/index.md` and `/llms.txt`.
pub fn llms_txt(site: &Site, spec: &ServerSpec) -> String {
    let p = &site.profile;
    let mut s = format!("# {}\n\n> {}\n\n{}\n\n", p.name, p.headline, unmark(&p.about));
    let links: Vec<String> = p
        .links
        .iter()
        .map(|l| format!("[{}]({})", l.label, unmark(&l.url)))
        .collect();
    s.push_str(&format!("Contact: {} · {}\n\n", unmark(&p.email), links.join(" · ")));

    if let Some(w) = site.current_work() {
        s.push_str(&format!(
            "## Current work\n\n- [{}]({}): {}\n\n",
            w.title,
            w.markdown_url,
            unmark(&w.headline)
        ));
    }
    s.push_str("## Selected work\n\n");
    for w in &site.work {
        let mut meta_parts = Vec::new();
        if let Some(g) = w.group.as_deref() {
            meta_parts.push(g.to_string());
        }
        if !w.tags.is_empty() {
            meta_parts.push(w.tags.join(", "));
        }
        let meta = if meta_parts.is_empty() {
            String::new()
        } else {
            format!(" ({})", meta_parts.join(" · "))
        };
        s.push_str(&format!(
            "- [{}]({}){meta}: {}\n",
            w.title,
            w.markdown_url,
            unmark(&w.summary)
        ));
    }
    s.push_str(
        "\n## Experiments\n\nEach group asks one causal question. Each experiment's title states its finding.\n",
    );
    for g in &site.experiment_groups {
        s.push_str(&format!(
            "\n### {}: {}\n\nHypothesis: {}\n\n",
            g.id, g.question, g.hypothesis
        ));
        if let Some(url) = &g.markdown_url {
            s.push_str(&format!("- [{}: the result across conditions]({url})\n", g.id));
        }
        for e in &g.experiments {
            match &e.markdown_url {
                Some(url) => s.push_str(&format!(
                    "- [{}: {}]({}) ({}): {}\n",
                    e.id, e.title, url, e.condition, e.summary
                )),
                None => s.push_str(&format!("- {}: {} ({}). {}\n", e.id, e.title, e.condition, e.summary)),
            }
        }
    }
    if !site.self_study.is_empty() {
        s.push_str("\n## Self-study\n\n");
        for entry in &site.self_study {
            let repo = match (&entry.repo_label, &entry.repo_url) {
                (Some(label), Some(url)) => format!(" · [{label}]({})", unmark(url)),
                _ => String::new(),
            };
            s.push_str(&format!(
                "- [{}]({}) ({} · {}{repo}): {}\n",
                entry.title,
                entry.markdown_url,
                entry.period,
                entry.status,
                unmark(&entry.summary)
            ));
        }
    }
    if !site.tracks.is_empty() {
        s.push_str("\n## Role tracks\n\n");
        for track in &site.tracks {
            s.push_str(&format!(
                "- [{}]({}) ({}): {}\n",
                track.title,
                track.markdown_url,
                unmark(&track.audience),
                unmark(&track.headline)
            ));
        }
    }
    s.push_str("\n## Experience\n\n");
    for r in &p.experience {
        let when = match (&r.start, &r.end) {
            (Some(a), Some(b)) => format!("{}–{}", unmark(a), unmark(b)),
            (Some(a), None) => format!("{}–present", unmark(a)),
            _ => String::new(),
        };
        s.push_str(&format!(
            "- {} · {} · {}: {}\n",
            r.org,
            unmark(&r.role),
            when,
            r.summary
        ));
        for h in &r.highlights {
            s.push_str(&format!("  - {}\n", unmark(h)));
        }
    }
    s.push('\n');
    s.push_str(&mcp_section(site, spec));
    s.push_str(&format!(
        "\n## Optional\n\n- [Résumé in JSON Resume format]({})\n- [Everything on this site in one file]({})\n- [Site data as JSON]({}/data/site.json)\n",
        site.files.resume_json, site.files.llms_full_txt, site.url
    ));
    s
}

/// How to connect an agent to the MCP server, and what each tool does.
pub fn mcp_section(site: &Site, spec: &ServerSpec) -> String {
    let mut s = format!(
        "## MCP server\n\n{}\n\n\
         - Endpoint: {} (Streamable HTTP; JSON responses; read-only except `contact_me`; no sign-in)\n\
         - Claude Code: `claude mcp add --transport http mike-reese {}`\n\
         - Other MCP clients: add a remote Streamable HTTP server with the endpoint above.\n\
         - More detail: [For agents]({})\n\nTools:\n\n",
        spec.instructions, site.files.mcp, site.files.mcp, site.files.agents_page
    );
    for t in &spec.tools {
        s.push_str(&format!("- `{}`: {}\n", t.signature(), t.description));
    }
    s
}

/// All content in one Markdown file, for agents that read a whole site at once.
pub fn llms_full(
    site: &Site,
    spec: &ServerSpec,
    track_overrides: &BTreeMap<String, BTreeMap<String, String>>,
) -> String {
    let p = &site.profile;
    let mut s = llms_txt(site, spec);
    s.push_str("\n## Skills\n\n");
    for g in &p.skills {
        s.push_str(&format!("- {}: {}\n", g.name, g.keywords.join(", ")));
    }
    for w in &site.work {
        s.push_str(&format!(
            "\n---\n\n# {}: {}\n\nURL: {}\n{} · {} · Role: {} · Stack: {}\n\n{}\n",
            w.title,
            w.headline,
            w.url,
            w.org,
            w.period,
            unmark(&w.role),
            w.stack.join(", "),
            w.markdown
        ));
    }
    for (_, e) in site.experiments() {
        let body = e.markdown.as_deref().unwrap_or(&e.summary);
        let url = e.url.as_deref().map(|u| format!("URL: {u}\n")).unwrap_or_default();
        s.push_str(&format!(
            "\n---\n\n# {}: {}\n\n{url}Condition: {} · Status: {} · {}\n\n{}\n",
            e.id, e.title, e.condition, e.status, e.date, body
        ));
    }
    for entry in &site.self_study {
        let repo = match (&entry.repo_label, &entry.repo_url) {
            (Some(label), Some(url)) => format!(" · {label}: {}", unmark(url)),
            _ => String::new(),
        };
        s.push_str(&format!(
            "\n---\n\n# {}: {}\n\nURL: {}\n{} · {} · Focus: {} · Stack: {}{repo}\n\n{}\n",
            entry.title,
            entry.headline,
            entry.url,
            entry.period,
            entry.status,
            entry.focus,
            entry.stack.join(", "),
            entry.markdown
        ));
    }
    let empty_overrides = BTreeMap::new();
    for track in &site.tracks {
        let overrides = track_overrides.get(&track.slug).unwrap_or(&empty_overrides);
        s.push_str(&format!("\n---\n\n{}", track_markdown(site, track, overrides)));
    }
    s
}

/// Markdown representation for a single role track (`/tracks/<slug>.md` and `llms-full.txt`).
pub fn track_markdown(site: &Site, track: &Track, summary_overrides: &BTreeMap<String, String>) -> String {
    let mut s = format!(
        "# {}\n\n> {}\n\nAudience: {}\nURL: {}\nRésumé: {}\n\n{}\n",
        track.title,
        unmark(&track.headline),
        unmark(&track.audience),
        track.url,
        track.resume_url,
        unmark(&track.summary),
    );
    if !track.proof_points.is_empty() {
        s.push_str("\n## Proof points\n\n");
        for point in &track.proof_points {
            s.push_str(&format!("- {}\n", unmark(point)));
        }
    }
    if !track.lead_projects.is_empty() {
        s.push_str("\n## Lead projects\n\n");
        for slug in &track.lead_projects {
            if let Some(p) = site.work.iter().find(|w| &w.slug == slug) {
                let summary = summary_overrides.get(&p.slug).map(String::as_str).unwrap_or(&p.summary);
                s.push_str(&format!(
                    "- [{}]({}) ({} · {}): {}\n",
                    p.title,
                    p.markdown_url,
                    p.org,
                    p.period,
                    unmark(summary)
                ));
            }
        }
    }
    if !track.lead_demos.is_empty() {
        s.push_str("\n## Interactive demos\n\n");
        for demo in &track.lead_demos {
            s.push_str(&format!("- <{demo}>\n"));
        }
    }
    if !track.gaps.is_empty() {
        s.push_str("\n## Honest gaps\n\n");
        for gap in &track.gaps {
            s.push_str(&format!("- {}\n", unmark(gap)));
        }
    }
    if !track.suppressed_topics.is_empty() {
        s.push_str("\n## Kept off this track\n\n");
        for topic in &track.suppressed_topics {
            s.push_str(&format!("- {}\n", unmark(topic)));
        }
    }
    s
}

/// The résumé in JSON Resume v1.0.0 format.
pub fn resume(site: &Site) -> Value {
    let p = &site.profile;
    let profiles: Vec<Value> = p
        .links
        .iter()
        .map(|l| {
            let url = unmark(&l.url);
            let username = url
                .strip_prefix("https://github.com/")
                .or_else(|| url.strip_prefix("https://www.linkedin.com/in/"))
                .or_else(|| url.strip_prefix("https://x.com/"))
                .map(|u| u.trim_end_matches('/').to_string());
            json!({"network": l.label, "url": url, "username": username})
        })
        .collect();
    json!({
        "$schema": "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
        "basics": {
            "name": p.name,
            "label": p.headline,
            "email": unmark(&p.email),
            "url": site.url,
            "summary": unmark(&p.about),
            "location": p.location.as_deref().map(|l| json!({"city": unmark(l)})),
            "profiles": profiles,
        },
        "work": p.experience.iter().map(|r| {
            let mut item = json!({
                "name": r.org,
                "position": unmark(&r.role),
                "startDate": r.start.as_deref().map(unmark),
                "endDate": r.end.as_deref().map(unmark),
                "summary": r.summary,
            });
            if !r.highlights.is_empty() {
                item["highlights"] = json!(r.highlights.iter().map(|h| unmark(h)).collect::<Vec<_>>());
            }
            item
        }).collect::<Vec<_>>(),
        "projects": site.work.iter().map(|w| json!({
            "name": w.title,
            "description": unmark(&w.summary),
            "url": w.url,
            "entity": w.org,
            "roles": [unmark(&w.role)],
            "keywords": w.stack,
        })).collect::<Vec<_>>(),
        "skills": p.skills.iter().map(|g| json!({"name": g.name, "keywords": g.keywords})).collect::<Vec<_>>(),
        "meta": {"canonical": site.files.resume_json, "version": "v1.0.0"},
    })
}

pub fn person(site: &Site) -> Value {
    let p = &site.profile;
    json!({
        "@type": "Person",
        "@id": format!("{}/#person", site.url),
        "name": p.name,
        "url": site.url,
        "description": unmark(&p.about),
        "email": unmark(&p.email),
        "sameAs": p.links.iter().map(|l| unmark(&l.url)).collect::<Vec<_>>(),
        "knowsAbout": p.skills.iter().flat_map(|g| g.keywords.clone()).collect::<Vec<_>>(),
    })
}

/// JSON-LD for a `<script>` tag. `</` is escaped so the JSON cannot close the tag.
pub fn jsonld(value: Value) -> String {
    let mut v = value;
    v["@context"] = json!("https://schema.org");
    serde_json::to_string(&v).unwrap().replace("</", "<\\/")
}

pub fn sitemap(urls: &[String]) -> String {
    let mut s = String::from(
        "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n",
    );
    for u in urls {
        s.push_str(&format!("  <url><loc>{u}</loc></url>\n"));
    }
    s.push_str("</urlset>\n");
    s
}

pub fn robots(site: &Site, noindex: bool) -> String {
    if noindex {
        return "# A local or preview build: not for search engines.\nUser-agent: *\nDisallow: /\n".to_string();
    }
    format!(
        "# Agents: start at {} or connect to the MCP server at {}\nUser-agent: *\nAllow: /\n\nSitemap: {}/sitemap.xml\n",
        site.files.llms_txt, site.files.mcp, site.url
    )
}
