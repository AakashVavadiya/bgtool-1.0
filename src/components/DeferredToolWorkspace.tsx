import { lazy, Suspense, useCallback, useState } from "react";
import { Upload, ArrowRight, ShieldCheck, Loader2 } from "lucide-react";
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

/**
 * Defers downloading and hydrating heavy tool workspaces (PDF.js / pdf-lib / Tesseract /
 * HEIC / Canvas editors) until the user interacts with the upload zone.
 * Preserves full interactivity without touching protected workspace files.
 */
export function DeferredToolWorkspace({ kind, tool }: DeferredToolWorkspaceProps) {
  const [activated, setActivated] = useState(false);

  const activate = useCallback(() => {
    setActivated(true);
  }, []);

  if (activated) {
    const loadingHeight = kind === "photo-editor" ? "min-h-[480px]" : "min-h-[360px]";
    const loadingLabel =
      kind === "photo-editor"
        ? "Loading Photo Editor Studio..."
        : kind === "pdf"
          ? `Loading ${tool.name} PDF workspace...`
          : `Loading ${tool.name} workspace...`;

    return (
      <Suspense
        fallback={
          <div
            className={`${loadingHeight} rounded-3xl border-2 border-dashed border-border bg-card/60 flex flex-col items-center justify-center gap-3 text-sm font-medium text-muted-foreground`}
          >
            <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
            <span>{loadingLabel}</span>
          </div>
        }
      >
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

  const buttonText =
    kind === "photo-editor"
      ? "Open Photo Editor"
      : kind === "pdf"
        ? `Launch ${tool.name}`
        : `Start ${tool.name}`;

  const heightClass = kind === "photo-editor" ? "min-h-[480px]" : "min-h-[360px]";

  return (
    <div
      role="region"
      aria-label={`${tool.name} workspace launcher`}
      onPointerEnter={activate}
      onTouchStart={activate}
      onDragEnter={activate}
      onFocus={activate}
      onClick={activate}
      className={`${heightClass} rounded-3xl border-2 border-dashed border-border bg-card/70 hover:border-foreground/40 transition-colors flex flex-col items-center justify-center px-6 py-12 text-center cursor-pointer select-none`}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-foreground text-background shadow-sm">
        <Upload className="h-6 w-6" aria-hidden="true" />
      </div>

      <p className="font-display text-xl sm:text-2xl font-bold tracking-tight text-foreground">
        Select File or Drag &amp; Drop Here
      </p>

      <p className="mt-2 max-w-md text-xs sm:text-sm text-muted-foreground">
        Accepts <strong className="text-foreground">{tool.accepts}</strong> · Returns{" "}
        <strong className="text-foreground">{tool.outputs}</strong>
      </p>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          activate();
        }}
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-foreground px-7 py-3.5 text-xs sm:text-sm font-bold text-background shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
      >
        <span>{buttonText}</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>

      <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
        <span>
          {kind === "pdf" || kind === "photo-editor"
            ? "Runs directly in your browser — files stay on your device"
            : "Fast interactive controls with instant download"}
        </span>
      </p>
    </div>
  );
}
