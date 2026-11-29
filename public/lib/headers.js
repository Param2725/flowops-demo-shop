function readHeader(headers, name) {
  if (!headers) {
    return null;
  }
  if (typeof headers.get === 'function') {
    const val = headers.get(name);
    return val !== null && val !== '' ? val : null;
  }
  if (typeof headers === 'object') {
    const target = name.toLowerCase();
    for (const [k, v] of Object.entries(headers)) {
      if (k.toLowerCase() === target && v !== undefined && v !== null && String(v) !== '') {
        return String(v);
      }
    }
  }
  return null;
}

/**
 * Extract relevant FlowOps gateway response headers, returning null for missing values.
 */
export function summarizeHeaders(headers) {
  return {
    servedBy: readHeader(headers, 'x-served-by'),
    limit: readHeader(headers, 'x-ratelimit-limit'),
    remaining: readHeader(headers, 'x-ratelimit-remaining'),
    retryAfter: readHeader(headers, 'retry-after'),
    correlationId: readHeader(headers, 'x-correlation-id')
  };
}
