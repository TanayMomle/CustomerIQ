// Thin numeric helpers over simple-statistics (ADD §2, Simplicity Audit §13).
// No domain knowledge — just reusable math the pipeline shares. simple-statistics
// is imported in exactly this one place, so it stays the single dependency seam
// (ADD §7 dependency diagram). Every function returns a new value and never
// mutates its input (ADD Decision 3).
import { mean as ssMean, standardDeviation as ssStd } from 'simple-statistics';

/**
 * Arithmetic mean of a non-empty numeric array.
 * @param {number[]} values
 * @returns {number}
 */
export function mean(values) {
  if (values.length === 0) throw new Error('statistics.mean: requires at least one value');
  return ssMean(values);
}

/**
 * Population standard deviation (divides by n) — the convention for z-score
 * feature scaling (matches scikit-learn's StandardScaler, ddof=0).
 * @param {number[]} values
 * @returns {number}
 */
export function standardDeviation(values) {
  if (values.length === 0) {
    throw new Error('statistics.standardDeviation: requires at least one value');
  }
  return ssStd(values);
}

/**
 * Element-wise log1p transform (log(1 + x)). Used to reduce the right-skew of
 * RFM before scaling; log1p keeps 0 → 0 and is defined for all x > -1, so it is
 * safe for the non-negative RFM values the scaler passes.
 * @param {number[]} values
 * @returns {number[]} a new array
 */
export function logTransform(values) {
  return values.map((value) => Math.log1p(value));
}

/**
 * Column-wise standardization (z-score) of a rectangular numeric matrix. Each
 * column is centered and scaled by its own mean and population stddev. A
 * constant column (stddev 0) maps to all zeros, since it carries no
 * discriminating information and must not divide by zero.
 * @param {number[][]} matrix  rows × columns
 * @returns {number[][]} a new matrix (input is not mutated)
 */
export function standardizeMatrix(matrix) {
  if (matrix.length === 0) return [];
  const columnCount = matrix[0].length;

  const means = [];
  const stdevs = [];
  for (let j = 0; j < columnCount; j += 1) {
    const column = matrix.map((row) => row[j]);
    means.push(mean(column));
    stdevs.push(standardDeviation(column));
  }

  return matrix.map((row) =>
    row.map((value, j) => (stdevs[j] === 0 ? 0 : (value - means[j]) / stdevs[j])),
  );
}
