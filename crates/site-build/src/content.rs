//! Loads `content/`: the profile, projects, experiments, self-study tracks, and role tracks.

use std::collections::{BTreeMap, HashSet};
use std::path::{Path, PathBuf};

use anyhow::{Context, Result, bail};
use serde::{Deserialize, Serialize};
use site_core::Profile;

use crate::{findings, markup};

#[derive(Deserialize)]
pub struct ProfileFile {
    pub site: SiteMeta,
    pub work: WorkMeta,
    pub profile: Profile,
}

#[derive(Deserialize)]
pub struct WorkMeta {
    /// The slug of the project shown under Current work, if any.
    pub current: Option<String>,
    /// The filter rows above Selected work, in display order.
    pub filters: Vec<FilterRow>,
}

#[derive(Deserialize, Serialize, Clone)]
pub struct FilterRow {
    pub name: String,
    pub tags: Vec<String>,
}

impl WorkMeta {
    /// Every filter tag, row by row, in display order.
    pub fn tags(&self) -> Vec<&String> {
        self.filters.iter().flat_map(|row| &row.tags).collect()
    }
}

#[derive(Deserialize)]
pub struct SiteMeta {
    pub url: String,
}

#[derive(Deserialize, Clone)]
pub struct ProjectMeta {
    pub title: String,
    pub headline: String,
    pub org: String,
    pub period: String,
    pub role: String,
    pub stack: Vec<String>,
    pub summary: String,
    /// Where the project sits between fully deterministic (0) and fully agentic (1).
    #[serde(default)]
    pub agentic: f64,
    /// Explicit display order on the home page (lowest first, ties by title).
    #[serde(default)]
    pub order: u32,
    /// Projects that share a group are listed together under its name.
    pub group: Option<String>,
    /// Tags; each must appear in one of the `[[work.filters]]` rows in `content/profile.toml`.
    #[serde(default)]
    pub tags: Vec<String>,
}

#[derive(Deserialize, Clone)]
pub struct StudyMeta {
    pub title: String,
    pub headline: String,
    pub period: String,
    pub status: String,
    pub focus: String,
    pub stack: Vec<String>,
    pub summary: String,
    pub repo_label: Option<String>,
    pub repo_url: Option<String>,
    #[serde(default)]
    pub order: u32,
}

#[derive(Deserialize, Clone)]
pub struct ExperimentMeta {
    pub id: String,
    /// What this experiment varies within its group. Taken from the group's data when the
    /// data has a condition with this id.
    pub condition: Option<String>,
    pub title: String,
    pub date: String,
    /// Taken from the group's data when the data has a condition with this id.
    pub status: Option<String>,
    pub summary: String,
    /// What a docs form gave the agent in this condition, where it differs from the group's
    /// `[forms]`, by form.
    #[serde(default)]
    pub given: BTreeMap<String, String>,
    /// False for experiments listed with a one-line summary but no page of their own.
    #[serde(default = "yes")]
    pub page: bool,
}

fn yes() -> bool {
    true
}

pub struct Page<M> {
    pub slug: String,
    pub meta: M,
    pub body: String,
}

/// `content/experiments/<group>/group.toml`.
#[derive(Deserialize)]
struct GroupFile {
    question: String,
    hypothesis: String,
    /// The group's finding, in words: the title of its page.
    finding: Option<String>,
    /// The group's exported findings, relative to the site root.
    data: Option<String>,
    /// The arms: each docs form's label and what it gives the agent, and which the
    /// hypothesis is about.
    #[serde(flatten)]
    arms: findings::Arms,
}

/// One experiment group: a folder holding `group.toml`, an optional `group.md` (the group's
/// own page), and one Markdown file per experiment.
pub struct GroupPages {
    pub id: String,
    pub question: String,
    pub hypothesis: String,
    pub finding: Option<String>,
    pub data: Option<String>,
    pub arms: findings::Arms,
    /// The body of `group.md`, when the group has a page.
    pub body: Option<String>,
    /// In the order the experiments were run.
    pub experiments: Vec<Page<ExperimentMeta>>,
}

#[derive(Deserialize, Clone)]
pub struct TrackMeta {
    #[serde(default)]
    pub order: u32,
    pub title: String,
    pub headline: String,
    pub audience: String,
    pub summary: String,
    pub lead_projects: Vec<String>,
    #[serde(default)]
    pub lead_project_summaries: BTreeMap<String, String>,
    #[serde(default)]
    pub lead_demos: Vec<String>,
    #[serde(default)]
    pub suppressed_topics: Vec<String>,
    #[serde(default)]
    pub proof_points: Vec<String>,
    #[serde(default)]
    pub gaps: Vec<String>,
    pub resume_url: String,
}

pub struct TrackFile {
    pub slug: String,
    pub meta: TrackMeta,
}

