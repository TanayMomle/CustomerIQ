import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cluster } from './clustering.js';

// Group point indices by their assigned cluster label (labels are arbitrary but
// stable), so tests can assert grouping without depending on the label numbers.
const groupsOf = (assignments) => {
  const groups = new Map();
  assignments.forEach((label, i) => {
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(i);
  });
  return [...groups.values()].map((g) => g.sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
};

test('selects k = 3 for three well-separated blobs', () => {
  const matrix = [
    [0, 0],
    [0.2, -0.1],
    [10, 10],
    [10.1, 9.8],
    [20, 0],
    [19.9, 0.3],
  ];
  const res = cluster(matrix);
  assert.equal(res.success, true);
  assert.equal(res.data.k, 3);
  assert.deepEqual(groupsOf(res.data.assignments), [
    [0, 1],
    [2, 3],
    [4, 5],
  ]);
  assert.equal(res.data.centroids.length, 3);
});

test('selects k = 4 for four well-separated blobs', () => {
  const matrix = [
    [0, 0],
    [0.1, 0.1],
    [10, 0],
    [10.1, 0.1],
    [0, 10],
    [0.1, 10.1],
    [10, 10],
    [10.1, 10.1],
  ];
  const res = cluster(matrix);
  assert.equal(res.data.k, 4);
});

test('selects k = 2 for two blobs', () => {
  const matrix = [
    [0, 0],
    [0.1, 0.1],
    [0.2, 0],
    [20, 20],
    [20.1, 19.9],
    [19.8, 20.2],
  ];
  assert.equal(cluster(matrix).data.k, 2);
});

test('assignments are index-aligned with input rows and cover every customer', () => {
  const matrix = [
    [0, 0],
    [10, 10],
    [20, 0],
    [0.1, 0.1],
  ];
  const res = cluster(matrix);
  assert.equal(res.data.assignments.length, matrix.length);
  assert.ok(res.data.assignments.every((label) => label >= 0 && label < res.data.k));
});

test('is deterministic (identical input → identical result)', () => {
  const matrix = [
    [0, 0],
    [0.3, 0.2],
    [9, 9],
    [9.2, 8.8],
    [18, 1],
    [17.7, 0.9],
  ];
  assert.deepEqual(cluster(matrix), cluster(matrix));
});

test('k never exceeds n - 1 (n = 3 → k = 2)', () => {
  const res = cluster([
    [0, 0],
    [5, 5],
    [10, 0],
  ]);
  assert.equal(res.success, true);
  assert.equal(res.data.k, 2);
});

test('fails gracefully when there are too few customers', () => {
  for (const matrix of [[], [[1, 2]], [[1, 2], [3, 4]]]) {
    const res = cluster(matrix);
    assert.equal(res.success, false);
    assert.equal(res.error.stage, 'cluster');
  }
});

test('does not crash on all-identical points (honest low-separation result)', () => {
  const matrix = Array.from({ length: 6 }, () => [0, 0, 0]);
  const res = cluster(matrix);
  assert.equal(res.success, true);
  assert.ok(res.data.k >= 2);
});

test('does not mutate the input matrix', () => {
  const matrix = [
    [0, 0],
    [10, 10],
    [20, 0],
    [0.1, 0.2],
  ];
  const snapshot = structuredClone(matrix);
  cluster(matrix);
  assert.deepEqual(matrix, snapshot);
});
