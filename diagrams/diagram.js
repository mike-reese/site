// Draws a diagram's arrows over its CSS layout, then checks the fit. A page calls
// `diagram(draw)`; `draw(d)` may nudge elements into line, then draws with `d.arrow`.
// The check puts every problem in `window.diagramProblems`, and render.cjs refuses to save
// an image that has any: text overlapping text, text outside its box, boxes overlapping,
// or an arrow crossing text or a box it does not connect.
const SVG = "http://www.w3.org/2000/svg";

function diagram(draw) {
  document.fonts.ready.then(() => {
    const fig = document.querySelector(".fig");
    const svg = document.createElementNS(SVG, "svg");
    svg.classList.add("arrows");
    fig.append(svg);
    const segments = [];

    const rect = (el) => {
      const r = el.getBoundingClientRect();
      const o = fig.getBoundingClientRect();
      return { left: r.left - o.left, top: r.top - o.top, right: r.right - o.left, bottom: r.bottom - o.top };
    };
    const $ = (sel) => fig.querySelector(sel);

    // `points` is a polyline; `head` is "end", "both" or "none"; `ends` are the elements it connects.
    const arrow = (points, { head = "end", color = "var(--line)", dash = null, ends = [] } = {}) => {
      const path = document.createElementNS(SVG, "polyline");
      path.setAttribute("points", points.map((p) => p.join(",")).join(" "));
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", color);
      path.setAttribute("stroke-width", "1.5");
      if (dash) path.setAttribute("stroke-dasharray", dash);
      svg.append(path);
      if (head === "end" || head === "both") tip(points.at(-2), points.at(-1), color);
      if (head === "both") tip(points[1], points[0], color);
      for (let i = 1; i < points.length; i++) segments.push({ a: points[i - 1], b: points[i], ends });
    };

    // A filled arrowhead whose point sits exactly on `to`; the line underneath stops at its base.
    const tip = (from, to, color) => {
      const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
      const len = Math.hypot(dx, dy);
      const [ux, uy] = [dx / len, dy / len];
      const [bx, by] = [to[0] - ux * 9, to[1] - uy * 9];
      const head = document.createElementNS(SVG, "polygon");
      head.setAttribute("points", `${to} ${bx - uy * 4.5},${by + ux * 4.5} ${bx + uy * 4.5},${by - ux * 4.5}`);
      head.setAttribute("fill", color);
      svg.append(head);
    };

    draw({ fig, $, rect, arrow });
    window.diagramProblems = check(fig, rect, segments);
    document.body.dataset.ready = "1";
  });
}

function check(fig, rect, segments) {
  const problems = [];
  const boxes = [...fig.querySelectorAll(".box, .slot")];
  const inner = (el) => {
    const r = rect(el);
    return {
      left: r.left + el.clientLeft,
      top: r.top + el.clientTop,
      right: r.left + el.clientLeft + el.clientWidth,
      bottom: r.top + el.clientTop + el.clientHeight,
    };
  };
  // The content box: text must also stay out of the padding.
  const content = (el) => {
    const r = inner(el);
    const cs = getComputedStyle(el);
    return {
      left: r.left + parseFloat(cs.paddingLeft),
      top: r.top + parseFloat(cs.paddingTop),
      right: r.right - parseFloat(cs.paddingRight),
      bottom: r.bottom - parseFloat(cs.paddingBottom),
    };
  };
  const hit = (a, b, gap = 0) =>
    a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom + gap && b.top < a.bottom + gap;
  const name = (el) => el.id || el.className || el.tagName;

  // Every line of every text node, with the box that must hold it.
  const texts = [];
  const walk = document.createTreeWalker(fig, NodeFilter.SHOW_TEXT);
  const o = fig.getBoundingClientRect();
  while (walk.nextNode()) {
    const node = walk.currentNode;
    if (!node.data.trim() || node.parentElement.closest("svg")) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      if (r.width === 0) continue;
      const box = { left: r.left - o.left, top: r.top - o.top, right: r.right - o.left, bottom: r.bottom - o.top };
      texts.push({ box, node, holder: node.parentElement.closest(".box, .slot, .fig"), text: node.data.trim() });
    }
  }

  for (const t of texts) {
    const room = content(t.holder);
    if (t.box.left < room.left - 0.5 || t.box.right > room.right + 0.5 || t.box.top < room.top - 0.5 || t.box.bottom > room.bottom + 0.5)
      problems.push(`text "${t.text}" leaves ${name(t.holder)}`);
  }
  for (let i = 0; i < texts.length; i++)
    for (let j = i + 1; j < texts.length; j++) {
      const [a, b] = [texts[i], texts[j]];
      if (a.node !== b.node && hit(a.box, b.box, -0.5)) problems.push(`text "${a.text}" overlaps "${b.text}"`);
    }
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const [a, b] = [boxes[i], boxes[j]];
      if (!a.contains(b) && !b.contains(a) && hit(rect(a), rect(b), -0.5)) problems.push(`${name(a)} overlaps ${name(b)}`);
    }

  // Each arrow segment, widened by its head, must keep 3px from any text and stay out of
  // every box except the ones it connects and their ancestors. Slots hold arrow labels, so
  // an arrow may pass through its slot's lane.
  for (const s of segments) {
    const line = {
      left: Math.min(s.a[0], s.b[0]) - 4.5,
      right: Math.max(s.a[0], s.b[0]) + 4.5,
      top: Math.min(s.a[1], s.b[1]) - 4.5,
      bottom: Math.max(s.a[1], s.b[1]) + 4.5,
    };
    for (const t of texts) if (hit(line, t.box, 3)) problems.push(`an arrow crosses text "${t.text}"`);
    for (const el of boxes) {
      if (el.matches(".slot") || s.ends.some((e) => e === el || el.contains(e))) continue;
      if (hit(line, inner(el), -0.5)) problems.push(`an arrow crosses ${name(el)}`);
    }
  }
  if (fig.scrollWidth > fig.clientWidth || fig.scrollHeight > fig.clientHeight) problems.push("content overflows the figure");
  return problems;
}
