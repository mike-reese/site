//! Experiment findings: one group's exported data, `data/experiments/<group>.json`, written by
//! the harness's `notebooks/export_findings.py`, and the tables and figure drawn from it.
//! No result number is typed by hand.
//!
//! Pages show everything by arm. The arms a hypothesis is about are set apart: a bordered card,
//! and a bordered row in every table.
//!
//! A page names what it shows with markers. A condition page: `{{arms}}`, `{{setup}}`,
//! `{{result}}`, `{{spread}}`, `{{totals}}`, `{{rule}}`, `{{z3}}`, `{{runs}}`, `{{reproduce}}`.
//! The group page: `{{hypothesis}}`, `{{arms}}`, `{{figure}}`, `{{effects}}`, `{{spread}}`,
//! `{{totals}}`, `{{conditions}}`, `{{reproduce}}`. Any other `{{...}}` fails the build.

use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;

use anyhow::{Context, Result, bail};
use serde::Deserialize;

use crate::markup::{self, escape};

/// What `group.toml` says about a group's arms.
#[derive(Deserialize, Clone, Default)]
pub struct Arms {
    /// The kinds of arm the group page describes, in order, by docs form.
    #[serde(default)]
    pub arms: Vec<String>,
    /// The docs forms the group's hypothesis is about. The group page marks every arm with
    /// their label.
    #[serde(default)]
    pub hypothesis_arms: Vec<String>,
    /// Each docs form an arm can be given.
    #[serde(default)]
    pub forms: BTreeMap<String, Form>,
}

#[derive(Deserialize, Clone)]
pub struct Form {
    /// What a reader calls an arm with this form. One label per kind of arm in every condition.
    pub label: String,
    /// What the form gives the agent beyond what every arm gets.
    pub given: String,
}

#[derive(Deserialize)]
pub struct Findings {
    pub group: String,
    pub conditions: Vec<Condition>,
    pub spread: PooledSpread,
    pub source: Source,
}

#[derive(Deserialize)]
pub struct Source {
    pub harness_commit: String,
    pub spec: String,
}

#[derive(Deserialize)]
pub struct PooledSpread {
    pub cells: usize,
    #[serde(default)]
    pub replicate_sets: usize,
    pub median_range: Option<f64>,
    pub max_range: Option<f64>,
    pub pooled_sd: Option<f64>,
    pub reaching_threshold: Option<usize>,
}

#[derive(Deserialize)]
pub struct Condition {
    pub id: String,
    pub label: String,
    pub card: Card,
    pub decision_rule: Rule,
    pub original_decision_rule: Option<Rule>,
    pub stages: Vec<String>,
    pub arms: Vec<ArmInfo>,
    pub hypothesis_arms: Vec<String>,
    pub varies: Vec<String>,
    pub runs: Vec<Run>,
    pub checks: Vec<Check>,
    pub verdict: String,
    pub readings: BTreeMap<String, bool>,
    pub reading_independent: bool,
    pub effect: BTreeMap<String, Effect>,
    pub spread: Spread,
}

#[derive(Deserialize)]
pub struct Card {
    pub prediction: String,
    pub falsifier: String,
}

#[derive(Deserialize)]
pub struct Rule {
    pub metric: String,
    pub supported_if_difference_at_least: f64,
    #[serde(rename = "not_supported_if_difference_at_most")]
    pub _not_supported_if_difference_at_most: f64,
}

#[derive(Deserialize)]
pub struct ArmInfo {
    pub name: String,
    pub form: Option<String>,
    pub control: bool,
}

#[derive(Deserialize)]
pub struct Run {
    pub run_id: String,
    pub experiment_id: String,
    pub started_at: String,
    pub status: String,
    pub builder: Builder,
    pub judge: Vec<String>,
    pub seed: Option<i64>,
    pub system: Repo,
    pub environment: Repo,
    pub arms: Vec<String>,
    pub stages: Vec<Stage>,
    pub totals: Vec<Total>,
}

#[derive(Deserialize)]
pub struct Builder {
    pub agent_harness: Option<String>,
    pub model_id: Option<String>,
    pub reasoning_effort: Option<String>,
}

#[derive(Deserialize)]
pub struct Repo {
    pub repository: Option<String>,
    pub commit: Option<String>,
}

#[derive(Deserialize)]
pub struct Stage {
    pub stage: usize,
    pub name: String,
    pub arms: BTreeMap<String, ArmStage>,
    pub contrasts: BTreeMap<String, Contrast>,
}

#[derive(Deserialize)]
pub struct ArmStage {
    pub status: String,
    pub score: Option<f64>,
    pub failures: Vec<String>,
    pub errors: Vec<ErrorLine>,
    pub measurements: BTreeMap<String, Measured>,
    #[serde(default)]
    pub commands: BTreeMap<String, u64>,
}

#[derive(Deserialize)]
pub struct ErrorLine {
    pub first: String,
}

#[derive(Deserialize)]
pub struct Measured {
    pub value: f64,
}

#[derive(Deserialize)]
pub struct Contrast {
    pub difference: Option<f64>,
    pub verdict: String,
}

/// One arm's entry of the observer's totals card: its tokens and time over the run.
#[derive(Deserialize)]
pub struct Total {
    pub arm: String,
    pub build_tokens: Sum,
    pub build_s: Sum,
}

#[derive(Deserialize)]
pub struct Sum {
    pub value: Option<f64>,
    pub stages: usize,
}

#[derive(Deserialize)]
pub struct Check {
    pub kind: String,
    pub arms: Vec<String>,
    pub than: String,
    pub measurement: Option<String>,
    pub require: String,
    pub verdict: bool,
    pub not_run: bool,
    /// Whether the part held under its own way of combining stages.
    pub passed: bool,
    /// Whether it would hold if stages were combined another way: `every`, `most`, `mean`.
    #[serde(default)]
    pub readings: BTreeMap<String, bool>,
    pub results: Vec<CheckResult>,
}

#[derive(Deserialize)]
pub struct CheckResult {
    pub run_id: String,
    pub arm: String,
    pub not_run: bool,
    #[serde(default)]
    pub stages: Vec<Cell>,
}

/// One stage of a check: a score difference, or a measurement and the value it is compared with.
#[derive(Deserialize)]
pub struct Cell {
    pub stage: usize,
    pub difference: Option<f64>,
    pub value: Option<f64>,
    pub than: Option<f64>,
    pub passed: bool,
}

#[derive(Deserialize, Clone)]
pub struct Effect {
    pub mean: Option<f64>,
    pub min: Option<f64>,
    pub max: Option<f64>,
}

#[derive(Deserialize)]
pub struct Spread {
    pub sets: Vec<SpreadSet>,
}

#[derive(Deserialize)]
pub struct SpreadSet {
    pub cells: Vec<SpreadCell>,
}

#[derive(Deserialize)]
pub struct SpreadCell {
    pub range: f64,
    pub reaches_threshold: bool,
}

/// A group's findings with the names a reader sees: each docs form, like `null_form`, has a
/// label, like "No docs", and a line on what it gives the agent.
pub struct Group {
    pub data: Findings,
    /// The data file, relative to the site root, like `data/experiments/G001.json`.
    pub path: String,
    pub arms: Arms,
    /// Where the harness's code lives, for a reader who wants to rerun it.
    pub repository: Option<String>,
}

pub fn load(root: &Path, path: &str, arms: &Arms, repository: Option<&str>) -> Result<Group> {
    let text = std::fs::read_to_string(root.join(path)).with_context(|| format!("reading {path}"))?;
    let data: Findings = serde_json::from_str(&text).with_context(|| format!("parsing {path}"))?;
    for c in &data.conditions {
        for a in &c.arms {
            let form = a.form.as_deref().unwrap_or(&a.name);
            if !arms.forms.contains_key(form) {
                bail!(
                    "{path}: condition {} has docs form `{form}`, which has no [forms.{form}] in group.toml",
                    c.id
                );
            }
        }
    }
    if let Some(form) = arms
        .arms
        .iter()
        .chain(&arms.hypothesis_arms)
        .find(|f| !arms.forms.contains_key(*f))
    {
        bail!("group.toml names docs form `{form}`, which has no [forms.{form}]");
    }
    Ok(Group {
        data,
        path: path.to_string(),
        arms: arms.clone(),
        repository: repository.map(str::to_string),
    })
}

/// Where an arm stands in a comparison.
#[derive(Clone, Copy, PartialEq)]
enum Role {
    Control,
    Hypothesis,
    Other,
}

