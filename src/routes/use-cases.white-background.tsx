import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { buildPageMeta } from "@/lib/seo";

export const PAGE_STATUS = "draft" as const;

export const Route = createFileRoute("/use-cases/white-background")({
  head: () =>
    buildPageMeta({
      title: "Add a Pure White Background to Photos (Draft) | bg.tools",
      description:
        "How to replace a cluttered photo background with pure #FFFFFF white in bg.tools, avoid grey edge halos, and choose PNG or JPG output.",
      path: "/use-cases/white-background",
      robots: "noindex, nofollow",
    }),
  component: WhiteBackgroundUseCasePage,
});

function WhiteBackgroundUseCasePage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <SiteHeader />

      <main className="mx-auto w-full max-w-4xl px-6 py-16 md:py-24 space-y-12">
        <header className="space-y-4 border-b border-border pb-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            Draft Page · Not Indexed
          </div>
          <h1 className="font-display text-4xl font-semibold tracking-tight md:text-5xl">
            How to Put a Pure White Background on Any Photo
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Pure `#FFFFFF` backgrounds are required for passport/ID photos, marketplace hero shots, and printable product sheets where off-white paper seams stand out.
          </p>
        </header>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold">
            Step-by-Step Pure White Replacement
          </h2>
          <ol className="list-decimal list-inside space-y-2.5 text-sm text-muted-foreground leading-relaxed">
            <li>Open <Link to="/tools/$slug" params={{ slug: "remove-background" }} className="text-accent font-semibold hover:underline">Remove Background</Link> and upload your source image.</li>
            <li>Verify the cutout against the checkerboard preview so no stray background patches remain in enclosed loops (such as between arms or cup handles).</li>
            <li>Select the solid pure white (`#FFFFFF`) background swatch in the editor panel and export your finished image.</li>
            <li>If the destination portal requires a `.jpg` file instead of `.png` (common on visa and government forms), convert the white-background PNG using <Link to="/tools/$slug" params={{ slug: "convert-to-jpg" }} className="text-accent font-semibold hover:underline">Convert to JPG</Link>.</li>
          </ol>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold">
            Avoiding Grey Halos on White Backdrops
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Dark backgrounds can leave semi-transparent dark fringes around thin edges when placed on pure white. bg.tools applies foreground color decontamination during matting, and you can clean any stubborn edge fringe with a small soft erase brush before exporting. For official ID documents, check your local issuing authority rules on allowed edits before submitting.
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
