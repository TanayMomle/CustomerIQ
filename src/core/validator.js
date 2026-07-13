import { REQUIRED_COLUMNS, ROW_CAP } from '../config.js';

// Validate parsed rows against the fixed schema (ADD §7; PRD §13, §17). This is
// a pure, read-only gate: it either passes every row through unchanged or fails
// with a specific reason. It never drops, coerces, or modifies data — intentional
// row-level exclusions (refunds, blank CustomerID) are the cleaner's job (module 5).

const NUMERIC_COLUMNS = ['Quantity', 'UnitPrice'];
const MAX_EXAMPLES = 3;

/**
 * @param {{ rows: Array<Record<string, string>>, meta?: { fields?: string[] } }} parsed
 * @returns {import('../types.js').Result} success → the same rows, unchanged.
 */
export function validate(parsed) {
  const { rows } = parsed;
  const fields = parsed.meta?.fields ?? [];

  // 1. Required columns present (PRD §13, FR-5).
  const missing = REQUIRED_COLUMNS.filter((column) => !fields.includes(column));
  if (missing.length > 0) {
    return fail(`Missing required column(s): ${missing.join(', ')}.`, { missingColumns: missing });
  }

  // 2. Must contain data (PRD §17 — empty file).
  if (rows.length === 0) {
    return fail('The file has no data rows.');
  }

  // 3. Row cap (PRD §8.3, FR-3).
  if (rows.length > ROW_CAP) {
    return fail(
      `The file has ${rows.length.toLocaleString()} rows, which exceeds the ` +
        `${ROW_CAP.toLocaleString()}-row limit for this version.`,
      { rowCount: rows.length, limit: ROW_CAP },
    );
  }

  // 4. Type validity of the required numeric/date fields (PRD §17, FR-6).
  const typeErrors = collectTypeErrors(rows);
  if (typeErrors.length > 0) {
    const summary = typeErrors
      .map((e) => {
        const plural = e.count === 1 ? '' : 's';
        return `${e.column} (${e.count} bad value${plural}, e.g. ${e.examples.map(quote).join(', ')})`;
      })
      .join('; ');
    return fail(`Some values could not be read as the expected type: ${summary}.`, { typeErrors });
  }

  // Valid — pass rows through unchanged.
  return { success: true, data: rows };
}

// Single read-only pass collecting per-column type violations with a few examples.
function collectTypeErrors(rows) {
  const issues = new Map();
  const note = (column, value) => {
    if (!issues.has(column)) issues.set(column, { column, count: 0, examples: [] });
    const entry = issues.get(column);
    entry.count += 1;
    if (entry.examples.length < MAX_EXAMPLES) entry.examples.push(value);
  };

  for (const row of rows) {
    for (const column of NUMERIC_COLUMNS) {
      if (!isNumeric(row[column])) note(column, row[column]);
    }
    if (!isValidDate(row.InvoiceDate)) note('InvoiceDate', row.InvoiceDate);
  }
  return [...issues.values()];
}

// A finite number. Sign is not a type concern (refunds are valid numbers); an
// empty string is invalid (Number('') is 0, so it must be guarded explicitly).
function isNumeric(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed === '') return false;
  return Number.isFinite(Number(trimmed));
}

// Parseable as a date. Tolerates "YYYY-MM-DD HH:mm" (space instead of ISO 'T')
// for cross-browser safety without modifying the stored value.
function isValidDate(value) {
  if (typeof value !== 'string' || value.trim() === '') return false;
  if (Number.isFinite(Date.parse(value))) return true;
  return Number.isFinite(Date.parse(value.replace(' ', 'T')));
}

function quote(value) {
  return `"${value}"`;
}

function fail(message, details) {
  const error = { stage: 'validate', message };
  if (details) error.details = details;
  return { success: false, error };
}