impl Group {
    pub fn condition(&self, id: &str) -> Option<&Condition> {
        self.data.conditions.iter().find(|c| c.id == id)
    }

    fn form<'a>(&self, c: &'a Condition, name: &'a str) -> &'a str {
        c.arms
            .iter()
            .find(|a| a.name == name)
            .and_then(|a| a.form.as_deref())
            .unwrap_or(name)
    }

    fn arm(&self, c: &Condition, name: &str) -> String {
        self.arms
            .forms
            .get(self.form(c, name))
            .map(|f| f.label.clone())
            .unwrap_or_else(|| name.to_string())
    }

    fn control<'a>(&self, c: &'a Condition) -> &'a str {
        c.arms
            .iter()
            .find(|a| a.control)
            .map(|a| a.name.as_str())
            .unwrap_or("control")
    }

    /// The labels of the arms the group's hypothesis is about.
    fn hypothesis_labels(&self) -> Vec<&str> {
        self.arms
            .hypothesis_arms
            .iter()
            .filter_map(|f| self.arms.forms.get(f))
            .map(|f| f.label.as_str())
            .collect()
    }

    /// Whether the group's hypothesis is about an arm. Other arms are comparisons.
    fn is_hypothesis(&self, c: &Condition, name: &str) -> bool {
        self.hypothesis_labels().contains(&self.arm(c, name).as_str())
    }

    /// Replaces a condition page's markers. `given` replaces a form's line for this condition.
    pub fn condition_page(
        &self,
        c: &Condition,
        body: &str,
        given: &BTreeMap<String, String>,
        html: bool,
    ) -> Result<String> {
        let out = body
            .replace("{{arms}}", &self.condition_arms(c, given, html))
            .replace("{{setup}}", &self.setup(c))
            .replace("{{result}}", &self.result(c, html))
            .replace("{{spread}}", &self.condition_spread(c))
            .replace("{{totals}}", &self.totals(c, html))
            .replace("{{rule}}", &self.rule(c))
            .replace("{{measurement}}", &self.measurement(c))
            .replace("{{z3}}", &self.z3(c, html))
            .replace("{{runs}}", &self.runs(c))
            .replace("{{reproduce}}", &self.reproduce(Some(c)));
        unknown_markers(&out, &c.id)?;
        Ok(out)
    }

    /// Replaces the group page's markers. `urls` maps a condition id to its page.
    pub fn group_page(
        &self,
        body: &str,
        hypothesis: &str,
        urls: &BTreeMap<String, String>,
        html: bool,
    ) -> Result<String> {
        let out = body
            .replace("{{hypothesis}}", hypothesis)
            .replace("{{arms}}", &self.group_arms(html))
            .replace("{{figure}}", &if html { self.figure(urls) } else { String::new() })
            .replace("{{effects}}", &self.effects(urls, html))
            .replace("{{spread}}", &self.pooled_spread())
            .replace("{{totals}}", &self.group_totals(urls, html))
            .replace("{{conditions}}", &self.conditions(urls))
            .replace("{{reproduce}}", &self.reproduce(None));
        unknown_markers(&out, &self.data.group)?;
        Ok(out)
    }

    // A condition page

    /// One card per arm of the condition, in the manifest's order: the control first.
    fn condition_arms(&self, c: &Condition, given: &BTreeMap<String, String>, html: bool) -> String {
        let cards: Vec<(String, String, Role)> = c
            .arms
            .iter()
            .map(|a| {
                let form = self.form(c, &a.name);
                let text = given
                    .get(form)
                    .cloned()
                    .or_else(|| self.arms.forms.get(form).map(|f| f.given.clone()))
                    .unwrap_or_default();
                let role = if a.control {
                    Role::Control
                } else if self.is_hypothesis(c, &a.name) {
                    Role::Hypothesis
                } else {
                    Role::Other
                };
                (self.arm(c, &a.name), text, role)
            })
            .collect();
        cards_of(&cards, html)
    }

    fn setup(&self, c: &Condition) -> String {
        let distinct = |values: Vec<String>| -> String {
            let mut v: Vec<String> = Vec::new();
            for x in values {
                if !v.contains(&x) {
                    v.push(x);
                }
            }
            v.join(", ")
        };
        let labels = c
            .runs
            .iter()
            .map(|r| self.run_label(c, r))
            .collect::<Vec<_>>()
            .join(", ");
        let model_varies = c.builder_varies();
        let runs = if model_varies {
            format!("{} ({labels}), one per builder model", c.runs.len())
        } else if c.runs.len() > 1 {
            format!("{} ({labels}), repeats of one setup", c.runs.len())
        } else {
            format!("1 ({labels})")
        };
        let other: Vec<String> = c
            .varies
            .iter()
            .filter(|p| !builder(p))
            .map(|p| format!("`{p}`"))
            .collect();
        let runs = if other.is_empty() {
            runs
        } else {
            format!("{runs}. The setups also differ in {}", other.join(", "))
        };
        let builders = if model_varies {
            c.runs
                .iter()
                .map(|r| format!("- **{}:** {}", self.run_label(c, r), model(&r.builder)))
                .collect::<Vec<_>>()
                .join("\n")
        } else {
            format!("**Builder model:** {}", model(&c.runs[0].builder))
        };
        let harness = distinct(
            c.runs
                .iter()
                .map(|r| format!("`{}`", r.builder.agent_harness.clone().unwrap_or_default()))
                .collect(),
        );
        let judge = distinct(
            c.runs
                .iter()
                .flat_map(|r| r.judge.iter().map(|j| format!("`{j}`")))
                .collect(),
        );
        format!("**Runs:** {runs}.\n\n{builders}\n\n**Agent harness:** {harness}. **Judge:** {judge}.\n")
    }

    /// The verdict, then each part of the rule under a heading that says whether it held, with
    /// every stage of every run.
    fn result(&self, c: &Condition, html: bool) -> String {
        if c.stages.len() == 1 && c.checks.iter().filter(|ch| ch.verdict).all(|ch| ch.kind == "contrast") {
            return self.single_stage_result(c, html);
        }
        let mut s = format!("**{}.**", verdict(&c.verdict));
        if !c.reading_independent {
            let readings = c
                .readings_order()
                .iter()
                .map(|(r, p)| {
                    format!(
                        "{} {}",
                        r.to_lowercase(),
                        if *p { "supported" } else { "not supported" }
                    )
                })
                .collect::<Vec<_>>()
                .join("; ");
            s.push_str(&format!(
                " The card does not say how to combine stages, and here the verdict depends on it: {readings}."
            ));
        }
        s.push_str(" Each part of the rule must hold in every run.\n\n");
        let stages = c
            .stages
            .iter()
            .enumerate()
            .map(|(i, name)| format!("{}. `{name}`", i + 1))
            .collect::<Vec<_>>()
            .join("\n");
        s.push_str(&format!("Stages:\n\n{stages}\n\n"));

        let n = c.stages.len();
        let mut head = vec!["Run".to_string(), "Arm".into(), "Met".into()];
        if n == 1 {
            head.push("Quality Δ".to_string());
        } else {
            head.extend((1..=n).map(|i| i.to_string()));
        }
        let mut cols = vec!["w-run", "w-arm", "w-met"];
        cols.extend(std::iter::repeat_n("", n));
        let mut table = Table::new(head, cols, (2..3 + n).collect(), 1);
        let (mut measures, mut failed) = (false, false);
        for ch in c.checks.iter().filter(|ch| ch.verdict && !ch.not_run) {
            measures |= ch.kind == "fewer";
            let mut rows = Vec::new();
            for arm in &ch.arms {
                for x in ch.results.iter().filter(|x| &x.arm == arm) {
                    let run = c.runs.iter().find(|r| r.run_id == x.run_id).unwrap();
                    let met = if x.not_run {
                        "not run".to_string()
                    } else {
                        format!("{} of {}", x.stages.iter().filter(|s| s.passed).count(), x.stages.len())
                    };
                    let mut cells = vec![self.run_name(c, run), self.arm(c, arm), met];
                    for i in 1..=n {
                        cells.push(match x.stages.iter().find(|s| s.stage == i) {
                            Some(cell) => {
                                let v = match (cell.difference, cell.value, cell.than) {
                                    (Some(d), _, _) => signed(d),
                                    (None, Some(v), Some(b)) => percent(v, b),
                                    _ => "—".to_string(),
                                };
                                if cell.passed { format!("{v} ✓") } else { v }
                            }
                            None => {
                                let note = self.no_value(c, run, i, arm, &ch.than);
                                failed |= note != "—";
                                note
                            }
                        });
                    }
                    rows.push(Row {
                        cells,
                        hyp: self.is_hypothesis(c, arm),
                    });
                }
            }
            table.groups.push(Part {
                title: Some(self.clause_title(c, ch)),
                rows,
            });
        }
        let what = if measures {
            "the arm's score minus the other arm's, or its change in tokens or time"
        } else {
            "the arm's score minus the other arm's"
        };
        let failed = if failed {
            " “failed” means that arm's grade failed at that stage, so the stage has no score."
        } else {
            ""
        };
        s.push_str(&table.render(html));
        s.push_str(&format!(
            "\nEach cell is {what} at that stage. ✓ marks a stage that meets that part of the rule; Met counts them, of the stages with a value.{failed}\n"
        ));
        s
    }

    fn single_stage_result(&self, c: &Condition, html: bool) -> String {
        let control = self.control(c);
        let target = exact(c.decision_rule.supported_if_difference_at_least);
        let hypothesis = c
            .hypothesis_arms
            .iter()
            .map(|arm| self.arm(c, arm))
            .collect::<Vec<_>>()
            .join(" and ");
        let mut table = Table::new(
            ["Arm", "Quality score", "Quality Δ vs No docs"]
                .map(String::from)
                .to_vec(),
            vec!["w-arm", "", ""],
            vec![1, 2],
            0,
        );
        for run in &c.runs {
            let stage = &run.stages[0];
            let control_score = stage.arms.get(control).and_then(|arm| arm.score);
            let rows = c
                .arms
                .iter()
                .filter(|arm| run.arms.contains(&arm.name))
                .map(|arm| {
                    let score = stage.arms.get(&arm.name).and_then(|item| item.score);
                    let delta = match (score, control_score) {
                        (Some(a), Some(b)) if arm.name != control => signed3(a - b),
                        _ => "—".to_string(),
                    };
                    Row {
                        cells: vec![
                            self.arm(c, &arm.name),
                            score.map(|v| format!("{v:.3}")).unwrap_or_else(|| "—".into()),
                            delta,
                        ],
                        hyp: self.is_hypothesis(c, &arm.name),
                    }
                })
                .collect();
            table.groups.push(Part {
                title: Some(heading(&self.run_name(c, run), None)),
                rows,
            });
        }
        format!(
            "**{}.** {hypothesis} needed a quality gain of at least {target} over No docs in each run.\n\n{}\nQuality Δ is arm score minus No docs score in the same run. A positive value favors the named arm; a negative value favors No docs.\n",
            verdict(&c.verdict),
            table.render(html)
        )
    }

    /// A heading for one part of the rule: what it asks and whether it held.
    fn clause_title(&self, c: &Condition, ch: &Check) -> (String, String) {
        if !ch.verdict {
            let arms = ch.arms.iter().map(|a| self.arm(c, a)).collect::<Vec<_>>().join(" and ");
            let text = format!(
                "Not counted: {arms} against {}, the card's own comparison",
                self.arm(c, &ch.than)
            );
            return heading(&text, None);
        }
        let text = format!("{}, in every run: {}", capitalize(&self.needs(c, ch)), outcome(ch));
        heading(&text, Some(ch.passed))
    }

    /// Why a stage has no value for an arm against another: whose grade failed.
    fn no_value(&self, c: &Condition, r: &Run, stage: usize, arm: &str, other: &str) -> String {
        let failed = |name: &str| {
            r.stages
                .iter()
                .find(|s| s.stage == stage)
                .and_then(|s| s.arms.get(name))
                .is_some_and(|a| a.status != "completed")
        };
        match (failed(arm), failed(other)) {
            (true, true) => "both failed".to_string(),
            (true, false) => "failed".to_string(),
            (false, true) => format!("{} failed", self.arm(c, other)),
            _ => "—".to_string(),
        }
    }

    /// What one check asks of its arms, as a clause: "Algebraic docs must score at least 0.1 above No docs in every graded stage".
    fn needs(&self, c: &Condition, ch: &Check) -> String {
        let arms = ch.arms.iter().map(|a| self.arm(c, a)).collect::<Vec<_>>().join(" and ");
        let each = if ch.arms.len() > 1 { " each" } else { "" };
        let than = self.arm(c, &ch.than);
        let scope = if ch.require == "most" {
            "in most stages"
        } else {
            "in every graded stage"
        };
        match ch.kind.as_str() {
            "fewer" => {
                let m = ch.measurement.as_deref().unwrap_or_default();
                let fewer = if m == "system.elapsed_s" { "less" } else { "fewer" };
                format!("{arms} must{each} use {fewer} {} than {than} {scope}", measure(m))
            }
            _ => {
                let t = c.decision_rule.supported_if_difference_at_least;
                let by = if t >= 0.0 {
                    format!("at least {} above", exact(t.abs()).trim_start_matches('+'))
                } else {
                    format!("no more than {} below", exact(t.abs()).trim_start_matches('+'))
                };
                format!("{arms} must{each} score {by} {than} {scope}")
            }
        }
    }

    /// Each run's average score, tokens and time by arm, against the control.
    fn totals(&self, c: &Condition, html: bool) -> String {
        let control = self.control(c);
        let label = self.arm(c, control);
        let has_complexity = c
            .runs
            .iter()
            .any(|r| r.arms.iter().any(|arm| measured_cc(c, r, arm).is_some()));
        let score_header = if c.stages.len() == 1 {
            "Quality score"
        } else {
            "Average score"
        };
        let mut headers = ["Run", "Arm", score_header, "Stages compared", "Tokens", "Time"]
            .map(String::from)
            .to_vec();
        let mut widths = vec!["w-run", "w-arm", "", "w-met", "", ""];
        let mut numbers = vec![2, 3, 4, 5];
        if has_complexity {
            headers.push("Python CC".to_string());
            widths.push("");
            numbers.push(6);
        }
        let mut table = Table::new(headers, widths, numbers, 1);
        for r in &c.runs {
            let (shared, scores) = shared_scores(r);
            let base = r.totals.iter().find(|x| x.arm == control);
            let group = table.groups.len();
            let quality = r.totals.iter().map(|x| scores.get(&x.arm).copied()).collect::<Vec<_>>();
            let tokens_used = r.totals.iter().map(|x| x.build_tokens.value).collect::<Vec<_>>();
            let elapsed = r.totals.iter().map(|x| x.build_s.value).collect::<Vec<_>>();
            let complexity = r.totals.iter().map(|x| measured_cc(c, r, &x.arm)).collect::<Vec<_>>();
            for (column, values, highest) in [
                (2, &quality, true),
                (4, &tokens_used, false),
                (5, &elapsed, false),
                (6, &complexity, false),
            ] {
                if column < table.head.len() {
                    for row in best_indices(values, highest) {
                        table.wins.insert((group, row, column));
                    }
                }
            }
            let mut rows = Vec::new();
            for (i, x) in r.totals.iter().enumerate() {
                let (run, compared) = if i > 0 {
                    (String::new(), String::new())
                } else {
                    (self.run_name(c, r), format!("{shared} of {}", c.stages.len()))
                };
                let mean = match (scores.get(&x.arm), scores.get(control)) {
                    (Some(m), Some(b)) if x.arm != control => format!("{m:.3} ({})", signed3(m - b)),
                    (Some(m), _) => format!("{m:.3}"),
                    _ => "—".to_string(),
                };
                let compare = |sum: &Sum, base: Option<&Sum>, fmt: fn(f64) -> String| -> String {
                    let Some(v) = sum.value else { return "—".to_string() };
                    match base {
                        Some(b) if x.arm != control && b.stages == sum.stages && b.value.is_some() => {
                            format!("{} ({})", fmt(v), percent(v, b.value.unwrap()))
                        }
                        _ => fmt(v),
                    }
                };
                let mut cells = vec![
                    run,
                    self.arm(c, &x.arm),
                    mean,
                    compared,
                    compare(&x.build_tokens, base.map(|b| &b.build_tokens), tokens),
                    compare(&x.build_s, base.map(|b| &b.build_s), clock),
                ];
                if has_complexity {
                    cells.push(
                        measured_cc(c, r, &x.arm)
                            .map(|v| format!("{v:.2}"))
                            .unwrap_or_else(|| "—".into()),
                    );
                }
                rows.push(Row {
                    cells,
                    hyp: self.is_hypothesis(c, &x.arm),
                });
            }
            table.groups.push(Part { title: None, rows });
        }
        format!(
            "{}\n{} Tokens and time are each run's builder totals over every stage it worked. Brackets compare with {label}. Highlighted values mark the highest quality score and lowest recorded tokens, time, and Python CC within each run; ties share the highlight. This does not mean the success rule passed.{}\n",
            table.render(html),
            if c.stages.len() == 1 {
                "Each score is from the run's one scored stage."
            } else {
                "Scores average the stages every arm of the run scored: the stages compared."
            },
            if has_complexity {
                if c.stages.last().is_some_and(|name| name == "rust-conversion") {
                    " Python CC means the recorded mean cyclomatic complexity of the Python code's functions, classes, and methods at the stage immediately before Rust conversion."
                } else {
                    " Python CC means the recorded mean cyclomatic complexity of the Python code's functions, classes, and methods at the final stage. It includes vendored code where present."
                }
            } else {
                ""
            }
        )
    }

    fn rule(&self, c: &Condition) -> String {
        let r = &c.decision_rule;
        let names = c
            .arms
            .iter()
            .map(|a| format!("`{}` is {}", a.name, self.arm(c, &a.name)))
            .collect::<Vec<_>>()
            .join(", ");
        let mut s = format!(
            "The test card names the arms as follows: {names}; `total_tokens` is tokens and `elapsed_s` is time.\n\n> **Prediction.** {}\n>\n> **Falsifier.** {}\n\n**Measured:** Each arm's judged `{}` at each stage. Quality Δ is the arm's score minus No docs. A stage meets the quality target at {} or above. Every counted check must pass in every run.",
            c.card.prediction,
            c.card.falsifier,
            r.metric,
            exact(r.supported_if_difference_at_least),
        );
        if let Some(original) = &c.original_decision_rule {
            s.push_str(&format!(
                " The retrieval quality target was applied after the runs; their recorded target was {}. The scores and token and time measurements are unchanged.",
                exact(original.supported_if_difference_at_least)
            ));
        }
        for ch in c.checks.iter().filter(|ch| !ch.verdict || ch.not_run) {
            let than = self.arm(c, &ch.than);
            s.push_str(&if ch.not_run {
                format!(" A planned comparison with {than} could not be measured because that arm did not run.")
            } else {
                format!(" The prediction above names {than}; the condition result uses the No docs control.")
            });
        }
        s.push('\n');
        s
    }

    fn measurement(&self, c: &Condition) -> String {
        let arm = c
            .hypothesis_arms
            .first()
            .map(|a| self.arm(c, a))
            .unwrap_or_else(|| "the design arm".to_string());
        let control = self.arm(c, self.control(c));
        format!(
            "The judge scored each arm's code after the build stage on a 0–1 quality scale. For the verdict, quality Δ is {arm} score minus {control} score in the same run. The target is {} or greater in every scored stage of both runs. Totals shows measured scores, tokens, and time; only the {arm} versus {control} quality difference decides this result.\n",
            exact(c.decision_rule.supported_if_difference_at_least)
        )
    }

    fn z3(&self, c: &Condition, html: bool) -> String {
        let mut table = Table::new(
            [
                "Run",
                "Arm",
                "Last stage",
                "Proof goals",
                "Proved",
                "Disproved",
                "Undecided",
                "Stages the agent ran z3",
            ]
            .map(String::from)
            .to_vec(),
            vec!["w-run", "w-arm", "", "", "", "", "", ""],
            vec![2, 3, 4, 5, 6, 7],
            1,
        );
        let mut rows = Vec::new();
        let mut disproved = Vec::new();
        for r in &c.runs {
            for a in &c.hypothesis_arms {
                if !r.arms.contains(a) || !self.form(c, a).contains("solver") {
                    continue;
                }
                let last = r
                    .stages
                    .iter()
                    .rev()
                    .find(|s| s.arms[a].measurements.contains_key("system.solver_obligations"));
                let value = |k: &str| last.and_then(|l| l.arms[a].measurements.get(k)).map(|x| x.value);
                let get = |k: &str| value(k).map(|v| format!("{v:.0}")).unwrap_or_else(|| "—".into());
                if value("system.solver_refuted").is_some_and(|v| v > 0.0) {
                    disproved.push(self.run_label(c, r));
                }
                let ran = r
                    .stages
                    .iter()
                    .filter(|s| s.arms[a].commands.get("z3").is_some_and(|n| *n > 0))
                    .count();
                let counted = r
                    .stages
                    .iter()
                    .filter(|s| s.arms[a].commands.contains_key("z3"))
                    .count();
                rows.push(Row {
                    cells: vec![
                        self.run_name(c, r),
                        self.arm(c, a),
                        last.map(|l| l.stage.to_string()).unwrap_or_else(|| "—".into()),
                        get("system.solver_obligations"),
                        get("system.solver_established"),
                        get("system.solver_refuted"),
                        get("system.solver_unestablished"),
                        format!("{ran} of {counted}"),
                    ],
                    hyp: self.is_hypothesis(c, a),
                });
            }
        }
        if rows.is_empty() {
            return String::new();
        }
        table.groups.push(Part { title: None, rows });
        let disproved = match disproved.as_slice() {
            [] => String::new(),
            runs => format!(
                " In {}, some goals were still disproved at the last stage.",
                runs.join(" and ")
            ),
        };
        format!(
            "{}\nAfter each stage, the system runs z3 on the proof goals in the design's z3 files and counts those it proves, disproves or leaves undecided. The counts are from the last stage that has them; — means none were recorded. The last column counts stages in which the agent itself ran z3.{disproved}\n",
            table.render(html)
        )
    }

    fn runs(&self, c: &Condition) -> String {
        let mut s = String::new();
        let mut any_failed = false;
        for r in &c.runs {
            s.push_str(&format!(
                "#### {} — {}\n\n**Run ID:** `{}`  \n**Started:** {}  \n**Harness status:** {}\n\n",
                self.run_label(c, r),
                model(&r.builder),
                r.run_id,
                &r.started_at[..10],
                r.status
            ));
            let failed: Vec<(&Stage, &String, &ArmStage)> = r
                .stages
                .iter()
                .flat_map(|st| {
                    st.arms
                        .iter()
                        .filter(|(_, a)| a.status != "completed")
                        .map(move |(n, a)| (st, n, a))
                })
                .collect();
            if failed.is_empty() {
                s.push_str("Every arm finished every stage.\n\n");
                continue;
            }
            any_failed = true;
            let mut notes = Vec::new();
            for (st, name, a) in &failed {
                let why = a
                    .errors
                    .first()
                    .map(|e| {
                        if e.first.starts_with("cargo test") {
                            "`cargo test` failed".to_string()
                        } else {
                            e.first.clone()
                        }
                    })
                    .or_else(|| a.failures.first().cloned())
                    .unwrap_or_else(|| a.status.clone());
                notes.push(format!(
                    "The {} arm's grade failed at stage {} (`{}`): {why}.",
                    self.arm(c, name),
                    st.stage,
                    st.name
                ));
            }
            let stages: std::collections::BTreeSet<usize> = failed.iter().map(|(st, _, _)| st.stage).collect();
            let only = if stages.len() == 1 && *stages.iter().next().unwrap() == c.stages.len() {
                " Every earlier stage was graded."
            } else {
                ""
            };
            s.push_str(&format!("{}{only}\n\n", notes.join(" ")));
        }
        if any_failed {
            s.push_str("The harness marks a run *failed* when any arm's grade fails. That stage has no score for that arm; the run's other stages still count.\n");
        }
        s
    }

    fn condition_spread(&self, c: &Condition) -> String {
        let cells: Vec<&SpreadCell> = c.spread.sets.iter().flat_map(|s| &s.cells).collect();
        let p = &self.data.spread;
        if cells.is_empty() {
            return match (p.median_range, p.max_range) {
                (Some(med), Some(max)) => format!(
                    "**Noise.** No two runs here repeat the same setup. In this group's repeated runs, the same arm's score at the same stage moved by a median of {med:.2} and at most {max:.2}.\n"
                ),
                _ => "**Noise.** No two runs here repeat the same setup, so this condition has no measure of run-to-run noise.\n"
                    .to_string(),
            };
        }
        let mut ranges: Vec<f64> = cells.iter().map(|x| x.range).collect();
        ranges.sort_by(f64::total_cmp);
        let median = median(&ranges);
        let max = ranges.last().copied().unwrap_or_default();
        let reached = match cells.iter().filter(|x| x.reaches_threshold).count() {
            0 => "none".to_string(),
            n => n.to_string(),
        };
        format!(
            "**Noise.** Between runs that repeat the same setup, the same arm's score at the same stage moved by a median of {median:.2} and at most {max:.2}, over {} comparisons; {reached} moved by {:.2} or more, the rule's threshold.\n",
            cells.len(),
            c.decision_rule.supported_if_difference_at_least.abs()
        )
    }

    fn reproduce(&self, c: Option<&Condition>) -> String {
        let which = c.map(|c| format!(", under condition `{}`", c.id)).unwrap_or_default();
        let file = self.path.rsplit('/').next().unwrap_or(&self.path);
        let inputs = c
            .map(|c| {
                let one = |values: Vec<String>| -> String {
                    let mut v = values;
                    v.dedup();
                    v.join(" / ")
                };
                let seeds = one(c
                    .runs
                    .iter()
                    .map(|r| r.seed.map(|s| s.to_string()).unwrap_or_else(|| "none".into()))
                    .collect());
                format!(
                    " The application under build: {}. The grader: {}. Seed {seeds}.",
                    one(c.runs.iter().map(|r| repo(&r.system)).collect()),
                    one(c.runs.iter().map(|r| repo(&r.environment)).collect()),
                )
            })
            .unwrap_or_default();
        format!(
            "The numbers on this page are in [{file}](/{}){which}. The harness wrote it from its tracking store, at commit `{}`:\n\n    uv run --extra observer python notebooks/export_findings.py {} --out {file}\n\nThe spec file lists each condition's runs, the runs left out and why, and the checks. Each finished run retains its manifest snapshot in its artifact root; current manifests may differ.{inputs}{}\n",
            self.path,
            short(&self.data.source.harness_commit),
            self.data.source.spec,
            self.repository
                .as_deref()
                .map(|r| format!(" The harness: {r}."))
                .unwrap_or_default()
        )
    }

    // The group page

    /// One card per kind of arm the group names, in its order.
    fn group_arms(&self, html: bool) -> String {
        let hypothesis = self.hypothesis_labels();
        let cards: Vec<(String, String, Role)> = self
            .arms
            .arms
            .iter()
            .filter_map(|f| self.arms.forms.get(f))
            .map(|f| {
                let control = self
                    .data
                    .conditions
                    .iter()
                    .any(|c| c.arms.iter().any(|a| a.control && self.arm(c, &a.name) == f.label));
                let role = if control {
                    Role::Control
                } else if hypothesis.contains(&f.label.as_str()) {
                    Role::Hypothesis
                } else {
                    Role::Other
                };
                (f.label.clone(), f.given.clone(), role)
            })
            .collect();
        cards_of(&cards, html)
    }

    /// One row per condition: what it compared, with which models, and the control's level.
    fn conditions(&self, urls: &BTreeMap<String, String>) -> String {
        let mut t = String::from(
            "| Condition | Arms | Builder model | Judge | Runs | Control's scores |\n|---|---|---|---|---:|---:|\n",
        );
        for c in &self.data.conditions {
            let distinct = |values: Vec<String>| -> String {
                let mut v: Vec<String> = Vec::new();
                for x in values {
                    if !v.contains(&x) {
                        v.push(x);
                    }
                }
                v.join("; ")
            };
            let arms = c
                .arms
                .iter()
                .map(|a| self.arm(c, &a.name))
                .collect::<Vec<_>>()
                .join(", ");
            let models = distinct(c.runs.iter().map(|r| model(&r.builder)).collect());
            let judges = distinct(
                c.runs
                    .iter()
                    .flat_map(|r| r.judge.iter().map(|j| format!("`{j}`")))
                    .collect(),
            );
            let control = self.control(c);
            let scores: Vec<f64> = c
                .runs
                .iter()
                .flat_map(|r| {
                    r.stages
                        .iter()
                        .filter_map(|s| s.arms.get(control).and_then(|a| a.score))
                })
                .collect();
            let range = match (
                scores.iter().copied().reduce(f64::min),
                scores.iter().copied().reduce(f64::max),
            ) {
                (Some(lo), Some(hi)) if lo == hi => format!("{lo:.2}"),
                (Some(lo), Some(hi)) => format!("{lo:.2}–{hi:.2}"),
                _ => "—".to_string(),
            };
            t.push_str(&format!(
                "| {} | {arms} | {models} | {judges} | {} | {range} |\n",
                self.condition_name(c, urls),
                c.runs.len(),
            ));
        }
        t.push_str("\nThe first arm is the control. Its scores run across every scored stage of every counted run.\n");
        t
    }

    /// A condition's heading in the group's tables: its link and verdict, then each part of
    /// its rule and whether it held.
    fn condition_heading(&self, c: &Condition, urls: &BTreeMap<String, String>) -> (String, String) {
        let parts: Vec<(String, bool)> = c
            .checks
            .iter()
            .filter(|ch| ch.verdict && !ch.not_run)
            .map(|ch| {
                (
                    format!("{}, in every run: {}", capitalize(&self.needs(c, ch)), outcome(ch)),
                    ch.passed,
                )
            })
            .collect();
        let v = verdict(&c.verdict);
        let (link_html, link_md) = match urls.get(&c.id) {
            Some(u) => (
                format!("<a href=\"{}\">{}</a>", escape(u), escape(&c.label)),
                format!("[{}]({u})", c.label),
            ),
            None => (escape(&c.label), c.label.clone()),
        };
        let html = format!(
            "<span class=\"cond\">{link_html}</span> <span class=\"verdict\">{v}</span>{}",
            parts
                .iter()
                .map(|(t, met)| clause_html(t, Some(*met)))
                .collect::<String>()
        );
        let md = format!(
            "**{link_md} · {v}**\n\n{}",
            parts
                .iter()
                .map(|(t, met)| format!("- {} {t}\n", if *met { "✓" } else { "✗" }))
                .collect::<String>()
        );
        (html, md)
    }

    /// One row per builder model and arm the prediction is about: its score against the
    /// control, grouped by condition under the condition's verdict and rule.
    fn effects(&self, urls: &BTreeMap<String, String>, html: bool) -> String {
        let mut table = Table::new(
            ["Builder", "Arm", "Met", "Score − control: mean", "Lowest", "Highest"]
                .map(String::from)
                .to_vec(),
            vec!["w-run", "w-arm", "w-met", "", "", ""],
            vec![2, 3, 4, 5],
            1,
        );
        for c in &self.data.conditions {
            let score = c.checks.iter().find(|ch| ch.kind == "contrast" && ch.verdict);
            let mut rows = Vec::new();
            for (m, runs) in self.by_builder(c) {
                for (i, a) in c.hypothesis_arms.iter().enumerate() {
                    let e = self.effect_over(c, a, &runs);
                    let cells: Vec<&Cell> = score
                        .iter()
                        .flat_map(|ch| &ch.results)
                        .filter(|x| &x.arm == a && runs.iter().any(|r| r.run_id == x.run_id))
                        .flat_map(|x| &x.stages)
                        .collect();
                    let met = format!("{} of {}", cells.iter().filter(|x| x.passed).count(), cells.len());
                    let f = |v: Option<f64>| v.map(signed).unwrap_or_else(|| "—".into());
                    rows.push(Row {
                        cells: vec![
                            if i == 0 { m.clone() } else { String::new() },
                            self.arm(c, a),
                            met,
                            e.mean.map(signed3).unwrap_or_else(|| "—".into()),
                            f(e.min),
                            f(e.max),
                        ],
                        hyp: self.is_hypothesis(c, a),
                    });
                }
            }
            table.groups.push(Part {
                title: Some(self.condition_heading(c, urls)),
                rows,
            });
        }
        format!(
            "{}\nMet counts the stages whose score meets the score part of the rule, over every stage of every run where both arms have a score. The control is No docs in every condition.\n",
            table.render(html)
        )
    }

    /// A compact comparison by condition, builder, and arm. Repeated runs become ranges.
    fn group_totals(&self, urls: &BTreeMap<String, String>, html: bool) -> String {
        let mut table = Table::new(
            [
                "Builder / runs",
                "Arm",
                "Quality Δ",
                "Builder tokens Δ",
                "Builder time Δ",
                "Python CC Δ",
            ]
            .map(String::from)
            .to_vec(),
            vec!["w-run", "w-arm", "", "", "", ""],
            vec![2, 3, 4, 5],
            1,
        );
        for c in &self.data.conditions {
            let control = self.control(c);
            let mut rows = Vec::new();
            for (builder, runs) in self.by_builder(c) {
                let arms: Vec<&ArmInfo> = c.arms.iter().filter(|a| !a.control).collect();
                for (i, arm) in arms.iter().enumerate() {
                    let mut quality = Vec::new();
                    let mut tokens = Vec::new();
                    let mut time = Vec::new();
                    let mut cc_delta = Vec::new();
                    let mut counted = 0;
                    for run in &runs {
                        if !run.arms.contains(&arm.name) {
                            continue;
                        }
                        counted += 1;
                        let (_, scores) = shared_scores(run);
                        if let (Some(a), Some(b)) = (scores.get(&arm.name), scores.get(control)) {
                            quality.push(a - b);
                        }
                        let a = run.totals.iter().find(|t| t.arm == arm.name);
                        let b = run.totals.iter().find(|t| t.arm == control);
                        if let (Some(a), Some(b)) = (a, b) {
                            if a.build_tokens.stages == b.build_tokens.stages {
                                if let (Some(x), Some(y)) = (a.build_tokens.value, b.build_tokens.value) {
                                    if y != 0.0 {
                                        tokens.push(x / y - 1.0);
                                    }
                                }
                            }
                            if a.build_s.stages == b.build_s.stages {
                                if let (Some(x), Some(y)) = (a.build_s.value, b.build_s.value) {
                                    if y != 0.0 {
                                        time.push(x / y - 1.0);
                                    }
                                }
                            }
                        }
                        if let (Some(x), Some(y)) = (measured_cc(c, run, &arm.name), measured_cc(c, run, control)) {
                            cc_delta.push(x - y);
                        }
                    }
                    if counted == 0 {
                        continue;
                    }
                    rows.push(Row {
                        cells: vec![
                            if i == 0 {
                                format!("{builder} · {counted} run{}", if counted == 1 { "" } else { "s" })
                            } else {
                                String::new()
                            },
                            self.arm(c, &arm.name),
                            range_values(&quality, signed3),
                            range_values(&tokens, |v| percent(1.0 + v, 1.0)),
                            range_values(&time, |v| percent(1.0 + v, 1.0)),
                            range_values(&cc_delta, signed),
                        ],
                        hyp: self.is_hypothesis(c, &arm.name),
                    });
                }
            }
            let statuses = c.runs.iter().filter(|r| r.status == "failed").count();
            let status = if statuses == 0 {
                String::new()
            } else {
                format!(" · {statuses} failed")
            };
            let (link_html, link_md) = match urls.get(&c.id) {
                Some(u) => (
                    format!("<a href=\"{}\">{}</a>{status}", escape(u), escape(&c.label)),
                    format!("**[{}]({u}){status}**", c.label),
                ),
                None => (
                    format!("{}{status}", escape(&c.label)),
                    format!("**{}{status}**", c.label),
                ),
            };
            table.groups.push(Part {
                title: Some((format!("<span class=\"cond\">{link_html}</span>"), link_md)),
                rows,
            });
        }
        let rendered = table.render(html);
        let rendered = if html {
            rendered.replacen("<div class=\"tbl\">", "<div class=\"tbl summary-table\">", 1)
        } else {
            rendered
        };
        format!(
            "{}\nRanges show the smallest and largest paired run results for each builder and arm. Quality Δ is the difference in mean judge score over shared scored stages; tokens and time cover every stage the builder worked. Python CC Δ is the difference in recorded mean cyclomatic complexity of Python blocks at the final Python stage (the stage before Rust conversion where applicable), arm minus same-run control; — means no Python measurement.\n",
            rendered
        )
    }

    fn condition_name(&self, c: &Condition, urls: &BTreeMap<String, String>) -> String {
        match urls.get(&c.id) {
            Some(u) => format!("[{}]({u})", c.label),
            None => c.label.clone(),
        }
    }

    fn pooled_spread(&self) -> String {
        let p = &self.data.spread;
        match (p.median_range, p.max_range, p.pooled_sd) {
            (Some(med), Some(max), Some(sd)) => format!(
                "**Noise.** In the {} sets of runs that each repeat the same setup, the same arm's score at the same stage moved by a median of {med:.2} and at most {max:.2}, over {} comparisons; {} of them moved by as much as the rule's threshold. The pooled standard deviation of one arm's score is {sd:.3}.\n",
                p.replicate_sets,
                p.cells,
                p.reaching_threshold.unwrap_or_default()
            ),
            _ => {
                "**Noise.** No two counted runs share the same setup, so the group has no measure of run-to-run noise.\n"
                    .to_string()
            }
        }
    }

    /// Every scored stage, in fixed-height run rows on one stable score axis.
    fn figure(&self, urls: &BTreeMap<String, String>) -> String {
        let position = |value: f64| ((value.clamp(-0.25, 0.25) + 0.25) / 0.5) * 100.0;
        let ticks = [-0.2, -0.1, 0.0, 0.1, 0.2]
            .iter()
            .map(|value| {
                format!(
                    "<span style=\"left:{:.1}%\">{}</span>",
                    position(*value),
                    signed(*value)
                )
            })
            .collect::<String>();
        let mut panels = String::new();
        for c in &self.data.conditions {
            let heading = match urls.get(&c.id) {
                Some(url) => format!("<a href=\"{}\">{}</a>", escape(url), escape(&c.label)),
                None => escape(&c.label),
            };
            let threshold = c.decision_rule.supported_if_difference_at_least;
            let rule = if c.original_decision_rule.is_some() {
                format!(
                    "Retrospective retrieval target: correctness gain ≥ {} · token and time savings also required",
                    signed(threshold)
                )
            } else {
                format!("Quality target: gain ≥ {} at every scored stage", signed(threshold))
            };
            panels.push_str(&format!(
                "<section class=\"plot-condition\"><h3>{heading}<span class=\"plot-rule\">{rule}</span></h3>"
            ));
            for run in &c.runs {
                for arm in c.arms.iter().filter(|arm| !arm.control && run.arms.contains(&arm.name)) {
                    let label = self.arm(c, &arm.name);
                    let class = if self.is_hypothesis(c, &arm.name) {
                        " hypothesis"
                    } else {
                        " comparison"
                    };
                    let dots: Vec<(&Stage, f64)> = run
                        .stages
                        .iter()
                        .filter_map(|stage| {
                            let contrast = stage.contrasts.get(&arm.name)?;
                            contrast
                                .difference
                                .filter(|_| contrast.verdict != "invalid")
                                .map(|value| (stage, value))
                        })
                        .collect();
                    if dots.is_empty() {
                        continue;
                    }
                    let summary = format!(
                        "{} · {} · {} stage{}",
                        self.run_label(c, run),
                        model(&run.builder),
                        dots.len(),
                        if dots.len() == 1 { "" } else { "s" }
                    );
                    let mut marks = String::new();
                    let same = |value: f64| (value * 100.0).round() as i64;
                    for (index, (stage, difference)) in dots.iter().enumerate() {
                        let equal = dots
                            .iter()
                            .filter(|(_, value)| same(*value) == same(*difference))
                            .count();
                        let before = dots[..index]
                            .iter()
                            .filter(|(_, value)| same(*value) == same(*difference))
                            .count();
                        let top = 17.0 + (before as f64 - (equal - 1) as f64 / 2.0) * 7.0;
                        let detail = format!(
                            "{} · {} · stage {} ({}): {}",
                            self.run_label(c, run),
                            label,
                            stage.stage,
                            stage.name,
                            signed(*difference)
                        );
                        marks.push_str(&format!(
                            "<span class=\"plot-dot\" style=\"left:{:.1}%;top:{top:.1}px\" role=\"img\" tabindex=\"0\" aria-label=\"{}\" title=\"{}\"></span>",
                            position(*difference), escape(&detail), escape(&detail)
                        ));
                    }
                    panels.push_str(&format!(
                        "<div class=\"plot-run{class}\"><div class=\"plot-label\"><strong>{}</strong><span>{}</span></div><div class=\"plot-track\" role=\"group\" aria-label=\"{}\"><i class=\"plot-success\" style=\"left:{:.1}%\" aria-hidden=\"true\"></i><i class=\"plot-zero\" aria-hidden=\"true\"></i>{marks}</div></div>",
                        escape(&label), escape(&summary), escape(&summary), position(threshold)
                    ));
                }
            }
            panels.push_str("</section>");
        }
        format!(
            "<figure class=\"chart dot-plot\"><div class=\"fig\"><div class=\"plot-axis\"><span>Arm score - control (no documentation)</span><div class=\"plot-ticks\">{ticks}</div></div>{panels}</div><figcaption>Each dot is one scored stage. The vertical line is no score difference. Green marks the +0.10 quality gain target. Retrieval also requires token and time savings; its +0.10 target was chosen after the runs. Hover over a dot for its stage and score, or open a condition for the full result.</figcaption></figure>"
        )
    }

    /// A run's name, with its builder model where the condition's runs differ in it.
    fn run_name(&self, c: &Condition, r: &Run) -> String {
        if c.builder_varies() {
            format!("{} · {}", self.run_label(c, r), model(&r.builder))
        } else {
            self.run_label(c, r)
        }
    }

    /// The condition's runs by builder model, in the order each model first ran.
    fn by_builder<'a>(&self, c: &'a Condition) -> Vec<(String, Vec<&'a Run>)> {
        let mut groups: Vec<(String, Vec<&Run>)> = Vec::new();
        for r in &c.runs {
            let m = model(&r.builder);
            match groups.iter_mut().find(|(x, _)| *x == m) {
                Some((_, runs)) => runs.push(r),
                None => groups.push((m, vec![r])),
            }
        }
        groups
    }

    /// An arm's score against the control over some runs: the exported effect when they are
    /// all the condition's runs, else the same summary over their stages.
    fn effect_over(&self, c: &Condition, a: &str, runs: &[&Run]) -> Effect {
        if runs.len() == c.runs.len() {
            return c.effect[a].clone();
        }
        let d: Vec<f64> = runs
            .iter()
            .flat_map(|r| &r.stages)
            .filter_map(|st| st.contrasts.get(a))
            .filter(|ct| ct.verdict != "invalid")
            .filter_map(|ct| ct.difference)
            .collect();
        Effect {
            mean: (!d.is_empty()).then(|| d.iter().sum::<f64>() / d.len() as f64),
            min: d.iter().copied().reduce(f64::min),
            max: d.iter().copied().reduce(f64::max),
        }
    }

    fn run_label(&self, c: &Condition, r: &Run) -> String {
        let same: Vec<&Run> = c.runs.iter().filter(|x| x.experiment_id == r.experiment_id).collect();
        if same.len() > 1 {
            let n = same.iter().position(|x| x.run_id == r.run_id).unwrap() + 1;
            format!("{} run {n}", r.experiment_id)
        } else {
            r.experiment_id.clone()
        }
    }
}

