// Turn technical clusters into deterministic, unique business segments with
// human-readable insights (ADD §7; PRD FR-14/15/17). Labels are assigned by
// ranking clusters on an RFM value score and mapping rank position onto a fixed
// best→worst ladder; descriptions reflect each cluster's relative R/F/M profile.
// Pure and immutable: inputs are read only; new objects are returned.

// Ordered best → worst. Proportional mapping picks a distinct subset for any
// k in [2, 6], always anchoring the best group to Champions and the worst to Lost.
const LADDER = ['Champions', 'Loyal Customers', 'Potential Loyalists', 'At Risk', 'Hibernating', 'Lost'];

const RECOMMENDATIONS = {
  Champions: 'Reward them and turn them into advocates with referrals and early access.',
  'Loyal Customers': 'Keep them engaged with loyalty perks and relevant upsells.',
  'Potential Loyalists': 'Nurture the habit with onboarding and targeted offers.',
  'At Risk': 'Win them back with re-engagement offers before they churn.',
  Hibernating: 'Reactivate with a strong incentive or a we-miss-you campaign.',
  Lost: 'Attempt a low-cost reactivation; otherwise deprioritize spend.',
};

/**
 * @param {{ assignments: number[], k: number }} clusterResult
 * @param {import('../types.js').CustomerRFM[]} customers  index-aligned with assignments
 * @returns {import('../types.js').Result} success →
 *   `{ segments: Segment[], customers: Array<CustomerRFM & { segment: string }> }`
 */
export function labelSegments(clusterResult, customers) {
  const { assignments, k } = clusterResult;

  const stats = buildClusterStats(assignments, customers, k);
  const norms = normalizeFeatures(stats); // min-max per feature across clusters
  // Value score in [0, 3]: recent (low recency) + frequent + high spend = best.
  const valueScores = stats.map((_, c) => 1 - norms.recency[c] + norms.frequency[c] + norms.monetary[c]);

  // Order clusters best → worst (value desc, ties broken by cluster index) and
  // give each a distinct ladder label by proportional rank position.
  const order = stats.map((_, c) => c).sort((a, b) => valueScores[b] - valueScores[a] || a - b);
  const labelByCluster = new Array(k);
  order.forEach((clusterIndex, position) => {
    const labelIndex = k > 1 ? Math.floor((position * (LADDER.length - 1)) / (k - 1)) : 0;
    labelByCluster[clusterIndex] = LADDER[Math.min(labelIndex, LADDER.length - 1)];
  });

  const totalMonetary = stats.reduce((sum, s) => sum + s.sumM, 0);

  // Segments are returned best → worst for display.
  const segments = order.map((clusterIndex) => {
    const s = stats[clusterIndex];
    const label = labelByCluster[clusterIndex];
    return {
      clusterIndex,
      label,
      description: describe(norms, clusterIndex),
      recommendation: RECOMMENDATIONS[label],
      size: s.size,
      revenueShare: totalMonetary === 0 ? 0 : s.sumM / totalMonetary,
      meanRFM: { recency: s.meanR, frequency: s.meanF, monetary: s.meanM },
    };
  });

  // Attach the label to every customer, preserving input order.
  const labeled = customers.map((c, i) => ({
    customerId: c.customerId,
    recency: c.recency,
    frequency: c.frequency,
    monetary: c.monetary,
    segment: labelByCluster[assignments[i]],
  }));

  return { success: true, data: { segments, customers: labeled } };
}

// Per-cluster size, summed and mean RFM (raw values).
function buildClusterStats(assignments, customers, k) {
  const stats = Array.from({ length: k }, () => ({ size: 0, sumR: 0, sumF: 0, sumM: 0 }));
  customers.forEach((c, i) => {
    const s = stats[assignments[i]];
    s.size += 1;
    s.sumR += c.recency;
    s.sumF += c.frequency;
    s.sumM += c.monetary;
  });
  return stats.map((s) => ({
    ...s,
    meanR: s.size ? s.sumR / s.size : 0,
    meanF: s.size ? s.sumF / s.size : 0,
    meanM: s.size ? s.sumM / s.size : 0,
  }));
}

// Min-max normalize each feature across clusters to [0, 1] (0.5 if all equal).
function normalizeFeatures(stats) {
  const normalize = (values) => {
    const min = Math.min(...values);
    const max = Math.max(...values);
    return values.map((v) => (max === min ? 0.5 : (v - min) / (max - min)));
  };
  return {
    recency: normalize(stats.map((s) => s.meanR)),
    frequency: normalize(stats.map((s) => s.meanF)),
    monetary: normalize(stats.map((s) => s.meanM)),
  };
}

// Human-readable profile from the cluster's relative position on each feature.
function describe(norms, c) {
  const recency = tier(1 - norms.recency[c], 'inactive', 'less recent', 'recent');
  const frequency = tier(norms.frequency[c], 'infrequent', 'occasional', 'frequent');
  const spend = tier(norms.monetary[c], 'low-spending', 'mid-spending', 'high-spending');
  return `${capitalize(recency)}, ${frequency}, ${spend} customers.`;
}

function tier(score, low, mid, high) {
  if (score >= 2 / 3) return high;
  if (score <= 1 / 3) return low;
  return mid;
}

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}
