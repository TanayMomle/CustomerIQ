import { Actions } from './actions.js';

// The five application phases (ADD §4.1). The UI renders entirely from `phase`.
export const Phase = Object.freeze({
  IDLE: 'idle',
  VALIDATING: 'validating',
  PROCESSING: 'processing',
  READY: 'ready',
  ERROR: 'error',
});

export const initialState = Object.freeze({
  phase: Phase.IDLE,
  fileMeta: null,
  analysis: null,
  error: null,
});

// Pure finite-state-machine transition function. Actions that are illegal for
// the current phase are ignored, so impossible states cannot be reached.
// Every branch returns a new state object (immutable — ADD Decision 3).
export function reducer(state, action) {
  switch (action.type) {
    case Actions.FILE_SELECTED:
      if (state.phase !== Phase.IDLE && state.phase !== Phase.ERROR) return state;
      return { ...initialState, phase: Phase.VALIDATING, fileMeta: action.fileMeta ?? null };

    case Actions.VALIDATION_PASSED:
      if (state.phase !== Phase.VALIDATING) return state;
      return { ...state, phase: Phase.PROCESSING };

    case Actions.ANALYSIS_SUCCEEDED:
      if (state.phase !== Phase.PROCESSING) return state;
      return { ...state, phase: Phase.READY, analysis: action.analysis ?? null, error: null };

    case Actions.ANALYSIS_FAILED:
      if (state.phase !== Phase.PROCESSING) return state;
      return { ...state, phase: Phase.ERROR, error: action.error ?? null };

    case Actions.FAILED:
      if (state.phase !== Phase.VALIDATING) return state;
      return { ...state, phase: Phase.ERROR, error: action.error ?? null };

    case Actions.RESET:
      return { ...initialState };

    default:
      return state;
  }
}