/// Arm cards. In HTML a grid, the hypothesis arms bordered; in Markdown a list.
fn cards_of(cards: &[(String, String, Role)], html: bool) -> String {
    if !html {
        return cards
            .iter()
            .map(|(label, given, role)| {
                let role = match role {
                    Role::Control => " (control)",
                    Role::Hypothesis => " (hypothesis arm)",
                    Role::Other => "",
                };
                format!("- **{label}**{role}: {given}\n")
            })
            .collect();
    }
    let inner: String = cards
        .iter()
        .map(|(label, given, role)| {
            let (class, tag) = match role {
                Role::Control => ("arm", "<p class=\"role\">Control</p>"),
                Role::Hypothesis => ("arm hyp", "<p class=\"role\">Hypothesis arm</p>"),
                Role::Other => ("arm", "<p class=\"role\">Comparison</p>"),
            };
            format!(
                "<div class=\"{class}\">{tag}<p class=\"name\">{}</p>{}</div>",
                escape(label),
                markup::markdown_to_html(given).replace('\n', "")
            )
        })
        .collect();
    format!("<div class=\"arms\">{inner}</div>\n")
}

/// Whether a part of the rule held. A part that fails as required, but would hold if stages
/// were combined another way, says so.
fn outcome(ch: &Check) -> String {
    if ch.passed {
        return "met".to_string();
    }
    let other: Vec<&str> = [
        ("every", "every stage"),
        ("most", "most stages"),
        ("mean", "the mean over stages"),
    ]
    .iter()
    .filter(|(k, _)| *k != ch.require && ch.readings.get(*k) == Some(&true))
    .map(|(_, name)| *name)
    .collect();
    if other.is_empty() {
        "not met".to_string()
    } else {
        format!("not met (met if {} must meet it)", other.join(" or "))
    }
}

