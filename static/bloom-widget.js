(() => {
  "use strict";

  const CATALOG_SIZE = 5000;

  const MACHINES = [
    {
      id: "skid-74",
      name: "Compact Skid Steer (74 HP)",
      mount_type: "Universal Quick-Tach",
      hydraulic_gpm: 22,
      operating_weight_lbs: 7400,
      lift_capacity_lbs: 2400
    },
    {
      id: "ctl-110",
      name: "High-Flow Track Loader (110 HP)",
      mount_type: "Universal Quick-Tach",
      hydraulic_gpm: 38,
      operating_weight_lbs: 11200,
      lift_capacity_lbs: 3800
    },
    {
      id: "mini-ex-35",
      name: "Mini Excavator (3.5 Ton)",
      mount_type: "Pin-On 40mm",
      hydraulic_gpm: 16,
      operating_weight_lbs: 7800,
      lift_capacity_lbs: 1650
    },
    {
      id: "mid-ex-85",
      name: "Mid-Size Excavator (8.5 Ton)",
      mount_type: "Pin-Grabber 50mm",
      hydraulic_gpm: 26,
      operating_weight_lbs: 18800,
      lift_capacity_lbs: 4400
    },
    {
      id: "wheel-74",
      name: "Compact Wheel Loader (74 HP)",
      mount_type: "ISO / Euro Coupler",
      hydraulic_gpm: 24,
      operating_weight_lbs: 11800,
      lift_capacity_lbs: 4600
    }
  ];

  const MOUNT_TYPES = [
    "Universal Quick-Tach",
    "Pin-On 40mm",
    "Pin-Grabber 50mm",
    "ISO / Euro Coupler"
  ];

  const ATTACHMENT_TYPES = [
    { kind: "Heavy-Duty Grapple Bucket", minGpm: 12, maxGpm: 28, weightRange: [680, 1450], loadFactor: 1.55 },
    { kind: "Hydraulic Brush Cutter", minGpm: 16, maxGpm: 34, weightRange: [950, 2100], loadFactor: 1.25 },
    { kind: "High-Flow Forestry Mulcher", minGpm: 30, maxGpm: 46, weightRange: [1950, 3100], loadFactor: 1.15 },
    { kind: "Hydraulic Auger Drive", minGpm: 10, maxGpm: 26, weightRange: [320, 880], loadFactor: 1.2 },
    { kind: "Trenching Bucket", minGpm: 0, maxGpm: 60, weightRange: [260, 1200], loadFactor: 1.65 },
    { kind: "Hydraulic Breaker Hammer", minGpm: 14, maxGpm: 32, weightRange: [540, 1850], loadFactor: 1.18 },
    { kind: "Pallet Fork Frame", minGpm: 0, maxGpm: 60, weightRange: [340, 960], loadFactor: 1.8 },
    { kind: "Soil Conditioner Rake", minGpm: 15, maxGpm: 30, weightRange: [780, 1520], loadFactor: 1.2 }
  ];

  // Deterministic PRNG (Mulberry32) so the 5,000-item catalog is reproducible on every load.
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildCatalog() {
    const rand = mulberry32(20251101);
    const items = new Array(CATALOG_SIZE);
    for (let i = 0; i < CATALOG_SIZE; i++) {
      const tpl = ATTACHMENT_TYPES[Math.floor(rand() * ATTACHMENT_TYPES.length)];
      const mount = MOUNT_TYPES[Math.floor(rand() * MOUNT_TYPES.length)];
      const widthIn = [36, 48, 60, 72, 78, 84][Math.floor(rand() * 6)];
      const weight = Math.round(
        tpl.weightRange[0] + rand() * (tpl.weightRange[1] - tpl.weightRange[0])
      );
      const gpmJitter = tpl.minGpm === 0 ? 0 : Math.round((rand() - 0.5) * 6);
      const minGpm = tpl.minGpm === 0 ? 0 : Math.max(8, tpl.minGpm + gpmJitter);
      const maxGpm = tpl.minGpm === 0 ? 60 : Math.max(minGpm + 8, tpl.maxGpm + gpmJitter);
      const loadedWeight = Math.round(weight * tpl.loadFactor);

      items[i] = {
        idx: i,
        gid: `gid://catalog/Attachment/${100000 + i}`,
        sku: `ATT-${String(10000 + i)}`,
        name: `${widthIn}" ${tpl.kind}`,
        mount_type: mount,
        min_gpm: minGpm,
        max_gpm: maxGpm,
        weight_lbs: weight,
        loaded_weight_lbs: loadedWeight
      };
    }
    return items;
  }

  function evaluatePhysics(machine, item) {
    const connectPass = machine.mount_type === item.mount_type;

    const powerRequired = item.min_gpm > 0;
    const powerPass = !powerRequired || (
      machine.hydraulic_gpm >= item.min_gpm && machine.hydraulic_gpm <= item.max_gpm
    );
    const powerMarginGpm = !powerRequired
      ? machine.hydraulic_gpm
      : Math.min(machine.hydraulic_gpm - item.min_gpm, item.max_gpm - machine.hydraulic_gpm);

    // ROC lift margin: loaded attachment must stay within 90% of machine ROC lift capacity
    // and attachment dead weight must stay under 32% of operating weight.
    const liftLimit = Math.round(machine.lift_capacity_lbs * 0.90);
    const liftMarginLbs = liftLimit - item.loaded_weight_lbs;
    const weightCapLbs = Math.round(machine.operating_weight_lbs * 0.32);
    const liftPass = liftMarginLbs >= 0 && item.weight_lbs <= weightCapLbs;

    return {
      compatible: connectPass && powerPass && liftPass,
      connectPass,
      powerPass,
      powerRequired,
      powerMarginGpm,
      liftPass,
      liftLimit,
      liftMarginLbs,
      weightCapLbs
    };
  }

  // Real 32-bit FNV-1a + Murmur3 finalizer double hashing over ASCII strings.
  function fnv1a32(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  function murmur3_32(str, seed) {
    let h = seed >>> 0;
    for (let i = 0; i < str.length; i++) {
      let k = str.charCodeAt(i);
      k = Math.imul(k, 0xcc9e2d51);
      k = (k << 15) | (k >>> 17);
      k = Math.imul(k, 0x1b873593);
      h ^= k;
      h = (h << 13) | (h >>> 19);
      h = (Math.imul(h, 5) + 0xe6546b64) >>> 0;
    }
    h ^= str.length;
    h ^= h >>> 16;
    h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h >>> 0;
  }

  function createBloomFilter(expectedCount, fpRate) {
    const n = Math.max(1, expectedCount);
    const p = Math.min(0.25, Math.max(1e-7, fpRate));
    const ln2 = Math.LN2;
    const m = Math.max(64, Math.ceil((-n * Math.log(p)) / (ln2 * ln2)));
    const k = Math.max(1, Math.min(28, Math.round((m / n) * ln2)));
    const bits = new Uint8Array(Math.ceil(m / 8));

    function add(key) {
      const h1 = fnv1a32(key);
      const h2 = (murmur3_32(key, 0x9e3779b9) | 1) >>> 0;
      for (let i = 0; i < k; i++) {
        const bit = (h1 + Math.imul(i, h2)) >>> 0;
        const pos = bit % m;
        bits[pos >>> 3] |= 1 << (pos & 7);
      }
    }

    function has(key) {
      const h1 = fnv1a32(key);
      const h2 = (murmur3_32(key, 0x9e3779b9) | 1) >>> 0;
      for (let i = 0; i < k; i++) {
        const bit = (h1 + Math.imul(i, h2)) >>> 0;
        const pos = bit % m;
        if ((bits[pos >>> 3] & (1 << (pos & 7))) === 0) return false;
      }
      return true;
    }

    return { m, k, bytes: bits.length, add, has };
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function injectScopedStyles() {
    if (document.getElementById("bloom-widget-styles")) return;
    const style = document.createElement("style");
    style.id = "bloom-widget-styles";
    style.textContent = `
      #bloom-demo {
        margin: 2rem 0;
        scroll-margin-top: calc(var(--ribbon-h, 60px) + 1.25rem);
        background: var(--mr-dark-bg, #12161D);
        color: var(--mr-dark-ink, #F1F3F8);
        border: 1px solid var(--mr-dark-rule, #2A3242);
        border-radius: 14px;
        padding: clamp(1.1rem, 2.5vw, 1.6rem);
        box-shadow: 0 24px 60px -24px rgba(18, 22, 29, 0.42), 0 2px 8px rgba(18, 22, 29, 0.18);
      }
      #bloom-demo h3, #bloom-demo h4 {
        font-style: normal !important;
        color: var(--mr-dark-ink, #F1F3F8);
        margin: 0;
      }
      .bw-head {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: flex-start;
        gap: 0.75rem;
        padding-bottom: 0.95rem;
        margin-bottom: 1rem;
        border-bottom: 1px solid var(--mr-dark-rule, #2A3242);
      }
      .bw-kicker {
        font-family: var(--mr-font-mono, monospace);
        font-size: 0.68rem;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--mr-cobalt-spark, #5889FF);
        margin-bottom: 0.25rem;
      }
      .bw-badge {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        font-family: var(--mr-font-mono, monospace);
        font-size: 0.68rem;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--mr-dark-slate, #9099AD);
        background: var(--mr-dark-surface, #1A202B);
        border: 1px solid var(--mr-dark-rule, #2A3242);
        border-radius: 999px;
        padding: 0.28rem 0.68rem;
      }
      .bw-controls {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        gap: 0.85rem;
        margin-bottom: 1rem;
      }
      .bw-card {
        background: var(--mr-dark-surface, #1A202B);
        border: 1px solid var(--mr-dark-rule, #2A3242);
        border-radius: 10px;
        padding: 0.8rem 0.95rem;
      }
      .bw-label {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 0.5rem;
        font-family: var(--mr-font-mono, monospace);
        font-size: 0.66rem;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        color: var(--mr-dark-slate, #9099AD);
        margin-bottom: 0.45rem;
      }
      .bw-label > .mono,
      .bw-label > span:last-child {
        white-space: nowrap;
        flex-shrink: 0;
      }
      .bw-select {
        width: 100%;
        min-height: 44px;
        background: #12161D;
        color: var(--mr-dark-ink, #F1F3F8);
        border: 1px solid var(--mr-dark-rule, #2A3242);
        border-radius: 8px;
        padding: 0.45rem 0.65rem;
        font-size: 0.86rem;
        cursor: pointer;
      }
      .bw-range {
        width: 100%;
        min-height: 44px;
        accent-color: var(--mr-scarlet, #C80828);
        cursor: pointer;
      }
      .bw-probe-card {
        margin-bottom: 1rem;
      }
      .bw-probe-row {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        align-items: center;
      }
      .bw-probe-input {
        flex: 1 1 220px;
        min-height: 44px;
        background: #12161D;
        color: var(--mr-dark-ink, #F1F3F8);
        border: 1px solid var(--mr-dark-rule, #2A3242);
        border-radius: 8px;
        padding: 0.45rem 0.7rem;
        font-family: var(--mr-font-mono, monospace);
        font-size: 0.82rem;
      }
      .bw-probe-input::placeholder {
        color: var(--mr-dark-slate, #9099AD);
      }
      .bw-probe-btn {
        appearance: none;
        min-height: 44px;
        padding: 0.42rem 0.78rem;
        border-radius: 8px;
        border: 1px solid var(--mr-dark-rule, #2A3242);
        background: #12161D;
        color: var(--mr-dark-ink, #F1F3F8);
        font-family: var(--mr-font-mono, monospace);
        font-size: 0.74rem;
        cursor: pointer;
        white-space: nowrap;
        transition: border-color 160ms ease, background-color 160ms ease;
      }
      .bw-probe-btn:hover {
        border-color: var(--mr-cobalt-spark, #5889FF);
        background: rgba(88, 137, 255, 0.14);
      }
      .bw-probe-result {
        margin-top: 0.65rem;
        padding: 0.6rem 0.78rem;
        border-radius: 8px;
        background: #0D1016;
        border: 1px solid var(--mr-dark-rule, #2A3242);
        font-family: var(--mr-font-mono, monospace);
        font-size: 0.75rem;
        line-height: 1.5;
        color: var(--mr-dark-ink, #F1F3F8);
      }
      .bw-probe-result.is-hit {
        border-color: rgba(88, 137, 255, 0.55);
      }
      .bw-probe-result.is-miss {
        border-color: rgba(255, 148, 162, 0.45);
      }
      .bw-specs {
        margin-top: 0.5rem;
        font-family: var(--mr-font-mono, monospace);
        font-size: 0.72rem;
        color: var(--mr-dark-slate, #9099AD);
        font-variant-numeric: tabular-nums lining-nums;
      }
      .bw-kpis {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(145px, 1fr));
        gap: 0.65rem;
        margin-bottom: 1rem;
      }
      .bw-kpi {
        background: var(--mr-dark-surface, #1A202B);
        border: 1px solid var(--mr-dark-rule, #2A3242);
        border-radius: 10px;
        padding: 0.7rem 0.85rem;
      }
      .bw-kpi-num {
        font-family: var(--mr-font-mono, monospace);
        font-size: 1.08rem;
        font-weight: 500;
        color: var(--mr-dark-ink, #F1F3F8);
        font-variant-numeric: tabular-nums lining-nums;
      }
      .bw-kpi-num.is-cobalt { color: var(--mr-cobalt-spark, #5889FF); }
      .bw-kpi-num.is-scarlet { color: var(--mr-dark-scarlet-text, #FF94A2); }
      .bw-kpi-sub {
        margin-top: 0.18rem;
        font-size: 0.72rem;
        color: var(--mr-dark-slate, #9099AD);
      }
      .bw-physics-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(270px, 1fr));
        gap: 0.85rem;
      }
      #bloom-demo .bw-table {
        display: table;
        width: 100%;
        margin: 0;
        border-collapse: collapse;
        font-size: 0.78rem;
        font-variant-numeric: tabular-nums lining-nums;
      }
      #bloom-demo .bw-table th,
      #bloom-demo .bw-table td {
        padding: 0.52rem 0.5rem;
        border-bottom: 1px solid var(--mr-dark-rule, #2A3242);
        text-align: left;
      }
      #bloom-demo .bw-table th {
        background: #12161D;
        font-family: var(--mr-font-mono, monospace);
        font-size: 0.64rem;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--mr-dark-slate, #9099AD);
      }
      .bw-table tbody tr { cursor: pointer; }
      .bw-table tbody tr:hover { background: rgba(241, 243, 248, 0.05); }
      .bw-table tbody tr.is-active { background: rgba(88, 137, 255, 0.15); }
      .bw-tag {
        display: inline-block;
        font-family: var(--mr-font-mono, monospace);
        font-size: 0.64rem;
        text-transform: uppercase;
        padding: 0.15rem 0.42rem;
        border-radius: 5px;
      }
      .bw-tag-fit { background: rgba(88, 137, 255, 0.2); color: var(--mr-cobalt-spark, #5889FF); }
      .bw-tag-fp { background: var(--mr-scarlet, #C80828); color: var(--mr-dark-ink, #F1F3F8); }
      .bw-tag-no { background: rgba(255, 148, 162, 0.16); color: var(--mr-dark-scarlet-text, #FF94A2); }
      .bw-margin-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0.52rem 0;
        border-bottom: 1px solid var(--mr-dark-rule, #2A3242);
        font-size: 0.82rem;
      }
      .bw-margin-row:last-child { border-bottom: 0; }
    `;
    document.head.appendChild(style);
  }

  function initWidget() {
    const mount = document.getElementById("bloom-demo");
    if (!mount) return;
    injectScopedStyles();

    const catalog = buildCatalog();
    const state = {
      machineId: MACHINES[0].id,
      fpExp: -6.0, // 1e-6 default
      selectedIdx: 0,
      probeQuery: ""
    };

    // Build persistent interactive shell once so sliders and inputs stay live while dragging/typing.
    mount.innerHTML = `
      <div class="bw-head">
        <div>
          <div class="bw-kicker">Interactive In-Browser Verification · 5,000-Item Catalog</div>
          <h3 style="font-family:var(--mr-font-display, serif);font-size:1.45rem;">Live Bloom-Filter &amp; Physics-Margin Bench</h3>
        </div>
        <span class="bw-badge"><span class="signal-jewel" aria-hidden="true"></span> LIVE BITWISE UINT8ARRAY FILTER</span>
      </div>

      <div class="bw-controls">
        <div class="bw-card">
          <div class="bw-label"><span>Host Machine</span><span class="mono" id="bwMountType"></span></div>
          <select class="bw-select" id="bwMachineSelect" aria-label="Choose host machine">
            ${MACHINES.map((m) => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join("")}
          </select>
          <div class="bw-specs" id="bwMachineSpecs"></div>
        </div>

        <div class="bw-card">
          <div class="bw-label">
            <span>Target False-Positive Rate (p)</span>
            <span class="mono" id="bwFpReadout" style="color:var(--mr-dark-ink)"></span>
          </div>
          <input type="range" class="bw-range" id="bwFpSlider" min="-6" max="-1" step="0.25" value="${state.fpExp}" aria-label="Bloom filter false positive rate exponent">
          <div class="bw-specs" id="bwFpSpecs"></div>
        </div>
      </div>

      <div class="bw-card bw-probe-card">
        <div class="bw-label">
          <span>Direct Bloom Bit-Register Probe (SKU, Name, or Arbitrary GID)</span>
          <span class="mono" id="bwProbeStatus">READY</span>
        </div>
        <div class="bw-probe-row">
          <input type="text" class="bw-probe-input" id="bwProbeInput" placeholder="Probe SKU (e.g. ATT-10017), attachment name, or unknown key..." aria-label="Probe SKU or attachment key in Bloom filter">
          <button type="button" class="bw-probe-btn" id="bwPresetFit">Probe Fit</button>
          <button type="button" class="bw-probe-btn" id="bwPresetReject">Probe Reject</button>
          <button type="button" class="bw-probe-btn" id="bwPresetMiss">Probe Unknown</button>
        </div>
        <div class="bw-probe-result" id="bwProbeResult"></div>
      </div>

      <div class="bw-kpis" id="bwKpis"></div>
      <div class="bw-physics-grid" id="bwPhysicsGrid"></div>
    `;

    const machineSelect = document.getElementById("bwMachineSelect");
    const fpSlider = document.getElementById("bwFpSlider");
    const probeInput = document.getElementById("bwProbeInput");
    let latestFitSku = "ATT-10017";
    let latestRejectSku = "ATT-10000";

    machineSelect.addEventListener("change", (ev) => {
      state.machineId = ev.target.value;
      runEvaluation();
    });

    fpSlider.addEventListener("input", (ev) => {
      state.fpExp = parseFloat(ev.target.value);
      runEvaluation();
    });

    probeInput.addEventListener("input", (ev) => {
      state.probeQuery = ev.target.value;
      runEvaluation();
    });

    document.getElementById("bwPresetFit").addEventListener("click", () => {
      state.probeQuery = latestFitSku;
      probeInput.value = latestFitSku;
      runEvaluation();
    });

    document.getElementById("bwPresetReject").addEventListener("click", () => {
      state.probeQuery = latestRejectSku;
      probeInput.value = latestRejectSku;
      runEvaluation();
    });

    document.getElementById("bwPresetMiss").addEventListener("click", () => {
      state.probeQuery = "ATT-99999-UNKNOWN";
      probeInput.value = state.probeQuery;
      runEvaluation();
    });

    function runEvaluation() {
      const machine = MACHINES.find((m) => m.id === state.machineId) || MACHINES[0];
      const fpRate = Math.pow(10, state.fpExp);

      const exactSet = new Set();
      const physicsByIdx = new Array(CATALOG_SIZE);
      for (let i = 0; i < CATALOG_SIZE; i++) {
        const res = evaluatePhysics(machine, catalog[i]);
        physicsByIdx[i] = res;
        if (res.compatible) exactSet.add(i);
      }

      const bloom = createBloomFilter(exactSet.size, fpRate);
      exactSet.forEach((idx) => bloom.add(catalog[idx].gid));

      // Timed bitwise Bloom filter pass over all 5,000 items.
      const t0 = performance.now();
      let bloomHits = 0;
      const falsePositives = [];
      for (let i = 0; i < CATALOG_SIZE; i++) {
        const hit = bloom.has(catalog[i].gid);
        if (hit) {
          bloomHits++;
          if (!exactSet.has(i)) {
            falsePositives.push(i);
          }
        }
      }
      const filterMs = performance.now() - t0;

      // Production metafield sizing for 5,000 machine configs per product.
      const prodBits = Math.ceil((-5000 * Math.log(fpRate)) / (Math.LN2 * Math.LN2));
      const prodBytes = Math.ceil(prodBits / 8);

      // Build curated inspection sample: 2 exact matches, up to 2 false positives (if any), and 3 physics failures.
      const sampleRows = [];
      let addedFit = 0;
      let addedConnectFail = 0;
      let addedPowerFail = 0;
      let addedLiftFail = 0;

      for (let i = 0; i < falsePositives.length && sampleRows.length < 2; i++) {
        sampleRows.push({ item: catalog[falsePositives[i]], phys: physicsByIdx[falsePositives[i]], status: "false_positive" });
      }
      for (let i = 0; i < CATALOG_SIZE; i++) {
        const p = physicsByIdx[i];
        if (p.compatible && addedFit < 2) {
          sampleRows.push({ item: catalog[i], phys: p, status: "fit" });
          addedFit++;
        } else if (!p.connectPass && addedConnectFail < 1) {
          sampleRows.push({ item: catalog[i], phys: p, status: "reject_connect" });
          addedConnectFail++;
        } else if (p.connectPass && !p.powerPass && addedPowerFail < 1) {
          sampleRows.push({ item: catalog[i], phys: p, status: "reject_power" });
          addedPowerFail++;
        } else if (p.connectPass && p.powerPass && !p.liftPass && addedLiftFail < 1) {
          sampleRows.push({ item: catalog[i], phys: p, status: "reject_lift" });
          addedLiftFail++;
        }
        if (addedFit >= 2 && addedConnectFail >= 1 && addedPowerFail >= 1 && addedLiftFail >= 1) break;
      }

      const firstFitRow = sampleRows.find((r) => r.status === "fit");
      const firstRejectRow = sampleRows.find((r) => r.status !== "fit" && r.status !== "false_positive");
      if (firstFitRow) latestFitSku = firstFitRow.item.sku;
      if (firstRejectRow) latestRejectSku = firstRejectRow.item.sku;

      if (!sampleRows.some((r) => r.item.idx === state.selectedIdx) && sampleRows.length > 0) {
        state.selectedIdx = sampleRows[0].item.idx;
      }

      // Live direct probe across catalog + arbitrary GID/key
      const q = (state.probeQuery || "").trim();
      const probeStatusEl = document.getElementById("bwProbeStatus");
      const probeResultEl = document.getElementById("bwProbeResult");
      if (!q) {
        const defaultItem = sampleRows[0].item;
        const defaultHit = bloom.has(defaultItem.gid);
        probeStatusEl.textContent = defaultHit ? "BLOOM HIT" : "DEFINITE MISS";
        probeResultEl.className = `bw-probe-result ${defaultHit ? "is-hit" : "is-miss"}`;
        probeResultEl.innerHTML = `Type a SKU (e.g. <strong>${esc(latestFitSku)}</strong> or <strong>${esc(latestRejectSku)}</strong>), attachment keyword, or click a preset above to probe all ${bloom.k} hash bit positions live.`;
      } else {
        const ql = q.toLowerCase();
        const matchedItem =
          catalog.find((it) => it.sku.toLowerCase() === ql || it.gid.toLowerCase() === ql) ||
          catalog.find((it) => it.sku.toLowerCase().includes(ql) || it.name.toLowerCase().includes(ql));
        const probeKey = matchedItem ? matchedItem.gid : q;
        const hit = bloom.has(probeKey);
        if (matchedItem) {
          state.selectedIdx = matchedItem.idx;
          if (!sampleRows.some((r) => r.item.idx === matchedItem.idx)) {
            const mp = physicsByIdx[matchedItem.idx];
            sampleRows.unshift({
              item: matchedItem,
              phys: mp,
              status: mp.compatible ? "fit" : (hit ? "false_positive" : "reject_probe")
            });
          }
          const mp = physicsByIdx[matchedItem.idx];
          const verdict = mp.compatible
            ? `BLOOM HIT (${bloom.k}/${bloom.k} bits) -> EXACT FIT`
            : hit
              ? `BLOOM FALSE POSITIVE (${bloom.k}/${bloom.k} bits) -> PHYSICS REJECT`
              : `BLOOM DEFINITE MISS (0-bit prune) -> PHYSICS REJECT`;
          probeStatusEl.textContent = mp.compatible ? "BLOOM HIT · FIT" : (hit ? "BLOOM FP" : "DEFINITE MISS");
          probeResultEl.className = `bw-probe-result ${mp.compatible ? "is-hit" : "is-miss"}`;
          probeResultEl.innerHTML = `<span style="color:${mp.compatible ? "var(--mr-cobalt-spark)" : "var(--mr-dark-scarlet-text)"}">${esc(verdict)}</span> · Key <code>${esc(matchedItem.sku)}</code> (${esc(matchedItem.name)}) hashed across m=${bloom.m.toLocaleString()} bits, k=${bloom.k}.`;
        } else {
          probeStatusEl.textContent = hit ? "BLOOM FP" : "DEFINITE MISS";
          probeResultEl.className = `bw-probe-result ${hit ? "is-hit" : "is-miss"}`;
          probeResultEl.innerHTML = `<span style="color:${hit ? "var(--mr-dark-scarlet-text)" : "var(--mr-cobalt-spark)"}">${hit ? "BLOOM FALSE POSITIVE ON UNKNOWN KEY" : "DEFINITE MISS · PRUNED AT 0-BIT"}</span> · Key <code>${esc(probeKey)}</code> not in 5,000-item catalog (k=${bloom.k} probes).`;
        }
      }

      const selectedRow = sampleRows.find((r) => r.item.idx === state.selectedIdx) || sampleRows[0];
      const measuredFpPct = ((falsePositives.length / Math.max(1, CATALOG_SIZE - exactSet.size)) * 100);

      document.getElementById("bwMountType").textContent = machine.mount_type;
      document.getElementById("bwMachineSpecs").textContent =
        `Flow: ${machine.hydraulic_gpm} GPM · Weight: ${machine.operating_weight_lbs.toLocaleString()} lbs · ROC Lift: ${machine.lift_capacity_lbs.toLocaleString()} lbs`;
      document.getElementById("bwFpReadout").textContent =
        `1e${state.fpExp.toFixed(1)} (${fpRate >= 0.001 ? `${(fpRate * 100).toFixed(2)}%` : fpRate.toExponential(1)})`;
      document.getElementById("bwFpSpecs").textContent =
        `Active filter: m = ${bloom.m.toLocaleString()} bits (${(bloom.bytes / 1024).toFixed(2)} KB), k = ${bloom.k} hashes · At 5,000 configs/SKU: ${(prodBytes / 1024).toFixed(2)} KB`;

      document.getElementById("bwKpis").innerHTML = `
        <div class="bw-kpi">
          <div class="bw-label">5,000-Item Filter Time</div>
          <div class="bw-kpi-num is-cobalt">${filterMs < 0.05 ? "<0.05" : filterMs.toFixed(2)} ms</div>
          <div class="bw-kpi-sub">FNV-1a + Murmur3 double-hash</div>
        </div>
        <div class="bw-kpi">
          <div class="bw-label">Exact Physics Matches</div>
          <div class="bw-kpi-num">${exactSet.size} / ${CATALOG_SIZE.toLocaleString()}</div>
          <div class="bw-kpi-sub">False negatives: 0 (guaranteed)</div>
        </div>
        <div class="bw-kpi">
          <div class="bw-label">Measured False Positives</div>
          <div class="bw-kpi-num ${falsePositives.length > 0 ? "is-scarlet" : "is-cobalt"}">${falsePositives.length}</div>
          <div class="bw-kpi-sub">${measuredFpPct.toFixed(3)}% of incompatible SKUs (${bloomHits} Bloom hits)</div>
        </div>
        <div class="bw-kpi">
          <div class="bw-label">Bitset Size (m / k)</div>
          <div class="bw-kpi-num">${(bloom.bytes / 1024).toFixed(2)} KB</div>
          <div class="bw-kpi-sub">k = ${bloom.k} hash probes per SKU</div>
        </div>
      `;

      document.getElementById("bwPhysicsGrid").innerHTML = `
        <div class="bw-card">
          <div class="bw-label">
            <span>Catalog Sample (Click to inspect physics)</span>
            <span>${falsePositives.length > 0 ? "FP leak visible" : "Zero FP leaks"}</span>
          </div>
          <table class="bw-table" id="bwSampleTable">
            <thead>
              <tr><th>SKU / Attachment</th><th>Verdict</th></tr>
            </thead>
            <tbody>
              ${sampleRows.map((row) => {
                const tagCls = row.status === "fit"
                  ? "bw-tag-fit"
                  : row.status === "false_positive"
                    ? "bw-tag-fp"
                    : "bw-tag-no";
                const tagTxt = row.status === "fit"
                  ? "FIT"
                  : row.status === "false_positive"
                    ? "BLOOM FP"
                    : "REJECT";
                return `<tr data-item-idx="${row.item.idx}" class="${row.item.idx === selectedRow.item.idx ? "is-active" : ""}">
                  <td><span class="mono" style="color:var(--mr-dark-slate)">${esc(row.item.sku)}</span> ${esc(row.item.name)}</td>
                  <td><span class="bw-tag ${tagCls}">${tagTxt}</span></td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>

        <div class="bw-card">
          <div class="bw-label">
            <span>Connect / Power / Lift Physics Margin</span>
            <span class="mono">${esc(selectedRow.item.sku)}</span>
          </div>
          <h4 style="font-size:0.98rem;margin-bottom:0.55rem;">${esc(selectedRow.item.name)}</h4>
          <div class="bw-margin-row">
            <span><strong>Connect</strong> (Coupler Interface)</span>
            <span class="mono" style="color:${selectedRow.phys.connectPass ? "var(--mr-cobalt-spark)" : "var(--mr-dark-scarlet-text)"}">
              ${selectedRow.phys.connectPass ? "MATCH" : "MISMATCH"} (${esc(selectedRow.item.mount_type)})
            </span>
          </div>
          <div class="bw-margin-row">
            <span><strong>Power</strong> (Hydraulic Flow Envelope)</span>
            <span class="mono" style="color:${selectedRow.phys.powerPass ? "var(--mr-cobalt-spark)" : "var(--mr-dark-scarlet-text)"}">
              ${selectedRow.phys.powerRequired
                ? `${selectedRow.item.min_gpm}-${selectedRow.item.max_gpm} GPM (margin ${selectedRow.phys.powerMarginGpm >= 0 ? "+" : ""}${selectedRow.phys.powerMarginGpm} GPM)`
                : "PASSIVE (0 GPM needed)"}
            </span>
          </div>
          <div class="bw-margin-row">
            <span><strong>Lift</strong> (90% ROC Safety Margin)</span>
            <span class="mono" style="color:${selectedRow.phys.liftPass ? "var(--mr-cobalt-spark)" : "var(--mr-dark-scarlet-text)"}">
              ${selectedRow.item.loaded_weight_lbs.toLocaleString()} / ${selectedRow.phys.liftLimit.toLocaleString()} lbs (${selectedRow.phys.liftMarginLbs >= 0 ? "+" : ""}${selectedRow.phys.liftMarginLbs.toLocaleString()} lbs)
            </span>
          </div>
          <p style="margin:0.65rem 0 0;font-size:0.78rem;color:var(--mr-dark-slate);line-height:1.48;">
            ${selectedRow.status === "false_positive"
              ? "Bloom filter returned TRUE at this loose FP rate, but exact physics rejects the attachment. Lowering target p toward 1e-6 eliminates false positives."
              : selectedRow.phys.compatible
                ? "Passes all three physics constraints (Connect, Power, Lift) and hashes into this product's storefront Bloom filter."
                : "Excluded from the product's Bloom filter because one or more physical constraints failed."}
          </p>
        </div>
      `;

      mount.querySelectorAll("#bwSampleTable tbody tr").forEach((tr) => {
        tr.addEventListener("click", () => {
          const idx = parseInt(tr.getAttribute("data-item-idx"), 10);
          if (!Number.isNaN(idx)) {
            state.selectedIdx = idx;
            runEvaluation();
          }
        });
      });
    }

    runEvaluation();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initWidget);
  } else {
    initWidget();
  }
})();
