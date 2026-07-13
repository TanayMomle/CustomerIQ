import { useMemo } from 'react';
import { useAppState } from '../state/AppStateContext.jsx';
import {
  selectKpis,
  selectSegmentDistribution,
  selectPcaScatter,
  selectCustomers,
  selectSegmentPanels,
} from '../state/selectors.js';
import { formatNumber } from '../utils/format.js';
import KpiBar from '../components/KpiBar.jsx';
import ValidationReport from '../components/ValidationReport.jsx';
import ExportPanel from '../components/ExportPanel.jsx';
import ResetButton from '../components/ResetButton.jsx';
import SegmentCard from '../components/SegmentCard.jsx';
import CustomerTable from '../components/CustomerTable.jsx';
import SegmentSizeChart from '../charts/SegmentSizeChart.jsx';
import PcaScatterChart from '../charts/PcaScatterChart.jsx';

// Phase: ready (ADD §4). Phases A–B: KPIs, validation/exclusion summary, and the
// segment distribution + PCA scatter charts. Customer tables and export are later.
export default function DashboardView() {
  const { state } = useAppState();
  const { analysis } = state;
  const kpis = useMemo(() => selectKpis(analysis), [analysis]);
  const distribution = useMemo(() => selectSegmentDistribution(analysis), [analysis]);
  const scatter = useMemo(() => selectPcaScatter(analysis), [analysis]);
  const customers = useMemo(() => selectCustomers(analysis), [analysis]);
  const panels = useMemo(() => selectSegmentPanels(analysis), [analysis]);

  if (!analysis || !kpis) return null;

  return (
    <section aria-labelledby="dashboard-heading" className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 id="dashboard-heading" className="text-2xl font-semibold">
            Your customer segments
          </h1>
          <p className="mt-1 text-muted">
            {formatNumber(kpis.totalCustomers)} customers across {formatNumber(kpis.segmentCount)}{' '}
            segments.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportPanel />
          <ResetButton>Start over</ResetButton>
        </div>
      </div>
      <ValidationReport report={analysis.exclusion} />
      <KpiBar kpis={kpis} />
      <div className="grid gap-6 lg:grid-cols-2">
        <SegmentSizeChart distribution={distribution} />
        <PcaScatterChart points={scatter.points} explainedVariance={scatter.explainedVariance} />
      </div>
      <div>
        <h2 className="mb-3 text-lg font-semibold">Segments</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {panels.map((panel) => (
            <SegmentCard key={panel.label} panel={panel} />
          ))}
        </div>
      </div>
      <div>
        <h2 className="mb-3 text-lg font-semibold">Customers</h2>
        <CustomerTable customers={customers} />
      </div>
    </section>
  );
}
