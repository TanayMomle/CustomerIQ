# CustomerIQ — Architecture Design Document (ADD)

| Field | Value |
|---|---|
| **Product** | CustomerIQ |
| **Document** | Architecture Design Document (ADD) — Phase 2 |
| **Version** | 1.2 (Approved — **Frozen**) — updated post-Phase-4: non-positive-revenue exclusion (D12) and the `segments` labeled-customer interface (D13) |
| **Status** | ✅ Frozen and ready for implementation. No code, no scaffolding, no folders/files created. |
| **Source of truth** | PRD v1.0 (frozen) — this ADD must satisfy it and adds no new product scope. |
| **Date** | 2026-07-10 |

> **Scope of this document:** *HOW* CustomerIQ is built, not *WHAT* it does. It defines subsystems, module boundaries, data flow, state ownership, component hierarchy, folder layout, interfaces, error handling, performance, accessibility, deployment, and the decision log — followed by a Simplicity Audit and a verification pass.

**Locked inputs from the PRD (non-negotiable):** React · Vite · Tailwind · Papa Parse · Recharts · ml-kmeans · ml-pca · simple-statistics · 100% client-side · static → GitHub Pages · 25,000-row cap · single fixed transaction schema · refunds (Quantity < 0) excluded · RFM auto-derived · fixed random seed (deterministic) · business labels (never `Cluster N`) · single currency · WCAG 2.1 AA.

**Locked engineering decisions (this revision):** **(1)** the app is a **five-phase finite state machine** (`idle · validating · processing · ready · error`) — the UI renders entirely from one authoritative phase, never scattered booleans (§4). **(2)** every pipeline stage returns a **uniform `Result` object** — `{ success:true, data }` or `{ success:false, error }` — expected failures are returned, not thrown (§7, §8). **(3)** the pipeline is **immutable** — each stage returns a new value and never mutates its input (§3). See Decision Log §12 (D9–D11).

---

## 1. Overall Architecture

CustomerIQ is a **single-page, fully client-side React application** with a strict **two-layer separation**:

1. **Core domain layer (`core/`) — framework-agnostic, pure.** A linear data-processing pipeline of pure functions: parse → validate → clean → RFM → scale → cluster → PCA → label/insights → export. It knows nothing about React, the DOM, or global state. It takes data in and returns data out. This is where all the "real work" (data engineering + ML) lives, so it is independently testable and readable.

2. **UI layer (React) — thin.** Renders state, captures user intent, and invokes the core pipeline. It owns presentation, phase transitions, theming, accessibility, and charts. It contains *no* data-processing or ML logic.

Between them sits a single **application state store** (React Context + reducer) that is the **one owner** of application state, plus one orchestration hook that runs the pipeline and dispatches results.

```
┌──────────────────────────────────────────────────────────────────┐
│                         Browser (client only)                      │
│                                                                    │
│   ┌───────────────┐        ┌──────────────────────────────────┐   │
│   │   UI LAYER     │        │        STATE (single owner)      │   │
│   │  (React/Tailwind)│◄────►│  AppStateContext + reducer       │   │
│   │                │ dispatch│  (phase, dataset, result, error) │   │
│   │  Views         │  /read │                                  │   │
│   │  Components     │        └──────────────┬───────────────────┘   │
│   │  Charts (Recharts)│                     │ runs                  │
│   │  ThemeContext   │                       ▼                       │
│   └───────────────┘        ┌──────────────────────────────────┐   │
│                            │   CORE DOMAIN LAYER (pure)        │   │
│                            │   pipeline() composes:            │   │
│                            │   csvParser → validator → cleaner │   │
│                            │   → rfm → scaler → clustering     │   │
│                            │   → pca → segments → (exporter)   │   │
│                            │   uses: statistics, config        │   │
│                            └──────────────────────────────────┘   │
│                                     │ wraps                        │
│                            ┌──────────────────────────────────┐   │
│                            │ Third-party libs: Papa Parse,     │   │
│                            │ ml-kmeans, ml-pca, simple-statistics│  │
│                            └──────────────────────────────────┘   │
│                                                                    │
│   Persistence: localStorage → theme preference ONLY.               │
│   Customer data: in-memory for the session only. No network egress.│
└──────────────────────────────────────────────────────────────────┘
```

**Major subsystems and their responsibility**

| Subsystem | Responsibility |
|---|---|
| **Core pipeline** | Transform a File into an `AnalysisResult` through pure, composable steps. |
| **Application state** | Hold the single source of truth (phase, dataset meta, analysis result, error) and expose actions. |
| **Orchestration hook** | Bridge UI → core: take a File, run the pipeline off the render path, dispatch success/error. |
| **View layer** | Render the correct screen for the current phase; capture user input. |
| **Chart layer** | Wrap Recharts and pair every chart with an accessible data-table alternative. |
| **Theme subsystem** | Own light/dark state, apply it (Tailwind `dark` class), persist to localStorage. |
| **Export subsystem** | Serialize the result to a labeled CSV and a human-readable summary and trigger a client download. |

## 2. Module Boundaries

Every module has exactly **one responsibility**. Core modules are pure (no React, no DOM, no I/O except the parser reading a provided `File`).

### Core domain modules (`src/core/`)

