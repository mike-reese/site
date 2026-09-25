//! Copies one experiment's numbers from the harness tracking store into
//! `data/experiments/<ID>.json`. The site never reads the tracking store directly.

use std::collections::BTreeMap;
use std::path::Path;

use anyhow::{Context, Result, bail};
use rusqlite::{Connection, OpenFlags};
use serde_json::{Value, json};

/// id, status, verdict, started_at, finished_at, manifest
type RunRow = (String, String, Option<String>, String, Option<String>, String);

pub fn export(root: &Path, db: &Path, experiment_id: &str) -> Result<()> {
    let con = Connection::open_with_flags(db, OpenFlags::SQLITE_OPEN_READ_ONLY)
        .with_context(|| format!("opening {}", db.display()))?;
    let mut runs = con.prepare(
        "select id, status, verdict, started_at, finished_at, manifest from runs \
         where experiment_id = ?1 and kind = 'experiment' order by started_at",
    )?;
    let rows: Vec<RunRow> = runs
        .query_map([experiment_id], |r| {
            Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?, r.get(4)?, r.get(5)?))
        })?
        .collect::<rusqlite::Result<_>>()?;
    if rows.is_empty() {
        bail!("no runs of {experiment_id} in {}", db.display());
    }

    let first: Value = serde_json::from_str(&rows[0].5)?;
    let card = &first["card"];
    let arms: BTreeMap<&String, &Value> = first["arms"]
        .as_object()
        .map(|a| a.iter().map(|(k, v)| (k, &v["controls"])).collect())
        .unwrap_or_default();
    let mut out = json!({
        "experiment_id": experiment_id,
        "source": "telos-experiment-harness tracking.db",
        "card": {"title": card["title"], "question": card["question"], "hypothesis": card["hypothesis"],
                 "prediction": card["prediction"], "falsifier": card["falsifier"]},
        "decision_rule": first["decision_rule"],
        "stages": first["stages"].as_array().map(|s| s.iter().map(|s| s["name"].clone()).collect::<Vec<_>>()).unwrap_or_default(),
        "arms": arms,
        "judge": first["environment"]["controls"],
        "runs": [],
    });

    // The latest value of each (stage, arm, metric) in a run.
    let mut measurements = con.prepare(
        "select stage, arm, name, value from measurements m where run_id = ?1 and seq = \
         (select max(seq) from measurements where run_id = m.run_id and stage = m.stage and arm = m.arm and name = m.name) \
         order by stage, arm, name",
    )?;
    for (id, status, verdict, started, finished, manifest) in &rows {
        let manifest: Value = serde_json::from_str(manifest)?;
        let mut stages: BTreeMap<i64, BTreeMap<String, BTreeMap<String, f64>>> = BTreeMap::new();
        let found = measurements.query_map([id], |r| {
            Ok((
                r.get::<_, i64>(0)?,
                r.get::<_, String>(1)?,
                r.get::<_, String>(2)?,
                r.get::<_, f64>(3)?,
            ))
        })?;
        for row in found {
            let (stage, arm, name, value) = row?;
            stages
                .entry(stage)
                .or_default()
                .entry(arm)
                .or_default()
                .insert(name, value);
        }
        out["runs"].as_array_mut().unwrap().push(json!({
            "run_id": id,
            "status": status,
            "harness_verdict": verdict.as_deref().filter(|v| !v.is_empty()),
            "started_at": started,
            "finished_at": finished,
            "system_commit": manifest["system"]["commit"],
            "environment_commit": manifest["environment"]["commit"],
            "stages": stages.into_iter().map(|(n, arms)| json!({"stage": n, "arms": arms})).collect::<Vec<_>>(),
        }));
    }

    let target = root.join("data/experiments").join(format!("{experiment_id}.json"));
    std::fs::create_dir_all(target.parent().unwrap())?;
    std::fs::write(&target, serde_json::to_string_pretty(&out)? + "\n")?;
    println!("wrote data/experiments/{experiment_id}.json: {} runs", rows.len());
    Ok(())
}
