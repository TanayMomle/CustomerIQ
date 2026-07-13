import { useAppState } from '../state/AppStateContext.jsx';
import { toExport } from '../core/exporter.js';
import Button from './Button.jsx';

// Thin UI glue: turns the pure exporter's strings into client-side downloads.
// All serialization lives in core/exporter.js.
function downloadText(filename, text, mime) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export default function ExportPanel() {
  const { state } = useAppState();
  const { analysis } = state;
  if (!analysis) return null;

  const handleExport = (kind) => {
    const result = toExport(analysis);
    if (!result.success) return;
    if (kind === 'csv') {
      downloadText('customeriq-customers.csv', result.data.csv, 'text/csv;charset=utf-8');
    } else {
      downloadText('customeriq-summary.txt', result.data.summary, 'text/plain;charset=utf-8');
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => handleExport('csv')}>Export labeled CSV</Button>
      <Button onClick={() => handleExport('summary')}>Export summary</Button>
    </div>
  );
}
