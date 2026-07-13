import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv } from './csvParser.js';

// A Blob-like stub exposing only text(), which is all parseCsv depends on.
const fileFrom = (csv) => ({ text: async () => csv });

const HEADER = 'CustomerID,InvoiceNo,InvoiceDate,Quantity,UnitPrice';
const WELL_FORMED = [
  HEADER,
  '17850,536365,2010-12-01 08:26,6,2.55',
  '17850,536365,2010-12-01 08:26,6,3.39',
  '13047,536367,2010-12-01 08:34,-2,4.25',
].join('\n');

test('parses a well-formed transaction CSV into rows + meta', async () => {
  const res = await parseCsv(fileFrom(WELL_FORMED));
  assert.equal(res.success, true);
  assert.equal(res.data.rows.length, 3);
  assert.deepEqual(res.data.meta.fields, [
    'CustomerID',
    'InvoiceNo',
    'InvoiceDate',
    'Quantity',
    'UnitPrice',
  ]);
  assert.equal(res.data.meta.rowCount, 3);
});

test('values are raw strings — no type coercion (parsing only)', async () => {
  const res = await parseCsv(fileFrom(WELL_FORMED));
  const row = res.data.rows[0];
  assert.equal(row.Quantity, '6');
  assert.equal(row.UnitPrice, '2.55');
  assert.equal(typeof row.Quantity, 'string');
});

test('does not validate or clean — refunds and blank IDs are passed through', async () => {
  const csv = [HEADER, ',536999,2010-12-05,3,1.00', 'A,1,2010-12-06,-5,2.00'].join('\n');
  const res = await parseCsv(fileFrom(csv));
  assert.equal(res.success, true);
  assert.equal(res.data.rows.length, 2); // nothing dropped
  assert.equal(res.data.rows[0].CustomerID, ''); // blank id kept
  assert.equal(res.data.rows[1].Quantity, '-5'); // refund kept
});

test('skips blank lines (rowCount excludes them)', async () => {
  const csv = [HEADER, 'A,1,2010-12-01,1,1.00', '', 'B,2,2010-12-02,2,2.00', ''].join('\n');
  const res = await parseCsv(fileFrom(csv));
  assert.equal(res.success, true);
  assert.equal(res.data.rows.length, 2);
});

test('header-only file parses to zero rows (emptiness is the validator’s job)', async () => {
  const res = await parseCsv(fileFrom(HEADER + '\n'));
  assert.equal(res.success, true);
  assert.equal(res.data.rows.length, 0);
  assert.equal(res.data.meta.rowCount, 0);
});

test('broken structure returns a parse-stage failure Result', async () => {
  const broken = [HEADER, 'A,1,2010-12-01,5']; // too few fields
  const res = await parseCsv(fileFrom(broken.join('\n')));
  assert.equal(res.success, false);
  assert.equal(res.error.stage, 'parse');
  assert.match(res.error.message, /could not be parsed/i);
});

test('a file that cannot be read returns a parse-stage failure', async () => {
  const res = await parseCsv({
    text: async () => {
      throw new Error('read error');
    },
  });
  assert.equal(res.success, false);
  assert.equal(res.error.stage, 'parse');
});

test('is deterministic (same input → identical rows)', async () => {
  const a = await parseCsv(fileFrom(WELL_FORMED));
  const b = await parseCsv(fileFrom(WELL_FORMED));
  assert.deepEqual(a.data.rows, b.data.rows);
});

test('works with a real File object (browser input type)', async () => {
  const file = new File([WELL_FORMED], 'orders.csv', { type: 'text/csv' });
  const res = await parseCsv(file);
  assert.equal(res.success, true);
  assert.equal(res.data.rows.length, 3);
});
