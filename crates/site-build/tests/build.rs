//! Runs the real build binary over the real content and checks what it writes.

use std::path::{Path, PathBuf};
use std::process::Command;

use serde_json::Value;
use site_core::{Site, server_spec};

fn repo() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../..")
        .canonicalize()
        .unwrap()
}

fn run(root: &Path, out: &Path, release: bool) -> std::process::Output {
    run_with(root, out, if release { &["--release"] } else { &[] })
}

fn run_with(root: &Path, out: &Path, extra: &[&str]) -> std::process::Output {
    let mut cmd = Command::new(env!("CARGO_BIN_EXE_site-build"));
    cmd.arg("build")
        .arg("--root")
        .arg(root)
        .arg("--out")
        .arg(out)
        .args(extra);
    cmd.output().unwrap()
}

fn built() -> (tempfile::TempDir, PathBuf) {
    let dir = tempfile::tempdir().unwrap();
    let out = dir.path().join("dist");
    let result = run(&repo(), &out, false);
    assert!(result.status.success(), "{}", String::from_utf8_lossy(&result.stderr));
    (dir, out)
}

fn read(out: &Path, path: &str) -> String {
    std::fs::read_to_string(out.join(path)).unwrap_or_else(|e| panic!("{path}: {e}"))
}

fn jsonld(html: &str) -> Value {
    let start = html.find("application/ld+json\">").unwrap() + "application/ld+json\">".len();
    let end = start + html[start..].find("</script>").unwrap();
    serde_json::from_str(&html[start..end]).unwrap()
}

#[test]
fn writes_every_page_and_machine_readable_file() {
    let (_dir, out) = built();
    let site: Site = serde_json::from_str(&read(&out, "data/site.json")).unwrap();
    assert_eq!(site.work.len(), 8);
    for w in &site.work {
        assert!(read(&out, &format!("work/{}/index.html", w.slug)).contains(&w.title));
        assert!(read(&out, &format!("work/{}.md", w.slug)).starts_with("# "));
    }
    for path in [
        "index.html",
        "index.md",
        "agents/index.html",
        "404.html",
        "robots.txt",
        "static/style.css",
        "data/experiments/G001.json",
        "experiments/g001/index.html",
        "experiments/g001.md",
    ] {
        assert!(out.join(path).exists(), "missing {path}");
    }
    let sitemap = read(&out, "sitemap.xml");
    let demo_pages = std::fs::read_dir(repo().join("demos"))
        .ok()
        .map(|entries| {
            entries
                .filter_map(|e| e.ok())
                .filter(|e| e.path().is_dir() && e.path().join("index.html").is_file())
                .count()
        })
        .unwrap_or(0);
    assert_eq!(site.tracks.len(), 5);
    assert_eq!(sitemap.matches("<loc>").count(), 19 + site.tracks.len() + demo_pages);
    assert_eq!(site.self_study.len(), 2);
    for s in &site.self_study {
        assert!(read(&out, &format!("self-study/{}/index.html", s.slug)).contains(&s.title));
        assert!(read(&out, &format!("self-study/{}.md", s.slug)).starts_with("# "));
    }
}

#[test]
fn llms_txt_follows_the_format_and_documents_every_tool() {
    let (_dir, out) = built();
    let llms = read(&out, "llms.txt");
    let mut lines = llms.lines();
    assert_eq!(lines.next(), Some("# Mike Reese"));
    assert_eq!(lines.next(), Some(""));
    assert!(lines.next().unwrap().starts_with("> "));
    assert!(llms.contains("claude mcp add --transport http mike-reese"));
    for tool in server_spec().tools {
        assert!(
            llms.contains(&format!("`{}", tool.name)),
            "llms.txt does not document {}",
            tool.name
        );
    }
    assert!(read(&out, "llms-full.txt").contains("## First principles"));
}

