import { useAppState } from '../state/AppStateContext.jsx';
import ResetButton from '../components/ResetButton.jsx';

// Phase: error (ADD §4). Shows the returned failure message and a recovery path.
export default function ErrorView() {
  const { state } = useAppState();
  const message = state.error?.message ?? 'An unexpected problem occurred.';

  return (
    <section role="alert" aria-labelledby="error-heading" className="mx-auto max-w-md text-center">
      <h1 id="error-heading" className="text-xl font-semibold">
        We couldn&apos;t process that file
      </h1>
      <p className="mt-2 text-muted">{message}</p>
      <div className="mt-6">
        <ResetButton />
      </div>
    </section>
  );
}
