import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHistory } from '../public/lib/history.js';

describe('history', () => {
  it('keeps newest entries first and bounds at 50', () => {
    const history = createHistory(50);
    for (let i = 1; i <= 60; i += 1) {
      history.add({
        time: `t${i}`,
        method: 'GET',
        path: `/orders/${i}`,
        status: 200,
        servedBy: 'stable',
        remaining: '10',
        durationMs: i
      });
    }

    const entries = history.entries();
    assert.equal(entries.length, 50);
    assert.equal(entries[0].path, '/orders/60');
    assert.equal(entries[49].path, '/orders/11');

    history.clear();
    assert.equal(history.entries().length, 0);
  });
});
