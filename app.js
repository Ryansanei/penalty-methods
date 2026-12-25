/* Interface and drawing. All results come from solver.js. */
"use strict";
const S = Solver, $ = id => document.getElementById(id);
const INK = "#17123A", SOFT = "#5C5876", ACCENT = "#3B22D6", WARN = "#C93F08";
const m = s => `<span class="math">${s}</span>`;          // <i> inside .math is upright

const TEXT = {
  en: {
    other: "فارسی", code: "Code", page: "Penalty methods, visually",
    tabs: { route: "Drone route", quad: "Quadratic penalty", lin: "Linear penalty", bar: "Log barrier", two: "Gradient descent" },
    title: {
      route: "Find a short route around the no-fly zones", quad: "Closer and closer, but always outside", lin: "Exact, once the penalty is large enough",
      bar: "Never leaves the allowed side", two: "A large penalty slows the solver down" },
    note: {
      route: "The solver has no walls, only a fine for entering a zone. Drag the zones or the end points.",
      quad: `The rule is ${m("x <i>≥ 1</i>")}. The answer breaks it by exactly ${m("<i>1/(1 +</i> r<i>)</i>")}, so it gets close but never arrives.`,
      lin: `In this example the answer sits on the boundary from ${m("r <i>= 2</i>")} on. The price is a corner in the curve.`,
      bar: `The barrier exists only for ${m("x <i>&gt; 1</i>")}. As ${m("μ")} shrinks, the answer approaches from the allowed side.`,
      two: "Solve it directly, then try again in stages: a small penalty first, each stage starting from the last answer.",
      staged: `Each stage started from the last answer. Here ${m("y")} is the same in every stage, so the gain is larger than usual.` },
    play: { route: "Raise r", quad: "Raise r", lin: "Raise r", bar: "Lower μ", two: "Solve" },
    margin: "50 m safety margin", map: "Next map", staged: "Solve in stages", skip: "Skip to end",
    inside: d => `cuts into a zone by ${d}`, clear: d => `clear of every zone by ${d}`, km: "km", M: "m",
    breaks: v => `breaks the rule by ${v}`, on: "allowed, exactly on the boundary", in: "allowed, just inside",
    cond: "condition number", steps: "steps so far", done: "gradient steps", stage: r => `steps, now at r = ${r}`,
    zone: "No-fly zone" },
  fa: {
    other: "English", code: "کد", page: "روش‌های جریمه‌ای",
    tabs: { route: "مسیر پهپاد", quad: "جریمهٔ مربعی", lin: "جریمهٔ خطی", bar: "مانع لگاریتمی", two: "گرادیان کاهشی" },
    title: {
      route: "یک مسیر کوتاه دور مناطق ممنوع پیدا کن", quad: "نزدیک و نزدیک‌تر، اما همیشه بیرون", lin: "دقیق، وقتی ضریب به اندازهٔ کافی بزرگ باشد",
      bar: "هیچ‌وقت از سمت مجاز بیرون نمی‌رود", two: "ضریب بزرگ، حل‌گر را کند می‌کند" },
    note: {
      route: "حل‌گر دیواری نمی‌بیند؛ فقط برای ورود به هر منطقه جریمه می‌شود. منطقه‌ها یا دو سر مسیر را بکشید.",
      quad: `قید ${m("x <i>≥ 1</i>")} است. نقض جواب دقیقاً ${m("<i>1/(1 +</i> r<i>)</i>")} است؛ پس نزدیک می‌شود، اما نمی‌رسد.`,
      lin: `در این مثال از ${m("r <i>= 2</i>")} به بعد جواب روی مرز است. هزینه‌اش گوشه‌ای در نمودار است.`,
      bar: `مانع فقط برای ${m("x <i>&gt; 1</i>")} تعریف شده است. با کوچک شدن ${m("μ")} جواب از سمت مجاز نزدیک می‌شود.`,
      two: "اول مستقیم حل کنید، بعد مرحله‌به‌مرحله: با ضریب کوچک شروع کنید و هر مرحله از جواب قبلی ادامه پیدا کند.",
      staged: `هر مرحله از جواب قبلی شروع شد. اینجا ${m("y")} در همهٔ مرحله‌ها یکی است؛ پس سود آن بیشتر از حالت معمول است.` },
    play: { route: "r را زیاد کن", quad: "r را زیاد کن", lin: "r را زیاد کن", bar: "μ را کم کن", two: "حل کن" },
    margin: "حاشیهٔ امن ۵۰ متری", map: "نقشهٔ بعدی", staged: "مرحله‌به‌مرحله", skip: "برو به آخر",
    inside: d => `به اندازهٔ ${d} وارد منطقه می‌شود`, clear: d => `${d} با همهٔ منطقه‌ها فاصله دارد`, km: "کیلومتر", M: "متر",
    breaks: v => `نقض قید: ${v}`, on: "مجاز است، دقیقاً روی مرز", in: "مجاز است، کمی داخل مرز",
    cond: "عدد شرط", steps: "گام تا اینجا", done: "گام گرادیان", stage: r => `گام؛ اکنون ضریب ${r}`,
    zone: "منطقهٔ ممنوع" },
};
const MODES = {
  route: { sym: "r", from: 0.1, to: 1000, chips: [1, 10, 100, 1000] },
  quad: { sym: "r", from: 0.1, to: 1000, chips: [1, 9, 99, 999], yMax: 2.6 },
  lin: { sym: "r", from: 0.1, to: 10, chips: [1, 2, 3], yMax: 2.6 },
  bar: { sym: "μ", from: 2, to: 0.001, chips: [1.5, 0.22, 0.0202], yMax: 4.6 },
  two: { sym: "r", from: 1, to: 999, chips: S.STAGES },
};
const value = { route: 1, quad: 1, lin: 1, bar: 1.5, two: 99 };
const query = new URLSearchParams(location.search);
let lang = query.get("lang") === "fa" ? "fa" : "en", mode = MODES[query.get("view")] ? query.get("view") : "route";
let frame = 0, run = null, margin = false, mapNo = 0, map, route;
const loadMap = k => { mapNo = k % S.MAPS.length; map = structuredClone(S.MAPS[mapNo]); };
loadMap(0);

