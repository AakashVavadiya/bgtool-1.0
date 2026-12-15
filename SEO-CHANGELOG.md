# bg.tools SEO Remediation Changelog

Tracks all SEO fixes applied from the 2026-12-15 external audit, mapped by Audit ID (`T1–T8`, `C1–C7`, `O1–O6`, `SI2`, `SI4–SI6`).

## Definition of Done Checklist

- [x] **T1–T8**: robots.txt, sitemap, rendering, status codes, redirects, headers done and tested
- [x] **C1, C5, C7**: contradictory claims reconciled, pricing in one config, unverifiable stats removed or data-driven
- [x] **C2, C3, C4, C6**: templates fixed, 15 priority pages rewritten, `INDEX_ONLY_REVIEWED_GUIDES` flag in place, trust pages added
- [x] **O1–O6**: metadata rules enforced by tests, meta keywords removed, heading order & anchor text fixed, homepage tool list rendered once
- [x] **Schema**: valid JSON-LD on home, tools, and guides; zero `aggregateRating` / `Review` markup
- [x] **Performance & Images (SI4)**: Lighthouse mobile baseline & post-fix metrics recorded; hero images WebP/AVIF; alt text enforced
- [x] **New & API Pages (SI2, SI5)**: draft pages created (`noindex`, unlinked); `/api` and `/docs/api` verified against real endpoints
- [x] **AI Crawlers & `llms.txt` (SI6)**: policy documented; `/llms.txt` generated from registries
- [x] **Automated Checks**: `npm run seo:check` passing in prebuild & CI; `DECISIONS-NEEDED.md` complete
- [x] **Deployment**: `DEPLOYMENT-NOTES.md` written with verified VPS steps

---

## Phase 0 — Discovery (Read-Only) — 2026-12-15

- **Status:** Complete
- **Files added:** `SEO-DISCOVERY.md`, `SEO-CHANGELOG.md`, `DECISIONS-NEEDED.md`
- **Source files edited:** None (read-only phase)
- **Verification:**
  - Inspected `vite.config.ts`, `src/server.ts`, `src/start.ts`, `src/routes/__root.tsx`, `src/lib/seo.ts`, `src/lib/tools.ts`, `src/lib/news.ts`, `scripts/generate_sitemap.ts`, `deployment/ecosystem.config.cjs`, `deployment/nginx-security.conf`, `src/lib/security/*`, `scripts/bg_remover_server.py`, `scripts/ganga_engine.py`, `scripts/watermark_server.py`.
  - Counted registries via `tsx`: **123 tools** and **123 guides**.
  - Built production bundle (`npx vite build`) and probed `dist/server/server.js` directly for `/`, `/tools/remove-background`, `/pricing`, `/news/remove-background`, `/faq`, `/does-not-exist`, `/tools/does-not-exist`, `/news/does-not-exist`, `/tools/remove-background/`, `https://www.bg.tools/tools/remove-background`, `/robots.txt`, and `/sitemap.xml`.

---

## Phase 1 — Crawl Control (T1, T2, T7) — 2026-12-15

- **Status:** Complete
- **Audit IDs addressed:** T1 (robots.txt named bot groups bypassing Disallow), T2 (`/search?q=` crawl trap & `/search` noindex), T7 (unified `/login` & `/signup` auth URLs + `/auth` 301)
- **Files changed:**
  - `public/robots.txt` — replaced with single `User-agent: *` group containing all 11 Disallow rules (including `/search?`) and `Sitemap: https://bg.tools/sitemap.xml`; removed `Googlebot`, `Bingbot`, `Twitterbot`, and `facebookexternalhit` blocks
  - `scripts/generate_sitemap.ts` — updated `robots.txt` output in `postbuild` to match `public/robots.txt` verbatim so builds never re-introduce named bot groups
  - `src/lib/seo.ts` — added `robots` option to `buildPageMeta()` (supports `noindex, follow`) and removed `SearchAction` (`urlTemplate: .../search?q={search_term_string}`) from `buildWebSiteSchema()` so no HTML/JSON-LD points to `/search?q=`
  - `src/routes/search.tsx` — set `<meta name="robots" content="noindex, follow">` on `/search`
  - `src/components/SiteFooter.tsx` — replaced `/auth` link with `/login` ("Log in") and `/signup` ("Sign up") to match header
  - `src/server.ts` — added HTTP 301 redirect `/auth` -> `/login` in `resolveCanonicalRedirectPath()`
  - `src/routes/auth.tsx` — added `beforeLoad` 301 redirect to `/login` for client-side transitions
  - `public/_redirects` — added `/auth /login 301!` rule
  - `scripts/test-robots.mjs` & `package.json` (`test:robots`) — added parser & validator failing if any named user-agent group lacks required Disallow rules or if `User-agent: *` / `Sitemap` is invalid

