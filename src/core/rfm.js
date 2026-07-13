// Aggregate cleaned transactions into per-customer RFM features (ADD §7; PRD §14).
// Recency uses the dataset's latest day as the reference (FR-10); Frequency counts
// distinct invoices; Monetary sums line revenue. Pure and immutable: input rows are
// read only; a new CustomerRFM[] is returned.

const MS_PER_DAY = 86400000;

/**
 * @param {Array<{ customerId: string, invoiceNo: string, invoiceDate: string, lineRevenue: number }>} rows
 * @returns {import('../types.js').Result} success → CustomerRFM[]
 *   `{ customerId, recency, frequency, monetary }`
 */
export function computeRfm(rows) {
  if (rows.length === 0) return { success: true, data: [] };

  // Single pass: bucket transactions by customer while tracking the dataset-wide
  // latest day, which is the recency reference date (PRD FR-10).
  const customers = new Map();
  let referenceDay = -Infinity;

  for (const row of rows) {
    const day = toDayIndex(row.invoiceDate);
    if (day > referenceDay) referenceDay = day;

    let entry = customers.get(row.customerId);
    if (!entry) {
      entry = { customerId: row.customerId, invoices: new Set(), monetary: 0, lastDay: -Infinity };
      customers.set(row.customerId, entry);
    }
    entry.invoices.add(row.invoiceNo); // distinct invoices → Frequency
    entry.monetary += row.lineRevenue; // every line contributes → Monetary
    if (day > entry.lastDay) entry.lastDay = day; // customer's most recent day
  }

  const data = [];
  for (const entry of customers.values()) {
    data.push({
      customerId: entry.customerId,
      recency: referenceDay - entry.lastDay,
      frequency: entry.invoices.size,
      monetary: entry.monetary,
    });
  }
  return { success: true, data };
}

// Whole-day index so Recency is measured at day granularity (PRD §18), ignoring
// time-of-day. ISO dates are read from their components via Date.UTC, making the
// result independent of the viewer's timezone; other formats fall back to Date.parse.
function toDayIndex(dateString) {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(dateString);
  if (iso) {
    const [, year, month, dayOfMonth] = iso;
    return Math.floor(Date.UTC(Number(year), Number(month) - 1, Number(dayOfMonth)) / MS_PER_DAY);
  }
  return Math.floor(Date.parse(dateString) / MS_PER_DAY);
}
