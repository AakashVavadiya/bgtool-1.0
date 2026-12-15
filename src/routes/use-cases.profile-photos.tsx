import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { buildPageMeta } from "@/lib/seo";

export const PAGE_STATUS = "draft" as const;

export const Route = createFileRoute("/use-cases/profile-photos")({
  head: () =>
    buildPageMeta({
      title: "Clean Profile Photos & Headshot Backgrounds (Draft) | bg.tools",
      description:
        "Guide to cleaning up headshot backgrounds for LinkedIn, resumes, and team pages while keeping natural hair, glasses, and framing.",
      path: "/use-cases/profile-photos",
      robots: "noindex, nofollow",
    }),
  component: ProfilePhotosUseCasePage,
});

function ProfilePhotosUseCasePage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <SiteHeader />

      <main className="mx-auto w-full max-w-4xl px-6 py-16 md:py-24 space-y-12">
        <header className="space-y-4 border-b border-border pb-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            Draft Page · Not Indexed
          </div>
          <h1 className="font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Clean Profile Photos &amp; Headshot Backgrounds
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Turn an office snapshot or home-office portrait into a consistent headshot for LinkedIn, Slack, speaker bios, and company directories.
          </p>
        </header>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold">
            Handling Hair, Glasses, and Shoulders Cleanly
          </h2>
          <ul className="list-disc list-inside space-y-2.5 text-sm text-muted-foreground leading-relaxed">
            <li><strong className="text-foreground">Natural hair strands:</strong> Fine hair separates cleanest when the original photo is evenly lit from the front rather than strongly backlit against a bright window.</li>
            <li><strong className="text-foreground">Eyeglass frames:</strong> Thin metal frames and lenses with strong glare can partially blend into busy walls; zoom in and touch up the frame with the restore brush if needed.</li>
            <li><strong className="text-foreground">Subtle studio backdrops:</strong> Instead of harsh pure white, a soft neutral grey, warm off-white, or gentle gradient usually looks more natural for LinkedIn and team cards.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold">
            Framing and Exporting for Profile Slots
          </h2>
          <ol className="list-decimal list-inside space-y-2.5 text-sm text-muted-foreground leading-relaxed">
            <li>Isolate the portrait in <Link to="/tools/$slug" params={{ slug: "remove-background" }} className="text-accent font-semibold hover:underline">Remove Background</Link> and apply a clean studio color or gradient background.</li>
            <li>Frame head-and-shoulders with a 1:1 square ratio in <Link to="/tools/$slug" params={{ slug: "crop-image" }} className="text-accent font-semibold hover:underline">Crop Image</Link> so circular avatar masks (LinkedIn, GitHub, Slack) do not clip the top of your head.</li>
            <li>Export at 800×800 px or higher using <Link to="/tools/$slug" params={{ slug: "resize-image" }} className="text-accent font-semibold hover:underline">Resize Image</Link> so the avatar stays crisp on high-DPI displays.</li>
          </ol>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
