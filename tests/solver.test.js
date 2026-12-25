"use strict";
const test = require("node:test"), assert = require("node:assert"), S = require("../solver.js");

test("numerical minimizers match the exact formulas", () => {
  const cases = { quad: [0.1, 1, 9, 99, 999], lin: [0.1, 1, 1.99, 2, 3, 10], bar: [2, 1.5, 0.22, 0.0202, 0.001] };
  for (const [method, ps] of Object.entries(cases))
    for (const p of ps) assert.ok(Math.abs(S.solve(method, p) - S.exact[method](p)) < 2e-7, `${method} ${p}`);
});
test("gradient descent step counts", () => {
  assert.deepEqual(S.STAGES.map(r => S.descend(r, S.START).length - 1), [7, 43, 448, 4498]);
  assert.deepEqual(S.STAGES.map(r => S.descendInStages(r).length - 1), [7, 8, 9, 10]);
});
test("route gradient agrees with finite differences", () => {
  const { A, B, zones } = S.MAPS[0], P = S.planRoute(A, B, zones, 1, 0, 19).P, r = 50, h = 1e-6;
  const G = S.routeGradient(P, zones, r);
  for (const i of [3, 7, 12]) for (const k of [0, 1]) {
    const move = d => P.map((p, j) => (j === i ? p.map((v, n) => (n === k ? v + d : v)) : p));
    const slope = (S.routeCost(move(h), zones, r) - S.routeCost(move(-h), zones, r)) / (2 * h);
    assert.ok(Math.abs(slope - G[i - 1][k]) < 1e-4);
  }
});
test("routes are stationary points, and ten times r cuts about ten times less deep", () => {
  for (const { A, B, zones } of S.MAPS) {
    const depth = r => {
      const { P } = S.planRoute(A, B, zones, r);
      assert.ok(Math.max(...S.routeGradient(P, zones, r).map(v => Math.hypot(...v))) < 1e-5);
      return -S.clearance(P, zones);
    };
    const [a, b] = [depth(10), depth(100)];
    assert.ok(a > 0 && b > 0 && a / b > 7 && a / b < 11, `${a} ${b}`);
  }
});
test("one zone: route length matches the taut-string length from geometry", () => {
  const { A, B, zones } = S.MAPS[2], [cx, cy, R] = zones[0];
  const a = Math.hypot(A[0] - cx, A[1] - cy), b = Math.hypot(B[0] - cx, B[1] - cy), c = Math.hypot(A[0] - B[0], A[1] - B[1]);
  const angle = Math.acos((a * a + b * b - c * c) / (2 * a * b)) - Math.acos(R / a) - Math.acos(R / b);
  const taut = Math.sqrt(a * a - R * R) + Math.sqrt(b * b - R * R) + R * angle;
  assert.ok(Math.abs(S.routeLength(S.planRoute(A, B, zones, 1e5).P) - taut) < 0.002);
});
test("a 50 m margin gives an allowed route at r = 100", () => {
  for (const { A, B, zones } of S.MAPS) assert.ok(S.clearance(S.planRoute(A, B, zones, 100, 0.05).P, zones) > 0);
});
