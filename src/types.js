// Shared type contracts for the core pipeline (ADD §7), expressed as JSDoc.
// Documentation only — this module emits no runtime code. Import the typedefs
// with `@param {import('../types.js').Result} ...` where useful.

/**
 * @typedef {{ success: true, data: any }} ResultOk
 * @typedef {{ success: false, error: { stage: string, message: string, details?: any } }} ResultErr
 * @typedef {ResultOk | ResultErr} Result
 *   Uniform pipeline contract (ADD Decision 2). Expected failures are returned,
 *   never thrown; only unexpected programming errors throw.
 */

/**
 * @typedef {Object} CustomerRFM
 * @property {string} customerId
 * @property {number} recency    Days since the customer's last transaction.
 * @property {number} frequency  Count of distinct invoices.
 * @property {number} monetary   Total line revenue.
 */

/**
 * @typedef {Object} CleanReport
 * @property {number} keptRows
 * @property {number} excludedRefunds
 * @property {number} droppedBlankId
 */

/**
 * @typedef {Object} Segment
 * @property {number} clusterIndex
 * @property {string} label          Business label (never "Cluster N").
 * @property {string} description
 * @property {string} recommendation
 * @property {number} size
 * @property {number} revenueShare
 * @property {{ recency: number, frequency: number, monetary: number }} meanRFM
 */

/**
 * @typedef {Object} AnalysisResult
 * @property {CustomerRFM[]} customers
 * @property {Segment[]} segments
 * @property {{ coords: Array<[number, number]>, explainedVariance: number[] }} pca
 * @property {CleanReport} exclusion
 * @property {Object} kpis
 */

export {};
