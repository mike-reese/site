(() => {
  "use strict";

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const runtime = {
    mode: "init",
    wasm: null,
    mcpUrl: "/mcp"
  };

  const trainState = {
    waveSize: 12,
    speculationDepth: 2,
    poisonSet: new Set([7]),
    sim: null,
    visibleSteps: 99
  };

  const tlaState = {
    data: null,
    modeFilter: "all",
    selectedId: "V-01a",
    stepIdx: 0
  };

  const receiptState = {
    sample: null,
    lastVerification: null
  };

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ==================== RUST-WASM C-ABI LOADER + MCP FALLBACK ==================== */
  function readPackedJson(wasmExports, packedBigInt) {
    const res = BigInt(packedBigInt);
    const ptr = Number(res >> 32n);
    const len = Number(res & 0xffffffffn);
    if (ptr === 0 || len === 0) {
      throw new Error("WASM returned empty buffer");
    }
    try {
      const slice = new Uint8Array(wasmExports.memory.buffer, ptr, len);
      const copy = new Uint8Array(slice);
      return JSON.parse(decoder.decode(copy));
    } finally {
      wasmExports.dealloc(ptr, len);
    }
  }

  function callWasmJson(fnName, payloadObj) {
    const exp = runtime.wasm;
    if (payloadObj === undefined) {
      return readPackedJson(exp, exp[fnName]());
    }
    const bytes = encoder.encode(JSON.stringify(payloadObj));
    const inPtr = exp.alloc(bytes.length);
    if (!inPtr) throw new Error("WASM alloc failed");
    try {
      new Uint8Array(exp.memory.buffer, inPtr, bytes.length).set(bytes);
      const packed = exp[fnName](inPtr, bytes.length);
      return readPackedJson(exp, packed);
    } finally {
      exp.dealloc(inPtr, bytes.length);
    }
  }

  async function callMcpTool(toolName, args) {
    const resp = await fetch(runtime.mcpUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: Date.now(),
        method: "tools/call",
        params: { name: toolName, arguments: args }
      })
    });
    if (!resp.ok) throw new Error(`MCP HTTP ${resp.status}`);
    const body = await resp.json();
    if (body.error) throw new Error(body.error.message || "MCP error");
    const content = body.result && body.result.content && body.result.content[0];
    if (content && content.text) return JSON.parse(content.text);
    return body.result;
  }

  function setEngineBadge(text, ok) {
    const badgeText = document.getElementById("engineBadgeText");
    const jewel = document.getElementById("engineJewel");
    if (badgeText) badgeText.textContent = text;
    if (jewel) {
      jewel.style.background = ok ? "var(--mr-signal-jewel)" : "var(--mr-dark-scarlet-text)";
      jewel.style.boxShadow = ok ? "0 0 7px rgba(3, 214, 37, 0.7)" : "0 0 7px rgba(255, 148, 162, 0.65)";
    }
  }

  async function initEngine() {
    try {
      const resp = await fetch("/static/wasm/merge_train_wasm.wasm");
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const bytes = await resp.arrayBuffer();
      const { instance } = await WebAssembly.instantiate(bytes, {});
      runtime.wasm = instance.exports;
      runtime.mode = "wasm";
      setEngineBadge("ENGINE: RUST-WASM (merge_train_wasm.wasm)", true);
    } catch (_wasmErr) {
      runtime.mode = "mcp";
      setEngineBadge("ENGINE: MCP FALLBACK (POST /mcp)", true);
    }
  }

  async function runMergeTrain(waveSize, poisonIndices, speculationDepth) {
    const input = {
      wave_size: waveSize,
      poison_indices: poisonIndices,
      speculation_depth: speculationDepth
    };
    if (runtime.mode === "wasm" && runtime.wasm) {
      return callWasmJson("run_merge_train_json", input);
    }
    return callMcpTool("simulate_merge_train", input);
  }

  async function fetchSampleReceipt() {
    if (runtime.mode === "wasm" && runtime.wasm) {
      return callWasmJson("sample_signed_receipt_json");
    }
    return callMcpTool("verify_ci_receipt", {});
  }

  async function verifyReceipt(input) {
    if (runtime.mode === "wasm" && runtime.wasm) {
      return callWasmJson("verify_receipt_json", input);
    }
    return callMcpTool("verify_ci_receipt", input);
  }

  /* ==================== INSTRUMENT 1: SPECULATIVE MERGE TRAIN ==================== */
  function buildBisectionSvg(sim, visibleCount) {
    const steps = (sim.steps || []).slice(0, visibleCount);
    const waveSize = sim.wave_size;
    const width = 920;
    const rowH = 38;
    const padL = 86;
    const padR = 20;
    const padT = 26;
    const trackW = width - padL - padR;

    const roundsMap = new Map();
    steps.forEach((s) => {
      if (!roundsMap.has(s.round)) roundsMap.set(s.round, []);
      roundsMap.get(s.round).push(s);
    });
    const roundNums = Array.from(roundsMap.keys()).sort((a, b) => a - b);
    const height = Math.max(96, padT + roundNums.length * rowH + 22);
    const unitW = trackW / waveSize;

    const headerCells = Array.from({ length: waveSize }, (_, idx) => {
      const x = padL + idx * unitW + unitW / 2;
      const isPoison = sim.poison_indices.includes(idx);
      return `<text x="${x.toFixed(1)}" y="16" fill="${isPoison ? "#FF94A2" : "#9099AD"}" font-family="Azeret Mono, monospace" font-size="10.5" text-anchor="middle">A${idx}</text>`;
    }).join("");

    const rows = roundNums.map((rNum, rIdx) => {
      const y = padT + rIdx * rowH;
      const items = roundsMap.get(rNum);
      const bars = items.map((st) => {
        const lo = st.range[0];
        const hi = st.range[1];
        const x = padL + lo * unitW + 2;
        const w = Math.max(16, (hi - lo + 1) * unitW - 4);
        let fill = "#1848CA";
        let stroke = "#5889FF";
        if (st.status === "failed") {
          fill = "rgba(200, 8, 40, 0.25)";
          stroke = "#FF94A2";
        } else if (st.status === "evicted") {
          fill = "#C80828";
          stroke = "#F46A82";
        }
        const fullLabel = st.status === "evicted"
          ? `EVICT A${lo}`
          : `[${lo}..${hi}] ${st.status.toUpperCase()}`;
        let label = "";
        if (w >= 96) {
          label = fullLabel;
        } else if (w >= 58) {
          label = st.status === "evicted"
            ? `EVICT ${lo}`
            : lo === hi
              ? `A${lo} ${st.status === "passed" ? "OK" : "FAIL"}`
              : `${lo}..${hi} ${st.status === "passed" ? "OK" : "X"}`;
        } else if (w >= 34) {
          label = st.status === "evicted" ? `!A${lo}` : `A${lo}`;
        }
        return `<g>
          <rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="26" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="1.2">
            <title>Round ${rNum}: ${esc(fullLabel)} — ${esc(st.detail || "")}</title>
          </rect>
          ${label ? `<text x="${(x + w / 2).toFixed(1)}" y="${y + 16.5}" fill="#F1F3F8" font-family="Azeret Mono, monospace" font-size="10" text-anchor="middle" style="pointer-events:none">${esc(label)}</text>` : ""}
        </g>`;
      }).join("");
      return `<text x="${padL - 10}" y="${y + 17}" fill="#9099AD" font-family="Azeret Mono, monospace" font-size="10.5" text-anchor="end">Round ${rNum}</text>${bars}`;
    }).join("");

    return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Speculative merge-train bisection tree">
      ${headerCells}
      ${rows}
    </svg>`;
  }

  function renderTrain() {
    const grid = document.getElementById("agentSlotsGrid");
    const poisonSummary = document.getElementById("poisonSummary");
    const kpis = document.getElementById("trainKpis");
    const treeHost = document.getElementById("bisectionTreeHost");
    const stepsList = document.getElementById("trainStepsList");

    const poisonList = Array.from(trainState.poisonSet).filter((i) => i < trainState.waveSize).sort((a, b) => a - b);
    poisonSummary.textContent = poisonList.length > 0 ? `Poison slots: [${poisonList.join(", ")}]` : "Poison slots: none (clean wave)";

    const sim = trainState.sim;
    const landedSet = new Set(sim ? sim.landed_agents : []);
    const evictedSet = new Set(sim ? sim.evicted_agents : []);
    const allShown = sim && trainState.visibleSteps >= sim.steps.length;

    grid.innerHTML = Array.from({ length: trainState.waveSize }, (_, i) => {
      const isPoison = trainState.poisonSet.has(i);
      const cls = [
        "slot-btn",
        isPoison ? "is-poison" : "",
        allShown && landedSet.has(i) ? "is-landed" : "",
        allShown && evictedSet.has(i) ? "is-evicted" : ""
      ].filter(Boolean).join(" ");
      const tag = isPoison ? (allShown && evictedSet.has(i) ? "evicted" : "poison") : (allShown && landedSet.has(i) ? "landed" : "clean");
      return `<button type="button" class="${cls}" data-slot="${i}" aria-pressed="${isPoison}">
        <span>A${i}</span>
        <span class="slot-tag">${tag}</span>
      </button>`;
    }).join("");

    grid.querySelectorAll(".slot-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.getAttribute("data-slot"), 10);
        if (trainState.poisonSet.has(idx)) {
          trainState.poisonSet.delete(idx);
        } else {
          trainState.poisonSet.add(idx);
        }
        executeTrain();
      });
    });

    if (!sim) return;

    const runsSaved = sim.ci_runs_without_train - sim.ci_runs_with_train;
    const wallRounds = (sim.steps || []).reduce((m, s) => Math.max(m, s.round), 1);
    const visCount = Math.max(1, Math.min(trainState.visibleSteps, sim.steps.length));

    kpis.innerHTML = `
      <div class="kpi-box">
        <div class="kpi-label">CI Runs (Serial vs Train)</div>
        <div class="kpi-val is-cobalt">${sim.ci_runs_without_train} -> ${sim.ci_runs_with_train}</div>
        <div class="kpi-sub">${runsSaved >= 0 ? `${runsSaved} CI runs saved` : `${Math.abs(runsSaved)} extra runs (heavy multi-poison)`}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Wall-Clock Rounds</div>
        <div class="kpi-val">${wallRounds} rounds</div>
        <div class="kpi-sub">vs ${sim.ci_runs_without_train} serial rounds (depth ${sim.speculation_depth})</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Landed Agents</div>
        <div class="kpi-val">${sim.landed_agents.length} / ${sim.wave_size}</div>
        <div class="kpi-sub">${sim.landed_agents.length ? sim.landed_agents.map((a) => `A${a}`).join(", ") : "None"}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Evicted Poison</div>
        <div class="kpi-val is-scarlet">${sim.evicted_agents.length}</div>
        <div class="kpi-sub">${sim.evicted_agents.length ? sim.evicted_agents.map((a) => `A${a}`).join(", ") : "Clean wave, 0 evicted"}</div>
      </div>
    `;

    treeHost.innerHTML = buildBisectionSvg(sim, visCount);

    stepsList.innerHTML = sim.steps.slice(0, visCount).map((st, idx) => {
      const badgeCls = st.status === "evicted"
        ? "badge-evicted"
        : st.status === "failed"
          ? "badge-failed"
          : "badge-passed";
      const rowCls = idx === visCount - 1
        ? (st.status === "evicted" ? "step-row is-evict" : "step-row is-active")
        : "step-row";
      return `<div class="${rowCls}">
        <span class="mono" style="color:var(--mr-dark-slate)">Round ${st.round}</span>
        <span class="badge-status ${badgeCls}">${esc(st.status)}</span>
        <span>${esc(st.detail)}</span>
      </div>`;
    }).join("");
  }

  async function executeTrain() {
    const poisonIndices = Array.from(trainState.poisonSet)
      .filter((i) => i < trainState.waveSize)
      .sort((a, b) => a - b);
    try {
      const sim = await runMergeTrain(trainState.waveSize, poisonIndices, trainState.speculationDepth);
      if (sim.error) throw new Error(sim.error);
      trainState.sim = sim;
      trainState.visibleSteps = sim.steps.length;
      renderTrain();
    } catch (err) {
      document.getElementById("bisectionTreeHost").innerHTML =
        `<p class="mono" style="color:var(--mr-dark-scarlet-text)">Simulation failed: ${esc(err.message)}</p>`;
    }
  }

  /* ==================== INSTRUMENT 2: LocalCi.tla 17-MUTATION LAB ==================== */
  function renderTla() {
    const data = tlaState.data;
    if (!data) return;

    const chipsHost = document.getElementById("mutationChips");
    const detailHost = document.getElementById("mutationDetailHost");

    const filtered = data.mutations.filter((m) =>
      tlaState.modeFilter === "all" || m.mode === tlaState.modeFilter
    );
    if (!filtered.some((m) => m.id === tlaState.selectedId) && filtered.length > 0) {
      tlaState.selectedId = filtered[0].id;
      tlaState.stepIdx = filtered[0].trace.length - 1;
    }

    chipsHost.innerHTML = filtered.map((m) => `
      <button type="button" class="mut-chip" data-mut-id="${esc(m.id)}" aria-pressed="${m.id === tlaState.selectedId}">
        ${esc(m.id)}
      </button>
    `).join("");

    chipsHost.querySelectorAll(".mut-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-mut-id");
        const mut = data.mutations.find((x) => x.id === id);
        tlaState.selectedId = id;
        tlaState.stepIdx = mut ? mut.trace.length - 1 : 0;
        renderTla();
      });
    });

    const mut = data.mutations.find((m) => m.id === tlaState.selectedId) || filtered[0];
    if (!mut) return;
    const inv = data.invariants.find((x) => x.name === mut.invariant);
    const trace = mut.trace;
    const stepIdx = Math.max(0, Math.min(tlaState.stepIdx, trace.length - 1));
    const step = trace[stepIdx];

    detailHost.innerHTML = `
      <div class="tla-grid">
        <div class="enamel-card">
          <div class="enamel-card-label">
            <span>Broken Variant: ${esc(mut.id)} (${esc(mut.mode)})</span>
            <span class="enamel-accent">CAUGHT BY ${esc(inv ? inv.id : mut.invariant)}</span>
          </div>
          <h3 style="font-size:1.08rem;margin-bottom:0.4rem;">${esc(mut.title)}</h3>
          <p style="margin:0 0 0.7rem;font-size:0.86rem;color:var(--mr-dark-slate);line-height:1.5;">${esc(mut.fault)}</p>
          <div style="margin-bottom:0.65rem;">
            <span class="mono" style="font-size:0.66rem;color:var(--mr-dark-slate);text-transform:uppercase;">Violated Invariant (${esc(mut.source)})</span>
            <div class="mono-field" style="color:var(--mr-cobalt-spark)">${esc(mut.invariant)}</div>
          </div>
          ${inv ? `
            <div>
              <span class="mono" style="font-size:0.66rem;color:var(--mr-dark-slate);text-transform:uppercase;">TLA+ Safety Predicate</span>
              <div class="mono-field">${esc(inv.predicate)}</div>
            </div>
          ` : ""}
        </div>

        <div class="enamel-card">
          <div class="enamel-card-label">
            <span>Minimal Counterexample Trace (Step ${stepIdx + 1} / ${trace.length})</span>
            <span class="${step.violated ? "enamel-accent" : "enamel-cobalt"}">${step.violated ? "INVARIANT VIOLATED" : "VALID PREFIX"}</span>
          </div>
          <div class="btn-row" style="margin-top:0;margin-bottom:0.75rem;">
            <button type="button" class="dark-btn" id="tlaPrevBtn" ${stepIdx === 0 ? "disabled" : ""}>Prev State</button>
            <button type="button" class="dark-btn" id="tlaNextBtn" ${stepIdx >= trace.length - 1 ? "disabled" : ""}>Next State</button>
          </div>
          <div class="mono-field" style="margin-top:0;margin-bottom:0.7rem;border-color:${step.violated ? "var(--mr-dark-scarlet-text)" : "var(--mr-dark-rule)"};color:${step.violated ? "var(--mr-dark-scarlet-text)" : "var(--mr-dark-ink)"}">
            Action: ${esc(step.action)}
          </div>
          <table class="state-kv">
            <tbody>
              ${Object.entries(step.state).map(([k, v]) => `
                <tr><td>${esc(k)}</td><td>${esc(typeof v === "boolean" ? String(v).toUpperCase() : String(v))}</td></tr>
              `).join("")}
            </tbody>
          </table>
          <p style="margin:0.7rem 0 0;font-size:0.84rem;line-height:1.5;color:${step.violated ? "var(--mr-dark-scarlet-text)" : "var(--mr-dark-slate)"};">${esc(step.note)}</p>
        </div>
      </div>
    `;

    const prevBtn = document.getElementById("tlaPrevBtn");
    const nextBtn = document.getElementById("tlaNextBtn");
    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        tlaState.stepIdx = Math.max(0, tlaState.stepIdx - 1);
        renderTla();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        tlaState.stepIdx = Math.min(trace.length - 1, tlaState.stepIdx + 1);
        renderTla();
      });
    }
  }

  /* ==================== INSTRUMENT 3: LIVE ED25519 RECEIPT VERIFIER ==================== */
  function triggerRecoil(el) {
    if (!el) return;
    el.classList.remove("recoil-shake");
    void el.offsetWidth;
    el.classList.add("recoil-shake");
  }

  function renderReceiptResult(res, recoilOnFail) {
    receiptState.lastVerification = res;
    const statusBox = document.getElementById("receiptStatusBox");
    const jewel = document.getElementById("receiptJewel");
    const verdictEl = document.getElementById("receiptVerdictText");
    const reasonEl = document.getElementById("receiptReasonText");
    const shaEl = document.getElementById("receiptShaField");
    const pkEl = document.getElementById("receiptPkField");
    const sigEl = document.getElementById("receiptSigField");

    const ok = Boolean(res.valid);
    statusBox.classList.toggle("is-rejected", !ok);
    jewel.style.background = ok ? "var(--mr-signal-jewel)" : "var(--mr-dark-scarlet-text)";
    jewel.style.boxShadow = ok ? "0 0 7px rgba(3, 214, 37, 0.7)" : "0 0 7px rgba(255, 148, 162, 0.65)";
    verdictEl.style.color = ok ? "var(--mr-dark-ink)" : "var(--mr-dark-scarlet-text)";
    verdictEl.textContent = ok
      ? "VERIFIED (ED25519 STRICT PASS) · DEPLOY AUTHORIZED"
      : "REJECTED (INVALID SIGNATURE) · DEPLOY BLOCKED";
    reasonEl.textContent = res.reason || "";
    shaEl.textContent = res.payload_sha256 || "-";
    pkEl.textContent = res.public_key_hex || "-";
    sigEl.textContent = res.signature_hex || "-";

    if (!ok && recoilOnFail) {
      triggerRecoil(document.getElementById("receiptStatusBox"));
    }
  }

  async function runReceiptVerification(tamperIdx, recoilOnFail) {
    const sample = receiptState.sample;
    const payloadInput = document.getElementById("receiptPayloadInput");
    if (!sample) return;
    try {
      const req = {
        public_key_hex: sample.public_key_hex,
        signature_hex: sample.signature_hex,
        payload_json: payloadInput.value
      };
      if (typeof tamperIdx === "number") {
        req.tamper_byte_index = tamperIdx;
      }
      const res = await verifyReceipt(req);
      renderReceiptResult(res, recoilOnFail);
    } catch (err) {
      renderReceiptResult({
        valid: false,
        reason: `Verification call failed: ${err.message}`,
        payload_sha256: "-",
        public_key_hex: sample.public_key_hex,
        signature_hex: sample.signature_hex
      }, recoilOnFail);
    }
  }

  function flipOneByteInTextarea() {
    const input = document.getElementById("receiptPayloadInput");
    const txt = input.value;
    if (!txt.length) return;
    // Flip a hex digit inside the commit SHA so the payload stays valid JSON while invalidating Ed25519.
    const commitMarker = "\"commit\":\"";
    const markerPos = txt.indexOf(commitMarker);
    let targetIdx = markerPos >= 0 ? markerPos + commitMarker.length : Math.min(24, txt.length - 1);
    if (receiptState.sample && txt !== receiptState.sample.payload_json) {
      targetIdx = Math.min(targetIdx + 1, txt.length - 1);
    }
    const ch = txt.charCodeAt(targetIdx);
    const hex = "0123456789abcdef";
    const hexIdx = hex.indexOf(txt[targetIdx].toLowerCase());
    const flipped = hexIdx >= 0 ? hex[(hexIdx + 1) % hex.length] : String.fromCharCode(ch ^ 0x01);
    input.value = txt.slice(0, targetIdx) + flipped + txt.slice(targetIdx + 1);
    runReceiptVerification(undefined, true);
  }

  async function init() {
    await initEngine();

    // Wire Instrument 1
    const waveSlider = document.getElementById("waveSizeSlider");
    const depthSlider = document.getElementById("specDepthSlider");
    waveSlider.addEventListener("input", () => {
      trainState.waveSize = parseInt(waveSlider.value, 10);
      document.getElementById("waveSizeVal").textContent = String(trainState.waveSize);
      const titleEl = document.getElementById("inst1Title");
      if (titleEl) titleEl.textContent = `${trainState.waveSize}-Agent Speculative Merge Train`;
      executeTrain();
    });
    depthSlider.addEventListener("input", () => {
      trainState.speculationDepth = parseInt(depthSlider.value, 10);
      document.getElementById("specDepthVal").textContent = String(trainState.speculationDepth);
      executeTrain();
    });
    document.getElementById("clearPoisonBtn").addEventListener("click", () => {
      trainState.poisonSet.clear();
      executeTrain();
    });
    document.getElementById("runWaveBtn").addEventListener("click", () => {
      executeTrain();
    });
    document.getElementById("stepBackBtn").addEventListener("click", () => {
      if (!trainState.sim) return;
      trainState.visibleSteps = Math.max(1, Math.min(trainState.visibleSteps, trainState.sim.steps.length) - 1);
      renderTrain();
    });
    document.getElementById("stepNextBtn").addEventListener("click", () => {
      if (!trainState.sim) return;
      trainState.visibleSteps = Math.min(trainState.sim.steps.length, trainState.visibleSteps + 1);
      renderTrain();
    });
    document.getElementById("stepAllBtn").addEventListener("click", () => {
      if (!trainState.sim) return;
      trainState.visibleSteps = trainState.sim.steps.length;
      renderTrain();
    });

    await executeTrain();

    // Wire Instrument 2
    document.querySelectorAll("[data-tla-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        tlaState.modeFilter = btn.getAttribute("data-tla-mode");
        document.querySelectorAll("[data-tla-mode]").forEach((b) =>
          b.classList.toggle("is-selected", b === btn)
        );
        renderTla();
      });
    });

    try {
      const resp = await fetch("local_ci_mutations.json");
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      tlaState.data = await resp.json();
      tlaState.selectedId = tlaState.data.mutations[0].id;
      tlaState.stepIdx = tlaState.data.mutations[0].trace.length - 1;
      renderTla();
    } catch (err) {
      document.getElementById("mutationDetailHost").innerHTML =
        `<p class="mono" style="color:var(--mr-dark-scarlet-text)">Failed to load local_ci_mutations.json: ${esc(err.message)}</p>`;
    }

    // Wire Instrument 3
    try {
      const sample = await fetchSampleReceipt();
      receiptState.sample = {
        public_key_hex: sample.public_key_hex,
        signature_hex: sample.signature_hex,
        payload_json: sample.payload_json || "{\"repo\":\"mikereese.dev\",\"verdict\":\"passed\"}"
      };
      document.getElementById("receiptPayloadInput").value = receiptState.sample.payload_json;
      await runReceiptVerification(undefined, false);
    } catch (err) {
      renderReceiptResult({
        valid: false,
        reason: `Could not load sample receipt: ${err.message}`,
        payload_sha256: "-",
        public_key_hex: "-",
        signature_hex: "-"
      }, false);
    }

    document.getElementById("tamperBtn").addEventListener("click", flipOneByteInTextarea);
    document.getElementById("restoreReceiptBtn").addEventListener("click", () => {
      if (!receiptState.sample) return;
      document.getElementById("receiptPayloadInput").value = receiptState.sample.payload_json;
      runReceiptVerification(undefined, false);
    });
    document.getElementById("verifyReceiptBtn").addEventListener("click", () => {
      runReceiptVerification(undefined, true);
    });
    document.getElementById("receiptPayloadInput").addEventListener("input", () => {
      runReceiptVerification(undefined, false);
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
