import { test } from 'node:test';
import assert from 'node:assert/strict';
import { labelSegments } from './segments.js';

const rfm = (customerId, recency, frequency, monetary) => ({
  customerId,
  recency,
  frequency,
  monetary,
});

// Two customers per cluster, decreasing value from cluster 0 → k-1.
function scenario(k) {
  const customers = [];
  const assignments = [];
  for (let c = 0; c < k; c += 1) {
    // cluster 0: recent/frequent/high-spend; last cluster: inactive/rare/low-spend
    const recency = 1 + c * 40;
    const frequency = 50 - c * 8;
    const monetary = 10000 - c * 1500;
    customers.push(rfm(`${c}a`, recency, frequency, monetary));
    customers.push(rfm(`${c}b`, recency, frequency, monetary));
    assignments.push(c, c);
  }
  return { customers, clusterResult: { assignments, k } };
}

const labelFor = (segments, clusterIndex) => segments.find((s) => s.clusterIndex === clusterIndex).label;

test('best cluster → Champions, worst → Lost (k = 3)', () => {
  const { customers, clusterResult } = scenario(3);
  const { segments } = labelSegments(clusterResult, customers).data;
  assert.equal(labelFor(segments, 0), 'Champions');
  assert.equal(labelFor(segments, 2), 'Lost');
  assert.equal(labelFor(segments, 1), 'Potential Loyalists');
});

test('labels are unique for every k in 2..6, anchored best→worst', () => {
  for (let k = 2; k <= 6; k += 1) {
    const { customers, clusterResult } = scenario(k);
    const { segments } = labelSegments(clusterResult, customers).data;
    const labels = segments.map((s) => s.label);
    assert.equal(new Set(labels).size, k, `labels not unique for k=${k}`);
    assert.equal(labelFor(segments, 0), 'Champions');
    assert.equal(labelFor(segments, k - 1), 'Lost');
  }
});

test('segments are returned best → worst', () => {
  const { customers, clusterResult } = scenario(4);
  const { segments } = labelSegments(clusterResult, customers).data;
  assert.equal(segments[0].label, 'Champions');
  assert.equal(segments[segments.length - 1].label, 'Lost');
});

test('descriptions reflect the actual RFM profile', () => {
  const { customers, clusterResult } = scenario(3);
  const { segments } = labelSegments(clusterResult, customers).data;
  const champions = segments.find((s) => s.label === 'Champions');
  const lost = segments.find((s) => s.label === 'Lost');
  assert.match(champions.description, /Recent, frequent, high-spending/);
  assert.match(lost.description, /Inactive, infrequent, low-spending/);
});

test('each segment carries a recommendation matching its label', () => {
  const { customers, clusterResult } = scenario(3);
  const { segments } = labelSegments(clusterResult, customers).data;
  assert.ok(segments.every((s) => typeof s.recommendation === 'string' && s.recommendation.length > 0));
  assert.match(segments.find((s) => s.label === 'At Risk' || s.label === 'Champions').recommendation, /\w/);
});

test('size, meanRFM and revenueShare are correct', () => {
  const customers = [
    rfm('a', 1, 10, 100),
    rfm('b', 3, 20, 300),
    rfm('c', 90, 1, 40),
  ];
  const { segments } = labelSegments({ assignments: [0, 0, 1], k: 2 }, customers).data;
  const c0 = segments.find((s) => s.clusterIndex === 0);
  assert.equal(c0.size, 2);
  assert.equal(c0.meanRFM.recency, 2); // (1+3)/2
  assert.equal(c0.meanRFM.monetary, 200); // (100+300)/2
  const totalShare = segments.reduce((sum, s) => sum + s.revenueShare, 0);
  assert.ok(Math.abs(totalShare - 1) < 1e-9);
});

test('attaches the segment label to every customer, preserving order', () => {
  const { customers, clusterResult } = scenario(3);
  const res = labelSegments(clusterResult, customers).data;
  assert.equal(res.customers.length, customers.length);
  res.customers.forEach((c, i) => {
    assert.equal(c.customerId, customers[i].customerId); // order preserved
    const expected = res.segments.find((s) => s.clusterIndex === clusterResult.assignments[i]).label;
    assert.equal(c.segment, expected);
  });
});

test('identical clusters still get unique labels (deterministic tie-break)', () => {
  const customers = [rfm('a', 10, 5, 100), rfm('b', 10, 5, 100)];
  const { segments } = labelSegments({ assignments: [0, 1], k: 2 }, customers).data;
  assert.equal(new Set(segments.map((s) => s.label)).size, 2);
});

test('all-zero monetary yields revenueShare 0 (no divide-by-zero)', () => {
  const customers = [rfm('a', 1, 1, 0), rfm('b', 50, 1, 0), rfm('c', 90, 1, 0)];
  const { segments } = labelSegments({ assignments: [0, 1, 2], k: 3 }, customers).data;
  assert.ok(segments.every((s) => s.revenueShare === 0));
});

test('is deterministic (identical input → identical output)', () => {
  const { customers, clusterResult } = scenario(4);
  assert.deepEqual(labelSegments(clusterResult, customers), labelSegments(clusterResult, customers));
});

test('does not mutate inputs', () => {
  const { customers, clusterResult } = scenario(3);
  const custSnap = structuredClone(customers);
  const crSnap = structuredClone(clusterResult);
  labelSegments(clusterResult, customers);
  assert.deepEqual(customers, custSnap);
  assert.deepEqual(clusterResult, crSnap);
});
