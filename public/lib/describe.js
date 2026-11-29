const SPECIFIC_STATUSES = {
  401: { label: '401 Unauthorized — bad or missing API key', tone: 'danger' },
  404: { label: '404 Not Found — unknown route or resource', tone: 'warn' },
  429: { label: '429 Rate Limited — slow down (see Retry-After)', tone: 'warn' },
  502: { label: '502 Bad Gateway — upstream unreachable', tone: 'danger' },
  503: { label: '503 Service Unavailable — no usable upstream', tone: 'danger' },
  504: { label: '504 Gateway Timeout — upstream timed out', tone: 'danger' }
};

/**
 * Describe an HTTP status code in plain English with a semantic tone.
 */
export function describeStatus(status) {
  if (typeof status !== 'number' || !Number.isFinite(status)) {
    return { label: 'No status', tone: 'muted' };
  }
  if (SPECIFIC_STATUSES[status]) {
    return SPECIFIC_STATUSES[status];
  }
  if (status >= 200 && status < 300) {
    const text = status === 201 ? 'Created' : 'OK';
    return { label: `${status} ${text}`, tone: 'ok' };
  }
  if (status >= 300 && status < 400) {
    return { label: `${status} Redirect`, tone: 'info' };
  }
  if (status >= 400 && status < 500) {
    return { label: `${status} Client Error`, tone: 'warn' };
  }
  if (status >= 500 && status < 600) {
    return { label: `${status} Server Error`, tone: 'danger' };
  }
  return { label: `${status} Unknown`, tone: 'muted' };
}

/**
 * Return the required browser CORS / network failure diagnostic message.
 */
export function describeNetworkFailure() {
  return (
    "The browser could not read the gateway's answer. Check 1) the gateway URL is right and the " +
    'gateway is running or awake, 2) the route name exists, 3) the gateway allows this page\'s ' +
    'address (CORS). If this only happens in the browser but curl works, it is almost always CORS: ' +
    "the gateway must allow this page's origin."
  );
}
