use serde::Serialize;

use crate::Site;

#[derive(Debug, Clone, Serialize)]
pub struct Hit {
    pub kind: &'static str,
    pub id: String,
    pub title: String,
    pub url: String,
    pub snippet: String,
    #[serde(skip)]
    pub score: u32,
}

struct Doc<'a> {
    kind: &'static str,
    id: &'a str,
    title: &'a str,
    url: &'a str,
    summary: &'a str,
    body: String,
}

/// Keyword search: title matches count most, then summary, then body. Every query word
/// that appears adds to the score; the whole phrase adds a bonus.
pub fn search(site: &Site, query: &str, limit: usize) -> Vec<Hit> {
    let phrase = query.trim().to_lowercase();
    let terms: Vec<String> = phrase
        .split(|c: char| !c.is_alphanumeric())
        .filter(|t| t.chars().count() >= 2)
        .map(str::to_string)
        .collect();
    if terms.is_empty() {
        return Vec::new();
    }

    let mut hits: Vec<Hit> = docs(site)
        .into_iter()
        .filter_map(|doc| {
            let (title, summary, body) = (
                doc.title.to_lowercase(),
                doc.summary.to_lowercase(),
                doc.body.to_lowercase(),
            );
            let mut score: u32 = terms
                .iter()
                .map(|t| 5 * count(&title, t) + 3 * count(&summary, t) + count(&body, t))
                .sum();
            if terms.len() > 1 && (body.contains(&phrase) || summary.contains(&phrase) || title.contains(&phrase)) {
                score += 10;
            }
            (score > 0).then(|| Hit {
                kind: doc.kind,
                id: doc.id.to_string(),
                title: doc.title.to_string(),
                url: doc.url.to_string(),
                snippet: snippet(&doc.body, &body, &terms).unwrap_or_else(|| doc.summary.to_string()),
                score,
            })
        })
        .collect();
    hits.sort_by(|a, b| b.score.cmp(&a.score).then_with(|| a.title.cmp(&b.title)));
    hits.truncate(limit);
    hits
}

fn docs(site: &Site) -> Vec<Doc<'_>> {
    let p = &site.profile;
    let mut profile_body = format!("{}\n{}\n", p.headline, p.about);
    for r in &p.experience {
        profile_body.push_str(&format!("{} {} {}\n", r.org, r.role, r.summary));
        for h in &r.highlights {
            profile_body.push_str(&format!("{h}\n"));
        }
    }
    for s in &p.skills {
        profile_body.push_str(&format!("{}: {}\n", s.name, s.keywords.join(", ")));
    }
    let mut out = vec![Doc {
        kind: "profile",
        id: "profile",
        title: &p.name,
        url: &site.url,
        summary: &p.headline,
        body: profile_body,
    }];
    out.extend(site.work.iter().map(|w| Doc {
        kind: "project",
        id: &w.slug,
        title: &w.title,
        url: &w.url,
        summary: &w.summary,
        body: format!("{}\n{}\n{}", w.headline, w.stack.join(", "), w.markdown),
    }));
    out.extend(site.experiments().map(|(g, e)| Doc {
        kind: "experiment",
        id: &e.id,
        title: &e.title,
        url: e.url.as_deref().unwrap_or(&site.url),
        summary: &e.summary,
        body: format!(
            "{}\n{}\n{}",
            g.question,
            e.condition,
            e.markdown.clone().unwrap_or_default()
        ),
    }));
    out.extend(site.self_study.iter().map(|s| Doc {
        kind: "self_study",
        id: &s.slug,
        title: &s.title,
        url: &s.url,
        summary: &s.summary,
        body: format!("{}\n{}\n{}\n{}", s.headline, s.focus, s.stack.join(", "), s.markdown),
    }));
    out.extend(site.tracks.iter().map(|t| Doc {
        kind: "track",
        id: &t.slug,
        title: &t.title,
        url: &t.url,
        summary: &t.summary,
        body: format!(
            "{}\n{}\n{}\n{}",
            t.headline,
            t.audience,
            t.proof_points.join("\n"),
            t.gaps.join("\n")
        ),
    }));
    out
}

fn count(haystack: &str, needle: &str) -> u32 {
    haystack.matches(needle).count() as u32
}

/// About 200 characters of the original text around the first matching word.
fn snippet(original: &str, lower: &str, terms: &[String]) -> Option<String> {
    let at = terms.iter().filter_map(|t| lower.find(t.as_str())).min()?;
    // Lowercasing can change byte lengths; map the position through characters.
    let char_at = lower[..at].chars().count();
    let chars: Vec<char> = original.chars().collect();
    let start = char_at.saturating_sub(80);
    let end = (char_at + 120).min(chars.len());
    let text: String = chars[start..end].iter().collect();
    let text = text.split_whitespace().collect::<Vec<_>>().join(" ");
    Some(format!(
        "{}{}{}",
        if start > 0 { "…" } else { "" },
        text,
        if end < chars.len() { "…" } else { "" }
    ))
}
