import Papa from 'papaparse';

// Turn a CSV File into raw rows using Papa Parse (ADD §7). Parsing only — no
// schema validation and no data cleaning happen here (those are modules 4 & 5).
// Values are returned as raw strings; type conversion is downstream. The module
// reads its input and returns new data; it never mutates anything.

/**
 * @param {File|Blob} file  a Blob-like input exposing a text() method
 * @returns {Promise<import('../types.js').Result>}
 *   On success, `data` is
 *   `{ rows: Array<Record<string, string>>, meta: { fields: string[], rowCount: number } }`.
 */
export async function parseCsv(file) {
  let text;
  try {
    text = await file.text();
  } catch {
    return fail('Could not read the file.');
  }

  // Papa strips a leading BOM automatically (PRD §13). header:true keys each row
  // by column name; skipEmptyLines drops blank lines (a blank line is not a
  // record, so this is parsing hygiene, not data cleaning).
  const result = Papa.parse(text, {
    header: true,
    skipEmptyLines: true,
  });

  // A structural parse problem (ragged rows, unbalanced quotes) means the file
  // is broken, not merely invalid data — surface it as a parse failure (PRD §17).
  if (result.errors.length > 0) {
    const first = result.errors[0];
    const where = typeof first.row === 'number' ? ` (row ${first.row + 1})` : '';
    return fail(`The CSV could not be parsed${where}: ${first.message}`);
  }

  return {
    success: true,
    data: {
      rows: result.data,
      meta: {
        fields: result.meta.fields ?? [],
        rowCount: result.data.length,
      },
    },
  };
}

function fail(message) {
  return { success: false, error: { stage: 'parse', message } };
}
