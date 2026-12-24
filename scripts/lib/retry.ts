/** Waits before the second, third and fourth try of a download. */
const DOWNLOAD_DELAYS_MS = [2_000, 8_000, 20_000];

/**
 * Runs a download again after a fault, so one short network break does not fail a whole
 * deployment. The last fault is thrown, so a download that never works still stops the build.
 */
export async function withRetry<T>(
  label: string,
  run: () => Promise<T>,
  delaysMs: readonly number[] = DOWNLOAD_DELAYS_MS,
): Promise<T> {
  for (const [index, delay] of delaysMs.entries()) {
    try {
      return await run();
    } catch (error) {
      console.warn(
        `${label}: try ${index + 1} failed (${(error as Error).message}), next try in ${delay / 1000} s`,
      );
      await new Promise((done) => setTimeout(done, delay));
    }
  }
  return run();
}
