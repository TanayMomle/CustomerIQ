import { useMemo } from 'react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { useTheme } from '../theme/ThemeContext.jsx';
import { colorForSegment, chartChrome } from './palette.js';
import { formatNumber, formatCurrency } from '../utils/format.js';

// Presentational: plots pre-computed PCA points, colored by segment (ADD §10).
const pct = (v) => (v == null ? null : Math.round(v * 100));

function PcaTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-md border border-border bg-surface px-3 py-2 text-xs text-text shadow">
      <div className="font-medium">Customer {p.customerId}</div>
      <div className="text-muted">{p.segment}</div>
      <div className="mt-1">
        R {formatNumber(p.recency)} · F {formatNumber(p.frequency)} · M {formatCurrency(p.monetary)}
      </div>
    </div>
  );
}

export default function PcaScatterChart({ points, explainedVariance = [] }) {
  const { theme } = useTheme();
  const chrome = chartChrome(theme);

  const bySegment = useMemo(() => {
    const groups = new Map();
    for (const p of points) {
      if (!groups.has(p.segment)) groups.set(p.segment, []);
      groups.get(p.segment).push(p);
    }
    return [...groups.entries()];
  }, [points]);

  const pc1 = pct(explainedVariance[0]);
  const pc2 = pct(explainedVariance[1]);
  const xLabel = pc1 == null ? 'PC1' : `PC1 · ${pc1}% variance`;
  const yLabel = pc2 == null ? 'PC2' : `PC2 · ${pc2}% variance`;

  return (
    <figure className="rounded-lg border border-border bg-surface p-4">
      <figcaption className="mb-2 text-sm font-medium">
        Customer map
        <span className="ml-2 font-normal text-muted">
          {points.length} customers projected to 2D, colored by segment ({xLabel}; {yLabel}).
        </span>
      </figcaption>
      <ResponsiveContainer width="100%" height={340}>
        <ScatterChart margin={{ top: 8, right: 16, bottom: 28, left: 4 }}>
          <CartesianGrid stroke={chrome.grid} />
          <XAxis
            type="number"
            dataKey="x"
            name="PC1"
            tick={{ fill: chrome.axis, fontSize: 12 }}
            label={{ value: xLabel, position: 'insideBottom', offset: -16, fill: chrome.axis, fontSize: 12 }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name="PC2"
            tick={{ fill: chrome.axis, fontSize: 12 }}
            label={{ value: yLabel, angle: -90, position: 'insideLeft', fill: chrome.axis, fontSize: 12 }}
          />
          <Tooltip content={<PcaTooltip />} />
          <Legend
            wrapperStyle={{ fontSize: 12 }}
            formatter={(value) => <span style={{ color: 'var(--color-text)' }}>{value}</span>}
          />
          {bySegment.map(([segment, data]) => (
            <Scatter
              key={segment}
              name={segment}
              data={data}
              fill={colorForSegment(segment, theme)}
              stroke={chrome.axis}
              strokeWidth={0.5}
              isAnimationActive={false}
            />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
    </figure>
  );
}