| Module | Single responsibility |
|---|---|
| `config` | Hold immutable constants: required schema columns, `RANDOM_SEED`, k-range, label rule thresholds, row cap (25,000). Values only — no logic. |
| `statistics` | Thin numeric helpers over **simple-statistics** (mean, quantiles, standardize, log transform). No domain knowledge. |
| `csvParser` | Turn a `File` into raw row objects using **Papa Parse**. Parsing only — no validation. |
| `validator` | Check the fixed schema (§13 PRD): required columns present, types parseable. Reporting only — no mutation. |
| `cleaner` | Preprocess valid rows: exclude `Quantity < 0` (refunds), blank `CustomerID`, and non-positive-revenue lines (`Quantity × UnitPrice ≤ 0`); compute line revenue. Produce cleaned rows + an exclusion report. Guarantees every retained customer has Monetary > 0 (D12). |
| `rfm` | Aggregate cleaned transactions per customer into raw Recency, Frequency, Monetary. |
| `scaler` | Apply log transform + standardization to RFM → numeric feature matrix (+ retained raw values). |
| `clustering` | Run **ml-kmeans** with the fixed seed → cluster assignments + centroids. Deterministic k selection within the configured range. |
| `pca` | Project the scaled feature matrix to 2D via **ml-pca** for the scatter visualization. |
| `segments` | Map each cluster's RFM profile → deterministic, unique business label + description + recommendation (merged "labeler + insight generator" — see Simplicity Audit §13), and attach the label to every customer (returns `SegmentsResult`, D13). |
| `exporter` | Serialize the analysis result to a CSV string and a summary string. Pure string generation — the actual download is triggered by the UI. |
| `pipeline` | **Orchestrator only.** Compose the above steps in order, short-circuit on the first failure, and return a discriminated `PipelineResult`. Contains no data logic itself. |

### State & app modules (`src/state/`, `src/theme/`, `src/hooks/`)

| Module | Single responsibility |
|---|---|
| `AppStateContext` | Provide the single global store to the tree (Context provider + reducer wiring). |
| `reducer` | Pure state transitions for dispatched actions. |
| `actions` | Action type constants + creators. |
| `selectors` | Pure derived-state functions (KPIs, per-segment rollups, chart-ready shapes) computed from state. |
| `ThemeContext` | Own theme state, apply the `dark` class, persist to localStorage. |
| `useAnalysis` | The one orchestration hook: receive a File, invoke `pipeline`, dispatch `PROCESSING`/`SUCCESS`/`ERROR`. |

### UI modules (`src/views/`, `src/components/`, `src/charts/`)

| Module group | Single responsibility |
|---|---|
| `views/*` | One screen per application phase (Upload, ValidationSummary, Processing, Dashboard, SegmentDetail, Error). Compose components; hold no business logic. |
| `components/*` | Reusable presentational pieces (DropZone, KpiCard, SegmentCard, StatusBanner, DataTable, Button…). Props in, UI out. |
| `charts/*` | Thin Recharts wrappers (SegmentSizeChart, RevenueBySegmentChart, RfmDistributionChart, PcaScatterChart) each bundling an accessible `<DataTable>` alternative. |

**Rule:** dependencies point **downward only** — `utils/config → statistics → core steps → pipeline → state → hooks → views → App`. UI never imports another view's internals; core never imports React/state.

## 3. Data Flow

The pipeline is a **one-way** transformation. Each stage's output is the next stage's input; nothing flows backward.

```
        Upload (File)
            ↓
        Parse            (csvParser  → raw rows)          [Papa Parse]
            ↓
        Validate         (validator  → schema OK?)
            ↓
        Clean            (cleaner    → drop refunds/blank IDs/non-positive revenue + report)
            ↓
        Generate RFM     (rfm        → per-customer R/F/M)
            ↓
        Normalize        (scaler     → scaled feature matrix)   [simple-statistics]
            ↓
        Run KMeans       (clustering → assignments + centroids) [ml-kmeans, SEED]
            ↓
        Run PCA          (pca        → 2D coordinates)          [ml-pca]
            ↓
        Generate Insights(segments   → labels + recommendations)
            ↓
        Render Dashboard (React + Recharts, reads state)
            ↓
        Export           (exporter   → CSV + summary strings → download)
```

**State direction (unidirectional):**

```
User action ─► dispatch(action) ─► reducer ─► new global state ─► selectors (memoized)
     ▲                                                                    │
     └────────────────────────── UI reads & renders ◄─────────────────────┘
```

The core pipeline runs as a side effect triggered by a `FILE_SELECTED` action (via `useAnalysis`); its result re-enters the store through a single `ANALYSIS_SUCCEEDED` / `ANALYSIS_FAILED` dispatch. There is no path where a component mutates data directly or where a later stage feeds an earlier one.

### Immutable data flow (Decision 3)

The pipeline is **strictly immutable**: every stage returns a **new value** and **never mutates the object it receives**.

```
parse → validate → clean → RFM → scale → cluster → PCA → segments
  each arrow = a NEW output; the previous stage's data is never modified in place
```

- Stages are **pure functions** of their input; given the same input they produce the same output (reinforcing determinism, PRD §8.6).
- There is **no shared mutable state** between stages — a stage cannot reach back and alter an earlier result, and two stages never write to the same object.
- The store treats `analysis` as immutable once set; the reducer produces new state objects rather than mutating the current one (standard React/`useReducer` discipline).
- **Rationale:** immutability makes the one-way flow provably safe, eliminates a whole class of aliasing bugs, and keeps every stage independently testable. Structural sharing (reusing unchanged nested references in a new top-level object) is allowed for efficiency, as long as no existing object is mutated. Third-party libraries (ml-kmeans, ml-pca) are treated as pure computations: their outputs are wrapped into fresh result objects, and their inputs are never handed back out as pipeline outputs.

## 4. State Management & Finite State Machine

State has exactly **one owner**: the `AppStateContext` store (React Context + `useReducer`). No external state library is introduced (the stack is fixed, and this need is fully met by React built-ins). Theme is a separate small context so theme toggles never re-render the analysis tree.

### 4.1 The application is a finite state machine (Decision 1)

