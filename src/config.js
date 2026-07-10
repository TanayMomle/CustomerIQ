// Frozen configuration constants (PRD v1.0, ADD §2). Values only — no logic.

// Fixed transaction schema: the required columns (PRD §13).
export const REQUIRED_COLUMNS = Object.freeze([
  'CustomerID',
  'InvoiceNo',
  'InvoiceDate',
  'Quantity',
  'UnitPrice',
]);

// Maximum supported dataset size for v1 (PRD §8.3).
export const ROW_CAP = 25000;

// Fixed random seed for deterministic clustering (PRD §8.6, ADD D6).
export const RANDOM_SEED = 42;

// Bounded range for deterministic k selection (ADD D6).
export const K_MIN = 2;
export const K_MAX = 6;
