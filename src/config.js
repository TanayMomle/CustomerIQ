// Frozen configuration constants (PRD v1.0, ADD §2). Values only — no logic.
// Every value here is fixed by a frozen product decision; downstream pipeline
// modules import from here so these choices live in exactly one place.

// Fixed transaction schema: the exact required columns, in canonical order
// (PRD §13). The validator checks a parsed file against this set.
export const REQUIRED_COLUMNS = Object.freeze([
  'CustomerID',
  'InvoiceNo',
  'InvoiceDate',
  'Quantity',
  'UnitPrice',
]);

// Maximum supported dataset size for v1 (PRD §8.3). Files with more parsed
// transaction rows than this are rejected before any processing.
export const ROW_CAP = 25000;

// Fixed random seed for deterministic clustering (PRD §8.6, ADD D6). Passed to
// ml-kmeans so identical datasets always produce identical segments.
export const RANDOM_SEED = 42;

// Inclusive bounds for deterministic k selection (ADD D6, §24). The clustering
// module evaluates every k in [K_MIN, K_MAX] and picks the best deterministically.
// Range chosen to comfortably cover the ~5 business archetypes (PRD Decision 8)
// while keeping in-browser clustering fast and results interpretable.
export const K_MIN = 2;
export const K_MAX = 6;