/* ---- numbers ---- */
const show = p => p >= 100 ? p.toFixed(0) : p >= 10 ? String(+p.toFixed(1)) : p >= 1 ? String(+p.toFixed(2)) : String(+p.toPrecision(3));
const digits = s => lang === "fa" ? String(s).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]).replace(".", "٫") : String(s);
const metres = km => { const d = Math.abs(km) * 1000; return digits(d >= 10 ? d.toFixed(0) : d.toFixed(1)) + " " + TEXT[lang].M; };
const toValue = t => MODES[mode].from * (MODES[mode].to / MODES[mode].from) ** (t / 1000);
const toSlider = p => 1000 * Math.log(p / MODES[mode].from) / Math.log(MODES[mode].to / MODES[mode].from);

/* ---- state and text ---- */
const stop = () => { cancelAnimationFrame(frame); frame = 0; };
function build() {
  const T = TEXT[lang];
  document.documentElement.lang = lang; document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
  document.title = T.page; $("lang").textContent = T.other; $("code").textContent = T.code; $("lang").lang = lang === "fa" ? "en" : "fa";
  document.querySelector(".tabs").replaceChildren(...Object.keys(MODES).map(k => {
    const b = document.createElement("button");
    b.role = "tab"; b.textContent = T.tabs[k]; b.ariaSelected = String(k === mode); b.dataset.view = k; b.onclick = () => go(k);
    return b;
  }));
  $("title").textContent = T.title[mode]; $("play").textContent = T.play[mode];
  $("slider").ariaLabel = MODES[mode].sym;
  $("chips").replaceChildren(...MODES[mode].chips.map(v => {
    const b = document.createElement("button");
    b.textContent = v; b.dataset.v = v; b.onclick = () => set(v);
    return b;
  }));
  $("alt1").hidden = $("alt2").hidden = mode !== "two" && mode !== "route";
  $("alt1").textContent = mode === "two" ? T.staged : T.margin;
  update();
}
function go(k) { stop(); run = null; mode = k; build(); }
function set(p) { stop(); run = null; value[mode] = p; update(); }
function update() {
  const p = value[mode], T = TEXT[lang];
  $("slider").value = toSlider(p); $("slider").ariaValueText = show(p);
  $("value").innerHTML = `${MODES[mode].sym} <i>= ${show(p)}</i>`;
  document.querySelectorAll("#chips button").forEach(b => b.ariaPressed = String(Math.abs(b.dataset.v - p) < 1e-9));
  $("note").innerHTML = T.note[mode];
  (mode === "route" ? tellRoute : mode === "two" ? tellDescent : tellCurve)(T, p);
  draw();
}
function tell(big, verdict, colour) {
  $("big").innerHTML = big; $("verdict").textContent = verdict;
  $("big").style.color = $("verdict").style.color = colour;
}
function tellRoute(T, r) {
  route = S.planRoute(map.A, map.B, map.zones, r, margin ? 0.05 : 0);
  const c = S.clearance(route.P, map.zones);
  tell(`${S.routeLength(route.P).toFixed(2)}<small>${T.km}</small>`, c < 0 ? T.inside(metres(c)) : T.clear(metres(c)), c < 0 ? WARN : ACCENT);
  $("alt1").ariaPressed = String(margin); $("alt2").textContent = T.map;
  $("canvas").ariaLabel = `${T.title.route}. ${$("big").textContent}, ${$("verdict").textContent}`;
}
function tellCurve(T, p) {
  const x = S.solve(mode, p), v = mode === "bar" || x > 1 - 1e-6 ? 0 : 1 - x;
  const s = x.toFixed(3) === "1.000" && (v || mode === "bar") ? x.toFixed(4) : x.toFixed(3);
  tell(s, v ? T.breaks(digits(v.toFixed(v < 0.0095 ? 4 : 3))) : mode === "bar" ? T.in : T.on, v ? WARN : ACCENT);
  $("canvas").ariaLabel = `${T.title[mode]}. ${s}, ${$("verdict").textContent}`;
}
function tellDescent(T, r) {
  const done = run && run.i === run.path.length - 1;
  $("alt1").ariaPressed = String(!!(run && run.staged)); $("alt2").textContent = T.skip; $("alt2").hidden = !run || done;
  if (!run) tell(show(1 + r), T.cond, INK);
  else tell(run.i.toLocaleString("en"), done ? T.done : run.staged ? T.stage(digits(show(run.path[run.i].r))) : T.steps, done ? ACCENT : INK);
  if (done && run.staged) $("note").innerHTML = T.note.staged;
  $("canvas").ariaLabel = `${T.title.two}. ${$("big").textContent} ${$("verdict").textContent}`;
}