The entire app is driven by **one authoritative `phase`**. Scattered boolean flags such as `isLoading`, `isUploading`, `isProcessing`, `hasResults` are **explicitly forbidden** — independent booleans can drift into contradictory, impossible combinations (e.g. `isProcessing && hasResults`). There is a single source of truth for app status, and the UI renders **entirely** from it.

`phase` is exactly one of:

| Phase | Meaning | Renders |
|---|---|---|
| `idle` | No file yet; awaiting upload | `UploadView` |
| `validating` | File received; parsing + schema validation running | `ProcessingView` ("Checking your file…") |
| `processing` | Schema valid; running clean → RFM → scale → cluster → PCA → segments | `ProcessingView` ("Analysing customers…") |
| `ready` | Analysis complete; result available | `DashboardView` (+ `SegmentDetailView`) |
| `error` | An expected failure occurred | `ErrorView` |

**State transition diagram** (these are the *only* legal edges):

```
        FILE_SELECTED         VALIDATION_PASSED      ANALYSIS_SUCCEEDED
  idle ───────────────► validating ────────────► processing ────────────► ready
   ▲                        │                          │                     │
   │                 FAILED │                 ANALYSIS_ │                     │
   │                        ▼                  FAILED   ▼                     │
   │                      error ◄───────────────────────                     │
   │                        │                                                │
   │   FILE_SELECTED (re-upload corrected file)                              │
   │        └──────────────►│                                                │
   │                                                                         │
   └───────────────────────── RESET (from any phase) ◄───────────────────────
```

| From | Event | To | Trigger |
|---|---|---|---|
| `idle` | `FILE_SELECTED` | `validating` | user selects/drops a file |
| `validating` | `VALIDATION_PASSED` | `processing` | parse + schema validation succeed |
| `validating` | `FAILED` | `error` | file too large / unparseable / missing or mistyped columns |
| `processing` | `ANALYSIS_SUCCEEDED` | `ready` | pipeline returns `{ success: true }` |
| `processing` | `ANALYSIS_FAILED` | `error` | pipeline returns `{ success: false }` (e.g. no rows survive cleaning) |
| `error` | `FILE_SELECTED` | `validating` | user re-uploads a corrected file |
| *any* | `RESET` | `idle` | user clears the session / "start over" |

The reducer is a **pure transition function** `(state, action) → state` that **ignores actions illegal for the current phase**, so impossible states cannot be reached. `validating` and `processing` both render `ProcessingView` (with different status text) — the distinction exists so the FSM, not the view, knows exactly where in the pipeline a failure originated.

*(Simplification note: the earlier draft had a separate user-gated "Validation Summary" screen. It is removed — the parse/exclusion report is carried inside the result and shown as a `ValidationReport` banner on the `ready` dashboard; blocking validation problems route to `error`. This keeps the FSM to five phases with no redundant gate. See §13.)*

### 4.2 Global state (in the store)
The minimal set that drives the whole app:
- `phase`: the FSM phase above — the single source of truth for app status.
- `fileMeta`: `{ name, size, rowCount }` (no raw content beyond the session)
- `analysis`: the `AnalysisResult` (customers + RFM, cluster assignments, segments, PCA coords, KPI source data, **and the validation/exclusion report**) — set once, on entering `ready`
- `error`: `{ stage, message }` or `null` — set on entering `error`

*Belongs here:* app status and anything multiple screens need. The analysis result changes at most once per upload, so storing it centrally is cheap.

### 4.3 Derived state (computed, never stored)
Produced by pure **selectors** with `useMemo`, keyed on `analysis` (+ current selection):
- KPI tiles (total customers, total revenue, AOV, segment count)
- Per-segment rollups (size, % of base, revenue share, mean R/F/M)
- Chart-ready datasets (segment sizes, revenue-by-segment, RFM distributions, PCA scatter points)

*Belongs here:* anything computable from global state. It is never duplicated into the store — that would risk drift and violate "no duplicated logic."

