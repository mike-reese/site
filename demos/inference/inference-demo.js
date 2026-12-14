(() => {
  "use strict";

  const OWNER_COLORS = {
    network: "#5889FF",
    http: "#9099AD",
    queue: "#FF94A2",
    prefill: "#C80828",
    decode: "#3B6CE8"
  };

  const state = {
    data: null,
    activeRep: "i02a",
    i02aTimeMs: 35.564,
    i02aPlaying: false,
    i02aSelectedSeg: 3,
    i02cRunKey: "measured",
    i02cTimeMs: 1450.0,
    i02cPlaying: false,
    rafId: null,
    lastFrameTs: 0
  };

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtMs(v, digits = 3) {
    return `${Number(v).toFixed(digits)} ms`;
  }

  function syncIframeHeight(frame) {
    if (!frame || frame.closest("[hidden]")) return;
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.body) return;
      const innerFrame = doc.getElementById("codex-visualization");
      const innerStyledH = innerFrame ? parseFloat(innerFrame.style.height) : 0;
      const measured = Math.max(
        Number.isFinite(innerStyledH) && innerStyledH > 0 ? innerStyledH + 40 : 0,
        doc.documentElement ? doc.documentElement.scrollHeight : 0,
        doc.body.scrollHeight || 0
      );
      if (measured > 300) {
        frame.style.height = `${Math.ceil(measured)}px`;
      }
    } catch (_err) {
      // Cross-origin fallback: keep CSS default height.
    }
  }

  function attachIframeAutoResize(frame) {
    if (!frame || frame.dataset.autoResizeBound === "1") return;
    frame.dataset.autoResizeBound = "1";
    frame.addEventListener("load", () => {
      syncIframeHeight(frame);
      try {
        const doc = frame.contentDocument;
        if (!doc) return;
        const innerFrame = doc.getElementById("codex-visualization");
        if (innerFrame && window.MutationObserver) {
          const mo = new MutationObserver(() => syncIframeHeight(frame));
          mo.observe(innerFrame, { attributes: true, attributeFilter: ["style"] });
        }
        if (window.ResizeObserver && doc.body) {
          const ro = new ResizeObserver(() => syncIframeHeight(frame));
          ro.observe(doc.body);
          if (innerFrame) ro.observe(innerFrame);
        }
        [150, 500, 1200].forEach((ms) => setTimeout(() => syncIframeHeight(frame), ms));
      } catch (_err) {
        // Ignore if frame is inaccessible.
      }
    });
  }

  function setupTabs() {
    const tabs = Array.from(document.querySelectorAll(".demo-tab[role='tab']"));
    const panels = {
      "tab-traces": document.getElementById("panel-traces"),
      "tab-comparison": document.getElementById("panel-comparison"),
      "tab-economics": document.getElementById("panel-economics")
    };

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        tabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
        Object.entries(panels).forEach(([id, panel]) => {
          const active = id === tab.id;
          panel.hidden = !active;
          if (active) {
            const frame = panel.querySelector("iframe[data-src]");
            if (frame) {
              attachIframeAutoResize(frame);
              if (!frame.getAttribute("src")) {
                frame.setAttribute("src", frame.getAttribute("data-src"));
              } else {
                requestAnimationFrame(() => syncIframeHeight(frame));
              }
            }
          }
        });
      });
    });
  }

  function stopPlayback() {
    state.i02aPlaying = false;
    state.i02cPlaying = false;
    if (state.rafId !== null) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  function findActiveI02aSeg(segments, t) {
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (t >= seg.start_ms && t <= seg.start_ms + seg.ms + 0.001) {
        return i;
      }
    }
    return segments.length - 1;
  }

  function buildI02aSvg(i02a, t) {
    const total = i02a.clocks.client.ttft_ms;
    const width = 920;
    const height = 225;
    const padL = 138;
    const padR = 36;
    const trackW = width - padL - padR;
    const xOf = (ms) => padL + (Math.max(0, Math.min(total, ms)) / total) * trackW;

    const segs = i02a.ttft_segments;
    const tracks = [
      { label: "Client clock", y: 36 },
      { label: "Wire (pcap)", y: 92 },
      { label: "Engine clock", y: 148 }
    ];

    const ticks = [0, 5, 10, 15, 20, 25, 30, 35.564];
    const gridLines = ticks.map((ms, idx) => {
      const x = xOf(ms);
      const isLast = idx === ticks.length - 1;
      const anchor = isLast ? "end" : "middle";
      const labelX = isLast ? x + 16 : x;
      return `<line x1="${x.toFixed(1)}" y1="22" x2="${x.toFixed(1)}" y2="188" stroke="#2A3242" stroke-dasharray="2 4" stroke-width="1"/>
              <text x="${labelX.toFixed(1)}" y="206" fill="#9099AD" font-family="Azeret Mono, monospace" font-size="11" text-anchor="${anchor}">${ms === 35.564 ? "35.56 ms" : `${ms} ms`}</text>`;
    }).join("");

    const trackBg = tracks.map((tr) => `
      <text x="${padL - 12}" y="${tr.y + 18}" fill="#F1F3F8" font-family="Azeret Mono, monospace" font-size="11.5" text-anchor="end">${esc(tr.label)}</text>
      <rect x="${padL}" y="${tr.y}" width="${trackW}" height="28" rx="5" fill="#1A202B" stroke="#2A3242" stroke-width="1"/>
    `).join("");

    const segRects = segs.map((seg, idx) => {
      const x1 = xOf(seg.start_ms);
      const x2 = xOf(seg.start_ms + seg.ms);
      const w = Math.max(4, x2 - x1);
      let y = 148;
      if (seg.clocks.includes("client") && !seg.clocks.includes("engine")) y = 36;
      if (seg.clocks === "pcap -> engine" || seg.clocks === "engine -> pcap") y = 92;
      const fill = OWNER_COLORS[seg.owner] || "#5889FF";
      const active = idx === state.i02aSelectedSeg;
      return `<g class="seg-hit" data-seg-idx="${idx}" style="cursor:pointer">
        <rect x="${x1.toFixed(1)}" y="${y + 3}" width="${w.toFixed(1)}" height="22" rx="4" fill="${fill}" fill-opacity="${active ? "1" : "0.78"}" stroke="${active ? "#F1F3F8" : "none"}" stroke-width="${active ? "1.5" : "0"}"/>
        ${w > 48 ? `<text x="${(x1 + w / 2).toFixed(1)}" y="${y + 18}" fill="#F1F3F8" font-family="Azeret Mono, monospace" font-size="10.5" text-anchor="middle">${seg.ms.toFixed(2)} ms</text>` : ""}
      </g>`;
    }).join("");

    const hazardMarkers = [
      { ms: i02a.clocks.wire.headers_ms, y: 92, label: "Wire headers 4.46 ms", color: "#FF94A2" },
      { ms: i02a.clocks.client.headers_ms, y: 36, label: "Client headers 4.86 ms", color: "#FF94A2" },
      { ms: i02a.clocks.client.first_body_read_ms, y: 36, label: "Role frame 34.96 ms", color: "#9099AD" }
    ].map((m) => {
      const x = xOf(m.ms);
      return `<line x1="${x.toFixed(1)}" y1="${m.y - 4}" x2="${x.toFixed(1)}" y2="${m.y + 32}" stroke="${m.color}" stroke-width="1.5" stroke-dasharray="3 2"/>`;
    }).join("");

    const cursorX = xOf(t);

    return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="I02A-L1 three-clock TTFT segment timeline">
      ${gridLines}
      ${trackBg}
      ${segRects}
      ${hazardMarkers}
      <line x1="${cursorX.toFixed(1)}" y1="16" x2="${cursorX.toFixed(1)}" y2="192" stroke="#F46A82" stroke-width="2"/>
      <circle cx="${cursorX.toFixed(1)}" cy="16" r="4" fill="#F46A82"/>
    </svg>`;
  }

  function buildItlSvg(i02a) {
    const itls = i02a.exact_itl_ms;
    const width = 920;
    const height = 152;
    const padL = 46;
    const padR = 16;
    const padT = 26;
    const padB = 26;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;
    const maxVal = 16;
    const mean = i02a.clocks.client.mean_itl_ms;
    const barW = chartW / itls.length;
    const yOf = (v) => padT + chartH - (v / maxVal) * chartH;

    const bars = itls.map((v, idx) => {
      const x = padL + idx * barW + 1;
      const h = (v / maxVal) * chartH;
      const y = padT + chartH - h;
      const isSpike = v > 10;
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(2, barW - 2).toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="${isSpike ? "#FF94A2" : "#5889FF"}">
        <title>Token gap ${idx + 1}: ${v.toFixed(3)} ms</title>
      </rect>`;
    }).join("");

    const meanY = yOf(mean);
    const meanLabel = `Client mean ITL: ${mean.toFixed(3)} ms (Engine: ${i02a.clocks.engine.mean_itl_ms.toFixed(3)} ms)`;
    return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="63 exact inter-token latency bars">
      <line x1="${padL}" y1="${yOf(0)}" x2="${width - padR}" y2="${yOf(0)}" stroke="#2A3242"/>
      <line x1="${padL}" y1="${yOf(5)}" x2="${width - padR}" y2="${yOf(5)}" stroke="#2A3242" stroke-dasharray="2 4"/>
      <line x1="${padL}" y1="${yOf(10)}" x2="${width - padR}" y2="${yOf(10)}" stroke="#2A3242" stroke-dasharray="2 4"/>
      <line x1="${padL}" y1="${yOf(15)}" x2="${width - padR}" y2="${yOf(15)}" stroke="#2A3242" stroke-dasharray="2 4"/>
      <text x="${padL - 8}" y="${yOf(0) + 4}" fill="#9099AD" font-family="Azeret Mono, monospace" font-size="10" text-anchor="end">0</text>
      <text x="${padL - 8}" y="${yOf(5) + 4}" fill="#9099AD" font-family="Azeret Mono, monospace" font-size="10" text-anchor="end">5 ms</text>
      <text x="${padL - 8}" y="${yOf(10) + 4}" fill="#9099AD" font-family="Azeret Mono, monospace" font-size="10" text-anchor="end">10</text>
      <text x="${padL - 8}" y="${yOf(15) + 4}" fill="#9099AD" font-family="Azeret Mono, monospace" font-size="10" text-anchor="end">15</text>
      ${bars}
      <line x1="${padL}" y1="${meanY.toFixed(1)}" x2="${width - padR}" y2="${meanY.toFixed(1)}" stroke="#F46A82" stroke-width="1.5" stroke-dasharray="5 3"/>
      <rect x="${padL + 6}" y="4" width="388" height="18" rx="4" fill="#0D1016" fill-opacity="0.92" stroke="#2A3242" stroke-width="0.8"/>
      <line x1="${padL + 14}" y1="13" x2="${padL + 30}" y2="13" stroke="#F46A82" stroke-width="1.5" stroke-dasharray="4 2"/>
      <text x="${padL + 36}" y="16.5" fill="#FF94A2" font-family="Azeret Mono, monospace" font-size="10">${meanLabel}</text>
      <text x="${padL}" y="${height - 6}" fill="#9099AD" font-family="Azeret Mono, monospace" font-size="10">Token 1 -> 2</text>
      <text x="${width - padR}" y="${height - 6}" fill="#9099AD" font-family="Azeret Mono, monospace" font-size="10" text-anchor="end">Token 63 -> 64 (max gap 14.377 ms at #59)</text>
    </svg>`;
  }

  function renderI02a() {
    const host = document.getElementById("traceStageHost");
    const i02a = state.data.i02a;
    const segs = i02a.ttft_segments;
    const activeSeg = segs[state.i02aSelectedSeg] || segs[0];
    const totalTtft = i02a.clocks.client.ttft_ms;

    host.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:0.75rem;margin-bottom:0.9rem;">
        <div>
          <h2 style="font-family:var(--mr-font-display);font-size:1.55rem;">${esc(i02a.rep_id)}: ${esc(i02a.title)}</h2>
          <p class="mono" style="margin:0.25rem 0 0;font-size:0.75rem;color:var(--mr-dark-slate);">
            Run ${esc(i02a.run_id)} · ${esc(i02a.model)} · Prompt ${i02a.config.prompt_tokens} tok / Output ${i02a.config.completion_tokens} tok · SM ${i02a.config.sm_clock_mhz} MHz
          </p>
        </div>
        <span class="chamber-badge">${esc(i02a.config.pass_checks)}</span>
      </div>

      <div class="kpi-strip">
        <div class="kpi-box">
          <div class="kpi-label">Client TTFT</div>
          <div class="kpi-num is-scarlet">${fmtMs(i02a.clocks.client.ttft_ms)}</div>
          <div class="kpi-sub">Wire ${fmtMs(i02a.clocks.wire.ttft_ms)} · Engine ${fmtMs(i02a.clocks.engine.ttft_ms)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">GPU Prefill Share</div>
          <div class="kpi-num">${fmtMs(i02a.clocks.engine.prefill_ms)}</div>
          <div class="kpi-sub">76.8% of client TTFT (${i02a.efficiency.prefill_achieved_tflops.toFixed(2)} TFLOP/s)</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">Mean ITL (63 gaps)</div>
          <div class="kpi-num is-cobalt">${fmtMs(i02a.clocks.client.mean_itl_ms)}</div>
          <div class="kpi-sub">${i02a.clocks.client.perceived_tps.toFixed(1)} tok/s · Wire diff +0.002 ms</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">Decode MBU</div>
          <div class="kpi-num">${(i02a.efficiency.decode_mbu * 100).toFixed(1)}%</div>
          <div class="kpi-sub">${i02a.efficiency.decode_bandwidth_gbs.toFixed(1)} / ${i02a.efficiency.published_bandwidth_gbs} GB/s (${i02a.efficiency.ncu_measured_dram_read_gb} GB NCU)</div>
        </div>
      </div>

      <div class="scrubber-bar">
        <button type="button" class="dark-btn btn-ruby" id="playI02aBtn">${state.i02aPlaying ? "Pause Replay" : "Replay 35.6 ms TTFT"}</button>
        <input type="range" id="scrubI02a" min="0" max="${totalTtft.toFixed(3)}" step="0.1" value="${state.i02aTimeMs.toFixed(3)}" aria-label="Scrub TTFT timeline in milliseconds">
        <div class="scrubber-readout" id="i02aCursorReadout">t = ${state.i02aTimeMs.toFixed(2)} / ${totalTtft.toFixed(2)} ms</div>
      </div>

      <div class="trace-viz-panel" id="i02aSvgHost">
        ${buildI02aSvg(i02a, state.i02aTimeMs)}
      </div>

      <div class="trace-detail-grid">
        <div class="enamel-card">
          <div class="enamel-card-label">
            <span>7 TTFT Segments (Sum = ${fmtMs(totalTtft)})</span>
            <span class="enamel-cobalt">Click row to inspect</span>
          </div>
          <table class="dark-table" id="i02aSegTable">
            <thead>
              <tr><th>Segment</th><th>Clocks</th><th class="num">ms</th></tr>
            </thead>
            <tbody>
              ${segs.map((s, idx) => `
                <tr data-seg-idx="${idx}" class="${idx === state.i02aSelectedSeg ? "is-active" : ""}">
                  <td><span class="owner-dot" style="background:${OWNER_COLORS[s.owner] || "#5889FF"}"></span>${esc(s.label)}</td>
                  <td class="mono" style="color:var(--mr-dark-slate)">${esc(s.clocks)}</td>
                  <td class="num">${s.ms.toFixed(3)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>

        <div class="enamel-card">
          <div class="enamel-card-label">
            <span>Selected Segment Inspection</span>
            <span class="mono" id="i02aSegClocks">${esc(activeSeg.clocks)}</span>
          </div>
          <h3 id="i02aSegLabel" style="font-size:1.05rem;margin-bottom:0.45rem;">${esc(activeSeg.label)}</h3>
          <p id="i02aSegRange" class="mono" style="margin:0 0 0.6rem;font-size:0.86rem;color:var(--mr-cobalt-spark);">
            ${activeSeg.start_ms.toFixed(3)} ms to ${(activeSeg.start_ms + activeSeg.ms).toFixed(3)} ms (duration ${activeSeg.ms.toFixed(3)} ms · ${(activeSeg.ms / totalTtft * 100).toFixed(1)}% of TTFT)
          </p>
          <p id="i02aSegDetail" style="margin:0;font-size:0.86rem;color:var(--mr-dark-slate);line-height:1.52;">${esc(activeSeg.detail)}</p>

          <div class="hazard-box">
            <span class="enamel-accent">Measurement Hazard: Early HTTP 200 Headers</span>
            <p>${esc(i02a.hazard.summary)}</p>
          </div>
        </div>
      </div>

      <div class="enamel-card" style="margin-top:0.9rem;">
        <div class="enamel-card-label">
          <span>63 Exact Inter-Token Latencies (Iterations 66 to 129, End-to-End ${fmtMs(i02a.clocks.client.e2e_ms)})</span>
          <span class="mono">Range: 1.706 to 14.377 ms</span>
        </div>
        ${buildItlSvg(i02a)}
      </div>
    `;

    const scrub = document.getElementById("scrubI02a");
    scrub.addEventListener("input", () => {
      stopPlayback();
      state.i02aTimeMs = parseFloat(scrub.value);
      state.i02aSelectedSeg = findActiveI02aSeg(segs, state.i02aTimeMs);
      updateI02aLiveDom(i02a, { syncSlider: false });
    });

    const playBtn = document.getElementById("playI02aBtn");
    playBtn.addEventListener("click", () => {
      if (state.i02aPlaying) {
        stopPlayback();
        playBtn.textContent = "Replay 35.6 ms TTFT";
        return;
      }
      stopPlayback();
      if (state.i02aTimeMs >= totalTtft - 0.1) state.i02aTimeMs = 0;
      state.i02aPlaying = true;
      playBtn.textContent = "Pause Replay";
      state.lastFrameTs = performance.now();
      const step = (now) => {
        if (!state.i02aPlaying) return;
        const dt = (now - state.lastFrameTs) / 1000;
        state.lastFrameTs = now;
        state.i02aTimeMs = Math.min(totalTtft, state.i02aTimeMs + dt * 11);
        state.i02aSelectedSeg = findActiveI02aSeg(segs, state.i02aTimeMs);
        updateI02aLiveDom(i02a, { syncSlider: true });
        if (state.i02aTimeMs >= totalTtft) {
          stopPlayback();
          playBtn.textContent = "Replay 35.6 ms TTFT";
          return;
        }
        state.rafId = requestAnimationFrame(step);
      };
      state.rafId = requestAnimationFrame(step);
    });

    const bindSegSelect = (el) => {
      const idx = parseInt(el.getAttribute("data-seg-idx"), 10);
      if (!Number.isNaN(idx)) {
        stopPlayback();
        if (playBtn) playBtn.textContent = "Replay 35.6 ms TTFT";
        state.i02aSelectedSeg = idx;
        state.i02aTimeMs = segs[idx].start_ms + segs[idx].ms / 2;
        updateI02aLiveDom(i02a, { syncSlider: true });
      }
    };

    host.querySelectorAll("#i02aSegTable tbody tr").forEach((tr) => {
      tr.addEventListener("click", () => bindSegSelect(tr));
    });
    const svgHost = document.getElementById("i02aSvgHost");
    if (svgHost) {
      svgHost.addEventListener("click", (ev) => {
        const hit = ev.target && ev.target.closest ? ev.target.closest(".seg-hit") : null;
        if (hit) bindSegSelect(hit);
      });
    }
  }

  function updateI02aLiveDom(i02a, { syncSlider = true } = {}) {
    const segs = i02a.ttft_segments;
    const totalTtft = i02a.clocks.client.ttft_ms;
    const activeSeg = segs[state.i02aSelectedSeg] || segs[0];
    const scrub = document.getElementById("scrubI02a");
    const readout = document.getElementById("i02aCursorReadout");
    const svgHost = document.getElementById("i02aSvgHost");
    if (scrub && syncSlider) scrub.value = state.i02aTimeMs.toFixed(3);
    if (readout) readout.textContent = `t = ${state.i02aTimeMs.toFixed(2)} / ${totalTtft.toFixed(2)} ms`;
    if (svgHost) svgHost.innerHTML = buildI02aSvg(i02a, state.i02aTimeMs);
    document.querySelectorAll("#i02aSegTable tbody tr").forEach((tr) => {
      const idx = parseInt(tr.getAttribute("data-seg-idx"), 10);
      tr.classList.toggle("is-active", idx === state.i02aSelectedSeg);
    });
    const clocksEl = document.getElementById("i02aSegClocks");
    const labelEl = document.getElementById("i02aSegLabel");
    const rangeEl = document.getElementById("i02aSegRange");
    const detailEl = document.getElementById("i02aSegDetail");
    if (clocksEl) clocksEl.textContent = activeSeg.clocks;
    if (labelEl) labelEl.textContent = activeSeg.label;
    if (rangeEl) {
      rangeEl.textContent = `${activeSeg.start_ms.toFixed(3)} ms to ${(activeSeg.start_ms + activeSeg.ms).toFixed(3)} ms (duration ${activeSeg.ms.toFixed(3)} ms · ${(activeSeg.ms / totalTtft * 100).toFixed(1)}% of TTFT)`;
    }
    if (detailEl) detailEl.textContent = activeSeg.detail;
  }

  function buildI02cSvg(run, t) {
    const total = run.request_b.complete_from_t0_ms;
    const width = 920;
    const height = 225;
    const padL = 148;
    const padR = 36;
    const trackW = width - padL - padR;
    const xOf = (ms) => padL + (Math.max(0, Math.min(total, ms)) / total) * trackW;

    const a = run.request_a;
    const b = run.request_b;

    const ticks = [0, 1000, 2000, 3000, 4000, 5000, Math.round(total)];
    const grid = ticks.map((ms, idx) => {
      const x = xOf(ms);
      const isLast = idx === ticks.length - 1;
      const anchor = isLast ? "end" : "middle";
      const labelX = isLast ? x + 16 : x;
      return `<line x1="${x.toFixed(1)}" y1="20" x2="${x.toFixed(1)}" y2="188" stroke="#2A3242" stroke-dasharray="2 4"/>
              <text x="${labelX.toFixed(1)}" y="206" fill="#9099AD" font-family="Azeret Mono, monospace" font-size="10.5" text-anchor="${anchor}">${(ms / 1000).toFixed(1)} s</text>`;
    }).join("");

    const cursorX = xOf(t);

    return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="I02C-L1 one-slot concurrent request timeline">
      ${grid}

      <text x="${padL - 12}" y="53" fill="#F1F3F8" font-family="Azeret Mono, monospace" font-size="11.5" text-anchor="end">Client Req A</text>
      <rect x="${padL}" y="34" width="${trackW}" height="28" rx="5" fill="#1A202B" stroke="#2A3242"/>
      <rect x="${xOf(0).toFixed(1)}" y="37" width="${Math.max(4, xOf(a.ttft_ms) - xOf(0)).toFixed(1)}" height="22" rx="4" fill="#C80828"/>
      <rect x="${xOf(a.ttft_ms).toFixed(1)}" y="37" width="${Math.max(4, xOf(a.e2e_ms) - xOf(a.ttft_ms)).toFixed(1)}" height="22" rx="4" fill="#5889FF"/>
      <text x="${((xOf(a.ttft_ms) + xOf(a.e2e_ms)) / 2).toFixed(1)}" y="52" fill="#F1F3F8" font-family="Azeret Mono, monospace" font-size="10.5" text-anchor="middle">A decoding 128 tok (${(a.e2e_ms / 1000).toFixed(2)} s)</text>

      <text x="${padL - 12}" y="109" fill="#F1F3F8" font-family="Azeret Mono, monospace" font-size="11.5" text-anchor="end">Client Req B</text>
      <rect x="${padL}" y="90" width="${trackW}" height="28" rx="5" fill="#1A202B" stroke="#2A3242"/>
      <rect x="${xOf(b.send_offset_ms).toFixed(1)}" y="93" width="${Math.max(4, xOf(b.first_content_from_t0_ms) - xOf(b.send_offset_ms)).toFixed(1)}" height="22" rx="4" fill="#FF94A2" fill-opacity="0.32" stroke="#FF94A2" stroke-dasharray="4 3"/>
      <text x="${((xOf(b.send_offset_ms) + xOf(b.first_content_from_t0_ms)) / 2).toFixed(1)}" y="108" fill="#FF94A2" font-family="Azeret Mono, monospace" font-size="10.5" text-anchor="middle">B queued inside engine (TTFT ${(b.ttft_after_send_ms / 1000).toFixed(2)} s)</text>
      <rect x="${xOf(b.first_content_from_t0_ms).toFixed(1)}" y="93" width="${Math.max(4, xOf(b.complete_from_t0_ms) - xOf(b.first_content_from_t0_ms)).toFixed(1)}" height="22" rx="4" fill="#5889FF"/>
      <text x="${((xOf(b.first_content_from_t0_ms) + xOf(b.complete_from_t0_ms)) / 2).toFixed(1)}" y="108" fill="#F1F3F8" font-family="Azeret Mono, monospace" font-size="10.5" text-anchor="middle">B decoding 128 tok</text>

      <text x="${padL - 12}" y="165" fill="#F1F3F8" font-family="Azeret Mono, monospace" font-size="11.5" text-anchor="end">GPU Slot (B=1)</text>
      <rect x="${padL}" y="146" width="${trackW}" height="28" rx="5" fill="#1A202B" stroke="#2A3242"/>
      <rect x="${xOf(0).toFixed(1)}" y="149" width="${Math.max(4, xOf(a.e2e_ms) - xOf(0)).toFixed(1)}" height="22" rx="4" fill="#1848CA"/>
      <text x="${((xOf(0) + xOf(a.e2e_ms)) / 2).toFixed(1)}" y="164" fill="#F1F3F8" font-family="Azeret Mono, monospace" font-size="10.5" text-anchor="middle">Native ID 3: iters 34 to 161</text>
      <rect x="${xOf(a.e2e_ms).toFixed(1)}" y="149" width="${Math.max(4, xOf(b.complete_from_t0_ms) - xOf(a.e2e_ms)).toFixed(1)}" height="22" rx="4" fill="#2A3F7A"/>
      <text x="${((xOf(a.e2e_ms) + xOf(b.complete_from_t0_ms)) / 2).toFixed(1)}" y="164" fill="#F1F3F8" font-family="Azeret Mono, monospace" font-size="10.5" text-anchor="middle">Native ID 4: iters 163 to 290</text>

      <line x1="${cursorX.toFixed(1)}" y1="16" x2="${cursorX.toFixed(1)}" y2="190" stroke="#F46A82" stroke-width="2"/>
      <circle cx="${cursorX.toFixed(1)}" cy="16" r="4" fill="#F46A82"/>
    </svg>`;
  }

  function describeI02cAt(run, t) {
    const a = run.request_a;
    const b = run.request_b;
    const aOpen = t >= 0 && t <= a.e2e_ms;
    const bOpen = t >= b.send_offset_ms && t <= b.complete_from_t0_ms;
    const clientsInFlight = (aOpen ? 1 : 0) + (bOpen ? 1 : 0);
    const scheduled = (aOpen || bOpen) ? 1 : 0;

    let phase = "Idle";
    if (t < a.ttft_ms) {
      phase = "Request A in GPU prefill; Request B not yet sent.";
    } else if (t < b.send_offset_ms) {
      phase = "Request A emits first content token; client triggers Request B.";
    } else if (t < a.e2e_ms) {
      phase = `Two clients in flight, one GPU slot scheduled. Request B already got HTTP 200 headers (${b.headers_after_send_ms.toFixed(2)} ms after send) and is blocked waiting for A to finish.`;
    } else if (t < b.first_content_from_t0_ms) {
      phase = "Request A released the slot; Request B enters GPU prefill.";
    } else if (t <= b.complete_from_t0_ms) {
      phase = "Request B owns the single GPU slot and streams 128 output tokens.";
    } else {
      phase = "Both requests completed; /perf_metrics drained 2 unpaired native records.";
    }
    return { clientsInFlight, scheduled, phase };
  }

  function renderI02c() {
    const host = document.getElementById("traceStageHost");
    const i02c = state.data.i02c;
    const run = i02c.runs[state.i02cRunKey];
    const total = run.request_b.complete_from_t0_ms;
    if (state.i02cTimeMs > total) state.i02cTimeMs = total;
    const snap = describeI02cAt(run, state.i02cTimeMs);

    host.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.75rem;margin-bottom:0.9rem;">
        <div>
          <h2 style="font-family:var(--mr-font-display);font-size:1.55rem;">${esc(i02c.rep_id)}: ${esc(i02c.title)}</h2>
          <p class="mono" style="margin:0.25rem 0 0;font-size:0.75rem;color:var(--mr-dark-slate);">
            Run ${esc(run.run_id)} · ${esc(i02c.model)} · max_batch_size=1 · ISL ${i02c.config.isl} / OSL ${i02c.config.osl}
          </p>
        </div>
        <div class="sub-controls" role="group" aria-label="Select I02C run">
          <button type="button" class="sub-btn" id="i02cMeasuredBtn" aria-pressed="${state.i02cRunKey === "measured"}">Measured (TRACE=off)</button>
          <button type="button" class="sub-btn" id="i02cLiveBtn" aria-pressed="${state.i02cRunKey === "live"}">Evidence (TRACE=live)</button>
        </div>
      </div>

      <div class="kpi-strip">
        <div class="kpi-box">
          <div class="kpi-label">Request A TTFT</div>
          <div class="kpi-num is-cobalt">${fmtMs(run.request_a.ttft_ms, 1)}</div>
          <div class="kpi-sub">End-to-end ${fmtMs(run.request_a.e2e_ms, 1)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">Request B TTFT</div>
          <div class="kpi-num is-scarlet">${fmtMs(run.request_b.ttft_after_send_ms, 1)}</div>
          <div class="kpi-sub">+${(run.request_b.ttft_after_send_ms - run.request_a.ttft_ms).toFixed(1)} ms longer for same prompt</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">Queue Sum Agreement</div>
          <div class="kpi-num">${run.engine_unpaired.queue_sum_s.toFixed(6)} s</div>
          <div class="kpi-sub">/perf_metrics vs Prometheus diff: ${run.engine_unpaired.queue_sum_diff_ms.toFixed(1)} ms</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">At Scrub Cursor (t)</div>
          <div class="kpi-num" id="i02cSnapNums">${snap.clientsInFlight} in flight / ${snap.scheduled} GPU</div>
          <div class="kpi-sub">Peak 2 clients · Max 1 scheduled</div>
        </div>
      </div>

      <div class="scrubber-bar">
        <button type="button" class="dark-btn btn-ruby" id="playI02cBtn">${state.i02cPlaying ? "Pause Replay" : "Replay 5.8 s Overlap"}</button>
        <input type="range" id="scrubI02c" min="0" max="${total.toFixed(1)}" step="10" value="${state.i02cTimeMs.toFixed(1)}" aria-label="Scrub concurrent queue timeline in milliseconds">
        <div class="scrubber-readout" id="i02cCursorReadout">t = ${(state.i02cTimeMs / 1000).toFixed(2)} / ${(total / 1000).toFixed(2)} s</div>
      </div>

      <div class="trace-viz-panel" id="i02cSvgHost">
        ${buildI02cSvg(run, state.i02cTimeMs)}
      </div>

      <div class="trace-detail-grid">
        <div class="enamel-card">
          <div class="enamel-card-label">
            <span>Live Cursor State</span>
            <span class="mono" id="i02cLiveTime">t = ${state.i02cTimeMs.toFixed(0)} ms</span>
          </div>
          <p id="i02cPhaseText" style="margin:0;font-size:0.88rem;line-height:1.55;color:var(--mr-dark-ink);">${esc(snap.phase)}</p>
          ${run.engine_unpaired.queued_snapshot_note ? `
            <div class="hazard-box">
              <span class="enamel-accent">Queue-Depth Snapshot Blindspot</span>
              <p>${esc(run.engine_unpaired.queued_snapshot_note)}</p>
            </div>
          ` : `
            <div class="hazard-box">
              <span class="enamel-accent">HTTP 200 Headers Conceal Executor Wait</span>
              <p>Request B received HTTP 200 headers ${run.request_b.headers_after_send_ms.toFixed(2)} ms after send, then waited ${(run.request_b.ttft_after_send_ms / 1000).toFixed(2)} s for Request A to finish decoding all 128 tokens.</p>
            </div>
          `}
        </div>

        <div class="enamel-card">
          <div class="enamel-card-label">
            <span>Unpaired Engine Population (Honest Join Boundary)</span>
            <span class="enamel-cobalt">3/3 Checks Passed</span>
          </div>
          <table class="dark-table">
            <tbody>
              <tr><td>Engine queue intervals (unpaired)</td><td class="num">${run.engine_unpaired.queue_intervals_ms.map((v) => `${v.toFixed(3)} ms`).join(", ")}</td></tr>
              <tr><td>Native iteration windows</td><td class="num">${run.engine_unpaired.iteration_ranges.map((r) => `${r[0]}..${r[1]}`).join(" ; ")}</td></tr>
              <tr><td>/perf_metrics queue sum</td><td class="num">${run.engine_unpaired.queue_sum_s.toFixed(6)} s</td></tr>
              <tr><td>Prometheus histogram sum delta</td><td class="num">${run.engine_unpaired.prometheus_queue_sum_delta_s.toFixed(6)} s</td></tr>
              <tr><td>Client-to-native join</td><td class="num" style="color:var(--mr-dark-scarlet-text)">Unavailable</td></tr>
            </tbody>
          </table>
          <p style="margin:0.6rem 0 0;font-size:0.8rem;color:var(--mr-dark-slate);line-height:1.48;">${esc(run.engine_unpaired.client_native_join)}</p>
        </div>
      </div>
    `;

    document.getElementById("i02cMeasuredBtn").addEventListener("click", () => {
      stopPlayback();
      state.i02cRunKey = "measured";
      renderI02c();
    });
    document.getElementById("i02cLiveBtn").addEventListener("click", () => {
      stopPlayback();
      state.i02cRunKey = "live";
      renderI02c();
    });

    const scrub = document.getElementById("scrubI02c");
    scrub.addEventListener("input", () => {
      stopPlayback();
      state.i02cTimeMs = parseFloat(scrub.value);
      updateI02cLiveDom(run);
    });

    document.getElementById("playI02cBtn").addEventListener("click", () => {
      if (state.i02cPlaying) {
        stopPlayback();
        renderI02c();
        return;
      }
      stopPlayback();
      if (state.i02cTimeMs >= total - 20) state.i02cTimeMs = 0;
      state.i02cPlaying = true;
      state.lastFrameTs = performance.now();
      const step = (now) => {
        if (!state.i02cPlaying) return;
        const dt = (now - state.lastFrameTs) / 1000;
        state.lastFrameTs = now;
        state.i02cTimeMs = Math.min(total, state.i02cTimeMs + dt * 1400);
        updateI02cLiveDom(run);
        if (state.i02cTimeMs >= total) {
          stopPlayback();
          renderI02c();
          return;
        }
        state.rafId = requestAnimationFrame(step);
      };
      renderI02c();
      state.rafId = requestAnimationFrame(step);
    });
  }

  function updateI02cLiveDom(run) {
    const total = run.request_b.complete_from_t0_ms;
    const snap = describeI02cAt(run, state.i02cTimeMs);
    const scrub = document.getElementById("scrubI02c");
    const readout = document.getElementById("i02cCursorReadout");
    const svgHost = document.getElementById("i02cSvgHost");
    const phaseEl = document.getElementById("i02cPhaseText");
    const snapEl = document.getElementById("i02cSnapNums");
    const liveTimeEl = document.getElementById("i02cLiveTime");
    if (scrub) scrub.value = state.i02cTimeMs.toFixed(1);
    if (readout) readout.textContent = `t = ${(state.i02cTimeMs / 1000).toFixed(2)} / ${(total / 1000).toFixed(2)} s`;
    if (svgHost) svgHost.innerHTML = buildI02cSvg(run, state.i02cTimeMs);
    if (phaseEl) phaseEl.textContent = snap.phase;
    if (snapEl) snapEl.textContent = `${snap.clientsInFlight} in flight / ${snap.scheduled} GPU`;
    if (liveTimeEl) liveTimeEl.textContent = `t = ${state.i02cTimeMs.toFixed(0)} ms`;
  }

  function renderActiveRep() {
    document.getElementById("repBtnI02a").setAttribute("aria-pressed", String(state.activeRep === "i02a"));
    document.getElementById("repBtnI02c").setAttribute("aria-pressed", String(state.activeRep === "i02c"));
    if (state.activeRep === "i02a") {
      renderI02a();
    } else {
      renderI02c();
    }
  }

  async function init() {
    setupTabs();
    document.getElementById("repBtnI02a").addEventListener("click", () => {
      stopPlayback();
      state.activeRep = "i02a";
      renderActiveRep();
    });
    document.getElementById("repBtnI02c").addEventListener("click", () => {
      stopPlayback();
      state.activeRep = "i02c";
      renderActiveRep();
    });

    try {
      const resp = await fetch("traces.json");
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      state.data = await resp.json();
      renderActiveRep();
    } catch (err) {
      document.getElementById("traceStageHost").innerHTML =
        `<p class="mono" style="color:var(--mr-dark-scarlet-text)">Failed to load traces.json: ${esc(err.message)}</p>`;
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
