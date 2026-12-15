import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { buildPageMeta } from "@/lib/seo";
import {
  PRICING_CONFIG,
  PAYG_PACKS,
  GUEST_DAILY_USES,
  FREE_ACCOUNT_DAILY_BRONZE_TOKENS,
  MAX_UPLOAD_MB,
  MAX_RESOLUTION_LABEL,
} from "@/lib/pricing-config";

export const PAGE_STATUS = "draft" as const;

export const Route = createFileRoute("/batch-background-remover")({
  head: () =>
    buildPageMeta({
      title: "Batch Background Removal & Multi-File Limits (Draft) | bg.tools",
      description:
        "Exact multi-file limits across bg.tools web tools and the REST API, plus credit plans for high-volume background removal workflows.",
      path: "/batch-background-remover",
      robots: "noindex, nofollow",
    }),
  component: BatchBackgroundRemoverPage,
});

function BatchBackgroundRemoverPage() {
  const starterPack = PAYG_PACKS[0]!;
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <SiteHeader />

      <main className="mx-auto w-full max-w-4xl px-6 py-16 md:py-24 space-y-12">
        <header className="space-y-4 border-b border-border pb-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            Draft Page · Not Indexed
          </div>
          <h1 className="font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Batch Background Removal &amp; Multi-File Limits
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Here are the exact per-tool batch limits and API throughput quotas currently enforced in bg.tools, without inflated marketing caps.
          </p>
        </header>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold">
            Current Multi-File Support by Workflow
          </h2>
          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-secondary/40 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Workflow</th>
                  <th className="px-4 py-3">Files per Action</th>
                  <th className="px-4 py-3">Per-File Cap</th>
                  <th className="px-4 py-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs sm:text-sm">
                <tr>
                  <td className="px-4 py-3 font-semibold">Web AI Background Remover</td>
                  <td className="px-4 py-3">1 image at a time</td>
                  <td className="px-4 py-3">{MAX_UPLOAD_MB} MB · {MAX_RESOLUTION_LABEL}</td>
                  <td className="px-4 py-3 text-muted-foreground">Includes interactive brush/erase refinement and backdrop editor before PNG export.</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold">REST API (`/api/v1/remove-background`)</td>
                  <td className="px-4 py-3">Up to 60 requests / minute per key</td>
                  <td className="px-4 py-3">{MAX_UPLOAD_MB} MB · {MAX_RESOLUTION_LABEL}</td>
                  <td className="px-4 py-3 text-muted-foreground">Best option for scripted batch processing of product catalogs (1 credit per image).</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold">Rotate Image &amp; Add Watermark</td>
                  <td className="px-4 py-3">Multiple images in browser</td>
                  <td className="px-4 py-3">Browser memory bound</td>
                  <td className="px-4 py-3 text-muted-foreground">Runs locally in your browser tab.</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold">PDF Tools (Merge, Image to PDF, etc.)</td>
                  <td className="px-4 py-3">10 files (25 files on select PDF tools)</td>
                  <td className="px-4 py-3">Browser memory bound</td>
                  <td className="px-4 py-3 text-muted-foreground">Enforced consistently across all account tiers.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold">
            Credit Allowance Across Plans
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Export quality is identical across every tier ({MAX_RESOLUTION_LABEL}, transparent PNG, no watermark). Plans differ by monthly or permanent credit volume:
          </p>
          <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
            <li><strong className="text-foreground">Guest / Free Account:</strong> {GUEST_DAILY_USES} free uses/day without login, or {FREE_ACCOUNT_DAILY_BRONZE_TOKENS} daily Bronze Tokens with a free account.</li>
            <li><strong className="text-foreground">Lite Monthly:</strong> {PRICING_CONFIG.lite.monthlyCredits} Silver Tokens/month (₹{PRICING_CONFIG.lite.monthlyPrice}/mo).</li>
            <li><strong className="text-foreground">Medium Monthly:</strong> {PRICING_CONFIG.medium.monthlyCredits} Silver Tokens/month (₹{PRICING_CONFIG.medium.monthlyPrice}/mo).</li>
            <li><strong className="text-foreground">Pro Monthly:</strong> {PRICING_CONFIG.pro.monthlyCredits} Silver Tokens/month (₹{PRICING_CONFIG.pro.monthlyPrice}/mo).</li>
            <li><strong className="text-foreground">Pay-as-you-go Gold Packs:</strong> Never expire, starting at {starterPack.label} for ₹{starterPack.price} up to 8,000 Gold Tokens.</li>
          </ul>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/tools/$slug"
              params={{ slug: "remove-background" }}
              className="rounded-xl bg-foreground px-5 py-2.5 text-xs font-bold text-background hover:opacity-90"
            >
              Open Remove Background
            </Link>
            <Link
              to="/docs/api"
              className="rounded-xl border border-border bg-card px-5 py-2.5 text-xs font-bold hover:border-foreground/40"
            >
              Read REST API Docs
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
