# CustomerIQ — Product Requirements Document (PRD)

| Field | Value |
|---|---|
| **Product** | CustomerIQ |
| **Document** | Product Requirements Document (PRD) |
| **Version** | 1.0 (Approved — **Frozen**) |
| **Status** | ✅ Locked. No architecture, folders, APIs, or code until the Architecture phase is explicitly approved. |
| **Author** | Product (prepared for the senior engineering team) |
| **Date** | 2026-07-10 |
| **Related workflow** | Mirrors the README Forge *process* — phased, approval-gated. (Tech stack differs — see §7.) |

> **Reading note for engineering:** This document defines *what* and *why*, not *how*. It does **not** specify folder structure, component design, or APIs. Product decisions are now locked (§7, §8, and throughout); remaining *implementation* choices are noted in §24 for the Architecture phase.

---

## 0. Primary Objective

> **Primary Objective:** Demonstrate production-quality frontend engineering combined with practical machine learning, data preprocessing, and interactive data visualization suitable for a software engineering or data science portfolio.

Every scope, technology, and design decision in this PRD serves that objective: the product must be genuinely useful, but it is equally a showcase of end-to-end craft — clean React engineering, a real (if compact) ML pipeline, disciplined data preprocessing, and polished, accessible visualization.

## 1. Product Vision

CustomerIQ turns a raw transaction-level CSV into an explainable, actionable customer segmentation — in under two minutes, entirely inside the browser, with zero setup and zero data upload.

It is a single-purpose, zero-friction tool that takes a task normally locked behind expensive CRMs, BI platforms, or a data-science team and makes it instant and free. A user drops in a transaction export and immediately sees who their *Champions*, *At Risk*, and *Hibernating* customers are — with the numbers behind each group and a recommended next action — without creating an account or sending their customer list to anyone's server.

The vision is the fastest, most trustworthy first pass at understanding a customer base: explainable by default, private by design, and useful without a manual.

## 2. Problem Statement

Customer segmentation is one of the highest-leverage analytics activities a business can do, yet it remains out of reach for most of the people who would benefit:

- **It's gated by cost and expertise.** RFM/clustering analysis typically requires a BI subscription, a CRM's premium tier, or someone who can write SQL/Python.
- **The data exists but sits unused.** Operators already have transaction exports but have no way to act on them beyond eyeballing rows.
- **Existing tools demand friction and trust.** They require signup, configuration, and — critically — uploading customer PII to a third-party cloud, which raises privacy and compliance concerns.
- **Manual spreadsheet segmentation doesn't scale.** Sorting and bucketing by hand is slow, error-prone, inconsistent, and not repeatable.
- **Opaque results erode trust.** Even when segmentation is available, "Cluster 3" with no explanation is not actionable.

**The gap:** there is no free, instant, privacy-safe, *explainable* tool that segments customers from a transaction CSV with zero setup.

## 3. Target Users

**Primary**
- **Small e-commerce / marketplace sellers** who can export a transaction CSV but have no analytics stack.
- **Growth / lifecycle marketers** who need segments to drive a campaign and don't want to wait on a data team.

**Secondary**
- **Freelance analysts & consultants** producing a fast, explainable first-pass deliverable for clients.
- **Students & learners** exploring RFM and clustering on real data.

**Tertiary**
- **Privacy-conscious operators** who will not upload customer PII to a third-party cloud under any circumstances.

**Personas**

| Persona | Profile | Need |
|---|---|---|
| **Maya — Store Owner** | Non-technical; runs an online store; has a transaction CSV | "Tell me who my best and worst customers are, in plain language." |
| **Devan — Growth Marketer** | Semi-technical; wants segments to feed an email campaign | "Give me clean segments I can export and target this week." |
| **Priya — Freelance Analyst** | Technical; produces client deliverables | "A fast, explainable first pass I can export and refine." |

## 4. Goals