### 4.4 Transient UI state (local to components)
`useState` inside the component that owns it:
- `selectedSegmentId` (drill-down) — a view concern *within* the `ready` phase; kept local to `DashboardView`/`SegmentDetailView` coordination. It is deliberately **not** a phase, so drill-down does not multiply FSM states.
- drag-hover styling on the drop zone
- disclosure toggles (e.g., show/hide a chart's data table)

*Belongs here:* ephemeral, view-local interaction state that no other screen cares about.

**Theme state** lives in `ThemeContext` (global-ish but isolated): `'light' | 'dark'`, applied via the Tailwind `dark` class on `<html>`, persisted to `localStorage`. It is deliberately *not* in the main store to avoid coupling appearance to analysis state.

## 5. Component Hierarchy

Design only — no components are written here.

```
<App>
├── <ThemeProvider>                 theme context; applies dark class
│   └── <AppStateProvider>          single global store
│       └── <AppShell>              layout frame + landmarks
│           ├── <Header>            title, <ThemeToggle>, <ResetButton>
│           ├── <Main> (role=main)  renders by FSM phase (§4):
│           │   ├── <UploadView>            ── phase: idle
│           │   │   ├── <DropZone>       (wraps native <input type=file>)
│           │   │   └── <PrivacyNote>
│           │   ├── <ProcessingView>        ── phase: validating | processing (aria-live)
│           │   ├── <DashboardView>         ── phase: ready
│           │   │   ├── <ValidationReport>   rows parsed / refunds excluded / dropped (banner)
│           │   │   ├── <KpiBar>  → <KpiCard>×N
│           │   │   ├── <SegmentOverview> → <SegmentCard>×N
│           │   │   ├── <ChartsPanel>
│           │   │   │   ├── <SegmentSizeChart>
│           │   │   │   ├── <RevenueBySegmentChart>
│           │   │   │   ├── <RfmDistributionChart>
│           │   │   │   └── <PcaScatterChart>
│           │   │   └── <ExportPanel>       export CSV / summary
│           │   ├── <SegmentDetailView>      within ready (selectedSegmentId)
│           │   │   ├── <SegmentProfile>
│           │   │   ├── <RfmDistribution>
│           │   │   └── <CustomerSampleTable>
│           │   └── <ErrorView>             ── phase: error (message + recovery action)
│           └── <Footer>
└── <RootErrorBoundary>             wraps render tree → <ErrorView> on render crash
```

**Responsibilities:** `App` wires providers; `AppShell` provides layout + ARIA landmarks; each `*View` maps to one FSM phase (§4) and composes reusable components; `charts/*` render Recharts + an accessible table. No component performs data processing — they read state/selectors and call actions.

## 6. Folder Structure

Flat and intention-revealing; nesting only where it earns its keep.

```
customeriq/
├── public/                  static assets (favicon, sample CSV if bundled)
├── index.html               Vite HTML entry
├── vite.config.js           build config incl. GitHub Pages base path
├── tailwind.config.js       theme tokens, dark-mode: 'class'
├── postcss.config.js
├── package.json
└── src/
    ├── main.jsx             React/DOM entry
    ├── App.jsx              providers + shell
    ├── config.js            constants: schema, RANDOM_SEED, k-range, thresholds, ROW_CAP
    ├── core/                pure domain layer (no React)
    │   ├── pipeline.js
    │   ├── csvParser.js
    │   ├── validator.js
    │   ├── cleaner.js
    │   ├── rfm.js
    │   ├── scaler.js
    │   ├── clustering.js
    │   ├── pca.js
    │   ├── segments.js
    │   ├── exporter.js
    │   └── statistics.js
    ├── state/               single global store
    │   ├── AppStateContext.jsx
    │   ├── reducer.js
    │   ├── actions.js
    │   └── selectors.js
    ├── theme/
    │   └── ThemeContext.jsx
    ├── hooks/
    │   └── useAnalysis.js   orchestration bridge UI → pipeline
    ├── views/               one view per FSM phase (§4)
    │   ├── UploadView.jsx        (idle)
    │   ├── ProcessingView.jsx    (validating | processing)
    │   ├── DashboardView.jsx     (ready)
    │   ├── SegmentDetailView.jsx (ready sub-view)
    │   └── ErrorView.jsx         (error)
    ├── components/          reusable presentational pieces
    │   ├── AppShell.jsx  Header.jsx  Footer.jsx
    │   ├── DropZone.jsx  StatusBanner.jsx  ValidationReport.jsx
    │   ├── KpiCard.jsx   SegmentCard.jsx   DataTable.jsx
    │   ├── ThemeToggle.jsx  ResetButton.jsx  Button.jsx
    │   └── RootErrorBoundary.jsx
    ├── charts/             Recharts wrappers + accessible tables
    │   ├── SegmentSizeChart.jsx
    │   ├── RevenueBySegmentChart.jsx
    │   ├── RfmDistributionChart.jsx
    │   └── PcaScatterChart.jsx
    └── utils/              tiny shared helpers
        └── format.js       currency/number/date formatting
```

**Folder responsibilities:** `core/` = pure logic; `state/` = the single store + derived selectors; `theme/` = appearance; `hooks/` = the one UI↔core bridge; `views/` = phase screens; `components/` = reusable UI; `charts/` = visualization; `utils/` = formatting only; `config.js` = a single constants module (deliberately flat, not a folder — see §13).

## 7. Public Interfaces

Contracts only — inputs, outputs, dependencies. No implementations. Core functions are pure and synchronous unless noted.

**The uniform pipeline contract (Decision 2)**
- `Result<T>` — **every `core/` stage returns this shape**, never throwing for expected failures:
  ```
  { success: true,  data: T }
    │
  { success: false, error: { stage, message, details? } }
  ```
  Expected failures (bad file, missing columns, empty-after-cleaning) are **returned** as `{ success:false, error }`. Only *unexpected programming errors* may still throw — those are caught by the pipeline runner and/or the `<RootErrorBoundary>`. `stage` names the origin (`'parse' | 'validate' | 'clean' | 'rfm' | 'scale' | 'cluster' | 'pca' | 'segments'`), which maps 1:1 onto the FSM error context.

**Shared data contracts (the `T` carried on `success`)**
- `RawRow` — one parsed CSV row (string-keyed).
- `ValidationError` — validate-stage failure payload carried in `error`: `{ missingColumns[], typeErrors[], rowCount }`.
- `CleanResult` — `{ rows[], keptRows, excludedRefunds, droppedBlankId, excludedNonPositive }`.
- `CustomerRFM` — `{ customerId, recency, frequency, monetary }`.
- `ScaledFeatures` — `{ matrix:number[][], customerIds[], raw:CustomerRFM[] }`.
- `ClusterResult` — `{ assignments:number[], centroids:number[][], k }`.
- `PcaResult` — `{ coords:[number,number][], explainedVariance:number[] }`.
- `Segment` — `{ clusterIndex, label, description, recommendation, size, revenueShare, meanRFM }`.
- `LabeledCustomer` — `CustomerRFM & { segment: string }` — a customer with its assigned segment label.
- `SegmentsResult` — `{ segments: Segment[], customers: LabeledCustomer[] }` — the `segments` stage output: per-segment profiles plus every customer labeled, in input order (fulfils FR-17).
- `AnalysisResult` — `{ customers: LabeledCustomer[], segments:Segment[], pca:PcaResult, exclusion:CleanResult }`. KPIs are **derived by selectors** (§4.3), not stored; `pca.coords` is index-aligned with `customers`.
- `PipelineResult` — `Result<AnalysisResult>` — what the composed `pipeline` returns.

Every `core/` stage function returns `Result<T>` (Decision 2). The **Outputs** column below shows the payload `T` carried on `success`; the failure branch is always `{ success:false, error }`. `statistics`, `selectors`, and `reducer` are pure helpers *outside* the staged pipeline and return plain values (they have no expected-failure branch).

| Module | Inputs | Outputs (payload `T` on success) | Dependencies |
|---|---|---|---|
| `csvParser` | `File` | `Promise<Result<{ rows:RawRow[], meta }>>` | Papa Parse |
| `validator` | `{ rows:RawRow[] }` | `Result<RawRow[]>` (fail → `ValidationError`) | `config` |
| `cleaner` | `RawRow[]` | `Result<CleanResult>` | — |
| `rfm` | `CleanResult.rows` | `Result<CustomerRFM[]>` | — |
| `scaler` | `CustomerRFM[]` | `Result<ScaledFeatures>` | `statistics` |
| `clustering` | `ScaledFeatures.matrix` | `Result<ClusterResult>` | ml-kmeans, `config` (SEED, k-range) |
| `pca` | `ScaledFeatures.matrix` | `Result<PcaResult>` | ml-pca |
| `segments` | `ClusterResult` + `CustomerRFM[]` | `Result<SegmentsResult>` | — |
| `exporter` | `AnalysisResult` | `Result<{ csv:string, summary:string }>` | — |
| `pipeline` | `File` | `Promise<Result<AnalysisResult>>` | all core steps above |
| `statistics` | numeric arrays | numeric results (plain) | simple-statistics |
| `reducer` | `(state, action)` | next `state` (plain, immutable) | `actions` |
| `selectors` | `state` | derived view models (plain) | — (pure) |
| `useAnalysis` | `File` (from UI) | dispatches actions | `pipeline`, store |
| `ThemeContext` | — | `{ theme, toggle }` | localStorage |
| `charts/*` | chart-ready arrays (props) | rendered chart + table | Recharts |

Each stage **returns a new value and never mutates its input** (Decision 3, §3).

## 8. Error Boundaries

Failures are **contained at the layer where they occur**; the app always lands in a defined, recoverable state (PRD §17, NFR-5).

| Failure point | Handling | Where it stops |
|---|---|---|
| **CSV parsing** | `csvParser` returns `{ success:false, error:{ stage:'parse' } }` → `pipeline` short-circuits → FSM `FAILED` | Stay on Upload/`error`; show parse error |
| **Validation** | `validator` returns `{ success:false, error:{ stage:'validate' } }` with named missing columns/type errors | `error` phase; user fixes file & re-uploads |
| **Cleaning (empty result)** | If `keptRows === 0` after exclusions → `{ success:false, error:{ stage:'clean' } }` | `error` phase; explain no usable rows |
| **ML (clustering/PCA)** | Too-few-customers handled as a graceful low-segment path (still `success:true`); genuine failure → `{ success:false, error:{ stage:'cluster' \| 'pca' } }` | `error` phase with retry |
| **Rendering** | `<RootErrorBoundary>` catches React render exceptions (unexpected throws) | Renders `<ErrorView>`, never a blank screen |
| **Export** | `exporter` returns a `Result`; download wrapped in a local `try/catch` in `ExportPanel` | Inline error banner; dashboard (`ready`) stays intact |
| **Row cap exceeded** | Early guard in `useAnalysis`/`validator` (ROW_CAP) before heavy work | Reject early → `error` |

**Principle:** expected failures are **returned as data** (`Result.success === false`, Decision 2), threaded by the pipeline and turned into the FSM `error` phase (Decision 1); only truly *unexpected* programming faults throw and are caught by `<RootErrorBoundary>`. One error surface (`ErrorView`) + one render boundary + one error-carrying contract keeps the model simple and predictable.

## 9. Performance Strategy

**Decision: run the entire pipeline on the main thread for v1. No Web Workers.**

**Justification.** The dataset is capped at 25,000 transaction rows (PRD §8.3), which aggregates to at most a few thousand customers across 3 RFM dimensions. Papa Parse handles 25k rows quickly; RFM aggregation is O(n); ml-kmeans over a few thousand ×3 points across a small k-range with a fixed seed, plus a 3→2D PCA, is well under a second on typical hardware. A Web Worker would add serialization, message-passing, and Vite worker-bundling complexity for a workload that does not need it — that is premature optimization and added cleverness, both of which the engineering rules forbid. Keeping it on the main thread keeps the pipeline as plain, testable pure functions.

**Keeping the UI responsive without a worker:**
- `useAnalysis` transitions the FSM to `validating`/`processing` **first**, then yields one frame (`await` a microtask / `requestAnimationFrame`) so `ProcessingView` **paints before** each heavy synchronous step runs (parse in `validating`, compute in `processing`). The user always sees immediate feedback.
- Heavy work happens **once per upload**, not per render.

**Memoization & recomputation rules:**
- `analysis` is computed once and stored; components never recompute it.
- Derived view models come from `selectors` wrapped in `useMemo`, keyed on `analysis` (and `selectedSegmentId` where relevant). They recompute only when those inputs change.
- Chart data is memoized per chart from its selector output.
- Presentational components are pure; wrap hot list items (`SegmentCard`, table rows) in `React.memo` only if profiling shows a need — not preemptively.

**25k-row handling:** enforce `ROW_CAP` as an early guard (reject before processing), parse with Papa Parse's efficient path, and avoid copying the full raw dataset into React state — the store holds the aggregated/analyzed result plus lightweight file meta, not 25k raw rows.

**Upgrade path (documented, not built):** if real-world profiling ever shows jank at the cap, the pure `pipeline` can be moved wholesale into a Web Worker behind the same `useAnalysis` interface with zero changes to UI or state. The architecture is worker-ready without paying the cost now.

## 10. Accessibility Strategy

WCAG 2.1 AA is maintained structurally, not bolted on (PRD §20):
- **Semantic landmarks & headings:** `AppShell` provides `<header> <main> <footer>`; one `<h1>` per screen with a logical heading order.
- **Focus management on phase change:** on each phase transition, move focus to the new view's heading (via a ref) so keyboard/screen-reader users are oriented; never trap focus.
- **Live regions:** `ProcessingView` status and `ValidationReport` use `aria-live="polite"`; errors use an assertive announcement.
- **Keyboard-first:** `DropZone` wraps a real `<input type="file">` with a `<label>` (drag-and-drop is an enhancement, never the only path); all controls are native `<button>`/`<a>`; drill-down is keyboard reachable.
- **Charts:** every `charts/*` wrapper renders the Recharts SVG with `role="img"` + descriptive `aria-label`, and ships a visually paired or toggleable `<DataTable>` so no insight is locked in visuals. Color is never the sole encoder — segments carry text labels.
- **Contrast & theme:** Tailwind theme tokens chosen to meet AA in both light and dark; the `dark` class is the single switch.
- **Motion:** honor `prefers-reduced-motion` (disable non-essential transitions/animated chart entrances).
- **Forms/errors:** inputs labeled; error text programmatically associated with its control.

## 11. Deployment Architecture

```
React source ─► Vite build ─► static bundle (dist/) ─► GitHub Pages (HTTPS)
```

- **Build:** `vite build` emits hashed, static assets to `dist/`. No server runtime, no secrets, no env config.
- **Base path:** `vite.config.js` sets `base` to the repository sub-path so asset URLs resolve on `https://<user>.github.io/<repo>/`.
- **Routing:** **no client router.** Navigation is phase-driven conditional rendering held in global state, so there are no deep URLs and therefore **no SPA 404-fallback problem** on GitHub Pages. (Justified in §12.) The app is a single addressable page.
- **Static assets:** favicon and any bundled sample CSV live in `public/` and are copied verbatim.
- **Data:** never deployed and never uploaded — all user data stays in the browser session; only theme preference persists in `localStorage`.
- **Release:** built `dist/` published to GitHub Pages (e.g., Actions or `gh-pages` branch). Single production URL, tagged versions.

## 12. Design Decisions (Decision Log)

**D1 — Two-layer split: pure `core/` vs thin React UI.**
- *Why:* isolates data/ML logic for testability and readability; keeps components declarative; enforces single responsibility.
- *Alternatives:* logic inside components/hooks; a class-based service layer.
- *Tradeoffs:* a few more files and one hand-off boundary, in exchange for clean separation and worker-readiness. Accepted.

**D2 — State via React Context + `useReducer` (no external store).**
- *Why:* the stack is fixed (no Redux/Zustand allowed) and the need is modest — a single result set that changes once per upload. Built-ins give one owner and unidirectional flow.
- *Alternatives:* Redux/Zustand (not permitted); prop drilling (unreadable); many scattered `useState` (violates single owner).
- *Tradeoffs:* Context re-renders consumers on change — mitigated by (a) splitting Theme into its own context and (b) memoized selectors; analysis changes rarely, so cost is negligible. Accepted.

**D3 — Main-thread pipeline, no Web Worker for v1.** (see §9)
- *Why:* 25k-row cap makes compute sub-second; worker adds complexity with no user-visible benefit — avoids premature optimization.
- *Alternatives:* Web Worker from day one; chunked cooperative scheduling.
- *Tradeoffs:* theoretical worst-case jank on very slow devices; mitigated by the paint-before-compute yield and a documented, low-cost upgrade path. Accepted.

**D4 — Functional pipeline composition (not OOP).**
- *Why:* pure functions, composition over inheritance, deterministic and trivially testable.
- *Alternatives:* a pipeline class / builder.
- *Tradeoffs:* none material for this size. Accepted.

**D5 — No client router; phase state drives views.**
- *Why:* CustomerIQ is a wizard-style flow over in-memory data, not a set of bookmarkable resources; avoids the GitHub Pages SPA-fallback workaround entirely.
- *Alternatives:* React Router with a 404-fallback hack.
- *Tradeoffs:* no deep-linkable views — acceptable because a session's data cannot be re-created from a URL anyway. Accepted.

**D6 — Deterministic K-Means via fixed `RANDOM_SEED` + bounded, deterministic k selection.**
- *Why:* PRD §8.6/G7 require identical output for identical input; a seeded init + a deterministic best-k rule (tie → smallest k) guarantees it.
- *Alternatives:* random init (non-deterministic — forbidden); fixed k (less adaptive).
- *Tradeoffs:* seeded results may not be globally optimal, but reproducibility and explainability outrank marginal cluster quality here. Accepted.

**D7 — Merge "labeler + insight generator" into one `segments` module.** (see §13)
- *Why:* labeling and its recommendation are one cohesive rule set over the same cluster profile; splitting them would fragment one responsibility and duplicate the profile computation.
- *Alternatives:* two separate modules (as loosely listed in the PRD examples).
- *Tradeoffs:* none — the PRD's module list was illustrative ("adjust if needed"). Accepted.

**D8 — Charts wrap Recharts and always carry a data-table twin.**
- *Why:* satisfies AA (§10) and keeps accessibility co-located with each visualization.
- *Alternatives:* charts only; a separate global "accessible tables" area.
- *Tradeoffs:* slightly more per-chart code; worth it for guaranteed AA. Accepted.

**D9 — The app is an explicit five-phase finite state machine (§4).**
- *Why:* one authoritative `phase` (`idle · validating · processing · ready · error`) makes app status unambiguous and the UI a pure function of state; forbidding scattered booleans (`isLoading`, `isProcessing`, `hasResults`) removes whole classes of contradictory states.
- *Alternatives:* multiple independent boolean flags; deriving status ad hoc in components.
- *Tradeoffs:* must enumerate transitions up front and collapse the old gated "Validation Summary" screen into a `ready` banner — a net simplification. Accepted.

**D10 — Uniform `Result` contract for every pipeline stage (§7).**
- *Why:* returning `{ success:true, data }` / `{ success:false, error }` makes error handling explicit, composable, and predictable; the pipeline threads results and short-circuits without `try/catch` scattered through domain logic; `error.stage` maps straight to the FSM `error` context.
- *Alternatives:* throwing exceptions for expected failures; returning `null`/sentinels; mixed conventions per stage.
- *Tradeoffs:* every stage must wrap its output, and unexpected programming errors still throw (caught by the boundary) — an intentional two-tier model. Accepted.

**D11 — Immutable pipeline: each stage returns a new value, never mutates input (§3).**
- *Why:* immutability guarantees the one-way data flow is aliasing-safe, keeps stages pure and independently testable, and reinforces determinism (PRD §8.6).
- *Alternatives:* in-place mutation for perceived efficiency; a shared accumulator object passed through stages.
- *Tradeoffs:* minor allocation overhead (negligible at the 25k cap; structural sharing permitted). Accepted.

**D12 — Exclude non-positive-revenue lines in the cleaner (resolves PRD §18).**
- *Why:* zero/negative `UnitPrice` (and zero `Quantity`) lines yield `lineRevenue ≤ 0`; excluding them guarantees every retained customer has Monetary > 0, so the scaler's `log1p` is always finite. This removes the NaN risk **at its source** rather than clamping it downstream, and implements PRD §18's suggested handling ("exclude non-positive revenue lines").
- *Alternatives:* keep the lines and clamp Monetary ≥ 0 before `log1p` (hides bad data); block such files in the validator (too harsh — consistent with refunds, they are excluded, not blocking).
- *Tradeoffs:* a customer whose lines are all non-positive is dropped entirely; reported via the new `excludedNonPositive` count. Accepted.

**D13 — `segments` returns `{ segments, customers }` (labeled customers), not just `Segment[]`.**
- *Why:* FR-17 requires the assigned label on every retained customer for display and export, and `segments` is the only module that owns the cluster→label mapping. Returning labeled customers here keeps that logic in one place; the pipeline just assembles the `AnalysisResult`.
- *Alternatives:* return `Segment[]` plus a `clusterIndex→label` map and label customers in the pipeline (splits the labeling concern).
- *Tradeoffs:* a small refinement of §7's originally illustrative `Segment[]` output. Accepted.

## 13. Simplicity Audit

A deliberate pass to remove overengineering **before** freezing the architecture.

| Smell considered | Verdict | Action |
|---|---|---|
| Separate `labeler` **and** `insightGenerator` modules | Overengineered — one responsibility split in two, would recompute the same profile twice | **Merged** into `segments.js` (D7). |
| A `constants/` folder | Unnecessary nesting for a handful of values | **Flattened** to a single `config.js`. |
| A `statistics` "engine" that re-wraps simple-statistics | Risk of a needless abstraction layer | Keep `statistics.js` **thin** — only helpers simple-statistics doesn't give directly (e.g., a standardize-matrix helper); never re-implement the library. |
| Separate `scaler` vs folding into `rfm` | Borderline | **Keep separate** — scaling is a distinct, reusable transform with its own inputs/outputs; it is small and single-purpose, so the boundary aids readability without cost. |
| `hooks/` folder for one hook | Minor | **Keep** a single `useAnalysis` hook; do not add speculative hooks. |
| Auto-k across a wide range with silhouette scan | Could balloon into heavy, opaque model selection | **Constrain** to a small k-range in `config`; deterministic best-k rule. No sweeping search. |
| Web Worker infrastructure | Premature for 25k rows | **Removed** from v1 (D3); documented as a drop-in upgrade. |
| Global `selectedSegmentId` in the store | Would widen global state for view-local concern | **Keep local** to the dashboard/detail coordination unless a third screen needs it. |
| `React.memo` everywhere | Premature optimization | **Only** where profiling proves a hot path. |
| Generic "chart factory" abstraction | Unnecessary indirection | **Explicit** per-chart wrappers instead — four small, readable files. |
| Gated "Validation Summary" screen as its own phase | Redundant once the FSM is explicit | **Folded** into a `ValidationReport` banner on the `ready` dashboard; blocking issues → `error`. FSM stays at five phases (D9). |
| Finite state machine (D9) | Could over-formalize a simple flow | **Kept lean** — five phases, one reducer, a plain transition table. No state-chart library, no nested/parallel states. Simpler than juggling booleans. |
| Uniform `Result` contract (D10) | Could look like ceremony on stages that "can't fail" | **Accepted as-is** — one consistent shape across all stages is easier to read and compose than per-stage conventions; failure-free stages simply always return `success:true`. |
| Immutable pipeline (D11) | Risk of defensive deep-cloning everywhere | **Constrained** — return new outputs; do not mutate inputs. Structural sharing allowed; **no** blanket deep-clone. |

**Result:** the module count is intentionally lean, every folder has a clear job, there are no speculative abstractions, and the two-layer boundary is the only structural "ceremony" — justified by testability and worker-readiness. The three locked decisions (FSM, `Result`, immutability) *reduce* complexity rather than add it. Architecture is simple enough to freeze.

---

## Verification

**Consistency with the frozen PRD (traceability):**

| PRD requirement | Satisfied by |
|---|---|
| 100% client-side, no backend/db/auth/cloud (§8.1) | §1 architecture; no network egress; localStorage = theme only |
| Fixed stack (§7) | Papa Parse (`csvParser`), ml-kmeans (`clustering`), ml-pca (`pca`), simple-statistics (`statistics`), Recharts (`charts/`), React/Vite/Tailwind (UI/build) |
| Single fixed schema (§13) | `config` schema + `validator` |
| Refunds `Quantity<0` excluded in preprocessing (§8.4) | `cleaner` |
| RFM auto-derived (§14) | `rfm` (+ `scaler`) |
| 25,000-row cap (§8.3) | `ROW_CAP` guard in `useAnalysis`/`validator` (§9) |
| Deterministic, fixed seed (§8.6, G7) | `RANDOM_SEED` in `config` → `clustering` (D6) |
| Business labels, never `Cluster N` (FR-14/15) | `segments` deterministic label rules |
| PCA 2D visualization (FR-16) | `pca` → `PcaScatterChart` |
| Single currency (§8.5) | assumed throughout; `utils/format` |
| WCAG 2.1 AA (§20) | §10 strategy; `charts/*` table twins; focus mgmt |
| Deploy to GitHub Pages, static (§21) | §11 |
| Graceful failure (§17, NFR-5) | §8 error boundaries |
| Explainability of assumptions (NFR-4) | `ValidationReport`, surfaced reference date/segment definitions |

**No circular dependencies:** the import graph is a strict DAG, one direction only:
`config / utils → statistics → {csvParser, validator, cleaner, rfm, scaler, clustering, pca, segments, exporter} → pipeline → state → hooks → components/charts → views → App`.
Core never imports state or React; state never imports views; views never import each other's internals. **Acyclic — confirmed.**

**Single responsibility per module:** verified in §2 — each core module performs exactly one transformation; each state module owns one concern (transition, actions, derivation, provision); each view maps to one phase; each chart renders one visualization. The only merge (labeler+insights) was made *to preserve* single responsibility, not break it.

**Finite state machine is consistent (D9):** the five phases are exhaustive and mutually exclusive; every legal transition is enumerated in §4.1 with its triggering event; every phase maps to exactly one rendered view; there are no orphan phases and no view without a phase. `RESET` returns to `idle` from anywhere; illegal actions are ignored by the reducer, so no impossible state is reachable. No scattered status booleans exist anywhere in the design. **Consistent.**

**Pipeline contracts are consistent (D10):** every staged `core/` function returns `Result<T>` (§7); the `pipeline` orchestrator threads them and short-circuits on the first `success:false`; each `error.stage` value corresponds to a real stage and to the FSM `error` context; §8 error handling references the same shape throughout. Non-staged helpers (`statistics`, `selectors`, `reducer`) are explicitly outside the contract and return plain values. **Consistent.**

**Immutable data flow is maintained (D11):** §3 and §7 state that each stage returns a new value and never mutates its input; the reducer produces new state objects; library outputs are wrapped, never aliased back into the flow. No stage writes to a shared object; the pipeline is a pure left-to-right fold of immutable values. **Maintained.**

**Module dependency diagram:**

```
        config.js ──────────────┐
        utils/format.js          │ (leaf: values/helpers)
             │                   │
        statistics.js ◄──────────┘
             ▲
   ┌─────────┼───────────────────────────────────────────┐
 csvParser validator cleaner rfm scaler clustering pca segments exporter
   └─────────┴───────────────┬───────────────────────────┘
                             ▼
                         pipeline.js
                             ▼
              state/ (reducer, actions, selectors, context)
                             ▼
                    hooks/useAnalysis.js
                             ▼
        views/ ── compose ── components/ + charts/ (Recharts)
                             ▼
                           App.jsx
```

**Conclusion:** the architecture is internally consistent, acyclic, single-responsibility per module, and fully satisfies PRD v1.0. The three locked engineering decisions — the five-phase **finite state machine** (D9), the uniform **`Result`** contract (D10), and the **immutable** pipeline (D11) — are woven through §3, §4, §7, and §8 consistently, and each *reduces* complexity. The simplicity audit still passes. **Frozen.**

---

## Deliverables checklist

1. ✅ Architecture Design Document — this file.
2. ✅ Architecture diagram — §1.
3. ✅ Module dependency diagram — Verification section.
4. ✅ Component hierarchy — §5.
5. ✅ Folder structure — §6.
6. ✅ Data flow diagram — §3.
7. ✅ State flow explanation — §3 & §4.
8. ✅ Decision log — §12.
9. ✅ Simplicity audit — §13.

## Freeze & Approval Gate

**The Architecture Design Document is FROZEN at v1.1 and ready for implementation.** All three locked engineering decisions are incorporated and verified: the five-phase **finite state machine** (D9, §4), the uniform **`Result`** contract (D10, §7–§8), and the **immutable** pipeline (D11, §3). The FSM is consistent, the pipeline contracts are consistent, the immutable data flow is maintained, the design remains aligned with the frozen PRD v1.0, and the simplicity audit still passes.

**Nothing was scaffolded; no code was written; no new files were created.** Awaiting approval before Phase 3 (Implementation). On approval, implementation will proceed one module at a time following the established approval-gated workflow, starting from the leaf modules (`config`, `statistics`) upward through the pipeline.
