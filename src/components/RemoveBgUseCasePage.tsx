import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight, Info, ShieldCheck, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SITE_FACTS } from "@/config/siteFacts";
import { REMOVE_BG_USE_CASE_LIST, type RemoveBgUseCase } from "@/seo/useCases";
import girlBeforeAvif from "@/assets/girl-before.avif";
import girlBeforeWebp from "@/assets/girl-before.webp";
import girlBeforeJpg from "@/assets/girl-before.jpg";
import girlAfterAvif from "@/assets/girl-after.avif";
import girlAfterWebp from "@/assets/girl-after.webp";
import girlAfterPng from "@/assets/girl-after.png";

interface RemoveBgUseCasePageProps {
  useCase: RemoveBgUseCase;
}

export function RemoveBgUseCasePage({ useCase }: RemoveBgUseCasePageProps) {
  const siblingUseCases = REMOVE_BG_USE_CASE_LIST.filter((u) => u.slug !== useCase.slug);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <SiteHeader />

      <main className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
        {/* Breadcrumbs + Hero */}
        <section className="space-y-5 border-b border-border pb-10">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            <Link to="/" className="hover:text-foreground transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link to="/tools" className="hover:text-foreground transition-colors">
              Tools
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <a href="/tools/ai" className="hover:text-foreground transition-colors">
              AI Tools
            </a>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link
              to="/tools/$slug"
              params={{ slug: "remove-background" }}
              className="hover:text-foreground transition-colors"
            >
              Remove Background
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-foreground">{useCase.shortLabel}</span>
          </nav>

          <div className="space-y-4">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-foreground">
              {useCase.h1}
              <span className="text-accent">.</span>
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-3xl">
              {useCase.intro}
            </p>
          </div>

          {useCase.scopeNote && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-800 dark:text-amber-200 leading-relaxed">
              <Info className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{useCase.scopeNote}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/tools/$slug"
              params={{ slug: "remove-background" }}
              className="inline-flex items-center gap-2 rounded-xl bg-foreground px-5 py-3 text-xs sm:text-sm font-bold text-background hover:opacity-90 transition-opacity"
            >
              <Sparkles className="h-4 w-4" />
              <span>Open Remove Background Tool</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="/tools/ai"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-xs sm:text-sm font-bold text-foreground hover:border-accent transition-colors"
            >
              <span>Explore All AI Tools</span>
            </a>
          </div>
        </section>

        {/* Real Repo Visual Example */}
        <section className="space-y-3">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-foreground">
            Real Sample Preview
          </h2>
          {useCase.demoType === "portrait-before-after" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <figure className="overflow-hidden rounded-2xl border border-border bg-card p-3 space-y-2">
                <picture>
                  <source srcSet={girlBeforeAvif} type="image/avif" />
                  <source srcSet={girlBeforeWebp} type="image/webp" />
                  <img
                    src={girlBeforeJpg}
                    alt={`Original image before cutout — ${useCase.demoImageAlt}`}
                    width={640}
                    height={480}
                    loading="lazy"
                    className="w-full h-64 object-cover rounded-xl"
                  />
                </picture>
                <figcaption className="text-xs font-semibold text-muted-foreground">
                  Before: Original uploaded portrait
                </figcaption>
              </figure>
              <figure className="overflow-hidden rounded-2xl border border-border bg-card p-3 space-y-2">
                <picture>
                  <source srcSet={girlAfterAvif} type="image/avif" />
                  <source srcSet={girlAfterWebp} type="image/webp" />
                  <img
                    src={girlAfterPng}
                    alt={`Transparent PNG cutout after removal — ${useCase.demoImageAlt}`}
                    width={640}
                    height={480}
                    loading="lazy"
                    className="w-full h-64 object-contain rounded-xl bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:12px_12px]"
                  />
                </picture>
                <figcaption className="text-xs font-semibold text-muted-foreground">
                  After: Transparent PNG cutout ready for white or custom backdrop
                </figcaption>
              </figure>
            </div>
          ) : (
            <figure className="overflow-hidden rounded-2xl border border-border bg-card p-4 space-y-2.5 max-w-xl">
              <img
                src={useCase.demoImageSrc}
                alt={useCase.demoImageAlt}
                width={640}
                height={360}
                loading="lazy"
                className="w-full max-h-64 object-contain rounded-xl bg-muted/40 p-2"
              />
              <figcaption className="text-xs text-muted-foreground font-medium">
                {useCase.demoCaption}
              </figcaption>
            </figure>
          )}
          <p className="text-xs text-muted-foreground">{useCase.demoCaption}</p>
        </section>

        {/* 4-Step Workflow */}
        <section className="space-y-5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
            Step-by-Step Workflow
          </h2>
          <ol className="grid gap-4 sm:grid-cols-2">
            {useCase.steps.map((step, idx) => (
              <li
                key={step.title}
                className="rounded-2xl border border-border bg-card/70 p-5 space-y-2"
              >
                <span className="inline-flex rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-accent">
                  Step 0{idx + 1}
                </span>
                <h3 className="font-display text-base font-bold text-foreground">
                  {step.title}
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {step.text}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* Practical Tips + Verified Specs */}
        <section className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-foreground">
              Practical Edge &amp; Quality Tips
            </h2>
            <div className="space-y-3">
              {useCase.tips.map((tip) => (
                <div
                  key={tip.heading}
                  className="rounded-2xl border border-border bg-card/60 p-4 space-y-1.5"
                >
                  <h3 className="font-display text-sm sm:text-base font-bold text-foreground">
                    {tip.heading}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {tip.text}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-foreground">
              Verified Limits &amp; Privacy
            </h2>
            <div className="rounded-2xl border border-border bg-card/60 p-5 space-y-3 text-xs sm:text-sm">
              <div className="flex justify-between gap-4 border-b border-border/60 pb-2">
                <span className="text-muted-foreground">Accepted formats</span>
                <span className="font-semibold text-foreground">PNG, JPG, WebP</span>
              </div>
              <div className="flex justify-between gap-4 border-b border-border/60 pb-2">
                <span className="text-muted-foreground">Maximum file size</span>
                <span className="font-semibold text-foreground">{SITE_FACTS.maxFileSizeLabel}</span>
              </div>
              <div className="flex justify-between gap-4 border-b border-border/60 pb-2">
                <span className="text-muted-foreground">Maximum resolution</span>
                <span className="font-semibold text-foreground">{SITE_FACTS.maxResolutionLabel}</span>
              </div>
              <div className="flex justify-between gap-4 border-b border-border/60 pb-2">
                <span className="text-muted-foreground">Free tier</span>
                <span className="font-semibold text-foreground">
                  {SITE_FACTS.guestFreeUsesPerDay} guest/day · {SITE_FACTS.signedInDailyBronzeTokens} Bronze/day
                </span>
              </div>
              <div className="flex items-start gap-2 pt-1 text-xs text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Uploaded over encrypted HTTPS, processed in temporary server memory (RAM), and discarded immediately after returning your watermark-free PNG.
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Companion Tools */}
        <section className="space-y-4 pt-4 border-t border-border">
          <h2 className="font-display text-2xl font-bold text-foreground">
            Recommended Next Tools
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {useCase.companionTools.map((c) => (
              <Link
                key={c.slug}
                to="/tools/$slug"
                params={{ slug: c.slug }}
                className="group rounded-2xl border border-border bg-card/60 p-4 hover:border-accent transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-foreground group-hover:text-accent">
                    {c.anchor}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-accent shrink-0" />
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{c.reason}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* FAQs */}
        <section className="space-y-4 pt-4 border-t border-border">
          <h2 className="font-display text-2xl font-bold text-foreground">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {useCase.faq.map((item) => (
              <details
                key={item.q}
                open
                className="rounded-2xl border border-border bg-card/60 p-5"
              >
                <summary className="cursor-pointer font-display text-sm sm:text-base font-bold text-foreground">
                  {item.q}
                </summary>
                <p className="mt-2.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Sibling Use-Case Links */}
        <section className="space-y-3 pt-4 border-t border-border">
          <h2 className="font-display text-xl font-bold text-foreground">
            More Background Removal Workflows
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {siblingUseCases.map((other) => (
              <a
                key={other.slug}
                href={other.path}
                className="rounded-xl border border-border bg-card/60 px-3.5 py-2 text-xs font-semibold text-foreground hover:border-accent hover:text-accent transition-colors"
              >
                {other.anchorLabel}
              </a>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
