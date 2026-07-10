// Generic status banner primitive.
const VARIANTS = {
  info: 'border-border bg-surface text-text',
  error: 'border-red-400 bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200',
};

export default function StatusBanner({ children, variant = 'info' }) {
  return (
    <div className={`rounded-md border px-3 py-2 text-sm ${VARIANTS[variant] ?? VARIANTS.info}`}>
      {children}
    </div>
  );
}
