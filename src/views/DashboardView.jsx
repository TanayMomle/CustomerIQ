// Phase: ready (ADD §4). The dashboard (KPIs, segment cards, charts, export)
// is built in the dashboard phase; this is the mount point.
export default function DashboardView() {
  return (
    <section aria-labelledby="dashboard-heading">
      <h1 id="dashboard-heading" className="text-2xl font-semibold">
        Dashboard
      </h1>
    </section>
  );
}
