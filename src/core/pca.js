import { PCA } from 'ml-pca';

// Project the standardized RFM matrix to 2D for the cluster scatter (ADD §7;
// PRD FR-16). The input is already standardized by the scaler, so PCA neither
// re-centers nor re-scales. Pure and immutable: input is read only; new arrays
// are returned.

/**
 * @param {number[][]} matrix  standardized feature rows (order preserved)
 * @returns {import('../types.js').Result} success →
 *   `{ coords: Array<[number, number]>, explainedVariance: number[] }`
 */
export function projectToPca(matrix) {
  if (matrix.length === 0) {
    return { success: true, data: { coords: [], explainedVariance: [] } };
  }

  try {
    const pca = new PCA(matrix, { center: false, scale: false });
    const coords = pca.predict(matrix, { nComponents: 2 }).to2DArray();

    // Ratios for the two retained components. A fully degenerate matrix (all
    // identical customers) yields non-finite ratios, which we report as 0.
    const explainedVariance = pca
      .getExplainedVariance()
      .slice(0, 2)
      .map((value) => (Number.isFinite(value) ? value : 0));

    return { success: true, data: { coords, explainedVariance } };
  } catch {
    return {
      success: false,
      error: { stage: 'pca', message: 'Could not build the 2-D cluster projection.' },
    };
  }
}
