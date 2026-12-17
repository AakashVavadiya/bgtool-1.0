import { createFileRoute } from "@tanstack/react-router";
import { CategoryHubPage } from "@/components/CategoryHubPage";
import { buildPageMeta } from "@/lib/seo";
import { CATEGORY_HUBS } from "@/seo/hubs";
import { buildHubPageJsonLd } from "@/seo/schema";
import { REMOVE_BG_USE_CASE_LIST } from "@/seo/useCases";

const hub = CATEGORY_HUBS.ai;

const useCaseLinks = REMOVE_BG_USE_CASE_LIST.map((u) => ({
  path: u.path,
  label: u.anchorLabel,
  summary: u.metaDescription,
}));

export const Route = createFileRoute("/tools/ai")({
  head: () =>
    buildPageMeta({
      title: hub.title,
      description: hub.metaDescription,
      path: hub.path,
      jsonLd: buildHubPageJsonLd({
        name: hub.h1,
        description: hub.metaDescription,
        path: hub.path,
        breadcrumbs: [
          { name: "Home", path: "/" },
          { name: "Tools", path: "/tools" },
          { name: hub.shortName, path: hub.path },
        ],
        faq: hub.faq,
      }),
    }),
  component: () => <CategoryHubPage hub={hub} useCaseLinks={useCaseLinks} />,
});
