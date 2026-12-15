# bg.tools SEO Discovery Report (Phase 0 — Read-Only)

**Audit Date:** 2026-12-15  
**Repository:** `AakashVavadiya/bgtool-1.0` (branch `main`, HEAD `60d519e`)  
**Scope:** Read-only code inspection + production build (`npx vite build`) + direct SSR fetch probe of `dist/server/server.js`. No source files were modified in Phase 0.

---

## 1. Framework, Router, Build Tool, Server Entry & Production Serving

- **Framework / SSR:** TanStack Start (`@tanstack/react-start@1.168.32`) with React `19.2.0` and Tailwind CSS `4.2.1` (`@tailwindcss/vite`).
- **Router:** TanStack Router (`@tanstack/react-router@1.170.18`), file-based routing in `src/routes/` compiled into `src/routeTree.gen.ts` (`src/router.tsx`).
- **Build Tool:** Vite `8.2.0` (Rolldown bundler) configured in `vite.config.ts` with `tanstackStart({ server: { entry: "server" } })`, `react()`, `tailwindcss()`, and `tsconfigPaths()`.
  - `npm run build` runs `vite build`, followed by `postbuild`: `npx tsx scripts/generate_sitemap.ts`.
  - Build outputs `dist/client/` (hashed JS/CSS/media assets) and `dist/server/server.js` (Web Fetch-API server bundle).
- **Custom Node Server Entry:** `src/server.ts` exports `default { async fetch(request, env, ctx) }`. It handles:
  - Canonical 301 redirects (www -> apex, trailing slash removal, tracking query param stripping, legacy slug redirects, literal `$slug` route redirects) (`src/server.ts:141-258`).
  - Static SEO files `/sitemap.xml` and `/robots.txt` read directly from `public/` (`src/server.ts:261-291`).
  - REST API gateway `/api/v1/*` (`src/lib/api/handler.ts`), internal API proxies (`/api/remove-bg` -> `127.0.0.1:5000`, `/api/remove-watermark`, `/api/blur-face`, `/api/detect-faces` -> `127.0.0.1:5001`), auth, payments, telemetry, and admin endpoints.
  - Fallthrough to `@tanstack/react-start/server-entry` SSR handler (`src/server.ts:1620-1636`), adding security headers (`applySecurityHeaders`) and an HTTP `Link: <https://bg.tools{canonicalPath}>; rel="canonical"` header on 200 HTML responses.
- **Production Serving & PM2 Discrepancy:**
  - `deployment/nginx-security.conf` proxies `bg.tools`, `www.bg.tools`, and `admin.bg.tools` to `http://127.0.0.1:3000`.
  - `deployment/ecosystem.config.cjs` defines 3 PM2 apps: `bgtool-web` (cluster mode on port 3000), `bgtool-ai-remover` (`scripts/bg_remover_server.py 5000`), and `bgtool-ai-watermark` (`scripts/watermark_server.py 5001`).
  - **Important finding:** `deployment/ecosystem.config.cjs:5` references `script: "node_modules/@tanstack/react-start/bin/start.js"`, which **does not exist** in the installed `@tanstack/react-start@1.168.32` package (`nitro` is in `devDependencies` but not wired into `vite.config.ts`). Production VPS start command needs verification with the owner (logged in `DECISIONS-NEEDED.md`).
  - `src/server.ts:83-139` also auto-warms/auto-spawns `scripts/bg_remover_server.py` on port `5000` (and spawns `scripts/watermark_server.py` on port `5001` on demand if unreachable).
  - **Nginx redirect & header gaps (`deployment/nginx-security.conf`):**
    - Port 80 redirects to `https://$host$request_uri` (line 21), causing a **2-hop redirect** for `http://www.bg.tools/*` (`http://www` -> `https://www` -> `https://bg.tools`).
    - No `gzip` or `brotli` directives in the repo Nginx config.
    - Static assets use `expires 30d; add_header Cache-Control "public, no-transform";` instead of `max-age=31536000, immutable` for hashed `/assets/*`.
    - HTML responses currently have no explicit `Cache-Control` header (`null` in SSR probe).

