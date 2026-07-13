import KpiCard from './KpiCard.jsx';
import { formatNumber, formatCurrency } from '../utils/format.js';

// Headline KPI tiles (PRD FR-18). Presentational — reads a computed kpis object.
export default function KpiBar({ kpis }) {
  if (!kpis) return null;
  const tiles = [
    { label: 'Customers', value: formatNumber(kpis.totalCustomers) },
    { label: 'Total revenue', value: formatCurrency(kpis.totalRevenue) },
    { label: 'Avg. order value', value: formatCurrency(kpis.averageOrderValue) },
    { label: 'Segments', value: formatNumber(kpis.segmentCount) },
  ];
  return (
    <section aria-label="Key metrics" className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {tiles.map((tile) => (
        <KpiCard key={tile.label} label={tile.label} value={tile.value} />
      ))}
    </section>
  );
}
