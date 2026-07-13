import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeRfm } from './rfm.js';

const tx = (overrides = {}) => ({
  customerId: 'A',
  invoiceNo: '1',
  invoiceDate: '2010-12-01',
  lineRevenue: 10,
  ...overrides,
});

const byId = (data) => Object.fromEntries(data.map((c) => [c.customerId, c]));
const close = (a, b) => assert.ok(Math.abs(a - b) <= 1e-9, `${a} ≉ ${b}`);

test('single customer, single transaction → recency 0, frequency 1, monetary = revenue', () => {
  const res = computeRfm([tx({ lineRevenue: 42 })]);
  assert.equal(res.success, true);
  assert.deepEqual(res.data, [{ customerId: 'A', recency: 0, frequency: 1, monetary: 42 }]);
});

test('Frequency counts DISTINCT invoices; duplicate invoice lines sum into Monetary', () => {
  const res = computeRfm([
    tx({ invoiceNo: '1', lineRevenue: 10 }),
    tx({ invoiceNo: '1', lineRevenue: 5 }), // same invoice, another line item
    tx({ invoiceNo: '2', lineRevenue: 7 }), // second invoice
  ]);
  const a = res.data[0];
  assert.equal(a.frequency, 2); // two distinct invoices
  close(a.monetary, 22); // all three lines summed
});

test('Recency reference date is the latest day across the whole dataset', () => {
  const res = computeRfm([
    tx({ customerId: 'A', invoiceDate: '2010-12-01' }),
    tx({ customerId: 'B', invoiceDate: '2010-12-10' }),
  ]);
  const c = byId(res.data);
  assert.equal(c.B.recency, 0); // most recent overall
  assert.equal(c.A.recency, 9); // 9 days before the reference
});

test('Recency uses the customer’s most recent transaction', () => {
  const res = computeRfm([
    tx({ customerId: 'A', invoiceNo: '1', invoiceDate: '2010-12-01' }),
    tx({ customerId: 'A', invoiceNo: '2', invoiceDate: '2010-12-05' }),
    tx({ customerId: 'B', invoiceNo: '3', invoiceDate: '2010-12-10' }),
  ]);
  const c = byId(res.data);
  assert.equal(c.A.recency, 5); // from Dec 5 (latest for A) to Dec 10
  assert.equal(c.A.frequency, 2);
});

test('Recency is day-granular: time-of-day is ignored', () => {
  const res = computeRfm([
    tx({ customerId: 'A', invoiceDate: '2010-12-05 08:00' }),
    tx({ customerId: 'B', invoiceDate: '2010-12-05 20:30' }),
  ]);
  const c = byId(res.data);
  assert.equal(c.A.recency, 0); // same calendar day → same reference day
  assert.equal(c.B.recency, 0);
});

test('crossing midnight counts as one day regardless of time', () => {
  const res = computeRfm([
    tx({ customerId: 'A', invoiceDate: '2010-12-01 23:59' }),
    tx({ customerId: 'B', invoiceDate: '2010-12-02 00:01' }),
  ]);
  assert.equal(byId(res.data).A.recency, 1);
});

test('produces one row per customer, preserving first-seen order', () => {
  const res = computeRfm([tx({ customerId: 'B' }), tx({ customerId: 'A' }), tx({ customerId: 'B' })]);
  assert.deepEqual(
    res.data.map((c) => c.customerId),
    ['B', 'A'],
  );
});

test('Monetary sums decimal revenue', () => {
  const res = computeRfm([tx({ lineRevenue: 2.55 }), tx({ invoiceNo: '2', lineRevenue: 3.39 })]);
  close(res.data[0].monetary, 5.94);
});

test('does not mutate input rows', () => {
  const rows = [tx(), tx({ invoiceNo: '2' })];
  const snapshot = structuredClone(rows);
  computeRfm(rows);
  assert.deepEqual(rows, snapshot);
});

test('is deterministic (identical input → identical output)', () => {
  const rows = [tx({ customerId: 'A' }), tx({ customerId: 'B', invoiceDate: '2010-12-09' })];
  assert.deepEqual(computeRfm(rows), computeRfm(rows));
});

test('empty input yields an empty feature set', () => {
  assert.deepEqual(computeRfm([]), { success: true, data: [] });
});