---

## 2. Rendering Mode (Verified via Production Build)

Built with `npx vite build` (succeeded cleanly in ~1m35s; server chunk built in 9.68s) and probed `dist/server/server.js` directly via `server.fetch(new Request(...))`:

| URL | HTTP Status | Raw HTML Bytes | `<title>` in Raw HTML | Canonical Link | Robots Meta | First Heading Tag | `<h1>` Text | JSON-LD Blocks | Visible FAQ Answer in HTML? |
|---|---:|---:|---|---|---|---|---|---:|---|
| `/` | 200 | 167,844 | `bg.tools — Free Online AI Background Remover & 4K Export` | `https://bg.tools/` | `index, follow, ...` | `h1` | `remove any backgroundin one Click.` | 3 | **No** (Radix Accordion hides collapsed content) |
| `/tools/remove-background` | 200 | 322,888 | `Remove Background Online Free — AI Background Remover Tool \| bg.tools` | `https://bg.tools/tools/remove-background` | `index, follow, ...` | **`h2`** (`Select File or Drag & Drop Image Here`) | `Remove Background.` | 4 | N/A (tool FAQs are plain `<div>`s, visible) |
| `/pricing` | 200 | 101,944 | `Pricing Plans & Token Packs — Free Daily Credits & Gold Packs \| bg.tools` | `https://bg.tools/pricing` | `index, follow, ...` | `h1` | `Pay for what you process.` | 2 | **No** (Radix Accordion hides collapsed content) |
| `/news/remove-background` | 200 | 59,219 | `Remove Background Online Free: Full Guide (2026)` | `https://bg.tools/news/remove-background` | `index, follow, ...` | `h1` | `Remove Background Online Free: The Complete Guide, Tips and Use Cases` | 3 | Yes (`<details>`/`<summary>`) |
| `/faq` | 200 | 37,378 | `FAQ & Help Center — Answers to Background Removal & Credit Questions \| bg.tools` | `https://bg.tools/faq` | `index, follow, ...` | **`h2`** (`Questions, answered.`) | **NONE** | 2 | Only in JSON-LD; **No** in visible body (Radix Accordion) |

**Conclusion:** The application already uses **full server-side rendering (SSR)** via TanStack Start — raw HTML responses contain full `<head>` tags, canonicals, JSON-LD, headings, and body copy on first byte. However, key defects were verified in the raw HTML:
1. Tool pages render an `<h2>` ("Select File or Drag & Drop...") **above** the `<h1>` (`src/components/RemovalProcess.tsx:676`, `src/components/PdfToolWorkspace.tsx:5507`, `src/routes/tools.$slug.tsx:418`).
2. `/faq` has **no `<h1>`** (renders `<Faq />` which starts at `<h2>`).
3. `<Faq />` (`src/components/Faq.tsx:60-76`) uses Radix `Accordion`, which omits closed answer text from the initial SSR DOM on `/`, `/pricing`, and `/faq`.
4. The homepage marquee (`src/routes/index.tsx:485`) renders `[...scrollerTools, ...scrollerTools]` — duplicating all 123 tool links (246 `<Link>` elements in the DOM).
5. `src/routes/pricing.tsx:83-89` outputs a hardcoded `aggregateRating` (`4.9`, `184` reviews) in JSON-LD and omits the Medium plan.

---

## 3. Metadata, `robots.txt` & `sitemap.xml` Sources

- **Global Head Defaults:** `src/routes/__root.tsx:16-86` sets fallback `<title>`, `description`, `og:*`, `twitter:card`, Google Search Console verification, Google Fonts, GA4 (`gtag.js`), and Razorpay checkout script.
- **Per-Route Metadata Helper:** `src/lib/seo.ts` exports `buildPageMeta()` (used by most public routes; `/auth` and `/login`/`/signup` define `head` directly).
  - Currently emits `<meta name="keywords">` whenever `keywords` is passed (`src/lib/seo.ts:87-89`).
  - Currently does **not** enforce title length (30–60 chars), description length (110–155 chars), uniqueness, or no-ellipsis rules.
  - `buildWebSiteSchema()` (`src/lib/seo.ts:132-139`) emits a `SearchAction` pointing to `https://bg.tools/search?q={search_term_string}` (must be removed/checked in Phase 1 & 8).
