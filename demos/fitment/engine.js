(() => {
  "use strict";
  const {machines, variants, evaluate, rules} = window.fitCatalog;
  const byId = id => document.getElementById(id);
  const choice = byId("machine-type");
  const part = byId("product-type");
  const options = variants.filter(x => !x.pending);
  const params = new URLSearchParams(location.search);
  machines.forEach(m => choice.add(new Option(m.model + " · " + m.name, m.id)));
  options.forEach(v => part.add(new Option(v.product + " · " + v.name, v.id)));
  const link = byId("open-sample");
  const url = new URL(link.href);
  const current = () => select(machines[choice.selectedIndex], options[part.selectedIndex]);
  function select(machine, variant) {
    choice.value = machine.id;
    part.value = variant.id;
    url.searchParams.set("loader",machine.id);
    url.searchParams.set("option",variant.id);
    link.href = url.href;
    window.fitGraph({machine,variant,machines,variants,evaluate,rules,select});
  }
  [choice,part].forEach(el => el.addEventListener("change",current));
  const start = () => select(machines[0], options.find(v=>v.id==="M32"));
  byId("original-pair").addEventListener("click",start);
  if (params.has("option")) {
    select(machines.find(m=>m.id===params.get("loader"))||machines[0],options.find(v=>v.id===params.get("option"))||options[0]);
  } else start();
  byId("engine-controls").hidden=false;
  function point() {
    const anchor=byId(location.hash.slice(1));
    if (!anchor) return;
    const details=anchor.closest('details');
    if (details) details.open=true;
    if (location.hash !== "#top") anchor.scrollIntoView();
  }
  window.addEventListener('hashchange',point);
  document.fonts.ready.then(point);
})();
