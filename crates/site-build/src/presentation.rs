use std::path::Path;

use anyhow::{Context, Result, ensure};
use dom_query::Document;
use minijinja::{Environment, context};

use crate::{article, course};

pub(super) fn page(path: &str, text: &str, root: &Path, env: &Environment<'_>) -> Result<String> {
    let doc = Document::from(text);
    article::prepare(&doc, path)?;
    if path.starts_with("self-study/") {
        course::prepare(&doc, path, env, root)?;
    }
    if path == "work/compatibility-engine/index.html" || path == "work/storefront-fitment-filter/index.html" {
        equipment(&doc, path, root, env)?;
    }
    for link in doc.select(r#"a[href^="/demos/"]"#).iter() {
        link.set_attr("target", "_blank");
        link.set_attr("rel", "noopener");
        link.set_attr("title", "Opens in a new tab");
        if link.has_class("button") && !link.text().contains('↗') {
            let label = link.text();
            link.set_text(&format!("{} ↗", label.trim_end_matches([' ', '→'])));
        }
    }
    let images = doc.select("div.prose img");
    images.set_attr("loading", "eager");
    images.set_attr("decoding", "async");
    let mut label = "Results".to_string();
    for el in doc.select("h2, div.tbl").iter() {
        if el.is("h2") {
            label = el.text().to_string();
        } else {
            el.set_attr("tabindex", "0");
            el.set_attr("role", "region");
            el.set_attr(
                "aria-label",
                &format!("{label} table, scroll horizontally for all columns"),
            );
        }
    }
    Ok(doc.html().to_string())
}

fn equipment(doc: &Document, path: &str, root: &Path, env: &Environment<'_>) -> Result<()> {
    let engine = path.starts_with("work/compatibility-engine/");
    let source = std::fs::read_to_string(root.join("demos/fitment/index.html")).context("loading the fitment demo")?;
    let sample = Document::from(source);
    for id in ["#fit-graph", "#shop", "#bloom-demo"] {
        ensure!(sample.select(id).length() == 1, "expected one {id} in the fitment demo");
    }
    if engine {
        sample.select("#fit-graph").set_attr("data-mode", "engine");
    }
    let frame = context! {
        engine,
        graph => sample.select("#fit-graph").html().to_string(),
        shop => sample.select("#shop").html().to_string(),
        filter => sample.select("#bloom-demo").html().to_string(),
    };
    let article = doc.select_single("article.doc");
    article.add_class("equipment-case");
    let top = article.select_single("header.doc-top");
    let nav = top.select("nav.jump");
    let meta = top.select("p.meta");
    let lab = env.get_template("equipment.html")?.render(&frame)?;
    top.after_html(format!("{lab}{}{}", nav.html(), meta.html()));
    nav.remove();
    meta.remove();
    if !engine {
        article
            .select_single("div.prose")
            .after_html(env.get_template("equipment-inspector.html")?.render(&frame)?);
    }
    Ok(())
}

pub(super) fn demo(text: &str, slug: &str, env: &Environment<'_>, common: &serde_json::Value) -> Result<String> {
    let doc = Document::from(text);
    let head = doc.select("head");
    let base = common["base"].as_str().context("missing site URL")?;
    let description = head
        .select("meta[name='description']")
        .attr("content")
        .context("missing demo description")?;
    head.append_html(env.get_template("social.html")?.render(context! {
        title => head.select("title").text().to_string(),
        description => description.to_string(),
        canonical => format!("{base}/demos/{slug}/"),
        og_type => "website",
        ..minijinja::Value::from_serialize(common)
    })?);
    if common["noindex"] == true {
        head.append_html(r#"<meta name="robots" content="noindex">"#);
    }
    if slug != "ccv" {
        head.prepend_html(r#"<link rel="icon" type="image/svg+xml" href="/static/favicon.svg"><link rel="stylesheet" href="/static/fonts/faces.css">"#);
        let body = doc.select("body");
        body.set_attr("id", "top");
        body.prepend_html(env.get_template("header.html")?.render(common)?);
        doc.select("body > main").set_attr("tabindex", "-1");
        body.append_html(env.get_template("footer.html")?.render(common)?);
    }
    Ok(doc.html().to_string())
}
