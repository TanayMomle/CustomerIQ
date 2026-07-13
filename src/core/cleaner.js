// Preprocess validated rows (ADD §7; PRD §8.4, §18, FR-7/FR-8): exclude refunds
// (Quantity < 0), rows with a blank CustomerID, and non-positive-revenue lines
// (Quantity × UnitPrice <= 0, i.e. zero/negative UnitPrice or zero Quantity),
// compute each kept row's line revenue, and report how many rows were excluded
// and why. Excluding non-positive revenue guarantees every retained customer has
// Monetary > 0, so the downstream log1p transform is always finite. Assumes its
// input has passed the validator. Pure and immutable: input rows are read only.

/**
 * @param {Array<Record<string, string>>} rows  validated raw rows
 * @returns {import('../types.js').Result} success →
 *   `{ rows: CleanRow[], keptRows, excludedRefunds, droppedBlankId, excludedNonPositive }`,
 *   where `CleanRow = { customerId, invoiceNo, invoiceDate, lineRevenue }`.
 */
export function clean(rows) {
  const cleaned = [];
  let excludedRefunds = 0;
  let droppedBlankId = 0;
  let excludedNonPositive = 0;

  for (const row of rows) {
    // Trim so trailing whitespace neither hides a blank id nor splits a customer
    // into two groups later. Case is preserved (lowercasing could merge distinct
    // customers).
    const customerId = (row.CustomerID ?? '').trim();

    // Precedence keeps the exclusion counts mutually exclusive:
    // blank id → refund → non-positive revenue → keep.
    if (customerId === '') {
      droppedBlankId += 1;
      continue;
    }

    const quantity = Number(row.Quantity);
    if (quantity < 0) {
      excludedRefunds += 1;
      continue;
    }

    const lineRevenue = quantity * Number(row.UnitPrice);
    if (lineRevenue <= 0) {
      excludedNonPositive += 1;
      continue;
    }

    cleaned.push({ customerId, invoiceNo: row.InvoiceNo, invoiceDate: row.InvoiceDate, lineRevenue });
  }

  if (cleaned.length === 0) {
    return {
      success: false,
      error: {
        stage: 'clean',
        message:
          'No usable transactions remain after removing refunds, non-positive-revenue lines, and rows with a blank Customer ID.',
        details: { excludedRefunds, droppedBlankId, excludedNonPositive },
      },
    };
  }

  return {
    success: true,
    data: {
      rows: cleaned,
      keptRows: cleaned.length,
      excludedRefunds,
      droppedBlankId,
      excludedNonPositive,
    },
  };
}
