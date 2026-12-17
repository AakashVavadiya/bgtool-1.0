# bg.tools SEO Remediation — Deployment & Verification Notes

Target production site: **https://bg.tools**  
Branch: `main`  
VPS directory: `/var/www/bgtool`  
PM2 web process: `bgtool-web`

---

## 1. Pre-Deploy: Push Branch, Open PR, and Merge

```bash
# From your local repo on branch seo-remediation
git push -u origin seo-remediation
```

1. Open a Pull Request from `seo-remediation` into `main` on `AakashVavadiya/bgtool-1.0`.
2. Confirm GitHub Actions CI (`CI & Security Validation`) passes:
   - `npx tsc --noEmit`
   - `npx tsx scripts/test_security_suite.ts`
   - `npm run build` (runs `prebuild` static SEO check + Vite client/SSR build + `postbuild` sitemap & `/llms.txt` generation)
   - `npm run seo:check` (validates `DISABLE_IP_TOOL_LIMIT_FOR_TESTING === false`, `robots.txt`, `sitemap.xml`, metadata, banned claims, JSON-LD across all 262 routes, HTML completeness, heading order, 13,500+ internal links, and image `alt` attributes)
3. Merge the PR into `main`.

---

## 2. Important Note on `deployment/ecosystem.config.cjs` (PM2)

> **Do not blindly run `pm2 start deployment/ecosystem.config.cjs` without verifying first.**

Per Phase 0 Discovery and Owner Addendum item 6, `deployment/ecosystem.config.cjs` was **intentionally left untouched**:
- `deployment/ecosystem.config.cjs` currently specifies `script: "node_modules/@tanstack/react-start/bin/start.js"`, which does **not** exist in `@tanstack/react-start@1.168.32` (Vite builds `dist/server/server.js` + `dist/client/`).
- Before restarting on the VPS, inspect how `bgtool-web` is actually launched right now:

```bash
pm2 describe bgtool-web
```

Record the active `script path` / `exec cwd` / `args` shown by `pm2 describe bgtool-web`. Using `pm2 restart bgtool-web` preserves the live PM2 process configuration.

---

## 3. Two-Step VPS Deployment (`/var/www/bgtool`)

### Deploy A (Now — Everything Except Gated Hub & Legacy Use-Case 301s)
Deploys all content batches, 5 category hubs (`/tools/ai`, `/tools/image`, `/tools/pdf`, `/tools/convert`, `/tools/developer`), 4-level breadcrumbs, footer links, 6 `/remove-background/*` use-case pages, hardened `robots.txt` (with `/login` crawlable), `sitemap.xml` (`269` URLs including `/download`), `/login` `noindex` + `X-Robots-Tag`, and always-on 301s (`www` → apex, `http` → `https`, trailing-slash, `/auth` → `/login`, `/tools/publisher-to-pdf` → `/tools/pub-to-pdf`, `/tools/create-electronic-invoice` → `/tools/pdf-invoice-to-einvoice`), while keeping `/image-tools`, `/pdf-tools`, `/use-cases/white-background`, `/use-cases/product-photos`, and `/use-cases/profile-photos` gated at `HTTP 200` via `DISABLE_PAGE_301S=true`:

```bash
cd /var/www/bgtool

# Verify current PM2 process config before pulling
pm2 describe bgtool-web

# Pull main branch
git pull origin main

# Install exact dependencies & build production client + SSR server + sitemaps + robots.txt
npm ci
npm run build
npm run seo:check

# Start Deploy A with /image-tools, /pdf-tools, and legacy /use-cases/* 301s gated at 200
DISABLE_PAGE_301S=true pm2 restart bgtool-web --update-env

# Confirm process health
pm2 status
pm2 logs bgtool-web --lines 40 --nostream
```

Verify Deploy A live before proceeding:
```bash
# 5 www -> apex 301 checks
curl -sI https://www.bg.tools/
curl -sI https://www.bg.tools/tools/remove-background
curl -sI https://www.bg.tools/pricing
curl -sI https://www.bg.tools/news/remove-background
curl -sI "https://www.bg.tools/login?redirect=%2Faccount"

# /login direct 200 + X-Robots-Tag + meta robots
curl -sI https://bg.tools/login
curl -sI "https://bg.tools/login?redirect=%2Faccount"
curl -s https://bg.tools/login | grep -i 'name="robots"'

# /download indexed + in sitemap
curl -s https://bg.tools/download | grep -i 'name="robots"'
curl -s https://bg.tools/sitemap-pages.xml | grep '/download'

# 5 category hubs all HTTP 200
for p in /tools/ai /tools/image /tools/pdf /tools/convert /tools/developer; do
  echo "$p -> $(curl -s -o /dev/null -w '%{http_code}' https://bg.tools$p)"
done
```

