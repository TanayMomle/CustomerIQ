import { useTheme } from '../theme/ThemeContext.jsx';
import { colorForSegment } from '../charts/palette.js';
import SegmentBadge from './SegmentBadge.jsx';
import { formatNumber, formatDecimal, formatCurrency, formatPercent } from '../utils/format.js';

// Presentational segment detail panel (PRD FR-23): label, size + share,
// description, mean RFM, revenue share, and the business recommendation.
export default function SegmentCard({ panel }) {
  const { theme } = useTheme();
  const color = colorForSegment(panel.label, theme);
  const { recency, frequency, monetary } = panel.meanRFM;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <SegmentBadge label={panel.label} color={color} />
        <span className="text-sm text-muted">
          {formatNumber(panel.size)} customers · {formatPercent(panel.sizeShare)}
        </span>
      </div>

      <p className="text-sm text-muted">{panel.description}</p>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted">Revenue share</dt>
          <dd className="tabular-nums">{formatPercent(panel.revenueShare)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Avg. recency</dt>
          <dd className="tabular-nums">{formatDecimal(recency)} d</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Avg. frequency</dt>
          <dd className="tabular-nums">{formatDecimal(frequency)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Avg. spend</dt>
          <dd className="tabular-nums">{formatCurrency(monetary)}</dd>
        </div>
      </dl>

      <div className="mt-1 border-t border-border pt-2 text-sm">
        <span className="font-medium">Recommended: </span>
        <span className="text-muted">{panel.recommendation}</span>
      </div>
    </div>
  );
}
