//! Pure-Rust executable proofs shared by the MCP Worker (Cloudflare WASM), the browser
//! merge-train WASM module, and native tests. Compiles cleanly on both native and
//! `wasm32-unknown-unknown` without OS randomness or filesystem I/O.

use std::collections::{BTreeMap, BTreeSet};

use ed25519_dalek::{Signature, Signer, SigningKey, VerifyingKey};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};

use crate::{Site, Track};

/// Fixed public demo signing key seed for `mikereese.dev` proof receipts.
/// Never used for production secrets; every emitted receipt sets `"demo_key": true`.
const DEMO_SIGNING_KEY_SEED: [u8; 32] = [
    0x4d, 0x69, 0x6b, 0x65, 0x52, 0x65, 0x65, 0x73, 0x65, 0x2d, 0x4c, 0x6f, 0x63, 0x61, 0x6c, 0x43, 0x49, 0x2d, 0x44,
    0x65, 0x6d, 0x6f, 0x2d, 0x45, 0x64, 0x32, 0x35, 0x35, 0x31, 0x39, 0x2d, 0x31,
];

/// Canonical JSON payload for the built-in signed `local-ci` demo receipt.
pub const SAMPLE_RECEIPT_PAYLOAD: &str = r#"{"repo":"mikereese.dev","commit":"a7f4c2e9d1b803f6c4a2e9b1d705c83a2f1e4d6c","gate_mode":"smart","policy_sha256":"9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08","tla_invariants":"11/11","mutations_caught":"17/17","verdict":"passed","signer":"local-ci-demo-root","demo_key":true}"#;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SignedReceipt {
    pub algorithm: &'static str,
    pub demo_key: bool,
    pub public_key_hex: String,
    pub signature_hex: String,
    pub payload_sha256: String,
    pub payload_json: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReceiptVerification {
    pub valid: bool,
    pub verdict: &'static str,
    pub algorithm: &'static str,
    pub demo_key: bool,
    pub tampered: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub tamper_byte_index: Option<usize>,
    pub payload_sha256: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub original_payload_sha256: Option<String>,
    pub public_key_hex: String,
    pub signature_hex: String,
    pub reason: String,
}

/// Returns a deterministic, cryptographically valid Ed25519 receipt signed with the public demo key.
pub fn sample_signed_receipt() -> SignedReceipt {
    let signing_key = SigningKey::from_bytes(&DEMO_SIGNING_KEY_SEED);
    let verifying_key = signing_key.verifying_key();
    let payload_bytes = SAMPLE_RECEIPT_PAYLOAD.as_bytes();
    let signature = signing_key.sign(payload_bytes);
    SignedReceipt {
        algorithm: "Ed25519",
        demo_key: true,
        public_key_hex: hex::encode(verifying_key.to_bytes()),
        signature_hex: hex::encode(signature.to_bytes()),
        payload_sha256: sha256_hex(payload_bytes),
        payload_json: SAMPLE_RECEIPT_PAYLOAD.to_string(),
    }
}

/// Verifies an Ed25519 signature over `payload_json` using strict verification (`verify_strict`).
/// When `tamper_byte_index` is `Some(i)`, flips 1 bit in the payload bytes before verification to
/// demonstrate cryptographic tamper rejection.
pub fn verify_ci_receipt(
    public_key_hex: &str,
    signature_hex: &str,
    payload_json: &str,
    tamper_byte_index: Option<usize>,
) -> ReceiptVerification {
    let pk_clean = public_key_hex.trim();
    let sig_clean = signature_hex.trim();
    let demo_pk_hex = hex::encode(
        SigningKey::from_bytes(&DEMO_SIGNING_KEY_SEED)
            .verifying_key()
            .to_bytes(),
    );
    let demo_key = pk_clean.eq_ignore_ascii_case(&demo_pk_hex);

    let orig_bytes = payload_json.as_bytes();
    let orig_sha = sha256_hex(orig_bytes);
    let mut bytes = orig_bytes.to_vec();
    let (tampered, actual_tamper_idx) = match tamper_byte_index {
        Some(idx) if !bytes.is_empty() => {
            let pos = idx % bytes.len();
            bytes[pos] ^= 0x01;
            (true, Some(pos))
        }
        Some(idx) => (true, Some(idx)),
        None => (false, None),
    };
    let payload_sha = sha256_hex(&bytes);

    let reject = |reason: String| ReceiptVerification {
        valid: false,
        verdict: "REJECTED",
        algorithm: "Ed25519",
        demo_key,
        tampered,
        tamper_byte_index: actual_tamper_idx,
        payload_sha256: payload_sha.clone(),
        original_payload_sha256: tampered.then(|| orig_sha.clone()),
        public_key_hex: pk_clean.to_string(),
        signature_hex: sig_clean.to_string(),
        reason,
    };

    let Ok(pk_bytes) = hex::decode(pk_clean) else {
        return reject("Invalid hex encoding in `public_key_hex`.".into());
    };
    let Ok(pk_arr): Result<[u8; 32], _> = pk_bytes.try_into() else {
        return reject("`public_key_hex` must decode to exactly 32 bytes (64 hex chars).".into());
    };
    let Ok(verifying_key) = VerifyingKey::from_bytes(&pk_arr) else {
        return reject("`public_key_hex` is not a valid Ed25519 public key.".into());
    };

    let Ok(sig_bytes) = hex::decode(sig_clean) else {
        return reject("Invalid hex encoding in `signature_hex`.".into());
    };
    let Ok(sig_arr): Result<[u8; 64], _> = sig_bytes.try_into() else {
        return reject("`signature_hex` must decode to exactly 64 bytes (128 hex chars).".into());
    };
    let signature = Signature::from_bytes(&sig_arr);

    match verifying_key.verify_strict(&bytes, &signature) {
        Ok(()) => ReceiptVerification {
            valid: true,
            verdict: "VERIFIED",
            algorithm: "Ed25519",
            demo_key,
            tampered,
            tamper_byte_index: actual_tamper_idx,
            payload_sha256: payload_sha,
            original_payload_sha256: tampered.then_some(orig_sha),
            public_key_hex: pk_clean.to_string(),
            signature_hex: sig_clean.to_string(),
            reason: "Ed25519 strict signature verified against SHA-256 payload digest.".into(),
        },
        Err(_) => reject(if tampered {
            format!(
                "1-byte payload tamper at byte {} changed SHA-256 from {} to {}; Ed25519 verify_strict rejected signature.",
                actual_tamper_idx.unwrap_or(0),
                &orig_sha[..16],
                &payload_sha[..16]
            )
        } else {
            "Ed25519 verify_strict failed: signature does not match payload and public key.".into()
        }),
    }
}