### Deploy A.2 (Content-Only Update — `DISABLE_PAGE_301S=true` Stays True)
Pushes Batches 6–8 (**122 / 122 approved tools**), the 7th use-case page (`/remove-background/profile-photos`, now `270` sitemap URLs), aligned `RC4-128` visual badges, and Deploy A/B redirect gating tests while keeping **`DISABLE_PAGE_301S=true`** (so `/image-tools`, `/pdf-tools`, `/use-cases/white-background`, `/use-cases/product-photos`, and `/use-cases/profile-photos` stay `200` and do NOT fire 301s yet):

```bash
cd /var/www/bgtool
git pull origin main
npm ci
npm run build
npm run seo:check
DISABLE_PAGE_301S=true pm2 restart bgtool-web --update-env
pm2 status
```

### Deploy B (3 to 7 Days After Deploy A.1/A.2 — Activate Gated 301s Only, Flag `false`)
Once Google has crawled the 5 new hubs and `/remove-background/profile-photos` as `200` in the sitemap, flip **`DISABLE_PAGE_301S=false`** to activate ONLY the gated 301s (`/image-tools` → `/tools/image`, `/pdf-tools` → `/tools/pdf`, `/use-cases/white-background` → `/remove-background/white-background`, `/use-cases/product-photos` → `/remove-background/product-photos`, `/use-cases/profile-photos` → `/remove-background/profile-photos`) in Node — **Deploy B needs NO nginx change**:

```bash
cd /var/www/bgtool
DISABLE_PAGE_301S=false pm2 restart bgtool-web --update-env
```
*(Always-on 301s — `/tools/publisher-to-pdf` → `/tools/pub-to-pdf`, `/tools/create-electronic-invoice` → `/tools/pdf-invoice-to-einvoice`, `/auth` → `/login`, `www` → apex, `http` → `https`, trailing-slash — are active in both Deploy A and Deploy B and are verified by `scripts/test-redirects.ts`.)*

*(Phase 5(b) `/news` → `/guides` is prepared separately on local branch `phase-5b-news-to-guides` — do NOT merge or deploy until at least 2 weeks after Deploy B.)*

---

## 4. Nginx Reverse Proxy Reference (`deployment/nginx-security.conf`)

> **WARNING — REFERENCE ONLY, NEVER COPY WHOLE.**  
> Do **not** overwrite `/etc/nginx/sites-available/bg.tools` with `deployment/nginx-security.conf`.  
> The live `/etc/nginx/sites-available/bg.tools` file contains real Certbot/Let's Encrypt SSL certificate paths and working upstream rules, whereas `deployment/nginx-security.conf` has SSL cert paths commented out, uses different `limit_req` rate-limit zones, and includes an `admin.bg.tools` server block. **Deploy B needs no nginx change** — `src/server.ts` handles all redirects and headers cleanly at the Node layer.

If you later choose to adopt individual nginx optimizations one at a time in `/etc/nginx/sites-available/bg.tools` (always back up first and verify with `sudo nginx -t && sudo systemctl reload nginx`), review each change and its risk below:

| Optimization (from `deployment/nginx-security.conf`) | Benefit | Risk if misconfigured |
|---|---|---|
| **`Cache-Control: public, max-age=31536000, immutable` on `location ^~ /assets/` and `location ^~ /fonts/`** | Long-lived browser/CDN caching for Vite hashed bundles and self-hosted webfonts (improves repeat LCP/CWV). | **Low** — safe as long as it is scoped strictly to `/assets/` and `/fonts/` (never `/`, `/robots.txt`, or `/sitemap.xml`, which would cache stale HTML/sitemaps). |
| **`gzip on; gzip_comp_level 6;` (plus optional `brotli` if `ngx_brotli` is installed)** | Compresses SSR HTML, CSS, JS, JSON, XML, and SVG (~70% smaller transfers). | **Low** — `nginx -t` will fail if `brotli` is enabled without the `ngx_brotli` module installed; `gzip` is built in. |
| **Security headers (`Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`)** | Enforces security headers even on static files or 4xx/5xx responses served before Node. | **Low–Medium** — adding `add_header` inside a nested `location` block drops parent `server`-level `add_header` directives in nginx unless repeated; also verify `includeSubDomains; preload` on HSTS only if every subdomain (`admin.bg.tools`, etc.) has valid HTTPS. |
| **`client_max_body_size 60M;`** | Matches the 30 MB image/PDF upload limit plus multipart/Base64 overhead so large uploads don't hit nginx `413 Request Entity Too Large`. | **Low** — ensure memory/disk buffers fit VPS RAM. |
| **Static asset rate-limit bypass (`location ~* \.(js|css|png|...)$`)** | Prevents bursty page loads from triggering `429` on icons/images/chunks if `limit_req` is enabled on `/`. | **Medium** — regex `location` ordering can accidentally intercept `/api/` or SSR routes if placed carelessly; test `/robots.txt`, `/sitemap.xml`, and `/tools/remove-background` after any change. |
| **Nginx-level `location =` 301 rules (e.g. `/image-tools`, `/pdf-tools`, `/auth`)** | Shaves ~1–2 ms by redirecting before Node. | **Medium** — duplicates `src/server.ts` logic and bypasses `DISABLE_PAGE_301S` gating; not needed for Deploy A or Deploy B since Node already returns single-hop `301`s. |