#[test]
fn resume_and_structured_data_are_valid() {
    let (_dir, out) = built();
    let resume: Value = serde_json::from_str(&read(&out, "resume.json")).unwrap();
    assert_eq!(resume["basics"]["name"], "Mike Reese");
    assert_eq!(resume["work"].as_array().unwrap().len(), 4);
    assert_eq!(resume["projects"].as_array().unwrap().len(), 8);
    assert_eq!(resume["basics"]["profiles"][0]["username"], "mike-reese");
    assert_eq!(resume["basics"]["profiles"][2]["network"], "X");
    assert_eq!(resume["basics"]["profiles"][2]["url"], "https://x.com/MikeReeseX");
    assert_eq!(resume["basics"]["profiles"][2]["username"], "MikeReeseX");

    let home_html = read(&out, "index.html").replace("&#x2f;", "/");
    assert!(home_html.contains(r#"<a class="name" href="/">Mike Reese</a>"#));
    assert!(!home_html.contains("Personal Portfolio"));
    assert!(home_html.contains(r#"<a href="https://x.com/MikeReeseX">X</a>"#));
    assert!(home_html.contains(r#"<a href="/static/resume/Mike_Reese_Master_Resume.pdf">Résumé (PDF)</a>"#));
    assert!(out.join("static/resume/Mike_Reese_Master_Resume.pdf").exists());
    assert!(!home_html.contains("Mike_Reese_Context_Research_Resume"));
    assert!(
        !out.join("static/resume/Mike_Reese_Context_Research_Resume.pdf")
            .exists()
    );
    assert!(!home_html.contains("Résumé (Word)"));
    assert!(!home_html.contains("Résumé (JSON)"));
    assert!(!home_html.contains(r#"<a href="/agents/">For agents</a>"#));
    assert!(!home_html.contains("<h2>For AI agents</h2>"));
    assert!(home_html.contains(r#"For AI agents: <a href="/agents/">How to connect</a>"#));
    assert!(!home_html.contains("Mike_Reese_Context_Research_Resume.docx"));
    assert!(
        !out.join("static/resume/Mike_Reese_Context_Research_Resume.docx")
            .exists()
    );
    assert!(read(&out, "llms.txt").contains("[X](https://x.com/MikeReeseX)"));

    let home = jsonld(&read(&out, "index.html"));
    assert_eq!(
        (home["@context"].as_str(), home["@type"].as_str()),
        (Some("https://schema.org"), Some("ProfilePage"))
    );
    assert_eq!(home["mainEntity"]["name"], "Mike Reese");
    assert!(
        home["mainEntity"]["sameAs"]
            .as_array()
            .unwrap()
            .iter()
            .any(|u| u == "https://x.com/MikeReeseX")
    );
    for page in ["experiments/e022-e023/index.html", "experiments/g001/index.html"] {
        let report = jsonld(&read(&out, page));
        assert_eq!(report["@type"], "Report");
        assert!(
            report["isBasedOn"]["contentUrl"]
                .as_str()
                .unwrap()
                .ends_with("/data/experiments/G001.json"),
            "{page} does not cite its data"
        );
    }
}

/// The group's exported findings, as the harness wrote them.
fn findings() -> Value {
    serde_json::from_str(&std::fs::read_to_string(repo().join("data/experiments/G001.json")).unwrap()).unwrap()
}

fn condition<'a>(data: &'a Value, id: &str) -> &'a Value {
    data["conditions"]
        .as_array()
        .unwrap()
        .iter()
        .find(|c| c["id"] == id)
        .unwrap()
}

fn signed(v: f64) -> String {
    let r = (v * 100.0).round() / 100.0;
    if r == 0.0 {
        "0.00".into()
    } else if r > 0.0 {
        format!("+{r:.2}")
    } else {
        format!("−{:.2}", -r)
    }
}

#[test]
fn experiment_numbers_come_from_the_exported_data() {
    let (_dir, out) = built();
    let data = findings();
    for c in data["conditions"].as_array().unwrap() {
        let id = c["id"].as_str().unwrap();
        let md = read(&out, &format!("experiments/{}.md", id.to_lowercase()));
        assert!(!md.contains("{{"), "{id}: an unexpanded marker is left");
        let verdict = if c["verdict"] == "supported" {
            "Supported"
        } else {
            "Not supported"
        };
        assert!(md.contains("## Results at a glance"), "{id}: the comparison is missing");
        assert!(
            md.contains(&format!("## Stage evidence\n\n**{verdict}.**")),
            "{id}: the verdict is not the data's"
        );
        if id == "E009-E010" {
            let threshold = c["decision_rule"]["supported_if_difference_at_least"].as_f64().unwrap();
            assert!(
                md.contains(&format!("The target is {threshold:+} or greater")),
                "{id}: the measured quality target is missing"
            );
        } else {
            assert!(
                md.contains(c["card"]["prediction"].as_str().unwrap()),
                "{id}: the card's prediction is missing"
            );
        }
        let control = c["arms"]
            .as_array()
            .unwrap()
            .iter()
            .find(|a| a["control"] == true)
            .unwrap()["name"]
            .clone();
        for run in c["runs"].as_array().unwrap() {
            assert!(
                md.contains(run["run_id"].as_str().unwrap()),
                "{id}: a counted run is missing"
            );
            let total = run["totals"]
                .as_array()
                .unwrap()
                .iter()
                .find(|t| t["arm"] == control)
                .unwrap();
            let tokens = total["build_tokens"]["value"].as_f64().unwrap();
            let tokens = if tokens >= 1e6 {
                format!("{:.2}M", tokens / 1e6)
            } else {
                format!("{:.0}k", tokens / 1e3)
            };
            assert!(md.contains(&tokens), "{id}: the control's tokens {tokens} are missing");
            let arm = c["hypothesis_arms"][0].as_str().unwrap();
            for stage in run["stages"].as_array().unwrap() {
                let contrast = &stage["contrasts"][arm];
                if let Some(d) = contrast["difference"]
                    .as_f64()
                    .filter(|_| contrast["verdict"] != "invalid")
                {
                    assert!(
                        md.contains(&signed(d)),
                        "{id}: stage difference {} is missing",
                        signed(d)
                    );
                }
            }
        }
    }
    let html = read(&out, "experiments/g001/index.html");
    let scored: usize = data["conditions"]
        .as_array()
        .unwrap()
        .iter()
        .map(|c| {
            c["runs"]
                .as_array()
                .unwrap()
                .iter()
                .map(|run| {
                    run["stages"]
                        .as_array()
                        .unwrap()
                        .iter()
                        .map(|stage| {
                            stage["contrasts"]
                                .as_object()
                                .unwrap()
                                .values()
                                .filter(|contrast| {
                                    contrast["difference"].is_number() && contrast["verdict"] != "invalid"
                                })
                                .count()
                        })
                        .sum::<usize>()
                })
                .sum::<usize>()
        })
        .sum();
    assert_eq!(
        html.matches("class=\"plot-dot\"").count(),
        scored,
        "one dot per scored stage of each arm"
    );
    let plot = html
        .split("<figure class=\"chart dot-plot\">")
        .nth(1)
        .unwrap()
        .split("</figure>")
        .next()
        .unwrap();
    assert_eq!(
        plot.matches("class=\"plot-success\"").count(),
        plot.matches("class=\"plot-run").count(),
        "each plotted run needs its condition's shaded quality region"
    );
    for c in data["conditions"].as_array().unwrap() {
        for run in c["runs"].as_array().unwrap() {
            let model = run["builder"]["model_id"].as_str().unwrap();
            let effort = run["builder"]["reasoning_effort"].as_str().unwrap();
            assert!(
                plot.contains(&format!("{model} · {effort}")),
                "plot omits model effort for {model}"
            );
        }
    }
}

#[test]
fn every_counted_run_is_on_its_condition_page() {
    let (_dir, out) = built();
    let data = findings();
    for c in data["conditions"].as_array().unwrap() {
        let page = read(
            &out,
            &format!("experiments/{}.md", c["id"].as_str().unwrap().to_lowercase()),
        );
        for run in c["runs"].as_array().unwrap() {
            assert!(
                page.contains(run["run_id"].as_str().unwrap()),
                "{} is missing",
                run["run_id"]
            );
        }
    }
    let e022 = &condition(&data, "E022-E023")["runs"][0]["run_id"];
    assert!(read(&out, "experiments/e022-e023.md").contains(e022.as_str().unwrap()));
}

#[test]
fn rust_conversion_pages_show_the_preceding_stages_recorded_python_complexity() {
    let (_dir, out) = built();
    let data = findings();
    for c in data["conditions"].as_array().unwrap() {
        if c["stages"].as_array().unwrap().last().unwrap() != "rust-conversion" {
            continue;
        }
        let id = c["id"].as_str().unwrap().to_lowercase();
        let page = read(&out, &format!("experiments/{id}.md"));
        let overview = page.split("## What changed in this condition").next().unwrap();
        for run in c["runs"].as_array().unwrap() {
            let stages = run["stages"].as_array().unwrap();
            let previous = &stages[stages.len() - 2];
            for arm in c["arms"].as_array().unwrap() {
                let name = arm["name"].as_str().unwrap();
                let cc = previous["arms"][name]["measurements"]["environment.complexity_mean"]["value"]
                    .as_f64()
                    .unwrap();
                assert!(
                    overview.contains(&format!("{cc:.2}")),
                    "{id}: missing pre-Rust CC for {name}"
                );
            }
        }
    }
}

#[test]
fn every_arm_is_described_and_the_hypothesis_arms_are_set_apart() {
    let (_dir, out) = built();
    let data = findings();
    for c in data["conditions"].as_array().unwrap() {
        let id = c["id"].as_str().unwrap().to_lowercase();
        let html = read(&out, &format!("experiments/{id}/index.html"));
        let arms = c["arms"].as_array().unwrap();
        let cards = html.matches("<div class=\"arm\">").count() + html.matches("<div class=\"arm hyp\">").count();
        assert_eq!(cards, arms.len(), "{id}: one card per arm");
        // Only the algebra arms are hypothesis arms; Prose docs is always a comparison.
        let algebra = arms
            .iter()
            .filter(|a| a["form"].as_str().is_some_and(|f| f.contains("algebraic")))
            .count();
        assert_eq!(
            html.matches("<div class=\"arm hyp\">").count(),
            algebra,
            "{id}: one bordered card per algebra arm"
        );
        assert!(html.contains("<span class=\"hyp\">"), "{id}: no table row is set apart");
    }
    // A condition's own line for a form replaces the group's.
    let first = read(&out, "experiments/e009-e010.md");
    assert!(first.contains("**Prose docs**: A design method in prose. No starting charters."));
    let group = read(&out, "experiments/g001/index.html");
    assert_eq!(
        group.matches("<div class=\"arm hyp\">").count(),
        2,
        "the group page marks the two algebra arms"
    );
    // Where a condition's runs differ in builder model, its rows name each model.
    let md = read(&out, "experiments/g001.md");
    for model in [
        "gpt-6-sol · medium",
        "gpt-6-luna · xhigh",
        "gpt-6-astra · xhigh",
        "gpt-6-luna · medium",
    ] {
        assert!(md.contains(&format!("| {model} · ")), "no group row names {model}");
    }
}

/// A copy of the site's inputs, to break one thing in.
fn copy_site() -> (tempfile::TempDir, PathBuf) {
    let dir = tempfile::tempdir().unwrap();
    let copy = dir.path().join("site");
    for sub in ["content", "templates", "static", "data"] {
        copy_tree(&repo().join(sub), &copy.join(sub));
    }
    (dir, copy)
}

#[test]
fn a_condition_takes_its_result_from_the_data_not_the_page() {
    let (dir, copy) = copy_site();
    let path = copy.join("content/experiments/G001/E024.md");
    let text = std::fs::read_to_string(&path).unwrap();
    std::fs::write(&path, text.replacen("+++\n", "+++\nstatus = \"supported\"\n", 1)).unwrap();
    let typed = run(&copy, &dir.path().join("dist"), false);
    assert!(String::from_utf8_lossy(&typed.stderr).contains("come from data/experiments/G001.json"));

    std::fs::write(&path, text.replace("{{totals}}", "{{total}}")).unwrap();
    let typo = run(&copy, &dir.path().join("dist"), false);
    assert!(String::from_utf8_lossy(&typo.stderr).contains("unknown marker {{total}}"));

    std::fs::remove_file(&path).unwrap();
    let missing = run(&copy, &dir.path().join("dist"), false);
    assert!(String::from_utf8_lossy(&missing.stderr).contains("condition E024 has no file"));
}

#[test]
fn release_refuses_drafts_and_builds_once_they_are_confirmed() {
    let (dir, copy) = copy_site();
    let profile = copy.join("content/profile.toml");
    let text = std::fs::read_to_string(&profile).unwrap();
    std::fs::write(
        &profile,
        text.replace(
            "url = \"https://mikereese.dev\"",
            "url = \"[[confirm: https://mikereese.dev]]\"",
        ),
    )
    .unwrap();
    let refused = run(&copy, &dir.path().join("dist"), true);
    assert!(!refused.status.success());
    let stderr = String::from_utf8_lossy(&refused.stderr);
    assert!(stderr.contains("draft values still need confirming"), "{stderr}");
    assert!(stderr.contains("content/profile.toml:"), "{stderr}");

    // Confirm every draft by keeping the value inside its marker.
    for file in walk(&copy.join("content")) {
        let text = std::fs::read_to_string(&file).unwrap();
        std::fs::write(&file, confirm_all(&text)).unwrap();
    }
    let released = run(&copy, &dir.path().join("release"), true);
    assert!(
        released.status.success(),
        "{}",
        String::from_utf8_lossy(&released.stderr)
    );
    assert!(!read(&dir.path().join("release"), "index.html").contains("mark class=\"confirm\""));
}

fn confirm_all(text: &str) -> String {
    let mut out = String::new();
    let mut rest = text;
    while let Some(start) = rest.find("[[confirm:") {
        let end = start + rest[start..].find("]]").unwrap();
        out.push_str(&rest[..start]);
        out.push_str(rest[start + "[[confirm:".len()..end].trim());
        rest = &rest[end + 2..];
    }
    out + rest
}

fn walk(dir: &Path) -> Vec<PathBuf> {
    std::fs::read_dir(dir)
        .unwrap()
        .flat_map(|e| {
            let p = e.unwrap().path();
            if p.is_dir() { walk(&p) } else { vec![p] }
        })
        .collect()
}

fn copy_tree(from: &Path, to: &Path) {
    std::fs::create_dir_all(to).unwrap();
    for entry in std::fs::read_dir(from).unwrap() {
        let p = entry.unwrap().path();
        let target = to.join(p.file_name().unwrap());
        if p.is_dir() {
            copy_tree(&p, &target)
        } else {
            std::fs::copy(&p, &target).unwrap();
        }
    }
}

#[test]
fn url_and_noindex_make_local_and_preview_builds() {
    let dir = tempfile::tempdir().unwrap();
    let out = dir.path().join("dist");
    let result = run_with(&repo(), &out, &["--url", "http://localhost:8787/", "--noindex"]);
    assert!(result.status.success(), "{}", String::from_utf8_lossy(&result.stderr));

    let site: Site = serde_json::from_str(&read(&out, "data/site.json")).unwrap();
    assert_eq!(site.url, "http://localhost:8787");
    assert_eq!(site.files.mcp, "http://localhost:8787/mcp");
    let llms = read(&out, "llms.txt");
    assert!(llms.contains("http://localhost:8787/work/telos.md"));
    assert!(
        !llms.contains("mikereese.dev"),
        "a link still points at the production domain"
    );
    assert!(read(&out, "robots.txt").contains("Disallow: /"));
    assert!(read(&out, "index.html").contains(r#"<meta name="robots" content="noindex">"#));

    let (_d, default) = built();
    assert!(!read(&default, "index.html").contains("noindex"));
    assert!(read(&default, "robots.txt").contains("Allow: /"));
}

#[test]
fn selected_work_follows_explicit_order() {
    let (_dir, out) = built();
    let site: Site = serde_json::from_str(&read(&out, "data/site.json")).unwrap();
    let slugs: Vec<&str> = site.work.iter().map(|w| w.slug.as_str()).collect();
    assert_eq!(
        slugs,
        [
            "compatibility-engine",
            "storefront-fitment-filter",
            "local-ci",
            "loop-harness",
            "gas-city",
            "experiment-harness",
            "telos",
            "subconscious-gtm",
        ]
    );
    let factories: Vec<&str> = site
        .work
        .iter()
        .filter(|w| w.group.as_deref() == Some("Software factories"))
        .map(|w| w.slug.as_str())
        .collect();
    assert_eq!(factories, ["loop-harness", "gas-city"]);

    // The template engine writes `/` in attributes as `&#x2f;`, which browsers decode.
    let home = read(&out, "index.html").replace("&#x2f;", "/");
    assert!(!home.contains(">Agentic<"));
    assert!(!home.contains(">Deterministic<"));
    let (first, last) = (
        home.find("/work/compatibility-engine/").unwrap(),
        home.find("/work/subconscious-gtm/").unwrap(),
    );
    assert!(first < last, "selected work does not follow explicit order");
    assert_eq!(
        home.matches(r#"<li class="group" data-group="software-factories">Software factories</li>"#)
            .count(),
        1
    );
    assert!(read(&out, "llms.txt").contains("(Software factories · AWS, Containers, Python, Graph data, Skills)"));
    assert!(
        read(&out, "work/telos/index.html")
            .replace("&#x2f;", "/")
            .contains("Next → <a href=\"https://mikereese.dev/work/subconscious-gtm/\">")
    );
}

#[test]
fn projects_carry_infrastructure_tags_for_the_filters() {
    let (_dir, out) = built();
    let home = read(&out, "index.html");
    for tag in [
        "aws",
        "containers",
        "rust",
        "python",
        "graph-data",
        "frontend",
        "mcp",
        "hooks",
        "skills",
        "evals",
    ] {
        assert!(
            home.contains(&format!(r#"class="chip" data-tag="{tag}""#)),
            "no filter for {tag}"
        );
    }
    // Without JavaScript the filters stay hidden and every project shows.
    assert!(home.contains(r#"<div class="filters" hidden>"#));
    assert!(
        home.contains(r#"data-tags="containers rust python graph-data frontend mcp hooks evals""#),
        "Telos has the wrong tags"
    );
    assert!(!home.contains(r#"data-tags="""#), "a project has no tags");
    assert!(read(&out, "llms.txt").contains("· AWS, Containers, Python, Graph data, Skills):"));
    let site: Site = serde_json::from_str(&read(&out, "data/site.json")).unwrap();
    assert!(
        site.work.iter().any(|w| w.tags.len() > 1),
        "no project has more than one tag"
    );
}

#[test]
fn current_work_sits_between_about_and_selected_work() {
    let (_dir, out) = built();
    let site: Site = serde_json::from_str(&read(&out, "data/site.json")).unwrap();
    let current = site.current_work().expect("profile.toml names the current work");
    let home = read(&out, "index.html").replace("&#x2f;", "/");
    let at = |needle: &str| home.find(needle).unwrap_or_else(|| panic!("missing {needle}"));
    assert!(at("<h2>About</h2>") < at("<h2>Current work</h2>"));
    assert!(at("<h2>Current work</h2>") < at("<h2>Selected work</h2>"));
    let section = &home[at("<h2>Current work</h2>")..at("<h2>Selected work</h2>")];
    assert!(section.contains(&format!("href=\"{}\"", current.url)));
    // Selected work still lists every project, the current one included.
    assert!(home[at("<h2>Selected work</h2>")..].contains(&format!("href=\"{}\"", current.url)));

    let llms = read(&out, "llms.txt");
    let entry = format!("## Current work\n\n- [{}]({})", current.title, current.markdown_url);
    assert!(llms.find(&entry).unwrap() < llms.find("## Selected work").unwrap());
}

#[test]
fn a_current_work_that_names_no_project_fails_the_build() {
    let dir = tempfile::tempdir().unwrap();
    let copy = dir.path().join("site");
    for sub in ["content", "templates", "static", "data"] {
        copy_tree(&repo().join(sub), &copy.join(sub));
    }
    let profile = copy.join("content/profile.toml");
    let text = std::fs::read_to_string(&profile).unwrap();
    std::fs::write(&profile, text.replace(r#"current = "local-ci""#, r#"current = "nope""#)).unwrap();
    let result = run(&copy, &dir.path().join("dist"), false);
    assert!(!result.status.success());
    assert!(String::from_utf8_lossy(&result.stderr).contains(r#"`current = "nope"` under [work] names no file"#));
}

#[test]
fn a_tag_outside_the_list_fails_the_build() {
    let dir = tempfile::tempdir().unwrap();
    let copy = dir.path().join("site");
    for sub in ["content", "templates", "static", "data"] {
        copy_tree(&repo().join(sub), &copy.join(sub));
    }
    let page = copy.join("content/work/telos.md");
    let text: String = std::fs::read_to_string(&page)
        .unwrap()
        .lines()
        .map(|line| {
            if line.starts_with("tags = [") {
                line.replace(r#""Rust""#, r#""Haskell""#)
            } else {
                line.to_string()
            }
        })
        .collect::<Vec<_>>()
        .join("\n");
    std::fs::write(&page, text).unwrap();
    let result = run(&copy, &dir.path().join("dist"), false);
    assert!(!result.status.success());
    assert!(String::from_utf8_lossy(&result.stderr).contains("tag `Haskell` is not in any `[[work.filters]]` row"));
}

#[test]
fn filters_come_in_two_labeled_rows_and_a_tag_lives_in_one() {
    let (_dir, out) = built();
    let home = read(&out, "index.html");
    let at = |needle: &str| home.find(needle).unwrap_or_else(|| panic!("missing {needle}"));
    let order = [
        ">Infra</span>",
        r#"data-tag="aws""#,
        ">LLM tooling</span>",
        r#"data-tag="mcp""#,
        r#"class="reset idle""#,
    ];
    assert!(
        order.windows(2).all(|p| at(p[0]) < at(p[1])),
        "filter rows are out of order"
    );

    let dir = tempfile::tempdir().unwrap();
    let copy = dir.path().join("site");
    for sub in ["content", "templates", "static", "data"] {
        copy_tree(&repo().join(sub), &copy.join(sub));
    }
    let profile = copy.join("content/profile.toml");
    let text = std::fs::read_to_string(&profile)
        .unwrap()
        .replacen(r#"tags = ["AWS","#, r#"tags = ["MCP", "AWS","#, 1);
    std::fs::write(&profile, text).unwrap();
    let result = run(&copy, &dir.path().join("dist"), false);
    assert!(String::from_utf8_lossy(&result.stderr).contains("tag `MCP` appears in more than one filter row"));
}

#[test]
fn experiments_are_nested_in_their_group() {
    let (_dir, out) = built();
    let home = read(&out, "index.html").replace("&#x2f;", "/");
    let site: Site = serde_json::from_str(&read(&out, "data/site.json")).unwrap();
    let group = &site.experiment_groups[0];
    let heading = format!(
        r#"<h3 class="question" id="group-g001"><a href="https://mikereese.dev/experiments/g001/">{}"#,
        group.question.replace('\'', "&#x27;")
    );
    let at = |needle: &str| home.find(needle).unwrap_or_else(|| panic!("missing {needle}"));
    let order = [
        r#"<article class="exp-group""#,
        heading.as_str(),
        r#"<ol class="exp-list">"#,
        ">E009-E010<",
        ">E015-E017<",
        ">E018-E025<",
        ">E020-E026<",
        ">E022-E023<",
        ">E024<",
        "</ol>",
        "</article>",
    ];
    assert!(
        order.windows(2).all(|p| at(p[0]) < at(p[1])),
        "experiments are not nested in run order"
    );
    assert!(home.contains("Generation · fresh codebase · 7 declarative stages · z3-checked algebra"));
    assert!(home.contains("Generation · fresh codebase · 5 imperative stages · z3-checked algebra"));

    assert_eq!(site.experiment_groups.len(), 1);
    assert_eq!(site.experiment_groups[0].experiments.len(), 6);
    let llms = read(&out, "llms.txt");
    assert!(llms.contains(&format!("### G001: {}", group.question)));
    assert!(llms.contains(&format!("Hypothesis: {}", group.hypothesis)));
    let page = read(&out, "experiments/e022-e023/index.html").replace("&#x2f;", "/");
    assert!(page.contains("5 questions · z3-checked algebra · Result: not supported"));
    assert!(page.contains("Experiments / G001 / E022-E023"));
    assert!(page.contains(r#"<a href="/experiments/g001/">Experiments / G001"#));
}

#[test]
fn an_experiment_outside_a_group_folder_fails_the_build() {
    let (dir, copy) = copy_site();
    let experiments = copy.join("content/experiments");
    std::fs::rename(experiments.join("G001/E024.md"), experiments.join("E024.md")).unwrap();
    let loose = run(&copy, &dir.path().join("dist"), false);
    assert!(String::from_utf8_lossy(&loose.stderr).contains("E024.md: an experiment must sit in a group folder"));

    std::fs::rename(experiments.join("E024.md"), experiments.join("G001/E024.md")).unwrap();
    std::fs::remove_file(experiments.join("G001/group.toml")).unwrap();
    let headless = run(&copy, &dir.path().join("dist"), false);
    assert!(String::from_utf8_lossy(&headless.stderr).contains("every group folder needs one"));
}

#[test]
fn self_study_tracks_render_across_home_pages_llms_and_search() {
    let (_dir, out) = built();
    let site: Site = serde_json::from_str(&read(&out, "data/site.json")).unwrap();
    let slugs: Vec<&str> = site.self_study.iter().map(|s| s.slug.as_str()).collect();
    assert_eq!(slugs, ["inference-engineering-fundamentals", "ai-ml-fundamentals"]);

    let home = read(&out, "index.html").replace("&#x2f;", "/");
    let at = |needle: &str| home.find(needle).unwrap_or_else(|| panic!("missing {needle}"));
    assert!(at("<h2>Experiments</h2>") < at("<h2>Self-study</h2>"));
    assert!(at("<h2>Self-study</h2>") < at("<h2>Experience</h2>"));
    assert!(home.contains(r#"<a href="/#self-study">Self-study</a>"#));
    assert!(home.contains("/self-study/inference-engineering-fundamentals/"));
    assert!(home.contains("/self-study/ai-ml-fundamentals/"));
    assert!(home.contains("https://github.com/mike-reese/inference-engineering-practice"));
    assert!(home.contains("https://github.com/mike-reese/ai-ml-fundamentals-practice"));
    for private in [
        "github.com/mike-reese/inference-engineering-fundamentals",
        "github.com/mike-reese/telos-ml-fundamentals",
        "/home/mike/",
    ] {
        assert!(!home.contains(private), "home leaked {private}");
    }

    let llms = read(&out, "llms.txt");
    assert!(llms.contains("## Self-study"));
    assert!(llms.contains("/self-study/inference-engineering-fundamentals.md"));
    assert!(llms.contains("/self-study/ai-ml-fundamentals.md"));

    let full = read(&out, "llms-full.txt");
    assert!(full.contains("FEVER v1.0 claim verification"));
    assert!(full.contains("TensorRT-LLM 1.2.1"));
    for private in [
        "github.com/mike-reese/inference-engineering-fundamentals",
        "github.com/mike-reese/telos-ml-fundamentals",
        "/home/mike/",
    ] {
        assert!(!full.contains(private), "llms-full.txt leaked {private}");
    }

    let ie_page = read(&out, "self-study/inference-engineering-fundamentals/index.html").replace("&#x2f;", "/");
    assert!(ie_page.contains(r#"<a href="/#self-study">Self-study</a>"#));
    assert!(ie_page.contains("Next → <a href=\"https://mikereese.dev/self-study/ai-ml-fundamentals/\">"));

    let hits = site_core::search::search(&site, "TensorRT-LLM", 5);
    assert_eq!(hits[0].kind, "self_study");
    assert_eq!(hits[0].id, "inference-engineering-fundamentals");
}

#[test]
fn self_study_rejects_half_configured_repo_link() {
    let (dir, copy) = copy_site();
    let path = copy.join("content/self-study/ai-ml-fundamentals.md");
    let text = std::fs::read_to_string(&path).unwrap();
    let broken = text
        .lines()
        .filter(|line| !line.starts_with("repo_label ="))
        .collect::<Vec<_>>()
        .join("\n");
    std::fs::write(&path, broken).unwrap();
    let result = run(&copy, &dir.path().join("dist"), false);
    assert!(!result.status.success());
    assert!(String::from_utf8_lossy(&result.stderr).contains("set both `repo_label` and `repo_url`, or neither"));
}

#[test]
fn demos_directory_is_copied_and_listed_in_sitemap() {
    let (dir, copy) = copy_site();
    for slug in ["inference", "eval-lab", "merge-train"] {
        let demo_dir = copy.join("demos").join(slug);
        std::fs::create_dir_all(&demo_dir).unwrap();
        std::fs::write(demo_dir.join("index.html"), format!("<h1>{slug}</h1>")).unwrap();
    }
    let out = dir.path().join("dist");
    let result = run(&copy, &out, false);
    assert!(result.status.success(), "{}", String::from_utf8_lossy(&result.stderr));

    let sitemap = read(&out, "sitemap.xml");
    for slug in ["inference", "eval-lab", "merge-train"] {
        assert!(out.join(format!("demos/{slug}/index.html")).is_file());
        assert!(
            sitemap.contains(&format!("<loc>https://mikereese.dev/demos/{slug}/</loc>")),
            "sitemap missing demo {slug}"
        );
    }
}

#[test]
fn role_tracks_render_pages_markdown_llms_sitemap_and_mcp() {
    let (_dir, out) = built();
    let site: Site = serde_json::from_str(&read(&out, "data/site.json")).unwrap();
    let slugs: Vec<&str> = site.tracks.iter().map(|t| t.slug.as_str()).collect();
    assert_eq!(slugs, ["agents", "fde", "devprod", "gtm", "devrel"]);

    // MCP resolve_tracks uses the TOML-backed tracks from site.json as single source of truth.
    let resolved = site_core::proof::resolve_tracks(&site);
    assert_eq!(resolved.len(), 5);
    assert_eq!(
        resolved[0].lead_projects,
        ["loop-harness", "experiment-harness", "subconscious-gtm"]
    );

    let llms = read(&out, "llms.txt");
    let full = read(&out, "llms-full.txt");
    let sitemap = read(&out, "sitemap.xml");
    assert!(llms.contains("## Role tracks"));

    for track in &site.tracks {
        let html = read(&out, &format!("tracks/{}/index.html", track.slug)).replace("&#x2f;", "/");
        let md = read(&out, &format!("tracks/{}.md", track.slug));
        assert!(html.contains(&track.title), "{} html missing title", track.slug);
        assert!(
            html.contains("Download Résumé (PDF)"),
            "{} html missing resume CTA",
            track.slug
        );
        assert!(
            html.contains("HONEST GAPS"),
            "{} html missing honest gaps card",
            track.slug
        );
        assert!(
            html.contains("MEASURED PROOF POINTS"),
            "{} html missing proof points card",
            track.slug
        );
        for proj_slug in &track.lead_projects {
            assert!(
                html.contains(&format!("/work/{proj_slug}/")),
                "{} html missing lead project {proj_slug}",
                track.slug
            );
        }
        assert!(md.starts_with(&format!("# {}", track.title)));
        assert!(md.contains("## Proof points"));
        assert!(md.contains("## Honest gaps"));
        assert!(
            llms.contains(&format!("/tracks/{}.md", track.slug)),
            "llms.txt missing track {}",
            track.slug
        );
        assert!(
            full.contains(&format!("# {}", track.title)),
            "llms-full.txt missing track {}",
            track.slug
        );
        assert!(
            sitemap.contains(&format!("<loc>https://mikereese.dev/tracks/{}/</loc>", track.slug)),
            "sitemap missing track {}",
            track.slug
        );
    }

    // Agents track strictly omits cold outbound touch counts.
    let agents_html = read(&out, "tracks/agents/index.html");
    let agents_md = read(&out, "tracks/agents.md");
    assert!(!agents_html.to_lowercase().contains("484 card touches"));
    assert!(!agents_md.to_lowercase().contains("484 card touches"));

    // Invalid lead_projects slug must fail the build.
    let (dir, copy) = copy_site();
    let track_file = copy.join("content/tracks/agents.toml");
    let broken = std::fs::read_to_string(&track_file)
        .unwrap()
        .replace(r#""loop-harness""#, r#""nonexistent-project""#);
    std::fs::write(&track_file, broken).unwrap();
    let result = run(&copy, &dir.path().join("dist"), false);
    assert!(!result.status.success());
    assert!(
        String::from_utf8_lossy(&result.stderr)
            .contains("lead project `nonexistent-project` names no file in content/work/")
    );
}
