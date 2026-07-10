// Accessible file input with a drag-and-drop affordance. File handling is
// wired in the implementation phase; `onFile` is optional so the control
// renders inertly until then.
export default function DropZone({ onFile }) {
  function handleChange(event) {
    const file = event.target.files?.[0];
    if (file && onFile) onFile(file);
  }

  return (
    <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-surface px-6 py-12 text-center hover:border-primary focus-within:ring-2 focus-within:ring-primary">
      <span className="font-medium">Drag &amp; drop a transaction CSV</span>
      <span className="text-sm text-muted">or click to browse</span>
      <input type="file" accept=".csv" className="sr-only" onChange={handleChange} />
    </label>
  );
}
