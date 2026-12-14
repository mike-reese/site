use serde::{Deserialize, Serialize};
use serde_json::Value;

/// Everything the MCP server knows about the site. Written by the build to `data/site.json`.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Site {
    pub url: String,
    pub profile: Profile,
    pub work: Vec<Project>,
    /// The slug of the project Mike is focused on now, shown under Current work.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub current_work: Option<String>,
    /// Each group asks one causal question and holds the experiments that test it.
    pub experiment_groups: Vec<ExperimentGroup>,
    /// Structured self-study curricula, notebook tracks, and practice logs.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub self_study: Vec<StudyEntry>,
    /// Audience-routed career tracks for hiring managers and recruiter agents.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub tracks: Vec<Track>,
    /// The résumé in JSON Resume format.
    pub resume: Value,
    pub files: Files,
}

/// Machine-readable entry points, as absolute URLs.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Files {
    pub llms_txt: String,
    pub llms_full_txt: String,
    pub resume_json: String,
    pub mcp: String,
    pub agents_page: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Profile {
    pub name: String,
    pub headline: String,
    pub about: String,
    pub email: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub location: Option<String>,
    #[serde(default)]
    pub links: Vec<Link>,
    #[serde(default)]
    pub experience: Vec<Role>,
    #[serde(default)]
    pub skills: Vec<SkillGroup>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Link {
    pub label: String,
    pub url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Role {
    pub org: String,
    pub role: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub start: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub end: Option<String>,
    pub summary: String,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub highlights: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SkillGroup {
    pub name: String,
    pub keywords: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Project {
    pub slug: String,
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
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub group: Option<String>,
    /// Infrastructure tags, such as AWS or Rust.
    #[serde(default)]
    pub tags: Vec<String>,
    pub url: String,
    pub markdown_url: String,
    /// The write-up body in Markdown, with absolute links.
    pub markdown: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StudyEntry {
    pub slug: String,
    pub title: String,
    pub headline: String,
    pub period: String,
    pub status: String,
    pub focus: String,
    pub stack: Vec<String>,
    pub summary: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub repo_label: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub repo_url: Option<String>,
    pub url: String,
    pub markdown_url: String,
    /// The write-up body in Markdown, with absolute links.
    pub markdown: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Track {
    pub slug: String,
    pub title: String,
    pub headline: String,
    pub audience: String,
    pub summary: String,
    pub lead_projects: Vec<String>,
    pub lead_demos: Vec<String>,
    pub suppressed_topics: Vec<String>,
    pub proof_points: Vec<String>,
    pub gaps: Vec<String>,
    pub resume_url: String,
    pub url: String,
    pub markdown_url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Experiment {
    pub id: String,
    /// What this experiment varies within its group, e.g. "Retrieval · 400k-line codebase".
    pub condition: String,
    /// The finding, stated as a sentence.
    pub title: String,
    pub date: String,
    pub status: String,
    pub summary: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub url: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub markdown_url: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub markdown: Option<String>,
    /// The exported measurements behind the result.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub data_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExperimentGroup {
    pub id: String,
    /// The causal question the group tests.
    pub question: String,
    pub hypothesis: String,
    /// The group's finding, in words: the title of its page.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub finding: Option<String>,
    /// The group's own page: its result across conditions.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub url: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub markdown_url: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub markdown: Option<String>,
    /// The exported findings behind every result in the group.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub data_url: Option<String>,
    /// The conditions the question was tested under, in the order they were run.
    pub experiments: Vec<Experiment>,
}

impl Site {
    /// The project Mike is focused on now.
    pub fn current_work(&self) -> Option<&Project> {
        let slug = self.current_work.as_deref()?;
        self.work.iter().find(|w| w.slug == slug)
    }

    /// Every experiment with the group that holds it.
    pub fn experiments(&self) -> impl Iterator<Item = (&ExperimentGroup, &Experiment)> {
        self.experiment_groups
            .iter()
            .flat_map(|g| g.experiments.iter().map(move |e| (g, e)))
    }
}

/// `mcp/server.json`.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ServerSpec {
    pub name: String,
    pub title: String,
    pub version: String,
    pub instructions: String,
    pub tools: Vec<ToolSpec>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ToolSpec {
    pub name: String,
    pub title: String,
    pub description: String,
    pub input_schema: Value,
    pub annotations: Value,
}

impl ToolSpec {
    /// `contact_me(company, opportunity, [contact_name])`: required arguments first, optional ones bracketed.
    pub fn signature(&self) -> String {
        let props = self.input_schema["properties"].as_object();
        let required: Vec<&str> = self.input_schema["required"]
            .as_array()
            .map(|r| r.iter().filter_map(Value::as_str).collect())
            .unwrap_or_default();
        let mut args: Vec<String> = required.iter().map(|r| r.to_string()).collect();
        if let Some(props) = props {
            args.extend(
                props
                    .keys()
                    .filter(|k| !required.contains(&k.as_str()))
                    .map(|k| format!("[{k}]")),
            );
        }
        format!("{}({})", self.name, args.join(", "))
    }
}
