import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  selectKpis,
  selectSegmentDistribution,
  selectPcaScatter,
  selectCustomers,
  selectSegmentPanels,
} from './selectors.js';

const analysis = {
  customers: [
    { customerId: 'A', recency: 1, frequency: 2, monetary: 100, segment: 'Champions' },
    { customerId: 'B', recency: 5, frequency: 3, monetary: 200, segment: 'Champions' },
    { customerId: 'C', recency: 9, frequency: 1, monetary: 50, segment: 'Lost' },
  ],
  segments: [
    {
      label: 'Champions',
      size: 2,
      revenueShare: 0.857,
      description: 'Recent, frequent, high-spending customers.',
      recommendation: 'Reward them and turn them into advocates.',
      meanRFM: { recency: 3, frequency: 2.5, monetary: 150 },
    },
    {
      label: 'Lost',
      size: 1,
      revenueShare: 0.143,
      description: 'Inactive, infrequent, low-spending customers.',
      recommendation: 'Attempt a low-cost reactivation.',
      meanRFM: { recency: 9, frequency: 1, monetary: 50 },
    },
  ],
  pca: {
    coords: [
      [-1.2, 0.3],
      [-0.9, -0.1],
      [1.8, 0.4],
    ],
    explainedVariance: [0.82, 0.18],
  },
};

test('selectKpis computes totals, AOV and segment count', () => {
  const k = selectKpis(analysis);
  assert.equal(k.totalCustomers, 3);
  assert.equal(k.totalRevenue, 350);
  assert.ok(Math.abs(k.averageOrderValue - 350 / 6) < 1e-9); // 6 total orders
  assert.equal(k.segmentCount, 2);
});

test('selectKpis returns null when there is no analysis', () => {
  assert.equal(selectKpis(null), null);
});

test('AOV is 0 when there are no orders (no divide-by-zero)', () => {
  const k = selectKpis({
    customers: [{ customerId: 'A', recency: 0, frequency: 0, monetary: 0, segment: 'x' }],
    segments: [{ label: 'x' }],
  });
  assert.equal(k.averageOrderValue, 0);
});

test('selectSegmentDistribution mirrors segment labels and sizes, in order', () => {
  assert.deepEqual(selectSegmentDistribution(analysis), [
    { label: 'Champions', count: 2 },
    { label: 'Lost', count: 1 },
  ]);
});

test('selectPcaScatter joins each coordinate to its customer, order preserved', () => {
  const { points, explainedVariance } = selectPcaScatter(analysis);
  assert.equal(points.length, analysis.customers.length); // one point per customer
  points.forEach((p, i) => {
    assert.equal(p.customerId, analysis.customers[i].customerId); // ordering preserved
    assert.equal(p.x, analysis.pca.coords[i][0]); // exact coordinate
    assert.equal(p.y, analysis.pca.coords[i][1]);
    assert.equal(p.segment, analysis.customers[i].segment);
    assert.equal(p.monetary, analysis.customers[i].monetary);
  });
  assert.deepEqual(explainedVariance, [0.82, 0.18]);
});

test('selectPcaScatter and selectSegmentDistribution are safe for null analysis', () => {
  assert.deepEqual(selectSegmentDistribution(null), []);
  assert.deepEqual(selectPcaScatter(null), { points: [], explainedVariance: [] });
});

test('selectCustomers returns the labeled customers (one row per customer), [] for null', () => {
  assert.equal(selectCustomers(analysis), analysis.customers);
  assert.equal(selectCustomers(analysis).length, analysis.customers.length);
  assert.deepEqual(selectCustomers(null), []);
});

test('selectSegmentPanels derives size share and passes segment fields through', () => {
  const panels = selectSegmentPanels(analysis);
  assert.equal(panels.length, 2);
  const champ = panels[0];
  assert.equal(champ.label, 'Champions');
  assert.equal(champ.size, 2);
  assert.ok(Math.abs(champ.sizeShare - 2 / 3) < 1e-9); // 2 of 3 customers
  assert.equal(champ.revenueShare, 0.857);
  assert.equal(champ.recommendation, analysis.segments[0].recommendation);
  assert.deepEqual(champ.meanRFM, analysis.segments[0].meanRFM);
  assert.deepEqual(
    panels.map((p) => p.label),
    ['Champions', 'Lost'], // best→worst order preserved
  );
});

test('selectSegmentPanels is safe for null analysis', () => {
  assert.deepEqual(selectSegmentPanels(null), []);
});
