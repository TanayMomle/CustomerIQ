// Locale-independent number formatting for the dashboard. Currency is single and
// unspecified (PRD §8.5), so monetary values are formatted currency-neutral
// (grouped digits, two decimals, no symbol). 'en-US' is pinned for predictable,
// testable output regardless of the host locale.

const integerFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const decimalFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
const currencyFmt = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const percentFmt = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 });

export function formatNumber(value) {
  return integerFmt.format(Number.isFinite(value) ? value : 0);
}

// One decimal — for mean R/F values that are typically fractional.
export function formatDecimal(value) {
  return decimalFmt.format(Number.isFinite(value) ? value : 0);
}

export function formatCurrency(value) {
  return currencyFmt.format(Number.isFinite(value) ? value : 0);
}

// A fraction in [0, 1] rendered as a percentage (e.g. 0.747 → "74.7%").
export function formatPercent(fraction) {
  return percentFmt.format(Number.isFinite(fraction) ? fraction : 0);
}
