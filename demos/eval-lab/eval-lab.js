(() => {
  "use strict";

  const FORM_LABELS = {
    null_form: "Control (No docs)",
    retrieval_null: "Control (No docs)",
    semantic: "Prose docs",
    semantic_finished: "Prose docs",
    retrieval_semantic: "Prose docs",
    algebraic: "Algebraic docs",
    algebraic_solver: "Algebraic docs + z3",
    algebraic_solver_finished: "Algebraic docs + z3",
    retrieval_algebraic_solver: "Algebraic docs + z3"
  };

  const HYPOTHESIS_FORMS = new Set([
    "algebraic",
    "algebraic_solver",
    "algebraic_solver_finished",
    "retrieval_algebraic_solver"
  ]);

  const ARM_COLORS = {
    "Control (No docs)": "#9099AD",
    "Prose docs": "#D69E4E",
    "Algebraic docs": "#5889FF",
    "Algebraic docs + z3": "#FF94A2"
  };

  const state = {
    g001: null,
    conditionId: "ALL",
    threshold: 0.10,
    agg: "every",
    pHack: false
  };

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtDelta(v) {
    const sign = v > 0 ? "+" : "";
    return `${sign}${v.toFixed(3)}`;
  }

  function fmtTokens(n) {
    if (!Number.isFinite(n)) return "n/a";
    if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
    if (n >= 1e3) return `${(n / 1e3).toFixed(0)}k`;
    return String(Math.round(n));
  }

  function labelForArm(cond, armName) {
    const meta = (cond.arms || []).find((a) => a.name === armName);
    if (meta && FORM_LABELS[meta.form]) return FORM_LABELS[meta.form];
    return armName;
  }

  function isHypothesisArm(cond, armName) {
    const meta = (cond.arms || []).find((a) => a.name === armName);
    return Boolean(meta && HYPOTHESIS_FORMS.has(meta.form));
  }

  function extractCells(conditions) {
    const cells = [];
    conditions.forEach((cond) => {
      const controlArm = (cond.arms || []).find((a) => a.control);
      const ctrlName = controlArm ? controlArm.name : "control";
      const hypArmNames = (cond.arms || [])
        .filter((a) => HYPOTHESIS_FORMS.has(a.form))
        .map((a) => a.name);

      (cond.runs || []).forEach((run, runIdx) => {
        (run.stages || []).forEach((stage) => {
          const ctrlRec = stage.arms && stage.arms[ctrlName];
          if (!ctrlRec || typeof ctrlRec.score !== "number") return;

          hypArmNames.forEach((armName) => {
            const armRec = stage.arms && stage.arms[armName];
            if (!armRec || typeof armRec.score !== "number") return;
            const delta = Number((armRec.score - ctrlRec.score).toFixed(6));
            cells.push({
              conditionId: cond.id,
              conditionLabel: cond.label,
              runId: run.run_id,
              experimentId: run.experiment_id,
              runNum: runIdx + 1,
              model: run.builder ? run.builder.model_id : "unknown",
              stageNum: stage.stage,
              stageName: stage.name,
              armName,
              armLabel: labelForArm(cond, armName),
              controlScore: ctrlRec.score,
              armScore: armRec.score,
              delta
            });
          });
        });
      });
    });
    return cells;
  }

  function extractRunTotals(conditions) {
    const points = [];
    conditions.forEach((cond) => {
      (cond.runs || []).forEach((run) => {
        (run.totals || []).forEach((tot) => {
          if (typeof tot.mean_score !== "number") return;
          const buildTokens = tot.build_tokens && typeof tot.build_tokens.value === "number"
            ? tot.build_tokens.value
            : null;
          if (!buildTokens || buildTokens <= 0) return;
          points.push({
            conditionId: cond.id,
            experimentId: run.experiment_id,
            runId: run.run_id,
            model: run.builder ? run.builder.model_id : "unknown",
            armName: tot.arm,
            armLabel: labelForArm(cond, tot.arm),
            isHyp: isHypothesisArm(cond, tot.arm),
            meanScore: tot.mean_score,
            buildTokens,
            buildS: tot.build_s && typeof tot.build_s.value === "number" ? tot.build_s.value : null
          });
        });
      });
    });
    return points;
  }

  function evaluateRule(cells, threshold, agg) {
    if (cells.length === 0) {
      return { passed: false, mean: 0, min: 0, max: 0, passingCount: 0 };
    }
    const passingCount = cells.filter((c) => c.delta >= threshold - 1e-9).length;
    const mean = cells.reduce((acc, c) => acc + c.delta, 0) / cells.length;
    const min = Math.min(...cells.map((c) => c.delta));
    const max = Math.max(...cells.map((c) => c.delta));

    let passed = false;
    if (agg === "every") {
      passed = passingCount === cells.length;
    } else if (agg === "most") {
      passed = passingCount > cells.length / 2;
    } else {
      passed = mean >= threshold - 1e-9;
    }
    return { passed, mean, min, max, passingCount };
  }

  function selectCherryPickedCells(cells) {
    // Realistic p-hacking simulation: drop negative/inconvenient replicates and retain
    // only the top positive stage cells per condition (or top quartile when in single-condition view).
    const byCond = new Map();
    cells.forEach((c) => {
      if (!byCond.has(c.conditionId)) byCond.set(c.conditionId, []);
      byCond.get(c.conditionId).push(c);
    });

    const keptKeys = new Set();
    if (byCond.size > 1) {
      byCond.forEach((list) => {
        const sorted = [...list].sort((a, b) => b.delta - a.delta);
        const top = sorted[0];
        if (top && top.delta > 0.04) {
          keptKeys.add(cellKey(top));
        }
      });
    } else {
      const sorted = [...cells].sort((a, b) => b.delta - a.delta);
      const keepN = Math.max(1, Math.min(2, Math.ceil(sorted.length * 0.2)));
      sorted.slice(0, keepN).forEach((c) => keptKeys.add(cellKey(c)));
    }
    return keptKeys;
  }

  function cellKey(c) {
    return `${c.conditionId}::${c.runId}::${c.stageNum}::${c.armName}`;
  }

  function buildDeltaSvg(cells, keptKeys, threshold, pooledSd, pHack) {
    const width = 940;
    const height = 282;
    const padL = 56;
    const padR = 28;
    const padT = 32;
    const padB = 46;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;

    const minY = -0.20;
    const maxY = 0.16;
    const yOf = (v) => padT + ((maxY - Math.max(minY, Math.min(maxY, v))) / (maxY - minY)) * chartH;
    const xOf = (idx) => {
      if (cells.length <= 1) return padL + chartW / 2;
      return padL + (idx / (cells.length - 1)) * chartW;
    };

    const yTicks = [-0.20, -0.10, 0.00, 0.10, 0.15];
    const grid = yTicks.map((v) => {
      const y = yOf(v);
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${width - padR}" y2="${y.toFixed(1)}" stroke="${v === 0 ? "#46526B" : "#232B3A"}" stroke-width="${v === 0 ? "1.3" : "1"}" stroke-dasharray="${v === 0 ? "none" : "2 4"}"/>
              <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" fill="#9099AD" font-family="Azeret Mono, monospace" font-size="10.5" text-anchor="end">${v > 0 ? `+${v.toFixed(2)}` : v.toFixed(2)}</text>`;
    }).join("");

    const noiseTop = yOf(pooledSd);
    const noiseBot = yOf(-pooledSd);
    const threshY = yOf(threshold);

    // Condition boundary markers
    const condGroups = [];
    cells.forEach((c, idx) => {
      const last = condGroups[condGroups.length - 1];
      if (!last || last.id !== c.conditionId) {
        condGroups.push({ id: c.conditionId, start: idx, end: idx });
      } else {
        last.end = idx;
      }
    });

    const groupMarkers = condGroups.map((g, gi) => {
      const midX = (xOf(g.start) + xOf(g.end)) / 2;
      const sepX = gi > 0 ? (xOf(g.start - 1) + xOf(g.start)) / 2 : null;
      return `${sepX !== null ? `<line x1="${sepX.toFixed(1)}" y1="${padT}" x2="${sepX.toFixed(1)}" y2="${padT + chartH}" stroke="#2A3242" stroke-dasharray="3 3"/>` : ""}
              <text x="${midX.toFixed(1)}" y="${height - 14}" fill="#9099AD" font-family="Azeret Mono, monospace" font-size="10" text-anchor="middle">${esc(g.id)}</text>`;
    }).join("");

    const dots = cells.map((c, idx) => {
      const x = xOf(idx);
      const y = yOf(c.delta);
      const kept = !pHack || keptKeys.has(cellKey(c));
      const fill = c.armLabel === "Algebraic docs + z3" ? "#FF94A2" : "#5889FF";
      const opacity = kept ? "0.95" : "0.18";
      const stroke = pHack && kept ? "#F1F3F8" : "none";
      return `<g>
        <line x1="${x.toFixed(1)}" y1="${yOf(0).toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${fill}" stroke-opacity="${kept ? "0.4" : "0.08"}" stroke-width="1.2"/>
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${kept ? "4.6" : "3.2"}" fill="${fill}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="${pHack && kept ? "1.5" : "0"}">
          <title>${esc(c.conditionId)} · ${esc(c.experimentId)} (${esc(c.model)}) · ${esc(c.stageName)} · ${esc(c.armLabel)}: ${fmtDelta(c.delta)} (${c.armScore.toFixed(2)} vs ${c.controlScore.toFixed(2)})</title>
        </circle>
      </g>`;
    }).join("");

    const threshPillY = Math.max(padT + 2, threshY - 20);
    return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Quality delta vs decision threshold and pooled replicate standard deviation">
      <rect x="${padL}" y="${noiseTop.toFixed(1)}" width="${chartW}" height="${Math.max(2, noiseBot - noiseTop).toFixed(1)}" fill="#5889FF" fill-opacity="0.14"/>
      ${grid}
      ${groupMarkers}
      <line x1="${padL}" y1="${threshY.toFixed(1)}" x2="${width - padR}" y2="${threshY.toFixed(1)}" stroke="#C80828" stroke-width="1.8" stroke-dasharray="6 4"/>
      ${dots}
      <rect x="${padL + 6}" y="${threshPillY.toFixed(1)}" width="198" height="17" rx="4" fill="#0D1016" fill-opacity="0.9" stroke="rgba(200, 8, 40, 0.45)" stroke-width="0.8"/>
      <text x="${padL + 12}" y="${(threshPillY + 12).toFixed(1)}" fill="#FF94A2" font-family="Azeret Mono, monospace" font-size="10">Decision threshold: +${threshold.toFixed(3)}</text>
      <rect x="${width - padR - 304}" y="6" width="304" height="18" rx="4" fill="#0D1016" fill-opacity="0.92" stroke="rgba(88, 137, 255, 0.4)" stroke-width="0.8"/>
      <rect x="${width - padR - 296}" y="11" width="10" height="8" rx="2" fill="#5889FF" fill-opacity="0.45"/>
      <text x="${width - padR - 8}" y="18.5" fill="#8FB0FF" font-family="Azeret Mono, monospace" font-size="9.5" text-anchor="end">Replicate noise band: +/-${pooledSd.toFixed(4)} pooled SD</text>
    </svg>`;
  }

  function buildScatterSvg(points) {
    const width = 940;
    const height = 250;
    const padL = 56;
    const padR = 24;
    const padT = 18;
    const padB = 42;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;

    if (points.length === 0) {
      return `<p class="mono" style="color:var(--mr-dark-slate)">No run totals available for this selection.</p>`;
    }

    const logMin = Math.log10(Math.min(...points.map((p) => p.buildTokens)) * 0.8);
    const logMax = Math.log10(Math.max(...points.map((p) => p.buildTokens)) * 1.25);
    const xOf = (tok) => padL + ((Math.log10(tok) - logMin) / Math.max(0.1, logMax - logMin)) * chartW;
    const yOf = (score) => padT + (1 - Math.max(0, Math.min(1, score))) * chartH;

    const yTicks = [0.2, 0.4, 0.6, 0.8, 1.0];
    const yGrid = yTicks.map((v) => {
      const y = yOf(v);
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${width - padR}" y2="${y.toFixed(1)}" stroke="#232B3A" stroke-dasharray="2 4"/>
              <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" fill="#9099AD" font-family="Azeret Mono, monospace" font-size="10" text-anchor="end">${v.toFixed(1)}</text>`;
    }).join("");

    const xTicks = [1e6, 3e6, 10e6, 30e6, 60e6].filter((t) => Math.log10(t) >= logMin && Math.log10(t) <= logMax);
    const xGrid = xTicks.map((t) => {
      const x = xOf(t);
      return `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT + chartH}" stroke="#232B3A" stroke-dasharray="2 4"/>
              <text x="${x.toFixed(1)}" y="${height - 14}" fill="#9099AD" font-family="Azeret Mono, monospace" font-size="10" text-anchor="middle">${fmtTokens(t)} tok</text>`;
    }).join("");

    const dots = points.map((p) => {
      const x = xOf(p.buildTokens);
      const y = yOf(p.meanScore);
      const fill = ARM_COLORS[p.armLabel] || "#9099AD";
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${p.isHyp ? "5.2" : "4.2"}" fill="${fill}" fill-opacity="0.9" stroke="${p.isHyp ? "#F1F3F8" : "#12161D"}" stroke-width="${p.isHyp ? "1.1" : "0.8"}">
        <title>${esc(p.conditionId)} · ${esc(p.experimentId)} (${esc(p.model)}) · ${esc(p.armLabel)}: score ${p.meanScore.toFixed(3)}, build tokens ${fmtTokens(p.buildTokens)}</title>
      </circle>`;
    }).join("");

    return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Quality score versus build tokens scatter plot across arms">
      ${yGrid}
      ${xGrid}
      <text x="${padL + chartW / 2}" y="${height - 2}" fill="#9099AD" font-family="Azeret Mono, monospace" font-size="9.5" text-anchor="middle">Total Build Tokens per Run (log10 scale)</text>
      ${dots}
    </svg>`;
  }

  function render() {
    const body = document.getElementById("evalBody");
    const g001 = state.g001;
    if (!g001) return;

    const pooledSd = g001.spread ? g001.spread.pooled_sd : 0.0301;
    const maxRange = g001.spread ? g001.spread.max_range : 0.11;
    const selectedConds = state.conditionId === "ALL"
      ? g001.conditions
      : g001.conditions.filter((c) => c.id === state.conditionId);

    const allCells = extractCells(selectedConds);
    const honest = evaluateRule(allCells, state.threshold, state.agg);
    const preregistered = evaluateRule(allCells, 0.10, "every");

    const keptKeys = selectCherryPickedCells(allCells);
    const hackedCells = allCells.filter((c) => keptKeys.has(cellKey(c)));
    const hacked = evaluateRule(hackedCells, state.threshold, state.agg);
    const activeStats = state.pHack ? hacked : honest;

    const runTotals = extractRunTotals(selectedConds);

    const phackCard = document.getElementById("phackCard");
    const phackToggle = document.getElementById("phackToggle");
    const phackLabel = document.getElementById("phackLabel");
    const phackStateText = document.getElementById("phackStateText");
    phackCard.classList.toggle("is-phack-active", state.pHack);
    phackToggle.setAttribute("aria-pressed", String(state.pHack));
    phackLabel.textContent = state.pHack ? "CHERRY-PICKED" : "Honest";
    phackStateText.textContent = state.pHack ? "ON" : "OFF";

    const verdictText = activeStats.passed ? "SUPPORTED" : "NOT SUPPORTED";
    const verdictColor = activeStats.passed
      ? (state.pHack ? "var(--mr-dark-scarlet-text)" : "var(--mr-cobalt-spark)")
      : "var(--mr-dark-ink)";

    body.innerHTML = `
      ${state.pHack ? `
        <div class="phack-banner">
          <h3>Simulated p-Hacking Active (Dropped ${allCells.length - hackedCells.length} of ${allCells.length} Real Stage Cells)</h3>
          <p>By discarding negative runs and keeping only the ${hackedCells.length} highest-delta stage cells from real G001 runs, the apparent mean jumps from <strong>${fmtDelta(honest.mean)}</strong> to <strong>${fmtDelta(hacked.mean)}</strong>. That manufactured win sits right inside the measured replicate spread (pooled SD = ${pooledSd.toFixed(4)}, max identical-run range = ${maxRange.toFixed(2)}). The honest preregistered verdict on the full dataset remains <strong>${preregistered.passed ? "SUPPORTED" : "NOT SUPPORTED"}</strong> (${preregistered.passingCount}/${allCells.length} stages reached +0.100).</p>
        </div>
      ` : ""}

      <div class="verdict-row">
        <div class="kpi-box">
          <div class="kpi-label">${state.pHack ? "p-Hacked Verdict" : "Live Rule Verdict"}</div>
          <div class="kpi-val" style="color:${verdictColor}">${verdictText}</div>
          <div class="kpi-sub">Rule: ${esc(state.agg)} >= +${state.threshold.toFixed(3)} · Preregistered (+0.10, every): NOT SUPPORTED</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">Hypothesis Mean Delta</div>
          <div class="kpi-val ${activeStats.mean > 0 ? "is-scarlet" : "is-cobalt"}">${fmtDelta(activeStats.mean)}</div>
          <div class="kpi-sub">Honest full-set mean: ${fmtDelta(honest.mean)} across ${allCells.length} scored cells</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">Cells Meeting Threshold</div>
          <div class="kpi-val">${activeStats.passingCount} / ${state.pHack ? hackedCells.length : allCells.length}</div>
          <div class="kpi-sub">Observed range: ${fmtDelta(activeStats.min)} to ${fmtDelta(activeStats.max)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">Replicate Noise Floor</div>
          <div class="kpi-val is-cobalt">SD ${pooledSd.toFixed(4)}</div>
          <div class="kpi-sub">35 replicate cells · max identical-run swing ${maxRange.toFixed(2)}</div>
        </div>
      </div>

      <div class="charts-grid">
        <div class="chart-card">
          <div class="chart-head">
            <h2 style="font-family:var(--mr-font-display);font-size:1.35rem;">Quality Delta (Hypothesis Arm minus Control) vs Noise Floor</h2>
            <div class="legend-row">
              <span class="legend-item"><span class="legend-dot" style="background:#5889FF"></span>Algebraic docs</span>
              <span class="legend-item"><span class="legend-dot" style="background:#FF94A2"></span>Algebraic docs + z3</span>
              <span class="legend-item"><span class="legend-dot" style="background:#C80828"></span>Threshold (+${state.threshold.toFixed(3)})</span>
            </div>
          </div>
          ${buildDeltaSvg(allCells, keptKeys, state.threshold, pooledSd, state.pHack)}
        </div>

        <div class="chart-card">
          <div class="chart-head">
            <h2 style="font-family:var(--mr-font-display);font-size:1.35rem;">Quality Score vs Build Tokens Across All Arms</h2>
            <div class="legend-row">
              ${Object.entries(ARM_COLORS).map(([label, color]) => `
                <span class="legend-item"><span class="legend-dot" style="background:${color}"></span>${esc(label)}</span>
              `).join("")}
            </div>
          </div>
          ${buildScatterSvg(runTotals)}
        </div>
      </div>

      <div class="enamel-card">
        <div class="enamel-card-label">
          <span>Scored Stage Contrasts (${state.pHack ? `${hackedCells.length} kept, ${allCells.length - hackedCells.length} dropped by p-hacking` : `${allCells.length} cells from G001.json`})</span>
          <span class="mono">Scale: 0.00 to 1.00</span>
        </div>
        <div class="table-scroll">
          <table class="dark-table">
            <thead>
              <tr>
                <th>Condition</th>
                <th>Run / Model</th>
                <th>Stage</th>
                <th>Hypothesis Arm</th>
                <th class="num">Control</th>
                <th class="num">Arm</th>
                <th class="num">Delta</th>
                <th class="num">Meets +${state.threshold.toFixed(3)}</th>
              </tr>
            </thead>
            <tbody>
              ${allCells.map((c) => {
                const dropped = state.pHack && !keptKeys.has(cellKey(c));
                const meets = c.delta >= state.threshold - 1e-9;
                return `<tr class="is-hyp ${dropped ? "is-dropped" : ""}">
                  <td class="mono">${esc(c.conditionId)}</td>
                  <td class="mono" style="color:var(--mr-dark-slate)">${esc(c.experimentId)} · ${esc(c.model)}</td>
                  <td>${esc(c.stageName)}</td>
                  <td style="color:${c.armLabel === "Algebraic docs + z3" ? "var(--mr-dark-scarlet-text)" : "var(--mr-cobalt-spark)"}">${esc(c.armLabel)}</td>
                  <td class="num">${c.controlScore.toFixed(2)}</td>
                  <td class="num">${c.armScore.toFixed(2)}</td>
                  <td class="num" style="color:${c.delta >= 0.05 ? "var(--mr-dark-scarlet-text)" : "var(--mr-dark-ink)"}">${fmtDelta(c.delta)}</td>
                  <td class="num">${meets ? "YES" : "NO"}</td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  async function init() {
    const select = document.getElementById("conditionSelect");
    const slider = document.getElementById("thresholdSlider");
    const readout = document.getElementById("thresholdReadout");
    const aggBtns = Array.from(document.querySelectorAll(".seg-btn[data-agg]"));
    const phackToggle = document.getElementById("phackToggle");

    slider.addEventListener("input", () => {
      state.threshold = parseFloat(slider.value);
      readout.textContent = `+${state.threshold.toFixed(3)}`;
      render();
    });

    select.addEventListener("change", () => {
      state.conditionId = select.value;
      render();
    });

    aggBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.agg = btn.getAttribute("data-agg");
        aggBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        render();
      });
    });

    phackToggle.addEventListener("click", () => {
      state.pHack = !state.pHack;
      render();
    });

    try {
      const resp = await fetch("/data/experiments/G001.json");
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      state.g001 = await resp.json();

      state.g001.conditions.forEach((c) => {
        const opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = `${c.id}: ${c.label}`;
        select.appendChild(opt);
      });

      render();
    } catch (err) {
      document.getElementById("evalBody").innerHTML =
        `<p class="mono" style="color:var(--mr-dark-scarlet-text)">Failed to load /data/experiments/G001.json: ${esc(err.message)}</p>`;
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
