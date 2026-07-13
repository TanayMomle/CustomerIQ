import { useTheme } from '../theme/ThemeContext.jsx';
import { colorForSegment } from '../charts/palette.js';
import SegmentBadge from './SegmentBadge.jsx';
import { formatNumber, formatCurrency } from '../utils/format.js';

// Presentational customer table: one row per customer with RFM columns and a
// segment badge. Scrolls within a bounded height; the header stays visible.
export default function CustomerTable({ customers }) {
  const { theme } = useTheme();
  if (!customers || customers.length === 0) return null;

  return (
    <div className="max-h-[28rem] overflow-auto rounded-lg border border-border">
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">
          Customers with recency, frequency, monetary value and segment
        </caption>
        <thead className="sticky top-0 bg-surface">
          <tr className="border-b border-border">
            <th scope="col" className="px-3 py-2 font-medium">Customer</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Recency (days)</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Frequency</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Monetary</th>
            <th scope="col" className="px-3 py-2 font-medium">Segment</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((c) => (
            <tr key={c.customerId} className="border-b border-border">
              <td className="px-3 py-2">{c.customerId}</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatNumber(c.recency)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatNumber(c.frequency)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(c.monetary)}</td>
              <td className="px-3 py-2">
                <SegmentBadge label={c.segment} color={colorForSegment(c.segment, theme)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