- **HTTP Canonical Header:** `src/server.ts:1629` sets `Link: <https://bg.tools{canonicalPath}>; rel="canonical"` on all 200 HTML responses (including `/search` and noindexed pages — should be reviewed).
- **`robots.txt` & `sitemap.xml`:**
  - Served statically from `public/robots.txt` and `public/sitemap.xml` by `src/server.ts:261-291`.
  - **Generated at `postbuild`** by `scripts/generate_sitemap.ts` (which writes **both** `public/sitemap.xml` AND overwrites `public/robots.txt`!).
  - Current `public/robots.txt` (and `scripts/generate_sitemap.ts:156-201`) has separate `User-agent: Googlebot`, `Bingbot`, `Twitterbot`, and `facebookexternalhit` blocks with `Allow: /` and **no `Disallow` rules**, causing those crawlers to ignore all `Disallow` rules in `User-agent: *` (Audit **T1**).
  - Current `scripts/generate_sitemap.ts` emits `<changefreq>` and `<priority>`, includes `/search`, falls back to build date (`fallbackDate`) if `git log` fails (which currently fails on this Windows host due to git dubious ownership unless `safe.directory` is configured!), and uses a single `src/lib/tools.ts` git commit date for all 123 tools.

---

## 4. Registries: Tools, Guides & Pricing

- **123 Tools:** Defined in `src/lib/tools.ts`, aggregated from 4 catalog files in `src/lib/tools-catalog/`:
  - `image-and-ai-tools.ts` (36 tools: 5 AI Tools, 7 Image Editing & Optimization, 15 Format Converters, 7 Document Converters, 2 Creative & Utilities)
  - `pdf-core-tools.ts`, `pdf-layout-tools.ts`, `pdf-conversion-tools.ts` (87 PDF Tools total)
  - **Fields per `Tool` (`src/lib/tools-catalog/types.ts:21-41`):** `slug`, `name`, `category`, `icon`, `tag?`, `blurb`, `accepts`, `outputs`, `seo: { title, description, keywords[], article: { intro, howTo[], benefits[]{heading, body}, faqs[]{q, a} } }`.
  - **Note:** Tool runtime flags (`isEnabled`, `creditCost`, `dailyLimitPerIp`) live separately in SQLite `config` table seeded from `data/tools-config.json` (`src/lib/db/config-repo.ts`).
- **123 Guides:** Programmatically generated 1-to-1 from `tools` in `src/lib/news.ts` (`getNewsArticles()`).
  - **Fields per `NewsArticle` (`src/lib/news.ts:29-43`):** `slug`, `toolSlug`, `toolName`, `category`, `title`, `metaTitle`, `description`, `keywords`, `publishedAt` (hardcoded `"2026-10-20"`), `updatedAt` (hardcoded `"2026-10-20"`), `readingMinutes` (computed `Math.max(3, Math.ceil(wordCount / 200))`), `sections[]`, `faqs[]`.
  - Uses category-wide generic boilerplate (`PROFILES[tool.category]` in `src/lib/news.ts:57-411`, including "recognise patterns in pixels, text or audio" at line 65) and truncates descriptions with trailing `…` (`trimDescription` at lines 430-436).