| ID | Goal | Success signal |
|---|---|---|
| G1 | CSV → segmented dashboard in **< 2 minutes**, no configuration required | Time-to-first-insight measured on sample datasets |
| G2 | Segments are **explainable** — human-readable business labels, never `Cluster N` | Every segment has a business name + rationale + KPIs |
| G3 | **100% client-side** — data never transmitted off-device | No network calls carry user data; verifiable in dev tools |
| G4 | Each segment ships with an **actionable recommendation** | Every segment card renders a suggested next action |
| G5 | Results are **exportable** (labeled CSV + summary) | Export reproduces per-customer rows + assigned segment |
| G6 | Runs smoothly for datasets up to **25,000 transaction rows** without freezing the UI | Parsing + clustering complete responsively at the cap |
| G7 | **Deterministic** — identical datasets produce identical segments | Fixed random seed; repeat runs match exactly |

*Metrics are portfolio-appropriate proxies (no telemetry/backend); they define the bar for manual QA, not analytics collection.*

## 5. Non-Goals (Explicit)

**v1 explicitly does NOT include:**
- ❌ Churn prediction
- ❌ Classification models
- ❌ Neural networks
- ❌ Deep learning
- ❌ LLMs
- ❌ Generative AI
- ❌ AI APIs (of any kind)
- ❌ User accounts
- ❌ Team collaboration

**Additional non-goals (infrastructure & scope):**
- ❌ No backend, database, authentication, or cloud storage.
- ❌ No cloud upload / server-side processing of user data — ever.
- ❌ No CRM / live integrations or streaming data.
- ❌ No multi-currency support (see §8).
- ❌ No support for multiple input formats — one fixed transaction schema only (see §13).
- ❌ No pre-computed RFM input — RFM is always derived from transactions (see §14).
- ❌ Not a general BI tool.

The scope stays deliberately focused on **customer segmentation**.

## 6. MVP Scope

**In scope**
1. CSV **upload** (file picker + drag-and-drop) with client-side read via Papa Parse.
2. **Validation** against the fixed transaction schema (§13) with clear, recoverable errors.
3. **Preprocessing** — exclude refunds/returns (Quantity < 0) before feature engineering (§8).
4. **RFM feature engineering** auto-derived from transactions (§14).
5. **K-Means clustering** (ml-kmeans) with a **fixed random seed** for deterministic results.
6. **Deterministic, rule-based business labels** for each segment (Champions, Loyal Customers, Potential Loyalists, At Risk, Hibernating, …) — never `Cluster N`.
7. **Dashboard**: headline KPIs, segment cards, comparative charts, and a PCA-based cluster scatter (Recharts + ml-pca).
8. **Segment drill-down**: per-segment profile, distributions, and representative customers.
9. **Export**: per-customer rows + assigned segment as CSV; plus a human-readable summary.
10. **Theming**: light/dark toggle, persisted.
11. **Local persistence** of preferences only (theme) via `localStorage` — never the customer data.

**Out of MVP (see Roadmap §23).**

## 7. Technology Stack (Approved & Fixed)

The following stack is **locked**. These libraries are approved; alternatives are not to be proposed.

| Concern | Technology |
|---|---|
| UI framework | **React** |
| Build tooling / dev server | **Vite** |
| Styling | **Tailwind CSS** |
| CSV parsing | **Papa Parse** |
| Data visualization | **Recharts** |
| Clustering (K-Means) | **ml-kmeans** |
| Dimensionality reduction | **ml-pca** |
| Statistics utilities | **simple-statistics** |

Notes:
- **ml-pca** is used to project the standardized 3-dimensional RFM feature space to 2D for an interpretable cluster scatter visualization.
- **simple-statistics** supports preprocessing and profiling (means, quantiles, standardization, summary stats).
- The app is built with Vite into a **static bundle** and deployed directly to **GitHub Pages** (§21). Vite's build step produces static assets only — there is no runtime backend.

## 8. Product Constraints (Locked)

