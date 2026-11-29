import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeBaseUrl, isValidRouteName, buildUrl } from '../public/lib/gateway.js';

describe('gateway', () => {
  it('normalizes valid http and https URLs and strips path/query/hash/trailing slash', () => {
    assert.equal(normalizeBaseUrl('  http://localhost:8173/  '), 'http://localhost:8173');
    assert.equal(
      normalizeBaseUrl('https://x.onrender.com/some/path?a=1#frag'),
      'https://x.onrender.com'
    );
  });

  it('rejects empty, non-http(s), and credentialed URLs', () => {
    assert.throws(() => normalizeBaseUrl(''));
    assert.throws(() => normalizeBaseUrl('   '));
    assert.throws(() => normalizeBaseUrl('ftp://example.com'));
    assert.throws(() => normalizeBaseUrl('https://user:pass@example.com'));
    assert.throws(() => normalizeBaseUrl('https://user@example.com'));
    assert.throws(() => normalizeBaseUrl('not-a-url'));
  });

  it('validates route names', () => {
    assert.equal(isValidRouteName('shop'), true);
    assert.equal(isValidRouteName('ab'), true);
    assert.equal(isValidRouteName('my-demo-route-1'), true);
    assert.equal(isValidRouteName('a'.repeat(40)), true);

    assert.equal(isValidRouteName(''), false);
    assert.equal(isValidRouteName('a'), false);
    assert.equal(isValidRouteName('a'.repeat(41)), false);
    assert.equal(isValidRouteName('Shop'), false);
    assert.equal(isValidRouteName('-shop'), false);
    assert.equal(isValidRouteName('shop-'), false);
    assert.equal(isValidRouteName('my--shop'), false);
    assert.equal(isValidRouteName('my_shop'), false);
  });

  it('builds gateway URLs', () => {
    assert.equal(
      buildUrl('http://localhost:8173/', 'shop', '/orders'),
      'http://localhost:8173/g/shop/orders'
    );
    assert.equal(
      buildUrl('https://x.onrender.com', 'demo-1', 'slow?ms=2000'),
      'https://x.onrender.com/g/demo-1/slow?ms=2000'
    );
    assert.throws(() => buildUrl('https://x.onrender.com', 'BAD', '/orders'));
  });
});
