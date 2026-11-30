import { formatNumber, formatDecimal, formatCurrency, formatPercent } from '../utils/format.js';

// Serialize an AnalysisResult to a labeled CSV and a human-readable summary
// (ADD §7; PRD FR-27/FR-28). Pure string generation — no DOM; the UI triggers
// the actual download. Operates on AnalysisResult directly (core must not import
// state selectors), reusing the shared formatting utilities for the summary.

const CSV_HEADER = ['CustomerID', 'Recency', 'Frequency', 'Monetary', 'Segment'];

/**
 * @param {import('../types.js').AnalysisResult | null} analysis
 * @returns {import('../types.js').Result} success → `{ csv: string, summary: string }`
 */
export function toExport(analysis) {
  if (!analysis) {
    return { success: false, error: { stage: 'export', message: 'There is no analysis to export.' } };
  }
  return { success: true, data: { csv: toCsv(analysis), summary: toSummary(analysis) } };
}

// Per-customer rows with the assigned segment label. Recency/Frequency stay raw
// integers; Monetary is serialized to exactly two decimals so the CSV is clean
// and machine-readable without floating-point artifacts. This is a serialization
// detail only — it does not change AnalysisResult.
function toCsv(analysis) {
  const rows = analysis.customers.map((c) =>
    [c.customerId, c.recency, c.frequency, c.monetary.toFixed(2), c.segment].map(csvCell).join(','),
  );
  return [CSV_HEADER.join(','), ...rows].join('\r\n');
}

// Spreadsheet apps evaluate cells starting with these characters as formulas.
const FORMULA_TRIGGER = /^[=+\-@\t\r]/;

function csvCell(value) {
  let text = String(value);
  // Neutralize CSV/formula injection from user-supplied strings (e.g. a
  // CustomerID of "=HYPERLINK(...)"). Numeric fields are never prefixed.
  if (typeof value === 'string' && FORMULA_TRIGGER.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

// Human-readable per-segment summary (formatted for reading, not re-import).
function toSummary(analysis) {
  const total = analysis.customers.length;
  const out = [
    'CustomerIQ — Segment Summary',
    '',
    `Customers: ${formatNumber(total)}`,
    `Segments: ${formatNumber(analysis.segments.length)}`,
    '',
  ];
  for (const s of analysis.segments) {
    const sizeShare = total === 0 ? 0 : s.size / total;
    out.push(s.label);
    out.push(`  ${s.description}`);
    out.push(
      `  Customers: ${formatNumber(s.size)} (${formatPercent(sizeShare)}) · Revenue share: ${formatPercent(s.revenueShare)}`,
    );
    out.push(
      `  Avg recency: ${formatDecimal(s.meanRFM.recency)}d · Avg frequency: ${formatDecimal(s.meanRFM.frequency)} · Avg spend: ${formatCurrency(s.meanRFM.monetary)}`,
    );
    out.push(`  Recommended: ${s.recommendation}`);
    out.push('');
  }
  return out.join('\n');
}
