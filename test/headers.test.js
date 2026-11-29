import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { summarizeHeaders } from '../public/lib/headers.js';

describe('headers', () => {
  it('extracts all gateway headers from a Headers instance', () => {
    const h = new Headers({
      'x-served-by': 'canary',
      'x-ratelimit-limit': '20',
      'x-ratelimit-remaining': '19',
      'retry-after': '5',
      'x-correlation-id': 'abc-123'
    });
    assert.deepEqual(summarizeHeaders(h), {
      servedBy: 'canary',
      limit: '20',
      remaining: '19',
      retryAfter: '5',
      correlationId: 'abc-123'
    });
  });

  it('returns null for missing headers and never throws on null/undefined', () => {
    assert.deepEqual(summarizeHeaders(new Headers()), {
      servedBy: null,
      limit: null,
      remaining: null,
      retryAfter: null,
      correlationId: null
    });
    assert.deepEqual(summarizeHeaders(null), {
      servedBy: null,
      limit: null,
      remaining: null,
      retryAfter: null,
      correlationId: null
    });
    assert.deepEqual(summarizeHeaders({ 'X-Served-By': 'stable' }), {
      servedBy: 'stable',
      limit: null,
      remaining: null,
      retryAfter: null,
      correlationId: null
    });
  });
});
