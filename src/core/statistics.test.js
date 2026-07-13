import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mean, standardDeviation, logTransform, standardizeMatrix } from './statistics.js';

const EPS = 1e-9;
const close = (a, b, eps = EPS) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

test('mean returns the arithmetic mean', () => {
  close(mean([1, 2, 3, 4]), 2.5);
  close(mean([5]), 5);
});

test('mean throws on an empty array', () => {
  assert.throws(() => mean([]), /at least one value/);
});

test('standardDeviation is the population stddev (÷ n)', () => {
  // mean 5, variance 4 → stddev 2
  close(standardDeviation([2, 4, 4, 4, 5, 5, 7, 9]), 2);
  close(standardDeviation([5, 5, 5]), 0); // constant → 0
});

test('logTransform applies log1p element-wise and does not mutate input', () => {
  const input = [0, 1, 9];
  const out = logTransform(input);
  close(out[0], 0); // log1p(0) = 0
  close(out[1], Math.LN2); // log1p(1) = ln 2
  close(out[2], Math.log(10)); // log1p(9) = ln 10
  assert.notEqual(out, input);
  assert.deepEqual(input, [0, 1, 9]); // input untouched
});

test('standardizeMatrix centers/scales each column independently', () => {
  const matrix = [
    [2, 10],
    [4, 10],
    [4, 10],
    [4, 10],
    [5, 10],
    [5, 10],
    [7, 10],
    [9, 10],
  ];
  const out = standardizeMatrix(matrix);
  // Column 0: (x - 5) / 2. Column 1: constant → all zeros.
  assert.deepEqual(
    out.map((row) => row[0]),
    [-1.5, -0.5, -0.5, -0.5, 0, 0, 1, 2],
  );
  assert.deepEqual(
    out.map((row) => row[1]),
    [0, 0, 0, 0, 0, 0, 0, 0],
  );
});

test('a standardized non-constant column has mean ≈ 0 and stddev ≈ 1', () => {
  const matrix = [[10], [20], [30], [40], [50]];
  const col = standardizeMatrix(matrix).map((row) => row[0]);
  close(mean(col), 0);
  close(standardDeviation(col), 1);
});

test('standardizeMatrix returns [] for an empty matrix and never mutates input', () => {
  assert.deepEqual(standardizeMatrix([]), []);
  const matrix = [[1, 2]];
  const snapshot = [[1, 2]];
  standardizeMatrix(matrix);
  assert.deepEqual(matrix, snapshot);
});

test('standardizeMatrix is deterministic (identical input → identical output)', () => {
  const matrix = [
    [1, 100],
    [2, 200],
    [3, 300],
  ];
  assert.deepEqual(standardizeMatrix(matrix), standardizeMatrix(matrix));
});