---

## Phase 2 — Sitemap (T3, T4, T5) — 2026-12-15

- **Status:** Complete
- **Audit IDs addressed:** T3 (remove `<priority>`/`<changefreq>`, real `<lastmod>` dates, never build date), T4 (exclude `/search`, noindexed, redirected, and robots-disallowed URLs), T5 (`/faq` verified real page, kept in sitemap, linked from header/footer/search, added `<h1>`)
- **Files changed:**
  - `scripts/generate_sitemap.ts` — removed `<priority>` and `<changefreq>`, removed `/search`, switched `lastmod` to real registry `updatedAt` or `git log -1 --format=%cs` (using `-c safe.directory`), omitted `<lastmod>` when no trustworthy date exists (never uses build date), mapped each tool to its specific catalog file, cross-checked against `public/robots.txt`
  - `public/sitemap.xml` — regenerated from build (`261` unique verified URLs: 15 core + 123 tools + 123 guides)
  - `scripts/validate-sitemap.mjs` & `package.json` (`validate:sitemap`) — validates XML syntax, HTTPS host `bg.tools`, unique URLs, zero `<priority>`/`<changefreq>`, zero disallowed/forbidden paths, and verifies every URL maps to a real route
  - `src/components/SiteHeader.tsx`, `src/components/SiteFooter.tsx`, `src/routes/search.tsx` — pointed FAQ links directly to `/faq` (Addendum item 5)
  - `src/routes/faq.tsx` — added semantic `<h1>` and `<nav aria-label="Breadcrumb">`

---

## Phase 3 — Rendering, Status Codes, Redirects & Headers (T6, T8) — 2026-12-15

- **Status:** Complete
- **Audit IDs addressed:** T6 (SSR verified complete on first byte; 404 pages return real 404 with `noindex, nofollow` & proper title), T8 (single-hop `http`/`www`/trailing-slash 301s, security headers, gzip, immutable asset cache, short HTML cache)
- **Files changed:**
  - `src/server.ts` — added single-hop `http` -> `https://bg.tools` redirect check (`x-forwarded-proto`), injected `<meta name="robots" content="noindex, nofollow">`, `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store`, and `Page Not Found (404) | bg.tools` title on all 404 HTML responses; set `Cache-Control: public, max-age=300, stale-while-revalidate=60` on public HTML and `no-store` on private/noindexed HTML
  - `src/routes/404.tsx` — updated fallback `/404` route title to `Page Not Found (404) | bg.tools`
  - `deployment/nginx-security.conf` — fixed 2-hop `http://www.bg.tools` redirect into a single 301 hop to `https://bg.tools`, added `/auth` -> `/login` 301, added `gzip` compression config, added `Cache-Control: public, max-age=31536000, immutable` for `/assets/`

---

## Phase 4 — Titles, Descriptions & Social Tags (O1, O2, O5) — 2026-12-15

- **Status:** Complete
- **Audit IDs addressed:** O1 (unique 30–60 char titles, no ellipsis, no template tokens), O2 (unique 110–155 char descriptions, never reusing first paragraph or truncated), O5 (removed `<meta name="keywords">` everywhere; matching OG/Twitter titles, descriptions, per-page `ogImage` with `/og-image.png` fallback, self-referencing HTTPS canonical)
- **Files changed:**
  - `src/lib/seo.ts` — removed `<meta name="keywords">` emission globally, added `ogImage` support with `/og-image.png` fallback, exported `METADATA_RULES`
  - `src/lib/tools-catalog/types.ts`, `src/lib/tool-metadata.ts`, `src/lib/tools.ts`, `src/lib/news.ts` — added `metaTitle`, `metaDescription`, `ogImage` to tool registry and built unique, specific metadata for all 123 tools and 123 guides (exact audit titles/descriptions for `/tools/remove-background`, `/pricing`, `/news/remove-background`; 15 priority tools flagged `needs-human-review` in `DECISIONS-NEEDED.md`)
  - `src/routes/tools.$slug.tsx`, `src/routes/news.$slug.tsx`, and all 15 core routes (`index`, `tools.index`, `image-tools`, `pdf-tools`, `pricing`, `faq`, `download`, `api.index`, `docs.api`, `models`, `news.index`, `developer`, `contact`, `privacy`, `terms`, plus `search`) — updated to use unified `buildPageMeta()` with compliant titles/descriptions and zero `keywords` meta tags
  - `scripts/test-metadata.ts` & `package.json` (`test:metadata`) — validates all 261 indexable pages (15 core SSR + 123 tools + 123 guides) for length, uniqueness, no ellipsis, no template tokens, zero `<meta name="keywords">`, self-referencing canonical, and matching OG/Twitter tags

