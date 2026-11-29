# TODO For Me — Step-by-Step Guide

This guide walks through everything you need to do outside this repo to connect FlowOps Demo Shop to a real FlowOps gateway and deploy it.

---

## 1. What Is Done and What Is Not

**Done (in this repo):**
- Standalone static web app in `public/` (`index.html`, `styles.css`, `app.js`, `public/lib/*`, `favicon.svg`, `_headers`).
- Dependency-free Node static server (`serve.js`) with path-traversal protection.
- Quality check script (`scripts/check.js`) and full `node:test` unit test suite (`test/`).

**Not done yet (your steps below):**
- Creating the GitHub repository and pushing this code.
- Enabling CORS for `/g/*` in your separate FlowOps gateway repository.
- Creating an API key and a `"shop"` route in the FlowOps console.
- Deploying this repo to Cloudflare Pages.

---

## 2. Create the GitHub Repo and Push

1. Go to GitHub and click **New repository**.
2. Name it `flowops-demo-shop` (keep it empty — do **not** add a README, `.gitignore`, or license).
3. Click **Create repository**.
4. In Git Bash inside `D:\Projects\flowops-demo-shop`, run:
   ```bash
   git remote add origin https://github.com/<your-username>/flowops-demo-shop.git
   git branch -M main
   git push -u origin main
   ```
   *(See Section 9 first for running `npm run check` and committing.)*
5. **Expected result:** Your files appear on GitHub under `main`.

---

## 3. Get an API Key from the FlowOps Console

1. Open your FlowOps console in the browser and sign in.
2. Go to **API keys**.
3. Click **Create key**.
4. Pick a plan (choose a plan with a low rate limit if you want to trigger `429` easily during the burst test).
5. **Copy the key at once** — it is shown only once.
6. Paste it into the **API key** box in FlowOps Demo Shop. **Never commit your API key** to Git or paste it into any file.
7. **Expected result:** You have a working API key in your clipboard/shop input.

---

## 4. Create a Route Named `shop`

1. In the FlowOps console, go to **Routes**.
2. Click **Create route** (or **New route**).
3. Set the route name to `shop`.
4. Point its upstream to your demo service URL (the backend that serves `/orders`, `/slow`, `/status/:code`).
5. Save the route.
6. **Expected result:** The route `shop` appears as active in the FlowOps console.

---

## 5. The One Gateway Change Still Needed (NOT Implemented Yet)

Right now, the FlowOps gateway does **not** allow browser calls to `/g/*`. That change is **not** implemented here and must be added in your FlowOps gateway codebase:

1. Answer browser preflight `OPTIONS` requests on `/g/*` **before** API-key authentication runs (browsers never send `x-api-key` on preflight `OPTIONS`).
2. Allow origins from `CORS_ORIGIN` plus the Demo Shop's origin (for example `http://localhost:5180` for local testing and your `https://<project>.pages.dev` URL for production).
3. Allow request headers: `x-api-key`, `content-type`.
4. Allow methods: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`.
5. Expose response headers so browser JavaScript can read them:
   - `x-served-by`
   - `x-ratelimit-limit`
   - `x-ratelimit-remaining`
   - `retry-after`
   - `x-correlation-id`
6. **Expected result:** Once deployed to the gateway, clicking **Test connection** in FlowOps Demo Shop returns `200 OK` instead of the CORS diagnostic warning.

---

## 6. Deploy to Cloudflare Pages

1. Log in to the Cloudflare dashboard and go to **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git**.
2. Select your `flowops-demo-shop` repository.
3. Configure the build settings:
   - **Framework preset:** `None`
   - **Build command:** *(leave empty)*
   - **Build output directory:** `public`
4. Click **Save and Deploy**.
5. Copy your new site URL (for example `https://flowops-demo-shop.pages.dev`).
6. Add that exact origin to your FlowOps gateway's allowed CORS origins (`CORS_ORIGIN`).
7. **Expected result:** Opening the Cloudflare Pages URL shows the shop and connects to your gateway.

---

## 7. Screenshots for Your Report

Once the gateway CORS change is live, capture these screenshots from **What the gateway did**:
1. **Burst showing `429`:** Run **Burst of N requests** (30) and capture the **Live tally** showing `429 rate limited > 0` and `Lowest remaining: 0`.
2. **Served-by counts:** Show **Served by** counts (e.g. `stable: ..., canary: ...`) in the **Live tally** after a burst or canary rollout.
3. **A `404` passing through:** Click **Find unknown order 9999** and capture the **Last response** showing `404 Not Found` and the backend JSON body.

---

## 8. Troubleshooting

| Symptom | Likely Cause | Fix |
|---|---|---|
| Browser shows CORS / network diagnostic | Gateway `/g/*` CORS not enabled or origin missing | Apply Section 5 on the gateway and add the shop's exact origin |
| `401 Unauthorized` | Missing, wrong, or revoked API key | Create/copy a fresh key from FlowOps console and paste it in |
| `404` route not found | Route `shop` does not exist or name typo | Create route `shop` in FlowOps console and match the name |
| `429` triggers too quickly | API key plan limit is very small | Expected during burst; switch to a higher plan if testing normal flow |
| Git Bash rewrites `/orders` or `/g/...` | MSYS path conversion in Git Bash | Prefix commands with `MSYS_NO_PATHCONV=1` (e.g. `MSYS_NO_PATHCONV=1 curl ...`) |
| `EACCES` on port `5180` on Windows | Windows Hyper-V / excluded port range | Start with another port: `PORT=5190 npm start` |

---

## 9. Git Steps for You

Run these in Git Bash from `D:\Projects\flowops-demo-shop`:

```bash
git status
npm run check
git add .
git commit -m "feat: initial FlowOps Demo Shop standalone client"
git push -u origin main
```
