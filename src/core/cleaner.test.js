import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clean } from './cleaner.js';

const row = (overrides = {}) => ({
  CustomerID: 'A',
  InvoiceNo: '1',
  InvoiceDate: '2010-12-01 08:26',
  Quantity: '2',
  UnitPrice: '10',
  ...overrides,
});

const close = (a, b) => assert.ok(Math.abs(a - b) <= 1e-9, `${a} ≉ ${b}`);

test('keeps valid rows and computes line revenue (Quantity × UnitPrice)', () => {
  const res = clean([row()]);
  assert.equal(res.success, true);
  assert.deepEqual(res.data.rows[0], {
    customerId: 'A',
    invoiceNo: '1',
    invoiceDate: '2010-12-01 08:26',
    lineRevenue: 20,
  });
  assert.deepEqual(
    {
      kept: res.data.keptRows,
      refunds: res.data.excludedRefunds,
      blank: res.data.droppedBlankId,
      nonPositive: res.data.excludedNonPositive,
    },
    { kept: 1, refunds: 0, blank: 0, nonPositive: 0 },
  );
});

test('excludes refunds (Quantity < 0)', () => {
  const res = clean([row({ Quantity: '5' }), row({ Quantity: '-3' })]);
  assert.equal(res.data.keptRows, 1);
  assert.equal(res.data.excludedRefunds, 1);
});

test('drops blank and whitespace-only CustomerID', () => {
  const res = clean([row({ CustomerID: '' }), row({ CustomerID: '   ' }), row()]);
  assert.equal(res.data.keptRows, 1);
  assert.equal(res.data.droppedBlankId, 2);
});

test('excludes non-positive revenue: zero Quantity, zero and negative UnitPrice', () => {
  const res = clean([
    row({ Quantity: '0' }), // revenue 0
    row({ UnitPrice: '0' }), // revenue 0
    row({ UnitPrice: '-5' }), // revenue negative
    row(), // kept (revenue 20)
  ]);
  assert.equal(res.data.keptRows, 1);
  assert.equal(res.data.excludedNonPositive, 3);
});

test('every kept line has strictly positive revenue (guarantees Monetary > 0)', () => {
  const res = clean([row({ UnitPrice: '0' }), row({ Quantity: '0' }), row({ Quantity: '4' })]);
  assert.ok(res.data.rows.every((r) => r.lineRevenue > 0));
});

test('refund precedence: a negative-Quantity line counts as refund, not non-positive', () => {
  const res = clean([row({ Quantity: '-2', UnitPrice: '5' })]); // refund, though revenue is negative
  assert.equal(res.success, false); // only row excluded → clean failure
  assert.deepEqual(res.error.details, { excludedRefunds: 1, droppedBlankId: 0, excludedNonPositive: 0 });
});

test('blank-id takes precedence over refund and non-positive', () => {
  const res = clean([row({ CustomerID: '', Quantity: '-1' }), row({ CustomerID: '  ', UnitPrice: '0' })]);
  assert.equal(res.success, false);
  assert.deepEqual(res.error.details, { excludedRefunds: 0, droppedBlankId: 2, excludedNonPositive: 0 });
});

test('counts are mutually exclusive and sum to the input size', () => {
  const rows = [
    row(), // keep
    row({ CustomerID: 'B' }), // keep
    row({ Quantity: '-1' }), // refund
    row({ CustomerID: '' }), // blank
    row({ UnitPrice: '0' }), // non-positive
    row({ Quantity: '0' }), // non-positive
  ];
  const res = clean(rows);
  const { keptRows, excludedRefunds, droppedBlankId, excludedNonPositive } = res.data;
  assert.deepEqual({ keptRows, excludedRefunds, droppedBlankId, excludedNonPositive }, {
    keptRows: 2,
    excludedRefunds: 1,
    droppedBlankId: 1,
    excludedNonPositive: 2,
  });
  assert.equal(keptRows + excludedRefunds + droppedBlankId + excludedNonPositive, rows.length);
});

test('trims CustomerID for the grouping key', () => {
  const res = clean([row({ CustomerID: '  A  ' })]);
  assert.equal(res.data.rows[0].customerId, 'A');
});

test('all rows excluded → clean-stage failure with counts', () => {
  const res = clean([row({ Quantity: '-1' }), row({ UnitPrice: '0' })]);
  assert.equal(res.success, false);
  assert.equal(res.error.stage, 'clean');
  assert.deepEqual(res.error.details, { excludedRefunds: 1, droppedBlankId: 0, excludedNonPositive: 1 });
});

test('computes decimal line revenue', () => {
  const res = clean([row({ Quantity: '6', UnitPrice: '3.39' })]);
  close(res.data.rows[0].lineRevenue, 20.34);
});

test('does not mutate input and returns new row objects', () => {
  const rows = [row()];
  const snapshot = structuredClone(rows);
  const res = clean(rows);
  assert.deepEqual(rows, snapshot);
  assert.notEqual(res.data.rows[0], rows[0]);
});

test('is deterministic and preserves kept-row order', () => {
  const rows = [row({ InvoiceNo: '1' }), row({ Quantity: '-1' }), row({ InvoiceNo: '3' })];
  assert.deepEqual(clean(rows), clean(rows));
  assert.deepEqual(
    clean(rows).data.rows.map((r) => r.invoiceNo),
    ['1', '3'],
  );
});
