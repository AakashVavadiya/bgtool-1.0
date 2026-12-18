import { useState, useEffect } from "react";
import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { getTool, tools, LEGACY_TOOL_SLUG_ALIASES, type Tool } from "@/lib/tools";
import { getToolSeo } from "@/seo/toolSeo";
import {
  getProcessingLocationLabel,
  getProcessingPrivacyNote,
} from "@/config/siteFacts";
import { RemovalProcess } from "@/components/RemovalProcess";
import { DeferredToolWorkspace } from "@/components/DeferredToolWorkspace";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ToolMaintenanceDialog } from "@/components/ToolMaintenanceDialog";
import { AuthUser } from "@/lib/auth-user";
import { REALTIME_EVENT_NAME } from "@/lib/telemetry";
import { CheckCircle2, ShieldAlert, Wrench, UploadCloud, Download, Zap, Sliders, Sparkles, BookOpen, ArrowRight } from "lucide-react";
import { MandalaDecor, MandalaCorner } from "@/components/decorations/MandalaDecor";

import { ToolLimitReachedDialog } from "@/components/ToolLimitReachedDialog";
import { AddCreditsDialog } from "@/components/AddCreditsDialog";
import { GuestLoginDialog } from "@/components/GuestLoginDialog";
import { ToolVisualShowcase } from "@/components/ToolVisualShowcase";
import type { CurrentUser } from "@/lib/auth-user";

function getStepMeta(step: string, i: number, total: number, usedTitles: Set<string>) {
  const lower = step.toLowerCase();
  let title = `Step 0${i + 1}`;
  let Icon = Sparkles;

  if (
    i === 0 ||
    lower.includes("upload") ||
    lower.includes("select") ||
    lower.includes("choose") ||
    lower.includes("paste") ||
    lower.includes("open") ||
    lower.includes("allow")
  ) {
    Icon = UploadCloud;
    if (lower.includes("upload") || lower.includes("drag")) title = "Upload Your File";
    else if (lower.includes("paste")) title = "Paste Input";
    else if (lower.includes("select") || lower.includes("choose")) title = "Select Source";
    else if (lower.includes("camera")) title = "Capture Photo";
    else title = "Open Your File";
  } else if (
    i === total - 1 ||
    lower.includes("download") ||
    lower.includes("save") ||
    lower.includes("copy") ||
    lower.includes("export")
  ) {
    Icon = Download;
    if (lower.includes("download")) title = "Download Result";
    else if (lower.includes("copy")) title = "Copy to Clipboard";
    else if (lower.includes("save")) title = "Save Output File";
    else title = "Export Result";
  } else if (lower.includes("preview") || lower.includes("inspect") || lower.includes("compare") || lower.includes("review") || lower.includes("check")) {
    Icon = Sparkles;
    title = "Review Preview";
  } else if (lower.includes("wait") || lower.includes("detect") || lower.includes("extract") || lower.includes("parse") || lower.includes("decode")) {
    Icon = Zap;
    title = "Automatic Processing";
  } else if (
    lower.includes("click") ||
    lower.includes("convert") ||
    lower.includes("process") ||
    lower.includes("compress") ||
    lower.includes("merge") ||
    lower.includes("split") ||
    lower.includes("generate") ||
    lower.includes("apply")
  ) {
    Icon = Zap;
    if (lower.includes("merge")) title = "Merge Files";
    else if (lower.includes("split")) title = "Split Document";
    else if (lower.includes("compress")) title = "Compress File";
    else if (lower.includes("convert")) title = "Convert Format";
    else if (lower.includes("apply")) title = "Apply Changes";
    else title = "Run Processing";
  } else {
    Icon = Sliders;
    if (lower.includes("reorder") || lower.includes("arrange")) title = "Arrange Order";
    else if (lower.includes("adjust") || lower.includes("slider") || lower.includes("format") || lower.includes("style") || lower.includes("quality")) title = "Configure Settings";
    else if (lower.includes("signature") || lower.includes("sign")) title = "Place Signature";
    else if (lower.includes("page")) title = "Choose Page Layout";
    else title = "Refine Options";
  }

  // Guarantee unique step titles on every tool page (prevents duplicate step headings)
  if (usedTitles.has(title)) {
    const fallbacks = ["Configure Settings", "Review Preview", "Refine Output", `Complete Step ${i + 1}`];
    title = fallbacks.find((f) => !usedTitles.has(f)) || `Step ${i + 1}`;
  }
  usedTitles.add(title);

  return { title, Icon };
}

