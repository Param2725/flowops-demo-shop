import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { addItem, removeItem, setQuantity, toOrders, totalQuantity } from '../public/lib/cart.js';

describe('cart', () => {
  it('adds, updates, clamps quantities 1..100, and removes items', () => {
    let cart = [];
    cart = addItem(cart, 'Keyboard', 2);
    cart = addItem(cart, 'Keyboard', 3);
    assert.deepEqual(cart, [{ item: 'Keyboard', quantity: 5 }]);

    cart = addItem(cart, 'Monitor', 150);
    assert.deepEqual(cart, [
      { item: 'Keyboard', quantity: 5 },
      { item: 'Monitor', quantity: 100 }
    ]);

    cart = setQuantity(cart, 'Monitor', 0);
    assert.equal(cart[1].quantity, 1);

    cart = setQuantity(cart, 'Monitor', 999);
    assert.equal(cart[1].quantity, 100);

    assert.equal(totalQuantity(cart), 105);
    assert.deepEqual(toOrders(cart), [
      { item: 'Keyboard', quantity: 5 },
      { item: 'Monitor', quantity: 100 }
    ]);

    cart = removeItem(cart, 'Keyboard');
    assert.deepEqual(cart, [{ item: 'Monitor', quantity: 100 }]);
  });
});
