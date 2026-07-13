import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runPipeline } from './pipeline.js';

const fileFrom = (csv) => ({ text: async () => csv });
const HEADER = 'CustomerID,InvoiceNo,InvoiceDate,Quantity,UnitPrice';

// Six customers across value tiers, plus one refund, one blank id, and two
// non-positive-revenue lines (13 lines total; 9 kept).
const FULL_CSV = [
  HEADER,
  'C1,1,2011-01-10,10,50',
  'C1,2,2011-01-09,8,40',
  'C2,3,2011-01-08,9,45',
  'C2,4,2011-01-07,7,35',
  'C3,5,2010-12-01,3,10',
  'C3,6,2010-11-15,2,8',
  'C4,7,2010-10-01,1,5',
  'C5,8,2011-01-05,6,30',
  'C6,9,2010-09-01,1,3',
  'C2,10,2011-01-06,-2,45', // refund
  ',11,2011-01-06,5,20', // blank CustomerID
  'C3,12,2010-12-02,0,10', // non-positive (zero qty)
  'C4,13,2010-10-02,2,0', // non-positive (zero price)
].join('\n');

test('happy path produces a complete AnalysisResult', async () => {
  const res = await runPipeline(fileFrom(FULL_CSV));
  assert.equal(res.success, true);
  const { customers, segments, pca, exclusion } = res.data;

  assert.equal(customers.length, 6); // six distinct customers survive cleaning
  assert.ok(segments.length >= 2 && segments.length <= 5); // k in [2, n-1]
  assert.equal(pca.coords.length, 6); // index-aligned with customers
  assert.equal(pca.explainedVariance.length, 2);
  assert.deepEqual(exclusion, {
    keptRows: 9,
    excludedRefunds: 1,
    droppedBlankId: 1,
    excludedNonPositive: 2,
  });
});

test('every customer carries a label that exists among the segments', async () => {
  const { data } = await runPipeline(fileFrom(FULL_CSV));
  const labels = new Set(data.segments.map((s) => s.label));
  assert.ok(data.customers.every((c) => labels.has(c.segment)));
  assert.ok(data.segments.some((s) => s.label === 'Champions'));
});

test('KPIs are not stored in the result (derived by selectors)', async () => {
  const { data } = await runPipeline(fileFrom(FULL_CSV));
  assert.equal('kpis' in data, false);
});

test('is deterministic (identical CSV → identical result)', async () => {
  const a = await runPipeline(fileFrom(FULL_CSV));
  const b = await runPipeline(fileFrom(FULL_CSV));
  assert.deepEqual(a, b);
});

test('short-circuits at parse for a broken CSV', async () => {
  const res = await runPipeline(fileFrom(`${HEADER}\nA,1,2010-12-01,5`)); // too few fields
  assert.equal(res.success, false);
  assert.equal(res.error.stage, 'parse');
});

test('short-circuits at validate for a missing column', async () => {
  const csv = ['CustomerID,InvoiceNo,InvoiceDate,Quantity', 'A,1,2010-12-01,5'].join('\n');
  const res = await runPipeline(fileFrom(csv));
  assert.equal(res.success, false);
  assert.equal(res.error.stage, 'validate');
});

test('short-circuits at clean when everything is excluded', async () => {
  const csv = [HEADER, 'A,1,2010-12-01,-5,10', 'B,2,2010-12-02,-1,10'].join('\n');
  const res = await runPipeline(fileFrom(csv));
  assert.equal(res.success, false);
  assert.equal(res.error.stage, 'clean');
});

test('short-circuits at cluster when there are too few customers', async () => {
  const csv = [HEADER, 'A,1,2010-12-01,5,10', 'B,2,2010-12-02,3,20'].join('\n');
  const res = await runPipeline(fileFrom(csv));
  assert.equal(res.success, false);
  assert.equal(res.error.stage, 'cluster');
});