import { buildPageMeta } from "@/lib/seo";
import { buildToolPageJsonLd } from "@/seo/schema";
import { getPrimaryHubForTool } from "@/seo/hubs";
import { REMOVE_BG_USE_CASE_LIST } from "@/seo/useCases";

function getToolBreadcrumbs(tool: Tool) {
  const hub = getPrimaryHubForTool(tool);
  return [
    { name: "Home", path: "/" },
    { name: "Tools", path: "/tools" },
    { name: hub.shortName, path: hub.path },
    { name: tool.name, path: `/tools/${tool.slug}` },
  ];
}

export const Route = createFileRoute("/tools/$slug")({
  loader: ({ params }) => {
    let rawSlug = (params.slug || "").trim();
    try {
      rawSlug = decodeURIComponent(rawSlug).trim();
    } catch {
      // Malformed percent-encoding falls through cleanly to 404
    }
    if (!rawSlug || rawSlug === "$slug" || rawSlug.startsWith("$")) {
      throw redirect({ to: "/tools", statusCode: 301 });
    }
    const aliasTarget = LEGACY_TOOL_SLUG_ALIASES[rawSlug];
    if (aliasTarget && aliasTarget !== rawSlug) {
      throw redirect({
        to: "/tools/$slug",
        params: { slug: aliasTarget },
        statusCode: 301,
      });
    }
    const tool = getTool(rawSlug);
    if (!tool) throw notFound();
    return { slug: tool.slug, name: tool.name, blurb: tool.blurb };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "Tool Not Found | bg.tools" }, { name: "robots", content: "noindex, nofollow" }],
      };
    }
    const tool = getTool(loaderData.slug);
    const toolSeo = getToolSeo(loaderData.slug);

    const title = toolSeo?.title || tool?.metaTitle || `${loaderData.name} Online Free | bg.tools`;
    const description =
      toolSeo?.metaDescription ||
      tool?.metaDescription ||
      loaderData.blurb ||
      `Use ${loaderData.name} online on bg.tools to process your files quickly with clean controls and instant download.`;

    const allSchemas = tool
      ? buildToolPageJsonLd({
          tool,
          toolSeo,
          breadcrumbs: getToolBreadcrumbs(tool),
          hasFreeTier: true,
        })
      : [];

    const pageMeta = buildPageMeta({
      title,
      description,
      path: `/tools/${loaderData.slug}`,
      ogImage: toolSeo?.ogImage || tool?.ogImage,
      jsonLd: allSchemas,
    });

    return {
      meta: pageMeta.meta,
      links: pageMeta.links,
      scripts: pageMeta.scripts,
    };
  },
  component: ToolPage,
});

