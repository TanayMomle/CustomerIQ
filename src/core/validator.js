// Validate parsed rows against the fixed schema (ADD §7; PRD §13). Reporting
// only — no mutation. Missing/mistyped required columns → failure Result.

/**
 * @returns {import('../types.js').Result}
 */
export function validate() {
  throw new Error('validator.validate: not implemented');
}
