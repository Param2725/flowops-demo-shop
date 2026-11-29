function clampInt(value, min, max, fallback) {
  const num = Number.parseInt(String(value), 10);
  if (!Number.isFinite(num)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, num));
}

/**
 * Run up to `count` (max 100) requests with at most `concurrency` (max 10) in flight.
 * Supports cancellation via AbortSignal.
 */
export async function runBurst({ count, concurrency = 5, sendOne, onProgress, signal }) {
  const total = clampInt(count, 0, 100, 0);
  if (total <= 0) {
    return [];
  }
  const limit = clampInt(concurrency, 1, 10, 5);
  const results = new Array(total);
  let nextIndex = 0;
  let completed = 0;

  async function worker() {
    while (true) {
      if (signal?.aborted) {
        return;
      }
      const index = nextIndex;
      if (index >= total) {
        return;
      }
      nextIndex += 1;

      const result = await sendOne(index, signal);
      results[index] = result;
      completed += 1;
      if (typeof onProgress === 'function') {
        onProgress({ completed, total, result, index });
      }
    }
  }

  const workerCount = Math.min(limit, total);
  const workers = [];
  for (let i = 0; i < workerCount; i += 1) {
    workers.push(worker());
  }
  await Promise.all(workers);

  return results.filter((r) => r !== undefined);
}
