window.fitShopReady = (async function startFitStore() {
  "use strict";

  const { machines, products, variants, rules, evaluate, params, locations, buildIndex, collection, checkout, sales } = window.fitCatalog;
  const { fits, trace } = await buildIndex();
  const art = window.fitEquipment;
  const $ = id => document.getElementById(id);
  const format = number => number.toLocaleString("en-US", { maximumFractionDigits: 1 });
  const unit = (number, word) => `${format(number)} ${word}${number === 1 ? "" : "s"}`;
  const machineName = m => `${m.model} · ${m.name.toLowerCase()} · ${m.flow} gpm`;
  const machineFor = id => machines.find(m => m.id === id);
  const variantFor = id => products.flatMap(p => p.options).find(v => v.id === id);
  const productFor = v => products.find(p => p.name === v.product);
  const route = new URLSearchParams(location.search);
  const initial = variantFor(route.get("option")) || (location.hash === "#fit-graph" ? variantFor("M32") : variants[0]);
  const configured = machines.find(m => m.id === route.get("loader")) || machines[0];
  const state = {
    machine: configured, variant: initial, saved: [...new Set([...machines.slice(0, 2),configured])],
    compatible: false, stocked: false, query: "", sort: "featured", page: 1,
    choices: new Map([[initial.product, initial]]), detail: false, cart: [], orders: []
  };
  const dialog = $("store-dialog");
  let lastTrace;
  let lastMachine;
  let panel;
  let returnTo;

  function selectOption(value, label, selected) {
    return `<option value="${value}"${selected ? " selected" : ""}>${label}</option>`;
  }

  function optionLabel(m, v) {
    const hit = fits(m, v);
    const match = hit === true ? " · fits" : "";
    return v.name + (v.available ? match : " · out of stock");
  }

  function status(v, detail = false) {
    const m = state.machine;
    const hit = fits(m, v);
    const anyFit = productFor(v).options.some(other => fits(m, other));
    const verdict = hit === null ? "Fit unknown" : hit ? "Fits my machine" :
      anyFit ? "This option doesn’t fit. Other options do." : "Doesn’t fit my machine";
    const tone = hit === null ? "unknown" : hit ? "match" : anyFit ? "choice" : "no-match";
    return `<p class="store-fit ${tone}">${verdict}</p>` + (detail ? `<p class="fit-reason">${reason(m, v)}</p>` : "");
  }

  function reason(m, v) {
    const result = evaluate(m, v);
    if (result.fit === null) return "The supplier hasn’t provided enough data to check this attachment.";
    if (!result.mount) return `The ${v.mount.toLowerCase()} attachment needs a different mount. This loader has a ${m.mount.toLowerCase()} mount.`;
    if (!result.lift) return `At ${format(v.weight)} lb, this option is ${format(v.weight - m.lift)} lb over the loader’s rated capacity.`;
    if (!result.flow) {
      const above = result.rate > v.max;
      return `Your loader supplies ${result.rate} gpm, ${format(above ? result.rate - v.max : v.min - result.rate)} gpm ${above ? "above the maximum" : "below the minimum"}.`;
    }
    if (!result.pressure) return `The loader’s ${format(m.pressure)} psi exceeds the motor’s ${format(v.pressure)} psi rating.`;
    if (v.min === null) return "The mount and lift capacity match. This option doesn’t need hydraulic power.";
    return `The mount and lift capacity match. The ${result.rate} gpm setting is within the ${v.min}–${v.max} gpm range.`;
  }

  function variantSelect(product, options, v) {
    return `<select data-variant="${v.id}" aria-label="${product.name} ${product.label.toLowerCase()}">${
      options.map(o => selectOption(o.id, optionLabel(state.machine, o), v.id === o.id)).join("")
    }</select>`;
  }

  function addButton(v) {
    const canAdd = v.available && fits(state.machine, v);
    return `<button type="button" class="shop-action" data-add="${v.id}" ${canAdd ? "" : "disabled"}>Add to cart</button>`;
  }

  function renderCard({ product, options }) {
    const choice = state.variant.product === product.name ? state.variant : state.choices.get(product.name);
    const v = options.includes(choice) ? choice : options[0];
    const canAdd = v.available && fits(state.machine, v);
    return `<article class="product-choice">
      <h4><button type="button" data-product="${v.id}">${art(product.drawing)}<span>${product.name}</span></button></h4>
      <p class="store-spec">${format(v.weight)} lb · ${v.available ? "In stock" : "Out of stock"}</p>
      ${variantSelect(product, options, v)}
      ${status(v)}
      ${canAdd ? addButton(v) : `<button class="store-more" type="button" data-product="${v.id}">${product.options.length > 1 ? "View options" : "View details"} →</button>`}
    </article>`;
  }

  function renderDetail(v) {
    const product = productFor(v);
    const flow = v.pending ? "Unknown" : v.min === null ? "None required" : `${v.min}–${v.max} gpm`;
    const pressure = v.pending ? "Unknown" : v.pressure === null ? "None required" : `${format(v.pressure)} psi`;
    $("product").innerHTML = `
      <button type="button" class="store-link" id="back-list">← All attachments</button>
      <div class="product-view">
        <div class="product-art">${art(product.drawing)}</div>
        <div class="product-copy">
          <h3 id="detail-title" tabindex="-1">${product.name}</h3>
          <p>${product.description}</p>
          <label>${product.label}${variantSelect(product, product.options, v)}</label>
          ${status(v, true)}
          <p class="store-spec">SKU ${v.id} · ${v.available ? "In stock" : "Out of stock"}</p>
          ${addButton(v)}
        </div>
        <dl class="product-specs">
          <div><dt>Mount</dt><dd>${v.mount}</dd></div>
          <div><dt>Weight</dt><dd>${format(v.weight)} lb</dd></div>
          <div><dt>Flow</dt><dd>${flow}</dd></div>
          <div><dt>Max pressure</dt><dd>${pressure}</dd></div>
        </dl>
      </div>`;
  }

  function renderListing() {
    const { rows, pages, current, items } = collection(state, fits);
    state.page = current;
    $("shop-caption").dataset.empty = String(!items.length);
    const selectedRow = items.find(row => row.product === productFor(state.variant)) || items[0];
    if (selectedRow && !selectedRow.options.includes(state.variant)) {
      const remembered = state.choices.get(selectedRow.product.name);
      state.variant = selectedRow.options.includes(remembered) ? remembered : selectedRow.options[0];
    }
    $("catalog-count").textContent = `${rows.length} of ${products.length} products`;
    $("products").innerHTML = items.length ? items.map(renderCard).join("") :
      `<div class="store-empty"><p>No products match these choices.</p>
        <button type="button" class="store-link" id="clear-filters">Clear search and filters</button></div>`;
    $("pager").hidden = pages <= 1;
    $("prev-page").disabled = current === 1;
    $("next-page").disabled = current === pages;
    $("page-number").textContent = `Page ${current} of ${pages}`;
  }

  function renderSaved() {
    $("saved-machines").innerHTML = state.saved.map(m => `
      <label><input type="radio" name="loader" value="${m.id}" ${m === state.machine ? "checked" : ""}>
      <span>${m.model}<small>${m.name} · ${m.flow} gpm</small></span></label>`).join("");
    $("manage-machines").textContent = state.saved.length === machines.length ? "Manage machines" : "Add a machine";
  }

  function renderStore() {
    $("shop-search").value = state.query;
    $("shop-sort").value = state.sort;
    $("compatible").checked = state.compatible;
    $("stocked").checked = state.stocked;
    $("listing").hidden = state.detail;
    $("product").hidden = !state.detail;
    $("shop-filters").hidden = state.detail;
    if (state.detail) {
      $("products").replaceChildren();
      renderDetail(state.variant);
    } else {
      $("product").replaceChildren();
      renderListing();
    }
    renderInspection();
  }

  function renderInspection() {
    const v = state.variant;
    const m = state.machine;
    const caption = $("shop-caption");
    const prefix = !state.detail && caption.dataset.empty === "true" ? "Last checked" : "Checking";
    caption.textContent = v.pending ?
      `${v.product} has no fit data yet.` : `${prefix} ${v.product.toLowerCase()} · ${v.name}`;
    $("trace-example").hidden = !v.pending;
    $("shop-live").querySelectorAll(".shop-bottom a").forEach(a => { a.hidden = !!v.pending; });
    $("fit-graph").hidden = !!v.pending;
    $("bloom-demo").hidden = !!v.pending;
    if (v.pending || (lastTrace === v && lastMachine === m)) return;
    lastMachine = m;
    lastTrace = v;
    renderBloom(m, v);
    window.fitGraph?.({ machine: m, variant: v, machines, variants, evaluate, rules, select: fromGraph });
  }

  function choose(v) {
    state.variant = v;
    state.choices.set(v.product, v);
  }

  function changeMachine(m) {
    state.machine = m;
    if (!state.saved.includes(m)) state.saved.push(m);
    state.page = 1;
    renderSaved();
  }

  function clearFilters() {
    Object.assign(state, { compatible: false, stocked: false, query: "", page: 1 });
  }

  function fromGraph(m, v) {
    const anchor = $("fit-graph");
    const before = anchor.getBoundingClientRect().top;
    choose(v);
    changeMachine(m);
    if (!state.detail) {
      if (!collection(state, fits).rows.some(row => row.options.includes(v))) clearFilters();
      const rank = collection(state, fits).rows.findIndex(row => row.options.includes(v));
      state.page = Math.floor(rank / 6) + 1;
    }
    renderStore();
    const delta = anchor.getBoundingClientRect().top - before;
    if (delta && before < window.innerHeight) window.scrollBy(0, delta);
  }

  function renderBloom(m, v) {
    const { bit, encoded, m: size, k, probe, hit } = trace(m, v);
    const on = probe.filter(bit).length;
    $("probe-machine").value = m.id;
    $("probe-variant").value = v.id;
    $("probe-id").textContent = m.id;
    $("bit-grid").innerHTML = Array.from({ length: size }, (_, i) =>
      `<span class="${bit(i) ? "set" : ""} ${probe.includes(i) ? "look" : ""}"></span>`).join("");
    $("bit-answer").textContent = `${on} of ${k} bits set. ${hit ? "The filter keeps this option." : "The filter rules this option out."}`;
    const stored = machines.filter(machine => evaluate(machine, v).fit).length;
    $("bit-reason").textContent = !stored ?
      "None of these four machine configurations fit this option. The whole filter is empty." :
      hit ? "All the positions are set. That’s a possible match. Other IDs could have set those bits." :
      `Bit ${probe.find(i => !bit(i))} is empty. That’s enough to know the machine ID wasn’t added.`;
    $("bit-compare").textContent = reason(m, v);
    $("filter-size").textContent = `The ${v.id} variant uses ${size} bits (${size / 8} bytes before encoding). Seeded SHA-256 hashes give this machine the positions ${probe.join(", ")}.`;
    $("filter-value").textContent = encoded;
    const large = params(5000);
    $("filter-scale").textContent = `I aimed for one false positive per million checks of IDs outside the set. At 5,000 IDs the sizing formula gives ${format(large.m / 8)} bytes. This version caps the checks at ${large.k} positions, so its error rate can exceed that target.`;
  }

  function cartCounts() {
    $("cart-count").textContent = `(${state.cart.reduce((n, item) => n + item.quantity, 0)})`;
    $("order-count").textContent = `(${state.orders.length})`;
  }

  function machinePanel() {
    const free = machines.find(m => !state.saved.includes(m)) || state.machine;
    const models = [...new Set(machines.map(m => m.model))];
    return `<label>Machine type<select id="model">${models.map(name => selectOption(name, name, name === free.model)).join("")}</select></label>
      <label>Configuration<select id="configuration"></select></label>
      <p class="store-spec" id="configuration-info"></p>
      <button type="button" class="shop-action" id="save-machine">Use this machine</button>
      <h3>Saved in this tab</h3>
      ${state.saved.map(m => `<div class="saved-row"><span>${machineName(m)}</span>${
        m !== state.machine ? `<button class="store-link" type="button" data-remove-machine="${m.id}">Remove</button>` : "<strong>Selected</strong>"
      }</div>`).join("")}`;
  }

  function updateConfiguration() {
    const m = machineFor($("configuration").value);
    $("configuration-info").textContent = `${m.mount} mount · ${format(m.lift)} lb capacity · ${format(m.pressure)} psi`;
    $("save-machine").textContent = state.saved.includes(m) ? "Use this machine" : "Save and use this machine";
  }

  function modelOptions() {
    const configs = machines.filter(m => m.model === $("model").value);
    const first = configs.find(m => !state.saved.includes(m)) || configs[0];
    $("configuration").innerHTML = configs.map(m => selectOption(m.id, `${m.name} · ${m.flow} gpm`, first === m)).join("");
    updateConfiguration();
  }

  function cartPanel(review) {
    if (!state.cart.length) return `<p>Your cart is empty.</p><button class="shop-action" type="button" data-done>Browse attachments</button>`;
    const m = state.machine;
    const ready = !!checkout(m, state.cart);
    const heading = review ? `<p>${machineName(m)}</p><code>${m.id}</code>` :
      `<label>Your machine<select id="cart-machine">${state.saved.map(s => selectOption(s.id, machineName(s), s === m)).join("")}</select></label>`;
    const items = state.cart.map(({ variant: v, quantity }) =>
      `<div class="cart-row">
        ${art(productFor(v).drawing)}
        <div><h3>${v.product}</h3>
          <p>${v.name} · ${v.id}${review ? " · Qty " + quantity : ""}</p>
          ${status(v)}
          ${fits(m, v) ? "" : `<p>${reason(m, v)}</p>`}
          ${review ? "" : `<div class="quantity">
            <button type="button" data-minus="${v.id}" aria-label="One fewer ${v.product}" ${quantity === 1 ? "disabled" : ""}>−</button>
            <span>${quantity}</span>
            <button type="button" data-plus="${v.id}" aria-label="One more ${v.product}">+</button>
            <button type="button" class="store-link" data-remove="${v.id}">Remove</button>
          </div>`}
        </div>
      </div>`).join("");
    return `${heading}${items}
      <p>${ready ? "This sample order stays here. No payment or shipping details are needed." :
        "The machine has changed. Switch back or remove the options that don’t fit."}</p>
      <button class="shop-action" type="button" ${ready ? "" : "disabled"} id="${review ? "place-order" : "checkout"}">${review ? "Place sample order" : "Checkout →"}</button>
      ${review ? '<button type="button" class="store-link" id="edit-cart">Back to cart</button>' : '<button type="button" class="store-link" data-done>Keep shopping</button>'}`;
  }

  function orderPanel(placed) {
    if (!state.orders.length) return `<p>No sample orders yet. Choose a matching option and finish checkout to see how the machine ID follows the order.</p>
      <button type="button" data-done class="shop-action">Browse attachments</button>`;
    const groups = sales(state.orders);
    const latest = state.orders.length;
    const receipt = order => {
      const m = machineFor(order.machineId);
      return `<p>${machineName(m)}</p><code>${order.machineId}</code>
        ${order.lines.map(({ sku, quantity }) => {
          const v = variantFor(sku);
          return `<div class="order-line"><strong>${quantity} × ${v.product} · ${v.name} · ${sku}</strong>
            <p>${evaluate(m, v).fit ? "Fits." : "Hold for review."} ${reason(m, v)}</p></div>`;
        }).join("")}`;
    };
    return `${placed ? '<p>Sample order ' + latest + ' saved in this tab.</p>' : ""}
      <h3>Fulfillment check</h3>
      <p>The team can look up the saved machine ID and check each option before shipping.</p>
      ${receipt(state.orders.at(-1))}
      ${state.orders.slice(0, -1).map((order, i) => `<details><summary>Sample order ${i + 1}</summary>${receipt(order)}</details>`).join("")}
      <h3>Purchases by machine</h3>
      ${groups.map(row => `<div class="sales-row"><span>${machineName(row.machine)}</span><strong>${unit(row.count, "order")} · ${unit(row.units, "item")}</strong></div>`).join("")}
      <p class="store-spec">Only the sample orders in this tab count. Reloading clears them.</p>
      <button type="button" data-done class="shop-action">Keep shopping</button>`;
  }

  function showPanel(next, focus) {
    panel = next;
    const titles = { machines: state.saved.length < machines.length ? "Add a machine" : "Manage machines",
      cart: "Your cart", checkout: "Sample checkout", orders: "Sample orders", placed: "Order saved" };
    $("dialog-title").textContent = titles[next];
    $("dialog-content").innerHTML = next === "machines" ? machinePanel() :
      next === "cart" || next === "checkout" ? cartPanel(next === "checkout") : orderPanel(next === "placed");
    if (next === "machines") modelOptions();
    if (!dialog.open) {
      returnTo = document.activeElement;
      dialog.showModal();
    }
    (focus && dialog.querySelector(focus) || $("dialog-title")).focus();
  }

  function closePanel() {
    dialog.close();
    if (returnTo?.isConnected) returnTo.focus({ preventScroll: true });
    else $("open-cart").focus({ preventScroll: true });
  }

  function updateCart(id, amount, focus) {
    const line = state.cart.find(row => row.variant.id === id);
    if (line) line.quantity = amount === null ? 0 : line.quantity + amount;
    else if (amount > 0) state.cart.push({ variant: variantFor(id), quantity: amount });
    state.cart = state.cart.filter(row => row.quantity > 0);
    cartCounts();
    showPanel("cart", focus);
  }

  function showPage(page) {
    state.page = page;
    state.detail = false;
    renderStore();
    $("catalog-count").focus();
  }

  $("shop-search").addEventListener("input", event => {
    state.query = event.target.value;
    state.detail = false;
    state.page = 1;
    renderStore();
  });

  $("shop-live").addEventListener("change", event => {
    const input = event.target;
    if (input.name === "loader") {
      changeMachine(machineFor(input.value));
      renderStore();
      $("saved-machines").querySelector(":checked").focus({ preventScroll: true });
    } else if (input.id === "model") modelOptions();
    else if (input.id === "configuration") updateConfiguration();
    else if (input.id === "cart-machine") {
      changeMachine(machineFor(input.value));
      renderStore();
      showPanel("cart", "#cart-machine");
    } else if (input.hasAttribute("data-variant")) {
      const v = variantFor(input.value);
      choose(v);
      renderStore();
      $("shop-view").querySelector(`[data-variant="${v.id}"]`).focus({ preventScroll: true });
      $("shop-status").textContent = `${v.product} ${v.name}. ${reason(state.machine, v)}`;
    } else if (["shop-sort", "stocked", "compatible"].includes(input.id)) {
      state.compatible = $("compatible").checked;
      state.stocked = $("stocked").checked;
      state.sort = $("shop-sort").value;
      state.page = 1;
      renderStore();
    }
  });

  $("shop-live").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    const { product, add, removeMachine, plus, minus, remove } = button.dataset;
    if (product) {
      choose(variantFor(product));
      state.detail = true;
      renderStore();
      $("detail-title").focus();
    } else if (add) {
      const v = variantFor(add);
      if (v.available && fits(state.machine, v)) {
        choose(v);
        renderInspection();
        updateCart(add, 1);
      }
    } else if (removeMachine) {
      state.saved = state.saved.filter(m => m.id !== removeMachine);
      renderSaved();
      showPanel("machines");
    } else if (plus) updateCart(plus, 1, `[data-plus="${plus}"]`);
    else if (minus) updateCart(minus, -1, `[data-minus="${minus}"]:enabled, [data-plus="${minus}"]`);
    else if (remove) updateCart(remove, null);
    else if (button.hasAttribute("data-done")) closePanel();
    else if (button.id === "open-cart" || button.id === "edit-cart") showPanel("cart");
    else if (button.id === "open-orders") showPanel("orders");
    else if (button.id === "manage-machines") showPanel("machines");
    else if (button.id === "trace-example") {
      fromGraph(machines[0], variantFor("M32"));
      $("fit-graph").scrollIntoView();
    }
    else if (button.id === "close-dialog") closePanel();
    else if (button.id === "checkout" && checkout(state.machine, state.cart)) showPanel("checkout");
    else if (button.id === "place-order" && panel === "checkout") {
      const order = checkout(state.machine, state.cart);
      if (!order) return;
      state.orders.push(order);
      state.cart = [];
      cartCounts();
      showPanel("placed");
    } else if (button.id === "save-machine") {
      changeMachine(machineFor($("configuration").value));
      renderStore();
      closePanel();
      $("saved-machines").querySelector(":checked").focus();
    } else if (button.id === "next-page") showPage(state.page + 1);
    else if (button.id === "prev-page") showPage(state.page - 1);
    else if (button.id === "back-list") {
      const rank = collection(state, fits).rows.findIndex(row => row.product === productFor(state.variant));
      showPage(rank < 0 ? state.page : Math.floor(rank / 6) + 1);
    }
    else if (button.id === "clear-filters") {
      clearFilters();
      showPage(1);
    }
  });

  const collisionChecks = new Map();
  const bucket = variantFor("BP");
  const owner = machines.find(m => evaluate(m, bucket).fit);
  for (const size of [4, 8]) {
    const inserted = await locations(owner.id, size, 2);
    const tested = await locations(machines[0].id, size, 2);
    collisionChecks.set(size, { inserted, tested });
  }
  function collision() {
    const size = Number($("collision").querySelector(":checked").value);
    const { inserted, tested } = collisionChecks.get(size);
    const hit = tested.every(bit => inserted.includes(bit));
    $("trial-bits").innerHTML = Array.from({ length: size }, (_, i) =>
      `<span class="${inserted.includes(i) ? "set" : ""} ${tested.includes(i) ? "look" : ""}">${i}</span>`).join("");
    const outcome = hit ? "Both are set. That’s a false positive." :
      `Bit ${tested.find(i => !inserted.includes(i))} is empty, so the filter rules out the bucket.`;
    $("collision-result").textContent =
      `The mini loader sets bits ${inserted.join(" and ")}. The track loader checks ${tested.join(" and ")}. ${outcome}`;
  }
  $("collision").addEventListener("change", collision);
  collision();

  $("probe-machine").innerHTML = machines.map(m => selectOption(m.id, machineName(m))).join("");
  $("probe-variant").innerHTML = variants.map(v => selectOption(v.id, `${v.product} · ${v.name}`)).join("");
  for (const id of ["probe-machine", "probe-variant"]) {
    $(id).addEventListener("change", () => {
      const before = $("bloom-demo").getBoundingClientRect().top;
      const graphBefore = $("fit-graph").getBoundingClientRect().top;
      fromGraph(machineFor($("probe-machine").value), variantFor($("probe-variant").value));
      const delta = $("bloom-demo").getBoundingClientRect().top - before;
      if (delta && graphBefore < window.innerHeight) window.scrollBy(0, delta);
    });
  }

  $("shop-live").hidden = false;
  $("shop-fallback").hidden = true;
  renderSaved();
  const rank = products.findIndex(p => p.name === initial.product);
  state.page = Math.floor(rank / 6) + 1;
  renderStore();
  function jump() {
    const target = $(location.hash.slice(1));
    if (!target) return;
    const group = target.closest("details");
    if (group) group.open = true;
    target.scrollIntoView();
  }
  window.addEventListener("hashchange", jump);
  if (location.hash) jump();
})();
