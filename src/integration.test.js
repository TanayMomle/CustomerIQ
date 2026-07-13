import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reducer, initialState, Phase } from './state/reducer.js';
import { fileSelected, validationPassed, analysisSucceeded, analysisFailed } from './state/actions.js';
import { runPipeline } from './core/pipeline.js';

// Blob-like file stub, matching what useAnalysis receives from the DropZone.
const fileFrom = (csv, name = 'data.csv') => ({ name, size: csv.length, text: async () => csv });

const HEADER = 'CustomerID,InvoiceNo,InvoiceDate,Quantity,UnitPrice';
const GOOD = [
  HEADER,
  'C1,1,2011-01-10,10,50',
  'C2,2,2011-01-08,9,45',
  'C3,3,2010-12-01,3,10',
  'C4,4,2010-10-01,1,5',
  'C5,5,2011-01-05,6,30',
  'C6,6,2010-09-01,1,3',
].join('\n');

// Replays the exact dispatch sequence useAnalysis performs, against the real
// reducer and pipeline — verifying Upload → Pipeline → State end to end.
async function drive(file) {
  let state = initialState;
  state = reducer(state, fileSelected({ name: file.name, size: file.size }));
  state = reducer(state, validationPassed());
  const result = await runPipeline(file);
  const action = result.success ? analysisSucceeded(result.data) : analysisFailed(result.error);
  return reducer(state, action);
}

test('the FSM advances validating → processing on the pre-flight dispatches', () => {
  let state = reducer(initialState, fileSelected({ name: 'x.csv', size: 10 }));
  assert.equal(state.phase, Phase.VALIDATING);
  assert.deepEqual(state.fileMeta, { name: 'x.csv', size: 10 });
  state = reducer(state, validationPassed());
  assert.equal(state.phase, Phase.PROCESSING);
});

test('a successful upload lands the AnalysisResult in state (phase ready)', async () => {
  const state = await drive(fileFrom(GOOD));
  assert.equal(state.phase, Phase.READY);
  assert.equal(state.error, null);
  assert.ok(state.analysis.customers.length === 6);
  assert.ok(state.analysis.segments.length >= 2);
  assert.equal(state.analysis.pca.coords.length, state.analysis.customers.length);
  assert.ok('exclusion' in state.analysis);
});

test('a pipeline failure lands in the error phase with the stage preserved', async () => {
  const bad = ['CustomerID,InvoiceNo,InvoiceDate,Quantity', 'A,1,2010-12-01,5'].join('\n');
  const state = await drive(fileFrom(bad));
  assert.equal(state.phase, Phase.ERROR);
  assert.equal(state.error.stage, 'validate');
  assert.equal(state.analysis, null);
});

test('the whole flow is deterministic (identical file → identical end state)', async () => {
  assert.deepEqual(await drive(fileFrom(GOOD)), await drive(fileFrom(GOOD)));
});
