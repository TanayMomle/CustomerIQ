import RootErrorBoundary from './components/RootErrorBoundary.jsx';
import { ThemeProvider } from './theme/ThemeContext.jsx';
import { AppStateProvider } from './state/AppStateContext.jsx';
import AppShell from './components/AppShell.jsx';

// Composition root: error boundary → theme → app state → shell (ADD §5).
export default function App() {
  return (
    <RootErrorBoundary>
      <ThemeProvider>
        <AppStateProvider>
          <AppShell />
        </AppStateProvider>
      </ThemeProvider>
    </RootErrorBoundary>
  );
}
