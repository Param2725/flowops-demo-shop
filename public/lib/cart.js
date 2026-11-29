const MIN_QTY = 1;
const MAX_QTY = 100;

export function clampQuantity(value) {
  const num = Number.parseInt(String(value), 10);
  if (!Number.isFinite(num) || num < MIN_QTY) {
    return MIN_QTY;
  }
  if (num > MAX_QTY) {
    return MAX_QTY;
  }
  return num;
}

/**
 * Add an item to the cart or increase its quantity (clamped 1..100).
 */
export function addItem(cart, itemName, quantity = 1) {
  const name = String(itemName).trim();
  if (!name) {
    return [...cart];
  }
  const qtyToAdd = clampQuantity(quantity);
  const existing = cart.find((line) => line.item === name);
  if (existing) {
    return cart.map((line) =>
      line.item === name
        ? { item: line.item, quantity: clampQuantity(line.quantity + qtyToAdd) }
        : { ...line }
    );
  }
  return [...cart.map((line) => ({ ...line })), { item: name, quantity: qtyToAdd }];
}

/**
 * Remove an item from the cart by name.
 */
export function removeItem(cart, itemName) {
  return cart.filter((line) => line.item !== itemName).map((line) => ({ ...line }));
}

/**
 * Set an item's quantity in the cart (integer clamped 1..100).
 */
export function setQuantity(cart, itemName, quantity) {
  const clamped = clampQuantity(quantity);
  return cart.map((line) =>
    line.item === itemName ? { item: line.item, quantity: clamped } : { ...line }
  );
}

/**
 * Convert cart lines to POST /orders payloads ({ item, quantity }).
 */
export function toOrders(cart) {
  return cart.map((line) => ({
    item: line.item,
    quantity: clampQuantity(line.quantity)
  }));
}

/**
 * Return the total quantity of all items in the cart.
 */
export function totalQuantity(cart) {
  return cart.reduce((sum, line) => sum + clampQuantity(line.quantity), 0);
}
