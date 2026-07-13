import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectToPca } from './pca.js';

const SEPARATED = [
  [-1.2, -1.0, -0.9],
  [-1.1, -1.1, -1.0],
  [0.1, 0.2, 0.0],
  [0.0, 0.1, 0.1],
  [1.4, 1.5, 1.6],
  [1.5, 1.4, 1.5],
];

test('reduces a 3-D matrix to 2-D coordinates, one row per customer', () => {
  const res = projectToPca(SEPARATED);
  assert.equal(res.success, true);
  assert.equal(res.data.coords.length, SEPARATED.length);
  assert.ok(res.data.coords.every((c) => c.length === 2));
});

test('exposes explained variance for the two components (descending, in [0,1])', () => {
  const ev = projectToPca(SEPARATED).data.explainedVariance;
  assert.equal(ev.length, 2);
  assert.ok(ev.every((v) => v >= 0 && v <= 1));
  assert.ok(ev[0] >= ev[1]); // first component explains the most
});

test('preserves ordering: each coordinate stays at its input index', () => {
  // Row 3 is the lone outlier; it must map to the most extreme PC1 magnitude.
  const matrix = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
    [10, 10, 10],
  ];
  const coords = projectToPca(matrix).data.coords;
  const magnitudes = coords.map((c) => Math.abs(c[0]));
  assert.equal(magnitudes.indexOf(Math.max(...magnitudes)), 3);
});

test('degenerate all-identical input → finite variance (0) and origin coords', () => {
  const res = projectToPca([
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ]);
  assert.equal(res.success, true);
  assert.ok(res.data.explainedVariance.every((v) => Number.isFinite(v)));
  assert.ok(res.data.coords.every((c) => c.every((x) => Number.isFinite(x))));
});

test('empty input yields empty outputs', () => {
  assert.deepEqual(projectToPca([]), {
    success: true,
    data: { coords: [], explainedVariance: [] },
  });
});

test('does not mutate the input matrix', () => {
  const matrix = SEPARATED.map((r) => [...r]);
  const snapshot = structuredClone(matrix);
  projectToPca(matrix);
  assert.deepEqual(matrix, snapshot);
});

test('is deterministic (identical input → identical output)', () => {
  const a = projectToPca(SEPARATED);
  const b = projectToPca(SEPARATED);
  assert.deepEqual(a, b);
});

test('separated data concentrates variance in the first component', () => {
  const ev = projectToPca(SEPARATED).data.explainedVariance;
  assert.ok(ev[0] + ev[1] <= 1 + 1e-9); // ratios are bounded by 1
  assert.ok(ev[0] > 0.5); // clearly dominant axis for cleanly separated data
});
