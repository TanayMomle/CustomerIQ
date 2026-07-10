// Thin numeric helpers over simple-statistics (ADD §2). No domain knowledge.
// Implemented alongside the scaler in the pipeline phase.

/** Column-wise standardization (z-score) of a numeric matrix. */
export function standardizeMatrix() {
  throw new Error('statistics.standardizeMatrix: not implemented');
}

/** Element-wise log1p transform to reduce skew. */
export function logTransform() {
  throw new Error('statistics.logTransform: not implemented');
}