/// A heading's text in HTML and Markdown. `met` marks a part of the rule that held or not.
fn heading(text: &str, met: Option<bool>) -> (String, String) {
    let md = match met {
        Some(true) => format!("**✓ {text}**"),
        Some(false) => format!("**✗ {text}**"),
        None => format!("**{text}**"),
    };
    (clause_html(text, met), md)
}

fn clause_html(text: &str, met: Option<bool>) -> String {
    let (class, sign) = match met {
        Some(true) => (" yes", "✓ "),
        Some(false) => (" no", "✗ "),
        None => ("", ""),
    };
    format!("<span class=\"clause{class}\">{sign}{}</span>", escape(text))
}

/// The stages every arm of a run scored, and each arm's average score over them.
/// Read the grader's Python complexity measurement from the final Python stage.
/// Rust conversion has no Python CC, so its immediately preceding stage is the source.
fn measured_cc(c: &Condition, r: &Run, arm: &str) -> Option<f64> {
    let stage = if c.stages.last().is_some_and(|name| name == "rust-conversion") {
        c.stages.len().checked_sub(1)?
    } else {
        c.stages.len()
    };
    let arm = r.stages.iter().find(|row| row.stage == stage)?.arms.get(arm)?;
    if arm.status != "completed" {
        return None;
    }
    arm.measurements.get("environment.complexity_mean").map(|m| m.value)
}

