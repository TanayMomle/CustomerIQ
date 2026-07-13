import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REQUIRED_COLUMNS, ROW_CAP, RANDOM_SEED, K_MIN, K_MAX } from './config.js';

test('REQUIRED_COLUMNS is exactly the frozen PRD §13 schema, in canonical order', () => {
  assert.deepEqual(
    [...REQUIRED_COLUMNS],
    ['CustomerID', 'InvoiceNo', 'InvoiceDate', 'Quantity', 'UnitPrice'],
  );
});

test('REQUIRED_COLUMNS is immutable (frozen)', () => {
  assert.ok(Object.isFrozen(REQUIRED_COLUMNS));
  assert.throws(() => REQUIRED_COLUMNS.push('Country'), TypeError);
});

test('ROW_CAP is the v1 limit of 25,000 (PRD §8.3)', () => {
  assert.equal(ROW_CAP, 25000);
  assert.ok(Number.isInteger(ROW_CAP) && ROW_CAP > 0);
});

test('RANDOM_SEED is a fixed non-negative integer (PRD §8.6)', () => {
  assert.equal(typeof RANDOM_SEED, 'number');
  assert.ok(Number.isInteger(RANDOM_SEED));
  assert.ok(RANDOM_SEED >= 0);
});

test('k range is valid: 2 <= K_MIN <= K_MAX (ADD D6)', () => {
  assert.ok(Number.isInteger(K_MIN) && Number.isInteger(K_MAX));
  assert.ok(K_MIN >= 2, 'need at least 2 clusters to segment');
  assert.ok(K_MIN <= K_MAX, 'K_MIN must not exceed K_MAX');
});