- **8.1 Client-side only.** No backend, no database, no authentication, no cloud storage. Customer data **never leaves the user's browser**.
- **8.2 Single input format.** Transaction-level CSV only, per the fixed schema in §13. Multiple/alternative formats are explicitly unsupported.
- **8.3 Maximum dataset size (v1): 25,000 transaction rows.** Files exceeding this are rejected with a clear message before processing. This is a firm v1 product constraint.
- **8.4 Refund/return handling.** Any transaction with **Quantity < 0** is treated as a return/refund and is **excluded during preprocessing, before feature engineering**. Excluded counts are reported to the user.
- **8.5 Single currency.** All monetary values are assumed to be in one currency. No multi-currency detection or conversion in v1.
- **8.6 Deterministic results.** The clustering pipeline uses a **fixed random seed** so identical datasets produce identical segments and labels on every run.

## 9. Functional Requirements

> IDs are stable references. Each is intended to be individually testable.

### 9.1 Upload & Ingestion
- **FR-1** The app SHALL accept a `.csv` file via a file picker and via drag-and-drop onto a defined drop zone.
- **FR-2** The app SHALL read and parse the file entirely on the client (Papa Parse); it SHALL NOT transmit file contents over the network.
- **FR-3** The app SHALL reject files exceeding **25,000 transaction rows** with a clear message before processing (§8.3).
- **FR-4** The app SHALL display file metadata after selection (name, size, parsed row count, detected columns).

### 9.2 Validation & Preprocessing
- **FR-5** The app SHALL validate that all required columns are present: **CustomerID, InvoiceNo, InvoiceDate, Quantity, UnitPrice** (§13). Missing columns block processing with a specific error.
- **FR-6** The app SHALL validate column types (numeric Quantity/UnitPrice, parseable InvoiceDate) and report the count and reason for any rows dropped or coerced.
- **FR-7** The app SHALL **exclude all rows where Quantity < 0** (returns/refunds) during preprocessing, before feature engineering, and SHALL report how many rows were excluded (§8.4).
- **FR-8** The app SHALL drop rows with missing/blank CustomerID (cannot attribute to a customer) and report the count.

### 9.3 Feature Engineering
- **FR-9** The app SHALL automatically derive per-customer **RFM** metrics from the transactions (§14). Users SHALL NOT be asked to supply pre-computed RFM values.
- **FR-10** The app SHALL define **Recency** relative to a reference date equal to the latest InvoiceDate in the dataset, and SHALL surface this assumption to the user.
- **FR-11** The app SHALL apply a documented, reproducible transform (skew reduction + standardization) to RFM prior to clustering, and SHALL retain raw RFM values for display.

### 9.4 Clustering & Labeling
- **FR-12** The app SHALL cluster customers using **K-Means (ml-kmeans)** on the engineered features.
- **FR-13** The app SHALL use a **fixed random seed** so identical input yields identical cluster assignments every run (§8.6, G7).
- **FR-14** The app SHALL assign each cluster a **human-readable business label** (e.g., Champions, Loyal Customers, Potential Loyalists, At Risk, Hibernating) via **deterministic, rule-based** heuristics derived from the cluster's RFM profile.
- **FR-15** The app SHALL **never** expose generic identifiers such as `Cluster 0` / `Cluster 1` in the UI or exports.
- **FR-16** The app SHALL compute a **2D PCA projection (ml-pca)** of the RFM feature space for cluster visualization.
- **FR-17** The app SHALL attach the assigned segment label to every retained customer for display and export.

### 9.5 Dashboard & Drill-down
- **FR-18** The app SHALL present headline KPIs (e.g., total customers, total revenue, average order value, number of segments).
- **FR-19** The app SHALL render each segment as a card showing its business name, size (count + % of base), key RFM averages, share of revenue, and a recommended action.
- **FR-20** The app SHALL provide comparative visualizations across segments (size and revenue contribution), an RFM distribution view, and a **PCA cluster scatter** — all via Recharts.
- **FR-21** The app SHALL allow the user to open a **segment detail** view (profile, RFM distributions, representative customers, recommendation).

