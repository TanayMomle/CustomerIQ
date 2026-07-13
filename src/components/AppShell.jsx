import { lazy, Suspense, useEffect, useRef } from 'react';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import { useAppState } from '../state/AppStateContext.jsx';
import { Phase } from '../state/reducer.js';
import UploadView from '../views/UploadView.jsx';
import ProcessingView from '../views/ProcessingView.jsx';
import ErrorView from '../views/ErrorView.jsx';

// The dashboard pulls in Recharts (the largest dependency); code-split it so the
// initial upload page stays lean and it loads only once results are ready.
const DashboardView = lazy(() => import('../views/DashboardView.jsx'));

// Routing strategy (ADD §11): no router — the current view is a pure function
// of the FSM phase.
function CurrentView({ phase }) {
  switch (phase) {
    case Phase.IDLE:
      return <UploadView />;
    case Phase.VALIDATING:
    case Phase.PROCESSING:
      return <ProcessingView />;
    case Phase.READY:
      return (
        <Suspense fallback={<div className="py-12 text-center text-muted">Loading…</div>}>
          <DashboardView />
        </Suspense>
      );
    case Phase.ERROR:
      return <ErrorView />;
    default:
      return null;
  }
}

export default function AppShell() {
  const { state } = useAppState();
  const mainRef = useRef(null);
  const prevPhase = useRef(state.phase);

  // Move focus to the main region on each phase change so keyboard and screen-
  // reader users are oriented to the new view (ADD §10). Skips the initial render.
  useEffect(() => {
    if (prevPhase.current !== state.phase) {
      prevPhase.current = state.phase;
      mainRef.current?.focus();
    }
  }, [state.phase]);

  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-md focus:border focus:border-border focus:bg-surface focus:px-3 focus:py-1.5"
      >
        Skip to content
      </a>
      <Header />
      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        role="main"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 focus:outline-none"
      >
        <CurrentView phase={state.phase} />
      </main>
      <Footer />
    </div>
  );
}
