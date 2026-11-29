/**
 * Create a bounded request history log (newest first, max 50 entries by default).
 */
export function createHistory(maxEntries = 50) {
  const limit = Math.max(1, maxEntries);
  let items = [];

  function add(entry) {
    items = [
      {
        time: entry.time,
        method: entry.method,
        path: entry.path,
        status: entry.status ?? null,
        servedBy: entry.servedBy ?? null,
        remaining: entry.remaining ?? null,
        durationMs: entry.durationMs ?? 0,
        error: entry.error ?? null
      },
      ...items
    ].slice(0, limit);
  }

  function entries() {
    return items.map((item) => ({ ...item }));
  }

  function clear() {
    items = [];
  }

  return { add, entries, clear };
}