---

## 5. Post-Deploy Live `curl` Verification Checklist

Run each command from your workstation or VPS after restarting `bgtool-web` and reloading Nginx:

```bash
# 1. robots.txt — HTTP 200, single User-agent: * group, 11 Disallow rules, Sitemap URL
curl -sI https://bg.tools/robots.txt
curl -s https://bg.tools/robots.txt

# 2. Raw SSR HTML contains updated title, canonical, H1, and JSON-LD (no empty shell)
curl -s https://bg.tools/tools/remove-background | grep -o '<title>.*</title>'
# Expected: <title>Remove Background from Image Free, AI Tool | bg.tools</title>

# 3. Unknown URL returns real HTTP 404 + X-Robots-Tag: noindex, nofollow
curl -sI https://bg.tools/does-not-exist
# Expected: HTTP/2 404 and x-robots-tag: noindex, nofollow

# 4. Single-hop 301 redirects (http -> https apex, www -> apex, /auth -> /login, trailing slash)
curl -sI http://bg.tools | grep -iE '^(HTTP/|location:)'
# Expected: 301 -> https://bg.tools/
curl -sI https://www.bg.tools | grep -iE '^(HTTP/|location:)'
# Expected: 301 -> https://bg.tools/
curl -sI https://bg.tools/auth | grep -iE '^(HTTP/|location:)'
# Expected: 301 -> https://bg.tools/login
curl -sI https://bg.tools/tools/remove-background/ | grep -iE '^(HTTP/|location:)'
# Expected: 301 -> https://bg.tools/tools/remove-background

# 5. Sitemap and llms.txt
curl -sI https://bg.tools/sitemap.xml | grep -iE '^(HTTP/|content-type:)'
curl -sI https://bg.tools/llms.txt | grep -iE '^(HTTP/|content-type:)'

# 6. Draft pages return 200 with noindex, nofollow (excluded from sitemap)
curl -s https://bg.tools/how-we-handle-images | grep -i 'noindex, nofollow'

# 7. Security & caching headers on HTML and hashed assets
curl -sI https://bg.tools/ | grep -iE 'strict-transport-security|x-content-type-options|referrer-policy|cache-control'
```

---

## 6. Search Engine & Rich Results Verification

1. **Google Search Console (`https://bg.tools`):**
   - **Sitemaps:** Resubmit `https://bg.tools/sitemap.xml` (262 URLs, no `<priority>`/`<changefreq>`, real `<lastmod>` dates).
   - **URL Inspection (Live Test):** Run on:
     - `https://bg.tools/`
     - `https://bg.tools/tools/remove-background`
     - `https://bg.tools/news/remove-background`
     - `https://bg.tools/pricing`
     - `https://bg.tools/faq`
     Confirm each shows `200`, self-referencing canonical, rendered title/H1, and valid structured data.
   - **robots.txt Report:** Test `https://bg.tools/admin`, `https://bg.tools/api/v1/health`, and `https://bg.tools/search?q=test` against **Googlebot** and confirm all three show **Blocked**.
2. **Bing Webmaster Tools:**
   - Add and verify `https://bg.tools` (or import directly from Google Search Console) and submit `https://bg.tools/sitemap.xml`.
3. **Google Rich Results Test (`https://search.google.com/test/rich-results`):**
   - Test `https://bg.tools/` (`WebSite` + `WebApplication`, zero rating errors).
   - Test `https://bg.tools/tools/remove-background` (`WebApplication` + `BreadcrumbList` + `FAQPage`).
   - Test `https://bg.tools/news/remove-background` (`Article` + `BreadcrumbList` + `FAQPage`).
4. **Follow-Up Review (2–4 weeks post-deploy):**
   - Review Search Console impressions for guides and tiny converters (see `DECISIONS-NEEDED.md`) to decide whether to enable `INDEX_ONLY_REVIEWED_GUIDES = true` or publish any of the 5 draft pages created in Phase 10.
