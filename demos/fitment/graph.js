(() => {
  "use strict";

  const facets = { power: "Power", mount: "Mount", lift: "Lift" };
  const sides = {
    machine: { power: "Hydraulics", mount: "Coupler", lift: "Rated lift" },
    variant: { power: "Motor", mount: "Plate", lift: "Weight" }
  };
  const format = n => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  const list = new Intl.ListFormat("en", { type: "conjunction" });
  const html = s => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  const spread = v => v.min === null ? "No motor" : `${v.min}–${v.max} gpm`;
  const flows = m => `${m.flows.join(" or ")} gpm`;
  const count = (n, noun) => `${n} ${noun}${n === 1 ? "" : "s"}`;
  const label = item => item.model ? `${item.model}, ${item.name}` : `${item.product} ${item.id}`;
  const pressureLimit = v => v.pressure * 1.05;
  const pick = (src, keys) => Object.fromEntries(keys.map(k => [k, src[k]]));
  const keys = {
    machine: { power: ["flow", "flows", "pressure"], lift: ["lift"], mount: ["mount"] },
    variant: { power: ["min", "max", "pressure"], lift: ["weight"], mount: ["mount"] }
  };

  function reading(item, side, rule) {
    if (rule === "mount") return item.mount;
    if (rule === "lift") return `${format(side === "machine" ? item.lift : item.weight)} lb`;
    return side === "machine" ? flows(item) : spread(item);
  }

  const kinds = { mount: "can_connect", power: "can_power", lift: "can_lift" };
  const keyOf = (rule, from, to) => JSON.stringify([kinds[rule], from, to]);
  const systemId = (m, q) => `hydraulic/${q}/${m.pressure}`;
  const configuration = m => ({
    lift: m.id,
    coupler: m.mount,
    systems: m.flows.map(q => systemId(m, q))
  });
  const attachment = v => ({
    id: v.id,
    plate: v.mount,
    required: v.min === null ? ["mount", "lift"] : ["mount", "power", "lift"]
  });

  function lookup(edges, machine, variant) {
    const paths = variant.required.map(rule => {
      const sources = rule === "mount" ? [machine.coupler] : rule === "power" ? machine.systems : [machine.lift];
      const target = rule === "mount" ? variant.plate : variant.id;
      const alternatives = sources.map(from => {
        const key = keyOf(rule, from, target);
        return { key, present: edges.has(key) };
      });
      return { rule, alternatives, present: alternatives.some(edge => edge.present) };
    });
    return { paths, fit: paths.every(path => path.present) };
  }

  function measurePower(rules, system, v) {
    const { flow, pressure, rate, power } = rules.power(system, v);
    return {
      key: keyOf("power", systemId(system, rate), v.id),
      pass: power, rate, flow, pressure,
      flowMargin: rate - v.min,
      pressureMargin: system.pressure - pressureLimit(v),
      gap: flow ? 0 : rate - (rate < v.min ? v.min : v.max)
    };
  }

  function measureLift(rules, m, v) {
    return { key: keyOf("lift", m.id, v.id), pass: rules.lift(m, v), margin: m.lift - v.weight };
  }

  function loadEdges(graph, readings) {
    for (const result of readings) {
      graph.edges.delete(result.key);
      graph.rejections.delete(result.key);
      (result.pass ? graph.edges : graph.rejections).set(result.key, result);
    }
  }

  function buildGraph({ machines, variants, rules }) {
    const systems = new Map();
    for (const m of machines) {
      for (const flow of m.flows) {
        const id = systemId(m, flow);
        if (!systems.has(id)) systems.set(id, { ...m, flows: [flow], flow });
      }
    }
    const mounts = new Map();
    const couplers = new Map(machines.map(m => [m.mount, m]));
    const plates = new Map(variants.map(v => [v.mount, v]));
    for (const m of couplers.values()) {
      for (const v of plates.values()) {
        if (rules.mount(m, v)) mounts.set(keyOf("mount", m.mount, v.mount), { type: "direct" });
      }
    }
    const powered = variants.filter(v => v.min !== null);
    const jobs = [
      ...Array.from(systems.values(), system => ({
        type: "power", read: () => powered.map(v => measurePower(rules, system, v))
      })),
      ...machines.map(m => ({
        type: "lift", read: () => variants.map(v => measureLift(rules, m, v))
      }))
    ];
    const graph = {
      systems, mounts, jobs,
      machines: new Map(machines.map(m => [m.id, configuration(m)])),
      variants: new Map(variants.map(v => [v.id, attachment(v)])),
      edges: new Map(mounts), rejections: new Map()
    };
    for (const job of jobs) loadEdges(graph, job.read());
    return graph;
  }

  function planTrial(data, base, swap) {
    if (!swap) return { graph: base, measurements: 0 };
    const { machines, variants, rules } = data;
    const { side, rule, target } = swap;
    const graph = { ...base };
    if (side === "machine") {
      graph.machines = new Map(base.machines).set(target.id, configuration(target));
    } else {
      graph.variants = new Map(base.variants).set(target.id, attachment(target));
    }
    let readings = [];
    if (rule === "lift") {
      readings = side === "machine"
        ? variants.map(v => measureLift(rules, target, v))
        : machines.map(m => measureLift(rules, m, target));
    } else if (rule === "power" && side === "variant") {
      readings = Array.from(base.systems.values(), system => measurePower(rules, system, target));
    }
    if (readings.length) {
      graph.edges = new Map(base.edges);
      graph.rejections = new Map(base.rejections);
      loadEdges(graph, readings);
    }
    return { graph, measurements: readings.length };
  }

  function inspect(graph, machineId, variantId) {
    const config = graph.machines.get(machineId);
    const variant = graph.variants.get(variantId);
    const { paths, fit } = lookup(graph.edges, config, variant);
    const result = { paths, fit, power: true, rates: [], motors: [] };
    for (const path of paths) {
      const { rule, alternatives, present } = path;
      result[rule] = present;
      if (rule === "mount") continue;
      const records = alternatives.map(a => (a.present ? graph.edges : graph.rejections).get(a.key));
      if (rule === "lift") result.liftMargin = records[0].margin;
      if (rule === "power") {
        result.motors = records.filter(record => record.pass);
        result.rates = result.motors.map(record => record.rate);
        result.motor = result.motors.at(-1) || records.reduce((a, b) => Math.abs(a.gap) <= Math.abs(b.gap) ? a : b);
      }
    }
    return result;
  }

  function describe(result, rule) {
    if (rule === "mount") return result.mount ? "Direct" : "No link";
    if (rule === "lift") {
      const margin = result.liftMargin;
      return margin ? `${format(Math.abs(margin))} lb ${margin < 0 ? "short" : "spare"}` : "At capacity";
    }
    const motor = result.motor;
    if (!motor) return "Skipped";
    if (!motor.flow && !motor.pressure) return "Flow and pressure fail";
    if (!motor.pressure) return `${format(motor.pressureMargin)} psi over`;
    if (motor.flow) return `+${format(motor.flowMargin)} gpm`;
    return `${format(Math.abs(motor.gap))} gpm ${motor.gap < 0 ? "short" : "over"}`;
  }

  function replacement(data, side, rule) {
    const { machine: m, variant: v, machines, variants } = data;
    const original = data[side];
    const fields = keys[side][rule];
    const signature = item => JSON.stringify(pick(item, fields));
    const alternatives = (side === "machine" ? machines : variants).filter(item =>
      signature(item) !== signature(original) && (rule !== "power" || item.min !== null)
    );
    if (!alternatives.length || (rule === "power" && original.min === null)) return null;
    let donor;
    if (rule === "mount") {
      const other = side === "machine" ? v : m;
      donor = alternatives.find(a => a.mount === other.mount) ||
        alternatives.find(a => (a.model || a.product) === (original.model || original.product));
    } else if (rule === "lift" && side === "variant") {
      const flip = a => (a.weight <= m.lift) !== (v.weight <= m.lift);
      donor = alternatives.find(a => a.product === v.product && flip(a)) ||
        alternatives.filter(flip).sort((a, b) => Math.abs(a.weight - m.lift) - Math.abs(b.weight - m.lift))[0] ||
        alternatives.find(a => a.product === v.product);
    } else if (rule === "power" && side === "variant") {
      const sibling = a => a.product === v.product;
      const next = alternatives.filter(sibling);
      donor = next.find(a => a.id === (v.id === "M12" ? "M32" : "M12")) || next[0] ||
        alternatives.find(a => a.min === 20 && a.max === 30);
    } else {
      donor = alternatives.find(a => a.model === original.model);
    }
    const target = { ...original, ...pick(donor || alternatives[0], fields) };
    const match = alternatives.find(a =>
      (a.model || a.product) === (original.model || original.product) &&
      Object.values(keys[side]).flat().every(k => JSON.stringify(a[k]) === JSON.stringify(target[k]))
    );
    return { side, rule, target, match };
  }

  function update(data, baseline, swap) {
    const { machine, variant, machines, variants } = data;
    const { graph, measurements } = planTrial(data, baseline, swap);
    const byMachine = !swap || swap.side === "machine";
    const opposite = byMachine ? variants : machines;
    const rows = opposite.map(item => {
      const m = byMachine ? swap?.target || machine : item;
      const v = byMachine ? item : swap.target;
      const previous = inspect(baseline, m.id, v.id);
      const result = swap ? inspect(graph, m.id, v.id) : previous;
      const selected = item.id === (byMachine ? variant : machine).id;
      const delta = Number(result.fit) - Number(previous.fit);
      return { item, m, v, previous, result, selected, delta };
    });
    const pair = rows.find(r => r.selected);
    return { ...pair, byMachine, rows, swap, graph, measurements };
  }

  function makeController(el, data, baseline) {
    const { machine, variant, machines, variants, select } = data;
    const engine = el.dataset.mode === "engine";
    const swaps = new Map();
    const query = selector => el.querySelector(selector);
    const tracing = query("#fg-trace-toggle")?.getAttribute("aria-expanded") === "true";
    const priorTractor = query("#fg-union");
    const example = machine.id === machines[0].id && variant.id === "M32" ? "M08" : "M32";
    for (const side of Object.keys(sides)) {
      for (const rule of Object.keys(facets)) {
        swaps.set(`${side}-${rule}`, replacement(data, side, rule));
      }
    }

    const hint = `<div class="fg-actions fg-preset">
      <button type="button" id="fg-example">Try ${example === "M32" ? "32–40" : "8–20"} gpm on standard flow</button>
      <span id="fg-hint"></span>
    </div>`;
    const intro = `<h2 id="fg-title">What changes when I swap one part?</h2>
      <p class="fg-lead">I saved the links between parts that work together. Start with your <a href="#shop">shop selection</a> and swap one part on either side to see which links I can reuse.</p>`;

    el.innerHTML = `
      <section ${engine ? 'aria-label="Compatibility graph"' : 'aria-labelledby="fg-title"'}>
        ${engine ? "" : intro + hint}
        <div id="fg-map" role="group" aria-label="Selected configuration and variant"></div>
        <div id="fg-lookup">
          <div class="fg-query">
            <div>
              <p id="fg-expression"></p>
              <p id="fg-readout"></p>
            </div>
            <button type="button" id="fg-trace-toggle" aria-expanded="false" aria-controls="fg-trace">Trace the lookup</button>
          </div>
          <div id="fg-trace" hidden></div>
        </div>
        ${engine ? hint : ""}
        <div class="fg-outcome">
          <div id="fg-status" role="status" aria-atomic="true"></div>
          <div class="fg-actions" id="fg-controls">
            <button type="button" id="fg-use"></button>
            <button type="button" id="fg-reset">Reset trial</button>
          </div>
        </div>
        <div id="fg-fan"></div>
        <details id="fg-tractor">
          <summary>Can a tractor use the front mount and the rear lift?</summary>
          <div id="fg-union"></div>
        </details>
        <details id="fg-records">
          <summary>Inspect the checks and saved margins</summary>
          <div id="fg-measures"></div>
        </details>
        <details id="fg-build">
          <summary>Replay a batch through the graph</summary>
          <div id="fg-run"></div>
        </details>
      </section>`;

    let active = null;
    let current;
    const trace = query("#fg-trace");
    const traceToggle = query("#fg-trace-toggle");
    const showTrace = open => {
      trace.hidden = !open;
      traceToggle.setAttribute("aria-expanded", String(!trace.hidden));
      traceToggle.textContent = trace.hidden ? "Trace the lookup" : "Hide the lookup";
      trace.innerHTML = trace.hidden ? "" : tracePaths(current);
    };
    traceToggle.onclick = () => showTrace(trace.hidden);
    const apply = (m, v) => {
      select(m, v);
      query("#fg-example").focus({ preventScroll: true });
    };

    query("#fg-example").onclick = () => apply(machines[0], variants.find(v => v.id === example));
    query("#fg-use").onclick = () => {
      if (active?.match) apply(active.side === "machine" ? active.match : machine, active.side === "variant" ? active.match : variant);
    };
    query("#fg-reset").onclick = () => render(null, `${active.side}-${active.rule}`);
    query("#fg-map").onclick = event => {
      const button = event.target.closest("button[data-change]");
      if (!button) return;
      const next = swaps.get(button.dataset.change);
      render(next === active ? null : next, button.dataset.change);
    };

    function component(side, rule) {
      const name = sides[side][rule];
      const key = `${side}-${rule}`;
      const change = swaps.get(key);
      const chosen = active && active === change;
      const value = chosen ? active.target : data[side];
      const detail = rule === "power" && value.pressure != null
        ? `<span class="fg-psi">${format(value.pressure)} psi${side === "variant" ? " max" : ""}</span>` : "";
      const content = `<span class="fg-kind">${name}</span><strong>${html(reading(value, side, rule))}</strong>${detail}`;
      if (!change) return `<div class="fg-node">${content}</div>`;
      const option = chosen ? data[side] : change.target;
      let action = `${chosen ? "Restore" : "Try"} ${reading(option, side, rule)}`;
      if (side === "machine" && rule === "power" && !chosen && value.model === "Track loader") {
        action = value.flows.length === 1 ? "Add high flow" : "Use standard flow";
      }
      return `<button type="button" class="fg-node" data-change="${key}" data-side="${side}" data-rule="${rule}" aria-pressed="${Boolean(chosen)}">
        ${content}<span class="fg-swap">${html(action)}</span>
      </button>`;
    }

    function render(swap, focusKey) {
      active = swap;
      const run = update(data, baseline, swap);
      current = run;
      const { m, v, result, rows, byMachine } = run;
      const rules = Object.keys(facets);
      const needed = result.paths.map(p => p.rule);
      const checked = result.paths.filter(p => p.present).length;
      const edge = (rule, title, detail) => {
        const state = rule === "power" && !needed.includes(rule) ? "skip" : result[rule] ? "yes" : "no";
        const record = rule === "fit" || state === "skip" ? "" : state === "no" ? "Missing" :
          !swap ? "Saved" : !run.previous[rule] ? "Now linked" :
            swap.rule === rule && run.measurements ? "Rechecked" : "Reused";
        return `<div class="fg-edge" data-state="${state}" data-link="${rule}" data-record="${record}">
          <div><strong>${title}</strong>${record ? `<span class="fg-record">${record}</span>` : ""}<span>${detail}</span></div>
        </div>`;
      };
      const root = (side, title, value) => {
        const trial = swap?.side === side;
        const change = trial && swap.match ? (side === "machine" ? swap.match.name : swap.match.id) : value;
        return `<div class="fg-root">
          <strong>${html(title)}</strong><span>${html(change)}${trial ? " · trial" : ""}</span></div>`;
      };
      const verdict = result.fit ? "Fits" : "No fit";
      const diagram = query("#fg-map");
      diagram.dataset.side = swap?.side || "";
      diagram.innerHTML = `
        <div class="fg-pair">
          ${root("machine", machine.model, machine.name)}
          ${edge("fit", verdict, `${checked} of ${needed.length} checks`)}
          ${root("variant", variant.product, variant.id)}
        </div>
        ${rules.map(rule => `<div class="fg-pair" data-active="${rule === swap?.rule}">
          ${component("machine", rule)}
          ${edge(rule, facets[rule], describe(result, rule))}
          ${component("variant", rule)}
        </div>`).join("")}`;

      const missing = result.paths.filter(p => !p.present).map(p => facets[p.rule].toLowerCase());
      const links = result.paths.map(p =>
        `<span data-required="${p.rule}" data-present="${p.present}">${facets[p.rule]}<span class="fg-reader"> ${p.present ? "found" : "missing"}</span></span>`
      ).join(' <span class="fg-op">AND</span> ');
      query("#fg-expression").innerHTML = `<strong>Final lookup</strong> <span class="fg-formula">${links} <span class="fg-op">→</span> ${verdict}</span>`;
      const explanation = missing.length
        ? `I couldn’t find the required ${list.format(missing)} ${missing.length === 1 ? "link" : "links"}.`
        : !needed.includes("power") ? "This attachment needs no power link."
          : m.flows.length > 1 ? "One matching circuit is enough for power." : "Every required link exists.";
      query("#fg-readout").textContent = `${explanation} This step reads only saved edges.`;
      if (!trace.hidden) showTrace(true);

      query("#fg-hint").textContent = swap
        ? `${sides[swap.side][swap.rule]} changed from ${reading(data[swap.side], swap.side, swap.rule)} to ${reading(swap.target, swap.side, swap.rule)}.`
        : machine.model === "Track loader"
          ? "High flow adds a second circuit. The 23 gpm circuit stays."
          : "Both mini loaders use the same hydraulics. Their couplers differ.";
      const gaining = rows.filter(r => r.delta === 1);
      const losing = rows.filter(r => r.delta === -1);
      const noun = byMachine ? "variants" : "configurations";
      const total = rows.filter(r => r.result.fit).length;
      const status = query("#fg-status");
      let summary = `${total} of ${rows.length} ${noun} ${total === 1 ? "fits" : "fit"}`;
      let detail = "Each column is one variant. The bottom dot fills when every required check passes.";
      if (swap) {
        const changed = [];
        if (gaining.length) changed.push(count(gaining.length, "new fit"));
        if (losing.length) changed.push(`${losing.length} lost`);
        summary += ` · ${changed.join(", ") || "no fits changed"}`;
        if (run.measurements) {
          detail = swap.rule === "power"
            ? `The planner rechecked the motor against ${run.measurements} hydraulic systems shared by ${machines.length} configurations.`
            : `The planner rechecked lift against ${run.measurements} ${noun}.`;
          const others = (byMachine ? rules : needed).filter(r => r !== swap.rule).map(r => facets[r].toLowerCase());
          detail += ` I reused the ${list.format(others)} links.`;
        } else {
          if (swap.rule === "mount") {
            detail = "I followed the new mount through the saved coupler and plate links.";
          } else if (m.flows.length > machine.flows.length) {
            const extra = rows.reduce((sum, row) => sum + row.result.rates.length - row.previous.rates.length, 0);
            detail = `The extra circuit already had ${count(extra, "power link")}. I reused the mount and lift links.`;
          } else {
            detail = "I already had the power links for these hydraulics.";
          }
          detail += " Only the final lookup ran again.";
        }
      }
      status.innerHTML = `<span class="fg-reader">${verdict}. ${html(query("#fg-hint").textContent)}</span>
        <h3>${html(summary)}</h3><p>${html(detail)}</p>`;
      query("#fg-controls").hidden = !swap;
      query("#fg-use").hidden = !swap?.match;
      const choice = swap?.match && (swap.match.model ? swap.match.name : swap.match.id);
      query("#fg-use").textContent = choice ? (engine ? `Apply ${choice}` : `Use ${choice} in shop`) : "";
      query("#fg-fan").innerHTML = fan(run);
      query("#fg-measures").innerHTML = measurements(run, engine);
      if (focusKey) query(`[data-change="${focusKey}"]`).focus({ preventScroll: true });
    }

    render(null);
    if (tracing) showTrace(true);
    if (priorTractor) query("#fg-union").replaceWith(priorTractor);
    else tractor(query("#fg-union"));
    return scheduler(query("#fg-build"), data, baseline);
  }

  function tracePaths({ graph, m, v }) {
    const config = graph.machines.get(m.id);
    const variant = graph.variants.get(v.id);
    const { paths, fit } = lookup(graph.edges, config, variant);
    const pathName = (path, i) => path.rule === "mount" ? "Coupler to plate"
      : path.rule === "lift" ? "Loader to variant"
        : path.alternatives.length === 1 ? "Hydraulics to variant"
          : i === 0 ? "Standard circuit to variant" : "High-flow circuit to variant";
    const rows = paths.map(path => path.alternatives.map((edge, i) => `
      <div class="fg-path" data-kind="${kinds[path.rule]}" data-present="${edge.present}">
        <code>${i ? "OR " : ""}${kinds[path.rule]}</code>
        <span>${pathName(path, i)}</span><strong>${edge.present ? "Found" : "Missing"}</strong>
      </div>`).join("")).join("");
    const probes = paths.flatMap(p => p.alternatives).length;
    return `<p>I used <code>EXISTS</code> to look for a path through the graph. ${config.systems.length > 1 && variant.required.includes("power")
      ? "Either circuit can satisfy the power requirement. Two power links still count as one requirement." : "Every required path must exist."}</p>
      ${rows}
      <p class="fg-trace-result">${count(probes, "edge lookup")} · 0 component calculations. ${fit ? "I can save" : "I can’t save"} a <code>compatible_with</code> edge.</p>`;
  }

  function buildTractorExample() {
    const setups = [
      { name: "Front arms", coupler: "Front", lift: "arms", capacity: 1760 },
      { name: "Rear hitch", coupler: "Rear", lift: "hitch", capacity: 2500 }
    ];
    const options = new Map();
    const saved = new Set();
    for (const mount of ["Front", "Rear"]) {
      saved.add(keyOf("mount", mount, mount));
      for (const weight of [1500, 2200]) {
        const id = `${mount}-${weight}`;
        options.set(id, attachment({ id, mount, min: null }));
        for (const setup of setups) {
          if (weight <= setup.capacity) saved.add(keyOf("lift", setup.lift, id));
        }
      }
    }
    return { options, setups, saved };
  }

  const exampleTractor = buildTractorExample();

  function tractor(el) {
    const { options, setups, saved } = exampleTractor;
    el.innerHTML = `
      <p>I check each end of the tractor separately. This simulation uses lift ratings from my test data. Try a different plate or weight.</p>
      <div class="fg-actions">
        <label>Attachment plate
          <select id="fg-plate"><option value="Front">Front loader</option><option value="Rear">Rear hitch</option></select>
        </label>
        <label>Weight
          <select id="fg-weight"><option value="2200">2,200 lb</option><option value="1500">1,500 lb</option></select>
        </label>
      </div>
      <div id="fg-branches"></div>
      <p id="fg-joined" role="status" aria-atomic="true"></p>`;
    const get = id => el.querySelector(id);
    function combine() {
      const id = `${get("#fg-plate").value}-${get("#fg-weight").value}`;
      const variant = options.get(id);
      const complete = new Set();
      get("#fg-branches").innerHTML = setups.map(setup => {
        const read = lookup(saved, setup, variant);
        if (read.fit) complete.add(id);
        const steps = read.paths.map(path => `<span data-present="${path.present}">${facets[path.rule]} ${path.present ? "found" : "missing"}</span>`);
        return `<div class="fg-branch" data-branch="${setup.coupler}" data-complete="${read.fit}">
          <strong>${setup.name} · ${format(setup.capacity)} lb</strong>
          <span>${steps.join(' <span class="fg-op">AND</span> ')}</span>
          <strong>${read.fit ? "Fits" : "No fit"}</strong>
        </div>`;
      }).join("");
      const message = complete.has(id) ? `Fits on the ${variant.plate === "Front" ? "front arms" : "rear hitch"}.` :
        "No fit. The front has the right mount. Only the rear can lift the weight.";
      get("#fg-joined").innerHTML = `<strong>${message}</strong> <code>UNION</code> combines complete matches from either end.`;
    }
    el.onchange = combine;
    combine();
  }

  function fan({ rows, swap, byMachine, m, v }) {
    const first = swap?.rule || "power";
    const order = [first, ...Object.keys(facets).filter(r => r !== first), "fit"];
    const itemName = item => byMachine ? item.id : item.name.split(" ")[0];
    const branch = (row, i) => {
      if (row.v.min === null && first === "power") return "";
      const end = (i + .5) * 1000 / rows.length;
      return `<path pathLength="1" class="${row.delta ? "fg-flip" : ""}" d="M500 0 C500 17 ${end} 18 ${end} 40" vector-effect="non-scaling-stroke"/>`;
    };
    const cells = rule => rows.map((row, i) => {
      const skip = rule === "power" && row.v.min === null;
      const changed = !skip && (row.result[rule] !== row.previous[rule] ||
        rule === "power" && row.previous.rates.join() !== row.result.rates.join());
      const state = skip ? "skip" : row.result[rule] ? "yes" : "no";
      return `<span class="fg-point" data-state="${state}" data-changed="${changed}" data-selected="${row.selected}"
        style="--fg-delay:${Math.round(Math.abs(i - (rows.length - 1) / 2) * 16)}ms"
        title="${html(label(row.item))} · ${skip ? "Skipped" : row.result[rule] ? "Pass" : "Fail"}"></span>`;
    }).join("");
    const caption = [];
    for (const delta of [1, -1]) {
      const names = rows.filter(r => r.delta === delta).map(r => itemName(r.item));
      if (names.length) caption.push(`${list.format(names)} ${delta === 1 ? "now" : "no longer"} ${names.length === 1 ? "fits" : "fit"}.`);
    }
    if (swap?.rule === "power" && byMachine) {
      const shared = rows.filter(r => r.result.power && r.previous.power && r.result.rates.length !== r.previous.rates.length);
      if (shared.length) {
        const gained = shared[0].result.rates.length > shared[0].previous.rates.length;
        caption.push(`${list.format(shared.map(r => itemName(r.item)))} ${gained ? "can now use either circuit" : "still work on standard flow"}.`);
      }
    }
    const source = byMachine ? m : v;
    const top = reading(source, byMachine ? "machine" : "variant", first);
    return `<figure class="fg-matrix" data-catalog="${byMachine}" data-run="${Boolean(swap)}" style="--fg-n:${rows.length}">
      <div aria-hidden="true">
        <div class="fg-stem"><strong>${html(top)}</strong>
          <svg viewBox="0 0 1000 40" preserveAspectRatio="none">${rows.map(branch).join("")}</svg>
        </div>
        ${order.map(rule => `<div class="fg-line" data-row="${rule}">
          <span>${facets[rule] || "Fit"}</span>${cells(rule)}
        </div>`).join("")}
        <div class="fg-line fg-ids"><span></span>${rows.map(row => `<span data-selected="${row.selected}" data-delta="${row.delta}">${html(itemName(row.item))}</span>`).join("")}</div>
      </div>
      <figcaption>${caption.length ? `<strong>${html(caption.join(" "))}</strong> ` : ""}
        Solid dots pass, open dots fail and blanks skip the check. ${swap ? "Rings mark changed links." : ""}
      </figcaption>
    </figure>`;
  }

  function measurements({ rows, swap }, engine) {
    function power({ v, result }) {
      if (v.min === null) return "Skipped";
      if (!result.power) return `Fail · ${describe(result, "power")}`;
      return result.motors.map(record => `${record.rate} gpm (+${format(record.flowMargin)})`).join("<br>") +
        `<br>${format(-result.motor.pressureMargin)} psi to limit`;
    }
    const cell = (title, value) => `<td data-label="${title}"><span>${value}</span></td>`;
    const body = rows.map(row => {
      const { item, selected, delta, m, v, result } = row;
      return `<tr data-current="${selected}">
        <th scope="row">${html(label(item))}${selected ? " (selected)" : ""}</th>
        ${cell("Mount", result.mount ? html(m.mount) : "No link")}
        ${cell("Power", power(row))}
        ${cell("Lift", describe(result, "lift"))}
        ${cell("Fit", delta > 0 ? "Added" : delta < 0 ? "Lost" : result.fit ? "Yes" : "No")}
      </tr>`;
    }).join("");
    return `
      <p>The graph keeps passing links. I show failed checks here to explain missing links. A hydraulic link records flow above the minimum and the difference from the pressure limit. The test rule allows 5% above the motor rating.</p>
      <table>
        <caption>${swap ? "Trial results" : "Current selection"} · ${rows.length} pairs</caption>
        <thead><tr><th scope="col">${rows[0].item.model ? "Configuration" : "Variant"}</th>
          <th scope="col"><code>can_connect</code></th><th scope="col"><code>can_power</code></th>
          <th scope="col"><code>can_lift</code></th><th scope="col"><code>compatible_with</code></th></tr></thead>
        <tbody>${body}</tbody>
      </table>
      <p>Mount links join shared interfaces and plates. This example uses direct connections.${engine ? "" : ' For the shop, I put each variant’s matching machine IDs into a <a href="#bloom-demo">Bloom filter</a>. Trials here leave that filter alone.'}</p>`;
  }

  function scheduler(panel, { machines, variants }, baseline) {
    const box = panel.querySelector("#fg-run");
    const committed = new Map();
    const fits = machines.map(m => ({
      type: "fit", read: () => variants.map(v => ({
        key: JSON.stringify(["compatible_with", m.id, v.id]),
        pass: lookup(committed, baseline.machines.get(m.id), baseline.variants.get(v.id)).fit
      }))
    }));
    const phases = [baseline.jobs, fits];
    const captions = ["Component checks", "Final matches"];
    const q = selector => box.querySelector(selector);
    box.innerHTML = `
      <p>My planner splits the work into shards. Each power shard checks one hydraulic system against every powered variant. The lift shards can run alongside them. A semaphore limits how many reads run at once.</p>
      <div class="fg-actions">
        <button type="button" id="fg-play">Run batch</button>
        <button type="button" id="fg-step">Step</button>
        <label>Read permits <select id="fg-permits">
          <option>1</option><option selected>2</option><option>3</option><option>4</option>
        </select></label>
      </div>
      <div id="fg-phases"></div>
      <p id="fg-progress" role="status" aria-atomic="true"></p>
      <p>This replay rebuilds the original sample with illustrative permit counts. It reuses the mount links. After Neptune Database and Neptune Analytics confirm the first bulk load, each fit shard looks up the required edges for one configuration.</p>`;

    const play = q("#fg-play");
    const permits = q("#fg-permits");
    const step = q("#fg-step");
    let phase, cursor, pending, counts, timer;
    function draw(note, recent = 0) {
      play.textContent = timer ? "Pause" : phase === phases.length ? "Replay" : cursor || phase ? "Resume" : "Run batch";
      step.disabled = Boolean(timer);
      step.textContent = phase === phases.length ? "Reset" : "Step";
      q("#fg-phases").innerHTML = phases.map((jobs, i) => {
        const done = phase > i;
        const markers = jobs.map((j, n) => {
          const state = done || i === phase && n < cursor - recent ? "ready" : i === phase && n < cursor ? "fresh" : "waiting";
          return `<span data-shard="${j.type}" data-progress="${state}">${j.type.at(0).toUpperCase()}</span>`;
        }).join("");
        return `<div class="fg-phase">
          <strong>${captions[i]}</strong>
          <div class="fg-shards" aria-hidden="true">${markers}</div>
          <span data-loaded="${done}">${done ? `${counts[i]} edges loaded` : phase === i && cursor === jobs.length ? "Ready to load" : "Load waiting"}</span>
        </div>`;
      }).join("");
      q("#fg-progress").textContent = note;
    }
    function stop() {
      clearTimeout(timer);
      timer = null;
      draw(q("#fg-progress").textContent);
    }
    function reset() {
      clearTimeout(timer);
      timer = null;
      phase = cursor = 0;
      pending = [];
      committed.clear();
      for (const [key, edge] of baseline.mounts) committed.set(key, edge);
      counts = [];
      draw(`${count(baseline.systems.size, "power shard")} and ${count(machines.length, "lift shard")} run first. The ${count(fits.length, "fit shard")} wait for the first load.`);
    }
    function advance() {
      if (phase === phases.length) return reset();
      const jobs = phases[phase];
      if (cursor < jobs.length) {
        const admitted = jobs.slice(cursor, cursor + Number(permits.value));
        for (const j of admitted) pending.push(...j.read());
        cursor += admitted.length;
        const waiting = jobs.length - cursor;
        draw(`${captions[phase]} · ${count(admitted.length, "read")} this step, ${cursor} of ${jobs.length} staged. ${waiting ? `${waiting} waiting.` : "The batch can load now."}`, admitted.length);
      } else {
        const approved = pending.filter(record => record.pass);
        const total = approved.length;
        counts.push(total);
        for (const record of approved) committed.set(record.key, record);
        pending = [];
        cursor = 0;
        phase++;
        if (phase === phases.length) {
          clearTimeout(timer);
          timer = null;
        }
        draw(phase === 1
          ? `First load confirmed. ${count(total, "component edge")} ready for the fit checks.`
          : `Second load confirmed. ${total} of ${machines.length * variants.length} possible pairs fit.`);
      }
    }
    function tick() {
      timer = setTimeout(tick, 620);
      advance();
    }
    play.onclick = () => {
      if (timer) return stop();
      if (phase === phases.length) reset();
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        while (phase < phases.length) advance();
      } else {
        tick();
      }
    };
    step.onclick = advance;
    permits.onchange = reset;
    panel.ontoggle = () => { if (!panel.open && timer) stop(); };
    reset();
    return stop;
  }

  let previous;
  window.fitGraph = data => {
    const el = document.getElementById("fit-graph");
    if (!el || !data.machine || !data.variant || data.variant.pending) return;
    previous?.stop();
    const opened = Array.from(el.querySelectorAll("details[open]"), section => section.id);
    const reuse = previous?.machines === data.machines && previous?.variants === data.variants && previous?.rules === data.rules;
    const baseline = reuse ? previous.baseline : buildGraph(data);
    const stop = makeController(el, data, baseline);
    for (const id of opened) el.querySelector(`#${id}`).open = true;
    previous = { machines: data.machines, variants: data.variants, rules: data.rules, baseline, stop };
  };
})();