fn shared_scores(r: &Run) -> (usize, BTreeMap<String, f64>) {
    let shared: Vec<&Stage> = r
        .stages
        .iter()
        .filter(|s| r.arms.iter().all(|a| s.arms.get(a).and_then(|x| x.score).is_some()))
        .collect();
    if shared.is_empty() {
        return (0, BTreeMap::new());
    }
    let means = r
        .arms
        .iter()
        .map(|a| {
            let sum: f64 = shared.iter().filter_map(|s| s.arms[a].score).sum();
            (a.clone(), sum / shared.len() as f64)
        })
        .collect();
    (shared.len(), means)
}

fn best_indices(values: &[Option<f64>], highest: bool) -> Vec<usize> {
    let best = values
        .iter()
        .flatten()
        .copied()
        .filter(|v| v.is_finite())
        .reduce(|a, b| {
            if (highest && b > a) || (!highest && b < a) {
                b
            } else {
                a
            }
        });
    values
        .iter()
        .enumerate()
        .filter_map(|(i, value)| match (value, best) {
            (Some(value), Some(best)) if *value == best => Some(i),
            _ => None,
        })
        .collect()
}

/// A table. In HTML its rows sit in groups under full-width headings, and each column's width
/// is set by kind, so that tables of one kind line up. In Markdown it is one table per group,
/// under the group's heading.
struct Table {
    head: Vec<String>,
    /// A width class per column; empty for an even share of the rest.
    cols: Vec<&'static str>,
    /// The columns of numbers, set right.
    num: Vec<usize>,
    /// The column that names the arm.
    arm: usize,
    groups: Vec<Part>,
    wins: BTreeSet<(usize, usize, usize)>,
}

