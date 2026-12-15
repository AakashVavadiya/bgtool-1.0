import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { COMPANY_CONFIG } from "@/lib/company-config";
import { PRIVACY_SUMMARY_TEXT, REFUND_POLICY_TEXT } from "@/lib/pricing-config";
import { tools } from "@/lib/tools";
import { buildPageMeta, buildBreadcrumbsSchema } from "@/lib/seo";
import { ArrowUpRight, Mail, ShieldCheck, Layers, Users } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () =>
    buildPageMeta({
      title: "About bg.tools & Upanishad Studio | bg.tools",
      description:
        "Learn who builds bg.tools, how our browser and in-memory AI tools handle your images and PDFs, and how to contact our support team.",
      path: "/about",
      jsonLd: [
        buildBreadcrumbsSchema([
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ]),
      ],
    }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <div>
        <SiteHeader />

        <main className="mx-auto max-w-4xl px-5 sm:px-8 py-12 md:py-20 space-y-12">
          <nav
            aria-label="Breadcrumb"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            <Link to="/" className="hover:underline">Home</Link>
            <span>/</span>
            <span className="text-foreground">About</span>
          </nav>

          <header className="space-y-4">
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight">
              About {COMPANY_CONFIG.brandName}
              <span className="text-accent">.</span>
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
              <strong>{COMPANY_CONFIG.brandName}</strong> is an online image and PDF toolkit created by{" "}
              <strong>{COMPANY_CONFIG.studioName}</strong>. It brings together {tools.length} focused utilities—from
              ONNX-powered AI background removal to browser-side PDF editing and format conversion—without watermarks or
              heavy desktop installs.
            </p>
          </header>

          <section className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-3xl border border-border bg-card p-6 space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent">
                <Layers className="h-5 w-5" />
              </div>
              <h2 className="font-display text-xl font-bold">How the Tools Work</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{PRIVACY_SUMMARY_TEXT}</p>
            </div>

            <div className="rounded-3xl border border-border bg-card p-6 space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h2 className="font-display text-xl font-bold">Straightforward Billing &amp; Refunds</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Try up to 5 free guest uses per day or sign in for 10 daily Bronze Tokens. Paid Silver subscriptions and
                never-expiring Gold Token packs start at ₹199 for 5 tokens. {REFUND_POLICY_TEXT}
              </p>
            </div>
          </section>

          <section className="rounded-3xl border border-border bg-card p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2.5">
              <Users className="h-5 w-5 text-accent" />
              <h2 className="font-display text-2xl font-bold">Team &amp; Studio</h2>
            </div>

            <dl className="grid gap-4 sm:grid-cols-2 text-sm">
              <div>
                <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Product</dt>
                <dd className="mt-1 font-semibold">{COMPANY_CONFIG.brandName}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Studio</dt>
                <dd className="mt-1 font-semibold">{COMPANY_CONFIG.studioName}</dd>
              </div>
              {COMPANY_CONFIG.legalName && (
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Legal Entity</dt>
                  <dd className="mt-1 font-semibold">{COMPANY_CONFIG.legalName}</dd>
                </div>
              )}
              {COMPANY_CONFIG.address && (
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Address</dt>
                  <dd className="mt-1 font-semibold">{COMPANY_CONFIG.address}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Support Email</dt>
                <dd className="mt-1">
                  <a
                    href={`mailto:${COMPANY_CONFIG.supportEmail}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-foreground underline underline-offset-2 hover:text-accent"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>{COMPANY_CONFIG.supportEmail}</span>
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Founders</dt>
                <dd className="mt-1 font-semibold">
                  {COMPANY_CONFIG.founders.map((f) => `${f.name} (${f.role})`).join(" · ")}
                </dd>
              </div>
            </dl>

            <div className="pt-4 border-t border-border flex flex-wrap items-center gap-3">
              {COMPANY_CONFIG.socialLinks.map((s) => (
                <a
                  key={s.url}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-xs font-bold hover:border-accent hover:text-accent transition-colors"
                >
                  <span>{s.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              ))}
              <Link
                to="/developer"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-xs font-bold hover:border-accent hover:text-accent transition-colors"
              >
                <span>Meet the Developers</span>
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-1.5 rounded-full bg-foreground text-background px-4 py-2 text-xs font-bold hover:opacity-90 transition-opacity"
              >
                <span>Contact Support</span>
              </Link>
            </div>
          </section>
        </main>
      </div>

      <SiteFooter />
    </div>
  );
}
