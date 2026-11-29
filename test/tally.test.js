import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createTally } from '../public/lib/tally.js';

describe('tally', () => {
  it('tracks status classes, servedBy counts, 429s, and lowest remaining', () => {
    const tally = createTally();
    tally.record({ status: 200, headers: { servedBy: 'stable', remaining: '10' }, error: null });
    tally.record({ status: 200, headers: { servedBy: 'canary', remaining: '8' }, error: null });
    tally.record({ status: 429, headers: { servedBy: 'stable', remaining: '0' }, error: null });
    tally.record({ status: 503, headers: { servedBy: 'stable', remaining: null }, error: null });
    tally.record({ status: null, headers: {}, error: 'network' });

    const snap = tally.snapshot();
    assert.equal(snap.total, 5);
    assert.equal(snap.byClass['2xx'], 2);
    assert.equal(snap.byClass['4xx'], 1);
    assert.equal(snap.byClass['5xx'], 1);
    assert.equal(snap.byClass.network, 1);
    assert.equal(snap.rateLimited, 1);
    assert.equal(snap.lowestRemaining, 0);
    assert.deepEqual(snap.byServedBy, { stable: 3, canary: 1 });

    tally.reset();
    assert.equal(tally.snapshot().total, 0);
    assert.equal(tally.snapshot().lowestRemaining, null);
  });
});
