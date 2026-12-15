# Decisions Needed from Owner

This file logs every ambiguity, product discrepancy, or missing business fact uncovered during the SEO audit and remediation, along with owner decisions from the Addendum and any remaining open inputs.

---

## Owner Decisions Received (Addendum — 2026-12-15)

| # | Topic | Owner Decision | Status |
|---|---|---|---|
| 0 | Branch & Protected Files | Work on branch `seo-remediation`. Do NOT touch or commit `.gitignore`, `src/components/InteractiveToolWorkspace.tsx`, `src/components/PdfToolWorkspace.tsx`, `desktop/`. | **Applied** (branch `seo-remediation` created; protected files untouched) |
| 1 | `DISABLE_IP_TOOL_LIMIT_FOR_TESTING` | Set to `false` in `src/lib/security/testing-config.ts` and fail build if `true`. Copy reflects production behaviour: guests get 5 free uses/day, signed-in users get 10 daily Bronze Tokens. | Queued for Phase 5 & Phase 12 |
| 4 | Analytics (GA4) | **Keep GA4 (`G-RP1JF6Q4TY`)**. Inventory GA4 and `/api/telemetry` in Phase 5 item 6, remove "zero tracking", update `/privacy` to match. | Queued for Phase 5 |
| 5 | `/faq` vs `/pricing#faq` | Link header, footer, and `search.tsx` to `/faq`. Keep `/faq` as a real page with `<h1>` and SSR answers; avoid duplicate FAQ content with `/pricing` (short excerpt + link). | Queued for Phase 2 / 5 / 7 |
| 6 | `deployment/ecosystem.config.cjs` | Do NOT edit `ecosystem.config.cjs`. Document script-path mismatch in `DEPLOYMENT-NOTES.md` and note owner will verify via `pm2 describe bgtool-web`. | Queued for Phase 13 |
| 7 | `INDEX_ONLY_REVIEWED_GUIDES` | Set default to `false` for now; owner will decide after checking Search Console. | Queued for Phase 6 |
| 8 | Company Details & Bylines | Use only verified repo facts (`bg.tools`, `Upanishad`, `Support@bg.tools`, GitHub/Product Hunt URLs). Guide bylines stay `bg.tools team`. | Queued for Phase 6 & Phase 8 |

---

## Still Needed Before Phase 5 (Unfilled `[EDIT: ...]` Placeholders in Addendum)

### A. Gold Token 100-Pack Price (Addendum Item 2)
- **Current code (`src/routes/pricing.tsx:201-202` & `src/lib/security/payments-server.ts:138-139`):**
  - `75 Gold Tokens` = ₹2,499
  - `100 Gold Tokens` = ₹999 *(anomalous vs 75-pack)*
- **Needed:** Exact corrected INR price for the `100 Gold Tokens` pack (your addendum still contained `[EDIT: correct price for the 100-token pack]`). Per your instruction, once provided we will update `pricing.tsx` + `payments-server.ts`, build the central pricing config, and show you that diff separately before committing.

### B. Official Refund Policy (Addendum Item 3)
- **Current code (`src/components/Faq.tsx:37-38`):** `"Contact support within 7 days if no tokens were used. [Note: Policy subject to confirmation]"` + badge `"Flagged for confirmation"`.
- **Needed:** Exact refund policy wording to use across `Faq.tsx` and `/terms` (your addendum still contained `[EDIT: your policy]`).

---

## Remaining Notes for Later Phases

### C. Heading Order in Protected Workspace Files (Phase 7)
- **Observed in Phase 0:** `src/components/PdfToolWorkspace.tsx:5507` renders an `<h2>` ("Select PDF File or Drag & Drop Here") above the tool page `<h1>` (similar to `RemovalProcess.tsx:676`).
- **Constraint:** Addendum item 0 forbids touching `src/components/PdfToolWorkspace.tsx` and `src/components/InteractiveToolWorkspace.tsx`.
- **Safe default plan:** In Phase 7 we will move the tool page `<h1>` hero section above the upload zone in `src/routes/tools.$slug.tsx` (or restyle `RemovalProcess.tsx` without touching `PdfToolWorkspace.tsx` / `InteractiveToolWorkspace.tsx`) so `<h1>` always precedes any `<h2>` without modifying any protected file.
