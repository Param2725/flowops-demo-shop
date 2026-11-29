import { normalizeBaseUrl, isValidRouteName } from './lib/gateway.js';
import { describeStatus, describeNetworkFailure } from './lib/describe.js';
import { createClient } from './lib/client.js';
import { addItem, removeItem, setQuantity, toOrders, totalQuantity } from './lib/cart.js';
import { runBurst } from './lib/burst.js';
import { createTally } from './lib/tally.js';
import { createHistory } from './lib/history.js';

const PRODUCTS = [
  { name: 'Keyboard', icon: '⌨️', price: '$49' },
  { name: 'Monitor', icon: '🖥️', price: '$229' },
  { name: 'USB cable', icon: '🔌', price: '$12' },
  { name: 'Mouse', icon: '🖱️', price: '$29' },
  { name: 'Headset', icon: '🎧', price: '$79' },
  { name: 'Webcam', icon: '📷', price: '$59' }
];

const TONE_ICONS = {
  ok: '✓',
  info: 'ℹ',
  warn: '⚠',
  danger: '✕',
  muted: '○'
};

const client = createClient();
const tally = createTally();
const history = createHistory(50);

let apiKey = '';
let cart = [];
let burstAbortController = null;
let pendingRequests = 0;
let wakingTimerId = null;

const gatewayUrlInput = document.getElementById('gateway-url');
const routeNameInput = document.getElementById('route-name');
const apiKeyInput = document.getElementById('api-key');
const toggleKeyBtn = document.getElementById('toggle-key-btn');
const connValidation = document.getElementById('conn-validation');
const connChip = document.getElementById('conn-chip');
const connForm = document.getElementById('conn-form');
const saveSettingsBtn = document.getElementById('save-settings-btn');
const forgetKeyBtn = document.getElementById('forget-key-btn');

const productGrid = document.getElementById('product-grid');
const cartCount = document.getElementById('cart-count');
const cartList = document.getElementById('cart-list');
const cartEmpty = document.getElementById('cart-empty');
const cartValidation = document.getElementById('cart-validation');
const placeOrderBtn = document.getElementById('place-order-btn');
const orderResults = document.getElementById('order-results');

const burstCountInput = document.getElementById('burst-count');
const burstStartBtn = document.getElementById('burst-start-btn');
const burstCancelBtn = document.getElementById('burst-cancel-btn');
const clearInspectorBtn = document.getElementById('clear-inspector-btn');

const wakingNotice = document.getElementById('waking-notice');
const networkDiagnostic = document.getElementById('network-diagnostic');
const lastChip = document.getElementById('last-chip');
const lastDuration = document.getElementById('last-duration');
const hdrServedBy = document.getElementById('hdr-served-by');
const hdrRatelimit = document.getElementById('hdr-ratelimit');
const hdrRetryAfter = document.getElementById('hdr-retry-after');
const hdrCorrelation = document.getElementById('hdr-correlation');
const lastBody = document.getElementById('last-body');

const tallyTotal = document.getElementById('tally-total');
const tallyClasses = document.getElementById('tally-classes');
const tally429 = document.getElementById('tally-429');
const tallyLowest = document.getElementById('tally-lowest');
const tallyServedBy = document.getElementById('tally-served-by');
const historyTbody = document.getElementById('history-tbody');

function setChip(chipEl, tone, text) {
  const icon = TONE_ICONS[tone] || TONE_ICONS.muted;
  chipEl.className = `chip chip-${tone}`;
  chipEl.replaceChildren();
  const iconSpan = document.createElement('span');
  iconSpan.setAttribute('aria-hidden', 'true');
  iconSpan.textContent = icon;
  const textSpan = document.createElement('span');
  textSpan.textContent = text;
  chipEl.append(iconSpan, textSpan);
}

function showConnError(msg) {
  if (!msg) {
    connValidation.hidden = true;
    connValidation.textContent = '';
  } else {
    connValidation.hidden = false;
    connValidation.textContent = msg;
  }
}

