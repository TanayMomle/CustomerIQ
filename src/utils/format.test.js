import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatNumber, formatCurrency, formatDecimal, formatPercent } from './format.js';

test('formatNumber groups integers and guards non-finite input', () => {
  assert.equal(formatNumber(1234567), '1,234,567');
  assert.equal(formatNumber(0), '0');
  assert.equal(formatNumber(undefined), '0');
  assert.equal(formatNumber(NaN), '0');
});

test('formatCurrency uses grouped, two-decimal, symbol-free formatting', () => {
  assert.equal(formatCurrency(1234.5), '1,234.50');
  assert.equal(formatCurrency(0), '0.00');
  assert.equal(formatCurrency(1000000), '1,000,000.00');
  assert.equal(formatCurrency(undefined), '0.00');
});

test('formatDecimal keeps one fractional digit and guards non-finite', () => {
  assert.equal(formatDecimal(47.5), '47.5');
  assert.equal(formatDecimal(5), '5');
  assert.equal(formatDecimal(2.34), '2.3');
  assert.equal(formatDecimal(undefined), '0');
});

test('formatPercent renders a [0,1] fraction as a percentage', () => {
  assert.equal(formatPercent(0.747), '74.7%');
  assert.equal(formatPercent(0.25), '25%');
  assert.equal(formatPercent(0), '0%');
  assert.equal(formatPercent(NaN), '0%');
});