/* ---- drawing ---- */
const canvas = $("canvas"), g = canvas.getContext("2d");
let W = 0, H = 0, backdrop = null, backdropKey = "";
const RAMP = [[255, 138, 46], [250, 78, 84], [214, 38, 132], [150, 30, 165], [92, 30, 178], [48, 24, 140], [26, 16, 82]];
function bands(key, height) {                       // stepped colour field; height 0 (orange) to 6 (navy)
  key += `|${W}|${H}`;
  if (key !== backdropKey) {
    backdropKey = key;
    const w = Math.round(W), h = Math.round(H), im = new ImageData(w, h);
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) {
      const t = Math.max(0, Math.min(5.999, height(i, j))), b = Math.floor(t * 2) / 2 + (t * 2 % 1) * 0.16, a = Math.floor(b), u = b - a;
      for (let n = 0; n < 3; n++) im.data[k + n] = RAMP[a][n] + (RAMP[a + 1][n] - RAMP[a][n]) * u;
      im.data[k + 3] = 255;
    }
    backdrop = document.createElement("canvas"); backdrop.width = w; backdrop.height = h;
    backdrop.getContext("2d").putImageData(im, 0, 0);
  }
  g.drawImage(backdrop, 0, 0, W, H);
}
const fontSize = () => Math.max(15, Math.min(24, W / 42));
function label(s, x, y, colour, align = "center", italic = true) {
  g.font = `${italic ? "italic " : ""}${fontSize()}px "STIX Two Text", Cambria, "Times New Roman", serif`;
  g.fillStyle = colour; g.textAlign = align; g.fillText(s, x, y);
}
function line(points, colour, width, dash = []) {
  g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.strokeStyle = colour; g.lineWidth = width; g.lineJoin = g.lineCap = "round"; g.setLineDash(dash); g.stroke(); g.setLineDash([]);
}
function dot(x, y, colour, R = 13) {
  for (const [c, q] of [["#fff", R], [colour, R - 3]]) { g.beginPath(); g.arc(x, y, q, 0, 7); g.fillStyle = c; g.fill(); }
}
function draw() {
  if (!W) return;
  g.clearRect(0, 0, W, H); g.save();
  if (mode === "route" || mode === "two") { g.beginPath(); g.roundRect(0, 0, W, H, 18); g.clip(); }
  (mode === "route" ? drawRoute : mode === "two" ? drawDescent : drawCurve)();
  g.restore();
}
const view = () => { const s = Math.min(W / 10, H / 6); return { s, X: x => W / 2 + (x - 5) * s, Y: y => H / 2 - (y - 3) * s }; };
function drawRoute() {
  const { s, X, Y } = view();
  bands("route" + JSON.stringify(map.zones), (i, j) => {
    let t = 6;
    for (const [cx, cy, R] of map.zones) { const d = Math.hypot(i - X(cx), j - Y(cy)) / (R * s); if (d < 1) t = Math.min(t, 0.4 + 4.4 * d); }
    return t;
  });
  for (const [cx, cy, R] of map.zones) { g.beginPath(); g.arc(X(cx), Y(cy), R * s, 0, 7); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); }
  const P = route.P.map(([x, y]) => [X(x), Y(y)]);
  line([P[0], P[P.length - 1]], "rgba(255,255,255,.45)", 2, [3, 8]);
  line(P, INK, 9); line(P, "#fff", 5);
  dot(...P[0], ACCENT, 14); dot(...P[P.length - 1], ACCENT, 14);
  label("A", P[0][0], P[0][1] - 24, "#fff", "center", false); label("B", P[P.length - 1][0], P[P.length - 1][1] - 24, "#fff", "center", false);
}
function drawCurve() {
  const p = value[mode], f = S.F[mode], B = H - 40, X = v => 8 + (W - 16) * v / 1.9, Y = v => B - (B - 8) * v / MODES[mode].yMax, w = X(1);
  const wash = g.createLinearGradient(X(0), 0, w, 0); wash.addColorStop(0, "rgba(255,208,185,0)"); wash.addColorStop(1, "rgb(255,208,185)");
  g.fillStyle = wash; g.fillRect(X(0), 8, w - X(0), B - 8);
  const curve = (fn, a, b, colour, width, dash) => {
    const pts = []; for (let i = 0; i <= 900; i++) { const v = a + (b - a) * i / 900, z = fn(v); if (isFinite(z)) pts.push([X(v), Math.max(-4000, Y(z))]); }
    g.save(); g.beginPath(); g.rect(0, 8, W, B - 8); g.clip(); line(pts, colour, width, dash); g.restore();
  };
  curve(v => v * v, 0, 1.9, "#A79FD0", 2.5, [7, 7]);
  line([[w, 8], [w, B]], INK, 3);
  if (mode !== "bar") curve(v => f(v, p), 0, 1, INK, 5);
  curve(v => f(v, p), mode === "bar" ? 1 + 1e-9 : 1, 1.9, ACCENT, 5);
  line([[X(0), B], [X(1.9), B]], INK, 2.5);
  const t = B + fontSize() + 8;
  label("0", X(0) + 6, t, SOFT, "center", false); label("1", w, t, INK, "center", false); label("x", X(1.9) - 10, t, SOFT);
  label("x²", X(1.5) + 14, Y(2.25) + fontSize() * 1.6, "#6E64A6", "left");
  const x = S.solve(mode, p), c = mode !== "bar" && x < 1 - 1e-6 ? WARN : ACCENT;
  line([[X(x), Y(f(x, p))], [X(x), B]], c, 2, [2, 6]); dot(X(x), Y(f(x, p)), c);
}
function drawDescent() {
  const r = value.two, s = Math.min(W / 2.1, H / 1.42), X = x => W / 2 + (x - 0.82) * s, Y = y => H / 2 - (y - 0.33) * s, best = r / (1 + r);
  bands("two" + r, (i, j) => {
    const x = (i - W / 2) / s + 0.82, y = (H / 2 - j) / s + 0.33;
    return Math.sqrt(Math.max(0, S.F.quad(x, r) + y * y - best)) * 4.2;
  });
  line([[X(1), 0], [X(1), H]], "#fff", 3); label("x = 1", X(1) + 12, H - 18, "#fff", "left");
  const pts = (run ? run.path.slice(0, run.i + 1).map(q => q.p || q) : [S.START]).map(([x, y]) => [X(x), Y(y)]);
  line(pts, "#fff", 2.5);
  let last = null; g.fillStyle = "#fff";
  for (const q of pts) if (!last || Math.hypot(q[0] - last[0], q[1] - last[1]) > 7) { g.beginPath(); g.arc(...q, 3.6, 0, 7); g.fill(); last = q; }
  g.save(); g.translate(X(best), Y(0)); g.rotate(Math.PI / 4);
  g.fillStyle = "#fff"; g.fillRect(-10, -10, 20, 20); g.fillStyle = ACCENT; g.fillRect(-6.5, -6.5, 13, 13); g.restore();
  dot(...pts[pts.length - 1], WARN, 12);
}

