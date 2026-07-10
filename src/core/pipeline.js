// Orchestrator only (ADD §2, §7): compose the pure stages in order, short-
// circuit on the first `{ success: false }`, and return Result<AnalysisResult>.
// Contains no data logic itself. Wired to the stages in the implementation phase.

/**
 * @returns {Promise<import('../types.js').Result>}
 */
export async function runPipeline() {
  throw new Error('pipeline.runPipeline: not implemented');
}