- **Pricing Plans (fragmented across 4 places):**
  1. `src/routes/pricing.tsx:198-331` (`PAYG_PACKS`, `PRICING_CONFIG`, `COMPARISON_TABLE`):
     - Free: ₹0/day, 10 Bronze Tokens/day (login required), expire daily.
     - Lite: ₹499/mo (₹4,990/yr), 40 Silver Tokens/mo, expire monthly.
     - Medium: ₹999/mo (₹9,990/yr), 100 Silver Tokens/mo, expire monthly.
     - Pro: ₹1,999/mo (₹19,990/yr), 200 Silver Tokens/mo, expire monthly.
     - Pay-as-you-go Gold Token packs (`PAYG_PACKS`): 5 tokens = ₹199 (₹39.8/token), 10 = ₹399, 75 = ₹2,499, **100 = ₹999** *(pricing anomaly vs 75-pack — logged in `DECISIONS-NEEDED.md`)*, 200 = ₹5,599, 500 = ₹9,999, 1,200 = ₹19,999, 4,000 = ₹49,999, 8,000 = ₹99,999.
  2. `src/lib/security/payments-server.ts:135-145`: Duplicates `VALID_PACKS` array for server-side checkout validation.
  3. `data/plans-config.json` (seeded into SQLite `configRepo`): Contains `festival-mega-offer`, `pack-payg-popular`, `sub-lite`, `sub-medium`, `sub-pro`.
  4. `src/components/SiteFooter.tsx:212-231` and `src/components/Faq.tsx:14-40` and `src/routes/pricing.tsx:67-164` (JSON-LD): Hardcode plan names/prices and **omit Medium**.

---

## 5. Unknown URL Behaviour (Verified on Built Server)

Probed `dist/server/server.js` directly:
- `/does-not-exist`: **HTTP 404**, renders `<NotFoundPage />` (`<h1>Page Not Found.</h1>`), 32,128 bytes.
- `/tools/does-not-exist`: **HTTP 404**, `loader` throws `notFound()`, renders `<NotFoundPage />`.
- `/news/does-not-exist`: **HTTP 404**, `loader` throws `notFound()`, renders custom `notFoundComponent` (`<h1>Guide not found</h1>`).
- **Defects on 404 responses:**
  - All 404 responses inherit the root `<title>` (`bg.tools | Free Online AI Background Remover & Image Toolkit`) instead of a 404 title.
  - All 404 responses emit **no `<meta name="robots" content="noindex, nofollow">`**.

Also verified redirect responses on `dist/server/server.js`:
- `/tools/remove-background/` -> **HTTP 301** to `https://bg.tools/tools/remove-background`
- `https://www.bg.tools/tools/remove-background` -> **HTTP 301** to `https://bg.tools/tools/remove-background`
- `/auth` -> currently **HTTP 200** (renders `src/routes/auth.tsx` with `noindex, nofollow`), linked from `src/components/SiteFooter.tsx:233` (Phase 1 will point footer to `/login` & `/signup` and 301 `/auth` -> `/login`).
- `/faq` -> **HTTP 200** real standalone page (`src/routes/faq.tsx`), **not** a redirect. (Header `SiteHeader.tsx:19`, footer `SiteFooter.tsx:269`, and search `search.tsx:143` currently link to `/pricing#faq` instead of `/faq`.)

---

## 6. Real Code Behaviour for Every Phase 5 Claim

