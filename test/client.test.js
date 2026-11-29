import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '../public/lib/client.js';

describe('client', () => {
  it('sends x-api-key and omits Content-Type on GET without body', async () => {
    let capturedUrl;
    let capturedInit;
    let tick = 1000;

    const client = createClient({
      now: () => {
        tick += 25;
        return tick;
      },
      fetchImpl: async (url, init) => {
        capturedUrl = url;
        capturedInit = init;
        return new Response(JSON.stringify({ orders: [] }), {
          status: 200,
          headers: { 'x-served-by': 'stable', 'x-ratelimit-remaining': '9' }
        });
      }
    });

    const res = await client.request({
      base: 'http://localhost:8173',
      route: 'shop',
      key: 'secret-key-123',
      method: 'GET',
      path: '/orders'
    });

    assert.equal(capturedUrl, 'http://localhost:8173/g/shop/orders');
    assert.equal(capturedInit.headers['x-api-key'], 'secret-key-123');
    assert.equal(capturedInit.headers['Content-Type'], undefined);
    assert.equal(res.ok, true);
    assert.equal(res.status, 200);
    assert.equal(res.durationMs, 25);
    assert.equal(res.headers.servedBy, 'stable');
    assert.deepEqual(res.body, { orders: [] });
    assert.equal(res.error, null);
    assert.equal(JSON.stringify(res).includes('secret-key-123'), false);
  });

  it('sets Content-Type application/json when body is present', async () => {
    let capturedInit;
    const client = createClient({
      fetchImpl: async (_url, init) => {
        capturedInit = init;
        return new Response(JSON.stringify({ ok: true }), { status: 201 });
      }
    });

    const res = await client.request({
      base: 'http://localhost:8173',
      route: 'shop',
      key: 'k',
      method: 'POST',
      path: '/orders',
      body: { item: 'Keyboard', quantity: 2 }
    });

    assert.equal(capturedInit.headers['Content-Type'], 'application/json');
    assert.equal(capturedInit.body, JSON.stringify({ item: 'Keyboard', quantity: 2 }));
    assert.equal(res.status, 201);
  });

  it('returns network error without throwing', async () => {
    const client = createClient({
      fetchImpl: async () => {
        throw new TypeError('Failed to fetch');
      }
    });

    const res = await client.request({
      base: 'http://localhost:8173',
      route: 'shop',
      key: 'k',
      path: '/orders'
    });

    assert.equal(res.ok, false);
    assert.equal(res.status, null);
    assert.equal(res.error, 'network');
  });

  it('returns timeout error without throwing', async () => {
    const client = createClient({
      timeoutMs: 10,
      fetchImpl: async () => {
        const err = new Error('Timed out');
        err.name = 'TimeoutError';
        throw err;
      }
    });

    const res = await client.request({
      base: 'http://localhost:8173',
      route: 'shop',
      key: 'k',
      path: '/slow?ms=5000'
    });

    assert.equal(res.ok, false);
    assert.equal(res.status, null);
    assert.equal(res.error, 'timeout');
  });
});
