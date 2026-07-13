// Derived-state selectors (ADD §4.3): pure functions computed from
// `state.analysis`, never stored. Implemented in the dashboard phase; the
// signatures below fix the public interface the dashboard will consume.

/**
 * KPI tiles (PRD FR-18): total customers, total revenue, average order value,
 * and segment count. AOV = total revenue ÷ total orders (distinct invoices).
 * @param {import('../types.js').AnalysisResult | null} analysis
 */
export function selectKpis(analysis) {
  if (!analysis) return null;
  const { customers, segments } = analysis;
  const totalRevenue = customers.reduce((sum, c) => sum + c.monetary, 0);
  const totalOrders = customers.reduce((sum, c) => sum + c.frequency, 0);
  return {
    totalCustomers: customers.length,
    totalRevenue,
    averageOrderValue: totalOrders === 0 ? 0 : totalRevenue / totalOrders,
    segmentCount: segments.length,
  };
}

/**
 * Customers-per-segment for the distribution chart, in the pipeline's
 * best→worst segment order.
 * @param {import('../types.js').AnalysisResult | null} analysis
 */
export function selectSegmentDistribution(analysis) {
  if (!analysis) return [];
  return analysis.segments.map((s) => ({ label: s.label, count: s.size }));
}

/**
 * The labeled customers, table-ready (one row per customer, order preserved).
 * @param {import('../types.js').AnalysisResult | null} analysis
 */
export function selectCustomers(analysis) {
  return analysis ? analysis.customers : [];
}

/**
 * Per-segment detail panels (PRD FR-23): each segment's label, description,
 * recommendation, size (+ share of customers), revenue share, and mean RFM,
 * in the pipeline's best→worst order.
 * @param {import('../types.js').AnalysisResult | null} analysis
 */
export function selectSegmentPanels(analysis) {
  if (!analysis) return [];
  const totalCustomers = analysis.customers.length;
  return analysis.segments.map((s) => ({
    label: s.label,
    description: s.description,
    recommendation: s.recommendation,
    size: s.size,
    sizeShare: totalCustomers === 0 ? 0 : s.size / totalCustomers,
    revenueShare: s.revenueShare,
    meanRFM: s.meanRFM,
  }));
}

/**
 * PCA scatter points, joining each PCA coordinate to its customer (index-
 * aligned, order preserved). Every point corresponds to exactly one customer.
 * @param {import('../types.js').AnalysisResult | null} analysis
 */
export function selectPcaScatter(analysis) {
  if (!analysis) return { points: [], explainedVariance: [] };
  const { pca, customers } = analysis;
  const points = customers.map((c, i) => ({
    x: pca.coords[i]?.[0] ?? 0,
    y: pca.coords[i]?.[1] ?? 0,
    customerId: c.customerId,
    segment: c.segment,
    recency: c.recency,
    frequency: c.frequency,
    monetary: c.monetary,
  }));
  return { points, explainedVariance: pca.explainedVariance ?? [] };
}
