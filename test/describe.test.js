import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { describeStatus, describeNetworkFailure } from '../public/lib/describe.js';

describe('describe', () => {
  it('describes specific gateway statuses', () => {
    assert.equal(describeStatus(200).tone, 'ok');
    assert.equal(describeStatus(201).tone, 'ok');
    assert.equal(describeStatus(401).tone, 'danger');
    assert.equal(describeStatus(404).tone, 'warn');
    assert.equal(describeStatus(429).tone, 'warn');
    assert.equal(describeStatus(502).tone, 'danger');
    assert.equal(describeStatus(503).tone, 'danger');
    assert.equal(describeStatus(504).tone, 'danger');
    assert.equal(describeStatus(null).tone, 'muted');
  });

  it('returns the required network/CORS diagnostic message', () => {
    const msg = describeNetworkFailure();
    assert.match(msg, /CORS/);
    assert.match(msg, /gateway URL is right/);
    assert.match(msg, /route name exists/);
  });
});
