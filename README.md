# FlowOps Demo Shop

A standalone static web app that acts as an outside client of a **FlowOps API gateway**. It lets you (or a professor) see rate limiting (`429`), load balancing (`x-served-by`), retries/timeouts (`503`, `504`, `/slow`), and canary rollouts directly from a browser.

## Features

- Zero dependencies, zero build step, zero tracking.
- API key is kept only in memory (a JS variable and password input) — never saved to `localStorage`, `sessionStorage`, cookies, URLs, or logs.
- Only the Gateway URL and Route name are remembered in `localStorage` when you click **Save settings**.
- Live response inspector, tally (`2xx`/`4xx`/`5xx`, `x-served-by`, `429` count, lowest `x-ratelimit-remaining`), and bounded request history (newest 50).

## Run Locally

Requires Node.js 20+.

```bash
npm start
```

Open `http://localhost:5180` in your browser.

If port `5180` is blocked on Windows (`EACCES`), pick another port:

```bash
PORT=5190 npm start
```

Run checks and unit tests:

```bash
npm run check
```

## How to Use with a FlowOps Gateway

1. Enter your **Gateway URL** (for example `http://localhost:8173` or `https://your-gateway.onrender.com`).
2. Enter your **Route name** (for example `shop`, matching `^[a-z0-9]+(?:-[a-z0-9]+)*$`, 2-40 characters).
3. Paste your **API key** into the password field.
4. Click **Test connection** (`GET /orders`), add items to the cart and click **Place order** (`POST /orders`), or run any of the scenario buttons and burst test.

## CORS Note

Browsers enforce Cross-Origin Resource Sharing (CORS) on `fetch()` requests. The FlowOps gateway must allow browser preflight `OPTIONS` requests and return CORS headers on `/g/*` for this page's origin (including exposing `x-served-by`, `x-ratelimit-limit`, `x-ratelimit-remaining`, `retry-after`, and `x-correlation-id`).

Until `/g/*` CORS is enabled on the FlowOps gateway, browser requests will fail with a network/CORS diagnostic message. This is expected.

## Deploy on Cloudflare Pages

1. Push this repository to GitHub.
2. In Cloudflare Pages, create a **New project** from this repository.
3. Set **Framework preset** to `None`.
4. Leave **Build command** empty.
5. Set **Build output directory** to `public`.
6. Deploy, then add your new `https://<project>.pages.dev` origin to the FlowOps gateway's allowed CORS origins.
