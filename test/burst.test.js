import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runBurst } from '../public/lib/burst.js';

describe('burst', () => {
  it('enforces max count 100 and max concurrency 10', async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    let calls = 0;

    const results = await runBurst({
      count: 150,
      concurrency: 25,
      sendOne: async (idx) => {
        calls += 1;
        inFlight += 1;
        if (inFlight > maxInFlight) {
          maxInFlight = inFlight;
        }
        await Promise.resolve();
        inFlight -= 1;
        return idx;
      }
    });

    assert.equal(calls, 100);
    assert.equal(results.length, 100);
    assert.ok(maxInFlight <= 10, `expected maxInFlight <= 10, got ${maxInFlight}`);
  });

  it('supports cancellation via AbortSignal', async () => {
    const controller = new AbortController();
    let calls = 0;

    const results = await runBurst({
      count: 20,
      concurrency: 2,
      signal: controller.signal,
      sendOne: async (idx) => {
        calls += 1;
        if (calls >= 3) {
          controller.abort();
        }
        await Promise.resolve();
        return idx;
      }
    });

    assert.ok(results.length < 20);
  });
});
