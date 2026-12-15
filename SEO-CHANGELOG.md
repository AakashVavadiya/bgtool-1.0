# bg.tools SEO Remediation Changelog

Tracks all SEO fixes applied from the 2026-12-15 external audit, mapped by Audit ID (`T1–T8`, `C1–C7`, `O1–O6`, `SI2`, `SI4–SI6`).

## Definition of Done Checklist

- [ ] **T1–T8**: robots.txt, sitemap, rendering, status codes, redirects, headers done and tested
- [ ] **C1, C5, C7**: contradictory claims reconciled, pricing in one config, unverifiable stats removed or data-driven
- [ ] **C2, C3, C4, C6**: templates fixed, 15 priority pages rewritten, `INDEX_ONLY_REVIEWED_GUIDES` flag in place, trust pages added
- [ ] **O1–O6**: metadata rules enforced by tests, meta keywords removed, heading order & anchor text fixed, homepage tool list rendered once
- [ ] **Schema**: valid JSON-LD on home, tools, and guides; zero `aggregateRating` / `Review` markup
- [ ] **Performance & Images (SI4)**: Lighthouse mobile baseline & post-fix metrics recorded; hero images WebP/AVIF; alt text enforced
- [ ] **New & API Pages (SI2, SI5)**: draft pages created (`noindex`, unlinked); `/api` and `/docs/api` verified against real endpoints
- [ ] **AI Crawlers & `llms.txt` (SI6)**: policy documented; `/llms.txt` generated from registries
- [ ] **Automated Checks**: `npm run seo:check` passing in prebuild & CI; `DECISIONS-NEEDED.md` complete
- [ ] **Deployment**: `DEPLOYMENT-NOTES.md` written with verified VPS steps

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

## Claim Reconciliation Table (To Be Updated in Phase 5)

| Claim | Real Behaviour (from Phase 0) | Target Wording / Fix | Files Edited |
|---|---|---|---|
| Sign-up / free credits | Guests: 5 free uses/day (+2 bonus on another tool) via cookie/IP (currently bypassed by `DISABLE_IP_TOOL_LIMIT_FOR_TESTING = true`); Free account: 10 daily Bronze Tokens | Pending Phase 5 | — |
| Where images are processed & kept | AI tools (`remove-background`, fallback `remove-watermark`, `blur-face`, `detect-faces`, `/api/ocr`) process server-side in RAM on CPU (`CPUExecutionProvider`), discarded immediately; standard image/PDF tools run in browser | Pending Phase 5 | — |
| Export resolution | No plan-based downscaling; BG remover outputs full original resolution up to 6000×6000 px / 36 MP / 30 MB | Pending Phase 5 | — |
| Batch size limits | BG remover: 1 image at a time; `rotate-image` & `watermark-image`: multi-file; PDF tools: 10 or 25 files max; no plan-tier gating | Pending Phase 5 | — |
| "4,000+ word masterclass" | Guides target 4,000 *characters* (~1,100–1,400 words) | Pending Phase 5 | — |
| "Zero tracking" | GA4 (`G-RP1JF6Q4TY`), first-party `/api/telemetry`, Google Translate, Razorpay SDK, `flagcdn.com`, Google Fonts | Pending Phase 5 | — |
| Unverifiable stats (`99.9%`, `1s avg`, `4.9/5`) | Hardcoded strings; custom SVG Product Hunt badge + hardcoded `aggregateRating` (184 reviews) | Pending Phase 5 | — |
| Pricing & FAQ consistency | Medium plan missing from footer/FAQ/JSON-LD; Gold starts at 5 tokens for ₹199; Radix Accordion hides FAQ answers from SSR HTML | Pending Phase 5 | — |
