//! Draft markers, Markdown rendering and link rewriting.
//!
//! `[[confirm: value]]` marks a draft value. Pages show it highlighted, URLs use the value
//! inside, and a release build refuses to run while any marker remains.

use pulldown_cmark::{Options, Parser, html};

const OPEN: &str = "[[confirm:";
const CLOSE: &str = "]]";

/// `label:line: value` for every draft marker in `text`.
pub fn drafts_in(label: &str, text: &str) -> Vec<String> {
    text.lines()
        .enumerate()
        .flat_map(|(n, line)| {
            let mut found = Vec::new();
            replace_marks(
                line,
                |inner| {
                    found.push(format!("{label}:{}: {inner}", n + 1));
                    String::new()
                },
                |s| s.to_string(),
            );
            found
        })
        .collect()
}

/// The value inside each marker, without the marker.
pub fn unmark(s: &str) -> String {
    replace_marks(s, |inner| inner.to_string(), |s| s.to_string())
}

/// HTML-escaped text, with each marker as a highlighted `<mark>`.
pub fn mark_html(s: &str) -> String {
    replace_marks(
        s,
        |inner| {
            format!(
                "<mark class=\"confirm\" title=\"Draft: confirm before publishing\">{}</mark>",
                escape(inner)
            )
        },
        escape,
    )
}

fn replace_marks(s: &str, mut on_mark: impl FnMut(&str) -> String, on_text: impl Fn(&str) -> String) -> String {
    let mut out = String::with_capacity(s.len());
    let mut rest = s;
    while let Some(start) = rest.find(OPEN) {
        let Some(len) = rest[start..].find(CLOSE) else { break };
        out.push_str(&on_text(&rest[..start]));
        out.push_str(&on_mark(rest[start + OPEN.len()..start + len].trim()));
        rest = &rest[start + len + CLOSE.len()..];
    }
    out.push_str(&on_text(rest));
    out
}

pub fn escape(s: &str) -> String {
    s.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

/// Markdown to HTML. Draft markers become highlighted `<mark>` elements.
pub fn markdown_to_html(md: &str) -> String {
    let marked = replace_marks(
        md,
        |inner| format!("<mark class=\"confirm\">{}</mark>", escape(inner)),
        |s| s.to_string(),
    );
    let options = Options::ENABLE_TABLES | Options::ENABLE_STRIKETHROUGH | Options::ENABLE_SMART_PUNCTUATION;
    let mut out = String::new();
    html::push_html(&mut out, Parser::new_ext(&marked, options));
    out
}

/// Root-relative Markdown links and images become absolute, so a `.md` file read on its
/// own still points at the right pages.
pub fn absolutize(md: &str, base: &str) -> String {
    md.replace("](/", &format!("]({base}/"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn markers_are_found_unmarked_and_highlighted() {
        let s = "Role: [[confirm: Founder]] at <X>";
        assert_eq!(drafts_in("f.md", &format!("a\n{s}")), vec!["f.md:2: Founder"]);
        assert_eq!(unmark(s), "Role: Founder at <X>");
        assert_eq!(
            mark_html(s),
            "Role: <mark class=\"confirm\" title=\"Draft: confirm before publishing\">Founder</mark> at &lt;X&gt;"
        );
        assert_eq!(unmark("[[confirm: https://a.dev]]"), "https://a.dev");
    }
}
