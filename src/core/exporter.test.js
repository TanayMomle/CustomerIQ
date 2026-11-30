import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toExport } from './exporter.js';

const analysis = {
  customers: [
    { customerId: 'A', recency: 0, frequency: 5, monetary: 2000, segment: 'Champions' },
    { customerId: 'B,X', recency: 27, frequency: 4, monetary: 600, segment: 'Loyal Customers' },
    { customerId: 'C', recency: 217, frequency: 1, monetary: 4, segment: 'Lost' },
  ],
  segments: [
    { label: 'Champions', size: 1, revenueShare: 0.768, description: 'Recent.', recommendation: 'Reward them.', meanRFM: { recency: 0, frequency: 5, monetary: 2000 } },
    { label: 'Loyal Customers', size: 1, revenueShare: 0.23, description: 'Frequent.', recommendation: 'Keep them engaged.', meanRFM: { recency: 27, frequency: 4, monetary: 600 } },
    { label: 'Lost', size: 1, revenueShare: 0.002, description: 'Inactive.', recommendation: 'Attempt reactivation.', meanRFM: { recency: 217, frequency: 1, monetary: 4 } },
  ],
};

test('CSV has the fixed header and one row per customer', () => {
  const { data } = toExport(analysis);
  const lines = data.csv.split('\r\n');
  assert.equal(lines[0], 'CustomerID,Recency,Frequency,Monetary,Segment');
  assert.equal(lines.length, 1 + analysis.customers.length);
});

test('CSV rows exactly match AnalysisResult customer values (monetary to 2dp)', () => {
  const rows = toExport(analysis).data.csv.split('\r\n').slice(1);
  analysis.customers.forEach((c, i) => {
    const id = /[",\r\n]/.test(c.customerId) ? `"${c.customerId}"` : c.customerId;
    assert.equal(rows[i], `${id},${c.recency},${c.frequency},${c.monetary.toFixed(2)},${c.segment}`);
  });
});

test('monetary is rounded to two decimals (no floating-point artifacts)', () => {
  const one = {
    customers: [{ customerId: 'X', recency: 1, frequency: 1, monetary: 15.299999999999999, segment: 'Champions' }],
    segments: [
      { label: 'Champions', size: 1, revenueShare: 1, description: 'd', recommendation: 'r', meanRFM: { recency: 1, frequency: 1, monetary: 15.3 } },
    ],
  };
  const row = toExport(one).data.csv.split('\r\n')[1];
  assert.equal(row, 'X,1,1,15.30,Champions');
});

test('a customerId containing a comma is CSV-escaped', () => {
  assert.ok(toExport(analysis).data.csv.includes('"B,X"'));
});

test('customerIds that look like spreadsheet formulas are neutralized', () => {
  const risky = {
    customers: ['=1+1', '+SUM(A1)', '-2+3', '@cmd', '=A,B'].map((customerId) => ({
      customerId,
      recency: 1,
      frequency: 1,
      monetary: 1,
      segment: 'Lost',
    })),
    segments: [],
  };
  const rows = toExport(risky).data.csv.split('\r\n').slice(1);
  assert.deepEqual(
    rows.map((r) => r.slice(0, r.lastIndexOf(',1,1,1.00,'))),
    ["'=1+1", "'+SUM(A1)", "'-2+3", "'@cmd", `"'=A,B"`],
  );
});

test('summary lists every segment with its recommendation', () => {
  const { summary } = toExport(analysis).data;
  for (const s of analysis.segments) {
    assert.ok(summary.includes(s.label), `missing ${s.label}`);
    assert.ok(summary.includes(s.recommendation), `missing recommendation for ${s.label}`);
  }
});

test('summary reports the correct counts', () => {
  const { summary } = toExport(analysis).data;
  assert.ok(summary.includes('Customers: 3'));
  assert.ok(summary.includes('Segments: 3'));
});

test('no analysis → export-stage failure', () => {
  const result = toExport(null);
  assert.equal(result.success, false);
  assert.equal(result.error.stage, 'export');
});

test('export is deterministic', () => {
  assert.deepEqual(toExport(analysis), toExport(analysis));
});
