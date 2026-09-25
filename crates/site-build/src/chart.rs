//! Experiment charts and tables, drawn from the exported data. No number is typed by hand.

use std::collections::BTreeMap;
use std::path::Path;

use anyhow::{Context, Result};
use serde::Deserialize;

use crate::content::ChartSpec;
use crate::markup::escape;

#[derive(Deserialize)]
struct Data {
    stages: Vec<String>,
    runs: Vec<Run>,
}

#[derive(Deserialize)]
struct Run {
    run_id: String,
    environment_commit: Option<String>,
    stages: Vec<Stage>,
}

#[derive(Deserialize)]
struct Stage {
    stage: usize,
    arms: BTreeMap<String, BTreeMap<String, f64>>,
}

/// One arm of the charted run.
#[derive(Debug, Clone, PartialEq)]
pub struct Arm {
    pub label: String,
    /// Mean score over the stages.
    pub score: f64,
    /// Total cost over the stages.
    pub cost: f64,
    /// Per-stage scores, in stage order.
    pub stage_scores: Vec<f64>,
}

pub struct Chart {
    pub arms: Vec<Arm>,
    pub stage_names: Vec<String>,
    pub run_id: String,
    pub grader_commit: Option<String>,
}

pub fn load(root: &Path, spec: &ChartSpec) -> Result<Chart> {
    let text = std::fs::read_to_string(root.join(&spec.data)).with_context(|| format!("reading {}", spec.data))?;
    let data: Data = serde_json::from_str(&text).with_context(|| format!("parsing {}", spec.data))?;
    let run = data
        .runs
        .iter()
        .find(|r| r.run_id == spec.run)
        .with_context(|| format!("{} has no run {}", spec.data, spec.run))?;
    let mut stages: Vec<&Stage> = run.stages.iter().collect();
    stages.sort_by_key(|s| s.stage);
    let arms = spec
        .arms
        .iter()
        .map(|(key, label)| {
            let metric = |s: &Stage, name: &str| {
                s.arms
                    .get(key)
                    .and_then(|m| m.get(name))
                    .copied()
                    .with_context(|| format!("{}: stage {} has no {name} for arm {key}", spec.run, s.stage))
            };
            let stage_scores = stages
                .iter()
                .map(|s| metric(s, &spec.score))
                .collect::<Result<Vec<_>>>()?;
            let cost = stages.iter().map(|s| metric(s, &spec.cost)).sum::<Result<f64>>()?;
            Ok(Arm {
                label: label.clone(),
                score: stage_scores.iter().sum::<f64>() / stage_scores.len() as f64,
                cost,
                stage_scores,
            })
        })
        .collect::<Result<Vec<_>>>()?;
    Ok(Chart {
        arms,
        stage_names: stages
            .iter()
            .map(|s| {
                data.stages
                    .get(s.stage - 1)
                    .cloned()
                    .unwrap_or_else(|| s.stage.to_string())
            })
            .collect(),
        run_id: run.run_id.clone(),
        grader_commit: run.environment_commit.clone(),
    })
}

fn tokens(v: f64) -> String {
    if v >= 1e6 {
        format!("{:.2}M", v / 1e6)
    } else {
        format!("{:.0}k", v / 1e3)
    }
}

fn change(v: f64, control: f64) -> String {
    let pct = (v / control - 1.0) * 100.0;
    format!("{}{:.0}%", if pct >= 0.0 { "+" } else { "−" }, pct.abs())
}

