import { test } from 'node:test';
import assert from 'node:assert/strict';
import { colorForSegment, chartChrome } from './palette.js';

const LABELS = [
  'Champions',
  'Loyal Customers',
  'Potential Loyalists',
  'At Risk',
  'Hibernating',
  'Lost',
];

test('each business label maps to a distinct color (per theme)', () => {
  for (const theme of ['light', 'dark']) {
    const colors = LABELS.map((l) => colorForSegment(l, theme));
    assert.equal(new Set(colors).size, LABELS.length, `colors not distinct in ${theme}`);
  }
});

test('color follows the label, not call order (deterministic)', () => {
  assert.equal(colorForSegment('Champions', 'light'), colorForSegment('Champions', 'light'));
  assert.notEqual(colorForSegment('Champions', 'light'), colorForSegment('Champions', 'dark'));
});

test('an unknown label falls back to the muted color', () => {
  assert.equal(colorForSegment('Whatever', 'light'), '#898781');
});

test('chartChrome differs by theme', () => {
  assert.notEqual(chartChrome('light').grid, chartChrome('dark').grid);
});