pub struct Content {
    pub profile: ProfileFile,
    pub work: Vec<Page<ProjectMeta>>,
    /// In folder-name order.
    pub experiment_groups: Vec<GroupPages>,
    /// In explicit display order, ties by title.
    pub self_study: Vec<Page<StudyMeta>>,
    /// Audience-routed career tracks, in explicit display order.
    pub tracks: Vec<TrackFile>,
    /// Every draft marker, as `file:line: value`.
    pub drafts: Vec<String>,
}

pub fn load(root: &Path) -> Result<Content> {
    let mut drafts = Vec::new();
    let profile_path = root.join("content/profile.toml");
    let profile_text =
        std::fs::read_to_string(&profile_path).with_context(|| format!("reading {}", profile_path.display()))?;
    drafts.extend(markup::drafts_in("content/profile.toml", &profile_text));
    let profile: ProfileFile = toml::from_str(&profile_text).context("parsing content/profile.toml")?;

    let mut work: Vec<Page<ProjectMeta>> = pages(root, "content/work", &mut drafts)?;
    if let Some(p) = work.iter().find(|p| !(0.0..=1.0).contains(&p.meta.agentic)) {
        bail!(
            "content/work/{}.md: `agentic = {}` must be between 0 and 1",
            p.slug,
            p.meta.agentic
        );
    }
    if let Some(slug) = &profile.work.current
        && !work.iter().any(|p| &p.slug == slug)
    {
        bail!("content/profile.toml: `current = \"{slug}\"` under [work] names no file in content/work/");
    }
    let known = profile.work.tags();
    if let Some(t) = known
        .iter()
        .enumerate()
        .find_map(|(i, t)| known[..i].contains(t).then_some(t))
    {
        bail!("content/profile.toml: tag `{t}` appears in more than one filter row");
    }
    for p in &mut work {
        if let Some(t) = p.meta.tags.iter().find(|t| !known.contains(t)) {
            bail!(
                "content/work/{}.md: tag `{t}` is not in any `[[work.filters]]` row of content/profile.toml",
                p.slug
            );
        }
        p.meta.tags.sort_by_key(|t| known.iter().position(|x| *x == t));
    }
    // Explicit display order first; ties by title.
    work.sort_by(|a, b| {
        a.meta
            .order
            .cmp(&b.meta.order)
            .then_with(|| a.meta.title.cmp(&b.meta.title))
    });

    let experiment_groups = experiment_groups(root, &mut drafts)?;
    let mut self_study: Vec<Page<StudyMeta>> = pages(root, "content/self-study", &mut drafts)?;
    for s in &self_study {
        if s.meta.repo_label.is_some() != s.meta.repo_url.is_some() {
            bail!(
                "content/self-study/{}.md: set both `repo_label` and `repo_url`, or neither",
                s.slug
            );
        }
    }
    self_study.sort_by(|a, b| {
        a.meta
            .order
            .cmp(&b.meta.order)
            .then_with(|| a.meta.title.cmp(&b.meta.title))
    });

    let tracks = load_tracks(root, &work, &mut drafts)?;

    Ok(Content {
        profile,
        work,
        experiment_groups,
        self_study,
        tracks,
        drafts,
    })
}

fn load_tracks(root: &Path, work: &[Page<ProjectMeta>], drafts: &mut Vec<String>) -> Result<Vec<TrackFile>> {
    let dir = root.join("content/tracks");
    if !dir.exists() {
        return Ok(Vec::new());
    }
    let mut paths: Vec<PathBuf> = std::fs::read_dir(&dir)
        .context("reading content/tracks")?
        .filter_map(|e| e.ok().map(|e| e.path()))
        .filter(|p| p.extension().is_some_and(|x| x == "toml"))
        .collect();
    paths.sort();

    let work_slugs: HashSet<&str> = work.iter().map(|p| p.slug.as_str()).collect();
    let mut seen_slugs = HashSet::new();
    let mut tracks = Vec::new();
    for path in paths {
        let filename = path.file_name().unwrap().to_string_lossy().to_string();
        let label = format!("content/tracks/{filename}");
        let text = std::fs::read_to_string(&path).with_context(|| format!("reading {label}"))?;
        drafts.extend(markup::drafts_in(&label, &text));
        let meta: TrackMeta = toml::from_str(&text).with_context(|| format!("parsing {label}"))?;
        let slug = path.file_stem().unwrap().to_string_lossy().to_string();
        if !seen_slugs.insert(slug.to_ascii_lowercase()) {
            bail!("{label}: duplicate track slug `{slug}`");
        }
        if meta.lead_projects.is_empty() {
            bail!("{label}: `lead_projects` must name at least one project in content/work/");
        }
        for proj in &meta.lead_projects {
            if !work_slugs.contains(proj.as_str()) {
                bail!("{label}: lead project `{proj}` names no file in content/work/");
            }
        }
        for proj in meta.lead_project_summaries.keys() {
            if !meta.lead_projects.contains(proj) {
                bail!("{label}: `lead_project_summaries` key `{proj}` is not in `lead_projects`");
            }
        }
        tracks.push(TrackFile { slug, meta });
    }
    tracks.sort_by(|a, b| {
        a.meta
            .order
            .cmp(&b.meta.order)
            .then_with(|| a.meta.title.cmp(&b.meta.title))
    });
    Ok(tracks)
}

