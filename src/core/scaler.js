import { logTransform, standardizeMatrix } from './statistics.js';

// Turn per-customer RFM into a standardized numeric feature matrix for clustering
// (ADD §7; PRD §14/§15). log1p is applied first to reduce right-skew, then each
// column is standardized independently. Raw RFM is retained for display (FR-11).
// Pure and immutable: input is read only; new arrays are returned.

// Fixed column order of the scaled matrix.
const FEATURES = ['recency', 'frequency', 'monetary'];

/**
 * @param {import('../types.js').CustomerRFM[]} customers
 * @returns {import('../types.js').Result} success →
 *   `{ matrix: number[][], customerIds: string[], raw: CustomerRFM[] }`.
 */
export function scaleFeatures(customers) {
  const logged = customers.map((customer) => logTransform(FEATURES.map((f) => customer[f])));
  const matrix = standardizeMatrix(logged);
  const customerIds = customers.map((customer) => customer.customerId);
  return { success: true, data: { matrix, customerIds, raw: customers } };
}