function ToolPage() {
  const { slug } = Route.useParams();
  const tool = getTool(slug);

  const [isEnabled, setIsEnabled] = useState(true);
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [dailyStatus, setDailyStatus] = useState<{ reached: boolean; usedToday: number; limit: number }>({
    reached: false,
    usedToday: 0,
    limit: 20,
  });
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [creditCost, setCreditCost] = useState(0);
  const [disabledSlugs, setDisabledSlugs] = useState<Set<string>>(() => new Set());
  const [showAddCreditsModal, setShowAddCreditsModal] = useState(false);
  const [addCreditsDetail, setAddCreditsDetail] = useState<{
    toolName?: string;
    toolSlug?: string;
    creditCost?: number;
    currentCredits?: number;
  }>({});
  const [isRestricted, setIsRestricted] = useState(() => AuthUser.isUserRestricted());
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(() => AuthUser.getCurrentUser());

  useEffect(() => {
    let active = true;
    let adminStoreRef: (typeof import("@/admin/lib/admin-store"))["AdminStore"] | null = null;

    const applyAdminState = () => {
      if (!active || !adminStoreRef) return;
      setIsRestricted(AuthUser.isUserRestricted());
      setCurrentUser(AuthUser.getCurrentUser());
      const enabled = adminStoreRef.isToolEnabled(slug);
      setIsEnabled(enabled);
      if (!enabled) setShowMaintenanceModal(true);
      const ds = adminStoreRef.checkDailyToolLimit(slug);
      setDailyStatus(ds);
      if (ds.reached) setShowLimitModal(true);
      setCreditCost(adminStoreRef.getToolCreditCost(slug));
      setDisabledSlugs(new Set(tools.filter((t) => !adminStoreRef!.isToolEnabled(t.slug)).map((t) => t.slug)));
    };

    import("@/admin/lib/admin-store").then(({ AdminStore }) => {
      if (!active) return;
      adminStoreRef = AdminStore;
      applyAdminState();
      AdminStore.syncToolsConfigFromServer().then(applyAdminState);
    });

    const handleUpdate = () => {
      setIsRestricted(AuthUser.isUserRestricted());
      setCurrentUser(AuthUser.getCurrentUser());
      applyAdminState();
    };

    const handleAddCreditsEvent = (e: Event) => {
      const customEvt = e as CustomEvent;
      if (customEvt.detail) {
        setAddCreditsDetail(customEvt.detail);
      }
      setShowAddCreditsModal(true);
    };

    window.addEventListener(REALTIME_EVENT_NAME, handleUpdate);
    window.addEventListener("storage", handleUpdate);
    window.addEventListener("bg:show_restricted_dialog", handleUpdate);
    window.addEventListener("bg:show_add_credits_dialog", handleAddCreditsEvent);
    return () => {
      active = false;
      window.removeEventListener(REALTIME_EVENT_NAME, handleUpdate);
      window.removeEventListener("storage", handleUpdate);
      window.removeEventListener("bg:show_restricted_dialog", handleUpdate);
      window.removeEventListener("bg:show_add_credits_dialog", handleAddCreditsEvent);
    };
  }, [slug]);

  if (!tool) return null;

  const Icon = tool.icon;
  const isBgRemover = tool.slug === "remove-background";
  const toolSeo = getToolSeo(tool.slug);
  const enabledTools = tools.filter((t) => !disabledSlugs.has(t.slug));
  const enabledBySlug = new Map(enabledTools.map((t) => [t.slug, t]));
  const seededRelated = (toolSeo?.relatedSlugs || [])
    .map((s) => enabledBySlug.get(s))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));
  const sameCat = enabledTools.filter((t) => t.category === tool.category && t.slug !== tool.slug);
  const otherCat = enabledTools.filter((t) => t.category !== tool.category && t.slug !== tool.slug);
  const related = (seededRelated.length >= 4 ? seededRelated : [...seededRelated, ...sameCat, ...otherCat])
    .filter((t, idx, arr) => arr.findIndex((x) => x.slug === t.slug) === idx)
    .slice(0, 6);
  const seo = tool.seo;
  const displayAccepts = toolSeo?.specs.inputFormats || tool.accepts;
  const displayOutputs = toolSeo?.specs.outputFormat || tool.outputs;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <div>
        <SiteHeader />

        {/* Maintenance Dialog Popup */}
        <ToolMaintenanceDialog
          isOpen={!isEnabled && showMaintenanceModal}
          onClose={() => setShowMaintenanceModal(false)}
          toolName={tool.name}
          toolSlug={tool.slug}
        />

        {/* Add Credits Dialog Popup */}
        <AddCreditsDialog
          isOpen={showAddCreditsModal}
          onClose={() => setShowAddCreditsModal(false)}
          toolName={addCreditsDetail.toolName || tool.name}
          toolSlug={addCreditsDetail.toolSlug || tool.slug}
          creditCost={addCreditsDetail.creditCost ?? creditCost}
          currentCredits={addCreditsDetail.currentCredits ?? AuthUser.getCredits()}
        />

        {/* Free Daily Limit Reached Dialog Popup (Active for Free Tools only) */}
        {creditCost === 0 && (
          <ToolLimitReachedDialog
            isOpen={dailyStatus.reached && showLimitModal}
            onClose={() => setShowLimitModal(false)}
            toolName={tool.name}
            limit={dailyStatus.limit || 20}
            usedToday={dailyStatus.usedToday}
          />
        )}

        {/* Guest 5 Free Uses Reached Dialog Popup */}
        <GuestLoginDialog toolName={tool.name} />

        {/* TOOL HEADER: VISIBLE BREADCRUMBS + H1 ABOVE UPLOAD ZONE (H1 BEFORE ANY H2) */}
        <section className="relative overflow-hidden border-b border-border px-4 pt-6 pb-5 sm:px-6 lg:px-8 md:pt-8 md:pb-6">
          <div className="relative z-10 w-full">
            <nav
              aria-label="Breadcrumb"
              className="mb-4 inline-flex flex-wrap items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              {getToolBreadcrumbs(tool).map((crumb, idx, arr) => (
                <span key={crumb.path} className="inline-flex items-center gap-2">
                  {idx < arr.length - 1 ? (
                    <>
                      <Link to={crumb.path as any} className="hover:underline">
                        {crumb.name}
                      </Link>
                      <span aria-hidden="true">/</span>
                    </>
                  ) : (
                    <span className="text-foreground">{crumb.name}</span>
                  )}
                </span>
              ))}
            </nav>

            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 w-full">
              <div className="flex items-start gap-4 text-left">
                <span className="tool-icon relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
                  <Icon className="relative z-10 h-6 w-6" strokeWidth={1.75} aria-hidden />
                </span>
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-semibold leading-tight">
                    {toolSeo?.h1 || tool.name}
                    <span className="text-accent">.</span>
                  </h1>
                  <p className="mt-1 max-w-2xl text-sm text-muted-foreground md:text-base font-medium">
                    {tool.blurb}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center md:justify-end gap-2 text-xs font-medium shrink-0 md:ml-auto">
                <span className="rounded-full border border-border bg-card/70 px-3 py-1.5">
                  <span className="text-muted-foreground">Accepts: </span>
                  <span className="font-semibold text-foreground">{displayAccepts}</span>
                </span>
                <span className="rounded-full border border-border bg-card/70 px-3 py-1.5">
                  <span className="text-muted-foreground">Returns: </span>
                  <span className="font-semibold text-foreground">{displayOutputs}</span>
                </span>
                {currentUser && (
                  <span className="rounded-full border border-border bg-card/70 px-3 py-1.5">
                    <span className="text-muted-foreground">Cost: </span>
                    <span className="font-semibold text-accent">
                      {creditCost === 0 ? "Free" : `${creditCost} Credit${creditCost === 1 ? "" : "s"}`}
                    </span>
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* UPLOAD ZONE & WORKSPACE */}
        <section className="grain border-b border-border px-4 py-4 md:px-8 md:py-6 relative">
          {isRestricted ? (
            <div className="relative rounded-3xl border border-destructive/40 bg-destructive/5 p-8 sm:p-14 text-center my-4 overflow-hidden shadow-sm">
              <div className="max-w-lg mx-auto space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full border border-destructive/30 bg-destructive/10 px-4 py-1.5 text-xs font-bold text-destructive">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>Account Restricted</span>
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-foreground">
                  Access Restricted
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  You cannot use Bg. because you have violated our terms and conditions.
                </p>
                <div className="pt-3 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent("bg:show_restricted_dialog"))}
                    className="rounded-2xl bg-destructive px-5 py-3 text-xs font-bold text-white shadow-xs hover:opacity-90 transition-all cursor-pointer inline-flex items-center gap-2"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>View Violation Notice</span>
                  </button>
                  <Link
                    to="/contact"
                    className="rounded-2xl border border-border bg-card px-5 py-3 text-xs font-bold text-muted-foreground hover:text-foreground transition-all flex items-center"
                  >
                    Contact Support
                  </Link>
                </div>
              </div>
            </div>
          ) : !isEnabled ? (
            <div className="relative rounded-3xl border border-amber-500/30 bg-amber-500/5 p-8 sm:p-14 text-center my-4 overflow-hidden shadow-sm">
              <div className="max-w-lg mx-auto space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                  <span className="flex h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                  <span>Scheduled Tool Maintenance</span>
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-foreground">
                  {tool.name} is Currently Offline
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  This tool is right now under maintenance and upgradation mode. Our engineering team is currently upgrading the processing model to deliver faster speeds, higher resolution limits, and superior quality output.
                </p>
                <div className="pt-3 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowMaintenanceModal(true)}
                    className="rounded-2xl bg-foreground px-5 py-3 text-xs font-bold text-background shadow-xs hover:opacity-90 transition-all cursor-pointer inline-flex items-center gap-2"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    <span>View Maintenance Notice</span>
                  </button>
                  <Link
                    to="/tools"
                    className="rounded-2xl border border-border bg-card px-5 py-3 text-xs font-bold text-muted-foreground hover:text-foreground transition-all flex items-center"
                  >
                    Explore Active Tools
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <>
              {dailyStatus.reached && (
                <div className="relative rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 mb-6 text-left overflow-hidden shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200">
                  <div className="flex items-center gap-3">
                    <span className="flex h-2.5 w-2.5 shrink-0 rounded-full bg-amber-500 animate-pulse" />
                    <div>
                      <p className="text-xs font-bold text-amber-700 dark:text-amber-300">
                        Daily Usage Limit Reached ({dailyStatus.usedToday} of {dailyStatus.limit} files today)
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Your free quota automatically resets at midnight. You can review, compare, and download your processed results below!
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowLimitModal(true)}
                      className="rounded-xl bg-foreground px-3.5 py-1.5 text-xs font-bold text-background shadow-xs hover:opacity-90 transition-all cursor-pointer"
                    >
                      Quota Details
                    </button>
                    <Link
                      to="/pricing"
                      className="rounded-xl bg-accent px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:opacity-90 transition-all flex items-center"
                    >
                      Upgrade Plan
                    </Link>
                  </div>
                </div>
              )}
              {isBgRemover ? (
                <RemovalProcess key="removal-process" />
              ) : tool.slug === "photo-editor" ? (
                <DeferredToolWorkspace key="photo-editor-deferred" kind="photo-editor" tool={tool} />
              ) : tool.category === "PDF Tools" || tool.slug === "image-to-pdf" ? (
                <DeferredToolWorkspace key={`pdf-${tool.slug}`} kind="pdf" tool={tool} />
              ) : (
                <DeferredToolWorkspace key={`workspace-${tool.slug}`} kind="interactive" tool={tool} />
              )}
            </>
          )}
        </section>

        {/* SEO ARTICLE (Driven by src/seo/toolSeo.ts + SITE_FACTS) */}
        {toolSeo ? (
          <article className="relative overflow-hidden border-b border-border px-5 py-16 md:px-10 md:py-22">
            {/* Ambient light decorative Mandalas */}
            <div className="absolute -top-36 -right-36 w-[480px] h-[480px] pointer-events-none opacity-20 dark:opacity-10 text-accent select-none" aria-hidden="true">
              <MandalaDecor spin size={480} />
            </div>
            <div className="absolute -bottom-36 -left-36 w-[420px] h-[420px] pointer-events-none opacity-15 dark:opacity-10 text-accent select-none" aria-hidden="true">
              <MandalaDecor spin size={420} />
            </div>

            <div className="relative z-10 space-y-16">
              {/* 1. Unique Intro Copy (Primary Keyword in First 100 Words) */}
              <div className="w-full">
                <p className="w-full text-base sm:text-lg leading-relaxed text-foreground/90 font-medium text-justify">
                  {toolSeo.intro}
                </p>

                {/* Optional Authorized-Use / Rights Notice (e.g., remove-watermark) */}
                {toolSeo.rightsNote && (
                  <p className="mt-4 w-full rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-800 dark:text-amber-200 leading-relaxed text-justify">
                    {toolSeo.rightsNote}
                  </p>
                )}

                {/* Honest "Which one should I use?" block on differentiated twin pairs */}
                {toolSeo.whichOneNote && toolSeo.twinSlug && (
                  <div className="mt-6 w-full rounded-2xl border border-border bg-card/70 p-5 sm:p-6">
                    <h2 className="font-display text-base sm:text-lg font-bold text-foreground">
                      Which one should I use?
                    </h2>
                    <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed text-justify">
                      {toolSeo.whichOneNote.summary}{" "}
                      {toolSeo.whichOneNote.twinReason}{" "}
                      <Link
                        to="/tools/$slug"
                        params={{ slug: toolSeo.twinSlug }}
                        className="font-semibold text-accent underline underline-offset-4 hover:opacity-80"
                      >
                        Open {toolSeo.whichOneNote.twinAnchor} →
                      </Link>
                    </p>
                  </div>
                )}
              </div>

              {/* 2. How To Steps (Unique Step Titles) */}
              <div>
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between mb-8 gap-3">
                  <div>
                    <p className="font-display text-xs uppercase tracking-[0.3em] text-accent font-semibold mb-2">
                      {toolSeo.steps.length}-Step Workflow
                    </p>
                    <h2 className="font-display text-2xl font-semibold md:text-4xl">
                      {toolSeo.howToHeading || `How to ${toolSeo.primaryKeyword}`}
                    </h2>
                  </div>
                  <p className="text-xs text-muted-foreground font-medium">
                    {toolSeo.specs.processingLocation === "server"
                      ? "Follow these steps to process your image over HTTPS and download the result."
                      : toolSeo.specs.processingLocation === "hybrid"
                        ? "Follow these steps to process locally first with optional server assist."
                        : "Follow these steps to process your files cleanly in your browser."}
                  </p>
                </div>

                <ol className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                  {toolSeo.steps.map((step, i) => {
                    const stepMeta = getStepMeta(step.text, i, toolSeo.steps.length, new Set());
                    const StepIcon = stepMeta.Icon;
                    return (
                      <li
                        key={step.title}
                        className="group relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-b from-card/90 to-card/50 p-6 flex flex-col justify-between transition-all duration-300 hover:border-accent/40 hover:shadow-xl hover:shadow-accent/5 hover:-translate-y-1 backdrop-blur-xs"
                      >
                        <MandalaCorner
                          position="top-right"
                          size={140}
                          className="opacity-20 dark:opacity-15 group-hover:opacity-40 transition-opacity duration-300"
                        />
                        <div className="relative z-10">
                          <div className="flex items-center justify-between mb-5">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent font-display font-bold text-xs uppercase tracking-wider">
                              Step 0{i + 1}
                            </span>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-card border border-border/80 text-accent shadow-xs">
                              <StepIcon className="h-5 w-5" strokeWidth={1.8} />
                            </div>
                          </div>
                          <h3 className="font-display font-semibold text-lg text-foreground mb-2">
                            {step.title}
                          </h3>
                          <p className="text-muted-foreground text-sm leading-relaxed">
                            {step.text}
                          </p>
                        </div>
                        <div className="relative z-10 mt-6 pt-4 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                          <span className="font-mono text-[11px] font-medium text-accent/90">
                            0{i + 1} / 0{toolSeo.steps.length}
                          </span>
                          <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-accent rounded-full"
                              style={{ width: `${((i + 1) / toolSeo.steps.length) * 100}%` }}
                            />
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>

              {/* 3. Why Use bg.tools (3 Real Tool-Specific Points) */}
              <div>
                <div className="mb-8">
                  <p className="font-display text-xs uppercase tracking-[0.3em] text-accent font-semibold mb-2">
                    Verified Capabilities
                  </p>
                  <h2 className="font-display text-2xl font-semibold md:text-4xl">
                    Why Use bg.tools for {tool.name}
                  </h2>
                </div>
                <div className="grid gap-6 md:grid-cols-3">
                  {toolSeo.whyUse.map((point, i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-border/80 bg-card/60 p-6 flex items-start gap-4"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 border border-accent/30 text-accent shrink-0">
                        <CheckCircle2 className="h-5 w-5" strokeWidth={2} />
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">{point}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4. Common Uses (Secondary Keywords as H3s) */}
              <div>
                <div className="mb-8">
                  <p className="font-display text-xs uppercase tracking-[0.3em] text-accent font-semibold mb-2">
                    Practical Workflows
                  </p>
                  <h2 className="font-display text-2xl font-semibold md:text-4xl">
                    Common Uses for {tool.name}
                  </h2>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {toolSeo.useCases.map((uc) => (
                    <div
                      key={uc.title}
                      className="rounded-2xl border border-border/80 bg-card/60 p-6 space-y-2"
                    >
                      <h3 className="font-display text-base font-semibold text-foreground">
                        {uc.title}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{uc.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 5. Technical Specifications Table (Backed by SITE_FACTS) */}
              <div>
                <div className="mb-6">
                  <p className="font-display text-xs uppercase tracking-[0.3em] text-accent font-semibold mb-2">
                    Specifications &amp; Privacy
                  </p>
                  <h2 className="font-display text-2xl font-semibold md:text-4xl">
                    {tool.name} Technical Specs
                  </h2>
                </div>
                <div className="overflow-x-auto rounded-2xl border border-border bg-card/70">
                  <table className="w-full text-left text-sm">
                    <tbody className="divide-y divide-border">
                      <tr>
                        <th className="px-5 py-3.5 font-semibold text-foreground w-56">Accepted formats</th>
                        <td className="px-5 py-3.5 text-muted-foreground font-mono text-xs sm:text-sm">{toolSeo.specs.inputFormats}</td>
                      </tr>
                      <tr>
                        <th className="px-5 py-3.5 font-semibold text-foreground">Output format</th>
                        <td className="px-5 py-3.5 text-muted-foreground font-mono text-xs sm:text-sm">{toolSeo.specs.outputFormat}</td>
                      </tr>
                      <tr>
                        <th className="px-5 py-3.5 font-semibold text-foreground">Max file size</th>
                        <td className="px-5 py-3.5 text-muted-foreground">{toolSeo.specs.maxFileSize} per file</td>
                      </tr>
                      <tr>
                        <th className="px-5 py-3.5 font-semibold text-foreground">Processing location</th>
                        <td className="px-5 py-3.5 text-muted-foreground">
                          <span className="font-semibold text-foreground">
                            {getProcessingLocationLabel(toolSeo.specs.processingLocation)}
                          </span>
                          {" — "}
                          {getProcessingPrivacyNote(toolSeo.specs.processingLocation)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 6. FAQs (SSR-visible <details>/<summary> matching FAQPage JSON-LD) */}
              <div>
                <h2 className="font-display text-2xl font-semibold md:text-4xl mb-8">
                  Frequently Asked Questions
                </h2>
                <div className="grid gap-4 lg:grid-cols-2">
                  {toolSeo.faq.map((faq) => (
                    <details
                      key={faq.q}
                      open
                      className="rounded-2xl border border-border bg-card/40 p-6"
                    >
                      <summary className="font-display font-semibold text-base text-foreground cursor-pointer list-none">
                        {faq.q}
                      </summary>
                      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{faq.a}</p>
                    </details>
                  ))}
                </div>
              </div>

              {/* 6.5 Dedicated Remove-Background Use-Case Guides (linked on /tools/remove-background) */}
              {tool.slug === "remove-background" && (
                <div className="space-y-4">
                  <div>
                    <p className="font-display text-xs uppercase tracking-[0.3em] text-accent font-semibold mb-1.5">
                      Specialized Cutout Guides
                    </p>
                    <h2 className="font-display text-2xl font-semibold md:text-3xl">
                      Background Removal Use-Case Guides
                    </h2>
                  </div>
                  <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    {REMOVE_BG_USE_CASE_LIST.map((uc) => (
                      <a
                        key={uc.slug}
                        href={uc.path}
                        className="group rounded-2xl border border-border bg-card/70 p-4 hover:border-accent/60 transition-all flex flex-col justify-between gap-2"
                      >
                        <div>
                          <h3 className="font-display text-sm sm:text-base font-bold text-foreground group-hover:text-accent transition-colors">
                            {uc.anchorLabel}
                          </h3>
                          <p className="mt-1 text-xs text-muted-foreground leading-relaxed line-clamp-2">
                            {uc.metaDescription}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-accent">
                          <span>Read {uc.shortLabel} guide</span>
                          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* 7. Guide Link Callout */}
              <div className="rounded-2xl border border-accent/30 bg-accent/5 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-xs">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-accent uppercase tracking-wider">
                    <BookOpen className="h-4 w-4" />
                    <span>Step-by-Step Guide</span>
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-foreground">
                    Need tips for {tool.name}?
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
                    See supported formats, practical workflow tips, and troubleshooting notes for {tool.name}.
                  </p>
                </div>
                <Link
                  to="/news/$slug"
                  params={{ slug: toolSeo.guideSlug }}
                  className="inline-flex items-center gap-2 rounded-xl bg-foreground px-5 py-2.5 text-xs font-bold text-background transition-all hover:bg-foreground/90 shrink-0 shadow-md group"
                >
                  <span>{tool.name} guide</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>

              {/* 7.5 Pricing CTA (Rendered ONLY on token-consuming tools) */}
              {toolSeo.pricingCta && (
                <div className="rounded-2xl border border-border bg-card/70 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                  <div className="space-y-1">
                    <h3 className="font-display text-lg font-bold text-foreground">
                      {toolSeo.pricingCta.heading}
                    </h3>
                    <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
                      {toolSeo.pricingCta.body}
                    </p>
                  </div>
                  <Link
                    to="/pricing"
                    className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-5 py-2.5 text-xs font-bold text-foreground hover:border-accent transition-colors shrink-0"
                  >
                    <span>{toolSeo.pricingCta.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}

              {/* 8. Interactive Visual Preview (Positioned Below Main Content) */}
              <div className="pt-6 border-t border-border">
                <ToolVisualShowcase tool={tool} />
              </div>
            </div>
          </article>
        ) : null}

        {/* RELATED TOOLS */}
        <section className="border-t border-border px-5 py-20 md:px-10 md:py-28">
          <p className="font-display text-sm uppercase tracking-[0.3em] text-muted-foreground">
            more tools
          </p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((t) => {
              const RelIcon = t.icon;
              return (
                <Link
                  key={t.slug}
                  to="/tools/$slug"
                  params={{ slug: t.slug }}
                  className="tool-card group relative flex flex-col items-center rounded-2xl border border-border bg-card px-6 pb-8 pt-8 text-center"
                >
                  <span className="tool-icon relative flex h-14 w-14 items-center justify-center rounded-2xl">
                    <RelIcon className="relative z-10 h-6 w-6" strokeWidth={1.75} aria-hidden />
                  </span>
                  <h3 className="mt-5 font-display text-lg font-medium leading-tight transition-transform duration-500 group-hover:-translate-y-0.5">
                    {t.name}
                  </h3>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-all duration-500 group-hover:gap-3 group-hover:text-foreground">
                    Open {t.name} <span aria-hidden>→</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      <SiteFooter />
    </div>
  );
}
