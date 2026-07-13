import { useAppState } from '../state/AppStateContext.jsx';
import { Phase } from '../state/reducer.js';

// Phases: validating | processing (ADD §4). The status text is chosen by phase
// so screen-reader users hear which step is running.
export default function ProcessingView() {
  const { state } = useAppState();
  const message =
    state.phase === Phase.VALIDATING ? 'Checking your file…' : 'Analysing your customers…';

  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto flex max-w-md flex-col items-center gap-3 py-12 text-center"
    >
      <span
        className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary"
        aria-hidden="true"
      />
      <p className="text-lg">{message}</p>
    </div>
  );
}
