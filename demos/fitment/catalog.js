(() => {
  "use strict";

  function machine(id, model, name, flows, pressure, lift, mount) {
    return { id: "gid://shopify/Metaobject/" + id, model, name, flow: flows.at(-1), flows, pressure, lift, mount };
  }

  const machines = [
    machine(1001, "Track loader", "Standard flow", [23], 3500, 3475, "Universal"),
    machine(1002, "Track loader", "High flow", [23, 36.6], 3500, 3475, "Universal"),
    machine(2001, "Mini loader", "Mini universal", [12], 2900, 550, "Mini universal"),
    machine(2002, "Mini loader", "Pin mount", [12], 2900, 550, "Pin mount")
  ];

  function option(id, name, weight, mount, min = null, max = null, pressure = null, available = true) {
    return { id, name, weight, mount, min, max, pressure, available };
  }

  function product(name, drawing, label, description, options) {
    return { name, drawing, label, description, options: options.map(v => ({ ...v, product: name })) };
  }

  const products = [
    product("Brush mulcher", "mulcher", "Motor", "Clear brush with a rotating drum. The motor sets the range of hydraulic flow this attachment accepts.", [
      option("M08", "8–20 gpm", 3000, "Universal", 8, 20, 3500),
      option("M12", "12–25 gpm", 3000, "Universal", 12, 25, 3500),
      option("M32", "32–40 gpm", 3000, "Universal", 32, 40, 3500)
    ]),
    product("Pallet forks", "forks", "Fork length", "Move palletized loads. The frame and forks attach directly to the loader.", [
      option("F48", "48 in", 520, "Universal"),
      option("F60", "60 in", 680, "Universal", null, null, null, false)
    ]),
    product("Mini auger", "auger", "Mount", "Bore narrow holes for fence posts. Both drives use the same motor with different mounting plates.", [
      option("AU", "Mini universal", 500, "Mini universal", 11.5, 14, 2900),
      option("AP", "Pin mount", 500, "Pin mount", 11.5, 14, 2900)
    ]),
    product("Grading bucket", "bucket", "Bucket width", "Spread gravel or level loose soil with a flat edge. The wider bucket uses the same mount.", [
      option("B72", "72 in", 840, "Universal"),
      option("B84", "84 in", 1020, "Universal")
    ]),
    product("Stump grinder", "grinder", "Motor", "Grind stumps with a toothed wheel. Both models require high flow.", [
      option("G32", "32–40 gpm", 1430, "Universal", 32, 40, 3500),
      option("G34", "34–42 gpm", 1590, "Universal", 34, 42, 3500)
    ]),
    product("Root grapple", "grapple", "Jaw width", "Gather branches and roots. The supplier hasn’t provided hydraulic specifications for this model.", [
      { id: "R60", name: "60 in", weight: 940, mount: "Universal", pending: true, available: true }
    ]),
    product("Power broom", "broom", "Brush width", "Sweep loose material from a paved surface. The two sizes use different motors.", [
      option("S60", "60 in", 910, "Universal", 20, 30, 3500),
      option("S84", "84 in", 1250, "Universal", 32, 40, 3500)
    ]),
    product("Mini bucket", "bucket", "Mount", "A light bucket for a mini loader. Choose the plate that matches your machine.", [
      option("BU", "Mini universal", 320, "Mini universal"),
      option("BP", "Pin mount", 320, "Pin mount")
    ]),
    product("Snow blade", "blade", "Blade width", "Angle the blade hydraulically to move snow to one side.", [
      option("P72", "72 in", 1100, "Universal", 20, 40, 3500, false),
      option("P84", "84 in", 1320, "Universal", 20, 40, 3500, false)
    ]),
    product("Auger drive", "auger", "Motor", "Drive earth augers for larger holes. Each drive has its own pressure rating.", [
      option("D20", "20–40 gpm", 740, "Universal", 20, 40, 3500),
      option("D12", "12–25 gpm", 610, "Universal", 12, 25, 2000)
    ]),
    product("Mini forks", "forks", "Mount", "Short forks on a compact frame for moving pallets in tight spaces.", [
      option("FU", "Mini universal", 290, "Mini universal"),
      option("FP", "Pin mount", 290, "Pin mount", null, null, null, false)
    ]),
    product("Rock bucket", "rock", "Bucket width", "Separate rocks from soil with widely spaced tines. Check the larger bucket’s weight.", [
      option("K78", "78 in", 3000, "Universal"),
      option("K96", "96 in", 4000, "Universal")
    ])
  ];

  const variants = products.flatMap(p => p.options).filter(v => !v.pending);
  const rules = {
    mount: (m, v) => m.mount === v.mount,
    lift: (m, v) => v.weight <= m.lift,
    power(m, v) {
      const passive = v.min === null;
      const modes = m.flows.filter(rate => rate >= v.min && rate <= v.max);
      const match = modes.at(-1);
      const flow = passive || match !== undefined;
      const pressure = passive || m.pressure <= v.pressure * 1.05;
      const gap = rate => Math.max(v.min - rate, rate - v.max, 0);
      const rate = flow ? match ?? m.flow : m.flows.reduce((a, b) => gap(a) <= gap(b) ? a : b);
      const rates = pressure && !passive ? modes : [];
      return { flow, pressure, rate, rates, power: flow && pressure };
    }
  };

  function evaluate(m, v) {
    if (v.pending) return { fit: null };
    const mount = rules.mount(m, v);
    const lift = rules.lift(m, v);
    const power = rules.power(m, v);
    return { mount, lift, ...power, fit: mount && lift && power.power };
  }

  function params(n) {
    const bits = Math.ceil(-Math.max(1, n) * Math.log(1e-6) / Math.LN2 ** 2);
    const m = Math.max(256, 32 * Math.ceil(bits / 32));
    const k = n ? Math.min(10, Math.max(4, Math.round(m / n * Math.LN2))) : 4;
    return { m, k };
  }

  async function locations(id, m, k) {
    const positions = new Set();
    for (let seed = 0; positions.size < k; seed++) {
      const text = new TextEncoder().encode("compat-bloom-v2|" + id + "|" + seed);
      const digest = await crypto.subtle.digest("SHA-256", text);
      const hash = new DataView(digest).getBigUint64(0, true);
      positions.add(Number(hash % BigInt(m)));
    }
    return Array.from(positions);
  }

  function encode(value) {
    return btoa(value).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  }

  function decode(value) {
    return atob(value.replaceAll("-", "+").replaceAll("_", "/"));
  }

  function project(ids, positions) {
    const { m, k } = params(ids.length);
    const bits = new Uint8Array(m / 8);
    for (const id of ids) {
      for (const i of positions(id, m, k)) bits[i >> 3] |= 1 << (i & 7);
    }
    const b = encode(String.fromCharCode(...bits));
    return "v2:" + encode(JSON.stringify({ v: 2, m, k, b }));
  }

  function unpack(encoded) {
    const { m, k, b } = JSON.parse(decode(encoded.slice(3)));
    const bits = Uint8Array.from(decode(b), c => c.charCodeAt(0));
    return { m, k, encoded, bit: i => (bits[i >> 3] >> (i & 7)) & 1 };
  }

  async function buildIndex() {
    const pairs = variants.map(v => [v, machines.filter(m => evaluate(m, v).fit).map(m => m.id)]);
    const sizes = [...new Set(pairs.map(([, ids]) => params(ids.length).m))];
    const cache = new Map();
    await Promise.all(sizes.flatMap(size => machines.map(async machine => {
      const key = machine.id + "/" + size;
      cache.set(key, await locations(machine.id, size, 10));
    })));
    const positions = (id, m, k) => cache.get(id + "/" + m).slice(0, k);
    const index = new Map(pairs.map(([v, ids]) => [v.id, unpack(project(ids, positions))]));
    const trace = (machine, variant) => {
      const filter = index.get(variant.id);
      if (!filter) return null;
      const probe = positions(machine.id, filter.m, filter.k);
      return { ...filter, probe, hit: probe.every(filter.bit) };
    };
    return { trace, fits: (m, v) => trace(m, v)?.hit ?? null };
  }

  function collection({ machine, query, compatible, stocked, sort, page }, fits) {
    const search = query.trim().toLowerCase();
    const rows = products.flatMap(product => {
      const options = product.options.filter(v =>
        (!stocked || v.available) && (!compatible || fits(machine, v) === true) &&
        [product.name, v.id, v.name].join(" ").toLowerCase().includes(search)
      );
      return options.length ? [{ product, options }] : [];
    });
    if (sort === "name") rows.sort((a, b) => a.product.name.localeCompare(b.product.name, "en"));
    if (sort === "weight") rows.sort((a, b) => Math.min(...a.options.map(v => v.weight)) - Math.min(...b.options.map(v => v.weight)));
    const pages = Math.ceil(rows.length / 6);
    const current = Math.max(1, Math.min(page, pages));
    return { rows, pages, current, items: rows.slice((current - 1) * 6, current * 6) };
  }

  function checkout(machine, cart) {
    if (!cart.length || cart.some(({ variant, quantity }) =>
      !Number.isInteger(quantity) || quantity < 1 || !variant.available || evaluate(machine, variant).fit !== true
    )) return null;
    return {
      machineId: machine.id,
      lines: cart.map(({ variant, quantity }) => ({ sku: variant.id, quantity }))
    };
  }

  function sales(orders) {
    return machines.map(m => {
      const byMachine = orders.filter(order => order.machineId === m.id);
      const units = byMachine.flatMap(order => order.lines).reduce((total, line) => total + line.quantity, 0);
      return { machine: m, count: byMachine.length, units };
    }).filter(s => s.count);
  }

  window.fitCatalog = { machines, products, variants, rules, evaluate, params, locations, project, buildIndex, collection, checkout, sales };
})();
