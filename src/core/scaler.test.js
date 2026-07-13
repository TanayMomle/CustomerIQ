import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scaleFeatures } from './scaler.js';
import { logTransform, standardizeMatrix, mean, standardDeviation } from './statistics.js';

const c = (overrides = {}) => ({
  customerId: 'A',
  recency: 10,
  frequency: 2,
  monetary: 100,
  ...overrides,
});

const close = (a, b) => assert.ok(Math.abs(a - b) <= 1e-9, `${a} ≉ ${b}`);

test('returns matrix, customerIds and retained raw, with matching shapes/order', () => {
  const customers = [c({ customerId: 'A' }), c({ customerId: 'B', recency: 30 })];
  const res = scaleFeatures(customers);
  assert.equal(res.success, true);
  assert.equal(res.data.matrix.length, 2);
  assert.ok(res.data.matrix.every((row) => row.length === 3));
  assert.deepEqual(res.data.customerIds, ['A', 'B']);
  assert.equal(res.data.raw, customers); // raw RFM retained
});

test('is exactly standardize ∘ log1p over [recency, frequency, monetary]', () => {
  const raw = [
    c({ customerId: 'A', recency: 0, frequency: 1, monetary: 10 }),
    c({ customerId: 'B', recency: 30, frequency: 5, monetary: 500 }),
    c({ customerId: 'C', recency: 100, frequency: 2, monetary: 50 }),
  ];
  const expected = standardizeMatrix(
    raw.map((x) => logTransform([x.recency, x.frequency, x.monetary])),
  );
  assert.deepEqual(scaleFeatures(raw).data.matrix, expected);
});

test('column order is [recency, frequency, monetary]; constant features → zeros', () => {
  // Only recency varies; frequency and monetary are constant.
  const rows = [c({ recency: 1 }), c({ recency: 10 }), c({ recency: 100 })];
  const m = scaleFeatures(rows).data.matrix;
  assert.ok(m.every((row) => row[1] === 0 && row[2] === 0)); // constant cols → 0
  assert.notEqual(m[0][0], m[2][0]); // recency column varies
});

test('log1p is applied BEFORE standardization', () => {
  // In log space, 3 is the midpoint of [0, 3, 15] (log1p → [0, ln4, ln16]),
  // so its standardized value is ~0. Without the log it would not be.
  const rows = [c({ recency: 0 }), c({ recency: 3 }), c({ recency: 15 })];
  const m = scaleFeatures(rows).data.matrix;
  close(m[1][0], 0);
});

test('each varying column is standardized independently (mean ≈ 0, std ≈ 1)', () => {
  const rows = [
    c({ recency: 5, frequency: 1, monetary: 20 }),
    c({ recency: 40, frequency: 9, monetary: 800 }),
    c({ recency: 120, frequency: 3, monetary: 150 }),
    c({ recency: 12, frequency: 6, monetary: 380 }),
  ];
  const m = scaleFeatures(rows).data.matrix;
  for (let col = 0; col < 3; col += 1) {
    const values = m.map((row) => row[col]);
    close(mean(values), 0);
    close(standardDeviation(values), 1);
  }
});

test('a single customer maps to a row of zeros', () => {
  assert.deepEqual(scaleFeatures([c()]).data.matrix, [[0, 0, 0]]);
});

test('empty input yields empty outputs', () => {
  const res = scaleFeatures([]);
  assert.deepEqual(res.data, { matrix: [], customerIds: [], raw: [] });
});

test('does not mutate input', () => {
  const customers = [c({ customerId: 'A' }), c({ customerId: 'B', monetary: 999 })];
  const snapshot = structuredClone(customers);
  scaleFeatures(customers);
  assert.deepEqual(customers, snapshot);
});

test('is deterministic (identical input → identical output)', () => {
  const rows = [c({ recency: 1 }), c({ recency: 50 }), c({ recency: 9 })];
  assert.deepEqual(scaleFeatures(rows), scaleFeatures(rows));
});
