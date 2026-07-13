import { useCallback } from 'react';
import { useAppState } from '../state/AppStateContext.jsx';
import { runPipeline } from '../core/pipeline.js';
import { fileSelected, validationPassed, analysisSucceeded, analysisFailed } from '../state/actions.js';

// The single UI → core bridge (ADD §2, §4): drive the FSM through the pipeline
// and land the AnalysisResult in application state. The pipeline is monolithic
// and unchanged; this layer adapts to it.

// Yield one frame so ProcessingView paints before the heavy compute (ADD §9).
// requestAnimationFrame is throttled in hidden/background tabs, so race it with a
// timeout fallback to guarantee the flow always progresses.
const nextFrame = () =>
  new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(finish);
    setTimeout(finish, 30);
  });

export function useAnalysis() {
  const { dispatch } = useAppState();

  const runAnalysis = useCallback(
    async (file) => {
      dispatch(fileSelected({ name: file.name, size: file.size }));
      await nextFrame(); // paint "Checking your file…"
      dispatch(validationPassed());
      await nextFrame(); // paint "Analysing…" before compute begins

      try {
        const result = await runPipeline(file);
        if (result.success) {
          dispatch(analysisSucceeded(result.data));
        } else {
          dispatch(analysisFailed(result.error));
        }
      } catch (error) {
        // Expected failures are returned as Results; only a genuine bug reaches
        // here. Fail gracefully rather than leaving the UI stuck (PRD §17).
        console.error('Pipeline failed unexpectedly:', error);
        dispatch(
          analysisFailed({
            stage: 'pipeline',
            message: 'An unexpected error occurred while analysing your file.',
          }),
        );
      }
    },
    [dispatch],
  );

  return { runAnalysis };
}