### 9.6 Export & Persistence
- **FR-22** The app SHALL export a CSV containing per-customer rows plus the assigned **segment label** column.
- **FR-23** The app SHALL export a human-readable **summary** (per-segment name, size, key metrics, recommendation).
- **FR-24** The app SHALL persist only non-sensitive preferences (theme) in `localStorage`; it SHALL NOT persist raw customer data to durable storage.
- **FR-25** The app SHALL provide a way to clear the current session/data and start over.

### 9.7 Theming
- **FR-26** The app SHALL support light and dark themes with a user toggle, persisted across sessions.

## 10. Non-Functional Requirements

- **NFR-1 Privacy:** No user data leaves the device. No analytics/telemetry on data content. Hard requirement and headline feature.
- **NFR-2 Performance:** Parsing, preprocessing, and clustering of datasets up to **25,000 rows** SHALL complete without freezing the UI, with progress feedback for longer operations.
- **NFR-3 Usability:** A non-technical user SHALL reach a segmented dashboard without documentation. Sensible defaults; configuration optional.
- **NFR-4 Explainability:** Every automated decision (chosen segments, reference date, business labels, excluded/dropped rows) SHALL be surfaced in plain language.
- **NFR-5 Reliability:** Malformed input SHALL never crash the app silently; every failure mode produces a clear, recoverable error state (§17).
- **NFR-6 Portability:** Runs as a static site on modern evergreen browsers (latest Chrome, Firefox, Safari, Edge). No runtime backend.
- **NFR-7 Maintainability:** Small, focused, single-responsibility modules and components; readability over cleverness; no fake/placeholder implementations in shipped phases (portfolio-quality).
- **NFR-8 Accessibility:** WCAG 2.1 AA target (see §20).
- **NFR-9 Determinism:** Given identical input, output SHALL be identical run-to-run (fixed seed).

## 11. User Flows

**11.1 Happy path (primary)**
1. User lands on the upload screen and reads a one-line value prop + privacy assurance.
2. User drops/selects a transaction CSV.
3. App parses, validates the required columns, and shows a validation summary (rows parsed, refunds excluded, rows dropped).
4. App derives RFM, runs clustering, and shows a visible processing state.
5. Dashboard renders: KPIs, segment cards, charts, PCA scatter.
6. User explores a segment via drill-down.
7. User exports the labeled CSV and/or summary.

**11.2 Validation / repair flow**
- Required column missing or wrong types → app shows a specific, actionable error → user fixes the source file and re-uploads → proceed. No dead ends.

**11.3 Reset flow**
- User clears the session → data is dropped from memory → app returns to the upload screen; theme preference persists.

## 12. Data Flow

All stages execute in the browser; no stage transmits data off-device.

```
[Transaction CSV on disk]
      │  (user selects / drops)
      ▼
[Papa Parse — client-side read]  ── no upload
      ▼
[Validate schema]  ── required columns present & typed (§13)
      ▼
[Preprocess]  ── exclude Quantity < 0 (refunds); drop blank CustomerID; report counts (§8.4)
      ▼
[Feature engineering]  ── aggregate to per-customer RFM; raw values retained (§14)
      ▼
[Transform/scale]  ── skew reduction + standardization (for clustering only)
      ▼
[K-Means: ml-kmeans]  ── fixed seed → deterministic clusters
      ▼
[PCA: ml-pca]  ── 3D RFM → 2D projection for scatter
      ▼
[Profile + label]  ── deterministic rule-based business labels + recommendations
      ▼
[Aggregate for display]  ── KPIs, per-segment rollups
      ▼
[Render dashboard: React + Recharts]  ◄── in-memory session state only
      │
      ├─► [Export CSV]  (per-customer rows + segment label)
      └─► [Export summary]  (per-segment report)

Persistence: only theme preference → localStorage.
Raw customer data: in-memory for the session; never written to durable storage.
```

## 13. CSV Schema (Single Fixed Format)

CustomerIQ supports **one** input format: a transaction-level CSV with the following **required** columns.

