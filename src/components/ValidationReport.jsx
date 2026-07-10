import StatusBanner from './StatusBanner.jsx';

// Banner summarising parse/exclusion counts on the ready dashboard (ADD §4.1).
export default function ValidationReport({ report }) {
  if (!report) return null;
  const { keptRows = 0, excludedRefunds = 0, droppedBlankId = 0 } = report;
  return (
    <StatusBanner>
      {keptRows} rows analysed · {excludedRefunds} refunds excluded · {droppedBlankId} dropped
    </StatusBanner>
  );
}