/// Every experiment lives in a group folder: `content/experiments/<group>/`, holding
/// `group.toml` and one Markdown file per experiment. A loose experiment file is an error.
fn experiment_groups(root: &Path, drafts: &mut Vec<String>) -> Result<Vec<GroupPages>> {
    let mut folders = Vec::new();
    for entry in std::fs::read_dir(root.join("content/experiments")).context("reading content/experiments")? {
        let path = entry?.path();
        let name = path.file_name().unwrap().to_string_lossy().to_string();
        if path.is_dir() {
            folders.push(name);
        } else if name.ends_with(".md") {
            bail!("content/experiments/{name}: an experiment must sit in a group folder, content/experiments/<group>/");
        }
    }
    folders.sort();

    let mut groups = Vec::new();
    let mut ids = std::collections::HashSet::new();
    for id in folders {
        let dir = format!("content/experiments/{id}");
        let text = std::fs::read_to_string(root.join(&dir).join("group.toml"))
            .with_context(|| format!("reading {dir}/group.toml; every group folder needs one"))?;
        drafts.extend(markup::drafts_in(&format!("{dir}/group.toml"), &text));
        let meta: GroupFile = toml::from_str(&text).with_context(|| format!("parsing {dir}/group.toml"))?;
        let body = match std::fs::read_to_string(root.join(&dir).join(GROUP_PAGE)) {
            Ok(text) => {
                drafts.extend(markup::drafts_in(&format!("{dir}/{GROUP_PAGE}"), &text));
                Some(text.trim().to_string())
            }
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => None,
            Err(e) => return Err(e).with_context(|| format!("reading {dir}/{GROUP_PAGE}")),
        };
        let mut experiments: Vec<Page<ExperimentMeta>> = pages(root, &dir, drafts)?;
        if experiments.is_empty() {
            bail!("{dir}: the group has no experiments");
        }
        if let Some(e) = experiments.iter().find(|e| !ids.insert(e.meta.id.clone())) {
            bail!("{dir}/{}.md: experiment id `{}` is used twice", e.slug, e.meta.id);
        }
        experiments.sort_by(|a, b| a.meta.id.cmp(&b.meta.id));
        groups.push(GroupPages {
            id,
            question: meta.question,
            hypothesis: meta.hypothesis,
            finding: meta.finding,
            data: meta.data,
            arms: meta.arms,
            body,
            experiments,
        });
    }
    Ok(groups)
}

/// A group's own page, beside `group.toml`. It is not an experiment.
const GROUP_PAGE: &str = "group.md";

fn pages<M: for<'de> Deserialize<'de>>(root: &Path, dir: &str, drafts: &mut Vec<String>) -> Result<Vec<Page<M>>> {
    let mut paths: Vec<PathBuf> = std::fs::read_dir(root.join(dir))
        .with_context(|| format!("reading {dir}"))?
        .filter_map(|e| e.ok().map(|e| e.path()))
        .filter(|p| p.extension().is_some_and(|x| x == "md"))
        .filter(|p| p.file_name().is_some_and(|n| n != GROUP_PAGE))
        .collect();
    paths.sort();
    paths
        .into_iter()
        .map(|path| {
            let label = format!("{dir}/{}", path.file_name().unwrap().to_string_lossy());
            let text = std::fs::read_to_string(&path).with_context(|| format!("reading {label}"))?;
            drafts.extend(markup::drafts_in(&label, &text));
            let (front, body) =
                split_front_matter(&text).with_context(|| format!("{label}: expected +++ TOML front matter"))?;
            let meta = toml::from_str(front).with_context(|| format!("parsing the front matter of {label}"))?;
            let slug = path.file_stem().unwrap().to_string_lossy().to_string();
            Ok(Page {
                slug,
                meta,
                body: body.trim().to_string(),
            })
        })
        .collect()
}

fn split_front_matter(text: &str) -> Option<(&str, &str)> {
    let rest = text.strip_prefix("+++\n")?;
    let end = rest.find("\n+++")?;
    let body = &rest[end + 4..];
    Some((&rest[..end], body.strip_prefix('\n').unwrap_or(body)))
}