| Column | Required | Type | Description |
|---|---|---|---|
| `CustomerID` | Yes | string/number | Identifier grouping a customer's transactions |
| `InvoiceNo` | Yes | string/number | Invoice / order identifier |
| `InvoiceDate` | Yes | date/datetime | When the transaction occurred |
| `Quantity` | Yes | integer | Units in the line item (negative = return/refund, excluded — §8.4) |
| `UnitPrice` | Yes | number | Price per unit |

**Derived values**
- **Line revenue** = `Quantity × UnitPrice` (computed after refunds are excluded).
- **Monetary** = sum of line revenue per customer.
- **Frequency** = count of distinct `InvoiceNo` per customer.
- **Recency** = days between the customer's latest `InvoiceDate` and the dataset's reference date (latest `InvoiceDate` overall).

**Conventions**
- Encoding: UTF-8, BOM-tolerant (handled by Papa Parse).
- Header row required; column names must match the required set.
- Single currency assumed (§8.5).
- Example:
  ```
  CustomerID,InvoiceNo,InvoiceDate,Quantity,UnitPrice
  17850,536365,2010-12-01 08:26,6,2.55
  17850,536365,2010-12-01 08:26,6,3.39
  13047,536367,2010-12-01 08:34,-2,4.25   <- excluded (refund)
  ```

## 14. Feature Engineering (RFM)

RFM metrics are **always derived automatically** from the uploaded transactions. Users never supply pre-computed RFM.

Per customer (after refunds and blank-ID rows are removed):
- **Recency (R)** — days since the customer's most recent transaction, measured against the reference date (latest `InvoiceDate` in the dataset). Lower is better.
- **Frequency (F)** — number of distinct `InvoiceNo` values. Higher is better.
- **Monetary (M)** — total line revenue (`Σ Quantity × UnitPrice`). Higher is better.

RFM values are right-skewed; the pipeline applies a documented skew-reduction transform and standardization (using **simple-statistics**) before clustering, while retaining raw R/F/M for display and profiling.

## 15. Machine Learning Pipeline

**Approach:** RFM feature engineering + **K-Means** clustering (ml-kmeans), with **ml-pca** for visualization and **simple-statistics** for preprocessing/profiling. Chosen for being lightweight enough to run in-browser and, above all, **explainable**.

**Stages**
1. **Ingestion** — Papa Parse → typed rows.
2. **Validation** — required columns present and typed (§13).
3. **Preprocessing** — exclude `Quantity < 0` (refunds) and blank-CustomerID rows; report counts (§8.4).
4. **Aggregation** — group by CustomerID → Recency, Frequency, Monetary (§14).
5. **Transform/scale** — skew reduction + standardization; raw values retained.
6. **Clustering** — K-Means via ml-kmeans with a **fixed random seed** (deterministic, §8.6).
7. **Dimensionality reduction** — ml-pca projects standardized RFM to 2D for the cluster scatter.
8. **Cluster profiling** — per-cluster centroid + summary stats (mean R/F/M, size, revenue share).
9. **Deterministic business labeling** — map each cluster's relative RFM profile to a named business archetype via transparent, rule-based thresholds, e.g.:
   - **Champions** — recent, frequent, high spend.
   - **Loyal Customers** — frequent, consistent spend.
   - **Potential Loyalists** — recent, growing frequency/spend.
   - **At Risk** — previously valuable, now lapsing (high recency).
   - **Hibernating** — infrequent, low spend, long since last purchase.
   *(Exact thresholds are an implementation detail; the mapping must be deterministic and explainable, and must never surface `Cluster N`.)*
10. **Recommendations** — attach a canned, per-archetype next-best-action (e.g., At Risk → win-back campaign).
11. **Output** — labeled per-customer dataset + per-segment profiles feeding the dashboard and export.

**Guardrails**
- Determinism is mandatory: fixed seed, stable tie-breaking (G7, §8.6).
- If the data yields weak separation, present an honest low-segment result rather than fabricating segments.
- No neural nets, deep learning, or external AI APIs — segmentation is purely the above pipeline (§5).

## 16. UI Pages / Screens

CustomerIQ is a single-page React app; "pages" are views/states within one app shell.

