//! Runs the real build binary over the real content and checks what it writes.

use std::path::{Path, PathBuf};
use std::process::Command;

use dom_query::Document;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use site_core::observe::Release;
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

const RESUME: &str = "/static/resume/Mike_Reese_Master_Resume.pdf";

#[test]
fn release_covers_the_sitemap_pdf_and_entire_deployed_tree() {
    let (dir, out) = built();
    let manifest = read(dir.path(), ".wrangler/dist.release.json");
    let release: Release = serde_json::from_str(&manifest).unwrap();
    let sitemap = read(&out, "sitemap.xml");
    let pages = sitemap
        .lines()
        .filter_map(|line| {
            line.trim()
                .strip_prefix("<url><loc>https://mikereese.dev")?
                .strip_suffix("</loc></url>")
                .map(str::to_owned)
        })
        .collect::<std::collections::BTreeSet<_>>();
    assert_eq!(release.pages, pages);
    let pdf = std::fs::read(out.join(&RESUME[1..])).unwrap();
    assert_eq!(release.pdf_sha256, format!("{:x}", Sha256::digest(pdf)));

    let mut files = walk(&out);
    files.sort_by_key(|file| file.to_string_lossy().into_owned());
    let mut digest = Sha256::new();
    for file in files {
        let name = format!("/{}", file.strip_prefix(&out).unwrap().display());
        let bytes = std::fs::read(&file).unwrap();
        for part in [name.as_bytes(), &bytes] {
            digest.update((part.len() as u64).to_be_bytes());
            digest.update(part);
        }
    }
    assert_eq!(release.digest, format!("{:x}", digest.finalize()));
    assert_eq!(manifest, serde_json::to_string_pretty(&release).unwrap() + "\n");
}

fn page(out: &Path, path: &str) -> Document {
    Document::from(read(out, path).as_str())
}

fn links(doc: &Document, selector: &str) -> Vec<String> {
    doc.select(selector)
        .nodes()
        .iter()
        .map(|node| {
            let href = node.attr("href").expect("link has no destination");
            href.strip_prefix("https://mikereese.dev").unwrap_or(&href).to_string()
        })
        .collect()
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
        "methodology/index.html",
        "robots.txt",
        "favicon.ico",
        "static/style.css",
        "data/experiments/G001.json",
        "experiments/g001/index.html",
        "experiments/g001.md",
    ] {
        assert!(out.join(path).exists(), "missing {path}");
    }
    let sitemap = read(&out, "sitemap.xml");
    assert_eq!(site.tracks.len(), 5);
    let standalone = ["/", "/agents/", "/methodology/"];
    for path in standalone {
        assert!(sitemap.contains(&format!("<loc>https://mikereese.dev{path}</loc>")));
    }
    let locations = standalone.len()
        + site.work.len()
        + site.experiment_groups.len()
        + site.experiments().count()
        + site.self_study.len()
        + site.tracks.len()
        + DEMOS.len();
    assert_eq!(sitemap.matches("<loc>").count(), locations);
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
fn shared_pages_advertise_a_fetchable_large_card() {
    let dir = tempfile::tempdir().unwrap();
    let out = dir.path().join("dist");
    let base = "https://preview.example";
    let result = run_with(&repo(), &out, &["--url", base, "--release"]);
    assert!(result.status.success(), "{}", String::from_utf8_lossy(&result.stderr));
    for path in ["", "work/telos/", "demos/fitment/", "demos/ccv/"] {
        let doc = page(&out, &format!("{path}index.html"));
        let meta = |key: &str| {
            let tag = doc.select(&format!("head meta[property='{key}'], head meta[name='{key}']"));
            assert_eq!(tag.length(), 1, "{path} {key}");
            tag.attr("content").unwrap().to_string()
        };
        assert_eq!(meta("og:url"), format!("{base}/{path}"));
        assert_eq!(meta("twitter:card"), "summary_large_image");
        assert_eq!(meta("twitter:title"), meta("og:title"));
        assert_eq!(meta("twitter:description"), meta("description"));
        assert_eq!(meta("twitter:image"), meta("og:image"));
        assert_eq!(meta("twitter:image:alt"), meta("og:image:alt"));
        assert_eq!(meta("og:image:type"), "image/png");
        let url = meta("og:image");
        let file = out.join(url.strip_prefix(&format!("{base}/")).unwrap());
        let image = std::fs::read(&file).unwrap_or_else(|e| panic!("{url}: {e}"));
        assert!(image.starts_with(b"\x89PNG\r\n\x1a\n") && image.len() < 5_000_000);
        let width = u32::from_be_bytes(image[16..20].try_into().unwrap());
        let height = u32::from_be_bytes(image[20..24].try_into().unwrap());
        assert_eq!(meta("og:image:width"), width.to_string());
        assert_eq!(meta("og:image:height"), height.to_string());
        assert!(width >= 1200 && height >= 627);
    }
}

