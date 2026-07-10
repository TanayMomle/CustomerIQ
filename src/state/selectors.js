// Derived-state selectors (ADD §4.3): pure functions computed from
// `state.analysis`, never stored. Implemented in the dashboard phase; the
// signatures below fix the public interface the dashboard will consume.

/** KPI tiles (total customers, revenue, AOV, segment count). */
export function selectKpis() {
  return null;
}

/** Per-segment rollups for cards and comparison charts. */
export function selectSegments() {
  return [];
}

/** Chart-ready datasets (segment sizes, revenue share, RFM, PCA points). */
export function selectChartData() {
  return [];
}
