use anyhow::{Context, Result, ensure};
use dom_query::{Document, NodeRef, Selection};
use serde::Deserialize;
use std::collections::{HashMap, HashSet};

#[derive(Deserialize)]
struct WorkNavigation {
    sections: [(String, String); 5],
    links: Vec<(String, String)>,
}

pub(super) fn prepare(doc: &Document, path: &str) -> Result<()> {
    format_actions(doc, path);
    let prose = doc.select_single("div.prose");
    let Some(&body) = prose.get(0) else { return Ok(()) };
    let navigation = if let Some(slug) = path.strip_prefix("work/").and_then(|p| p.strip_suffix("/index.html")) {
        let mut pages: HashMap<String, WorkNavigation> =
            toml::from_str(include_str!("../../../templates/work-navigation.toml"))
                .context("parsing templates/work-navigation.toml")?;
        pages.remove(slug)
    } else {
        None
    };
    if let Some(nav) = &navigation {
        rename_sections(&prose, nav).with_context(|| format!("section headings for {path}"))?;
    }
    let ids = anchors(doc, &prose);
    if let Some(nav) = navigation {
        let header = doc.select_single("header.doc-top");
        let node = header.get(0).context("work page is missing its header")?;
        let jump = doc.tree.new_element("nav");
        jump.set_attr("class", "jump");
        jump.set_attr("aria-label", "On this page");
        for (target, label) in nav.links {
            ensure!(ids.contains(&target), "{path} has no target for #{target}");
            let link = doc.tree.new_element("a");
            link.set_attr("href", &format!("#{target}"));
            link.set_text(label);
            jump.append_child(&link);
        }
        node.append_child(&jump);
    }
    if matches!(path.split('/').next(), Some("work" | "self-study" | "methodology")) {
        doc.select_single("article").add_class("reading-wide");
        let blocks = body.element_children();
        for group in blocks.chunk_by(|prev, next| prev.has_name("h2") || !is_heading(next)) {
            fold(group);
        }
    }
    Ok(())
}

fn rename_sections(prose: &Selection<'_>, nav: &WorkNavigation) -> Result<()> {
    let headings = prose.children().filter("h2");
    let sections: Vec<_> = headings
        .nodes()
        .iter()
        .filter(|h| {
            matches!(
                h.text().as_ref(),
                "Problem" | "First principles" | "Approach" | "Skills I taught myself" | "Result"
            )
        })
        .collect();
    ensure!(
        sections.len() == nav.sections.len(),
        "expected five project sections, found {}",
        sections.len()
    );
    for (heading, (id, label)) in sections.into_iter().zip(&nav.sections) {
        if let Some(next) = heading.next_element_sibling().filter(|h| h.has_name("h3")) {
            next.rename("h2");
            next.set_attr("data-section", id);
            if !next.has_attr("id") {
                next.set_attr("id", id);
            }
            heading.remove_from_parent();
        } else {
            heading.set_attr("id", id);
            heading.set_text(label.as_str());
        }
    }
    prose.select("div#sales:empty").remove();
    Ok(())
}

fn anchors(doc: &Document, prose: &Selection<'_>) -> HashSet<String> {
    let mut ids: HashSet<_> = doc
        .select("[id]")
        .nodes()
        .iter()
        .filter_map(|n| n.id_attr().map(String::from))
        .collect();
    let mut name = |node: &NodeRef<'_>, label: &str| {
        if node.has_attr("id") {
            return;
        }
        let slug = label
            .to_lowercase()
            .split(|c: char| !c.is_ascii_alphanumeric())
            .filter(|s| !s.is_empty())
            .collect::<Vec<_>>()
            .join("-");
        let base = slug[..slug.len().min(62)].trim_end_matches('-');
        let base = if base.is_empty() { "item" } else { base };
        let mut id = base.to_owned();
        let mut suffix = 1;
        while !ids.insert(id.clone()) {
            suffix += 1;
            id = format!("{base}-{suffix}");
        }
        node.set_attr("id", &id);
    };

    for node in prose.select("h2, h3, h4, details").nodes() {
        let title = node.children_it(false).find(|n| n.has_name("summary")).unwrap_or(*node);
        name(node, &title.text());
    }
    for img in prose.select("img").nodes() {
        let parent = img.ancestors_it(None).find(|n| n.has_name("figure") || n.has_name("p"));
        if let Some(parent) = parent {
            let src = img.attr_or("src", "");
            let filename = src.rsplit('/').next().unwrap_or_default();
            name(&parent, filename.split('.').next().unwrap_or_default());
        }
    }
    let mut heading = String::from("data");
    for node in prose.select("h2, h3, figure, div.tbl").nodes() {
        if is_heading(node) {
            heading = node.attr_or("id", "data").into();
        } else {
            let kind = if node.has_name("figure") { "chart" } else { "table" };
            name(node, &format!("{heading}-{kind}"));
        }
    }
    ids
}