/* ---- actions ---- */
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
function animate(seconds, tick) {
  stop(); if (still) return tick(1);
  let t0; const step = t => { t0 ??= t; const u = Math.min(1, (t - t0) / 1000 / seconds); frame = u < 1 ? requestAnimationFrame(step) : 0; tick(u); };
  frame = requestAnimationFrame(step);
}
function sweep() {
  if (frame) return stop();
  const a = toSlider(mode === "route" ? 0.1 : MODES[mode].chips[0]);
  animate(7, u => { value[mode] = u === 1 ? MODES[mode].to : toValue(a + (1000 - a) * u); update(); });
}
function solveDescent(staged) {
  const path = staged ? S.descendInStages(value.two) : S.descend(value.two, S.START);
  run = { staged, i: 0, path };
  animate((path.length - 1) / (staged ? 5 : 60), u => { run.i = Math.round(u * (path.length - 1)); update(); });
}
$("slider").oninput = e => set(+toValue(+e.target.value).toPrecision(4));
$("play").onclick = () => mode === "two" ? solveDescent(false) : sweep();
$("alt1").onclick = () => { if (mode === "two") solveDescent(true); else { margin = !margin; update(); } };
$("alt2").onclick = () => { if (mode === "two") { stop(); run.i = run.path.length - 1; } else loadMap(mapNo + 1); update(); };
$("lang").onclick = () => { lang = lang === "en" ? "fa" : "en"; build(); };
addEventListener("keydown", e => {
  const k = Object.keys(MODES)["12345".indexOf(e.key)] || Object.keys(MODES)["۱۲۳۴۵".indexOf(e.key)];
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (k) go(k); else if (e.key === " " && e.target.tagName !== "BUTTON") { e.preventDefault(); $("play").click(); }
});