/// A group of rows, with its heading in HTML and in Markdown.
struct Part {
    title: Option<(String, String)>,
    rows: Vec<Row>,
}

/// A row of plain-text cells. `hyp` marks a row of a hypothesis arm.
struct Row {
    cells: Vec<String>,
    hyp: bool,
}

impl Table {
    fn new(head: Vec<String>, cols: Vec<&'static str>, num: Vec<usize>, arm: usize) -> Table {
        Table {
            head,
            cols,
            num,
            arm,
            groups: Vec::new(),
            wins: BTreeSet::new(),
        }
    }

    fn render(&self, html: bool) -> String {
        let rows = || self.groups.iter().flat_map(|g| &g.rows);
        // Rows are set apart only where hypothesis arms sit beside comparisons.
        let mixed = rows().any(|r| r.hyp) && rows().any(|r| !r.hyp);
        let align = |i: usize| if self.num.contains(&i) { " class=\"num\"" } else { "" };
        if !html {
            let mut s = String::new();
            for (group, g) in self.groups.iter().enumerate() {
                if let Some((_, md)) = &g.title {
                    s.push_str(&format!("{md}\n\n"));
                }
                s.push_str(&format!("| {} |\n|", self.head.join(" | ")));
                for i in 0..self.head.len() {
                    s.push_str(if self.num.contains(&i) { "---:|" } else { "---|" });
                }
                s.push('\n');
                for (row, r) in g.rows.iter().enumerate() {
                    let cells: Vec<String> = r
                        .cells
                        .iter()
                        .enumerate()
                        .map(|(i, v)| {
                            if self.wins.contains(&(group, row, i)) {
                                format!("**{v}**")
                            } else if i == self.arm && r.hyp {
                                format!("**{v}**")
                            } else {
                                v.clone()
                            }
                        })
                        .collect();
                    s.push_str(&format!("| {} |\n", cells.join(" | ")));
                }
                s.push('\n');
            }
            return s;
        }
        let cols: String = self
            .cols
            .iter()
            .map(|c| {
                if c.is_empty() {
                    "<col>".to_string()
                } else {
                    format!("<col class=\"{c}\">")
                }
            })
            .collect();
        let head: String = self
            .head
            .iter()
            .enumerate()
            .map(|(i, h)| format!("<th{}>{}</th>", align(i), escape(h)))
            .collect();
        let mut body = String::new();
        for (group, g) in self.groups.iter().enumerate() {
            body.push_str("<tbody>");
            if let Some((title, _)) = &g.title {
                body.push_str(&format!(
                    "<tr class=\"group\"><th colspan=\"{}\" scope=\"colgroup\"><div class=\"gh\">{title}</div></th></tr>",
                    self.head.len()
                ));
            }
            for (row, r) in g.rows.iter().enumerate() {
                let class = if mixed && r.hyp { " class=\"hyp\"" } else { "" };
                let cells: String = r
                    .cells
                    .iter()
                    .enumerate()
                    .map(|(i, v)| {
                        let v = escape(v);
                        let v = if i == self.arm && r.hyp {
                            format!("<span class=\"hyp\">{v}</span>")
                        } else {
                            v
                        };
                        let best = self.wins.contains(&(group, row, i));
                        let class = match (self.num.contains(&i), best) {
                            (true, true) => " class=\"num best\"",
                            (true, false) => " class=\"num\"",
                            (false, true) => " class=\"best\"",
                            (false, false) => "",
                        };
                        let marker = if best {
                            "<span class=\"sr-only\"> (best in run)</span>"
                        } else {
                            ""
                        };
                        format!("<td{class} data-label=\"{}\">{v}{marker}</td>", escape(&self.head[i]))
                    })
                    .collect();
                body.push_str(&format!("<tr{class}>{cells}</tr>"));
            }
            body.push_str("</tbody>");
        }
        format!(
            "<div class=\"tbl\"><table class=\"data\"><colgroup>{cols}</colgroup><thead><tr>{head}</tr></thead>{body}</table></div>\n"
        )
    }
}

