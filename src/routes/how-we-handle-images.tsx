import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { buildPageMeta } from "@/lib/seo";
import {
  PRIVACY_SUMMARY_TEXT,
  MAX_UPLOAD_MB,
  MAX_RESOLUTION_LABEL,
} from "@/lib/pricing-config";

export const PAGE_STATUS = "draft" as const;

export const Route = createFileRoute("/how-we-handle-images")({
  head: () =>
    buildPageMeta({
      title: "How bg.tools Handles Your Images & Files (Draft) | bg.tools",
      description:
        "Technical breakdown of how bg.tools uploads, processes, and discards images and PDFs across browser tools and server-side AI endpoints.",
      path: "/how-we-handle-images",
      robots: "noindex, nofollow",
    }),
  component: HowWeHandleImagesPage,
});

function HowWeHandleImagesPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <SiteHeader />

      <main className="mx-auto w-full max-w-4xl px-6 py-16 md:py-24 space-y-12">
        <header className="space-y-4 border-b border-border pb-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            Draft Page · Not Indexed
          </div>
          <h1 className="font-display text-4xl font-semibold tracking-tight md:text-5xl">
            How bg.tools Handles Your Images and Files
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            {PRIVACY_SUMMARY_TEXT}
          </p>
        </header>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold">
            1. Two Execution Paths: Browser vs. Server AI
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-6 space-y-2">
              <h3 className="font-display text-lg font-semibold">Browser-Only Tools</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Standard image utilities (crop, resize, rotate, compress, format conversion, metadata strip) and client-side PDF tools run inside your browser tab using Canvas, Web APIs, and client PDF libraries. Those files never leave your device.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6 space-y-2">
              <h3 className="font-display text-lg font-semibold">Server-Side AI Tools</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                AI background removal, server watermark removal, AI face blur, OCR text extraction, and Public REST API requests upload the file over HTTPS to our Node server and local Python ONNX Runtime CPU worker.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold">
            2. Upload, RAM Processing, and Immediate Deletion
          </h2>
          <ol className="list-decimal list-inside space-y-3 text-sm text-muted-foreground leading-relaxed">
            <li>
              <strong className="text-foreground">Validation in memory:</strong> Uploads are checked for magic-byte file signatures, maximum size ({MAX_UPLOAD_MB} MB), and maximum resolution ({MAX_RESOLUTION_LABEL}) to guard against decompression bombs.
            </li>
            <li>
              <strong className="text-foreground">Volatile memory inference:</strong> The AI worker decodes the image buffer in RAM, runs ONNX Runtime segmentation or inpainting on CPU, encodes the output PNG/JPEG/WebP, and streams bytes back in the HTTP response.
            </li>
            <li>
              <strong className="text-foreground">No persistent image storage:</strong> Uploaded photos and generated cutouts are not written to long-term disk storage, are not stored in our SQLite database, and are not used to train AI models.
            </li>
          </ol>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold">
            3. What Is Logged and Which Third-Party Services Run
          </h2>
          <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground leading-relaxed">
            <li>
              <strong className="text-foreground">Account &amp; credit ledger:</strong> Signed-in usage records credit deductions, tool slug, timestamps, and request IDs (for API keys) in SQLite — never the uploaded image pixels.
            </li>
            <li>
              <strong className="text-foreground">Analytics &amp; telemetry:</strong> The web app uses Google Analytics 4 (`G-RP1JF6Q4TY`) and first-party `/api/telemetry` page/event counters for site reliability and usage metrics.
            </li>
            <li>
              <strong className="text-foreground">Payments:</strong> Paid plans and Gold Token packs are processed by Razorpay. We never store raw card numbers.
            </li>
          </ul>
          <p className="text-sm text-muted-foreground">
            For legal disclosures and data-deletion contacts, see our{" "}
            <Link to="/privacy" className="text-accent font-semibold hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
