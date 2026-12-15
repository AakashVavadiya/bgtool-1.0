import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { buildPageMeta } from "@/lib/seo";
import { MAX_UPLOAD_MB, MAX_RESOLUTION_LABEL } from "@/lib/pricing-config";

export const PAGE_STATUS = "draft" as const;

export const Route = createFileRoute("/use-cases/product-photos")({
  head: () =>
    buildPageMeta({
      title: "Product Photo Background Removal Workflow (Draft) | bg.tools",
      description:
        "Practical workflow for isolating e-commerce product photos, handling reflective packaging and shadows, and exporting catalog-ready PNGs.",
      path: "/use-cases/product-photos",
      robots: "noindex, nofollow",
    }),
  component: ProductPhotosUseCasePage,
});

function ProductPhotosUseCasePage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <SiteHeader />

      <main className="mx-auto w-full max-w-4xl px-6 py-16 md:py-24 space-y-12">
        <header className="space-y-4 border-b border-border pb-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            Draft Page · Not Indexed
          </div>
          <h1 className="font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Background Removal for E-Commerce Product Photos
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Marketplace listings on Amazon, Flipkart, Shopify, and Etsy need crisp edges around boxes, apparel, bottles, and accessories without losing label sharpness.
          </p>
        </header>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold">
            Shooting Tips That Improve Automatic Cutouts
          </h2>
          <ul className="list-disc list-inside space-y-2.5 text-sm text-muted-foreground leading-relaxed">
            <li><strong className="text-foreground">Separate subject tone from backdrop:</strong> Shoot white ceramics or silver electronics against a mid-grey or matte backdrop rather than a blown-out white table so the silhouette stays distinct.</li>
            <li><strong className="text-foreground">Watch glossy reflections:</strong> Bottles and jewelry pick up colored wall reflections. Neutral foam boards on both sides reduce color spill along the outer contour.</li>
            <li><strong className="text-foreground">Upload full-resolution originals:</strong> bg.tools accepts PNG, JPG, and WebP files up to {MAX_UPLOAD_MB} MB and {MAX_RESOLUTION_LABEL} without downscaling the output PNG.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold">
            Catalog Post-Processing Checklist
          </h2>
          <ol className="list-decimal list-inside space-y-2.5 text-sm text-muted-foreground leading-relaxed">
            <li>Upload the product shot in <Link to="/tools/$slug" params={{ slug: "remove-background" }} className="text-accent font-semibold hover:underline">Remove Background</Link> and inspect thin straps, handles, or transparent bottle necks at 100% zoom.</li>
            <li>Use the built-in restore/erase brush if a dark cast shadow beneath the product was kept or a light edge was trimmed.</li>
            <li>Keep the transparent PNG for store banners, or apply a solid `#FFFFFF` background for marketplace primary images.</li>
            <li>Standardize dimensions with <Link to="/tools/$slug" params={{ slug: "resize-image" }} className="text-accent font-semibold hover:underline">Resize Image</Link> (for example 2000×2000 px square) and shrink delivery weight with <Link to="/tools/$slug" params={{ slug: "compress-image" }} className="text-accent font-semibold hover:underline">Compress Image</Link>.</li>
          </ol>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
