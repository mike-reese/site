(() => {
  "use strict";

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const SITE_EMAIL = document.body.dataset.email || "mike.reese1212@gmail.com";
  const SITE_MCP_URL = document.body.dataset.mcpUrl || "https://mikereese.dev/mcp";
  const MCP_CLI_CMD = `claude mcp add --transport http mike-reese ${SITE_MCP_URL}`;

  /* ==================== OPT-IN WATCH-CROWN HARMONIC AUDIO (MUTED BY DEFAULT) ==================== */
  const AudioEngine = (() => {
    let enabled = false;
    let ctx = null;

    function ensureCtx() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      }
      if (ctx && ctx.state === "suspended") ctx.resume();
      return ctx;
    }

    function tick() {
      if (!enabled) return;
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(2400, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.016);
      gain.gain.setValueAtTime(0.036, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.022);
    }

    function chime() {
      if (!enabled) return;
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      [1046.5, 1567.98].forEach((freq, idx) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.035);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.035);
        gain.gain.linearRampToValueAtTime(0.026, now + idx * 0.035 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.035 + 0.24);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now + idx * 0.035);
        osc.stop(now + idx * 0.035 + 0.26);
      });
    }

    function recoilThud() {
      if (!enabled) return;
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(82, now + 0.11);
      gain.gain.setValueAtTime(0.052, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    }

    return {
      toggle() {
        enabled = !enabled;
        if (enabled) {
          ensureCtx();
          chime();
        }
        return enabled;
      },
      isEnabled: () => enabled,
      tick,
      chime,
      recoilThud
    };
  })();

  /* ==================== SHARED CLIPBOARD & JSON HIGHLIGHTER ==================== */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function highlightJson(obj) {
    const raw = escapeHtml(JSON.stringify(obj, null, 2));
    return raw.replace(
      /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
      (match) => {
        if (/^"/.test(match)) {
          if (/:$/.test(match)) return `<span class="j-key">${match}</span>`;
          return `<span class="j-str">${match}</span>`;
        }
        if (/true|false/.test(match)) return `<span class="j-bool">${match}</span>`;
        return `<span class="j-num">${match}</span>`;
      }
    );
  }

  function copyWithFeedback(text, btn, stateEl, resetLabel) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    AudioEngine.chime();
    if (btn) btn.classList.add("is-copied");
    if (stateEl) stateEl.textContent = "Copied";
    else if (btn) btn.textContent = "Copied";
    setTimeout(() => {
      if (btn) btn.classList.remove("is-copied");
      if (stateEl) stateEl.textContent = resetLabel;
      else if (btn) btn.textContent = resetLabel;
    }, 1800);
  }

  document.querySelectorAll("[data-copy-text]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const text = btn.getAttribute("data-copy-text") || "";
      const resetLabel = btn.getAttribute("data-copy-reset") || "Copy";
      const stateEl = btn.querySelector("[data-copy-state]");
      copyWithFeedback(text, btn, stateEl, resetLabel);
    });
  });

  /* ==================== REAL MCP JSON-RPC 2.0 CLIENT (WORKS ON HOME & /agents/) ==================== */
  const MCP_TOOLS = {
    get_profile: {
      args: {},
      label: "get_profile({})",
      preview: {
        name: "Mike Reese",
        location: "San Francisco, CA",
        email: SITE_EMAIL,
        highlights: ["132.6 touches/hr", "79 TLA+ Models", "$4.25M ARR", "25M Graph Nodes"]
      }
    },
    list_work: {
      args: {},
      label: "list_work({})",
      preview: {
        projects: [
          "compatibility-engine",
          "storefront-fitment-filter",
          "local-ci",
          "loop-harness",
          "gas-city",
          "experiment-harness",
          "telos",
          "subconscious-gtm"
        ]
      }
    },
    list_experiments: {
      args: {},
      label: "list_experiments({})",
      preview: {
        group: "G001",
        conditions: 6,
        total_experiments: 21
      }
    },
    get_experiment: {
      args: { id: "E022-E023" },
      label: 'get_experiment({"id":"E022-E023"})',
      preview: {
        id: "E022-E023",
        verdict: "not supported",
        pooled_sd: 0.0301
      }
    },
    list_self_study: {
      args: {},
      label: "list_self_study({})",
      preview: {
        tracks: ["inference-engineering-fundamentals", "ai-ml-fundamentals"]
      }
    },
    search: {
      args: { query: "Ed25519", limit: 5 },
      label: 'search({"query":"Ed25519","limit":5})',
      preview: {
        query: "Ed25519",
        top_hit: "/work/local-ci/"
      }
    },
    verify_ci_receipt: {
      toolName: "verify_ci_receipt",
      args: {},
      label: "verify_ci_receipt({})",
      preview: {
        valid: true,
        verdict: "VERIFIED",
        algorithm: "Ed25519",
        demo_key: true
      }
    },
    verify_ci_receipt_tamper: {
      toolName: "verify_ci_receipt",
      args: { tamper_byte_index: 12 },
      label: 'verify_ci_receipt({"tamper_byte_index":12})',
      preview: {
        valid: false,
        verdict: "REJECTED",
        algorithm: "Ed25519",
        tampered: true,
        tamper_byte_index: 12
      }
    },
    simulate_merge_train: {
      toolName: "simulate_merge_train",
      args: { wave_size: 12, poison_indices: [7], speculation_depth: 3 },
      label: 'simulate_merge_train({"wave_size":12,"poison_indices":[7],"speculation_depth":3})',
      preview: {
        wave_size: 12,
        ci_runs_without_train: 12,
        ci_runs_with_train: 9,
        bisection_rounds: 4,
        evicted_agents: [7]
      }
    },
    query_eval_evidence: {
      toolName: "query_eval_evidence",
      args: { threshold: 0.1, aggregation: "every", simulate_p_hacking: true },
      label: 'query_eval_evidence({"threshold":0.1,"aggregation":"every","simulate_p_hacking":true})',
      preview: {
        group: "G001",
        conditions_evaluated: 6,
        conditions_supported_under_query: 0,
        pooled_sd: 0.0301
      }
    },
    assess_role_fit: {
      toolName: "assess_role_fit",
      args: {
        role_title: "Staff DevProd / Agent Infrastructure Engineer",
        requirements: "Rust, CI sandboxes, formal verification, coding-agent evals, 5+ years experience"
      },
      label: 'assess_role_fit({"role_title":"Staff DevProd / Agent Infrastructure Engineer",...})',
      preview: {
        matched_track: "devprod",
        match_confidence: "medium-high",
        honest_gaps: ["~3 years verified full-time SWE tenure (2024-2026)"]
      }
    },
    list_tracks: {
      toolName: "list_tracks",
      args: {},
      label: "list_tracks({})",
      preview: {
        tracks: ["agents", "fde", "devprod", "gtm", "devrel"]
      }
    }
  };

  let rpcSeq = 1;
  const mcpConsoles = [];

  function initMcpConsoles(onDispatchHook) {
    document.querySelectorAll("[data-mcp-console]").forEach((root) => {
      const pills = Array.from(root.querySelectorAll("[data-mcp-tool]"));
      const hintEl = root.querySelector("[data-mcp-hint]");
      const sendBtn = root.querySelector("[data-mcp-send]");
      const statusEl = root.querySelector("[data-mcp-status]");
      const outputEl = root.querySelector("[data-mcp-output]");
      if (!pills.length || !sendBtn || !outputEl) return;

      const consoleState = { tool: pills[0].dataset.mcpTool || "get_profile" };

      function renderSelection() {
        const spec = MCP_TOOLS[consoleState.tool] || MCP_TOOLS.get_profile;
        const rpcName = spec.toolName || consoleState.tool;
        pills.forEach((btn) => {
          btn.classList.toggle("is-selected", btn.dataset.mcpTool === consoleState.tool);
        });
        if (hintEl) hintEl.textContent = `tools/call → ${spec.label}`;
        if (statusEl) statusEl.textContent = "READY · POST /mcp";
        outputEl.innerHTML = highlightJson({
          request: {
            jsonrpc: "2.0",
            id: rpcSeq,
            method: "tools/call",
            params: { name: rpcName, arguments: spec.args }
          },
          endpoint: "/mcp",
          hint: "Click Send JSON-RPC to invoke the live Cloudflare Worker."
        });
      }

      async function dispatch() {
        const spec = MCP_TOOLS[consoleState.tool] || MCP_TOOLS.get_profile;
        const rpcName = spec.toolName || consoleState.tool;
        const reqId = rpcSeq++;
        const payload = {
          jsonrpc: "2.0",
          id: reqId,
          method: "tools/call",
          params: { name: rpcName, arguments: spec.args }
        };

        if (onDispatchHook) onDispatchHook();
        AudioEngine.chime();
        outputEl.style.opacity = "0.45";
        if (statusEl) statusEl.textContent = "DISPATCHING · POST /mcp";

        const t0 = performance.now();
        try {
          const response = await fetch("/mcp", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Accept": "application/json",
              "MCP-Protocol-Version": "2025-11-25"
            },
            body: JSON.stringify(payload)
          });
          const elapsed = (performance.now() - t0).toFixed(1);
          const contentType = response.headers.get("content-type") || "";
          if (!response.ok || !contentType.includes("application/json")) {
            throw new Error(`HTTP ${response.status} (static preview without Worker)`);
          }
          const json = await response.json();
          if (statusEl) statusEl.textContent = `${elapsed}ms · HTTP ${response.status} · LIVE`;
          outputEl.innerHTML = highlightJson(json);
        } catch (err) {
          const elapsed = (performance.now() - t0).toFixed(1);
          if (statusEl) statusEl.textContent = `STATIC FALLBACK · ${elapsed}ms`;
          outputEl.innerHTML = highlightJson({
            status: "static_fallback",
            note: `Live POST /mcp requires the Cloudflare Worker (${SITE_MCP_URL}). In static preview or file:// mode, the Worker is not attached.`,
            detail: String(err && err.message ? err.message : err),
            sent_request: payload,
            sample_schema_preview: spec.preview
          });
        } finally {
          outputEl.style.opacity = "1";
        }
      }

      pills.forEach((btn) => {
        btn.addEventListener("click", () => {
          consoleState.tool = btn.dataset.mcpTool;
          AudioEngine.tick();
          renderSelection();
        });
      });

      sendBtn.addEventListener("click", dispatch);
      renderSelection();

      mcpConsoles.push({
        root,
        selectAndRun(tool) {
          if (!MCP_TOOLS[tool]) return;
          consoleState.tool = tool;
          renderSelection();
          dispatch();
        }
      });
    });
  }

  /* ==================== HOMEPAGE HOROLOGY OS ENGINE ==================== */
  const hasSchematic = Boolean(document.getElementById("schematicCanvas"));

  const NODES = {
    core: {
      id: "core",
      caliber: "CALIBER 01 · FOUNDATION",
      status: "0.005ms WAL",
      title: "Subconscious Rust Core",
      metric: "0.005ms WAL · 68 TLA+",
      lane: 1,
      waveTitle: "SQLITE WAL COMMIT & INGESTION ENVELOPE",
      summary: "Single-binary Rust operational kernel with SQLite WAL, 68 TLA+ formal models, 518 binding tests, and a 7-stage ingestion state machine."
    },
    graph: {
      id: "graph",
      caliber: "CALIBER 02 · KNOWLEDGE GRAPH",
      status: "25M GRAPH NODES",
      title: "Compatibility Graph",
      metric: "25M Graph Nodes · AWS Neptune",
      lane: 1,
      waveTitle: "NEPTUNE 3-HOP FITMENT TRAVERSAL PROFILE",
      summary: "Physics-based equipment compatibility graph resolving Connect, Hydraulic Power, and ROC Lift constraints across 25M nodes and 100M edges."
    },
    ci: {
      id: "ci",
      caliber: "CALIBER 03 · VERIFICATION",
      status: "ED25519 SIGNED",
      title: "Local CI & Merge Train",
      metric: "Ed25519 · bwrap · 11 TLA+",
      lane: 2,
      waveTitle: "SPECULATIVE MERGE TRAIN BISECTION WAVE",
      summary: "Bubblewrap-sandboxed local CI with O(log B) speculative merge-train bisection, Ed25519 signed deploy receipts, and 11 TLA+ invariants catching 17/17 mutations."
    },
    harness: {
      id: "harness",
      caliber: "CALIBER 04 · AGENT RUNTIME",
      status: "465 MERGED UNITS",
      title: "Loop Harness & Gas City",
      metric: "1B tok/day · 465 Merged Units",
      lane: 2,
      waveTitle: "MULTI-AGENT CREW THROUGHPUT HARMONIC",
      summary: "Multi-agent execution fleet on AWS EKS and isolated sandboxes sustaining 1B tokens/day across 465 merged work units with cgroup budgets."
    },
    evals: {
      id: "evals",
      caliber: "CALIBER 05 · SCIENTIFIC EVALS",
      status: "21 PREREGISTERED",
      title: "Telos & G001 Evals",
      metric: "21 Preregistered Exps · Honest Null",
      lane: 2,
      waveTitle: "G001 REPLICATE VARIANCE & NOISE FLOOR",
      summary: "Preregistered Docker evaluation harness testing coding-agent supervision hypotheses with replicate noise bounds (pooled_sd = 0.0301) and published null findings."
    },
    gtm: {
      id: "gtm",
      caliber: "CALIBER 06 · REVENUE SYSTEMS",
      status: "132.6 TOUCHES/HR",
      title: "$0-SaaS GTM & $4.25M ARR",
      metric: "132.6 touches/hr · Bloom 1e-6",
      lane: 3,
      waveTitle: "BLOOM BIT-REGISTER & OUTBOUND CADENCE",
      summary: "Per-product 1e-6 false-positive Bloom-filter storefront fitment engine (+99% lift, $4.25M ARR) paired with detached $0-SaaS Medallion GTM delivery."
    },
    mcp: {
      id: "mcp",
      caliber: "CALIBER 07 · INFERENCE & MCP",
      status: "TRT-LLM + WASM",
      title: "Inference & Live MCP",
      metric: "TRT-LLM · 16 Agent Tools",
      lane: 3,
      waveTitle: "RTX 5060 TI KV-CACHE & DECODE ROOFLINE",
      summary: "Measured RTX 5060 Ti TensorRT-LLM roofline and KV-cache first_fit reduction alongside an executable Cloudflare Worker WASM MCP server."
    }
  };

  const EDGES = [
    { from: "core", to: "ci", kind: "primary" },
    { from: "core", to: "harness", kind: "primary" },
    { from: "core", to: "gtm", kind: "secondary" },
    { from: "graph", to: "harness", kind: "secondary" },
    { from: "graph", to: "gtm", kind: "primary" },
    { from: "ci", to: "gtm", kind: "secondary" },
    { from: "ci", to: "mcp", kind: "primary" },
    { from: "harness", to: "evals", kind: "primary" },
    { from: "harness", to: "mcp", kind: "primary" },
    { from: "evals", to: "mcp", kind: "secondary" }
  ];

  const TRACKS = {
    overview: {
      eyebrow: "FULL ARCHITECTURE · ALL 7 CALIBERS ENERGIZED",
      lead: "Verified Rust runtimes, TLA+ speculative merge trains, and preregistered Docker eval harnesses built end-to-end from bare-metal inference to $4.25M bootstrapped revenue.",
      nodes: ["core", "graph", "ci", "harness", "evals", "gtm", "mcp"],
      defaultNode: "ci",
      kpis: [
        { val: 132.6, fmt: (v) => `${v.toFixed(1)} touches/hr`, lbl: "$0-SaaS Outbound Velocity" },
        { val: 79, fmt: (v) => `${Math.round(v)} TLA+ Models`, lbl: "Formal Invariant Specs" },
        { val: 4.25, fmt: (v) => `$${v.toFixed(2)}M ARR`, lbl: "Bootstrapped · Team of 5" }
      ]
    },
    agents: {
      eyebrow: "TRACK 01 · AGENTS, HARNESSES & SCIENTIFIC EVALS",
      lead: "Multi-agent execution fleets on EKS sustaining 1B tokens/day paired with 21 preregistered Docker experiments that reject noise-floor false positives.",
      nodes: ["core", "harness", "evals", "mcp"],
      defaultNode: "evals",
      kpis: [
        { val: 465, fmt: (v) => `${Math.round(v)} Merged Units`, lbl: "Autonomous Refactoring Fleet" },
        { val: 21, fmt: (v) => `${Math.round(v)} Preregistered Exps`, lbl: "G001 Controlled Docker Runs" },
        { val: 1.0, fmt: (v) => `${v.toFixed(1)}B tok/day`, lbl: "Loop Harness Throughput" }
      ]
    },
    devprod: {
      eyebrow: "TRACK 02 · DEVPROD, LOCAL CI & FORMAL VERIFICATION",
      lead: "Bubblewrap-sandboxed Rust CI with cryptographic Ed25519 deploy receipts, O(log B) speculative merge trains, and 11 TLA+ invariants catching 17 of 17 broken mutations.",
      nodes: ["core", "ci", "harness", "evals"],
      defaultNode: "ci",
      kpis: [
        { val: 79, fmt: (v) => `${Math.round(v)} TLA+ Models`, lbl: "Checked State Machines" },
        { val: 17, fmt: (v) => `${Math.round(v)}/17 Mutations`, lbl: "LocalCi.tla Faults Caught" },
        { val: 0.005, fmt: (v) => `${v.toFixed(3)}ms WAL`, lbl: "SQLite p95 Lookup Latency" }
      ]
    },
    inference: {
      eyebrow: "TRACK 03 · INFERENCE ENGINEERING & REVENUE GTM",
      lead: "Measured RTX 5060 Ti TensorRT-LLM KV-cache reduction, 25M-node AWS Neptune fitment graphs, and sub-millisecond Bloom filters driving $4.25M ARR.",
      nodes: ["core", "graph", "gtm", "mcp"],
      defaultNode: "mcp",
      kpis: [
        { val: 25, fmt: (v) => `${Math.round(v)}M Graph Nodes`, lbl: "AWS Neptune Compatibility" },
        { val: 132.6, fmt: (v) => `${v.toFixed(1)} touches/hr`, lbl: "$0-SaaS Detached Outbound" },
        { val: 4.25, fmt: (v) => `$${v.toFixed(2)}M ARR`, lbl: "Storefront Lift +99%" }
      ]
    }
  };

  let homeController = null;

  if (hasSchematic) {
    const state = {
      track: "overview",
      activeNode: "ci",
      hoveredNode: null,
      inspectorTab: "proof",
      view: "schematic",
      kpiCurrent: [132.6, 79, 4.25],
      ci: { poison: 6, step: 0, receiptSha: "9f4c2a8e11b7d0", tampered: false },
      core: { workload: "lookup", stage: 5 },
      graph: { carrier: "svl75", attachment: "mulcher" },
      harness: { crews: 8, profile: "balanced" },
      evals: { phack: false },
      gtm: { probe: "Kubota SVL75" },
      mcpInst: { ctx: 16, concurrency: 6, firstFit: true }
    };

    const dom = {
      router: document.getElementById("trackRouter"),
      glider: document.getElementById("routerGlider"),
      routerBtns: Array.from(document.querySelectorAll(".router-btn")),
      viewToggleBtn: document.getElementById("viewToggleBtn"),
      viewToggleLabel: document.getElementById("viewToggleLabel"),
      audioToggleBtn: document.getElementById("audioToggleBtn"),
      audioToggleLabel: document.getElementById("audioToggleLabel"),
      canvas: document.getElementById("schematicCanvas"),
      svg: document.getElementById("schematicSvg"),
      wireLayer: document.getElementById("wireLayer"),
      conduitLayer: document.getElementById("conduitLayer"),
      inspectorPort: document.getElementById("inspectorPort"),
      inspectorCaliber: document.getElementById("inspectorCaliber"),
      inspectorStatus: document.getElementById("inspectorStatus"),
      tabProof: document.getElementById("tabProof"),
      tabMcp: document.getElementById("tabMcp"),
      panelProof: document.getElementById("panelProof"),
      proofHost: document.getElementById("proofInstrumentHost"),
      panelMcp: document.getElementById("panelMcp"),
      waveTitle: document.getElementById("waveTitle"),
      waveMeta: document.getElementById("waveMeta"),
      waveCanvas: document.getElementById("silkWaveCanvas"),
      trackEyebrow: document.getElementById("trackEyebrow"),
      trackLead: document.getElementById("trackLead"),
      kpiVals: [0, 1, 2].map((i) => document.getElementById(`kpiVal${i}`)),
      kpiLbls: [0, 1, 2].map((i) => document.getElementById(`kpiLbl${i}`)),
      nodeEls: Array.from(document.querySelectorAll(".node-plate")),
      editorialGrid: document.getElementById("editorialGrid")
    };

    const nodeMap = Object.fromEntries(dom.nodeEls.map((el) => [el.dataset.node, el]));

    /* ==================== DAMPED SILK CANVAS WAVEFORM (LERP 0.08) ==================== */
    const SilkWave = (() => {
      const canvas = dom.waveCanvas;
      if (!canvas || !canvas.getContext) return { updateTarget() {}, drawOnce() {} };
      const ctx = canvas.getContext("2d");
      const SAMPLES = 48;
      const LERP = 0.08;
      const primaryCur = new Float32Array(SAMPLES).fill(0.5);
      const primaryTgt = new Float32Array(SAMPLES).fill(0.5);
      const cobaltCur = new Float32Array(SAMPLES).fill(0.5);
      const cobaltTgt = new Float32Array(SAMPLES).fill(0.5);
      let phase = 0;
      let rafId = null;

      function computeTarget() {
        const id = state.activeNode;
        for (let i = 0; i < SAMPLES; i++) {
          const u = i / (SAMPLES - 1);
          let p = 0.5;
          let c = 0.52;
          if (id === "ci") {
            const amp = state.ci.tampered ? 0.34 : 0.16 + state.ci.step * 0.05;
            const center = (state.ci.poison - 0.5) / 8;
            const gauss = Math.exp(-Math.pow((u - center) * 6.5, 2));
            p = 0.72 - gauss * amp * 1.4 - Math.sin(u * Math.PI * 3) * 0.05;
            c = 0.55 + Math.cos(u * Math.PI * 2 + state.ci.step) * 0.12;
          } else if (id === "core") {
            const mult = state.core.workload === "lookup" ? 0.08 : state.core.workload === "batch" ? 0.2 : 0.12;
            const stPos = state.core.stage / 6;
            p = 0.76 - mult - Math.exp(-Math.pow((u - stPos) * 5.2, 2)) * 0.28;
            c = 0.28 + Math.sin(u * Math.PI * 2.5) * 0.09;
          } else if (id === "graph") {
            const ok = state.graph.carrier !== "mini" && !(state.graph.carrier === "svl75" && (state.graph.attachment === "mulcher" || state.graph.attachment === "planer"));
            p = 0.52 - Math.sin(u * Math.PI * (ok ? 2 : 5)) * (ok ? 0.18 : 0.28);
            c = 0.5 + Math.cos(u * Math.PI * 3) * 0.14;
          } else if (id === "harness") {
            const freq = 1.5 + state.harness.crews * 0.32;
            const boost = state.harness.profile === "burst" ? 0.28 : 0.19;
            p = 0.52 - Math.sin(u * Math.PI * freq) * boost;
            c = 0.58 - Math.cos(u * Math.PI * (freq * 0.7)) * 0.14;
          } else if (id === "evals") {
            const spike = state.evals.phack ? 0.3 : 0.09;
            p = 0.52 - Math.sin(u * Math.PI * 4) * spike - Math.exp(-Math.pow((u - 0.62) * 8, 2)) * (state.evals.phack ? 0.32 : 0.06);
            c = 0.52 + Math.cos(u * Math.PI * 2) * 0.08;
          } else if (id === "gtm") {
            const miss = state.gtm.probe === "Incompatible";
            p = miss ? 0.68 + Math.sin(u * Math.PI * 6) * 0.16 : 0.38 + Math.sin(u * Math.PI * 3) * 0.14;
            c = 0.56 - Math.cos(u * Math.PI * 2.5) * 0.12;
          } else {
            const load = (state.mcpInst.ctx / 32) * 0.25 + (state.mcpInst.concurrency / 16) * 0.25;
            const factor = state.mcpInst.firstFit ? 0.69 : 1.0;
            p = 0.78 - Math.min(0.62, load * factor * (0.65 + u * 0.55));
            c = 0.76 - Math.min(0.62, load * (0.65 + u * 0.55));
          }
          primaryTgt[i] = Math.max(0.12, Math.min(0.88, p));
          cobaltTgt[i] = Math.max(0.12, Math.min(0.88, c));
        }

        if (dom.waveTitle) {
          dom.waveTitle.textContent = NODES[id].waveTitle;
        }
        if (dom.waveMeta) {
          dom.waveMeta.textContent = prefersReducedMotion() ? "STATIC SNAP · REDUCED MOTION" : "LERP 0.08 · SILK ENVELOPE";
        }
      }

      function drawCurve(values, strokeStyle, width, fillGrad) {
        const w = canvas.clientWidth || 440;
        const h = canvas.clientHeight || 82;
        const padX = 10;
        const stepX = (w - padX * 2) / (SAMPLES - 1);

        ctx.beginPath();
        for (let i = 0; i < SAMPLES; i++) {
          const x = padX + i * stepX;
          const y = values[i] * h;
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            const prevX = padX + (i - 1) * stepX;
            const prevY = values[i - 1] * h;
            const midX = (prevX + x) / 2;
            const midY = (prevY + y) / 2;
            ctx.quadraticCurveTo(prevX, prevY, midX, midY);
          }
        }
        const lastX = padX + (SAMPLES - 1) * stepX;
        const lastY = values[SAMPLES - 1] * h;
        ctx.lineTo(lastX, lastY);

        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();

        if (fillGrad) {
          ctx.lineTo(lastX, h);
          ctx.lineTo(padX, h);
          ctx.closePath();
          ctx.fillStyle = fillGrad;
          ctx.fill();
        }
      }

      function renderFrame() {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = canvas.clientWidth || 440;
        const h = canvas.clientHeight || 82;
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        /* Subtle horological reticle grid */
        ctx.strokeStyle = "rgba(42, 50, 66, 0.7)";
        ctx.lineWidth = 1;
        [0.25, 0.5, 0.75].forEach((f) => {
          const y = Math.round(h * f) + 0.5;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        });

        const reduced = prefersReducedMotion();
        if (!reduced) phase += 0.025;

        for (let i = 0; i < SAMPLES; i++) {
          const breath = reduced ? 0 : Math.sin(phase + i * 0.22) * 0.014;
          const pGoal = Math.max(0.1, Math.min(0.9, primaryTgt[i] + breath));
          const cGoal = Math.max(0.1, Math.min(0.9, cobaltTgt[i] - breath * 0.7));
          if (reduced) {
            primaryCur[i] = pGoal;
            cobaltCur[i] = cGoal;
          } else {
            primaryCur[i] += (pGoal - primaryCur[i]) * LERP;
            cobaltCur[i] += (cGoal - cobaltCur[i]) * LERP;
          }
        }

        const scarletGrad = ctx.createLinearGradient(0, 0, w, 0);
        scarletGrad.addColorStop(0, "#C80828");
        scarletGrad.addColorStop(0.65, "#F46A82");
        scarletGrad.addColorStop(1, "#FF94A2");

        const fillGrad = ctx.createLinearGradient(0, 0, 0, h);
        fillGrad.addColorStop(0, "rgba(200, 8, 40, 0.16)");
        fillGrad.addColorStop(1, "rgba(200, 8, 40, 0.0)");

        drawCurve(cobaltCur, "rgba(88, 137, 255, 0.78)", 1.4, null);
        drawCurve(primaryCur, scarletGrad, 2.0, fillGrad);

        if (!reduced && state.view === "schematic" && state.inspectorTab === "proof") {
          rafId = requestAnimationFrame(renderFrame);
        } else {
          rafId = null;
        }
      }

      function ensureLoop() {
        if (prefersReducedMotion()) {
          renderFrame();
          return;
        }
        if (!rafId && state.view === "schematic" && state.inspectorTab === "proof") {
          rafId = requestAnimationFrame(renderFrame);
        }
      }

      return {
        updateTarget() {
          computeTarget();
          ensureLoop();
        },
        drawOnce() {
          computeTarget();
          renderFrame();
        }
      };
    })();

    /* ==================== ROUTER GLIDER ==================== */
    function positionGlider() {
      if (!dom.router || !dom.glider) return;
      const activeBtn = dom.routerBtns.find((b) => b.dataset.track === state.track);
      if (!activeBtn) return;
      const routerRect = dom.router.getBoundingClientRect();
      const btnRect = activeBtn.getBoundingClientRect();
      dom.glider.style.width = `${btnRect.width}px`;
      dom.glider.style.transform = `translateX(${btnRect.left - routerRect.left - 3}px)`;
    }

    /* ==================== LIQUID KPI INTERPOLATION ==================== */
    let kpiRaf = null;
    function animateKpis(targetTrack) {
      const spec = TRACKS[targetTrack].kpis;
      spec.forEach((k, idx) => {
        if (dom.kpiLbls[idx]) dom.kpiLbls[idx].textContent = k.lbl;
      });
      if (prefersReducedMotion()) {
        spec.forEach((k, idx) => {
          state.kpiCurrent[idx] = k.val;
          if (dom.kpiVals[idx]) dom.kpiVals[idx].textContent = k.fmt(k.val);
        });
        return;
      }
      if (kpiRaf) cancelAnimationFrame(kpiRaf);
      const startVals = [...state.kpiCurrent];
      const startTime = performance.now();
      const duration = 380;

      function step(now) {
        const t = Math.min(1, (now - startTime) / duration);
        const ease = 1 - Math.pow(1 - t, 3);
        spec.forEach((k, idx) => {
          const v = startVals[idx] + (k.val - startVals[idx]) * ease;
          state.kpiCurrent[idx] = v;
          if (dom.kpiVals[idx]) dom.kpiVals[idx].textContent = k.fmt(v);
        });
        if (t < 1) {
          kpiRaf = requestAnimationFrame(step);
        } else {
          spec.forEach((k, idx) => { state.kpiCurrent[idx] = k.val; });
        }
      }
      kpiRaf = requestAnimationFrame(step);
    }

    /* ==================== DYNAMIC SVG CUBIC-BEZIER SILK WIRES ==================== */
    function cubicPath(x1, y1, x2, y2) {
      const dx = Math.max(14, Math.abs(x2 - x1) * 0.48);
      return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + dx).toFixed(1)} ${y1.toFixed(1)}, ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    }

    function verticalPath(x1, y1, x2, y2) {
      const dy = Math.max(8, Math.abs(y2 - y1) * 0.45);
      return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${(y1 + dy).toFixed(1)}, ${x2.toFixed(1)} ${(y2 - dy).toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    }

    function getAnchorPoint(nodeId, side) {
      const el = nodeMap[nodeId];
      const canvasRect = dom.canvas.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      if (side === "bottom") return { x: r.left + r.width / 2 - canvasRect.left, y: r.bottom - canvasRect.top };
      if (side === "top") return { x: r.left + r.width / 2 - canvasRect.left, y: r.top - canvasRect.top };
      return {
        x: (side === "out" ? r.right : r.left) - canvasRect.left,
        y: r.top + r.height / 2 - canvasRect.top
      };
    }

    function getInspectorPortPoint() {
      const canvasRect = dom.canvas.getBoundingClientRect();
      const portRect = dom.inspectorPort.getBoundingClientRect();
      if (portRect.width === 0) {
        return { x: canvasRect.width + 24, y: canvasRect.height / 2 };
      }
      return {
        x: portRect.left + portRect.width / 2 - canvasRect.left,
        y: portRect.top + portRect.height / 2 - canvasRect.top
      };
    }

    function getConnectedSet(nodeId) {
      const related = new Set([nodeId]);
      EDGES.forEach((e) => {
        if (e.from === nodeId) related.add(e.to);
        if (e.to === nodeId) related.add(e.from);
      });
      return related;
    }

    function drawSchematicWires() {
      if (state.view !== "schematic") return;
      const canvasRect = dom.canvas.getBoundingClientRect();
      if (canvasRect.width < 100) return;

      dom.svg.setAttribute("viewBox", `0 0 ${canvasRect.width} ${canvasRect.height}`);
      const trackNodes = new Set(TRACKS[state.track].nodes);
      const focusNode = state.hoveredNode;
      const related = focusNode ? getConnectedSet(focusNode) : null;

      let html = "";
      EDGES.forEach((edge, i) => {
        const sameLane = NODES[edge.from].lane === NODES[edge.to].lane;
        const p1 = getAnchorPoint(edge.from, sameLane ? "bottom" : "out");
        const p2 = getAnchorPoint(edge.to, sameLane ? "top" : "in");
        const d = sameLane ? verticalPath(p1.x, p1.y, p2.x, p2.y) : cubicPath(p1.x, p1.y, p2.x, p2.y);

        const inTrack = trackNodes.has(edge.from) && trackNodes.has(edge.to);
        let cls = "wire-base";
        if (focusNode) {
          cls += edge.from === focusNode || edge.to === focusNode ? " is-lit" : " is-dimmed";
        } else if (edge.from === state.activeNode || edge.to === state.activeNode) {
          cls += edge.kind === "primary" ? " is-lit" : " is-cobalt";
        } else if (inTrack) {
          cls += " is-track";
        } else {
          cls += " is-dimmed";
        }

        html += `<path class="${cls}" data-edge="${i}" d="${d}" />`;
      });
      dom.wireLayer.innerHTML = html;

      const src = getAnchorPoint(state.activeNode, "out");
      const dst = getInspectorPortPoint();
      const conduitD = cubicPath(src.x, src.y, dst.x, dst.y);
      dom.conduitLayer.innerHTML = `
        <path class="wire-conduit-ghost" d="${conduitD}" />
        <path class="wire-pulse" id="activeSilkPulse" d="${conduitD}" />
      `;

      dom.nodeEls.forEach((el) => {
        const id = el.dataset.node;
        el.classList.toggle("is-dimmed", Boolean(related && !related.has(id)));
        el.classList.toggle("is-track-off", !trackNodes.has(id));
      });
    }

    function fireSilkFilament(fromNodeId) {
      if (state.view !== "schematic" || !nodeMap[fromNodeId]) return;
      const src = getAnchorPoint(fromNodeId, "out");
      const dst = getInspectorPortPoint();
      const d = cubicPath(src.x, src.y, dst.x, dst.y);
      dom.conduitLayer.innerHTML = `
        <path class="wire-conduit-ghost" d="${d}" />
        <path class="wire-pulse" id="activeSilkPulse" d="${d}" />
      `;

      const pulse = document.getElementById("activeSilkPulse");
      if (!pulse || prefersReducedMotion()) return;

      const len = pulse.getTotalLength();
      const seg = Math.min(110, len * 0.42);
      pulse.style.strokeDasharray = `${seg} ${len + seg}`;
      pulse.style.strokeDashoffset = `${seg}`;
      pulse.classList.add("firing");

      const anim = pulse.animate(
        [
          { strokeDashoffset: seg, opacity: 0.95 },
          { strokeDashoffset: -len, opacity: 1 }
        ],
        {
          duration: 440,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards"
        }
      );

      anim.onfinish = () => {
        pulse.classList.remove("firing");
        dom.inspectorPort.classList.remove("resonating");
        void dom.inspectorPort.offsetWidth;
        dom.inspectorPort.classList.add("resonating");
      };
    }

    /* ==================== 7 BESPOKE INTERACTIVE PROOF INSTRUMENTS ==================== */
    function renderProofInstrument() {
      const id = state.activeNode;
      const container = dom.proofHost;
      container.classList.remove("pane-fade");
      void container.offsetWidth;
      container.classList.add("pane-fade");

      if (id === "ci") renderCiInstrument(container);
      else if (id === "core") renderCoreInstrument(container);
      else if (id === "graph") renderGraphInstrument(container);
      else if (id === "harness") renderHarnessInstrument(container);
      else if (id === "evals") renderEvalsInstrument(container);
      else if (id === "gtm") renderGtmInstrument(container);
      else if (id === "mcp") renderMcpInstrument(container);

      SilkWave.updateTarget();
    }

    function renderCiInstrument(container) {
      const s = state.ci;
      let lo = 1, hi = 8;
      const logs = [];
      for (let st = 1; st <= s.step; st++) {
        const mid = Math.floor((lo + hi) / 2);
        if (s.poison <= mid) {
          logs.push(`Step ${st}: [C${lo}..C${mid}] FAIL → narrow left`);
          hi = mid;
        } else {
          logs.push(`Step ${st}: [C${lo}..C${mid}] PASS → narrow right`);
          lo = mid + 1;
        }
      }
      const isolated = lo === hi;

      let cellsHtml = "";
      for (let c = 1; c <= 8; c++) {
        let cls = "commit-cell";
        if (isolated && c === s.poison) cls += " is-poison";
        else if (s.step > 0 && (c < lo || c > hi)) cls += " is-clean";
        else if (c >= lo && c <= hi && s.step > 0) cls += " is-scope";
        else if (c === s.poison) cls += " is-poison";
        cellsHtml += `<button type="button" class="${cls}" data-ci-commit="${c}" title="Inject poison mutation at C${c}">C${c}</button>`;
      }

      const isValid = s.receiptSha === "9f4c2a8e11b7d0" && !s.tampered;

      container.innerHTML = `
        <div class="inst-header">
          <h2 class="inst-title">Speculative Merge Train &amp; Ed25519 Receipt</h2>
          <p class="inst-sub">Click any commit to inject a poison mutation, bisect in <span class="mono enamel-cobalt">O(log2 8) = 3 steps</span>, or tamper with the signed receipt.</p>
        </div>

        <div class="enamel-card">
          <div class="enamel-card-label">
            <span>8-COMMIT WAVE BISECTION</span>
            <span class="enamel-cobalt">${isolated ? `ISOLATED C${s.poison} IN 3 STEPS` : `ACTIVE WINDOW [C${lo}..C${hi}]`}</span>
          </div>
          <div class="commit-grid">${cellsHtml}</div>
          <div class="mcp-dispatch-row" style="margin-top:0;">
            <span class="mono mcp-hint">${logs.length ? logs[logs.length - 1] : `Poison armed at C${s.poison} · Click Step or Auto-Bisect`}</span>
            <div class="pill-row">
              <button type="button" class="dark-btn" id="ciStepBtn">${s.step >= 3 ? "Reset Wave" : `Step ${s.step + 1}/3`}</button>
              <button type="button" class="dark-btn btn-ruby" id="ciAutoBtn">Auto-Bisect</button>
            </div>
          </div>
        </div>

        <div class="enamel-card" id="ciReceiptCard">
          <div class="enamel-card-label">
            <span>ED25519 SIGNED DEPLOY RECEIPT</span>
            <span id="ciReceiptStateTag" class="${isValid ? "enamel-cobalt" : "enamel-accent"}">${isValid ? "LOCALCI.TLA V-01..V-11" : "SIGNATURE MISMATCH"}</span>
          </div>
          <div class="receipt-box ${isValid ? "" : "is-tampered"}" id="ciReceiptBox">
            <div>{</div>
            <div>&nbsp;&nbsp;"commit": "<input type="text" class="receipt-input ${isValid ? "" : "is-tampered"}" id="ciShaInput" value="${escapeHtml(s.receiptSha)}" aria-label="Receipt commit SHA" />",</div>
            <div>&nbsp;&nbsp;"sandbox": "bwrap --unshare-net --ro-bind",</div>
            <div>&nbsp;&nbsp;"sig_ed25519": "a83e91f0c4...77b2d1"</div>
            <div>}</div>
          </div>
          <div class="verdict-bar">
            <span id="ciVerdictSpan" class="${isValid ? "verdict-ok" : "verdict-fail"}">${isValid
              ? `<span class="signal-jewel"></span>VERIFIED · DEPLOY PERMITTED`
              : `TAMPER DETECTED · DEPLOY REJECTED`}</span>
            <button type="button" class="dark-btn" id="ciTamperBtn">${isValid ? "Flip 1 Byte" : "Restore Valid"}</button>
          </div>
        </div>
      `;

      container.querySelectorAll("[data-ci-commit]").forEach((btn) => {
        btn.addEventListener("click", () => {
          s.poison = Number(btn.dataset.ciCommit);
          s.step = 0;
          AudioEngine.tick();
          renderCiInstrument(container);
          SilkWave.updateTarget();
        });
      });

      document.getElementById("ciStepBtn").addEventListener("click", () => {
        s.step = s.step >= 3 ? 0 : s.step + 1;
        AudioEngine.tick();
        if (s.step === 3) AudioEngine.chime();
        renderCiInstrument(container);
        SilkWave.updateTarget();
      });

      document.getElementById("ciAutoBtn").addEventListener("click", () => {
        s.step = 0;
        renderCiInstrument(container);
        SilkWave.updateTarget();
        if (prefersReducedMotion()) {
          s.step = 3;
          renderCiInstrument(container);
          SilkWave.updateTarget();
          return;
        }
        [1, 2, 3].forEach((st) => {
          setTimeout(() => {
            if (state.activeNode !== "ci") return;
            s.step = st;
            if (st === 3) AudioEngine.chime();
            else AudioEngine.tick();
            renderCiInstrument(container);
            SilkWave.updateTarget();
          }, st * 220);
        });
      });

      const triggerReceiptFeedback = (valid) => {
        const card = document.getElementById("ciReceiptCard");
        if (!card) return;
        card.classList.remove("recoil-shake", "verify-halo");
        void card.offsetWidth;
        if (valid) {
          card.classList.add("verify-halo");
          AudioEngine.chime();
        } else {
          card.classList.add("recoil-shake");
          AudioEngine.recoilThud();
        }
      };

      const syncCiReceiptDom = () => {
        const valid = s.receiptSha === "9f4c2a8e11b7d0" && !s.tampered;
        const tag = document.getElementById("ciReceiptStateTag");
        const box = document.getElementById("ciReceiptBox");
        const inp = document.getElementById("ciShaInput");
        const verdict = document.getElementById("ciVerdictSpan");
        const tamperBtn = document.getElementById("ciTamperBtn");
        if (tag) {
          tag.className = valid ? "enamel-cobalt" : "enamel-accent";
          tag.textContent = valid ? "LOCALCI.TLA V-01..V-11" : "SIGNATURE MISMATCH";
        }
        if (box) box.classList.toggle("is-tampered", !valid);
        if (inp) inp.classList.toggle("is-tampered", !valid);
        if (verdict) {
          verdict.className = valid ? "verdict-ok" : "verdict-fail";
          verdict.innerHTML = valid
            ? `<span class="signal-jewel"></span>VERIFIED · DEPLOY PERMITTED`
            : `TAMPER DETECTED · DEPLOY REJECTED`;
        }
        if (tamperBtn) tamperBtn.textContent = valid ? "Flip 1 Byte" : "Restore Valid";
      };

      document.getElementById("ciTamperBtn").addEventListener("click", () => {
        const inp = document.getElementById("ciShaInput");
        if (s.receiptSha === "9f4c2a8e11b7d0" && !s.tampered) {
          s.receiptSha = "9f4c2a8e11b7d1";
          s.tampered = true;
          if (inp) inp.value = s.receiptSha;
          syncCiReceiptDom();
          SilkWave.updateTarget();
          triggerReceiptFeedback(false);
        } else {
          s.receiptSha = "9f4c2a8e11b7d0";
          s.tampered = false;
          if (inp) inp.value = s.receiptSha;
          syncCiReceiptDom();
          SilkWave.updateTarget();
          triggerReceiptFeedback(true);
        }
      });

      document.getElementById("ciShaInput").addEventListener("input", (e) => {
        s.receiptSha = e.target.value;
        s.tampered = s.receiptSha !== "9f4c2a8e11b7d0";
        syncCiReceiptDom();
        SilkWave.updateTarget();
        triggerReceiptFeedback(!s.tampered);
      });
    }

    function renderCoreInstrument(container) {
      const s = state.core;
      const workloads = {
        lookup: { label: "Point Lookup", wal: "0.005 ms", pg: "4.20 ms", walPct: 4, pgPct: 86, note: "Zero TCP hop · mmap page cache hit" },
        batch: { label: "10k Ingest Batch", wal: "18.4 ms", pg: "142.0 ms", walPct: 16, pgPct: 92, note: "Single WAL transaction · zero ORM serialization" },
        cold: { label: "Cold Boot", wal: "1.9 ms", pg: "680.0 ms", walPct: 3, pgPct: 98, note: "Embedded single binary · zero container daemon" }
      };
      const stages = [
        { n: "01", k: "Fetch", inv: "IdempotentCursor: offset' >= offset" },
        { n: "02", k: "Parse", inv: "StrictBoundary: InvalidSchema -> Quarantine" },
        { n: "03", k: "Norm", inv: "CanonicalKey: deterministic SHA-256 identity" },
        { n: "04", k: "Dedupe", inv: "NoDuplicateCommit: key notin CommittedSet" },
        { n: "05", k: "Enrich", inv: "BoundedLatency: external timeout -> fallback" },
        { n: "06", k: "WAL", inv: "AtomicDurability: fsync WAL before ACK" },
        { n: "07", k: "Mart", inv: "BronzeToMartLineage: zero skipped layers" }
      ];
      const w = workloads[s.workload];
      const st = stages[s.stage];

      container.innerHTML = `
        <div class="inst-header">
          <h2 class="inst-title">SQLite WAL vs Postgres &amp; 7-Stage Ingestion</h2>
          <p class="inst-sub">Compare local WAL execution against networked Postgres and step through TLA+ verified ingestion invariants.</p>
        </div>

        <div class="enamel-card">
          <div class="enamel-card-label">
            <span>LATENCY &amp; COMPLEXITY COMPARATOR</span>
            <span class="enamel-cobalt">68 TLA+ MODELS · 518 TESTS</span>
          </div>
          <div class="pill-row" style="margin-bottom:0.7rem;">
            ${Object.entries(workloads).map(([k, v]) => `
              <button type="button" class="dark-btn ${s.workload === k ? "is-selected" : ""}" data-core-wl="${k}">${v.label}</button>
            `).join("")}
          </div>
          <div style="margin-bottom:0.5rem;">
            <div style="display:flex;justify-content:space-between;" class="mono">
              <span style="font-size:0.7rem;">SQLite WAL (Local)</span>
              <span class="enamel-accent" style="font-size:0.7rem;">${w.wal}</span>
            </div>
            <div class="bar-track"><div class="bar-fill fill-ruby" style="width:${w.walPct}%"></div></div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;" class="mono">
              <span style="font-size:0.7rem;">Managed Postgres (RTT + Pool)</span>
              <span class="enamel-cobalt" style="font-size:0.7rem;">${w.pg}</span>
            </div>
            <div class="bar-track"><div class="bar-fill fill-cobalt" style="width:${w.pgPct}%"></div></div>
          </div>
          <div class="mono mcp-hint" style="margin-top:0.5rem;">${w.note}</div>
        </div>

        <div class="enamel-card">
          <div class="enamel-card-label">
            <span>7-STAGE INGESTION STATE MACHINE</span>
            <span class="enamel-cobalt">STAGE ${st.n} / 07</span>
          </div>
          <div class="stage-grid">
            ${stages.map((item, idx) => `
              <button type="button" class="stage-btn ${idx === s.stage ? "is-active" : ""}" data-core-stage="${idx}">
                <div>${item.n}</div>
                <div>${item.k}</div>
              </button>
            `).join("")}
          </div>
          <div class="receipt-box">
            <div style="color:var(--mr-dark-slate);font-size:0.62rem;margin-bottom:0.2rem;">ACTIVE TLA+ INVARIANT (ALWAYS HOLDS)</div>
            <div class="enamel-cobalt">${st.inv}</div>
          </div>
        </div>
      `;

      container.querySelectorAll("[data-core-wl]").forEach((btn) => {
        btn.addEventListener("click", () => {
          s.workload = btn.dataset.coreWl;
          AudioEngine.tick();
          renderCoreInstrument(container);
          SilkWave.updateTarget();
        });
      });

      container.querySelectorAll("[data-core-stage]").forEach((btn) => {
        btn.addEventListener("click", () => {
          s.stage = Number(btn.dataset.coreStage);
          AudioEngine.tick();
          renderCoreInstrument(container);
          SilkWave.updateTarget();
        });
      });
    }

    function renderGraphInstrument(container) {
      const s = state.graph;
      const carriers = {
        svl75: { name: "Kubota SVL75-3", coupler: "SSQA", flow: 29.3, roc: 2490, hops: "1.62 ms" },
        cat299: { name: "Cat 299D3 XE", coupler: "SSQA", flow: 40.0, roc: 3480, hops: "1.84 ms" },
        bobcat: { name: "Bobcat T770", coupler: "SSQA", flow: 36.6, roc: 3475, hops: "1.71 ms" },
        mini: { name: "Kubota KX040-4 (Excavator)", coupler: "PIN-GRAB", flow: 17.2, roc: 1420, hops: "1.48 ms" }
      };
      const attachments = {
        mulcher: { name: '60" Forestry Mulcher', reqCoupler: "SSQA", reqFlow: 32.0, weight: 2150 },
        auger: { name: "Planetary Hydraulic Auger", reqCoupler: "SSQA", reqFlow: 18.0, weight: 480 },
        planer: { name: "High-Flow Cold Planer", reqCoupler: "SSQA", reqFlow: 35.0, weight: 2680 },
        grapple: { name: '72" Root Grapple', reqCoupler: "SSQA", reqFlow: 15.0, weight: 920 }
      };

      const c = carriers[s.carrier];
      const a = attachments[s.attachment];
      const okConnect = c.coupler === a.reqCoupler;
      const okPower = c.flow >= a.reqFlow;
      const liftMargin = Math.round(((c.roc - a.weight) / c.roc) * 100);
      const okLift = c.roc >= a.weight;
      const allOk = okConnect && okPower && okLift;

      container.innerHTML = `
        <div class="inst-header">
          <h2 class="inst-title">3-Property Physical Fitment Intersection</h2>
          <p class="inst-sub">Evaluate <span class="mono enamel-cobalt">Connect &amp; Power &amp; Lift</span> across 25M AWS Neptune vertices in real time.</p>
        </div>

        <div class="enamel-card">
          <div class="enamel-card-label">
            <span>SELECT CARRIER &amp; ATTACHMENT</span>
            <span class="enamel-cobalt">TRAVERSAL ${c.hops} · 3 HOPS</span>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.6rem;">
            <div>
              <label class="mono" style="font-size:0.62rem;color:var(--mr-dark-slate);display:block;margin-bottom:0.25rem;" for="graphCarrier">CARRIER MACHINE</label>
              <select id="graphCarrier" class="dark-select">
                ${Object.entries(carriers).map(([k, v]) => `<option value="${k}" ${s.carrier === k ? "selected" : ""}>${v.name}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="mono" style="font-size:0.62rem;color:var(--mr-dark-slate);display:block;margin-bottom:0.25rem;" for="graphAttach">ATTACHMENT CLASS</label>
              <select id="graphAttach" class="dark-select">
                ${Object.entries(attachments).map(([k, v]) => `<option value="${k}" ${s.attachment === k ? "selected" : ""}>${v.name}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="physics-grid">
            <div class="physics-cell ${okConnect ? "pass" : "fail"}">
              <div class="mono" style="font-size:0.62rem;color:var(--mr-dark-slate);">01 CONNECT</div>
              <div class="mono" style="font-size:0.84rem;margin:0.18rem 0;">${c.coupler}</div>
              <div class="mono" style="font-size:0.62rem;color:${okConnect ? "#9EE6B8" : "var(--mr-dark-scarlet-text)"};">${okConnect ? "MATCH" : `REQ ${a.reqCoupler}`}</div>
            </div>
            <div class="physics-cell ${okPower ? "pass" : "fail"}">
              <div class="mono" style="font-size:0.62rem;color:var(--mr-dark-slate);">02 POWER</div>
              <div class="mono" style="font-size:0.84rem;margin:0.18rem 0;">${c.flow} GPM</div>
              <div class="mono" style="font-size:0.62rem;color:${okPower ? "#9EE6B8" : "var(--mr-dark-scarlet-text)"};">${okPower ? `>= ${a.reqFlow} GPM` : `SHORT ${(a.reqFlow - c.flow).toFixed(1)} GPM`}</div>
            </div>
            <div class="physics-cell ${okLift ? "pass" : "fail"}">
              <div class="mono" style="font-size:0.62rem;color:var(--mr-dark-slate);">03 LIFT ROC</div>
              <div class="mono" style="font-size:0.84rem;margin:0.18rem 0;">${liftMargin}%</div>
              <div class="mono" style="font-size:0.62rem;color:${okLift ? "#9EE6B8" : "var(--mr-dark-scarlet-text)"};">${a.weight}/${c.roc} lb</div>
            </div>
          </div>

          <div class="verdict-bar">
            ${allOk
              ? `<span class="verdict-ok"><span class="signal-jewel"></span>INTERSECTION VALID · FITMENT VERIFIED</span>`
              : `<span class="verdict-fail">CONSTRAINT VIOLATION · BLOCKED BY PHYSICS</span>`}
            <span class="mono enamel-cobalt">25M VERTICES</span>
          </div>
        </div>
      `;

      document.getElementById("graphCarrier").addEventListener("change", (e) => {
        s.carrier = e.target.value;
        AudioEngine.tick();
        renderGraphInstrument(container);
        SilkWave.updateTarget();
      });
      document.getElementById("graphAttach").addEventListener("change", (e) => {
        s.attachment = e.target.value;
        AudioEngine.tick();
        renderGraphInstrument(container);
        SilkWave.updateTarget();
      });
    }

    function renderHarnessInstrument(container) {
      const s = state.harness;

      function computeHarnessHtml() {
        const mult = s.profile === "burst" ? 1.24 : 1.0;
        const tokDay = ((s.crews * 90 * mult) / 1000).toFixed(2);
        const units = Math.round(s.crews * 38.75 * (s.profile === "burst" ? 1.15 : 1));
        const wave = Math.max(2, Math.round(s.crews * 0.75));
        const psi = Math.min(94, Math.round(18 + s.crews * 5.6 * mult));

        let laneBars = "";
        for (let i = 1; i <= 12; i++) {
          const active = i <= s.crews;
          const load = active ? Math.min(96, 54 + ((i * 17) % 36)) : 0;
          laneBars += `
            <div class="mono" style="display:grid;grid-template-columns:34px 1fr 34px;align-items:center;gap:0.45rem;font-size:0.61rem;color:${active ? "var(--mr-dark-ink)" : "var(--mr-dark-slate)"};opacity:${active ? 1 : 0.35};">
              <span>C${String(i).padStart(2, "0")}</span>
              <div class="bar-track" style="margin:0;height:6px;"><div class="bar-fill ${i % 3 === 0 ? "fill-ruby" : "fill-cobalt"}" style="width:${load}%"></div></div>
              <span style="text-align:right;">${active ? `${load}%` : "IDLE"}</span>
            </div>
          `;
        }
        return {
          crewLabel: `CONCURRENT CREWS: ${s.crews}`,
          telemetry: `
            <div class="tele-box"><div class="tele-num">${tokDay}B / day</div><div class="tele-lbl">Token Throughput</div></div>
            <div class="tele-box"><div class="tele-num">${units} units</div><div class="tele-lbl">Merged / Isolated Pods</div></div>
            <div class="tele-box"><div class="tele-num">Wave x${wave}</div><div class="tele-lbl">Speculative Merge Batch</div></div>
            <div class="tele-box"><div class="tele-num">${psi}% CPU</div><div class="tele-lbl">Cgroup Pressure Guard</div></div>
          `,
          laneBars
        };
      }

      const initData = computeHarnessHtml();
      container.innerHTML = `
        <div class="inst-header">
          <h2 class="inst-title">Multi-Agent Crew Concurrency &amp; Budget Dial</h2>
          <p class="inst-sub">Dial active Gas City crews (<span class="mono enamel-cobalt">2 to 12</span>) to inspect token throughput, merge-wave sizing, and sandbox health.</p>
        </div>

        <div class="enamel-card">
          <div class="enamel-card-label">
            <span id="harnessCrewLabel">${initData.crewLabel}</span>
            <div class="pill-row">
              <button type="button" class="dark-btn ${s.profile === "balanced" ? "is-selected" : ""}" style="padding:0.2rem 0.5rem;font-size:0.64rem;" data-h-prof="balanced">Balanced</button>
              <button type="button" class="dark-btn ${s.profile === "burst" ? "is-ruby-selected" : ""}" style="padding:0.2rem 0.5rem;font-size:0.64rem;" data-h-prof="burst">Burst</button>
            </div>
          </div>
          <input type="range" min="2" max="12" step="1" value="${s.crews}" id="harnessSlider" class="horo-slider" aria-label="Concurrent agent crews" />
          <div class="telemetry-grid" id="harnessTelemetry" style="margin-top:0.6rem;">${initData.telemetry}</div>
        </div>

        <div class="enamel-card">
          <div class="enamel-card-label">
            <span>CREW LANE UTILIZATION</span>
            <span class="mcp-resp-title"><span class="signal-jewel"></span>100% ISOLATED</span>
          </div>
          <div id="harnessLaneBars" style="display:grid;grid-template-columns:1fr 1fr;gap:0.32rem 0.85rem;">${initData.laneBars}</div>
        </div>
      `;

      const updateHarnessDom = () => {
        const d = computeHarnessHtml();
        const lbl = document.getElementById("harnessCrewLabel");
        const tel = document.getElementById("harnessTelemetry");
        const lanes = document.getElementById("harnessLaneBars");
        if (lbl) lbl.textContent = d.crewLabel;
        if (tel) tel.innerHTML = d.telemetry;
        if (lanes) lanes.innerHTML = d.laneBars;
        container.querySelectorAll("[data-h-prof]").forEach((btn) => {
          btn.classList.toggle("is-selected", btn.dataset.hProf === "balanced" && s.profile === "balanced");
          btn.classList.toggle("is-ruby-selected", btn.dataset.hProf === "burst" && s.profile === "burst");
        });
      };

      document.getElementById("harnessSlider").addEventListener("input", (e) => {
        s.crews = Number(e.target.value);
        AudioEngine.tick();
        updateHarnessDom();
        SilkWave.updateTarget();
      });
      container.querySelectorAll("[data-h-prof]").forEach((btn) => {
        btn.addEventListener("click", () => {
          s.profile = btn.dataset.hProf;
          AudioEngine.tick();
          updateHarnessDom();
          SilkWave.updateTarget();
        });
      });
    }

    function renderEvalsInstrument(container) {
      const phack = state.evals.phack;
      const pts = [
        { x: 42, y: 0.008 }, { x: 58, y: -0.012 }, { x: 74, y: 0.022 },
        { x: 88, y: 0.014 }, { x: 105, y: 0.031 }, { x: 118, y: -0.005 },
        { x: 132, y: 0.072, cherry: true }, { x: 146, y: 0.019 },
        { x: 162, y: -0.018 }, { x: 175, y: 0.064, cherry: true },
        { x: 190, y: 0.011 }, { x: 210, y: 0.025 }
      ];
      const mapX = (v) => 36 + ((v - 30) / 195) * 320;
      const mapY = (v) => 122 - (v / 0.13) * 98;
      const threshY = mapY(phack ? 0.02 : 0.10);
      const noiseTop = mapY(0.0301);
      const noiseBot = mapY(-0.0301);

      const circles = pts.map((p) => {
        const cx = mapX(p.x).toFixed(1);
        const cy = mapY(p.y).toFixed(1);
        const lit = phack && p.cherry;
        return `<circle cx="${cx}" cy="${cy}" r="${lit ? 5.2 : 3.6}" fill="${lit ? "#FF94A2" : "#5889FF"}" fill-opacity="${lit ? 0.95 : 0.8}" stroke="${lit ? "#C80828" : "none"}" stroke-width="1.4" />`;
      }).join("");

      container.innerHTML = `
        <div class="inst-header">
          <h2 class="inst-title">G001 Replicate Eval &amp; Anti-p-Hacking Switch</h2>
          <p class="inst-sub">Toggle between preregistered rigor (<span class="mono enamel-cobalt">+0.10</span>) and simulated p-hacking (<span class="mono enamel-accent">+0.02</span>) across 21 Docker experiments.</p>
        </div>

        <div class="enamel-card">
          <div class="enamel-card-label">
            <span>QUALITY DELTA VS BUILD TOKENS</span>
            <span class="enamel-cobalt">POOLED_SD = 0.0301</span>
          </div>
          <div class="pill-row" style="margin-bottom:0.65rem;">
            <button type="button" class="dark-btn ${!phack ? "is-selected" : ""}" id="evalPreregBtn">Preregistered (+0.10)</button>
            <button type="button" class="dark-btn ${phack ? "is-ruby-selected" : ""}" id="evalPhackBtn">Simulate p-Hacking (+0.02)</button>
          </div>

          <svg class="eval-svg" viewBox="0 0 380 165" role="img" aria-label="G001 scatter plot of eval quality delta versus build tokens">
            <rect x="36" y="${noiseTop.toFixed(1)}" width="320" height="${(noiseBot - noiseTop).toFixed(1)}" fill="rgba(88, 137, 255, 0.11)" />
            <line x1="36" y1="${mapY(0).toFixed(1)}" x2="356" y2="${mapY(0).toFixed(1)}" stroke="#2A3242" stroke-dasharray="3 3" />
            <line x1="36" y1="${threshY.toFixed(1)}" x2="356" y2="${threshY.toFixed(1)}" stroke="${phack ? "#FF94A2" : "#5889FF"}" stroke-width="1.5" stroke-dasharray="5 3" />
            <text x="42" y="${(threshY - 5).toFixed(1)}" fill="${phack ? "#FF94A2" : "#9099AD"}" font-family="Azeret Mono, monospace" font-size="8.5">${phack ? "MOVED THRESHOLD (+0.02 · CHERRY-PICK)" : "PREREGISTERED GATE (+0.10)"}</text>
            <text x="234" y="${(noiseBot + 11).toFixed(1)}" fill="#9099AD" font-family="Azeret Mono, monospace" font-size="8">+/-0.0301 REPLICATE NOISE</text>
            ${circles}
            <text x="36" y="158" fill="#9099AD" font-family="Azeret Mono, monospace" font-size="8">40k tok</text>
            <text x="318" y="158" fill="#9099AD" font-family="Azeret Mono, monospace" font-size="8">220k tok</text>
          </svg>

          <div class="verdict-bar">
            ${!phack
              ? `<span class="verdict-ok"><span class="signal-jewel"></span>MEAN DELTA +0.018 &lt; +0.10 · HONEST NULL RETAINED</span>`
              : `<span class="verdict-fail">FAKE "+0.072 WIN" FABRICATED INSIDE NOISE FLOOR</span>`}
          </div>
        </div>
      `;

      document.getElementById("evalPreregBtn").addEventListener("click", () => {
        state.evals.phack = false;
        AudioEngine.chime();
        renderEvalsInstrument(container);
        SilkWave.updateTarget();
      });
      document.getElementById("evalPhackBtn").addEventListener("click", () => {
        state.evals.phack = true;
        AudioEngine.recoilThud();
        renderEvalsInstrument(container);
        SilkWave.updateTarget();
      });
    }

    function hashIndices(str, k = 7, m = 64) {
      const res = [];
      let h1 = 2166136261;
      let h2 = 5381;
      for (let i = 0; i < str.length; i++) {
        h1 ^= str.charCodeAt(i);
        h1 = Math.imul(h1, 16777619);
        h2 = ((h2 << 5) + h2) + str.charCodeAt(i);
      }
      for (let j = 0; j < k; j++) {
        res.push(Math.abs((h1 + j * h2 + j * j * 13) % m));
      }
      return res;
    }

    function renderGtmInstrument(container) {
      const s = state.gtm;
      const catalog = ["Kubota SVL75", "Cat 299D3", "Bobcat T770", "John Deere 333G"];
      const bitset = new Set();
      catalog.forEach((item) => hashIndices(item).forEach((b) => bitset.add(b)));

      const probeIdx = hashIndices(s.probe);
      const hits = probeIdx.filter((b) => bitset.has(b));
      const allHit = hits.length === probeIdx.length;
      const probeSet = new Set(probeIdx);

      let bitsHtml = "";
      for (let i = 0; i < 64; i++) {
        let cls = "bloom-bit";
        if (probeSet.has(i)) cls += bitset.has(i) ? " bit-hit" : " bit-miss";
        else if (bitset.has(i)) cls += " bit-on";
        bitsHtml += `<span class="${cls}" title="Bit ${i}">${bitset.has(i) ? "1" : "0"}</span>`;
      }

      container.innerHTML = `
        <div class="inst-header">
          <h2 class="inst-title">1e-6 FP Bloom Filter &amp; Outbound Velocity</h2>
          <p class="inst-sub">Probe the 7-hash bit register behind the <span class="mono enamel-cobalt">+99% storefront sales lift</span> at $4.25M ARR alongside $0-SaaS GTM delivery.</p>
        </div>

        <div class="enamel-card">
          <div class="enamel-card-label">
            <span>BLOOM BIT-REGISTER PROBE (k = 7 HASHES)</span>
            <span class="enamel-cobalt">TARGET FP 1e-6</span>
          </div>
          <div class="pill-row" style="margin-bottom:0.5rem;">
            ${["Kubota SVL75", "Cat 299D3", "Incompatible"].map((p) => `
              <button type="button" class="dark-btn ${s.probe === p ? "is-ruby-selected" : ""}" data-gtm-probe="${p}">${p}</button>
            `).join("")}
          </div>
          <div class="bloom-grid">${bitsHtml}</div>
          <div class="verdict-bar">
            ${allHit
              ? `<span class="verdict-ok"><span class="signal-jewel"></span>7/7 BITS HIT · CATALOG MATCH (0.04ms)</span>`
              : `<span class="verdict-fail">BIT MISS (${hits.length}/7) · DEFINITE PRUNE IN 0.02ms</span>`}
          </div>
        </div>

        <div class="telemetry-grid">
          <div class="tele-box"><div class="tele-num">132.6 / hr</div><div class="tele-lbl">$0-SaaS Detached Outbound</div></div>
          <div class="tele-box"><div class="tele-num">$4.25M ARR</div><div class="tele-lbl">&gt;100% YoY · Team of 5</div></div>
        </div>
      `;

      container.querySelectorAll("[data-gtm-probe]").forEach((btn) => {
        btn.addEventListener("click", () => {
          s.probe = btn.dataset.gtmProbe;
          if (s.probe === "Incompatible") AudioEngine.recoilThud();
          else AudioEngine.tick();
          renderGtmInstrument(container);
          SilkWave.updateTarget();
        });
      });
    }

    function renderMcpInstrument(container) {
      const s = state.mcpInst;

      function computeMcpMetrics() {
        const kvFactor = s.firstFit ? 0.69 : 1.0;
        const kvGb = s.ctx * s.concurrency * 0.048 * kvFactor;
        const totalVram = Math.min(16.0, 5.4 + kvGb);
        const ttft = Math.round((42 + s.ctx * 5.8 + s.concurrency * 11) * (s.firstFit ? 0.88 : 1.0));
        const itl = (8.4 + s.concurrency * 1.15 * kvFactor).toFixed(1);
        const filledSegs = Math.min(8, Math.max(1, Math.round((totalVram / 16) * 8)));

        let segHtml = "";
        for (let i = 1; i <= 8; i++) {
          let cls = "seg-cell";
          if (i <= filledSegs) cls += i >= 7 ? " seg-ruby" : " seg-cobalt";
          segHtml += `<span class="${cls}"></span>`;
        }
        return { totalVram, ttft, itl, filledSegs, segHtml };
      }

      const initM = computeMcpMetrics();
      container.innerHTML = `
        <div class="inst-header">
          <h2 class="inst-title">RTX 5060 Ti · TRT-LLM Roofline &amp; MCP</h2>
          <p class="inst-sub">Tune context length, batch concurrency, and <span class="mono enamel-cobalt">first_fit (-31% KV)</span> allocation across an 8-segment VRAM/latency gauge.</p>
        </div>

        <div class="enamel-card">
          <div class="enamel-card-label">
            <span id="mcpHeaderSummary">CONTEXT: ${s.ctx}k · CONCURRENCY: ${s.concurrency}</span>
            <button type="button" class="dark-btn ${s.firstFit ? "is-selected" : ""}" style="padding:0.2rem 0.55rem;font-size:0.64rem;" id="mcpFirstFitBtn">first_fit: ${s.firstFit ? "ON (-31% KV)" : "OFF"}</button>
          </div>

          <div style="display:grid;gap:0.5rem;margin-bottom:0.7rem;">
            <div>
              <div class="mono" style="display:flex;justify-content:space-between;font-size:0.64rem;color:var(--mr-dark-slate);">
                <span>Context Window</span><span id="mcpCtxVal">${s.ctx}k</span>
              </div>
              <input type="range" min="2" max="32" step="2" value="${s.ctx}" id="mcpCtxSlider" class="horo-slider" aria-label="Context length in thousands of tokens" />
            </div>
            <div>
              <div class="mono" style="display:flex;justify-content:space-between;font-size:0.64rem;color:var(--mr-dark-slate);">
                <span>Batch Concurrency</span><span id="mcpConcVal">${s.concurrency} reqs</span>
              </div>
              <input type="range" min="1" max="16" step="1" value="${s.concurrency}" id="mcpConcSlider" class="horo-slider" aria-label="Batch concurrency" />
            </div>
          </div>

          <div class="enamel-card-label" style="margin-bottom:0.25rem;">
            <span>8-SEGMENT 16GB GDDR7 PRESSURE</span>
            <span id="mcpVramVal" class="${initM.filledSegs >= 7 ? "enamel-accent" : "enamel-cobalt"}">${initM.totalVram.toFixed(1)} / 16.0 GB</span>
          </div>
          <div class="seg-bar" id="mcpSegBar">${initM.segHtml}</div>

          <div class="telemetry-grid" style="margin-top:0.65rem;">
            <div class="tele-box"><div class="tele-num" id="mcpTtftVal">${initM.ttft} ms</div><div class="tele-lbl">Prefill TTFT</div></div>
            <div class="tele-box"><div class="tele-num" id="mcpItlVal">${initM.itl} ms/tok</div><div class="tele-lbl">Decode ITL</div></div>
          </div>
        </div>

        <div class="mcp-footer-row">
          <span class="mono mcp-hint">16 executable tools live on /mcp</span>
          <button type="button" class="dark-btn btn-ruby" id="openMcpConsoleBtn">Open MCP Console →</button>
        </div>
      `;

      const updateMcpDom = () => {
        const m = computeMcpMetrics();
        const hdr = document.getElementById("mcpHeaderSummary");
        const ffBtn = document.getElementById("mcpFirstFitBtn");
        const ctxVal = document.getElementById("mcpCtxVal");
        const concVal = document.getElementById("mcpConcVal");
        const vramVal = document.getElementById("mcpVramVal");
        const segBar = document.getElementById("mcpSegBar");
        const ttftVal = document.getElementById("mcpTtftVal");
        const itlVal = document.getElementById("mcpItlVal");
        if (hdr) hdr.textContent = `CONTEXT: ${s.ctx}k · CONCURRENCY: ${s.concurrency}`;
        if (ffBtn) {
          ffBtn.classList.toggle("is-selected", s.firstFit);
          ffBtn.textContent = `first_fit: ${s.firstFit ? "ON (-31% KV)" : "OFF"}`;
        }
        if (ctxVal) ctxVal.textContent = `${s.ctx}k`;
        if (concVal) concVal.textContent = `${s.concurrency} reqs`;
        if (vramVal) {
          vramVal.className = m.filledSegs >= 7 ? "enamel-accent" : "enamel-cobalt";
          vramVal.textContent = `${m.totalVram.toFixed(1)} / 16.0 GB`;
        }
        if (segBar) segBar.innerHTML = m.segHtml;
        if (ttftVal) ttftVal.textContent = `${m.ttft} ms`;
        if (itlVal) itlVal.textContent = `${m.itl} ms/tok`;
      };

      document.getElementById("mcpCtxSlider").addEventListener("input", (e) => {
        s.ctx = Number(e.target.value);
        AudioEngine.tick();
        updateMcpDom();
        SilkWave.updateTarget();
      });
      document.getElementById("mcpConcSlider").addEventListener("input", (e) => {
        s.concurrency = Number(e.target.value);
        AudioEngine.tick();
        updateMcpDom();
        SilkWave.updateTarget();
      });
      document.getElementById("mcpFirstFitBtn").addEventListener("click", () => {
        s.firstFit = !s.firstFit;
        AudioEngine.chime();
        updateMcpDom();
        SilkWave.updateTarget();
      });
      document.getElementById("openMcpConsoleBtn").addEventListener("click", () => {
        setInspectorTab("mcp");
        if (mcpConsoles[0]) mcpConsoles[0].selectAndRun("get_profile");
      });
    }

    /* ==================== SELECTION & VIEW CONTROLLERS ==================== */
    function selectNode(nodeId, { pulse = true, switchToProof = true } = {}) {
      if (!NODES[nodeId]) return;
      state.activeNode = nodeId;
      const node = NODES[nodeId];

      dom.nodeEls.forEach((el) => {
        const active = el.dataset.node === nodeId;
        el.classList.toggle("is-active", active);
        el.setAttribute("aria-pressed", String(active));
      });

      dom.inspectorCaliber.textContent = node.caliber;
      dom.inspectorStatus.textContent = node.status;

      if (switchToProof) setInspectorTab("proof", { silent: true });
      renderProofInstrument();
      drawSchematicWires();

      if (pulse) {
        fireSilkFilament(nodeId);
        AudioEngine.tick();
      }
    }

    function selectTrack(trackId) {
      if (!TRACKS[trackId]) return;
      state.track = trackId;
      document.body.dataset.track = trackId;
      const t = TRACKS[trackId];

      dom.routerBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.track === trackId)));
      positionGlider();

      dom.trackEyebrow.textContent = t.eyebrow;
      dom.trackLead.textContent = t.lead;
      animateKpis(trackId);

      const trackSet = new Set(t.nodes);
      if (!prefersReducedMotion()) {
        [1, 2, 3].forEach((lane, idx) => {
          setTimeout(() => {
            dom.nodeEls
              .filter((el) => Number(el.dataset.lane) === lane && trackSet.has(el.dataset.node))
              .forEach((el) => {
                el.classList.remove("wave-energize");
                void el.offsetWidth;
                el.classList.add("wave-energize");
              });
          }, idx * 65);
        });
      }

      selectNode(t.defaultNode, { pulse: true, switchToProof: true });
    }

    function setInspectorTab(tab, { silent = false } = {}) {
      state.inspectorTab = tab;
      const isProof = tab === "proof";
      dom.tabProof.setAttribute("aria-selected", String(isProof));
      dom.tabMcp.setAttribute("aria-selected", String(!isProof));
      dom.panelProof.hidden = !isProof;
      dom.panelMcp.hidden = isProof;

      const target = isProof ? dom.panelProof : dom.panelMcp;
      target.classList.remove("pane-fade");
      void target.offsetWidth;
      target.classList.add("pane-fade");
      if (isProof) SilkWave.updateTarget();
      if (!silent) AudioEngine.tick();
    }

    function setView(view) {
      state.view = view;
      document.body.dataset.view = view;
      const isEditorial = view === "editorial";
      dom.viewToggleBtn.setAttribute("aria-pressed", String(isEditorial));
      dom.viewToggleLabel.textContent = isEditorial ? "Schematic View" : "Editorial View";
      AudioEngine.tick();
      if (!isEditorial) {
        requestAnimationFrame(() => {
          positionGlider();
          drawSchematicWires();
          SilkWave.updateTarget();
        });
      }
    }

    function renderEditorialView() {
      if (!dom.editorialGrid) return;
      dom.editorialGrid.innerHTML = Object.values(NODES).map((n) => `
        <article class="ed-card">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
              <span class="mono" style="font-size:0.66rem;color:var(--mr-cobalt);">${n.caliber}</span>
              <span class="mono" style="font-size:0.66rem;color:var(--mr-slate);">${n.metric}</span>
            </div>
            <h3>${n.title}</h3>
            <p>${n.summary}</p>
          </div>
          <button type="button" class="ed-link-btn" data-ed-jump="${n.id}">Inspect Live Proof →</button>
        </article>
      `).join("");

      dom.editorialGrid.querySelectorAll("[data-ed-jump]").forEach((btn) => {
        btn.addEventListener("click", () => {
          setView("schematic");
          selectNode(btn.dataset.edJump, { pulse: true, switchToProof: true });
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
      });
    }

    dom.routerBtns.forEach((btn) => btn.addEventListener("click", () => selectTrack(btn.dataset.track)));

    dom.nodeEls.forEach((el) => {
      el.addEventListener("mouseenter", () => {
        state.hoveredNode = el.dataset.node;
        drawSchematicWires();
      });
      el.addEventListener("mouseleave", () => {
        state.hoveredNode = null;
        drawSchematicWires();
      });
      el.addEventListener("click", () => {
        selectNode(el.dataset.node, { pulse: true, switchToProof: true });
      });
    });

    dom.tabProof.addEventListener("click", () => setInspectorTab("proof"));
    dom.tabMcp.addEventListener("click", () => setInspectorTab("mcp"));

    dom.viewToggleBtn.addEventListener("click", () => {
      setView(state.view === "schematic" ? "editorial" : "schematic");
    });

    dom.audioToggleBtn.addEventListener("click", () => {
      const on = AudioEngine.toggle();
      dom.audioToggleBtn.setAttribute("aria-pressed", String(on));
      dom.audioToggleLabel.textContent = on ? "Audio: On" : "Audio: Off";
    });

    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => {
        positionGlider();
        drawSchematicWires();
        SilkWave.drawOnce();
      });
      ro.observe(dom.canvas);
      ro.observe(dom.router);
    }
    window.addEventListener("resize", () => {
      positionGlider();
      drawSchematicWires();
      SilkWave.drawOnce();
    });

    initMcpConsoles(() => fireSilkFilament("mcp"));
    renderEditorialView();
    selectNode("ci", { pulse: false, switchToProof: true });
    requestAnimationFrame(() => {
      positionGlider();
      drawSchematicWires();
      SilkWave.drawOnce();
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        positionGlider();
        drawSchematicWires();
        SilkWave.drawOnce();
      });
    }

    homeController = { state, selectNode, selectTrack, setInspectorTab, setView };
  } else {
    initMcpConsoles(null);
  }

  /* ==================== GLOBAL ⌘K COMMAND PALETTE ==================== */
  const cmdDialog = document.getElementById("cmdDialog");
  const cmdInput = document.getElementById("cmdInput");
  const cmdList = document.getElementById("cmdList");
  const cmdOpenBtn = document.getElementById("cmdOpenBtn");

  if (cmdDialog && cmdInput && cmdList) {
    const CMD_ITEMS = [];

    if (homeController) {
      Object.values(NODES).forEach((n) => {
        CMD_ITEMS.push({
          cat: "Caliber",
          title: n.title,
          sub: n.metric,
          run: () => {
            homeController.setView("schematic");
            homeController.selectNode(n.id, { pulse: true, switchToProof: true });
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        });
      });

      [
        { id: "overview", title: "Lens: Overview", sub: "All 7 calibers" },
        { id: "agents", title: "Lens: Agents & Evals", sub: "Loop Harness + G001" },
        { id: "devprod", title: "Lens: DevProd & CI", sub: "Local CI + TLA+" },
        { id: "inference", title: "Lens: Inference & GTM", sub: "TRT-LLM + Bloom" }
      ].forEach((t) => {
        CMD_ITEMS.push({
          cat: "Lens",
          title: t.title,
          sub: t.sub,
          run: () => {
            homeController.setView("schematic");
            homeController.selectTrack(t.id);
          }
        });
      });
    }

    [
      { title: "Role Track: Agents", sub: "/tracks/agents/", href: "/tracks/agents/" },
      { title: "Role Track: FDE", sub: "/tracks/fde/", href: "/tracks/fde/" },
      { title: "Role Track: DevProd", sub: "/tracks/devprod/", href: "/tracks/devprod/" },
      { title: "Role Track: GTM", sub: "/tracks/gtm/", href: "/tracks/gtm/" },
      { title: "Role Track: DevRel", sub: "/tracks/devrel/", href: "/tracks/devrel/" }
    ].forEach((tr) => {
      CMD_ITEMS.push({
        cat: "Track Page",
        title: tr.title,
        sub: tr.sub,
        run: () => { window.location.href = tr.href; }
      });
    });

    [
      { title: "Demo: Inference Roofline Lab", sub: "/demos/inference/", href: "/demos/inference/" },
      { title: "Demo: G001 Eval Lab", sub: "/demos/eval-lab/", href: "/demos/eval-lab/" },
      { title: "Demo: Speculative Merge Train", sub: "/demos/merge-train/", href: "/demos/merge-train/" },
      { title: "Demo: Bloom Fitment Filter", sub: "/work/storefront-fitment-filter/#bloom-demo", href: "/work/storefront-fitment-filter/#bloom-demo" }
    ].forEach((d) => {
      CMD_ITEMS.push({
        cat: "Demo",
        title: d.title,
        sub: d.sub,
        run: () => { window.location.href = d.href; }
      });
    });

    Object.keys(MCP_TOOLS).forEach((tool) => {
      CMD_ITEMS.push({
        cat: "MCP Tool",
        title: `MCP: ${tool}`,
        sub: "Send real POST /mcp JSON-RPC 2.0",
        run: () => {
          if (homeController) {
            homeController.setView("schematic");
            homeController.setInspectorTab("mcp");
            if (mcpConsoles[0]) mcpConsoles[0].selectAndRun(tool);
          } else if (mcpConsoles[0]) {
            mcpConsoles[0].selectAndRun(tool);
          } else {
            window.location.href = "/agents/";
          }
        }
      });
    });

    if (homeController) {
      CMD_ITEMS.push({
        cat: "Action",
        title: "Toggle Editorial View (L)",
        sub: "Spatial Schematic and Linear Monograph",
        run: () => homeController.setView(homeController.state.view === "schematic" ? "editorial" : "schematic")
      });
    }

    CMD_ITEMS.push(
      {
        cat: "Page",
        title: "For AI Agents & MCP Reference",
        sub: "/agents/",
        run: () => { window.location.href = "/agents/"; }
      },
      {
        cat: "Action",
        title: `Copy Email: ${SITE_EMAIL}`,
        sub: "Direct contact",
        run: () => copyWithFeedback(
          SITE_EMAIL,
          document.getElementById("copyEmailBtn"),
          document.getElementById("copyEmailState"),
          "Copy"
        )
      },
      {
        cat: "Action",
        title: "Copy MCP CLI Command",
        sub: MCP_CLI_CMD,
        run: () => copyWithFeedback(
          MCP_CLI_CMD,
          document.getElementById("copyMcpBtn"),
          document.getElementById("copyMcpState"),
          "Copy CLI"
        )
      }
    );

    let cmdFocusedIdx = 0;
    let cmdFiltered = [...CMD_ITEMS];

    function renderCmdList() {
      const q = cmdInput.value.trim().toLowerCase();
      cmdFiltered = CMD_ITEMS.filter((item) =>
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.sub.toLowerCase().includes(q) ||
        item.cat.toLowerCase().includes(q)
      );
      if (cmdFocusedIdx >= cmdFiltered.length) cmdFocusedIdx = 0;

      cmdList.innerHTML = cmdFiltered.length
        ? cmdFiltered.map((item, idx) => `
            <button type="button" class="cmd-item ${idx === cmdFocusedIdx ? "is-focused" : ""}" data-cmd-idx="${idx}" role="option">
              <div>
                <div class="cmd-item-title" style="font-size:0.86rem;font-weight:500;">${escapeHtml(item.title)}</div>
                <div class="mono" style="font-size:0.66rem;color:var(--mr-slate);">${escapeHtml(item.sub)}</div>
              </div>
              <span class="cmd-item-cat">${escapeHtml(item.cat)}</span>
            </button>
          `).join("")
        : `<div class="mono" style="padding:1rem;text-align:center;font-size:0.74rem;color:var(--mr-slate);">No matching caliber, track, or action.</div>`;

      cmdList.querySelectorAll("[data-cmd-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.cmdIdx);
          if (cmdFiltered[idx]) {
            cmdDialog.close();
            cmdFiltered[idx].run();
          }
        });
      });
    }

    function openCmdPalette() {
      cmdInput.value = "";
      cmdFocusedIdx = 0;
      renderCmdList();
      cmdDialog.showModal();
      cmdInput.focus();
    }

    if (cmdOpenBtn) cmdOpenBtn.addEventListener("click", openCmdPalette);

    cmdDialog.addEventListener("click", (e) => {
      if (e.target === cmdDialog) cmdDialog.close();
    });

    cmdInput.addEventListener("input", () => {
      cmdFocusedIdx = 0;
      renderCmdList();
    });

    cmdInput.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        cmdFocusedIdx = (cmdFocusedIdx + 1) % Math.max(1, cmdFiltered.length);
        renderCmdList();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        cmdFocusedIdx = (cmdFocusedIdx - 1 + Math.max(1, cmdFiltered.length)) % Math.max(1, cmdFiltered.length);
        renderCmdList();
      } else if (e.key === "Enter" && cmdFiltered[cmdFocusedIdx]) {
        e.preventDefault();
        cmdDialog.close();
        cmdFiltered[cmdFocusedIdx].run();
      }
    });

    window.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) || "";
      const inField = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (cmdDialog.open) cmdDialog.close();
        else openCmdPalette();
      } else if (homeController && !inField && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === "l") {
        e.preventDefault();
        homeController.setView(homeController.state.view === "schematic" ? "editorial" : "schematic");
      }
    });
  }
})();