/// Two bar panels, score and cost, as one HTML `<figure>` with no blank lines, so Markdown
/// passes it through as a single HTML block.
pub fn figure(spec: &ChartSpec, chart: &Chart) -> String {
    let (left0, left1, right0, right1) = (104.0, 296.0, 360.0, 580.0);
    let score_x = |v: f64| left0 + (v - spec.score_min) / (100.0 - spec.score_min) * (left1 - left0);
    let max_cost = chart.arms.iter().map(|a| a.cost).fold(0.0, f64::max);
    let step = if max_cost > 2e6 { 1e6 } else { 5e5 };
    let cost_max = (max_cost / step).ceil() * step;
    let cost_x = |v: f64| right0 + v / cost_max * (right1 - right0);
    let height = 40 + 48 * chart.arms.len() as i32;
    let mut svg = format!(
        "<svg viewBox=\"0 0 640 {}\" role=\"img\" aria-label=\"{}\">",
        height + 28,
        escape(
            &chart
                .arms
                .iter()
                .map(|a| format!("{}: score {:.1}, {} tokens", a.label, a.score, tokens(a.cost)))
                .collect::<Vec<_>>()
                .join("; ")
        )
    );
    let axis_note = if spec.score_min > 0.0 {
        format!(", axis from {}", spec.score_min)
    } else {
        String::new()
    };
    svg.push_str(&format!("<text class=\"title\" x=\"0\" y=\"14\">{}{axis_note}</text><text class=\"title\" x=\"{right0}\" y=\"14\">{}</text>", escape(&spec.score_label), escape(&spec.cost_label)));
    let score_ticks = [spec.score_min, (spec.score_min + 100.0) / 2.0, 100.0];
    let cost_ticks = [0.0, cost_max / 2.0, cost_max];
    for (i, (s, c)) in score_ticks.iter().zip(cost_ticks.iter()).enumerate() {
        let dash = if i == 0 { "" } else { " stroke-dasharray=\"2 3\"" };
        svg.push_str(&format!(
            "<line class=\"grid\" x1=\"{0:.1}\" y1=\"28\" x2=\"{0:.1}\" y2=\"{height}\"{dash}/><text class=\"tick\" x=\"{0:.1}\" y=\"{1}\">{2}</text>",
            score_x(*s), height + 18, s.round()
        ));
        svg.push_str(&format!(
            "<line class=\"grid\" x1=\"{0:.1}\" y1=\"28\" x2=\"{0:.1}\" y2=\"{height}\"{dash}/><text class=\"tick\" x=\"{0:.1}\" y=\"{1}\">{2}</text>",
            cost_x(*c), height + 18, if *c == 0.0 { "0".into() } else { tokens(*c) }
        ));
    }
    let control = chart.arms[0].cost;
    for (i, arm) in chart.arms.iter().enumerate() {
        let y = 36 + 48 * i as i32;
        let (sw, cw) = (score_x(arm.score) - left0, cost_x(arm.cost) - right0);
        let delta = if i == 0 {
            String::new()
        } else {
            format!("  {}", change(arm.cost, control))
        };
        svg.push_str(&format!(
            "<text class=\"arm\" x=\"0\" y=\"{ty}\">{label}</text>\
             <rect class=\"bar a{i}\" x=\"{left0}\" y=\"{y}\" width=\"{sw:.1}\" height=\"24\" rx=\"2\"/>\
             <text class=\"val\" x=\"{sx:.1}\" y=\"{ty}\">{score:.1}</text>\
             <rect class=\"bar a{i}\" x=\"{right0}\" y=\"{y}\" width=\"{cw:.1}\" height=\"24\" rx=\"2\"/>\
             <text class=\"val\" x=\"{cx:.1}\" y=\"{ty}\">{cost}{delta}</text>",
            ty = y + 17,
            label = escape(&arm.label),
            sx = left0 + sw + 6.0,
            score = arm.score,
            cx = right0 + cw + 6.0,
            cost = tokens(arm.cost),
        ));
    }
    svg.push_str("</svg>");
    let grader = chart
        .grader_commit
        .as_deref()
        .map(|c| format!(", grader <code>{}</code>", &c[..7.min(c.len())]))
        .unwrap_or_default();
    format!(
        "<figure class=\"chart\"><div class=\"fig\">{svg}</div><figcaption>Run <code>{}</code>{grader}. Means over {} stages; tokens summed. Drawn from the published data.</figcaption></figure>",
        escape(&chart.run_id),
        chart.stage_names.len()
    )
}

/// The same numbers as the figure, as a Markdown table for `.md` pages and agents.
pub fn summary_table(spec: &ChartSpec, chart: &Chart) -> String {
    let control = chart.arms[0].cost;
    let mut t = format!(
        "| Arm | {} | {} |\n|---|---:|---:|\n",
        spec.score_label, spec.cost_label
    );
    for (i, a) in chart.arms.iter().enumerate() {
        let delta = if i == 0 {
            String::new()
        } else {
            format!(" ({})", change(a.cost, control))
        };
        t.push_str(&format!(
            "| {} | {:.1} | {}{delta} |\n",
            a.label,
            a.score,
            tokens(a.cost)
        ));
    }
    t.push_str(&format!(
        "\nRun `{}`. Means over {} stages; tokens summed.\n",
        chart.run_id,
        chart.stage_names.len()
    ));
    t
}

/// Per-stage scores for every arm, as a Markdown table.
pub fn stage_table(chart: &Chart) -> String {
    let fmt = |v: f64| {
        if v.fract() == 0.0 {
            format!("{v:.0}")
        } else {
            format!("{v:.1}")
        }
    };
    let mut t = format!(
        "| Stage | {} |\n|---|{}\n",
        chart
            .arms
            .iter()
            .map(|a| a.label.as_str())
            .collect::<Vec<_>>()
            .join(" | "),
        "---:|".repeat(chart.arms.len())
    );
    for (i, name) in chart.stage_names.iter().enumerate() {
        t.push_str(&format!(
            "| {} · {} | {} |\n",
            i + 1,
            name,
            chart
                .arms
                .iter()
                .map(|a| fmt(a.stage_scores[i]))
                .collect::<Vec<_>>()
                .join(" | ")
        ));
    }
    t.push_str(&format!(
        "| **Mean** | {} |\n",
        chart
            .arms
            .iter()
            .map(|a| format!("**{:.1}**", a.score))
            .collect::<Vec<_>>()
            .join(" | ")
    ));
    t
}
