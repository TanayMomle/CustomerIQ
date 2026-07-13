// Presentational segment badge: a color dot (secondary encoding) plus the label
// text (which carries the identity — never color alone). Color is passed in.
export default function SegmentBadge({ label, color }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border px-2 py-0.5 text-xs">
      <span
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
