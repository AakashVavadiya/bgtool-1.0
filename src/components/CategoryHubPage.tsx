import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, ChevronRight, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import {
  HUB_LIST,
  getDescriptiveToolAnchor,
  getToolsForHub,
  type HubDefinition,
} from "@/seo/hubs";
import { TOOL_SEO } from "@/seo/toolSeo";

export interface HubUseCaseLink {
  path: string;
  label: string;
  summary: string;
}

interface CategoryHubPageProps {
  hub: HubDefinition;
  useCaseLinks?: HubUseCaseLink[];
}

export function CategoryHubPage({ hub, useCaseLinks }: CategoryHubPageProps) {
  const hubTools = getToolsForHub(hub.id);
  const siblingHubs = HUB_LIST.filter((h) => h.id !== hub.id);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <SiteHeader />

      <main className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-14">
        {/* Hero + Breadcrumbs */}
        <section className="space-y-6 border-b border-border pb-10">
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
            <span className="text-foreground">{hub.shortName}</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-accent">
                <span>{hub.badge}</span>
                <span>·</span>
                <span>{hubTools.length} Tools</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-foreground">
                {hub.h1}
                <span className="text-accent">.</span>
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {hub.intro}
              </p>
              <p className="text-xs sm:text-sm text-muted-foreground/90 leading-relaxed">
                {hub.workflowSummary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                to="/tools"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-bold text-foreground hover:border-accent transition-colors"
              >
                <span>Browse All Tools</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/pricing"
                className="inline-flex items-center gap-2 rounded-xl bg-foreground px-4 py-2.5 text-xs font-bold text-background hover:opacity-90 transition-opacity"
              >
                <span>See Plans &amp; Credits</span>
              </Link>
            </div>
          </div>

          {/* Verified Privacy & Highlights Strip */}
          <div className="grid gap-4 md:grid-cols-3 pt-2">
            {hub.highlights.map((point) => (
              <div
                key={point}
                className="flex items-start gap-2.5 rounded-2xl border border-border bg-card/60 p-4 text-xs sm:text-sm text-muted-foreground leading-relaxed"
              >
                <CheckCircle2 className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                <span>{point}</span>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 text-xs sm:text-sm text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span>{hub.processingNote}</span>
          </div>
        </section>

        {/* Descriptive Tool Grid */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                Explore {hub.name}
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Pick a tool below to open its dedicated workspace and verified specs.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-muted-foreground">
              {hubTools.length} live utilities
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {hubTools.map((tool) => {
              const Icon = tool.icon;
              const seo = TOOL_SEO[tool.slug];
              const anchorLabel = getDescriptiveToolAnchor(tool.slug, tool.name);
              return (
                <Link
                  key={tool.slug}
                  to="/tools/$slug"
                  params={{ slug: tool.slug }}
                  className="group flex flex-col justify-between rounded-2xl border border-border bg-card/70 p-5 hover:border-accent/60 hover:bg-card transition-all shadow-2xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-background text-accent group-hover:scale-105 transition-transform">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full border border-border bg-secondary/60 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        {seo?.specs.processingLocation === "server"
                          ? "Server RAM"
                          : seo?.specs.processingLocation === "hybrid"
                            ? "Hybrid"
                            : "In-Browser"}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display text-base font-bold text-foreground group-hover:text-accent transition-colors">
                        {anchorLabel}
                      </h3>
                      <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-2">
                        {seo?.metaDescription || tool.blurb}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between text-xs font-bold text-accent">
                    <span>Open {tool.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Optional Remove-Background Use-Case Pages (rendered on /tools/ai) */}
        {useCaseLinks && useCaseLinks.length > 0 && (
          <section className="space-y-5 pt-4 border-t border-border">
            <div>
              <h2 className="font-display text-2xl font-bold text-foreground">
                Background Removal Use-Case Guides
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Dedicated workflows for white backdrops, product shots, hair edges, logos, signatures, and ID photos.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {useCaseLinks.map((uc) => (
                <a
                  key={uc.path}
                  href={uc.path}
                  className="group rounded-2xl border border-border bg-card/60 p-5 hover:border-accent/60 transition-all space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm sm:text-base font-bold text-foreground group-hover:text-accent transition-colors">
                      {uc.label}
                    </h3>
                    <ArrowRight className="h-4 w-4 text-accent shrink-0 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {uc.summary}
                  </p>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Sibling Category Hubs */}
        <section className="space-y-4 pt-4 border-t border-border">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-foreground">
            Other Tool Categories
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {siblingHubs.map((other) => (
              <a
                key={other.id}
                href={other.path}
                className="group flex items-center justify-between rounded-2xl border border-border bg-card/50 px-4 py-3.5 hover:border-accent transition-colors"
              >
                <div>
                  <span className="font-display text-sm font-bold text-foreground group-hover:text-accent block">
                    {other.name}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {getToolsForHub(other.id).length} tools
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-accent transition-colors" />
              </a>
            ))}
          </div>
        </section>

        {/* Hub FAQs (Visible in initial SSR HTML) */}
        <section className="space-y-4 pt-4 border-t border-border">
          <h2 className="font-display text-2xl font-bold text-foreground">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {hub.faq.map((item) => (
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
      </main>

      <SiteFooter />
    </div>
  );
}
