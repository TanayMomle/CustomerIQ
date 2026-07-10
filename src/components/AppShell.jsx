import Header from './Header.jsx';
import Footer from './Footer.jsx';
import { useAppState } from '../state/AppStateContext.jsx';
import { Phase } from '../state/reducer.js';
import UploadView from '../views/UploadView.jsx';
import ProcessingView from '../views/ProcessingView.jsx';
import DashboardView from '../views/DashboardView.jsx';
import ErrorView from '../views/ErrorView.jsx';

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
      return <DashboardView />;
    case Phase.ERROR:
      return <ErrorView />;
    default:
      return null;
  }
}

export default function AppShell() {
  const { state } = useAppState();
  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <Header />
      <main role="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <CurrentView phase={state.phase} />
      </main>
      <Footer />
    </div>
  );
}
