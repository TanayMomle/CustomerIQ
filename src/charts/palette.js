// Deterministic categorical colors for the business segments (dataviz skill).
// Color follows the ENTITY (segment label), never its rank, so a segment keeps
// its color across renders and across both charts. Hues are the validated
// categorical palette's first six slots in CVD-safe order; each theme is a
// selected step for its surface (not an auto-flip).

const SERIES = {
  light: {
    Champions: '#2a78d6',
    'Loyal Customers': '#1baf7a',
    'Potential Loyalists': '#eda100',
    'At Risk': '#008300',
    Hibernating: '#4a3aa7',
    Lost: '#e34948',
  },
  dark: {
    Champions: '#3987e5',
    'Loyal Customers': '#199e70',
    'Potential Loyalists': '#c98500',
    'At Risk': '#008300',
    Hibernating: '#9085e9',
    Lost: '#e66767',
  },
};

const FALLBACK = '#898781'; // muted, for any label outside the fixed ladder

export function colorForSegment(label, theme = 'light') {
  return (SERIES[theme] ?? SERIES.light)[label] ?? FALLBACK;
}

// Recessive chart chrome per theme (grid + axis ink).
export function chartChrome(theme = 'light') {
  return theme === 'dark' ? { grid: '#2c2c2a', axis: '#898781' } : { grid: '#e1e0d9', axis: '#898781' };
}
