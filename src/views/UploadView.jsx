import DropZone from '../components/DropZone.jsx';

// Phase: idle (ADD §4). File handling is wired in the implementation phase.
export default function UploadView() {
  return (
    <section aria-labelledby="upload-heading" className="mx-auto max-w-xl text-center">
      <h1 id="upload-heading" className="text-2xl font-semibold">
        Understand your customers in minutes
      </h1>
      <p className="mt-2 text-muted">
        Upload a transaction CSV to see your customer segments. Everything runs in your browser —
        your data never leaves your device.
      </p>
      <div className="mt-8">
        <DropZone />
      </div>
    </section>
  );
}
