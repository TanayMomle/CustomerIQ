// The single UI → core bridge (ADD §2, §4). It will transition the FSM, run the
// pipeline off the render path, and dispatch success/failure. Wired to the
// pipeline in the implementation phase; the interface is fixed here.

/**
 * @returns {{ runAnalysis: (file: File) => Promise<void> }}
 */
export function useAnalysis() {
  async function runAnalysis() {
    throw new Error('useAnalysis.runAnalysis: not implemented');
  }

  return { runAnalysis };
}
