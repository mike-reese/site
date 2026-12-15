use std::collections::HashSet;
use std::path::Path;

use anyhow::{Context, Result, ensure};
use dom_query::Document;
use minijinja::{Environment, context};
use serde::{Deserialize, Serialize};

#[derive(Deserialize, Serialize)]
struct Course {
    title: String,
    meta: String,
    intro: String,
    demo: Demo,
    other: RelatedCourse,
    groups: Vec<Group>,
    extras: Vec<String>,
}

#[derive(Deserialize, Serialize)]
struct Demo {
    url: String,
    label: String,
    caption: String,
    image: Option<Image>,
}

#[derive(Deserialize, Serialize)]
struct Image {
    src: String,
    alt: String,
}

#[derive(Deserialize, Serialize)]
struct RelatedCourse {
    url: String,
    title: String,
}

#[derive(Deserialize, Serialize)]
struct Group {
    name: String,
    lessons: Vec<Lesson>,
}

#[derive(Deserialize, Serialize)]
struct Lesson {
    code: String,
    title: String,
    question: String,
    stage: Stage,
    notebooks: Vec<String>,
}

#[derive(Deserialize, Serialize)]
enum Stage {
    #[serde(rename = "Worked through")]
    WorkedThrough,
    #[serde(rename = "Notebook drafted")]
    NotebookDrafted,
    Planned,
}

pub(super) fn prepare(doc: &Document, path: &str, env: &Environment<'_>, root: &Path) -> Result<()> {
    let slug = match path {
        "self-study/ai-ml-fundamentals/index.html" => "ai-ml-fundamentals",
        "self-study/inference-engineering-fundamentals/index.html" => "inference-engineering-fundamentals",
        _ => return Ok(()),
    };
    let file = root.join(format!("data/courses/{slug}.json"));
    let data = std::fs::read(&file).with_context(|| format!("reading {}", file.display()))?;
    let course: Course = serde_json::from_slice(&data).with_context(|| format!("parsing {}", file.display()))?;
    let mut ids = HashSet::new();
    let lessons = course.groups.iter().flat_map(|group| &group.lessons);
    for lesson in lessons.clone() {
        ensure!(
            ids.insert(lesson.code.to_lowercase()),
            "{slug}: duplicate topic {}",
            lesson.code
        );
    }
    for file in lessons.flat_map(|lesson| &lesson.notebooks).chain(&course.extras) {
        ensure!(
            file.ends_with(".ipynb") && !file.contains(['/', '\\', ':']),
            "{slug}: expected a public notebook filename"
        );
    }

    let header = doc.select("article > header.doc-top");
    let prose = doc.select("article > div.prose");
    ensure!(
        header.length() == 1 && prose.length() == 1,
        "{slug}: missing course header or prose"
    );
    header.add_class("class-top");
    header.select("h1").set_text(&course.title);
    header.select("p.meta").first().set_text(&course.meta);
    let ctx = context! {
        course => &course,
        total => ids.len(),
        stages => [Stage::WorkedThrough, Stage::NotebookDrafted, Stage::Planned],
    };
    header.append_html(env.get_template("course-intro.html")?.render(&ctx)?);
    prose.after_html(env.get_template("course-map.html")?.render(&ctx)?);
    doc.select("body")
        .append_html(r#"<script src="/static/lessons.js"></script>"#);
    Ok(())
}

#[test]
fn notebook_maps_preserve_progress_and_supplements() -> Result<()> {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let mut env = Environment::new();
    env.set_loader(minijinja::path_loader(root.join("templates")));
    for (slug, total, worked, drafted, files) in [
        ("ai-ml-fundamentals", 42, 14, 3, 19),
        ("inference-engineering-fundamentals", 35, 2, 3, 9),
    ] {
        let doc = Document::from(
            r#"<article><header class="doc-top"><h1></h1><p class="meta"></p></header><div class="prose"></div><nav></nav></article>"#,
        );
        prepare(&doc, &format!("self-study/{slug}/index.html"), &env, &root)?;
        assert!(doc.select(".prose + #syllabus + nav").exists());
        assert_eq!(doc.select(".course-block[open]").length(), 1);
        assert_eq!(doc.select("#lesson-count").text().as_ref(), format!("{total} topics"));
        assert_eq!(doc.select("[data-stage='Worked through']").length(), worked);
        assert_eq!(doc.select("[data-stage='Notebook drafted']").length(), drafted);
        assert_eq!(doc.select("[data-stage='Planned']").length(), total - worked - drafted);
        assert_eq!(doc.select("#syllabus code").length(), files);
        assert_eq!(doc.select("script[src='/static/lessons.js']").length(), 1);
    }
    Ok(())
}
