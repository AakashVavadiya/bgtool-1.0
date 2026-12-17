import { createFileRoute } from "@tanstack/react-router";
import { RemoveBgUseCasePage } from "@/components/RemoveBgUseCasePage";
import { buildPageMeta } from "@/lib/seo";
import { buildUseCasePageJsonLd } from "@/seo/schema";
import { REMOVE_BG_USE_CASES } from "@/seo/useCases";

const uc = REMOVE_BG_USE_CASES["white-background"];

export const Route = createFileRoute("/remove-background/white-background")({
  head: () =>
    buildPageMeta({
      title: uc.title,
      description: uc.metaDescription,
      path: uc.path,
      jsonLd: buildUseCasePageJsonLd({
        name: uc.h1,
        description: uc.metaDescription,
        path: uc.path,
        breadcrumbs: [
          { name: "Home", path: "/" },
          { name: "Tools", path: "/tools" },
          { name: "AI Tools", path: "/tools/ai" },
          { name: "Remove Background", path: "/tools/remove-background" },
          { name: uc.shortLabel, path: uc.path },
        ],
        faq: uc.faq,
      }),
    }),
  component: () => <RemoveBgUseCasePage useCase={uc} />,
});