function readConnectionInputs() {
  let base;
  try {
    base = normalizeBaseUrl(gatewayUrlInput.value);
  } catch (err) {
    showConnError(err.message);
    return null;
  }

  const route = routeNameInput.value.trim();
  if (!isValidRouteName(route)) {
    showConnError('Route name must be 2-40 characters of lowercase letters, digits, and single hyphens.');
    return null;
  }

  showConnError('');
  return { base, route, key: apiKey };
}

function startSlowNoticeTimer() {
  pendingRequests += 1;
  if (pendingRequests === 1 && wakingTimerId === null) {
    wakingTimerId = window.setTimeout(() => {
      if (pendingRequests > 0) {
        wakingNotice.hidden = false;
      }
    }, 4000);
  }
}

function stopSlowNoticeTimer() {
  pendingRequests = Math.max(0, pendingRequests - 1);
  if (pendingRequests === 0) {
    if (wakingTimerId !== null) {
      window.clearTimeout(wakingTimerId);
      wakingTimerId = null;
    }
    wakingNotice.hidden = true;
  }
}

function formatBody(body) {
  if (body === null || body === undefined) {
    return '—';
  }
  if (typeof body === 'string') {
    return body || '—';
  }
  try {
    return JSON.stringify(body, null, 2);
  } catch {
    return String(body);
  }
}

function renderTally() {
  const snap = tally.snapshot();
  tallyTotal.textContent = String(snap.total);
  tallyClasses.textContent =
    `2xx: ${snap.byClass['2xx']}, 4xx: ${snap.byClass['4xx']}, ` +
    `5xx: ${snap.byClass['5xx']}, net: ${snap.byClass.network + snap.byClass.timeout}`;
  tally429.textContent = String(snap.rateLimited);
  tallyLowest.textContent = snap.lowestRemaining === null ? '—' : String(snap.lowestRemaining);

  const servedEntries = Object.entries(snap.byServedBy);
  if (servedEntries.length === 0) {
    tallyServedBy.textContent = '—';
  } else {
    tallyServedBy.textContent = servedEntries.map(([k, v]) => `${k}: ${v}`).join(', ');
  }
}

function renderHistory() {
  historyTbody.replaceChildren();
  for (const row of history.entries()) {
    const tr = document.createElement('tr');

    const cells = [
      row.time,
      row.method,
      row.path,
      row.error ? row.error : String(row.status ?? '—'),
      row.servedBy || '—',
      row.remaining ?? '—',
      `${row.durationMs} ms`
    ];

    for (const val of cells) {
      const td = document.createElement('td');
      td.textContent = String(val);
      tr.appendChild(td);
    }

    historyTbody.appendChild(tr);
  }
}

function renderLastResponse(result) {
  if (result.error === 'network') {
    networkDiagnostic.hidden = false;
    networkDiagnostic.textContent = describeNetworkFailure();
    setChip(lastChip, 'danger', 'Network / CORS error');
  } else if (result.error === 'timeout') {
    networkDiagnostic.hidden = true;
    setChip(lastChip, 'danger', 'Request timed out (30 s)');
  } else if (result.error === 'aborted') {
    networkDiagnostic.hidden = true;
    setChip(lastChip, 'muted', 'Cancelled');
  } else {
    networkDiagnostic.hidden = true;
    const desc = describeStatus(result.status);
    setChip(lastChip, desc.tone, desc.label);
  }

  lastDuration.textContent = `${result.durationMs} ms`;
  hdrServedBy.textContent = result.headers?.servedBy || '—';

  const rem = result.headers?.remaining;
  const lim = result.headers?.limit;
  if (rem !== null && rem !== undefined || lim !== null && lim !== undefined) {
    hdrRatelimit.textContent = `${rem ?? '—'} / ${lim ?? '—'}`;
  } else {
    hdrRatelimit.textContent = '—';
  }

  hdrRetryAfter.textContent = result.headers?.retryAfter || '—';
  hdrCorrelation.textContent = result.headers?.correlationId || '—';
  lastBody.textContent = formatBody(result.body);
}

