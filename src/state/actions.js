// FSM events (ADD §4.1). One action type per legal transition trigger.
export const Actions = Object.freeze({
  FILE_SELECTED: 'FILE_SELECTED',
  VALIDATION_PASSED: 'VALIDATION_PASSED',
  ANALYSIS_SUCCEEDED: 'ANALYSIS_SUCCEEDED',
  ANALYSIS_FAILED: 'ANALYSIS_FAILED',
  FAILED: 'FAILED',
  RESET: 'RESET',
});

// Action creators — thin, carrying plain data payloads only.
export const fileSelected = (fileMeta) => ({ type: Actions.FILE_SELECTED, fileMeta });
export const validationPassed = () => ({ type: Actions.VALIDATION_PASSED });
export const analysisSucceeded = (analysis) => ({ type: Actions.ANALYSIS_SUCCEEDED, analysis });
export const analysisFailed = (error) => ({ type: Actions.ANALYSIS_FAILED, error });
export const failed = (error) => ({ type: Actions.FAILED, error });
export const reset = () => ({ type: Actions.RESET });