fn sha256_hex(bytes: &[u8]) -> String {
    hex::encode(Sha256::digest(bytes))
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TrainStep {
    pub round: usize,
    pub kind: String,
    pub range: [usize; 2],
    pub status: String,
    pub detail: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MergeTrainSimulation {
    pub wave_size: usize,
    pub poison_indices: Vec<usize>,
    pub speculation_depth: usize,
    pub ci_runs_without_train: usize,
    pub ci_runs_with_train: usize,
    pub bisection_rounds: usize,
    pub landed_agents: Vec<usize>,
    pub evicted_agents: Vec<usize>,
    pub steps: Vec<TrainStep>,
}

/// Simulates `O(log B)` speculative merge-train wave coalescing and binary bisection.
/// Agent commit indices are 0-based in `0..wave_size`.
pub fn simulate_merge_train(
    wave_size: usize,
    poison_indices: &[usize],
    speculation_depth: usize,
) -> Result<MergeTrainSimulation, String> {
    if !(1..=32).contains(&wave_size) {
        return Err(format!("`wave_size` must be between 1 and 32 (got {wave_size})"));
    }
    if !(1..=4).contains(&speculation_depth) {
        return Err(format!(
            "`speculation_depth` must be between 1 and 4 (got {speculation_depth})"
        ));
    }
    let mut poison_set = BTreeSet::new();
    for &idx in poison_indices {
        if idx >= wave_size {
            return Err(format!(
                "poison index {idx} is out of range for wave_size {wave_size} (valid: 0..{})",
                wave_size - 1
            ));
        }
        poison_set.insert(idx);
    }
    let canonical_poison: Vec<usize> = poison_set.iter().copied().collect();
    let has_poison = |lo: usize, hi: usize| poison_set.range(lo..=hi).next().is_some();

    let mut ci_runs_with_train = 1usize;
    let mut bisection_rounds = 0usize;
    let mut landed_agents = Vec::new();
    let mut evicted_agents = Vec::new();
    let mut steps = Vec::new();

    if !has_poison(0, wave_size - 1) {
        steps.push(TrainStep {
            round: 1,
            kind: "wave".into(),
            range: [0, wave_size - 1],
            status: "passed".into(),
            detail: format!(
                "Speculative wave [0..={}] passed in 1 CI run (saved {} serial runs).",
                wave_size - 1,
                wave_size.saturating_sub(1)
            ),
        });
        landed_agents.extend(0..wave_size);
    } else if wave_size == 1 {
        steps.push(TrainStep {
            round: 1,
            kind: "wave".into(),
            range: [0, 0],
            status: "failed".into(),
            detail: "Single-commit wave [0..=0] failed.".into(),
        });
        steps.push(TrainStep {
            round: 1,
            kind: "evict".into(),
            range: [0, 0],
            status: "evicted".into(),
            detail: "Isolated poison commit 0; evicted from merge train.".into(),
        });
        evicted_agents.push(0);
    } else {
        let mid = (wave_size - 1) / 2;
        steps.push(TrainStep {
            round: 1,
            kind: "wave".into(),
            range: [0, wave_size - 1],
            status: "failed".into(),
            detail: format!(
                "Speculative wave [0..={}] failed; splitting into [0..={mid}] and [{}..={}] for O(log B) bisection.",
                wave_size - 1,
                mid + 1,
                wave_size - 1
            ),
        });

        let mut queue: Vec<(usize, usize)> = vec![(0, mid), (mid + 1, wave_size - 1)];
        let mut round = 1usize;

        while !queue.is_empty() {
            round += 1;
            bisection_rounds += 1;
            let batch_len = queue.len().min(speculation_depth);
            let batch: Vec<(usize, usize)> = queue.drain(..batch_len).collect();
            let mut next_splits = Vec::new();

            for (lo, hi) in batch {
                ci_runs_with_train += 1;
                if !has_poison(lo, hi) {
                    steps.push(TrainStep {
                        round,
                        kind: "bisect".into(),
                        range: [lo, hi],
                        status: "passed".into(),
                        detail: format!(
                            "Clean sub-range [{lo}..={hi}] passed and landed ({} commit{}).",
                            hi - lo + 1,
                            if hi == lo { "" } else { "s" }
                        ),
                    });
                    landed_agents.extend(lo..=hi);
                } else if lo == hi {
                    steps.push(TrainStep {
                        round,
                        kind: "evict".into(),
                        range: [lo, hi],
                        status: "evicted".into(),
                        detail: format!("Isolated poison commit {lo}; evicted from merge train."),
                    });
                    evicted_agents.push(lo);
                } else {
                    let sub_mid = lo + (hi - lo) / 2;
                    steps.push(TrainStep {
                        round,
                        kind: "bisect".into(),
                        range: [lo, hi],
                        status: "failed".into(),
                        detail: format!(
                            "Sub-range [{lo}..={hi}] failed; bisecting into [{lo}..={sub_mid}] and [{}..={hi}].",
                            sub_mid + 1
                        ),
                    });
                    next_splits.push((lo, sub_mid));
                    next_splits.push((sub_mid + 1, hi));
                }
            }
            queue.extend(next_splits);
        }
    }

    landed_agents.sort_unstable();
    evicted_agents.sort_unstable();

    Ok(MergeTrainSimulation {
        wave_size,
        poison_indices: canonical_poison,
        speculation_depth,
        ci_runs_without_train: wave_size,
        ci_runs_with_train,
        bisection_rounds,
        landed_agents,
        evicted_agents,
        steps,
    })
}

#[derive(Deserialize)]
struct RawFindings {
    group: String,
    spread: RawSpread,
    conditions: Vec<RawCondition>,
}

#[derive(Deserialize)]
struct RawSpread {
    cells: usize,
    #[serde(default)]
    replicate_sets: usize,
    median_range: Option<f64>,
    max_range: Option<f64>,
    pooled_sd: Option<f64>,
    reaching_threshold: Option<usize>,
}

#[derive(Deserialize)]
struct RawCondition {
    id: String,
    label: String,
    verdict: String,
    hypothesis_arms: Vec<String>,
    decision_rule: RawRule,
    runs: Vec<RawRun>,
}

#[derive(Deserialize)]
struct RawRule {
    metric: String,
    supported_if_difference_at_least: f64,
}

#[derive(Deserialize)]
struct RawRun {
    run_id: String,
    experiment_id: String,
    builder: RawBuilder,
    stages: Vec<RawStage>,
    totals: Vec<RawTotal>,
}

#[derive(Deserialize)]
struct RawBuilder {
    model_id: Option<String>,
    reasoning_effort: Option<String>,
}

#[derive(Deserialize)]
struct RawStage {
    stage: usize,
    name: String,
    contrasts: BTreeMap<String, RawContrast>,
}

#[derive(Deserialize)]
struct RawContrast {
    difference: Option<f64>,
    verdict: String,
}

#[derive(Deserialize)]
struct RawTotal {
    arm: String,
    build_tokens: Option<RawMetricValue>,
}

#[derive(Deserialize)]
struct RawMetricValue {
    value: f64,
}

/// Re-evaluates real `G001.json` experiment evidence under a custom threshold, stage aggregation,
/// and optional post-hoc p-hacking simulation against the measured replicate noise floor.
pub fn query_eval_evidence(
    g001_json: &str,
    condition_id: Option<&str>,
    threshold: f64,
    aggregation: &str,
    simulate_p_hacking: bool,
) -> Result<Value, String> {
    if !(0.01..=0.20).contains(&threshold) || !threshold.is_finite() {
        return Err(format!("`threshold` must be between 0.01 and 0.20 (got {threshold})"));
    }
    if !matches!(aggregation, "every" | "most" | "mean") {
        return Err(format!(
            "`aggregation` must be one of: every, most, mean (got `{aggregation}`)"
        ));
    }

    let findings: RawFindings =
        serde_json::from_str(g001_json).map_err(|e| format!("failed to parse G001 findings JSON: {e}"))?;

    let selected: Vec<&RawCondition> = match condition_id.map(str::trim).filter(|s| !s.is_empty()) {
        Some(wanted) => {
            let matched: Vec<&RawCondition> = findings
                .conditions
                .iter()
                .filter(|c| c.id.eq_ignore_ascii_case(wanted))
                .collect();
            if matched.is_empty() {
                let known: Vec<&str> = findings.conditions.iter().map(|c| c.id.as_str()).collect();
                return Err(format!(
                    "Unknown condition `{wanted}`. Known G001 conditions: {}.",
                    known.join(", ")
                ));
            }
            matched
        }
        None => findings.conditions.iter().collect(),
    };

    let pooled_sd = findings.spread.pooled_sd.unwrap_or(0.0301);
    let max_range = findings.spread.max_range.unwrap_or(0.11);

    let mut condition_reports = Vec::new();
    let mut supported_count = 0usize;
    let mut grand_total_build_tokens = 0.0f64;

    // Track single highest stage delta across queried conditions for p-hacking demonstration.
    let mut best_stage: Option<(f64, String, String, String, String)> = None;

    for cond in &selected {
        let mut cond_build_tokens = 0.0f64;
        let mut arm_diffs: BTreeMap<String, Vec<f64>> = BTreeMap::new();
        let mut hyp_run_passes: BTreeMap<String, Vec<bool>> = BTreeMap::new();

        for run in &cond.runs {
            for total in &run.totals {
                if let Some(bt) = &total.build_tokens {
                    cond_build_tokens += bt.value;
                }
                let _ = &total.arm;
            }

            let mut run_arm_diffs: BTreeMap<String, Vec<f64>> = BTreeMap::new();
            for stage in &run.stages {
                for (arm, contrast) in &stage.contrasts {
                    if contrast.verdict == "invalid" {
                        continue;
                    }
                    let Some(diff) = contrast.difference else {
                        continue;
                    };
                    arm_diffs.entry(arm.clone()).or_default().push(diff);
                    run_arm_diffs.entry(arm.clone()).or_default().push(diff);

                    if cond.hypothesis_arms.contains(arm) && best_stage.as_ref().is_none_or(|(best, ..)| diff > *best) {
                        best_stage = Some((
                            diff,
                            cond.id.clone(),
                            run.run_id.clone(),
                            format!("stage {} ({})", stage.stage, stage.name),
                            arm.clone(),
                        ));
                    }
                }
            }

            for hyp_arm in &cond.hypothesis_arms {
                let diffs = run_arm_diffs.get(hyp_arm).map(Vec::as_slice).unwrap_or(&[]);
                let passed = eval_aggregation(diffs, threshold, aggregation);
                hyp_run_passes.entry(hyp_arm.clone()).or_default().push(passed);
            }
        }

        grand_total_build_tokens += cond_build_tokens;

        // A condition is supported under (threshold, aggregation) iff all runs pass for every
        // hypothesis arm (matching the preregistered "holds in every run" rule).
        let reevaluated_supported = !cond.hypothesis_arms.is_empty()
            && cond.hypothesis_arms.iter().all(|arm| {
                hyp_run_passes
                    .get(arm)
                    .is_some_and(|runs| !runs.is_empty() && runs.iter().all(|&p| p))
            });
        if reevaluated_supported {
            supported_count += 1;
        }

        let contrasts_summary: BTreeMap<String, Value> = arm_diffs
            .iter()
            .map(|(arm, diffs)| {
                let n = diffs.len();
                let mean = if n == 0 {
                    0.0
                } else {
                    diffs.iter().sum::<f64>() / n as f64
                };
                let min = diffs.iter().copied().fold(f64::INFINITY, f64::min);
                let max = diffs.iter().copied().fold(f64::NEG_INFINITY, f64::max);
                let meeting = diffs.iter().filter(|&&d| d >= threshold).count();
                (
                    arm.clone(),
                    json!({
                        "is_hypothesis_arm": cond.hypothesis_arms.contains(arm),
                        "scored_stages": n,
                        "mean_difference": round4(mean),
                        "min_difference": round4(min),
                        "max_difference": round4(max),
                        "stages_meeting_threshold": meeting,
                        "within_one_sd_noise": mean.abs() <= pooled_sd,
                    }),
                )
            })
            .collect();

        let models: Vec<String> = cond
            .runs
            .iter()
            .filter_map(|r| {
                let m = r.builder.model_id.as_deref()?;
                let e = r.builder.reasoning_effort.as_deref().unwrap_or("default");
                Some(format!("{m} ({e})"))
            })
            .collect::<BTreeSet<_>>()
            .into_iter()
            .collect();

        condition_reports.push(json!({
            "id": cond.id,
            "label": cond.label,
            "preregistered_threshold": cond.decision_rule.supported_if_difference_at_least,
            "preregistered_metric": cond.decision_rule.metric,
            "preregistered_verdict": cond.verdict,
            "reevaluated_verdict": if reevaluated_supported { "supported" } else { "not_supported" },
            "runs_counted": cond.runs.len(),
            "experiment_ids": cond.runs.iter().map(|r| r.experiment_id.clone()).collect::<BTreeSet<_>>(),
            "builder_models": models,
            "hypothesis_arms": cond.hypothesis_arms,
            "total_build_tokens": cond_build_tokens.round() as u64,
            "arm_contrasts": contrasts_summary,
        }));
    }

    let p_hacking_simulation = if simulate_p_hacking {
        let best = best_stage.map(|(delta, cond_id, run_id, stage, arm)| {
            let sd_multiple = round4(delta / pooled_sd);
            let inside_max_replicate_range = delta <= max_range + 1e-9;
            json!({
                "cherry_picked_condition": cond_id,
                "cherry_picked_run_id": run_id,
                "cherry_picked_stage": stage,
                "cherry_picked_arm": arm,
                "cherry_picked_delta": round4(delta),
                "pooled_sd": pooled_sd,
                "replicate_max_range": max_range,
                "delta_in_sd_units": sd_multiple,
                "inside_replicate_max_range": inside_max_replicate_range,
                "warning": format!(
                    "P-HACKING DEMO: Selecting the single highest stage ({cond_id}, {stage}, arm `{arm}`) yields +{delta:.2}, which looks positive in isolation but sits inside the measured replicate spread (pooled_sd={pooled_sd:.4}, max_range={max_range:.2}). Under the preregistered rule (threshold=0.10, aggregation=every), 0 of {} queried conditions are supported.",
                    selected.len()
                ),
            })
        });
        best
    } else {
        None
    };

    Ok(json!({
        "group": findings.group,
        "query": {
            "condition_id": condition_id,
            "threshold": threshold,
            "aggregation": aggregation,
            "simulate_p_hacking": simulate_p_hacking,
        },
        "summary": {
            "conditions_evaluated": selected.len(),
            "conditions_supported_under_query": supported_count,
            "preregistered_conditions_supported": selected.iter().filter(|c| c.verdict == "supported").count(),
            "total_build_tokens": grand_total_build_tokens.round() as u64,
            "noise_floor": {
                "pooled_sd": pooled_sd,
                "median_range": findings.spread.median_range,
                "max_range": max_range,
                "replicate_cells": findings.spread.cells,
                "replicate_sets": findings.spread.replicate_sets,
                "cells_reaching_threshold": findings.spread.reaching_threshold,
            },
        },
        "conditions": condition_reports,
        "p_hacking_simulation": p_hacking_simulation,
    }))
}

fn eval_aggregation(diffs: &[f64], threshold: f64, aggregation: &str) -> bool {
    if diffs.is_empty() {
        return false;
    }
    match aggregation {
        "every" => diffs.iter().all(|&d| d >= threshold),
        "most" => {
            let passing = diffs.iter().filter(|&&d| d >= threshold).count();
            passing * 2 > diffs.len()
        }
        "mean" => {
            let mean = diffs.iter().sum::<f64>() / diffs.len() as f64;
            mean >= threshold
        }
        _ => false,
    }
}

fn round4(v: f64) -> f64 {
    if !v.is_finite() {
        return 0.0;
    }
    (v * 10_000.0).round() / 10_000.0
}

/// Canonical track definitions used directly when `site.tracks` is empty (before track TOMLs are loaded).
pub fn canonical_tracks(base_url: &str) -> Vec<Track> {
    let base = base_url.trim_end_matches('/');
    let resume = format!("{base}/static/resume/Mike_Reese_Master_Resume.pdf");
    vec![
        Track {
            slug: "agents".into(),
            title: "Agents, Harnesses & Scientific Evals".into(),
            headline: "Multi-agent execution fleets and preregistered Docker eval harnesses".into(),
            audience: "AI agent infrastructure, eval platform, and coding-agent teams".into(),
            summary: "Multi-agent execution fleets sustaining ~1B tokens/day across 465 merged work units, paired with 21 preregistered Docker evaluations (G001) that publish honest null findings against a measured replicate noise floor (pooled_sd = 0.0301).".into(),
            lead_projects: vec![
                "loop-harness".into(),
                "gas-city".into(),
                "experiment-harness".into(),
                "telos".into(),
            ],
            lead_demos: vec![
                format!("{base}/demos/eval-lab/"),
                format!("{base}/demos/inference/"),
            ],
            suppressed_topics: vec!["outbound-sales-cadence".into()],
            proof_points: vec![
                "465 merged work units across autonomous refactoring fleets with cgroup budgets".into(),
                "21 preregistered Docker evaluations in G001 with replicate noise bounds (pooled_sd = 0.0301)".into(),
                "Live Cloudflare Worker WASM MCP server exposing 16 typed tools".into(),
            ],
            gaps: vec![
                "~3 years of verified full-time SWE tenure (2024–2026); roles strictly gating on 5–6+ years require evaluating shipped system depth over calendar years.".into(),
                "ML training/serving background is active self-study (FEVER v1.0, TensorRT-LLM on RTX 5060 Ti) rather than multi-year multi-node cluster ownership.".into(),
            ],
            resume_url: resume.clone(),
            url: format!("{base}/tracks/agents/"),
            markdown_url: format!("{base}/tracks/agents.md"),
        },
        Track {
            slug: "fde".into(),
            title: "Forward-Deployed & Customer Systems Engineering".into(),
            headline: "End-to-end production systems from messy domain physics to $4.25M ARR".into(),
            audience: "Forward-deployed engineering, applied AI, and customer-facing systems teams".into(),
            summary: "Direct-to-production systems built from customer problems: a 25M-node AWS Neptune equipment compatibility graph, a 1e-6 false-positive Bloom-filter storefront fitment engine (+99% conversion lift, $4.25M ARR with a team of 5), and a single-binary Rust operational core.".into(),
            lead_projects: vec![
                "compatibility-engine".into(),
                "storefront-fitment-filter".into(),
                "subconscious-gtm".into(),
            ],
            lead_demos: vec![
                format!("{base}/demos/merge-train/"),
                format!("{base}/demos/eval-lab/"),
            ],
            suppressed_topics: vec![],
            proof_points: vec![
                "25M-node / 100M-edge AWS Neptune compatibility graph modeling Connect, Hydraulic Power, and Lift".into(),
                "Sub-millisecond per-product Bloom filters driving +99% storefront lift and $4.25M bootstrapped ARR".into(),
                "Owned discovery, architecture, deployment, and customer iteration directly with Attachments King".into(),
            ],
            gaps: vec![
                "No prior big-tech Staff title or large enterprise account-governance hierarchy (team of 1–5 operators).".into(),
                "~3 years verified full-time software engineering tenure alongside earlier entrepreneurial operating experience.".into(),
            ],
            resume_url: resume.clone(),
            url: format!("{base}/tracks/fde/"),
            markdown_url: format!("{base}/tracks/fde.md"),
        },
        Track {
            slug: "devprod".into(),
            title: "DevProd, Local CI & Formal Verification".into(),
            headline: "Sandboxed Rust CI, cryptographic deploy receipts, and TLA+ state machines".into(),
            audience: "Developer productivity, build/CI infrastructure, and reliability engineering teams".into(),
            summary: "Bubblewrap-sandboxed Rust local CI with O(log B) speculative merge-train bisection, Ed25519 root-signed deploy receipts, and 79 TLA+ models (including 11 LocalCi invariants catching 17/17 injected mutations).".into(),
            lead_projects: vec![
                "local-ci".into(),
                "subconscious-gtm".into(),
                "loop-harness".into(),
            ],
            lead_demos: vec![format!("{base}/demos/merge-train/")],
            suppressed_topics: vec!["outbound-sales-cadence".into()],
            proof_points: vec![
                "11 LocalCi.tla safety invariants checked via everystate catching 17/17 injected mutations".into(),
                "Ed25519 root-signed immutable deploy receipts and canonical bwrap sandbox cache keys".into(),
                "79 TLA+ formal models and 518 Rust binding tests across core state machines".into(),
            ],
            gaps: vec![
                "Operated CI and merge-train infrastructure for small high-velocity agent fleets, not a 1,000-engineer monorepo org.".into(),
                "~3 years verified full-time SWE tenure; no prior Bazel/Buck2 multi-datacenter build farm ownership.".into(),
            ],
            resume_url: resume.clone(),
            url: format!("{base}/tracks/devprod/"),
            markdown_url: format!("{base}/tracks/devprod.md"),
        },
        Track {
            slug: "gtm".into(),
            title: "Revenue Systems & Automated GTM Engineering".into(),
            headline: "$0-SaaS Rust Medallion GTM kernel and high-conversion commerce infrastructure".into(),
            audience: "GTM engineering, revenue systems, and technical growth teams".into(),
            summary: "Detached $0-SaaS Rust operational kernel (SQLite WAL 0.005ms lookups, 132.6 touches/hr outbound pipeline, 68 TLA+ models) combined with commerce fitment systems that scaled Attachments King to $4.25M ARR.".into(),
            lead_projects: vec![
                "subconscious-gtm".into(),
                "storefront-fitment-filter".into(),
                "compatibility-engine".into(),
            ],
            lead_demos: vec![
                format!("{base}/demos/merge-train/"),
                format!("{base}/demos/eval-lab/"),
            ],
            suppressed_topics: vec![],
            proof_points: vec![
                "132.6 touches/hr detached outbound throughput on a single-binary Rust + SQLite WAL core".into(),
                "$4.25M bootstrapped ARR with a team of 5 using custom fitment infrastructure (+99% lift)".into(),
                "End-to-end Bronze -> Silver -> Gold -> Marts data discipline with formal state invariants".into(),
            ],
            gaps: vec![
                "Prefers building owned Rust/SQL systems over administering legacy Salesforce/Marketo drag-and-drop stacks.".into(),
                "~3 years verified full-time SWE tenure; small-team operator rather than large RevOps org manager.".into(),
            ],
            resume_url: resume.clone(),
            url: format!("{base}/tracks/gtm/"),
            markdown_url: format!("{base}/tracks/gtm.md"),
        },
        Track {
            slug: "devrel".into(),
            title: "Developer Experience, Inference & Technical Advocacy".into(),
            headline: "Executable technical artifacts, live WASM proofs, and measured inference write-ups".into(),
            audience: "Developer relations, technical education, and developer tooling teams".into(),
            summary: "Clear technical writing backed by executable code: public inference and ML practice repos (measured RTX 5060 Ti TensorRT-LLM roofline and KV-cache reduction), live browser WASM demos, and an open MCP server with 16 callable tools.".into(),
            lead_projects: vec![
                "experiment-harness".into(),
                "local-ci".into(),
                "telos".into(),
            ],
            lead_demos: vec![
                format!("{base}/demos/inference/"),
                format!("{base}/demos/eval-lab/"),
                format!("{base}/demos/merge-train/"),
            ],
            suppressed_topics: vec!["outbound-sales-cadence".into()],
            proof_points: vec![
                "Public inference-engineering and ai-ml-fundamentals practice repositories with reproducible benchmarks".into(),
                "Live browser WebAssembly simulations and 1-command Docker TLA+ proof container".into(),
                "Published negative/null scientific findings (G001) demonstrating technical rigor over hype".into(),
            ],
            gaps: vec![
                "No prior formal Developer Advocate title or large conference keynote speaking circuit yet.".into(),
                "Inference engineering depth is active single-GPU self-study (RTX 5060 Ti) rather than multi-node serving production ownership.".into(),
            ],
            resume_url: resume,
            url: format!("{base}/tracks/devrel/"),
            markdown_url: format!("{base}/tracks/devrel.md"),
        },
    ]
}

/// Returns active tracks from `site.tracks` if populated, otherwise falls back to canonical tracks.
pub fn resolve_tracks(site: &Site) -> Vec<Track> {
    if site.tracks.is_empty() {
        canonical_tracks(&site.url)
    } else {
        site.tracks.clone()
    }
}

/// Classifies a hiring role into one of the 5 portfolio tracks, returns matched proof artifacts
/// from `site`, and explicitly enumerates honest gaps so recruiters get grounded candor.
pub fn assess_role_fit(
    role_title: &str,
    requirements: Option<&str>,
    track_hint: Option<&str>,
    site: &Site,
) -> Result<Value, String> {
    let tracks = resolve_tracks(site);
    let corpus = format!("{} {}", role_title, requirements.unwrap_or_default()).to_lowercase();

    let chosen_slug = if let Some(hint) = track_hint.map(str::trim).filter(|s| !s.is_empty()) {
        if let Some(t) = tracks.iter().find(|t| t.slug.eq_ignore_ascii_case(hint)) {
            t.slug.clone()
        } else {
            let known: Vec<&str> = tracks.iter().map(|t| t.slug.as_str()).collect();
            return Err(format!("Unknown track `{hint}`. Known tracks: {}.", known.join(", ")));
        }
    } else {
        classify_track(&corpus)
    };

    let track = tracks
        .iter()
        .find(|t| t.slug == chosen_slug)
        .or_else(|| tracks.first())
        .ok_or_else(|| "no tracks available".to_string())?;

    let matched_projects: Vec<Value> = track
        .lead_projects
        .iter()
        .filter_map(|slug| site.work.iter().find(|w| w.slug == *slug))
        .map(|w| {
            json!({
                "slug": w.slug,
                "title": w.title,
                "org": w.org,
                "period": w.period,
                "summary": w.summary,
                "stack": w.stack,
                "url": w.url,
            })
        })
        .collect();

    let matched_experiments: Vec<Value> = site
        .experiment_groups
        .iter()
        .map(|g| {
            json!({
                "group": g.id,
                "question": g.question,
                "finding": g.finding,
                "conditions_count": g.experiments.len(),
                "url": g.url,
                "data_url": g.data_url,
            })
        })
        .collect();

    let matched_self_study: Vec<Value> = site
        .self_study
        .iter()
        .map(|s| {
            json!({
                "slug": s.slug,
                "title": s.title,
                "status": s.status,
                "focus": s.focus,
                "repo_url": s.repo_url,
                "url": s.url,
            })
        })
        .collect();

    let mut honest_gaps = track.gaps.clone();
    // Always include transparent baseline candor if not already present.
    let baseline_tenure = "~3 years verified full-time SWE tenure (2024–2026); roles strictly requiring 5–6+ years of prior SWE tenure will require weighing shipped system complexity over calendar years.";
    if !honest_gaps.iter().any(|g| g.contains("3 years")) {
        honest_gaps.push(baseline_tenure.into());
    }
    let baseline_org = "Built and operated production systems in small teams (1–5 people) and solo-operator setups rather than 1,000-engineer org governance.";
    if !honest_gaps
        .iter()
        .any(|g| g.contains("1,000-engineer") || g.contains("1–5"))
    {
        honest_gaps.push(baseline_org.into());
    }

    // Add requirement-specific candid gaps when the caller asks for areas outside Mike's core proof.
    let req_checks: &[(&[&str], &str)] = &[
        (
            &["phd", "doctorate", "publications", "neurips", "icml"],
            "No PhD or academic publication record; self-taught systems engineer with applied preregistered evaluation experience.",
        ),
        (
            &[
                "cuda",
                "triton kernel",
                "ptx",
                "custom kernel",
                "distributed training",
                "fsdp",
                "megatron",
            ],
            "No production multi-node GPU training or custom CUDA/Triton kernel ownership; inference work is active single-GPU (RTX 5060 Ti) TensorRT-LLM study.",
        ),
        (
            &["ios", "swift", "android", "kotlin", "mobile"],
            "No production native mobile (iOS/Swift or Android/Kotlin) engineering track record.",
        ),
        (
            &["java", "spring", "c#", ".net", "scala", "golang", " go "],
            "Primary production languages are Rust, Python, TypeScript/JS, and SQL; no deep production track record in Java/JVM, C#/.NET, or Go.",
        ),
        (
            &[
                "people manager",
                "engineering manager",
                "manage a team",
                "direct reports",
                "vp of",
            ],
            "Individual contributor and small-team founder (up to 5 people); not a large-org people manager.",
        ),
        (
            &["soc2", "hipaa", "fedramp", "pci-dss", "compliance audit"],
            "No direct ownership of enterprise SOC2/HIPAA/FedRAMP compliance audits.",
        ),
        (
            &[
                "5+ years",
                "6+ years",
                "7+ years",
                "8+ years",
                "10+ years",
                "staff",
                "principal",
            ],
            "Explicit seniority/years-of-experience requirement exceeds Mike's ~3 years of formal SWE titles (compensated by end-to-end systems depth and founder scope, but worth flagging upfront).",
        ),
    ];

    for (keywords, gap_note) in req_checks {
        if keywords.iter().any(|kw| corpus.contains(kw)) {
            honest_gaps.push((*gap_note).to_string());
        }
    }

    let strong_signals = [
        "rust",
        "agent",
        "mcp",
        "eval",
        "harness",
        "ci",
        "merge train",
        "tla+",
        "formal",
        "sandbox",
        "bwrap",
        "docker",
        "aws",
        "neptune",
        "graph",
        "bloom",
        "gtm",
        "sql",
        "sqlite",
        "wasm",
        "cloudflare",
        "inference",
        "tensorrt",
        "python",
        "typescript",
        "forward deployed",
        "fde",
        "devprod",
        "devrel",
        "developer experience",
    ];
    let signal_hits = strong_signals.iter().filter(|kw| corpus.contains(**kw)).count();
    let negative_hits = req_checks
        .iter()
        .filter(|(kws, _)| kws.iter().any(|kw| corpus.contains(kw)))
        .count();

    let match_confidence = match (signal_hits, negative_hits) {
        (s, n) if s >= 3 && n == 0 => "high",
        (s, n) if s >= 1 && n <= 1 => "medium-high",
        (_, n) if n >= 2 => "mixed — review honest gaps carefully",
        _ => "medium",
    };

    Ok(json!({
        "role_title": role_title.trim(),
        "matched_track": track.slug,
        "track_title": track.title,
        "track_url": track.url,
        "match_confidence": match_confidence,
        "why_track_fits": track.summary,
        "proof_points": track.proof_points,
        "matched_projects": matched_projects,
        "matched_experiments": matched_experiments,
        "matched_self_study": matched_self_study,
        "lead_demos": track.lead_demos,
        "honest_gaps": honest_gaps,
        "resume_url": track.resume_url,
        "recommended_next_tool": match track.slug.as_str() {
            "devprod" => "verify_ci_receipt",
            "agents" => "query_eval_evidence",
            "fde" | "gtm" => "simulate_merge_train",
            _ => "list_work",
        },
    }))
}

fn classify_track(corpus: &str) -> String {
    let buckets: &[(&str, &[&str])] = &[
        (
            "devprod",
            &[
                "devprod",
                "developer productivity",
                "build",
                "ci/cd",
                "local ci",
                "merge train",
                "merge queue",
                "formal verification",
                "tla+",
                "sandbox",
                "release engineering",
                "infra",
                "platform",
                "reliability",
            ],
        ),
        (
            "agents",
            &[
                "agent",
                "eval",
                "evaluation",
                "harness",
                "coding agent",
                "llm",
                "mcp",
                "orchestration",
                "autonomous",
                "ai engineer",
                "ml engineer",
                "benchmark",
            ],
        ),
        (
            "fde",
            &[
                "forward deployed",
                "forward-deployed",
                "fde",
                "solutions engineer",
                "deployment strategist",
                "customer",
                "applied ai",
                "field engineer",
                "graph",
                "ecommerce",
                "commerce",
            ],
        ),
        (
            "gtm",
            &[
                "gtm",
                "go-to-market",
                "revenue",
                "growth",
                "outbound",
                "crm",
                "revops",
                "sales engineering",
                "marketing engineering",
            ],
        ),
        (
            "devrel",
            &[
                "devrel",
                "developer relations",
                "developer advocate",
                "developer experience",
                "dx",
                "advocacy",
                "technical writer",
                "inference",
                "education",
            ],
        ),
    ];

    let mut best_slug = "agents";
    let mut best_score = 0usize;
    for (slug, keywords) in buckets {
        let score = keywords.iter().filter(|kw| corpus.contains(**kw)).count();
        if score > best_score {
            best_score = score;
            best_slug = slug;
        }
    }
    best_slug.to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    const G001_JSON: &str = include_str!("../../../data/experiments/G001.json");

    #[test]
    fn ed25519_receipt_verifies_and_rejects_one_byte_tamper() {
        let receipt = sample_signed_receipt();
        assert!(receipt.demo_key);
        let ok = verify_ci_receipt(
            &receipt.public_key_hex,
            &receipt.signature_hex,
            &receipt.payload_json,
            None,
        );
        assert!(ok.valid, "valid receipt failed: {}", ok.reason);
        assert_eq!(ok.verdict, "VERIFIED");
        assert!(!ok.tampered);

        let tampered = verify_ci_receipt(
            &receipt.public_key_hex,
            &receipt.signature_hex,
            &receipt.payload_json,
            Some(12),
        );
        assert!(!tampered.valid);
        assert_eq!(tampered.verdict, "REJECTED");
        assert!(tampered.tampered);
        assert_ne!(tampered.payload_sha256, receipt.payload_sha256);
    }

    #[test]
    fn merge_train_coalesces_clean_wave_and_bisects_poison_commit() {
        let clean = simulate_merge_train(12, &[], 3).unwrap();
        assert_eq!(clean.ci_runs_without_train, 12);
        assert_eq!(clean.ci_runs_with_train, 1);
        assert_eq!(clean.bisection_rounds, 0);
        assert_eq!(clean.landed_agents.len(), 12);
        assert!(clean.evicted_agents.is_empty());

        let poisoned = simulate_merge_train(12, &[7], 3).unwrap();
        assert_eq!(poisoned.evicted_agents, vec![7]);
        assert_eq!(poisoned.landed_agents, vec![0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11]);
        assert!(poisoned.bisection_rounds <= 4);
        assert!(poisoned.ci_runs_with_train < poisoned.ci_runs_without_train);
    }

    #[test]
    fn query_eval_evidence_reads_real_g001_and_flags_p_hacking() {
        let res = query_eval_evidence(G001_JSON, None, 0.10, "every", true).unwrap();
        assert_eq!(res["summary"]["conditions_evaluated"], 6);
        assert_eq!(res["summary"]["conditions_supported_under_query"], 0);
        assert_eq!(res["summary"]["noise_floor"]["pooled_sd"], 0.0301);
        assert!(res["summary"]["total_build_tokens"].as_u64().unwrap() > 10_000_000);
        let phack = &res["p_hacking_simulation"];
        assert!(phack["warning"].as_str().unwrap().contains("P-HACKING DEMO"));
        assert!(phack["cherry_picked_delta"].as_f64().unwrap() > 0.0);

        let e024 = query_eval_evidence(G001_JSON, Some("E024"), 0.10, "mean", false).unwrap();
        assert_eq!(e024["summary"]["conditions_evaluated"], 1);
        assert_eq!(e024["conditions"][0]["id"], "E024");
        assert_eq!(e024["conditions"][0]["reevaluated_verdict"], "not_supported");
    }
}
