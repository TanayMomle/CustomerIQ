import StatusBanner from './StatusBanner.jsx';
import { formatNumber } from '../utils/format.js';

// Validation summary + exclusion report on the ready dashboard (ADD §4.1):
// how many transactions were analysed, and what was excluded and why.
export default function ValidationReport({ report }) {
  if (!report) return null;
  const {
    keptRows = 0,
    excludedRefunds = 0,
    droppedBlankId = 0,
    excludedNonPositive = 0,
  } = report;
  const excluded = excludedRefunds + droppedBlankId + excludedNonPositive;

  return (
    <StatusBanner>
      <span className="font-medium">{formatNumber(keptRows)} transactions analysed.</span>{' '}
      {excluded === 0 ? (
        'No rows were excluded.'
      ) : (
        <>
          {formatNumber(excluded)} excluded — {formatNumber(excludedRefunds)} refunds,{' '}
          {formatNumber(droppedBlankId)} blank customer IDs, {formatNumber(excludedNonPositive)}{' '}
          zero/negative revenue.
        </>
      )}
    </StatusBanner>
  );
}
