# Decisions Needed from Owner

This file logs every ambiguity, product discrepancy, or missing business fact uncovered during the SEO audit and remediation, along with owner decisions from the Addendum and any remaining open inputs.

---

## Owner Decisions Received (Addendum + Follow-up — 2026-12-15)

| # | Topic | Owner Decision | Status |
|---|---|---|---|
| 0 | Branch & Protected Files | Work on branch `seo-remediation`. Do NOT touch or commit `.gitignore`, `src/components/InteractiveToolWorkspace.tsx`, `src/components/PdfToolWorkspace.tsx`, `desktop/`. | **Applied** |
| 1 | `DISABLE_IP_TOOL_LIMIT_FOR_TESTING` | Set to `false` in `src/lib/security/testing-config.ts` and fail build if `true`. Copy reflects production behaviour: guests get 5 free uses/day, signed-in users get 10 daily Bronze Tokens. | **Applied** (Phase 5; wired into `seo:check` in Phase 12) |
| 2 | Gold Token 100-Pack Price | Set `100 Gold Tokens` pack to **₹2,999** in `src/routes/pricing.tsx` and `src/lib/security/payments-server.ts`, build central pricing config from corrected values, and **show diff separately before committing**. | **Approved & Applied** (Phase 5) |
| 3 | Official Refund Policy | `"Refund within 7 days of purchase if no tokens were used. Monthly plans can be cancelled anytime, with no refund for the current billing period. Duplicate or failed-payment charges are refunded."` Remove draft note/badge from `Faq.tsx` and align `/terms`. | **Applied** (Phase 5) |
| 4 | Analytics (GA4) | **Keep GA4 (`G-RP1JF6Q4TY`)**. Inventory GA4 and `/api/telemetry` in Phase 5 item 6, remove "zero tracking", update `/privacy` to match. | **Applied** (Phase 5) |
| 5 | `/faq` vs `/pricing#faq` | Link header, footer, and `search.tsx` to `/faq`. Keep `/faq` as a real page with `<h1>` and SSR answers; avoid duplicate FAQ content with `/pricing` (short excerpt + link). | **Applied** (Phases 2 & 5) |
| 6 | `deployment/ecosystem.config.cjs` | Do NOT edit `ecosystem.config.cjs`. Document script-path mismatch in `DEPLOYMENT-NOTES.md` and note owner will verify via `pm2 describe bgtool-web`. | **Applied** (Phase 13 — documented in `DEPLOYMENT-NOTES.md`, file untouched) |
| 7 | `INDEX_ONLY_REVIEWED_GUIDES` | Set default to `false` for now; owner will decide after checking Search Console. | **Applied** (Phase 6) |
| 8 | Company Details & Bylines | Use only verified repo facts (`bg.tools`, `Upanishad`, `Support@bg.tools`, GitHub/Product Hunt URLs). Guide bylines stay `bg.tools team`. | **Applied** (Phases 6 & 8) |
| C | Tool Page Heading Order | Approved: move `<h1>` above upload zone in `src/routes/tools.$slug.tsx` or restyle `RemovalProcess.tsx`; do not touch protected workspace files. | **Applied** (Phase 7) |

---

## Remaining Open Decisions for Later Review

- **15 Priority Tools & Guides Content + Metadata (`needs-human-review`, Phases 4 & 6):** Custom `metaTitle`, `metaDescription` (`src/lib/tool-metadata.ts`), and rewritten tool/guide content (`src/lib/priority-content.ts`) for the 15 priority tools (`remove-background`, `upscale-image`, `remove-watermark`, `compress-image`, `image-to-text-ocr`, `blur-face`, `photo-editor`, `crop-image`, `resize-image`, `merge-pdf`, `image-to-pdf`, `convert-to-jpg`, `pdf-to-word`, `sign-pdf`, `heic-to-pdf`) are flagged `needs-human-review`.
- **`INDEX_ONLY_REVIEWED_GUIDES` Flag (`src/lib/news.ts`, Addendum item 7):** Default set to `false` so all 123 guides remain indexable for now. Flip to `true` after reviewing Google Search Console impressions if you want unreviewed guides set to `noindex, follow` and excluded from `sitemap.xml`.
- **Tiny Converters (Phase 6 item 7):** Binary, hex, octal, decimal, ASCII, and Base64 image converter pages remain indexable for now; review Search Console impressions before deciding whether to consolidate or noindex them.
- **VPS PM2 command (`pm2 describe bgtool-web`):** Owner will verify on the VPS before running the Phase 13 deployment checklist.
- **5 Draft Pages Awaiting Publish Approval (Phase 10):** Created `/how-we-handle-images`, `/batch-background-remover`, `/use-cases/product-photos`, `/use-cases/white-background`, and `/use-cases/profile-photos` with `PAGE_STATUS = "draft"`, `noindex, nofollow`, excluded from `sitemap.xml`, and unlinked from all pages. To publish any page, remove the draft banner and `robots: "noindex, nofollow"`, remove it from `FORBIDDEN_PATHS` in `scripts/validate-sitemap.mjs`, add it to `CORE_ROUTES` in `scripts/generate_sitemap.ts`, and link it from navigation/relevant tool pages.
- **Company Legal Name, Street Address & Named Guide Author (Phase 6):** `COMPANY_CONFIG.legalName` and `COMPANY_CONFIG.address` remain `null` (omitted from `/about` and footer) and guide bylines remain `bg.tools team` until supplied by the owner.
- **AI Crawler Policy (Phase 11, SI6):** Kept current default policy — AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended, etc.) are **allowed** on public pages through the unified `User-agent: *` group in `public/robots.txt` while respecting all 11 private/API `Disallow` rules. Optional `/llms.txt` is generated at build time from the tool and company registries with zero hidden instructions. Let us know if you ever want to disallow specific AI training bots.