#[test]
fn resume_and_structured_data_are_valid() {
    let (_dir, out) = built();
    let resume: Value = serde_json::from_str(&read(&out, "resume.json")).unwrap();
    assert_eq!(resume["basics"]["name"], "Mike Reese");
    assert_eq!(resume["work"].as_array().unwrap().len(), 4);
    assert_eq!(resume["projects"].as_array().unwrap().len(), 8);
    assert_eq!(
        resume["basics"]["profiles"],
        json!([
            {"network": "GitHub", "url": "https://github.com/mike-reese", "username": "mike-reese"},
            {"network": "LinkedIn", "url": "https://www.linkedin.com/in/mike-reese-4b2129188/", "username": "mike-reese-4b2129188"},
            {"network": "X", "url": "https://x.com/MikeReeseX", "username": "MikeReeseX"}
        ])
    );
    let home_html = read(&out, "index.html");
    let doc = Document::from(home_html.as_str());
    assert_eq!(
        doc.select("header a[href='/'][aria-label='Mike Reese home']")
            .text()
            .trim(),
        "Mike Reese"
    );
    assert!(!home_html.contains("Personal Portfolio"));
    assert_eq!(
        doc.select("footer a[href='https://github.com/mike-reese']")
            .text()
            .as_ref(),
        "GitHub"
    );
    assert_eq!(links(&doc, "header a.download"), [RESUME]);
    assert_eq!(links(&doc, "#current a[href$='.pdf']"), [RESUME]);
    assert!(std::fs::read(out.join(&RESUME[1..])).unwrap().starts_with(b"%PDF-"));
    assert!(!home_html.contains("Mike_Reese_Context_Research_Resume"));
    assert!(
        !out.join("static/resume/Mike_Reese_Context_Research_Resume.pdf")
            .exists()
    );
    assert!(!home_html.contains("Résumé (Word)"));
    assert!(!home_html.contains("Résumé (JSON)"));
    assert_eq!(doc.select("footer a[href='/agents/']").text().as_ref(), "Project data");
    assert_eq!(
        doc.select("footer a[href='/methodology/']").text().as_ref(),
        "Methodology"
    );
    assert!(!home_html.contains("Mike_Reese_Context_Research_Resume.docx"));
    assert!(
        !out.join("static/resume/Mike_Reese_Context_Research_Resume.docx")
            .exists()
    );
    assert!(read(&out, "llms.txt").contains("[GitHub](https://github.com/mike-reese)"));

    let home = jsonld(&home_html);
    assert_eq!(
        (home["@context"].as_str(), home["@type"].as_str()),
        (Some("https://schema.org"), Some("ProfilePage"))
    );
    assert_eq!(home["mainEntity"]["name"], "Mike Reese");
    let profiles = [
        "https://github.com/mike-reese",
        "https://www.linkedin.com/in/mike-reese-4b2129188/",
        "https://x.com/MikeReeseX",
    ];
    assert_eq!(home["mainEntity"]["sameAs"], json!(profiles));
    assert_eq!(links(&doc, "footer .profiles a"), profiles);
    for profile in profiles {
        assert!(read(&out, "llms.txt").contains(profile));
    }
    assert!(doc.select("footer .profiles").text().contains("X @MikeReeseX"));
    let methodology = read(&out, "methodology/index.html");
    assert!(methodology.contains("LifeOS"));
    assert!(!methodology.contains("Choose Greatness"));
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
        let sections: Vec<_> = md.lines().filter_map(|line| line.strip_prefix("## ")).collect();
        assert_eq!(sections, ["The arms", "Results", "Totals", "Details"], "{id}");
        assert!(
            md.contains(&format!("## Results\n\n**{verdict}.**")),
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
    let group = page(&out, "experiments/g001/index.html");
    let plot = group.select("figure.dot-plot");
    assert_eq!(plot.length(), 1);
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
        plot.select(".plot-dot").length(),
        scored,
        "one dot per scored stage of each arm"
    );
    let runs = plot.select("details.series");
    assert!(runs.exists());
    for run in runs.iter() {
        assert_eq!(run.select("summary .plot-success").length(), 1);
        assert_eq!(run.select("li").length(), run.select(".plot-dot").length());
    }
    let labels = plot.select(".plot-label").text();
    for c in data["conditions"].as_array().unwrap() {
        for run in c["runs"].as_array().unwrap() {
            let model = run["builder"]["model_id"].as_str().unwrap();
            let effort = run["builder"]["reasoning_effort"].as_str().unwrap();
            assert!(
                labels.contains(&format!("{model} · {effort}")),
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
        let totals = page
            .split_once("## Totals")
            .unwrap()
            .1
            .split_once("## Details")
            .unwrap()
            .0;
        for run in c["runs"].as_array().unwrap() {
            let stages = run["stages"].as_array().unwrap();
            let previous = &stages[stages.len() - 2];
            for arm in c["arms"].as_array().unwrap() {
                let name = arm["name"].as_str().unwrap();
                let cc = previous["arms"][name]["measurements"]["environment.complexity_mean"]["value"]
                    .as_f64()
                    .unwrap();
                assert!(
                    totals.contains(&format!("{cc:.2}")),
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
    for sub in ["content", "templates", "static", "data", "demos"] {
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
            "storefront-fitment-filter",
            "compatibility-engine",
            "loop-harness",
            "gas-city",
            "telos",
            "experiment-harness",
            "subconscious-gtm",
            "local-ci",
        ]
    );
    let home = page(&out, "index.html");
    let projects: Vec<_> = slugs.iter().map(|slug| format!("/work/{slug}/")).collect();
    assert_eq!(links(&home, "#project-list li a"), projects);
    assert_eq!(links(&home, "#about .actions a"), projects[..2]);
    for (i, slug) in slugs.iter().enumerate() {
        let doc = page(&out, &format!("work/{slug}/index.html"));
        assert_eq!(
            links(&doc, "nav.next a"),
            projects.get(i + 1).map(String::as_str).as_slice(),
            "{slug}"
        );
        let jumps = links(&doc, "nav.jump a");
        assert!(!jumps.is_empty(), "{slug} has no section links");
        for href in jumps {
            assert_eq!(doc.select(&href).length(), 1, "{slug} has no unique target for {href}");
        }
    }
}

#[test]
fn projects_carry_infrastructure_tags_for_the_filters() {
    let (_dir, out) = built();
    let home = page(&out, "index.html");
    assert!(home.select("a[href='#project-list']").exists());
    assert!(home.select("details#project-list > summary").exists());
    assert!(home.select("#project-list .picker[hidden] select#technology").exists());
    assert!(home.select("#project-list label[for='technology']").exists());
    assert!(home.select("#project-list [role=status]").exists());
    assert!(home.select("script[defer][src='/static/browse.js']").exists());
    assert!(out.join("static/browse.js").is_file());
    assert!(!home.select("#project-list li[hidden]").exists());
    let tags = home.select("#project-list li[data-tags]");
    assert_eq!(tags.length(), 8);
    for item in tags.nodes() {
        let keys = item.attr("data-tags").unwrap();
        assert!(!keys.trim().is_empty());
        for tag in keys.split_whitespace() {
            assert_eq!(
                home.select(&format!("#technology option[value='{tag}']")).length(),
                1,
                "{tag}"
            );
        }
    }
    let telos = tags.filter(":has(a[href$='/work/telos/'])");
    let telos_tags = telos.attr("data-tags").unwrap();
    assert_eq!(telos_tags.trim(), "rust python graph-data mcp hooks evals");
    assert!(read(&out, "llms.txt").contains("(Rust, Python, Graph data, MCP, Hooks, Evals):"));
}

#[test]
fn current_work_is_in_research_the_project_list_and_llms() {
    let (_dir, out) = built();
    let site: Site = serde_json::from_str(&read(&out, "data/site.json")).unwrap();
    let current = site.current_work().expect("profile.toml names the current work");
    assert_eq!(current.slug, "telos");
    let home = page(&out, "index.html");
    assert_eq!(
        links(&home, "#experiments #telos a[href$='/work/telos/']"),
        ["/work/telos/"]
    );
    assert!(links(&home, "#project-list li a").contains(&"/work/telos/".to_string()));
    assert!(home.select("#current a[href^='mailto:']").exists());
    let llms = read(&out, "llms.txt");
    let entry = format!("## Current work\n\n- [{}]({})", current.title, current.markdown_url);
    assert!(llms.find(&entry).unwrap() < llms.find("## Selected work").unwrap());
}

#[test]
fn a_current_work_that_names_no_project_fails_the_build() {
    let (dir, copy) = copy_site();
    let profile = copy.join("content/profile.toml");
    let text = std::fs::read_to_string(&profile).unwrap();
    std::fs::write(&profile, text.replace(r#"current = "telos""#, r#"current = "nope""#)).unwrap();
    let result = run(&copy, &dir.path().join("dist"), false);
    assert!(!result.status.success());
    assert!(String::from_utf8_lossy(&result.stderr).contains(r#"`current = "nope"` under [work] names no file"#));
}

#[test]
fn a_tag_outside_the_list_fails_the_build() {
    let (dir, copy) = copy_site();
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
fn technology_options_are_grouped_and_a_tag_lives_in_one_group() {
    let (_dir, out) = built();
    let home = page(&out, "index.html");
    assert_eq!(
        home.select("#technology > option[value='']").text().as_ref(),
        "All technologies"
    );
    let groups = home.select("#technology optgroup");
    assert_eq!(groups.length(), 2);
    for (group, (name, tags)) in groups.iter().zip([
        (
            "Engineering",
            &["aws", "containers", "rust", "python", "graph-data", "frontend"][..],
        ),
        ("Coding agents", &["mcp", "hooks", "skills", "evals"][..]),
    ]) {
        assert_eq!(group.attr("label").as_deref(), Some(name));
        let values: Vec<_> = group
            .select("option")
            .nodes()
            .iter()
            .map(|option| option.attr("value").unwrap().to_string())
            .collect();
        assert_eq!(values, tags);
    }

    let (dir, copy) = copy_site();
    let profile = copy.join("content/profile.toml");
    let text = std::fs::read_to_string(&profile)
        .unwrap()
        .replacen(r#"tags = ["AWS","#, r#"tags = ["MCP", "AWS","#, 1);
    std::fs::write(&profile, text).unwrap();
    let result = run(&copy, &dir.path().join("dist"), false);
    assert!(!result.status.success());
    assert!(String::from_utf8_lossy(&result.stderr).contains("tag `MCP` appears in more than one filter row"));
}

#[test]
fn experiments_are_nested_in_their_group() {
    let (_dir, out) = built();
    let home = page(&out, "index.html");
    assert_eq!(
        links(&home, "#algebraic-context a[href*='/experiments/']"),
        ["/experiments/g001/"]
    );
    let site: Site = serde_json::from_str(&read(&out, "data/site.json")).unwrap();
    assert_eq!(site.experiment_groups.len(), 1);
    let group = &site.experiment_groups[0];
    let ids = ["E009-E010", "E015-E017", "E018-E025", "E020-E026", "E022-E023", "E024"];
    assert_eq!(group.experiments.iter().map(|e| e.id.as_str()).collect::<Vec<_>>(), ids);
    let report = page(&out, "experiments/g001/index.html");
    let expected: Vec<_> = ids
        .iter()
        .map(|id| format!("/experiments/{}/", id.to_lowercase()))
        .collect();
    assert_eq!(links(&report, ".dot-plot a"), expected);
    assert_eq!(links(&report, ".summary-table a"), expected);
    let conditions = report.select(".dot-plot a").text();
    assert!(conditions.contains("Generation · fresh codebase · 7 declarative stages · z3-checked algebra"));
    assert!(conditions.contains("Generation · fresh codebase · 5 imperative stages · z3-checked algebra"));
    let llms = read(&out, "llms.txt");
    assert!(llms.contains(&format!("### G001: {}", group.question)));
    assert!(llms.contains(&format!("Hypothesis: {}", group.hypothesis)));
    let condition = page(&out, "experiments/e022-e023/index.html");
    assert!(
        condition
            .select(".meta")
            .text()
            .contains("5 questions · z3-checked algebra · Result: not supported")
    );
    assert!(
        condition
            .select(".back")
            .text()
            .contains("Experiments / G001 / E022-E023")
    );
    assert_eq!(links(&condition, ".back"), ["/experiments/g001/"]);
    assert_eq!(
        condition.select(".meta a[href='/experiments/g001/']").text().as_ref(),
        group.question
    );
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

    let home = page(&out, "index.html");
    assert!(home.select("#experiments + #self-study + #project-list").exists());
    assert!(home.select("nav a[href='/#self-study']").exists());
    let llms = read(&out, "llms.txt");
    assert!(llms.contains("## Self-study"));
    let full = read(&out, "llms-full.txt");
    assert!(full.contains("[FEVER dataset](https://fever.ai/dataset/fever.html)"));
    assert!(full.contains("Qwen3-8B-FP8 on an RTX 5060 Ti"));
    assert!(out.join("static/lessons.js").is_file());
    for (slug, other, title, demo, practice, total) in [
        (
            slugs[0],
            slugs[1],
            "Inference engineering",
            "ccv",
            "inference-engineering-practice",
            35,
        ),
        (
            slugs[1],
            slugs[0],
            "AI & ML fundamentals",
            "notebook",
            "ai-ml-fundamentals-practice",
            42,
        ),
    ] {
        assert!(
            home.select(&format!("#self-study a[href='/self-study/{slug}/']"))
                .exists()
        );
        assert!(llms.contains(&format!("/self-study/{slug}.md")));
        let repo = format!("https://github.com/mike-reese/{practice}");
        assert!(llms.contains(&repo));
        let course = page(&out, &format!("self-study/{slug}/index.html"));
        assert_eq!(course.select("h1").text().as_ref(), title);
        assert!(course.select(&format!(".prose a[href='{repo}']")).exists());
        assert_eq!(links(&course, ".back"), ["/#self-study"]);
        assert_eq!(
            links(&course, ".class-top .actions a"),
            [format!("/demos/{demo}/"), "#syllabus".into()]
        );
        assert_eq!(
            links(&course, "#syllabus .course-nav"),
            [format!("/self-study/{other}/#syllabus")]
        );
        assert!(course.select("#syllabus input#look-lesson[type=search]").exists());
        assert_eq!(course.select("#lesson-progress option").length(), 4);
        assert!(course.select("#all-lessons[aria-expanded=false]").exists());
        assert_eq!(course.select("#syllabus li[data-stage]").length(), total);
        assert!(course.select("script[src='/static/lessons.js']").exists());
        if slug == slugs[0] {
            assert_eq!(links(&course, "nav.next a"), ["/self-study/ai-ml-fundamentals/"]);
        }
    }
    for path in [
        "index.html",
        "llms.txt",
        "llms-full.txt",
        "data/site.json",
        "self-study/ai-ml-fundamentals/index.html",
        "self-study/inference-engineering-fundamentals/index.html",
    ] {
        let text = read(&out, path);
        for private in [
            "github.com/mike-reese/inference-engineering-fundamentals",
            "github.com/mike-reese/telos-ml-fundamentals",
            "/home/mike/",
        ] {
            assert!(!text.contains(private), "{path} leaked {private}");
        }
    }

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
fn courses_reject_local_notebook_paths_and_duplicate_topic_anchors() {
    let (dir, copy) = copy_site();
    let path = "data/courses/ai-ml-fundamentals.json";
    let course: Value = serde_json::from_str(&read(&copy, path)).unwrap();
    let mut private = course.clone();
    private["groups"][0]["lessons"][0]["notebooks"] = json!(["/home/mike/notes.ipynb"]);
    let mut duplicate = course;
    duplicate["groups"][0]["lessons"][1]["code"] = json!("f01");
    for (input, error) in [
        (private, "expected a public notebook filename"),
        (duplicate, "duplicate topic f01"),
    ] {
        std::fs::write(copy.join(path), input.to_string()).unwrap();
        let result = run(&copy, &dir.path().join("dist"), true);
        let stderr = String::from_utf8_lossy(&result.stderr);
        assert!(!result.status.success() && stderr.contains(error), "{stderr}");
    }
}

const DEMOS: &[&str] = &[
    "agent-queue",
    "algebra",
    "ccv",
    "command-center",
    "decisions",
    "eval-lab",
    "fitment",
    "flywheel",
    "inference",
    "merge-train",
    "ml",
    "notebook",
    "ontology",
    "studio",
    "telos",
];

#[test]
fn demos_are_linked_copied_and_listed_in_sitemap() {
    let (_dir, out) = built();
    let directory = page(&out, "tracks/devrel/index.html");
    let demos = links(&directory, ".demo-directory a[target='_blank'][rel~='noopener']");
    let sitemap = read(&out, "sitemap.xml");
    for slug in DEMOS {
        assert!(demos.contains(&format!("/demos/{slug}/")), "no demo link for {slug}");
        assert!(out.join(format!("demos/{slug}/index.html")).is_file());
        assert!(
            sitemap.contains(&format!("<loc>https://mikereese.dev/demos/{slug}/</loc>")),
            "sitemap missing demo {slug}"
        );
    }
    for area in ["map", "signals", "slice", "wbr"] {
        assert!(demos.contains(&format!("/demos/command-center/#{area}")));
    }
    let module = std::fs::read(out.join("demos/merge-train/merge_train_wasm.wasm")).unwrap();
    assert!(module.starts_with(b"\0asm"));
}

#[test]
fn inference_replay_stays_self_contained_after_edge_delivery() {
    let (_dir, out) = built();
    let viewer = read(&out, "demos/ccv/index.html");
    assert!(viewer.contains("connect-src 'none'"));
    let headers = read(&out, "_headers");
    let mut rules = headers.lines();
    assert_eq!(rules.next(), Some("/demos/ccv/"));
    let cache_control = rules.next().unwrap().trim().strip_prefix("Cache-Control: ").unwrap();
    assert!(
        cache_control
            .split(',')
            .any(|directive| directive.trim() == "no-transform")
    );
}

#[test]
fn equipment_pages_offer_the_storefront_and_the_matching_graph() {
    let (_dir, out) = built();
    for (slug, controls, scripts) in [
        (
            "storefront-fitment-filter",
            &[
                "input#shop-search[type=search]",
                "input#compatible[type=checkbox]",
                "button#open-cart",
                "button#open-orders",
                "select#probe-machine",
                "select#probe-variant",
            ][..],
            &["catalog", "equipment", "graph", "shop"][..],
        ),
        (
            "compatibility-engine",
            &["select#machine-type", "select#product-type", "button#original-pair"][..],
            &["catalog", "graph", "engine"][..],
        ),
    ] {
        let doc = page(&out, &format!("work/{slug}/index.html"));
        assert_eq!(doc.select("#fit-graph").length(), 1);
        for selector in controls {
            assert_eq!(doc.select(selector).length(), 1, "{slug}: {selector}");
        }
        let sources: Vec<_> = doc
            .select("script[src*='/demos/fitment/']")
            .nodes()
            .iter()
            .map(|node| node.attr("src").unwrap().to_string())
            .collect();
        let expected: Vec<_> = scripts
            .iter()
            .map(|script| format!("/demos/fitment/{script}.js"))
            .collect();
        assert_eq!(sources, expected, "{slug}");
        for source in sources {
            assert!(out.join(&source[1..]).is_file(), "{source}");
        }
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
        ["loop-harness", "gas-city", "telos", "experiment-harness"]
    );

    let llms = read(&out, "llms.txt");
    let full = read(&out, "llms-full.txt");
    let sitemap = read(&out, "sitemap.xml");
    assert!(llms.contains("## Role tracks"));

    for track in &site.tracks {
        let doc = page(&out, &format!("tracks/{}/index.html", track.slug));
        let md = read(&out, &format!("tracks/{}.md", track.slug));
        assert_eq!(doc.select("h1").text().as_ref(), track.title);
        assert_eq!(links(&doc, "header a.download"), [RESUME]);
        assert_eq!(track.resume_url, format!("https://mikereese.dev{RESUME}"));
        assert!(md.starts_with(&format!("# {}", track.title)));
        assert!(md.contains(&format!("Résumé: {}", track.resume_url)));
        assert!(md.contains("## Lead projects"));
        assert_eq!(md.contains("## Proof points"), !track.proof_points.is_empty());
        assert_eq!(md.contains("## Honest gaps"), !track.gaps.is_empty());
        for slug in &track.lead_projects {
            assert!(md.contains(&format!("/work/{slug}.md")));
        }
        if track.slug == "devrel" {
            assert_eq!(doc.select(".demo-directory section").length(), 4);
            assert_eq!(
                links(&doc, ".demo-directory a[href^='/work/']"),
                ["/work/storefront-fitment-filter/", "/work/compatibility-engine/"]
            );
        } else {
            let projects: Vec<_> = track
                .lead_projects
                .iter()
                .map(|slug| format!("/work/{slug}/"))
                .collect();
            assert_eq!(links(&doc, ".prose h2 a"), projects);
            assert_eq!(doc.select(".prose a[href*='/tracks/']").length(), site.tracks.len() - 1);
        }
        let demos = links(&doc, "main a[href*='/demos/']");
        for demo in &track.lead_demos {
            assert!(md.contains(demo));
            assert!(
                demos.contains(&demo.strip_prefix(&site.url).unwrap().to_owned()),
                "{} missing {demo}",
                track.slug
            );
        }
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
}

#[test]
fn role_tracks_export_optional_evidence_and_reject_unknown_projects() {
    let (dir, copy) = copy_site();
    let track_file = copy.join("content/tracks/agents.toml");
    let text = std::fs::read_to_string(&track_file)
        .unwrap()
        .replace("proof_points = []", r#"proof_points = ["Test evidence"]"#)
        .replace("gaps = []", r#"gaps = ["Test limitation"]"#);
    std::fs::write(&track_file, &text).unwrap();
    let out = dir.path().join("dist");
    let result = run(&copy, &out, false);
    assert!(result.status.success(), "{}", String::from_utf8_lossy(&result.stderr));
    for path in ["tracks/agents.md", "llms-full.txt"] {
        let md = read(&out, path);
        assert!(md.contains("## Proof points\n\n- Test evidence"), "{path}");
        assert!(md.contains("## Honest gaps\n\n- Test limitation"), "{path}");
    }
    let broken = text.replace(r#""loop-harness""#, r#""nonexistent-project""#);
    std::fs::write(&track_file, broken).unwrap();
    let result = run(&copy, &dir.path().join("dist"), false);
    assert!(!result.status.success());
    assert!(
        String::from_utf8_lossy(&result.stderr)
            .contains("lead project `nonexistent-project` names no file in content/work/")
    );
}