fn format_actions(doc: &Document, path: &str) {
    let button =
        |link: &NodeRef<'_>, index| link.set_attr("class", if index == 0 { "button" } else { "button secondary" });
    for area in doc.select("div.actions").iter() {
        for (i, link) in area.children().filter("a").nodes().iter().enumerate() {
            let href = link.attr_or("href", "");
            if i == 0 || href.contains("/demos/") || href.ends_with("#shop") {
                button(link, i);
            }
        }
    }
    if path == "index.html" {
        return;
    }
    for block in doc.select("div.prose > p").nodes() {
        let links = block.element_children();
        if !links
            .iter()
            .any(|a| a.has_name("a") && a.attr_or("href", "").contains("/demos/"))
        {
            continue;
        }
        let only_links = block
            .children_it(false)
            .all(|node| node.has_name("a") || (node.is_text() && matches!(node.text().trim(), "" | "·" | "or" | ".")));
        if !only_links {
            continue;
        }
        block.set_attr("class", "actions");
        for (i, link) in links.iter().enumerate() {
            if let Some(tail) = link.next_sibling().filter(|n| n.is_text()) {
                tail.remove_from_parent();
            }
            button(link, i);
        }
    }
    doc.select("ul.reading a[href*='/demos/']").set_attr("class", "button");
}

fn is_heading(node: &NodeRef<'_>) -> bool {
    node.has_name("h2") || node.has_name("h3")
}

fn fold(group: &[NodeRef<'_>]) {
    let (visuals, mut copy): (Vec<&NodeRef>, Vec<&NodeRef>) = group.iter().partition(|node| {
        node.has_name("figure")
            || node.has_class("tbl")
            || node.has_class("table-wrap")
            || matches!(node.id_attr().as_deref(), Some("matrix" | "work-record" | "rubric"))
            || (node.has_name("p") && node.descendants_it().any(|n| n.has_name("img")))
    });
    if group.len() == 1 && visuals.is_empty() {
        return;
    }
    let first = group[0];
    let row = first.tree.new_element("div");
    first.insert_before(&row);
    let class = if copy.is_empty() {
        "fold standalone"
    } else if !visuals.is_empty() {
        "fold with-visual"
    } else if is_heading(&first) {
        row.append_child(copy.remove(0));
        "fold"
    } else {
        "fold opener"
    };
    row.set_attr("class", class);
    for (style, nodes) in [("fold-copy", copy), ("fold-proof", visuals)] {
        if nodes.is_empty() {
            continue;
        }
        let column = first.tree.new_element("div");
        column.set_attr("class", style);
        for node in nodes {
            column.append_child(node);
        }
        row.append_child(&column);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn links_in_sentences_stay_inline_while_link_lists_become_buttons() {
        let doc = Document::from(
            r#"<div class="prose">
            <p>At deployment I <a href="/code">check that record</a> and use those exact files.
            You can <a href="/demos/merge-train/">change a byte</a> and check the signature yourself.</p>
            <p><a href="/demos/eval-lab/">Try both rules</a> or <a href="/work/">Read more</a>.</p>
            </div>"#,
        );
        let sentence = doc.select_single("p").html();
        prepare(&doc, "experiments/example/index.html").unwrap();
        assert_eq!(doc.select_single("p").html(), sentence);
        assert_eq!(doc.select("p.actions a.button").length(), 2);
        assert_eq!(doc.select("p.actions a.secondary").text().as_ref(), "Read more");
        assert!(doc.select("p.actions").immediate_text().is_empty());
    }

    #[test]
    fn article_ids_follow_their_heading_and_do_not_collide_with_existing_ids() {
        let doc = Document::from(
            r#"<header id="results"></header><div class="prose">
            <h2>Results</h2><figure></figure><div class="tbl"></div><div class="tbl"></div>
            <details><summary>Results</summary><p>Details</p></details><p><img src="/images/Data.set.png"></p>
            </div>"#,
        );
        prepare(&doc, "experiments/example/index.html").unwrap();
        for selector in [
            "h2#results-2",
            "figure#results-2-chart",
            "div#results-2-table",
            "div#results-2-table-2",
            "details#results-3",
            "p#data > img",
        ] {
            assert!(doc.select(selector).exists(), "{selector}");
        }
        assert!(doc.select(".fold").is_empty());
    }

    #[test]
    fn work_navigation_links_to_the_promoted_heading_and_keeps_its_figure() {
        let doc = Document::from(
            r#"<article><header class="doc-top"></header><div class="prose">
            <h2>Problem</h2><p>Example</p><h2>First principles</h2><p>Example</p>
            <h2>Approach</h2><p>Example</p><h2>Skills I taught myself</h2><p>Example</p>
            <h2>Result</h2><h3 id="timings">Where the time went</h3><figure><strong>Evidence</strong></figure>
            </div></article>"#,
        );
        prepare(&doc, "work/local-ci/index.html").unwrap();
        assert!(doc.select("article.reading-wide nav.jump a[href='#timings']").exists());
        assert!(doc.select(".fold-copy > h2#timings[data-section='result']").exists());
        assert!(doc.select("h3").is_empty());
        assert_eq!(
            doc.select(".fold-proof figure#timings-chart strong").text().as_ref(),
            "Evidence"
        );
    }
}
