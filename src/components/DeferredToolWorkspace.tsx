import { lazy, Suspense, useEffect, useState } from "react";
import { Upload, ShieldCheck } from "lucide-react";
import type { Tool } from "@/lib/tools";

const InteractiveToolWorkspace = lazy(() =>
  import("@/components/InteractiveToolWorkspace").then((m) => ({
    default: m.InteractiveToolWorkspace,
  })),
);
const PdfToolWorkspace = lazy(() =>
  import("@/components/PdfToolWorkspace").then((m) => ({
    default: m.PdfToolWorkspace,
  })),
);
const PhotoEditorStudio = lazy(() =>
  import("@/components/PhotoEditorStudio").then((m) => ({
    default: m.PhotoEditorStudio,
  })),
);

export type DeferredWorkspaceKind = "pdf" | "interactive" | "photo-editor";

interface DeferredToolWorkspaceProps {
  kind: DeferredWorkspaceKind;
  tool: Tool;
}

const MULTI_PDF_SLUGS = new Set(["merge-pdf", "compare-pdfs"]);
const IMAGE_TO_PDF_SLUGS = new Set([
  "image-to-pdf",
  "images-to-pdf",
  "jpg-to-pdf",
  "png-to-pdf",
  "heic-to-pdf",
]);

function UploadShellPlaceholder({ kind, tool }: { kind: DeferredWorkspaceKind; tool: Tool }) {
  if (kind === "photo-editor") {
    return (
      <div
        role="region"
        aria-label={`${tool.name} upload area`}
        className="w-full min-h-[380px] sm:min-h-[430px] rounded-3xl border-2 border-dashed border-foreground/50 bg-card px-6 py-14 sm:py-20 flex flex-col items-center justify-center text-center select-none"
      >
        <div className="mx-auto max-w-md flex flex-col items-center">
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-foreground text-background shadow-xl">
            <Upload className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
          </div>
          <p className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
            Select File or Drag &amp; Drop Image Here
          </p>
          <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Accepts <strong className="font-semibold text-foreground">{tool.accepts}</strong> · Returns{" "}
            <strong className="font-semibold text-foreground">{tool.outputs}</strong>
          </p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-foreground px-7 py-3.5 text-xs sm:text-sm font-bold text-background shadow-lg">
            <span>Select Image File</span>
            <span aria-hidden="true">→</span>
          </div>
          <p className="mt-5 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
            <span>Enterprise-grade security &amp; privacy · Safe File Processing</span>
          </p>
        </div>
      </div>
    );
  }

  const isPdf = kind === "pdf";
  const heading = isPdf
    ? tool.slug === "view-as-pdf"
      ? "Drop Any File Here to View as PDF"
      : tool.slug === "webp-to-pdf"
        ? "Select WEBP Images or Drag & Drop Here"
        : IMAGE_TO_PDF_SLUGS.has(tool.slug)
          ? "Select Images or Drag & Drop Multiple Photos Here"
          : MULTI_PDF_SLUGS.has(tool.slug)
            ? "Select PDF Files or Drag & Drop Multiple PDFs Here"
            : "Select PDF File or Drag & Drop Here"
    : "Select File or Drag & Drop Here";

  const ctaLabel = isPdf
    ? MULTI_PDF_SLUGS.has(tool.slug)
      ? "Select PDF Files"
      : "Select PDF Document"
    : `Select ${tool.name} File`;

  return (
    <div
      role="region"
      aria-label={`${tool.name} upload area`}
      className="flex flex-col items-center justify-center text-center rounded-3xl border-3 border-dashed border-border bg-card/60 shadow-lg px-8 py-24 sm:py-32 w-full select-none"
    >
      <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-foreground text-background shadow-xl">
        <Upload className="h-10 w-10 text-background" aria-hidden="true" />
      </div>

      <p className="mt-8 font-display text-3xl font-extrabold md:text-4xl text-foreground">
        {heading}
      </p>

      <p className="mt-3 max-w-md text-sm font-semibold text-muted-foreground md:text-base">
        Accepts <span className="font-extrabold text-foreground">{tool.accepts}</span> · Returns{" "}
        <span className="font-extrabold text-foreground">{tool.outputs}</span>
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <div className="inline-flex items-center gap-3 rounded-full bg-foreground px-8 sm:px-10 py-4 sm:py-5 text-base font-extrabold text-background shadow-2xl">
          <span>{ctaLabel}</span>
          <span aria-hidden="true">→</span>
        </div>
      </div>

      <p className="mt-4 inline-flex items-center justify-center gap-1.5 text-xs font-bold text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
        <span>Enterprise-grade security &amp; privacy · Safe File Processing</span>
      </p>
    </div>
  );
}

/**
 * Keeps SSR HTML lightweight (no PDF.js / canvas SSR overhead) while matching the exact
 * dimensions and styling of the live upload zone so hydration completes seamlessly with
 * zero layout shift or "small-box to big-box" flash.
 */
export function DeferredToolWorkspace({ kind, tool }: DeferredToolWorkspaceProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <UploadShellPlaceholder kind={kind} tool={tool} />;
  }

  return (
    <Suspense fallback={<UploadShellPlaceholder kind={kind} tool={tool} />}>
      {kind === "photo-editor" ? (
        <PhotoEditorStudio key="photo-editor-studio" />
      ) : kind === "pdf" ? (
        <PdfToolWorkspace key={`pdf-${tool.slug}`} tool={tool} />
      ) : (
        <InteractiveToolWorkspace key={`workspace-${tool.slug}`} tool={tool} />
      )}
    </Suspense>
  );
}