/* drag zones and end points; an end point can never sit inside a zone */
let held = null;
const at = e => { const b = canvas.getBoundingClientRect(), v = view(); return [(e.clientX - b.left - W / 2) / v.s + 5, 3 - (e.clientY - b.top - H / 2) / v.s]; };
function pick([x, y]) {
  for (const p of [map.A, map.B]) if (Math.hypot(x - p[0], y - p[1]) < 0.5) return p;
  return map.zones.find(z => Math.hypot(x - z[0], y - z[1]) < z[2]);
}
const valid = () => map.zones.every(([x, y, R]) => [map.A, map.B].every(p => Math.hypot(p[0] - x, p[1] - y) > R + 0.1));
canvas.onpointerdown = e => {
  if (mode !== "route") return;
  const q = at(e), p = pick(q); if (!p) return;
  held = { p, dx: p[0] - q[0], dy: p[1] - q[1] }; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = "grabbing";
};
canvas.onpointermove = e => {
  if (mode !== "route") { canvas.style.cursor = ""; return; }
  const q = at(e);
  if (!held) { canvas.style.cursor = pick(q) ? "grab" : ""; return; }
  const { p } = held, old = [p[0], p[1]];
  p[0] = Math.max(0.3, Math.min(9.7, q[0] + held.dx)); p[1] = Math.max(0.3, Math.min(5.7, q[1] + held.dy));
  if (valid()) update(); else [p[0], p[1]] = old;
};
canvas.onpointerup = canvas.onpointercancel = () => { held = null; canvas.style.cursor = ""; };
canvas.addEventListener("touchstart", e => { if (held) e.preventDefault(); }, { passive: false });

new ResizeObserver(() => {
  const d = Math.min(devicePixelRatio || 1, 2), b = canvas.getBoundingClientRect();
  W = b.width; H = b.height; canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); draw();
}).observe(canvas);
build();
