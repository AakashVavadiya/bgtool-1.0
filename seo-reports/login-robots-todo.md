# TODO: Re-add `Disallow: /login$` to `robots.txt` After De-Indexing

- **Created:** 2026-12-17
- **Review window:** 4 to 8 weeks after Deploy A (target review: **mid-January to mid-February 2027**)
- **Current state:**
  - `Disallow: /login$` is intentionally **omitted** from `public/robots.txt` (maintained in `scripts/generate_sitemap.ts` and validated in `scripts/test-robots.mjs`) so Googlebot can crawl `/login` and `/login?redirect=...` and read the `noindex` directives.
  - `/login` and `/login?redirect=...` return HTTP `200` directly on `https://bg.tools` with both `X-Robots-Tag: noindex, follow` and `<meta name="robots" content="noindex, follow">`.
  - `www.bg.tools/login?redirect=...` returns a 1-hop `301` to `https://bg.tools/login?redirect=...` with `X-Robots-Tag: noindex, follow` on both the redirect and final `200` response.
  - `/login` is excluded from `sitemap.xml` / `sitemap-pages.xml`.
- **Action to take after 4–8 weeks:**
  1. Run Google Search Console **URL Inspection** on `https://bg.tools/login` and check the Pages report for any indexed `/login` or `/login?redirect=...` URLs.
  2. **Only after** Search Console confirms `/login` (and its query variants) are no longer indexed:
     - Re-add `Disallow: /login$` in `scripts/generate_sitemap.ts` (under the wildcard + AI-search bot block).
     - Move `/login` and `/login?redirect=%2Faccount` from `PUBLIC_MUST_ALLOW_PATHS` to `PRIVATE_MUST_BLOCK_PATHS` and add `"/login$"` to `REQUIRED_DISALLOWS` in `scripts/test-robots.mjs`.
     - Rebuild (`npm run build && npm run seo:check`) and deploy.