---

## Phase 5 — Reconcile Contradictory Claims (C1, C5, C7) — 2026-12-15

- **Status:** Complete (pricing diff approved by owner)
- **Audit IDs addressed:** C1 (reconciled sign-up, processing/privacy, resolution, batch, masterclass, tracking claims), C5 (centralized pricing config with Medium plan & corrected 100 Gold Token = ₹2,999 pack, official refund policy, SSR `<details>` FAQs + `/pricing` excerpt), C7 (removed hardcoded `99.9%`, `1s avg`, `4.9/5` Product Hunt rating & fake `aggregateRating`, eliminated all `flagcdn.com` requests)

---

## Phase 6 — Content Quality (C2, C3, C4, C6) — 2026-12-15

- **Status:** Complete
- **Audit IDs addressed:** C2 (rebuilt guide template from real fields, removed generic filler, real `readingMinutes`/`datePublished`/`dateModified`/`author`), C3 (fixed duplicate step headings and mid-sentence template leaks), C4 (moved 5-engine block exclusively to `/models` with 1-sentence link on `/tools/remove-background`, removed off-topic FAQs), C6 (added `COMPANY_CONFIG`, `/about` trust page, footer company & social block)
- **Files changed:**
  - `src/lib/company-config.ts` — verified repo-only company metadata (`bg.tools`, `Upanishad`, `Support@bg.tools`, founders, Product Hunt & GitHub; `legalName`/`address` omitted)
  - `src/lib/priority-content.ts` — product-verified rewrites (formats, limits, steps, benefits, common problems, FAQs) for all 15 priority tools & guides
  - `src/lib/tools.ts`, `src/lib/news.ts` — merged priority rewrites, removed generic filler sections ("recognise patterns in pixels, text or audio", etc.), computed honest word-count `readingMinutes`, added `INDEX_ONLY_REVIEWED_GUIDES = false` (Addendum item 7) & `REVIEWED_GUIDE_SLUGS`
  - `src/routes/tools.$slug.tsx` — guaranteed unique step headings per tool, removed `<BgModels compact />` 5-engine block from `/tools/remove-background`
  - `src/routes/news.$slug.tsx` — respects `article.noindex` (`noindex, follow`), displays `Updated` date and `article.author` (`bg.tools team`)
  - `src/routes/about.tsx`, `src/routeTree.gen.ts`, `src/components/SiteFooter.tsx`, `scripts/generate_sitemap.ts`, `scripts/test-metadata.ts` — added `/about` page, linked in footer, added to sitemap & metadata test

---

## Phase 7 — On-Page Structure (O3, O4, O6) — 2026-12-15

- **Status:** Complete
- **Audit IDs addressed:** O3 (homepage tool rail rendered once instead of duplicating 123 links), O4 (tool pages place `<h1>` and breadcrumbs above the upload zone so `<h1>` always precedes any `<h2>`, without touching protected workspace files), O6 (replaced generic "Open" / "Read Article" / "Open tool" anchor text with tool-specific labels, added visible tool breadcrumbs matching `BreadcrumbList`, pointed homepage CTAs directly to `/tools/remove-background`)
- **Files changed:**
  - `src/routes/index.tsx` — deduplicated homepage tool rail (rendered once, 123 links instead of 246), pointed "Try it now" CTA directly to `/tools/remove-background`
  - `src/routes/tools.$slug.tsx` — moved visible `<nav aria-label="Breadcrumb">` + `<h1>` + blurb + format pills above upload zone using shared `getToolBreadcrumbs()`; updated related-tool anchor text to `Open {tool.name}`
  - `src/components/RemovalProcess.tsx` — restyled upload zone prompt from `<h2>` to `<p>` and fixed `"Any image"` copy
  - `src/components/TrendingToolsSection.tsx`, `src/routes/tools.index.tsx`, `src/routes/news.index.tsx`, `src/components/ToolsGrid.tsx`, `src/routes/image-tools.tsx`, `src/routes/pdf-tools.tsx`, `src/routes/search.tsx` — replaced generic `Open` / `Read Article` / `Open tool` / `Open Tool` / `Launch` / `Launch Tool` / `Read guide` anchors with specific tool/guide accessible labels

