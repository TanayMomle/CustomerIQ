# CustomerIQ

**Privacy-first customer segmentation, entirely in your browser.**

CustomerIQ turns a raw transaction CSV into an explainable customer segmentation — Champions, Loyal Customers, At Risk, and more — in under two minutes. It runs the full data pipeline and machine-learning model **100% client-side**: your data never leaves your device, and there is no backend, no account, and no upload.

---

## Screenshots

> _Screenshots to be added (`docs/` folder)._

| Upload | Dashboard |
|---|---|
| `docs/upload.png` | `docs/dashboard.png` |

| Segment panels | PCA scatter & distribution |
|---|---|
| `docs/segments.png` | `docs/charts.png` |

---

## Features

- **Drag-and-drop CSV upload** with client-side parsing and validation.
- **Automatic RFM feature engineering** (Recency, Frequency, Monetary) from raw transactions.
- **K-Means clustering** with automatic, deterministic selection of _k_.
- **Explainable business labels** (never "Cluster 0") with descriptions and recommended actions.
- **Interactive dashboard** — headline KPIs, a customers-per-segment bar chart, a PCA cluster scatter, per-segment detail panels, and a full customer table with RFM columns and segment badges.
- **Export** — a labeled per-customer CSV and a human-readable segment summary.
- **Light/dark theme**, responsive layout, and WCAG 2.1 AA-oriented accessibility.
- **Deterministic** — the same file always produces the same segments.

## Architecture overview

A strict two-layer design (see `ARCHITECTURE.md`):

- **`core/` — a pure, framework-agnostic pipeline.** Each stage is a pure function returning a uniform `Result` (`{ success, data }` / `{ success, error }`); stages never mutate their input.
- **A thin React UI.** State has a single owner — a Context + `useReducer` **finite state machine** with five phases (`idle → validating → processing → ready → error`); the UI renders purely from the current phase. Business logic lives in **selectors**; components stay presentational.

There is no router (navigation is phase-driven) and no global state library (React built-ins only).

## Machine-learning pipeline

```
Upload → Parse → Validate → Clean → RFM → Scale → K-Means → PCA → Business labels → Dashboard/Export
```

1. **Parse** the CSV (Papa Parse).
2. **Validate** the fixed schema, row cap, and value types.
3. **Clean** — exclude refunds (`Quantity < 0`), blank customer IDs, and non-positive-revenue lines; compute line revenue.
4. **RFM** — aggregate per customer: Recency (days since last purchase vs. the dataset's latest day), Frequency (distinct invoices), Monetary (total revenue).
5. **Scale** — `log1p` to reduce skew, then per-feature standardization (z-score).
6. **Cluster** — K-Means over a bounded _k_ range, picking the best _k_ by a centroid-based (simplified) silhouette score.
7. **PCA** — project the 3-D RFM feature space to 2-D for the scatter plot.
8. **Label** — map each cluster's RFM profile to a deterministic, unique business segment with a recommendation.

## Algorithms used

- **RFM analysis** — the classic marketing feature set, derived automatically.
- **K-Means** (`ml-kmeans`, k-means++ init, fixed seed) for clustering.
- **Simplified silhouette** (centroid-based, O(n·k)) for deterministic model selection.
- **PCA** (`ml-pca`) for 2-D visualization.
- **Rule-based labeling** — clusters are ranked by an RFM value score and mapped onto a fixed best→worst label ladder.

## Technology stack

| Concern | Technology |
|---|---|
| UI | React |
| Build / dev server | Vite |
| Styling | Tailwind CSS |
| CSV parsing | Papa Parse |
| Charts | Recharts |
| Clustering | ml-kmeans |
| Dimensionality reduction | ml-pca |
| Statistics | simple-statistics |
| Tests | Node.js built-in test runner |

No backend, database, or authentication — it is a static single-page app.

## Getting started

Requires **Node.js 20+**.

### Installation

```bash
npm install
```

### Local development

```bash
npm run dev
```

Then open the printed local URL (default `http://localhost:5173`).

### Other scripts

```bash
npm test     # run the unit/integration test suite
npm run lint # ESLint
npm run build # production build to dist/
npm run preview # preview the production build locally
```

## Build

```bash
npm run build
```

The static site is emitted to `dist/`. The Vite `base` is set to `./` (relative paths), so the bundle works whether served from a domain root or a project sub-path.

## Deployment (GitHub Pages)

A GitHub Actions workflow (`.github/workflows/deploy.yml`) builds and deploys on every push to `main`:

1. In the repository **Settings → Pages**, set **Source: GitHub Actions**.
2. Push to `main` (or run the workflow manually). The workflow lints, tests, builds, and publishes `dist/`.
3. The site is served at `https://<user>.github.io/<repo>/`.

Because the app has no backend and no router, no server configuration or SPA fallback is needed.

## Supported input

A single transaction-level CSV (UTF-8), up to **25,000 rows**, with these columns:

`CustomerID, InvoiceNo, InvoiceDate, Quantity, UnitPrice`

All monetary values are assumed to be a single currency. (The public [UCI Online Retail](https://archive.ics.uci.edu/dataset/352/online+retail) dataset matches this schema.)

## Project structure

```
src/
├── App.jsx, main.jsx, config.js, types.js, index.css
├── core/        pure pipeline: pipeline, csvParser, validator, cleaner, rfm,
│                scaler, clustering, pca, segments, exporter, statistics
├── state/       AppStateContext, reducer (FSM), actions, selectors
├── theme/       ThemeContext (light/dark)
├── hooks/       useAnalysis (UI → pipeline bridge)
├── views/       UploadView, ProcessingView, DashboardView, ErrorView
├── components/  AppShell, Header, Footer, DropZone, KpiBar/KpiCard,
│                SegmentCard, SegmentBadge, CustomerTable, ValidationReport,
│                ExportPanel, DataTable, ThemeToggle, ResetButton, Button, ...
├── charts/      palette, SegmentSizeChart, PcaScatterChart
└── utils/       format
```

`PRD.md` and `ARCHITECTURE.md` document the frozen product requirements and architecture.

## Future improvements

- Segment drill-down view (per-segment RFM distributions and a representative customer list).
- Additional charts (revenue-by-segment, RFM distributions).
- Table virtualization for very large customer counts.
- Manual _k_ override and an adjustable recency reference date.
- Optional PWA / offline install.

## License

[MIT](LICENSE) © Tanay Momle
