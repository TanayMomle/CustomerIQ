import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useTheme } from '../theme/ThemeContext.jsx';
import { colorForSegment, chartChrome } from './palette.js';
import DataTable from '../components/DataTable.jsx';
import { formatNumber } from '../utils/format.js';

// Presentational: customers per segment, colored deterministically by label,
// with an accessible data-table twin (ADD §10, and the light-mode contrast relief).
function CountTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-md border border-border bg-surface px-3 py-2 text-xs text-text shadow">
      <div className="font-medium">{p.label}</div>
      <div className="text-muted">{formatNumber(p.count)} customers</div>
    </div>
  );
}

export default function SegmentSizeChart({ distribution }) {
  const { theme } = useTheme();
  const chrome = chartChrome(theme);

  // Angled labels so the (up to six) segment names don't collide.
  const AngledTick = ({ x, y, payload }) => (
    <text x={x} y={y} dy={10} textAnchor="end" transform={`rotate(-20 ${x} ${y})`} fill={chrome.axis} fontSize={11}>
      {payload.value}
    </text>
  );

  return (
    <figure className="rounded-lg border border-border bg-surface p-4">
      <figcaption className="mb-2 text-sm font-medium">Customers per segment</figcaption>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={distribution} margin={{ top: 8, right: 16, bottom: 40, left: 4 }}>
          <CartesianGrid stroke={chrome.grid} vertical={false} />
          <XAxis dataKey="label" interval={0} height={56} tick={<AngledTick />} />
          <YAxis allowDecimals={false} tick={{ fill: chrome.axis, fontSize: 12 }} />
          <Tooltip content={<CountTooltip />} cursor={{ fill: 'transparent' }} />
          <Bar dataKey="count" radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {distribution.map((d) => (
              <Cell key={d.label} fill={colorForSegment(d.label, theme)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className="mt-3 overflow-x-auto">
        <DataTable
          caption="Customers per segment"
          columns={['Segment', 'Customers']}
          rows={distribution.map((d) => [d.label, formatNumber(d.count)])}
        />
      </div>
    </figure>
  );
}