impl Condition {
    /// Whether the runs differ in their builder: its model or effort.
    fn builder_varies(&self) -> bool {
        self.varies.iter().any(|p| builder(p))
    }

    fn readings_order(&self) -> Vec<(&'static str, bool)> {
        [
            ("Every stage", "every"),
            ("Most stages", "most"),
            ("Mean over stages", "mean"),
        ]
        .iter()
        .filter_map(|(label, key)| self.readings.get(*key).map(|v| (*label, *v)))
        .collect()
    }
}

fn unknown_markers(text: &str, label: &str) -> Result<()> {
    if let Some(start) = text.find("{{") {
        let end = text[start..].find("}}").map(|e| start + e + 2).unwrap_or(text.len());
        bail!("{label}: unknown marker {}", &text[start..end]);
    }
    Ok(())
}

pub fn verdict(v: &str) -> String {
    match v {
        "supported" => "Supported".to_string(),
        "not_supported" => "Not supported".to_string(),
        other => other.replace('_', " "),
    }
}

/// A measurement's name for a reader.
fn measure(name: &str) -> String {
    match name {
        "system.total_tokens" => "tokens".to_string(),
        "system.elapsed_s" => "time".to_string(),
        other => format!("`{other}`"),
    }
}

/// Whether a manifest path that varies between runs belongs to the builder: its model or effort.
fn builder(path: &str) -> bool {
    path.contains("model") || path.contains("reasoning_effort")
}

