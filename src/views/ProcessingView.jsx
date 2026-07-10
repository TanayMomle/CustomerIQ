import { useAppState } from '../state/AppStateContext.jsx';
import { Phase } from '../state/reducer.js';

// Phases: validating | processing (ADD §4). The status text is chosen by phase
// so screen-reader users hear which step is running.
export default function ProcessingView() {
  const { state } = useAppState();
  const message =
    state.phase === Phase.VALIDATING ? 'Checking your file…' : 'Analysing your customers…';

  return (
    <div role="status" aria-live="polite" className="mx-auto max-w-md text-center">
      <p className="text-lg">{message}</p>
    </div>
  );
}
