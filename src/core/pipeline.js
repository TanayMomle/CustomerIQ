import { parseCsv } from './csvParser.js';
import { validate } from './validator.js';
import { clean } from './cleaner.js';
import { computeRfm } from './rfm.js';
import { scaleFeatures } from './scaler.js';
import { cluster } from './clustering.js';
import { projectToPca } from './pca.js';
import { labelSegments } from './segments.js';

// Orchestrator (ADD §2, §7, §12): compose the pure stages in order, short-circuit
// on the first failure, and assemble the AnalysisResult. Contains no data logic
// itself. Pure and immutable — it only threads Results and builds a new object.

/**
 * @param {File|Blob} file
 * @returns {Promise<import('../types.js').Result>} success → AnalysisResult
 */
export async function runPipeline(file) {
  const parsed = await parseCsv(file);
  if (!parsed.success) return parsed;

  const validated = validate(parsed.data);
  if (!validated.success) return validated;

  const cleaned = clean(validated.data);
  if (!cleaned.success) return cleaned;

  const rfmResult = computeRfm(cleaned.data.rows);
  if (!rfmResult.success) return rfmResult;

  const scaled = scaleFeatures(rfmResult.data);
  if (!scaled.success) return scaled;

  const clustered = cluster(scaled.data.matrix);
  if (!clustered.success) return clustered;

  const pcaResult = projectToPca(scaled.data.matrix);
  if (!pcaResult.success) return pcaResult;

  // Raw RFM (scaled.data.raw) is index-aligned with the assignments.
  const segmented = labelSegments(clustered.data, scaled.data.raw);
  if (!segmented.success) return segmented;

  const { keptRows, excludedRefunds, droppedBlankId, excludedNonPositive } = cleaned.data;
  return {
    success: true,
    data: {
      customers: segmented.data.customers,
      segments: segmented.data.segments,
      pca: pcaResult.data,
      exclusion: { keptRows, excludedRefunds, droppedBlankId, excludedNonPositive },
    },
  };
}
