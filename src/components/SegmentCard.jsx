// Presentational segment card.
export default function SegmentCard({ name = '', description = '' }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <h3 className="font-semibold">{name}</h3>
      <p className="mt-1 text-sm text-muted">{description}</p>
    </div>
  );
}
