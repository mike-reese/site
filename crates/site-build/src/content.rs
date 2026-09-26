//! Loads `content/`: the profile, one Markdown file per project and per experiment.

use std::path::{Path, PathBuf};

use anyhow::{Context, Result, bail};
use serde::{Deserialize, Serialize};
use site_core::{ExperimentGroup, Profile};

use crate::markup;

#[derive(Deserialize)]
pub struct ProfileFile {
    pub site: SiteMeta,
    pub work: WorkMeta,
    pub profile: Profile,
}

#[derive(Deserialize)]
pub struct WorkMeta {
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
    pub agentic: f64,
    /// Projects that share a group are listed together under its name.
    pub group: Option<String>,
    /// Tags; each must appear in one of the `[[work.filters]]` rows in `content/profile.toml`.
    #[serde(default)]
    pub tags: Vec<String>,
}

#[derive(Deserialize, Clone)]
pub struct ExperimentMeta {
    pub id: String,
    /// The id of a group in `content/experiments/groups.toml`.
    pub group: String,
    /// What this experiment varies within its group.
    pub condition: String,
    pub title: String,
    pub date: String,
    pub status: String,
    pub summary: String,
    /// False for experiments listed with a one-line summary but no page of their own.
    #[serde(default = "yes")]
    pub page: bool,
    pub chart: Option<ChartSpec>,
}

fn yes() -> bool {
    true
}

/// Which run, metric and arms an experiment's chart draws from its exported data.
#[derive(Deserialize, Clone)]
pub struct ChartSpec {
    pub data: String,
    pub run: String,
    pub score: String,
    pub score_label: String,
    #[serde(default)]
    pub score_min: f64,
    pub cost: String,
    pub cost_label: String,
    /// `[key, label]`; the first arm is the control.
    pub arms: Vec<(String, String)>,
}

pub struct Page<M> {
    pub slug: String,
    pub meta: M,
    pub body: String,
}

#[derive(Deserialize)]
struct GroupsFile {
    groups: Vec<ExperimentGroup>,
}

pub struct Content {
    pub profile: ProfileFile,
    pub work: Vec<Page<ProjectMeta>>,
    pub experiments: Vec<Page<ExperimentMeta>>,
    /// In the order of `content/experiments/groups.toml`.
    pub experiment_groups: Vec<ExperimentGroup>,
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
    // Most agentic first; ties by title.
    work.sort_by(|a, b| {
        b.meta
            .agentic
            .total_cmp(&a.meta.agentic)
            .then_with(|| a.meta.title.cmp(&b.meta.title))
    });

    let mut experiments: Vec<Page<ExperimentMeta>> = pages(root, "content/experiments", &mut drafts)?;
    let groups_text = std::fs::read_to_string(root.join("content/experiments/groups.toml"))
        .context("reading content/experiments/groups.toml")?;
    drafts.extend(markup::drafts_in("content/experiments/groups.toml", &groups_text));
    let experiment_groups = toml::from_str::<GroupsFile>(&groups_text)
        .context("parsing content/experiments/groups.toml")?
        .groups;
    let group_index = |id: &str| experiment_groups.iter().position(|g| g.id == id);
    if let Some(e) = experiments.iter().find(|e| group_index(&e.meta.group).is_none()) {
        bail!(
            "content/experiments/{}.md: group `{}` is not in groups.toml",
            e.slug,
            e.meta.group
        );
    }
    if let Some(g) = experiment_groups
        .iter()
        .find(|g| !experiments.iter().any(|e| e.meta.group == g.id))
    {
        bail!("content/experiments/groups.toml: group `{}` has no experiments", g.id);
    }
    // By group, then in the order the experiments were run.
    experiments.sort_by(|a, b| {
        group_index(&a.meta.group)
            .cmp(&group_index(&b.meta.group))
            .then_with(|| a.meta.id.cmp(&b.meta.id))
    });

    Ok(Content {
        profile,
        work,
        experiments,
        experiment_groups,
        drafts,
    })
}

fn pages<M: for<'de> Deserialize<'de>>(root: &Path, dir: &str, drafts: &mut Vec<String>) -> Result<Vec<Page<M>>> {
    let mut paths: Vec<PathBuf> = std::fs::read_dir(root.join(dir))
        .with_context(|| format!("reading {dir}"))?
        .filter_map(|e| e.ok().map(|e| e.path()))
        .filter(|p| p.extension().is_some_and(|x| x == "md"))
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