| # | Claim on Site Today | Real Behaviour in Code | File & Line References |
|---|---|---|---|
| 1 | **"No sign-up"** (`tools-catalog/image-and-ai-tools.ts:1276`, `news.ts:99,213`) vs **"Login Required for 10 free daily credits"** (`pricing.tsx:216,220`, `Faq.tsx:25`) | **Both partial truths, currently contradictory:** Anonymous guests CAN use tools without logging in, up to **5 free uses/day** (+ 2 bonus uses on a different tool) enforced by signed `bg_guest` cookie + IP in `credit-guard.ts:139-186` and `auth-user.ts:36-37`. *(Note: `src/lib/security/testing-config.ts:5` currently has `DISABLE_IP_TOOL_LIMIT_FOR_TESTING = true`, which temporarily disables guest limits — flagged in `DECISIONS-NEEDED.md`!)* Creating a free account unlocks **10 daily Bronze Tokens** (reset daily in `users-repo.ts:191-215`). Paid API (`/api/v1/*`) requires an API key (`src/lib/api/guard.ts`). | `src/lib/security/credit-guard.ts:139-186`, `src/lib/security/testing-config.ts:5`, `src/lib/auth-user.ts:34-37`, `src/lib/db/users-repo.ts:191-215` |
| 2 | **"Browser-side / in-tab / local engine / never uploaded / zero cloud storage"** vs **"GPU pipeline / processed & discarded"** | **Hybrid architecture — NOT all browser-side, and NOT GPU!**<br>• **Server-side (uploaded over HTTPS as Base64 JSON to Node -> local Python HTTP servers):** `remove-background` (`/api/remove-bg` -> `127.0.0.1:5000` `bg_remover_server.py` / `ganga_engine.py`), `remove-watermark` (tries client Gemini reverse-alpha first, falls back to `/api/remove-watermark` -> `127.0.0.1:5001` `watermark_server.py`), `blur-face` & face detection (`/api/blur-face`, `/api/detect-faces` -> `127.0.0.1:5001`), and `/api/ocr` (Node server Tesseract fallback). Public REST API `/api/v1/*` processes all supported image endpoints server-side (`src/lib/api/handler.ts:20-75`).<br>• **CPU, not GPU:** `scripts/ganga_engine.py:131` runs ONNXRuntime strictly with `providers=["CPUExecutionProvider"]` (`OMP_NUM_THREADS=4`). No CUDA/GPU provider is configured.<br>• **In-memory vs disk:** `bg_remover_server.py` and `watermark_server.py` decode and process Base64 buffers in RAM (`io.BytesIO`), never writing user images to disk and running `gc.collect()` after inference (`bg_remover_server.py:112`). `src/lib/security/temp-file-manager.ts` exists for isolated `.tmp/secure-jobs` workspaces with 60-minute cleanup (`TEMP_FILE_MAX_AGE_MS = 60 * 60 * 1000`).<br>• **Client-side (in-browser):** Standard image editing/format/PDF tools (`InteractiveToolWorkspace.tsx` Canvas/WebAssembly, `PdfToolWorkspace.tsx` `pdf-lib`/`pdfjs-dist`, client `tesseract.js` OCR) run directly in the browser without uploading files to bg.tools servers.<br>• **What IS logged:** Server stores tool execution metadata (`toolSlug`, `userId`, IP, `success`, `durationMs`, `fileSizeBytes`) in SQLite `tool_usage` (`src/server.ts:1597-1606`, `credit-guard.ts:126-135,197-206`), plus pageview telemetry in `telemetry_hits` (`src/lib/telemetry.ts:108`). No image content is stored or used for training. | `src/server.ts:351-654`, `scripts/bg_remover_server.py:88-116`, `scripts/ganga_engine.py:131,336-471`, `scripts/watermark_server.py:45-58`, `src/components/InteractiveToolWorkspace.tsx:3362-3445`, `src/lib/security/temp-file-manager.ts:6,21,144-177`, `src/routes/api/ocr.ts:55-59` |
| 3 | **"Full original resolution, zero downscaling, 4K exports"** (`index.tsx:121-124`, `ToolVisualShowcase.tsx:514`) vs **"Free: Standard quality exports"** (`pricing.tsx:225,323`) | **No plan-based resolution cap exists in code.** `scripts/ganga_engine.py:350,411,465-487` runs ONNX segmentation at model input size (`1024×1024` for RMBG-1.4/IS-Net or `320×320` for U2Net), upscales the alpha mask back to `(orig_w, orig_h)` via bilinear interpolation, and composites/exports a lossless PNG at the **full original uploaded resolution** regardless of plan, up to server safety limits of **6000×6000 px / 36 MP / 30 MB** (`upload-policy.ts:15-20`, `bg_remover_server.py:30,73,92-95`). *(OCR client engine `ocrEngine.ts:192` downscales inputs >2200px internally for speed; size-target compression in `InteractiveToolWorkspace.tsx:3818` downscales only when needed to hit a user-chosen KB target.)* | `scripts/ganga_engine.py:350-487`, `scripts/bg_remover_server.py:30,73,92-95`, `src/lib/security/upload-policy.ts:14-20`, `src/routes/pricing.tsx:225,323` |
| 4 | **"Drag a hundred product shots at once"** (`index.tsx:157`) vs **"Bulk editing up to 20 images"** (`pricing.tsx:266`) | **Neither 100 nor 20 is implemented for background removal!**<br>• `RemovalProcess.tsx` (Background Remover) accepts **1 file at a time** (no `multiple` attribute on file input; `TOOL_PROFILES["remove-bg"].maxBatchFiles = 1` in `upload-policy.ts:30`).<br>• `InteractiveToolWorkspace.tsx:5125` enables `multiple` **only** for `rotate-image` and `watermark-image` (no hard-coded plan cap; `upload-policy.ts:16` default `MAX_BATCH_FILES = 10`).<br>• `PdfToolWorkspace.tsx:2444` enforces `maxBatchFiles = 25` for 7 PDF tools (`watermark`, `crop`, `page-size`, `repair`, `page-numbers`, `web-optimize`, `remove-metadata`) and `maxBatchFiles = 10` for all other PDF tools.<br>• No plan-tier batch gating (`free`/`lite`/`medium`/`pro`) exists in code. | `src/lib/security/upload-policy.ts:16,30,57,64`, `src/components/RemovalProcess.tsx` (single file), `src/components/InteractiveToolWorkspace.tsx:5125`, `src/components/PdfToolWorkspace.tsx:2444` |
| 5 | **"Read our complete 4,000+ word masterclass guide"** (`tools.$slug.tsx:630`) | **False (unit confusion: characters vs words).** `src/lib/news.ts:6` targets "minimum 4,000 **characters**", NOT 4,000 words. Actual guides are roughly ~1,100–1,400 words (`readingMinutes` ~6–8 min), padded heavily with category boilerplate. | `src/routes/tools.$slug.tsx:620-632`, `src/lib/news.ts:6,539-558` |
| 6 | **"Zero tracking"** (`index.tsx:38,43`, `pricing.tsx:929`, `signup.tsx:19,510`, `image-tools.tsx:252`, `tools.index.tsx:33,54`, `privacy.tsx:225`) | **False.** The site loads **Google Analytics 4 (`G-RP1JF6Q4TY`)** on every page (`__root.tsx:65-70,102-107`), runs **first-party pageview & 20s heartbeat telemetry** to `/api/telemetry` (`__root.tsx:99,111`, `telemetry.ts:108`), injects **Google Translate** (`translate.google.com` in `translator.ts:1049`), loads **Razorpay Checkout SDK** globally (`__root.tsx:78`), fetches country flags from **`flagcdn.com`**, and fetches fonts from **Google Fonts**. | `src/routes/__root.tsx:37-42,65-78,99-112`, `src/lib/telemetry.ts:73-120`, `src/lib/translator.ts:1049`, `src/components/CurrencySwitcher.tsx:19`, `src/components/LanguageTranslator.tsx:46` |
| 7 | **Unverifiable stats: `99.9% Uptime`, `1s avg` / `Sub-Second Latency`, `4.9 / 5` Product Hunt rating (`184` reviews)** | **All hardcoded static strings, zero live measurement or API backing:**<br>• `99.9% Uptime`: `SiteFooter.tsx:54`, `api.index.tsx:31,375`, `developer.tsx:150`, `terms.tsx:268`, `translator.ts:129,204,553`.<br>• `1s avg` / `Sub-Second`: `index.tsx:112-116`, `SiteFooter.tsx:287`, `api.index.tsx:266`, `image-tools.tsx:256`, `developer.tsx:371`, `ToolVisualShowcase.tsx:493`.<br>• `4.9` Product Hunt rating & `184` reviews: Hardcoded in `ProductHuntBadge.tsx:51,71,136` (custom local SVG badge, NOT the official Product Hunt embed!) and `pricing.tsx:83-89` (`aggregateRating` JSON-LD). | `src/components/SiteFooter.tsx:54,287`, `src/routes/index.tsx:112-116`, `src/components/ProductHuntBadge.tsx:12-149`, `src/routes/pricing.tsx:83-89` |
| 8 | **Pricing & FAQ consistency** | • Medium plan (₹999/mo, 100 Silver Tokens) is in `pricing.tsx:251-271` and `data/plans-config.json:76-98`, but **missing** from `pricing.tsx` JSON-LD (`90-163`), `SiteFooter.tsx:212-231`, `Faq.tsx:17`, and `pricing.tsx` meta description (`169`).<br>• Gold pack size starts at **5 Gold Tokens for ₹199** (₹39.8/token), confirmed in `pricing.tsx:199` and `payments-server.ts:136`.<br>• `Faq.tsx:37` still contains literal draft placeholder text: `[Note: Policy subject to confirmation]` / `Flagged for confirmation`.<br>• `<Faq />` uses Radix Accordion, so FAQ answers are **not** in initial SSR HTML. | `src/routes/pricing.tsx:67-208,251-271`, `src/lib/security/payments-server.ts:135-145`, `src/components/SiteFooter.tsx:212-231`, `src/components/Faq.tsx:14-76` |

