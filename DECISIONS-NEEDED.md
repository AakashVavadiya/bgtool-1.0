# Decisions Needed from Owner

This file logs every ambiguity, product discrepancy, or missing business fact uncovered during the SEO audit and remediation. Safe, conservative defaults are noted for each item.

---

## Discovered in Phase 0 (Read-Only Inspection)

### 1. Pre-existing Uncommitted Changes in Working Tree
- **Observed:** Before Phase 0 began, `git status` showed pre-existing modified/untracked files: `.gitignore`, `src/components/InteractiveToolWorkspace.tsx`, `src/components/PdfToolWorkspace.tsx`, and `desktop/`.
- **Safe default applied:** These files were left completely untouched and excluded from SEO commits. Please confirm whether they should stay uncommitted or be committed on a separate branch before merging SEO changes.

### 2. Guest Rate-Limit Testing Toggle Enabled in Source
- **Observed:** `src/lib/security/testing-config.ts:5` currently has `export const DISABLE_IP_TOOL_LIMIT_FOR_TESTING = true;` with a warning comment (`Must be set back to false before pushing code to GitHub!`).
- **Impact on SEO copy (Phase 5):** With this flag `false` (intended production behaviour), anonymous guests get 5 free uses/day (+2 bonus on another tool) and signed-in accounts get 10 free daily Bronze Tokens.
- **Safe default applied:** Per Rule 6 ("Do not touch payment, authentication or AI-processing logic"), we will **not** flip this flag automatically. Copy in Phase 5 will state the intended production behaviour conservatively ("Try free as a guest or sign in for 10 daily Bronze Tokens") unless you direct otherwise. **Owner action:** Verify whether `DISABLE_IP_TOOL_LIMIT_FOR_TESTING` should be set to `false` before production deploy.

### 3. Production PM2 Start Script Discrepancy
- **Observed:** `deployment/ecosystem.config.cjs:5` specifies `script: "node_modules/@tanstack/react-start/bin/start.js"`, which does **not** exist in `@tanstack/react-start@1.168.32`. `vite build` emits `dist/server/server.js` (Fetch API module), and `package.json` runs `vite preview` for preview.
- **Safe default applied:** Logged here so `DEPLOYMENT-NOTES.md` (Phase 13) reflects the exact command running on `/var/www/bgtool`. **Owner action:** Confirm what command PM2 currently runs for `bgtool-web` on the VPS (e.g., `npm run preview`, a custom Node server wrapper, or Nitro).

### 4. Pay-As-You-Go Gold Token Pricing Anomaly (75 vs 100 Pack)
- **Observed:** Both `src/routes/pricing.tsx:201-202` and `src/lib/security/payments-server.ts:138-139` list:
  - `75 Gold Tokens` = **₹2,499** (₹33.3/token)
  - `100 Gold Tokens` = **₹999** (₹9.99/token)
- **Safe default applied:** Per Rule 6, we will NOT change payment prices. In Phase 5, our centralized pricing config will reflect the exact prices currently charged in code and highlight `5 Gold Tokens from ₹199` (₹39.8/token). **Owner action:** Confirm whether the 100-token pack price (₹999) is intentional or a typo.

### 5. Refund Policy Placeholder in FAQ
- **Observed:** `src/components/Faq.tsx:37-38` currently displays literal draft text in production: `"Contact support within 7 days if no tokens were used. [Note: Policy subject to confirmation]"` with a visible badge `"Flagged for confirmation"`.
- **Safe default applied:** In Phase 5 we will remove the internal `[Note: ...]` / `Flagged for confirmation` tag and align wording with `/terms` (or remove the unconfirmed 7-day promise if `/terms` says non-refundable). **Owner action:** Confirm the official refund policy for unused token packs/subscriptions.

### 6. Google Analytics 4 (`G-RP1JF6Q4TY`) & First-Party Telemetry vs "Zero Tracking"
- **Observed:** `src/routes/__root.tsx:65-70` loads Google Analytics 4 (`G-RP1JF6Q4TY`) and `src/lib/telemetry.ts:108` sends pageviews + 20s heartbeats to `/api/telemetry`.
- **Safe default applied:** In Phase 5, all "Zero tracking" claims will be replaced with an accurate statement (e.g., we do not sell your data, run ad trackers, or store/train on your uploaded images; we use basic analytics and security telemetry). **Owner action:** Confirm whether you want to keep GA4 (`G-RP1JF6Q4TY`) or remove it.

### 7. Dedicated `/faq` Page vs `/pricing#faq`
- **Observed:** `/faq` is a real standalone route (`src/routes/faq.tsx`, HTTP 200), but `SiteHeader.tsx:19`, `SiteFooter.tsx:269`, and `search.tsx:143` link to `/pricing#faq`.
- **Safe default applied:** Per Phase 2 item 5, since `/faq` is a real page (not a redirect), we will keep `/faq` in the sitemap, add a proper `<h1>` to it, and ensure its FAQ answers render in initial HTML. **Owner action:** Confirm whether header/footer FAQ links should point to `/faq` or stay on `/pricing#faq`.

### 8. Company Entity, Address, Social Profiles & Named Guide Author (Needed for Phase 6 & 8)
- **Observed:** Currently visible in repo: brand `bg.tools`, parent/creator `Upanishad`, developers `Aakash Vavadiya` (`https://github.com/AakashVavadiya`, `https://linkedin.com/in/aakash-vavadiya`) and `Piyush Chodvadiya`, support email `Support@bg.tools`, Product Hunt URL `https://www.producthunt.com/products/bg-tools`, logo `/logo.png` & `/brand/upanishad-logo.png`. Missing: registered legal entity name, street/registered business address, official social URLs for `bg.tools` (X/Twitter, Instagram, LinkedIn, etc.), and whether guides should use a named author.
- **Safe default applied:** Per Rule 3, we will only render verified fields in `/about`, footer, and schema, omit missing fields, and keep guide bylines as `bg.tools team` until supplied.