1. **Landing / Upload** — value prop, privacy assurance, drop zone / file picker.
2. **Validation Summary** — parsed rows, refunds excluded, rows dropped, required-column check; proceed or fix.
3. **Processing** — progress/status while preprocessing, clustering, and projecting; explains what's happening.
4. **Dashboard (Overview)** — KPIs, segment cards, comparative charts, PCA cluster scatter, export entry points.
5. **Segment Detail** — single-segment profile, RFM distributions, representative customers, recommendation.
6. **Settings / Export** — theme, export options, reset/clear session, surfaced assumptions (reference date, segment definitions).

## 17. Error States

| Condition | User-facing behavior |
|---|---|
| Wrong file type (not CSV) | Reject with message; explain accepted format |
| Empty file / no rows | Explain the file has no data; offer re-upload |
| File exceeds 25,000 rows | Reject before processing; explain the v1 limit (§8.3) |
| Unparseable CSV / broken structure | Show parse error with context; do not proceed |
| Missing required column(s) | Block processing; name exactly which required column is absent (§13) |
| Non-numeric Quantity/UnitPrice or unparseable InvoiceDate | Identify column + example offending values; ask to fix and re-upload |
| Rows excluded (refunds, blank CustomerID) | Non-blocking notice with counts and reason before results (§8.4) |
| Too few customers to segment meaningfully | Explain minimum needed; show raw RFM without fabricating segments |
| Weak/no cluster separation | Present an honest low-segment result, not invented segments |
| Compute failure | Graceful error with retry; never a blank screen |
| Browser unsupported | Detect and show a clear compatibility message |
| Out-of-memory near the cap | Fail gracefully with guidance; no silent crash |

**Principle:** every error is specific, blames the data (not the user), and offers a recovery path. No dead ends, no silent failures.

## 18. Edge Cases

- **All transactions for a customer are refunds** → after exclusion the customer may drop out; report as part of excluded/dropped counts.
- **Duplicate rows / multiple line items per InvoiceNo** → aggregate correctly; Frequency counts distinct InvoiceNo, not line items.
- **Zero or negative UnitPrice** → flag; define handling (e.g., exclude non-positive revenue lines) and surface the assumption.
- **Future-dated or invalid InvoiceDate** → flag; exclude from Recency computation.
- **Extreme spend outliers** → skew transform mitigates; ensure they don't collapse other clusters.
- **Very few distinct customers** (fewer than needed to cluster) → degrade to raw RFM display.
- **Identical feature vectors / ties** → deterministic tie-breaking via fixed seed.
- **Mixed date formats / timezones** → treat at day granularity; document the assumption.
- **BOM / Excel quirks (CRLF, trailing commas)** → tolerate common cases via Papa Parse; flag the rest.
- **Whitespace / casing inconsistency in CustomerID** → document whether IDs are trimmed/normalized before grouping.
- **Row count near the 25,000 cap** → must remain responsive (NFR-2).

## 19. Technical Constraints

- **Client-side only.** No backend, no database, no authentication, no cloud storage. All logic runs in the browser (§8.1).
- **Fixed stack.** React + Vite + Tailwind + Papa Parse + Recharts + ml-kmeans + ml-pca + simple-statistics (§7). No alternative libraries.
- **Static output.** Vite builds to a static bundle deployed to GitHub Pages; no server-side runtime.
- **Deterministic ML.** Fixed random seed throughout the clustering pipeline (§8.6).
- **Dataset cap.** 25,000 transaction rows for v1 (§8.3).
- **Single currency, single input format, refunds excluded** (§8).
- **Evergreen browsers only**; no legacy/IE support.

## 20. Accessibility Requirements

- **Target:** WCAG 2.1 **AA**.
- **Keyboard:** full operation without a mouse, including a file-picker equivalent for drag-and-drop and reachable segment drill-downs.
- **Focus management:** logical focus order; focus moves sensibly on view transitions (upload → validation → dashboard).
- **Screen readers:** processing state, validation errors, and results updates announced via appropriate live regions/roles.
- **Color & contrast:** AA contrast in both themes; segment colors distinguishable and never the sole carrier of meaning (pair with labels/text).
- **Charts:** every Recharts visualization has an accessible text alternative — a data table or descriptive summary.
- **Motion:** honor `prefers-reduced-motion`.
- **Forms/controls:** all controls labeled; errors programmatically associated with their fields.