---

## Phase 8 — Structured Data — 2026-12-15

- **Status:** Complete
- **Files changed:**
  - `src/routes/index.tsx` — emits clean `@graph` JSON-LD with `WebSite` (`#website`) and `WebApplication` (`#app`) sourced from `PRICING_CONFIG` (zero `aggregateRating`/`Review`)
  - `src/routes/tools.$slug.tsx` — switched to `WebApplication` (`name`, `url`, `applicationCategory`, `operatingSystem: "Any (web browser)"`, `offers` from `buildPricingOffersJsonLd()`), `BreadcrumbList` (shared with visible breadcrumbs), and `FAQPage` (only when visible Q&A exists); removed deprecated `HowTo`
  - `src/routes/news.$slug.tsx` — emits `Article` (`headline`, `datePublished`, `dateModified`, `author`, `mainEntityOfPage`, conditional `publisher` Organization from `COMPANY_CONFIG` backed by real `/logo.png`), `BreadcrumbList`, and `FAQPage` (matching visible `<details>`)
  - `src/routes/image-tools.tsx`, `src/routes/pdf-tools.tsx`, `src/routes/models.tsx` — replaced Radix `<Accordion>` with native `<details>`/`<summary>` so `FAQPage` answers are visibly rendered in initial SSR HTML
  - `src/routes/download.tsx` — wired `offers` to `buildPricingOffersJsonLd()` (INR)
  - `scripts/test-schema.ts` & `package.json` (`test:schema`) — validates every `<script type="application/ld+json">` block on every built page in `public/sitemap.xml` (valid JSON, required fields per `@type`, visible SSR FAQ answer check, zero `aggregateRating`/`Review`)

---

## Phase 9 — Performance and Images (SI4) — 2026-12-15

- **Status:** Complete
- **Audit ID addressed:** SI4 (Hero/showcase images converted to WebP & AVIF with `<picture>` fallbacks and explicit dimensions; LCP `fetchPriority="high"`; route/workspace code-splitting; non-blocking Google Fonts with `display=swap`; `<img>` alt test)
- **Asset savings:**
  - `src/assets/girl-after.png`: 1,153.8 KB -> **60.1 KB AVIF (-94.8%)** / **93.1 KB WebP (-91.9%)** (`1008×1200`)
  - `src/assets/girl-before.jpg`: 181.0 KB -> **86.0 KB AVIF (-52.5%)** / **112.8 KB WebP (-37.7%)** (`1008×1200`)
  - `src/assets/shape-2.png`: 133.1 KB -> **10.8 KB AVIF (-91.9%)** / **21.9 KB WebP (-83.5%)** (`900×900`)
  - `tools._slug` SSR chunk shrunk from **5,152.8 KB -> 572.1 KB (-88.9%)** via `React.lazy()` splitting of `PdfToolWorkspace` and `InteractiveToolWorkspace`
- **Files changed:**
  - `src/assets/girl-before.{webp,avif}`, `src/assets/girl-after.{webp,avif}`, `src/assets/shape-2.{webp,avif}` — generated modern image formats
  - `src/components/ScrollBeforeAfter.tsx` — `<picture>` AVIF/WebP/fallback with `width={1008} height={1200}`, `fetchPriority="high"`, eager loading for hero LCP
  - `src/components/ToolVisualShowcase.tsx`, `src/routes/index.tsx` — `<picture>` AVIF/WebP/fallback with `loading="lazy"`, `decoding="async"`, explicit dimensions, `alt=""` on decorative shape
  - `src/routes/tools.$slug.tsx` — `React.lazy()` + `<Suspense>` code-splitting for `InteractiveToolWorkspace` and `PdfToolWorkspace` (protected workspace files untouched)
  - `src/routes/__root.tsx` — non-render-blocking Google Fonts preload/swap (`Outfit` + `DM Sans`, trimmed weights, `display=swap`), deferred Razorpay SDK (`defer`), cleaned fallback root description
  - `scripts/test-images-alt.ts` & `package.json` (`test:alt`) — validates every rendered `<img>` across all 262 SSR pages has an explicit `alt` attribute (60 tags checked, 0 missing)