async function sendGatewayRequest({ method = 'GET', path = '/', body, signal }) {
  const conn = readConnectionInputs();
  if (!conn) {
    return null;
  }

  startSlowNoticeTimer();
  try {
    const result = await client.request({
      base: conn.base,
      route: conn.route,
      key: conn.key,
      method,
      path,
      body,
      signal
    });

    if (result.error !== 'aborted') {
      tally.record(result);
      history.add({
        time: new Date().toLocaleTimeString(),
        method,
        path,
        status: result.status,
        servedBy: result.headers?.servedBy,
        remaining: result.headers?.remaining,
        durationMs: result.durationMs,
        error: result.error
      });
      renderLastResponse(result);
      renderTally();
      renderHistory();
    }

    return result;
  } finally {
    stopSlowNoticeTimer();
  }
}

function renderProducts() {
  productGrid.replaceChildren();
  for (const product of PRODUCTS) {
    const card = document.createElement('article');
    card.className = 'product-card';

    const top = document.createElement('div');
    const icon = document.createElement('div');
    icon.className = 'product-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = product.icon;

    const title = document.createElement('p');
    title.className = 'product-title';
    title.textContent = product.name;

    const price = document.createElement('p');
    price.className = 'product-price';
    price.textContent = product.price;

    top.append(icon, title, price);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-secondary';
    btn.textContent = 'Add to cart';
    btn.addEventListener('click', () => {
      cart = addItem(cart, product.name, 1);
      cartValidation.hidden = true;
      renderCart();
    });

    card.append(top, btn);
    productGrid.appendChild(card);
  }
}

function renderCart() {
  cartCount.textContent = String(totalQuantity(cart));
  cartList.replaceChildren();
  cartEmpty.hidden = cart.length > 0;
  placeOrderBtn.disabled = cart.length === 0;

  for (const line of cart) {
    const li = document.createElement('li');
    li.className = 'cart-item';

    const nameSpan = document.createElement('span');
    nameSpan.textContent = line.item;

    const controls = document.createElement('div');
    controls.className = 'cart-item-controls';

    const qtyInput = document.createElement('input');
    qtyInput.type = 'number';
    qtyInput.min = '1';
    qtyInput.max = '100';
    qtyInput.step = '1';
    qtyInput.value = String(line.quantity);
    qtyInput.className = 'cart-qty';
    qtyInput.setAttribute('aria-label', `Quantity for ${line.item}`);

    qtyInput.addEventListener('change', () => {
      const parsed = Number(qtyInput.value);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
        cartValidation.hidden = false;
        cartValidation.textContent = `Quantity for ${line.item} must be an integer between 1 and 100 (clamped).`;
      } else {
        cartValidation.hidden = true;
      }
      cart = setQuantity(cart, line.item, qtyInput.value);
      renderCart();
    });

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn btn-secondary';
    removeBtn.textContent = 'Remove';
    removeBtn.setAttribute('aria-label', `Remove ${line.item} from cart`);
    removeBtn.addEventListener('click', () => {
      cart = removeItem(cart, line.item);
      cartValidation.hidden = true;
      renderCart();
    });

    controls.append(qtyInput, removeBtn);
    li.append(nameSpan, controls);
    cartList.appendChild(li);
  }
}

apiKeyInput.addEventListener('input', () => {
  apiKey = apiKeyInput.value;
});

toggleKeyBtn.addEventListener('click', () => {
  const isPassword = apiKeyInput.type === 'password';
  apiKeyInput.type = isPassword ? 'text' : 'password';
  toggleKeyBtn.textContent = isPassword ? 'Hide' : 'Show';
  toggleKeyBtn.setAttribute('aria-pressed', String(isPassword));
  toggleKeyBtn.setAttribute('aria-label', isPassword ? 'Hide API key' : 'Show API key');
});

saveSettingsBtn.addEventListener('click', () => {
  const conn = readConnectionInputs();
  if (!conn) {
    return;
  }
  localStorage.setItem('flowops_gateway_url', conn.base);
  localStorage.setItem('flowops_route_name', conn.route);
  gatewayUrlInput.value = conn.base;
  routeNameInput.value = conn.route;
  setChip(connChip, 'info', 'Settings saved (key not saved)');
});

forgetKeyBtn.addEventListener('click', () => {
  apiKey = '';
  apiKeyInput.value = '';
  setChip(connChip, 'muted', 'Key forgotten');
});

connForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  setChip(connChip, 'info', 'Testing…');
  const result = await sendGatewayRequest({ method: 'GET', path: '/orders' });
  if (!result) {
    setChip(connChip, 'warn', 'Check connection settings');
    return;
  }
  if (result.error) {
    setChip(connChip, 'danger', result.error === 'timeout' ? 'Timed out' : 'Connection failed');
    return;
  }
  const desc = describeStatus(result.status);
  setChip(connChip, desc.tone, desc.label);
});

placeOrderBtn.addEventListener('click', async () => {
  const orders = toOrders(cart);
  if (orders.length === 0) {
    return;
  }
  placeOrderBtn.disabled = true;
  orderResults.replaceChildren();

  try {
    for (const order of orders) {
      const result = await sendGatewayRequest({
        method: 'POST',
        path: '/orders',
        body: order
      });
      if (!result) {
        break;
      }
      const row = document.createElement('div');
      row.className = 'order-result-row';

      const label = document.createElement('span');
      label.textContent = `${order.item} × ${order.quantity}`;

      const badge = document.createElement('span');
      if (result.error) {
        badge.className = 'chip chip-danger';
        badge.textContent = `✕ ${result.error}`;
      } else {
        const desc = describeStatus(result.status);
        badge.className = `chip chip-${desc.tone}`;
        badge.textContent = `${TONE_ICONS[desc.tone] || '○'} ${desc.label}`;
      }

      row.append(label, badge);
      orderResults.appendChild(row);
    }
  } finally {
    placeOrderBtn.disabled = cart.length === 0;
  }
});

document.querySelectorAll('.scenario-btn').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const kind = btn.getAttribute('data-scenario');
    if (kind === 'list') {
      await sendGatewayRequest({ method: 'GET', path: '/orders' });
    } else if (kind === 'order-1002') {
      await sendGatewayRequest({ method: 'GET', path: '/orders/1002' });
    } else if (kind === 'order-9999') {
      await sendGatewayRequest({ method: 'GET', path: '/orders/9999' });
    } else if (kind === 'slow') {
      await sendGatewayRequest({ method: 'GET', path: '/slow?ms=2000' });
    } else if (kind === 'fail-503') {
      await sendGatewayRequest({ method: 'GET', path: '/status/503' });
    }
  });
});

burstStartBtn.addEventListener('click', async () => {
  const conn = readConnectionInputs();
  if (!conn) {
    return;
  }
  const count = Math.max(1, Math.min(100, Number.parseInt(burstCountInput.value, 10) || 30));
  burstCountInput.value = String(count);

  burstAbortController = new AbortController();
  burstStartBtn.disabled = true;
  burstCancelBtn.disabled = false;

  try {
    await runBurst({
      count,
      concurrency: 5,
      signal: burstAbortController.signal,
      sendOne: (_idx, signal) => sendGatewayRequest({ method: 'GET', path: '/orders', signal })
    });
  } finally {
    burstAbortController = null;
    burstStartBtn.disabled = false;
    burstCancelBtn.disabled = true;
  }
});

burstCancelBtn.addEventListener('click', () => {
  if (burstAbortController) {
    burstAbortController.abort();
  }
});

clearInspectorBtn.addEventListener('click', () => {
  tally.reset();
  history.clear();
  networkDiagnostic.hidden = true;
  setChip(lastChip, 'muted', 'No requests yet');
  lastDuration.textContent = '';
  hdrServedBy.textContent = '—';
  hdrRatelimit.textContent = '—';
  hdrRetryAfter.textContent = '—';
  hdrCorrelation.textContent = '—';
  lastBody.textContent = '—';
  renderTally();
  renderHistory();
});

function init() {
  const savedUrl = localStorage.getItem('flowops_gateway_url');
  const savedRoute = localStorage.getItem('flowops_route_name');
  if (savedUrl) {
    gatewayUrlInput.value = savedUrl;
  }
  if (savedRoute) {
    routeNameInput.value = savedRoute;
  }
  renderProducts();
  renderCart();
  renderTally();
  renderHistory();
}

init();
