import { kmeans } from 'ml-kmeans';
import { RANDOM_SEED, K_MIN, K_MAX } from '../config.js';

// Cluster the scaled feature matrix with K-Means (ADD §7; PRD §8.6). Every k in
// the configured range is fitted with the fixed seed, and the k with the best
// separation is chosen deterministically. Pure and immutable: the input matrix is
// read only; new arrays are returned.

const KMEANS_OPTIONS = { seed: RANDOM_SEED, initialization: 'kmeans++', maxIterations: 100 };

/**
 * @param {number[][]} matrix  one scaled feature row per customer (order preserved)
 * @returns {import('../types.js').Result} success →
 *   `{ assignments: number[], centroids: number[][], k: number }`
 *   where `assignments[i]` is the cluster of input row `i`.
 */
export function cluster(matrix) {
  const n = matrix.length;
  const maxK = Math.min(K_MAX, n - 1); // silhouette needs 2 <= k <= n-1

  if (maxK < K_MIN) {
    return {
      success: false,
      error: {
        stage: 'cluster',
        message: `Need at least ${K_MIN + 1} customers to form segments; found ${n}.`,
        details: { customerCount: n, minimum: K_MIN + 1 },
      },
    };
  }

  // Fit every candidate k with the fixed seed and keep the best-separated one.
  // A strict '>' means ties keep the smaller k (ADD D6).
  let best = null;
  for (let k = K_MIN; k <= maxK; k += 1) {
    let result;
    try {
      result = kmeans(matrix, k, KMEANS_OPTIONS);
    } catch {
      continue; // a degenerate k (e.g. empty cluster) is skipped, not fatal
    }
    const score = simplifiedSilhouette(matrix, result.clusters, result.centroids);
    if (best === null || score > best.score) {
      best = { k, score, clusters: result.clusters, centroids: result.centroids };
    }
  }

  if (best === null) {
    return {
      success: false,
      error: {
        stage: 'cluster',
        message: 'Could not form customer segments from this data.',
        details: { customerCount: n },
      },
    };
  }

  return { success: true, data: { assignments: best.clusters, centroids: best.centroids, k: best.k } };
}

// Centroid-based (simplified) silhouette: mean over points of (b - a) / max(a, b),
// where a is the distance to the point's own centroid and b the distance to the
// nearest other centroid. O(n·k) — avoids the O(n²) full silhouette on the main
// thread (ADD §9). Singleton clusters score 0, matching the classic convention.
function simplifiedSilhouette(matrix, clusters, centroids) {
  const k = centroids.length;
  const sizes = new Array(k).fill(0);
  for (const c of clusters) sizes[c] += 1;

  let total = 0;
  for (let i = 0; i < matrix.length; i += 1) {
    const own = clusters[i];
    if (sizes[own] <= 1) continue; // singleton → contributes 0

    const a = euclidean(matrix[i], centroids[own]);
    let b = Infinity;
    for (let j = 0; j < k; j += 1) {
      if (j === own) continue;
      const d = euclidean(matrix[i], centroids[j]);
      if (d < b) b = d;
    }
    const denom = Math.max(a, b);
    total += denom === 0 ? 0 : (b - a) / denom;
  }
  return total / matrix.length;
}

function euclidean(p, q) {
  let sum = 0;
  for (let i = 0; i < p.length; i += 1) {
    const diff = p[i] - q[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}