---

## 7. Complete Inventory of Third-Party Requests

| Third-Party Host | Loaded Where | Scope | Purpose |
|---|---|---|---|
| `https://www.googletagmanager.com/gtag/js?id=G-RP1JF6Q4TY` (and `google-analytics.com`) | `src/routes/__root.tsx:65-70,102-107` | **Every page (global)** | Google Analytics 4 tracking |
| `https://fonts.googleapis.com` & `https://fonts.gstatic.com` | `src/routes/__root.tsx:37-42` | **Every page (global)** | `Outfit` (weights 300–900) and `DM Sans` (weights 400–700) webfonts |
| `https://checkout.razorpay.com/v1/checkout.js` (and `*.razorpay.com`, `lumberjack*.razorpay.com`) | `src/routes/__root.tsx:78` & `src/lib/razorpay.ts:64` | **Every page (global)** | Payment checkout SDK (loaded globally even on non-checkout pages) |
| `https://translate.google.com/translate_a/element.js` | `src/lib/translator.ts:1049` (invoked from `__root.tsx:96`) | **Every page (global, on mount)** | Google Translate full-page translator script |
| `https://flagcdn.com/w40/{code}.png` & `w80/{code}.png` | `CurrencySwitcher.tsx:19-20`, `LanguageTranslator.tsx:46-47` (both in `SiteFooter`), `CountrySelectModal.tsx:178,230`, `signup.tsx:328`, `ServiceUnavailableDialog.tsx:70` | **Every page with footer** + signup/modals | Country & currency flag images |
| `https://unpkg.com/pdfjs-dist@6.3.289/...` | `src/lib/pdf-preview.ts:14,52,54,462,464`, `src/lib/pdf-engine.ts`, `pdf-bookmarks.ts`, `pdf-compare.ts`, `pdf-form-filler.ts`, `pdf-image-extractor.ts`, `pdf-redactor.ts`, `pdf-repair.ts`, `karudi-agent.ts` | On PDF tool / preview usage | PDF.js worker, CMaps, and standard font data |
| `https://images.unsplash.com/...` | `src/components/BackgroundEditPanel.tsx:22-1847` | Background editor panel (on open) | Stock background presets for background replacement |
| `https://www.producthunt.com/products/bg-tools?...` | `src/components/ProductHuntBadge.tsx:13` | Outbound link only (no remote embed/image currently fetched; badge is inline SVG) | Product Hunt social proof link (currently displays hardcoded `4.9/5`) |
| `https://huggingface.co/briaai/RMBG-1.4/...` & `https://github.com/danielgatis/rembg/...` | `scripts/ganga_engine.py:45-46` | Server-side one-time model download only if ONNX missing | ONNX model bootstrap |
| First-party `/api/telemetry` | `src/lib/telemetry.ts:108` (invoked from `__root.tsx:99,111`) | **Every page (global)** | Pageviews + 20s active session heartbeat |