fn capitalize(s: &str) -> String {
    let mut c = s.chars();
    c.next()
        .map(|f| f.to_uppercase().chain(c).collect())
        .unwrap_or_default()
}

fn model(b: &Builder) -> String {
    match (&b.model_id, &b.reasoning_effort) {
        (Some(m), Some(e)) => format!("{m} · {e}"),
        (Some(m), None) => m.clone(),
        _ => "unknown model".to_string(),
    }
}

fn repo(r: &Repo) -> String {
    format!(
        "`{}` at `{}`",
        r.repository.as_deref().unwrap_or("unknown"),
        r.commit.as_deref().map(short).unwrap_or("unknown")
    )
}

fn short(commit: &str) -> &str {
    &commit[..7.min(commit.len())]
}

fn median(sorted: &[f64]) -> f64 {
    let n = sorted.len();
    if n == 0 {
        0.0
    } else if n % 2 == 1 {
        sorted[n / 2]
    } else {
        (sorted[n / 2 - 1] + sorted[n / 2]) / 2.0
    }
}

/// A score difference with its sign, to two decimals: +0.05, −0.07, 0.00.
pub fn signed(v: f64) -> String {
    let r = (v * 100.0).round() / 100.0;
    if r == 0.0 {
        "0.00".to_string()
    } else if r > 0.0 {
        format!("+{r:.2}")
    } else {
        format!("−{:.2}", -r)
    }
}

fn signed3(v: f64) -> String {
    let r = (v * 1000.0).round() / 1000.0;
    if r == 0.0 {
        "0.000".to_string()
    } else if r > 0.0 {
        format!("+{r:.3}")
    } else {
        format!("−{:.3}", -r)
    }
}

/// A threshold exactly as the manifest states it: +0.1, +0.099, −0.1001.
fn exact(v: f64) -> String {
    if v < 0.0 { format!("−{}", -v) } else { format!("+{v}") }
}

fn tokens(v: f64) -> String {
    if v >= 1e6 {
        format!("{:.2}M", v / 1e6)
    } else {
        format!("{:.0}k", v / 1e3)
    }
}

fn clock(s: f64) -> String {
    let s = s.round() as u64;
    format!("{}:{:02}:{:02}", s / 3600, s / 60 % 60, s % 60)
}

/// Show the observed range without treating repeated stages as independent samples.
fn range_values(values: &[f64], fmt: fn(f64) -> String) -> String {
    if values.is_empty() {
        return "—".to_string();
    }
    let low = values.iter().copied().fold(f64::INFINITY, f64::min);
    let high = values.iter().copied().fold(f64::NEG_INFINITY, f64::max);
    let first = fmt(low);
    let last = fmt(high);
    if first == last {
        first
    } else {
        format!("{first} to {last}")
    }
}

/// A change against a base, as a signed percentage: +36%, −7%, and −0.3% below one half.
fn percent(v: f64, base: f64) -> String {
    let p = (v / base - 1.0) * 100.0;
    let sign = if p >= 0.0 { "+" } else { "−" };
    if p.abs() < 0.5 && p != 0.0 {
        format!("{sign}{:.1}%", p.abs())
    } else {
        format!("{sign}{:.0}%", p.abs())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn differences_carry_their_sign() {
        assert_eq!(signed(0.11), "+0.11");
        assert_eq!(signed(-0.07), "−0.07");
        assert_eq!(signed(0.0), "0.00");
        assert_eq!(signed(-0.0001), "0.00");
    }

    #[test]
    fn a_small_change_keeps_its_sign() {
        assert_eq!(percent(64.0, 100.0), "−36%");
        assert_eq!(percent(99.7, 100.0), "−0.3%");
        assert_eq!(percent(100.0, 100.0), "+0%");
    }

    #[test]
    fn a_stray_marker_is_an_error() {
        assert!(unknown_markers("text {{stage_table}} more", "E1").is_err());
        assert!(unknown_markers("text only", "E1").is_ok());
    }

    #[test]
    fn best_values_include_ties_and_ignore_missing_values() {
        let values = [Some(0.7), None, Some(0.8), Some(0.8)];
        assert_eq!(best_indices(&values, true), vec![2, 3]);
        assert_eq!(best_indices(&values, false), vec![0]);
        assert!(best_indices(&[None, None], true).is_empty());
    }
}
