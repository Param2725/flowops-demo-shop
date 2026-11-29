import { buildUrl } from './gateway.js';
import { summarizeHeaders } from './headers.js';

function combineSignals(timeoutMs, externalSignal) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!externalSignal) {
    return { signal: timeoutSignal, timeoutSignal };
  }
  if (typeof AbortSignal.any === 'function') {
    return { signal: AbortSignal.any([timeoutSignal, externalSignal]), timeoutSignal };
  }
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  timeoutSignal.addEventListener('abort', onAbort, { once: true });
  externalSignal.addEventListener('abort', onAbort, { once: true });
  return { signal: controller.signal, timeoutSignal };
}

/**
 * Create a FlowOps gateway HTTP client with injectable fetch, timeout, and clock.
 */
export function createClient({ fetchImpl = globalThis.fetch, timeoutMs = 30000, now = () => Date.now() } = {}) {
  async function request({ base, route, key, method = 'GET', path = '/', body, signal: externalSignal }) {
    const start = now();
    let url;
    try {
      url = buildUrl(base, route, path);
    } catch (err) {
      return {
        ok: false,
        status: null,
        durationMs: Math.max(0, now() - start),
        headers: summarizeHeaders(null),
        body: { error: { code: 'INVALID_INPUT', message: err.message } },
        error: 'invalid'
      };
    }

    const reqHeaders = {};
    if (typeof key === 'string' && key.length > 0) {
      reqHeaders['x-api-key'] = key;
    }

    const init = {
      method,
      headers: reqHeaders
    };

    if (body !== undefined && body !== null) {
      reqHeaders['Content-Type'] = 'application/json';
      init.body = typeof body === 'string' ? body : JSON.stringify(body);
    }

    const { signal, timeoutSignal } = combineSignals(timeoutMs, externalSignal);
    init.signal = signal;

    try {
      const response = await fetchImpl(url, init);
      const durationMs = Math.max(0, now() - start);
      const headers = summarizeHeaders(response.headers);
      let parsedBody = null;
      const text = await response.text();
      if (text) {
        try {
          parsedBody = JSON.parse(text);
        } catch {
          parsedBody = text;
        }
      }
      return {
        ok: response.ok,
        status: response.status,
        durationMs,
        headers,
        body: parsedBody,
        error: null
      };
    } catch (err) {
      const durationMs = Math.max(0, now() - start);
      const isTimeout =
        timeoutSignal.aborted ||
        (err && (err.name === 'TimeoutError' || err.code === 'ABORT_ERR' && timeoutSignal.aborted));
      const isAborted = !isTimeout && externalSignal?.aborted;
      return {
        ok: false,
        status: null,
        durationMs,
        headers: summarizeHeaders(null),
        body: null,
        error: isTimeout ? 'timeout' : isAborted ? 'aborted' : 'network'
      };
    }
  }

  return { request };
}