- **Lighthouse Mobile Results (local SSR production preview with gzip & immutable `/assets/` cache):**

| Route | Baseline Perf | After Perf | Baseline LCP | After LCP | Baseline FCP | After FCP | Baseline TBT | After TBT | CLS | SEO |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `/` | 56 | **75** | 6.90 s | **1.16 s** | 1.64 s | **1.16 s** | 838 ms | 1,340 ms | **0.000** | **100** |
| `/tools/remove-background` | 72 | 71 | 1.66 s | **1.11 s** | 1.66 s | **1.11 s** | 1,724 ms | 2,518 ms | **0.000** | **100** |
| `/pricing` | 76 | 73 | 1.66 s | **1.07 s** | 1.66 s | **1.07 s** | 1,117 ms | 1,771 ms | **0.000** | **100** |
| `/news/remove-background` | 81 | 80 | 1.50 s | **1.06 s** | 1.50 s | **1.06 s** | 769 ms | 871 ms | **0.000** | **100** |

- **Targets & Remaining Blockers:**
  - **LCP ≤ 2.5 s:** **PASSED** on all 4 pages (`1.06 s – 1.16 s`; homepage dropped from `6.90 s` to `1.16 s`).
  - **CLS ≤ 0.1:** **PASSED** on all 4 pages (`0.000`).
  - **INP / TBT proxy ≤ 200 ms:** **MISSED in lab mobile 4× CPU simulation** (TBT `871 ms – 2,518 ms`). Primary blockers: (1) shared root bundle (`index-*.js`, ~913 KB) hydrating `AdminStore`, `SiteHeader`, `SiteFooter`, `motion/react`, and the 123-tool registry eagerly on every route; (2) `RemovalProcess` + `ToolVisualShowcase` client hydration on `/tools/remove-background`; (3) third-party GA4 (`gtag.js`) and Razorpay Checkout SDK script evaluation. Further TBT reduction requires refactoring shared root state/catalog imports and lazy-loading checkout SDK only on payment actions (out of Phase 9's non-invasive scope due to payment/auth freeze).

---

## Phase 10 — New Draft Pages & API Pages (SI2, SI5) — 2026-12-15

- **Status:** Complete
- **Audit IDs addressed:** SI2 (5 product-verified draft landing/use-case pages, `noindex, nofollow`, excluded from sitemap, unlinked until owner approval), SI5 (`/api` and `/docs/api` reconciled against real endpoints in `src/lib/api/handler.ts`, `guard.ts`, and `pricing.ts`)
- **Files changed:**
  - `src/routes/how-we-handle-images.tsx`, `src/routes/batch-background-remover.tsx`, `src/routes/use-cases.product-photos.tsx`, `src/routes/use-cases.white-background.tsx`, `src/routes/use-cases.profile-photos.tsx` — created 5 draft pages (`PAGE_STATUS = "draft"`, `robots: "noindex, nofollow"`, unlinked from navigation/content, excluded from `sitemap.xml`)
  - `src/routeTree.gen.ts` — regenerated with the 5 draft routes
  - `src/routes/api.index.tsx` — replaced "4K resolution" with verified `6000×6000 px (36 MP / 30 MB)` and removed unverified "The Fastest" superlative
  - `src/routes/docs.api.tsx` — removed nonexistent "upscaling / batch" reference from `TechArticle` schema; added `X-API-Key` header docs, per-endpoint credit & `60 req/min` rate-limit table, `POST /api/v1/detect-faces`, `GET /api/v1/account`, `GET /api/v1/usage`, `GET /api/v1/health`, and `422 idempotency_payload_mismatch` error row
  - `scripts/validate-sitemap.mjs` — added all 5 draft routes to `FORBIDDEN_PATHS` so builds fail if any draft leaks into `sitemap.xml`
  - `DECISIONS-NEEDED.md` — logged the 5 draft pages for owner review & publish approval

---

## Phase 11 — AI Crawlers & `/llms.txt` (SI6) — 2026-12-15

- **Status:** Complete
- **Audit ID addressed:** SI6 (AI crawler policy documented; registry-generated `/llms.txt` with factual site description, core pages, and 15 priority tools, no hidden instructions)
- **Files changed:**
  - `scripts/generate-llms.ts` & `package.json` (`generate-llms`, wired into `postbuild`) — generates `public/llms.txt` cleanly from `src/lib/tools.ts`, `src/lib/priority-content.ts`, and `src/lib/company-config.ts`
  - `public/llms.txt` — generated output (14 core pages + 15 priority tools)
  - `src/server.ts` — serves `/llms.txt` with `Content-Type: text/plain; charset=utf-8` and cache headers
  - `DECISIONS-NEEDED.md` — recorded the AI crawler allow-via-`*` policy

---

## Phase 12 — Automated SEO Checks (`npm run seo:check`) — 2026-12-15

- **Status:** Complete
- **Files changed:**
  - `claims.config.json` — banned claims list (`no sign-up`, `zero tracking`, `4,000+ word`, `99.9%`, `1s avg`, `flagcdn.com`, `aggregateRating`, `Priority GPU`, `LOCAL ENGINE`, `In-Tab Private`, etc.)
  - `scripts/seo-check.ts` — unified automated check suite covering production guards, `robots.txt`, `sitemap.xml`, metadata rules, banned claims across all built SSR HTML, valid JSON-LD, HTML completeness (`<title>`, canonical, `<h1>`, body text), heading order (`<h2>` never before `<h1>`), internal links (no broken targets, no `/auth`, no `/search?q=`, no links to draft pages), and `<img>` `alt` attributes
  - `package.json` — added `prebuild` (`seo-check.ts --prebuild`) and `seo:check` (`seo-check.ts`)
  - `.github/workflows/ci.yml` — added `npm run seo:check` step after production build

---

## Phase 13 — Deployment Notes & Final Verification — 2026-12-15

- **Status:** Complete
- **Files changed:**
  - `DEPLOYMENT-NOTES.md` — full VPS deployment guide for `/var/www/bgtool`, PM2 `pm2 describe bgtool-web` verification note for untouched `deployment/ecosystem.config.cjs` (Addendum item 6), Nginx sync checklist, live `curl` verification commands, Google Search Console, Bing Webmaster Tools, and Rich Results Test steps
  - `SEO-CHANGELOG.md` — checked off all Definition of Done audit items (`T1–T8`, `C1–C7`, `O1–O6`, Schema, `SI2`, `SI4–SI6`, Automated Checks, Deployment)
  - `DECISIONS-NEEDED.md` — updated all Addendum items to Applied and consolidated remaining owner review items

---

## Claim Reconciliation Table (Phase 5 — Completed)

| Claim | Real Behaviour (Verified in Code) | Updated Copy / Implementation | Files Edited |
|---|---|---|---|
| **1. Sign-up / free credits** | `DISABLE_IP_TOOL_LIMIT_FOR_TESTING` set to `false` (enforced by `scripts/test-production-guards.mjs`). Guests get 5 free uses/day (+2 bonus on another tool); signed-in users get 10 daily Bronze Tokens. | All copy states 5 free guest uses/day without login, or 10 daily Bronze Tokens with a free account; removed contradictory "no sign-up" claims. | `src/lib/security/testing-config.ts`, `scripts/test-production-guards.mjs`, `src/lib/pricing-config.ts`, `src/routes/index.tsx`, `src/routes/pricing.tsx`, `src/components/Faq.tsx`, `src/lib/tools-catalog/image-and-ai-tools.ts`, `package.json` |
| **2. Where images are processed & kept** | Standard image & PDF tools run in the browser. AI tools (`remove-background`, `blur-face`, server `remove-watermark`, `/api/ocr`, `/api/v1/*`) process server-side in RAM on CPU (`CPUExecutionProvider`), discarded immediately, never archived or trained on. | Unified `PRIVACY_SUMMARY_TEXT` in `src/lib/pricing-config.ts`; removed false "GPU pipeline" and universal "local engine / in-tab" claims on AI tools; updated `/privacy` to match exactly. | `src/lib/pricing-config.ts`, `src/routes/privacy.tsx`, `src/routes/index.tsx`, `src/routes/models.tsx`, `src/routes/download.tsx`, `src/routes/cart.tsx`, `src/routes/contact.tsx`, `src/routes/developer.tsx`, `src/routes/image-tools.tsx`, `src/routes/terms.tsx`, `src/components/ToolVisualShowcase.tsx`, `src/components/showcase/ToolAnimatedVisuals.tsx`, `src/admin/lib/admin-store.ts`, `data/plans-config.json` |
| **3. Export resolution** | No plan-based downscaling; BG remover outputs full uploaded resolution up to 6000×6000 px / 36 MP / 30 MB on all tiers. | Removed Free "Standard quality" vs paid "Max 4K" contradiction; all plans consistently state original resolution up to 6000×6000 px / 30 MB. | `src/lib/pricing-config.ts`, `src/routes/pricing.tsx`, `src/routes/index.tsx`, `src/components/Faq.tsx`, `src/components/SiteFooter.tsx` |
| **4. Batch size limits** | BG remover: 1 file at a time; Rotate & Watermark: multi-image; PDF tools: 10 files (25 for 7 specific PDF tools); no plan-tier batch gating. | Removed "hundred product shots at once" and "Bulk editing up to 20 images"; stated real single-image vs multi-file/PDF limits accurately. | `src/routes/index.tsx`, `src/lib/pricing-config.ts`, `src/admin/lib/admin-store.ts`, `data/plans-config.json` |
| **5. "4,000+ word masterclass"** | Guides targeted 4,000 *characters*, not words (~1,100–1,400 words). | Removed "4,000+ word masterclass" callout on tool pages; replaced with plain `Read the full guide` link. | `src/routes/tools.$slug.tsx` |
| **6. "Zero tracking" & third-party requests** | Loads GA4 (`G-RP1JF6Q4TY`, kept per Addendum item 4), first-party `/api/telemetry`, Razorpay SDK, Google Fonts, Google Translate, unpkg PDF.js, Unsplash presets. Previously also called `flagcdn.com`. | Removed every "zero tracking" claim; disclosed GA4, `/api/telemetry`, Razorpay, fonts, and translate accurately in `/privacy`; replaced all `flagcdn.com` images with inline text badges and removed `flagcdn.com` from CSP. | `src/routes/privacy.tsx`, `src/routes/index.tsx`, `src/routes/pricing.tsx`, `src/routes/signup.tsx`, `src/routes/image-tools.tsx`, `src/routes/tools.index.tsx`, `src/routes/download.tsx`, `src/routes/auth.tsx`, `src/components/CurrencySwitcher.tsx`, `src/components/LanguageTranslator.tsx`, `src/components/CountrySelectModal.tsx`, `src/components/ServiceUnavailableDialog.tsx`, `src/lib/security/headers.ts` |
| **7. Unverifiable stats** | `99.9% Uptime`, `1s avg` / `Sub-Second`, and `4.9/5` (`184` reviews) were hardcoded with no measurement backing. | Removed all hardcoded `99.9%`, `1s avg`, `Sub-Second`, and `4.9/5` rating copy + `aggregateRating` JSON-LD; kept clean Product Hunt link without fake score. | `src/components/ProductHuntBadge.tsx`, `src/components/SiteFooter.tsx`, `src/routes/index.tsx`, `src/routes/pricing.tsx`, `src/routes/api.index.tsx`, `src/routes/developer.tsx`, `src/routes/image-tools.tsx`, `src/routes/terms.tsx`, `src/components/ToolVisualShowcase.tsx`, `src/lib/translator.ts` |
| **8. Pricing & Refund Consistency + SSR FAQs** | Medium plan omitted from footer/FAQ/JSON-LD; 100 Gold pack was ₹999 (corrected to ₹2,999 per Addendum A); draft refund note in `Faq.tsx`; Radix Accordion hid FAQ answers from SSR HTML. | Centralized all pricing in `src/lib/pricing-config.ts` (100 Gold = ₹2,999; starter = 5 Gold for ₹199; Medium included everywhere); applied exact Addendum B refund policy in `Faq.tsx` & `/terms`; converted `Faq.tsx` to native `<details>`/`<summary>` so all answers render in SSR HTML; used `<Faq excerpt />` on `/` and `/pricing` linking to `/faq`. | `src/lib/pricing-config.ts`, `src/routes/pricing.tsx`, `src/lib/security/payments-server.ts`, `src/components/SiteFooter.tsx`, `src/components/Faq.tsx`, `src/routes/terms.tsx`, `src/routes/index.tsx` |