## 21. Deployment Assumptions

- **Hosting:** static site on **GitHub Pages**, served over HTTPS.
- **Build:** Vite produces a static bundle (configured for the GitHub Pages base path); output is static assets only.
- **No runtime backend, no server environment, no secrets.**
- **Versioning:** released as tagged versions; single production URL.
- **Zero cost to run** — no infrastructure beyond static hosting.

## 22. Risks

| # | Risk | Impact | Mitigation direction |
|---|---|---|---|
| R1 | Browser performance near the 25k-row cap | UI jank | Efficient preprocessing; progress feedback; enforced cap (§8.3) |
| R2 | Messy real-world CSVs (types, encodings, dirty data) | Failed/incorrect analysis | Strict schema validation + explicit, recoverable errors (§17) |
| R3 | Perceived non-determinism | Loss of trust | Fixed seed; deterministic labeling; surface assumptions (§8.6, G7) |
| R4 | "Black box" distrust | Low confidence in results | Rule-based business labels; surfaced reference date & definitions |
| R5 | Segment quality varies by dataset | Misleading results | Honest degradation when separation is weak; never fabricate segments |
| R6 | Accessible data visualization is hard | Fails AA | Text/table alternatives for all charts; color-independent encoding |
| R7 | Scope creep into predictive/AI features | Delays MVP | Firm explicit non-goals (§5); roadmap parks extras (§23) |
| R8 | Privacy claim must be provably true | Reputational if violated | Architect for zero data egress; verifiable in dev tools |

## 23. Future Roadmap

- **v1.1 — Control:** manual segment-count override, adjustable reference date.
- **v1.2 — Insight depth:** additional descriptive analytics (cohort views) — still non-predictive.
- **v1.3 — Visualization:** more chart types; richer segment comparisons.
- **v1.4 — Offline/PWA:** installable offline app.
- **v1.5 — Onboarding:** sample datasets and guided walkthrough.
- **v1.6 — Reporting:** exportable PDF/printable segment report.
- **v2.0 — Depth without compromise:** local-only saved workspaces — preserving the no-backend, no-upload guarantee.

*(Predictive modeling, classification, and any AI-API features remain out of scope per §5 unless explicitly re-scoped in a future product decision.)*

## 24. Resolved Decisions & Architecture-Phase Notes

**Resolved by the locked product decisions (no longer open):**
- ✅ **Dataset size** — 25,000 rows (§8.3).
- ✅ **Library policy / stack** — fixed approved stack (§7).
- ✅ **Charting** — Recharts (§7).
- ✅ **Refund handling** — exclude Quantity < 0 in preprocessing (§8.4).
- ✅ **Currency** — single currency (§8.5).
- ✅ **Input format** — single fixed transaction schema (§13).
- ✅ **Feature source** — RFM auto-derived, no pre-computed input (§14).
- ✅ **Determinism** — fixed random seed (§8.6).

**Deferred to the Architecture phase (implementation, not product):**
1. React state management approach (local state / context / store) and view-transition model.
2. Whether clustering runs on the main thread or in a Web Worker at the 25k cap.
3. Exact segment-count selection method and range within the deterministic K-Means setup.
4. Exact RFM thresholds mapping cluster profiles → business labels.
5. Precise skew-reduction transform and standardization details.
6. GitHub Pages base-path and Vite build configuration specifics.

---

## Approval & Freeze

**This PRD is APPROVED and FROZEN at v1.0.** All eleven locked product decisions are incorporated. Per the workflow, **no architecture, folder structure, API, or code work begins until the Architecture phase is explicitly approved.** The next step, on your go-ahead, is the Architecture phase — starting with the deferred implementation items in §24.
