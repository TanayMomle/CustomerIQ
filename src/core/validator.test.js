import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate } from './validator.js';
import { REQUIRED_COLUMNS, ROW_CAP } from '../config.js';

const row = (overrides = {}) => ({
  CustomerID: 'A',
  InvoiceNo: '1',
  InvoiceDate: '2010-12-01 08:26',
  Quantity: '6',
  UnitPrice: '2.55',
  ...overrides,
});

const parsed = (rows, fields = [...REQUIRED_COLUMNS]) => ({
  rows,
  meta: { fields, rowCount: rows.length },
});

test('a well-formed file passes and rows are returned unchanged', () => {
  const rows = [row(), row({ CustomerID: 'B' })];
  const res = validate(parsed(rows));
  assert.equal(res.success, true);
  assert.equal(res.data, rows); // same reference, not modified
});

test('missing a required column fails with the column named', () => {
  const fields = REQUIRED_COLUMNS.filter((c) => c !== 'UnitPrice');
  const res = validate(parsed([row()], fields));
  assert.equal(res.success, false);
  assert.equal(res.error.stage, 'validate');
  assert.deepEqual(res.error.details.missingColumns, ['UnitPrice']);
});

test('an empty file (no data rows) fails', () => {
  const res = validate(parsed([]));
  assert.equal(res.success, false);
  assert.match(res.error.message, /no data rows/i);
});

test('exceeding the 25,000-row cap fails before type-checking', () => {
  const rows = Array.from({ length: ROW_CAP + 1 }, () => row());
  const res = validate(parsed(rows));
  assert.equal(res.success, false);
  assert.equal(res.error.details.limit, ROW_CAP);
  assert.equal(res.error.details.rowCount, ROW_CAP + 1);
});

test('exactly the cap is allowed', () => {
  const rows = Array.from({ length: ROW_CAP }, () => row());
  assert.equal(validate(parsed(rows)).success, true);
});

test('non-numeric Quantity fails with column, count and examples', () => {
  const res = validate(parsed([row({ Quantity: 'abc' }), row({ Quantity: '' })]));
  assert.equal(res.success, false);
  const err = res.error.details.typeErrors.find((e) => e.column === 'Quantity');
  assert.equal(err.count, 2);
  assert.deepEqual(err.examples, ['abc', '']);
});

test('unparseable InvoiceDate fails', () => {
  const res = validate(parsed([row({ InvoiceDate: 'not-a-date' })]));
  assert.equal(res.success, false);
  assert.ok(res.error.details.typeErrors.some((e) => e.column === 'InvoiceDate'));
});

test('refunds (negative Quantity) and blank CustomerID are NOT blocked (cleaner’s job)', () => {
  const rows = [row({ Quantity: '-2' }), row({ CustomerID: '' })];
  assert.equal(validate(parsed(rows)).success, true);
});

test('decimal quantity, zero and negative unit price are valid types', () => {
  const rows = [row({ Quantity: '2.5' }), row({ UnitPrice: '0' }), row({ UnitPrice: '-1.5' })];
  assert.equal(validate(parsed(rows)).success, true);
});

test('aggregates multiple bad columns in one row', () => {
  const res = validate(parsed([row({ Quantity: 'x', InvoiceDate: '' })]));
  assert.equal(res.success, false);
  const cols = res.error.details.typeErrors.map((e) => e.column).sort();
  assert.deepEqual(cols, ['InvoiceDate', 'Quantity']);
});

test('does not mutate the input rows', () => {
  const rows = [row({ Quantity: 'bad' })];
  const snapshot = structuredClone(rows);
  validate(parsed(rows));
  assert.deepEqual(rows, snapshot);
});

test('the space-separated datetime format is accepted', () => {
  const res = validate(parsed([row({ InvoiceDate: '2011-01-18 10:01' })]));
  assert.equal(res.success, true);
});
