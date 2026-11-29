const ROUTE_NAME_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Normalize a gateway base URL: trim, require http/https, reject credentials,
 * and strip any trailing slashes, path, query, or hash.
 */
export function normalizeBaseUrl(text) {
  if (typeof text !== 'string') {
    throw new Error('Gateway URL must be a string.');
  }
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('Gateway URL is required.');
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Gateway URL is not a valid URL.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Gateway URL must use http:// or https://.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('Gateway URL must not contain credentials.');
  }

  return parsed.origin;
}

/**
 * Validate a FlowOps route name: lowercase alphanumeric segments separated by single hyphens, 2..40 chars.
 */
export function isValidRouteName(text) {
  if (typeof text !== 'string') {
    return false;
  }
  return text.length >= 2 && text.length <= 40 && ROUTE_NAME_REGEX.test(text);
}

/**
 * Build a full gateway request URL: {base}/g/{route}{path}
 */
export function buildUrl(base, route, path) {
  const normalizedBase = normalizeBaseUrl(base);
  if (!isValidRouteName(route)) {
    throw new Error('Route name must be 2-40 characters of lowercase letters, digits, and hyphens.');
  }
  const cleanPath = typeof path === 'string' ? path.trim() : '';
  const normalizedPath = cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`;
  return `${normalizedBase}/g/${route}${normalizedPath}`;
}
