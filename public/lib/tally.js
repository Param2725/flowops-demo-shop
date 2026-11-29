/**
 * Create a live tally of gateway responses: status classes, x-served-by counts,
 * 429 rate-limited count, and lowest x-ratelimit-remaining seen.
 */
export function createTally() {
  let state = makeEmpty();

  function makeEmpty() {
    return {
      total: 0,
      byClass: { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0, network: 0, timeout: 0, other: 0 },
      byServedBy: {},
      rateLimited: 0,
      lowestRemaining: null
    };
  }

  function record({ status, headers, error }) {
    state.total += 1;

    if (error === 'network') {
      state.byClass.network += 1;
    } else if (error === 'timeout') {
      state.byClass.timeout += 1;
    } else if (typeof status === 'number') {
      if (status >= 200 && status < 300) {
        state.byClass['2xx'] += 1;
      } else if (status >= 300 && status < 400) {
        state.byClass['3xx'] += 1;
      } else if (status >= 400 && status < 500) {
        state.byClass['4xx'] += 1;
      } else if (status >= 500 && status < 600) {
        state.byClass['5xx'] += 1;
      } else {
        state.byClass.other += 1;
      }

      if (status === 429) {
        state.rateLimited += 1;
      }

      const servedBy = headers?.servedBy || 'unknown';
      state.byServedBy[servedBy] = (state.byServedBy[servedBy] || 0) + 1;
    } else {
      state.byClass.other += 1;
    }

    if (headers && headers.remaining !== null && headers.remaining !== undefined) {
      const rem = Number.parseInt(String(headers.remaining), 10);
      if (Number.isFinite(rem)) {
        if (state.lowestRemaining === null || rem < state.lowestRemaining) {
          state.lowestRemaining = rem;
        }
      }
    }
  }

  function snapshot() {
    return {
      total: state.total,
      byClass: { ...state.byClass },
      byServedBy: { ...state.byServedBy },
      rateLimited: state.rateLimited,
      lowestRemaining: state.lowestRemaining
    };
  }

  function reset() {
    state = makeEmpty();
  }

  return { record, snapshot, reset };
}
