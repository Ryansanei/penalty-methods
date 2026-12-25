/* The mathematics behind the page. No drawing here, so it can be tested on its own. */
(function (root) {
"use strict";

/* ---- One variable: minimize x^2 subject to x >= 1 ---- */
const violation = x => Math.max(0, 1 - x);
const F = {
  quad: (x, r) => x * x + r * violation(x) ** 2,
  lin: (x, r) => x * x + r * violation(x),
  bar: (x, mu) => (x > 1 ? x * x - mu * Math.log(x - 1) : Infinity),
};
const exact = {
  quad: r => r / (1 + r),
  lin: r => Math.min(r / 2, 1),
  bar: mu => (1 + Math.sqrt(1 + 2 * mu)) / 2,
};

/* Golden-section search compares function values only. It never sees the exact formulas. */
function golden(f, a, b, width = 1e-10, maxIter = 150) {
  const g = (Math.sqrt(5) - 1) / 2;
  let c = b - g * (b - a), d = a + g * (b - a), fc = f(c), fd = f(d);
  for (let i = 0; i < maxIter && b - a > width; i++) {
    if (fc <= fd) { b = d; d = c; fd = fc; c = b - g * (b - a); fc = f(c); }
    else { a = c; c = d; fc = fd; d = a + g * (b - a); fd = f(d); }
  }
  return (a + b) / 2;
}
const solve = (method, p) =>
  method === "bar" ? golden(x => F.bar(x, p), 1 + 1e-12, 3) : golden(x => F[method](x, p), -1, 2);

/* ---- Two variables: gradient descent on x^2 + y^2 + r max(0, 1-x)^2 ---- */
const START = [0.2, 0.9], TOL = 0.01, STAGES = [1, 9, 99, 999];
function descend(r, start) {
  const step = 1 / (2 + 2 * r), target = r / (1 + r), path = [start];
  let [x, y] = start;
  while (Math.hypot(x - target, y) >= TOL && path.length < 20001) {
    x -= step * (2 * x - 2 * r * violation(x));
    y -= step * 2 * y;
    path.push([x, y]);
  }
  return path;
}
/* Raise r in stages; every stage starts from the previous answer. */
function descendInStages(rMax) {
  const out = [{ r: STAGES[0], p: START }];
  let p = START;
  for (const r of STAGES.filter(v => v < rMax).concat(rMax)) {
    const path = descend(r, p);
    path.slice(1).forEach(q => out.push({ r, p: q }));
    p = path[path.length - 1];
  }
  return out;
}

/* ---- Route: n movable waypoints between A and B, circular no-fly zones [x, y, R] (km) ----
   minimize  (n+1) * sum |p[i+1]-p[i]|^2  +  r * sum over waypoints and zones of max(0, R - distance)^2
   Gauss-Newton with step halving. Each step is one block-tridiagonal linear system.        */
const N = 159;
function routeCost(P, zones, r) {
  let f = 0;
  for (let i = 0; i < P.length - 1; i++) f += (P[i + 1][0] - P[i][0]) ** 2 + (P[i + 1][1] - P[i][1]) ** 2;
  f *= P.length - 1;
  for (let i = 1; i < P.length - 1; i++)
    for (const [cx, cy, R] of zones) f += r * Math.max(0, R - Math.hypot(P[i][0] - cx, P[i][1] - cy)) ** 2;
  return f;
}
function routeGradient(P, zones, r, H) {
  const n = P.length - 2, k = 2 * (n + 1), G = [];
  for (let i = 1; i <= n; i++) {
    let gx = k * (2 * P[i][0] - P[i - 1][0] - P[i + 1][0]), gy = k * (2 * P[i][1] - P[i - 1][1] - P[i + 1][1]);
    let a = 2 * k, b = 0, d = 2 * k;
    for (const [cx, cy, R] of zones) {
      const dx = P[i][0] - cx, dy = P[i][1] - cy, dist = Math.hypot(dx, dy) || 1e-12, v = R - dist;
      if (v <= 0) continue;
      const ux = dx / dist, uy = dy / dist;
      gx -= 2 * r * v * ux; gy -= 2 * r * v * uy;
      a += 2 * r * ux * ux; b += 2 * r * ux * uy; d += 2 * r * uy * uy;
    }
    G.push([gx, gy]);
    if (H) H.push([a, b, d]);
  }
  return G;
}
function newtonStep(G, H, k) {
  const n = G.length, C = [], z = [];            // off-diagonal blocks are -k * identity
  for (let i = 0; i < n; i++) {
    let [a, b, d] = H[i], [gx, gy] = [-G[i][0], -G[i][1]];
    if (i) { const c = C[i - 1]; a -= k * k * c[0]; b -= k * k * c[1]; d -= k * k * c[2]; gx += k * z[i - 1][0]; gy += k * z[i - 1][1]; }
    const det = a * d - b * b, inv = [d / det, -b / det, a / det];
    C.push(inv); z.push([inv[0] * gx + inv[1] * gy, inv[1] * gx + inv[2] * gy]);
  }
  for (let i = n - 2; i >= 0; i--) {
    const [x, y] = z[i + 1], c = C[i];
    z[i][0] += k * (c[0] * x + c[1] * y); z[i][1] += k * (c[1] * x + c[2] * y);
  }
  return z;
}
function relax(P, zones, r, maxIter = 60, tol = 1e-6) {
  let f = routeCost(P, zones, r), it = 0;
  for (; it < maxIter; it++) {
    const H = [], G = routeGradient(P, zones, r, H);
    if (Math.max(...G.map(g => Math.hypot(g[0], g[1]))) < tol) break;
    const s = newtonStep(G, H, 2 * (P.length - 1));
    let t = 1, Q, q;
    do {
      Q = P.map((p, i) => (i && i < P.length - 1 ? [p[0] + t * s[i - 1][0], p[1] + t * s[i - 1][1]] : p));
      q = routeCost(Q, zones, r); t /= 2;
    } while (q > f && t > 1e-9);
    if (q > f) break;
    P = Q; f = q;
  }
  return { P, iterations: it };
}
const straight = (A, B, n = N) =>
  Array.from({ length: n + 2 }, (_, i) => [A[0] + (B[0] - A[0]) * i / (n + 1), A[1] + (B[1] - A[1]) * i / (n + 1)]);
/* Always start from the straight line and raise r in stages, so the same map gives the same route. */
function planRoute(A, B, zones, r, margin = 0, n = N) {
  const Z = zones.map(([x, y, R]) => [x, y, R + margin]);
  let P = straight(A, B, n), iterations = 0;
  for (let s = 1; ; s *= 4) {
    const res = relax(P, Z, Math.min(s, r)); P = res.P; iterations += res.iterations;
    if (s >= r) break;
  }
  return { P, iterations };
}
const routeLength = P => P.slice(1).reduce((L, p, i) => L + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
/* Smallest distance from the drawn line (not only its waypoints) to any zone edge. Negative = inside. */
function clearance(P, zones) {
  let best = Infinity;
  for (const [cx, cy, R] of zones)
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, ay] = P[i], dx = P[i + 1][0] - ax, dy = P[i + 1][1] - ay;
      const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(ax + t * dx - cx, ay + t * dy - cy) - R);
    }
  return best;
}
const MAPS = [
  { A: [0.7, 3.1], B: [9.3, 2.9], zones: [[3.4, 3.5, 1.25], [6.5, 2.3, 1.35]] },
  { A: [0.7, 1.0], B: [9.3, 5.0], zones: [[2.7, 2.5, 0.95], [5.2, 2.7, 1.15], [7.5, 4.5, 0.9]] },
  { A: [0.7, 4.8], B: [9.3, 4.6], zones: [[4.9, 4.0, 1.7]] },
];

const api = { F, exact, solve, START, STAGES, descend, descendInStages, planRoute, relax, routeCost, routeGradient, routeLength, clearance, MAPS };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Solver = api;
})(typeof self !== "undefined" ? self : this);
