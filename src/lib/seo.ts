const RAW_SITE_URL = (typeof process !== "undefined" && process.env?.["SITE_URL"]) || "https://bg.tools";
export const SITE_URL = RAW_SITE_URL.trim()
  .replace(/^https?:\/\/(www\.)?/i, "https://")
  .replace(/\/+$/, "");
export const BRAND_NAME = "bg.tools";

const CANONICAL_SLUG_ALIASES: Record<string, string> = {
  "clean-upscale": "upscale-image",
  "rotate-crop": "rotate-image",
  "convert-compress": "compress-image",
  "images-to-pdf": "image-to-pdf",
  "image-to-text": "image-to-text-ocr",
  "remove-bg": "remove-background",
  "face-blur": "blur-face",
  "convert-image": "convert-to-jpg",
  "batch-png": "convert-from-jpg",
};

export function normalizeCanonicalPath(rawPath: string): string {
  const clean = (rawPath || "/").split("?")[0]!.split("#")[0]!.trim();
  const withSlash = clean.startsWith("/") ? clean : `/${clean}`;
  if (withSlash === "/") return "/";
  const trimmed = withSlash.replace(/\/+$/, "");

  const toolMatch = trimmed.match(/^\/tools\/([^/]+)$/);
  if (toolMatch?.[1] && CANONICAL_SLUG_ALIASES[toolMatch[1]]) {
    return `/tools/${CANONICAL_SLUG_ALIASES[toolMatch[1]]}`;
  }
  const newsMatch = trimmed.match(/^\/news\/([^/]+)$/);
  if (newsMatch?.[1] && CANONICAL_SLUG_ALIASES[newsMatch[1]]) {
    return `/news/${CANONICAL_SLUG_ALIASES[newsMatch[1]]}`;
  }
  return trimmed;
}

export function buildCanonicalUrl(rawPath: string): string {
  const normPath = normalizeCanonicalPath(rawPath);
  return `${SITE_URL}${normPath}`;
}

export const METADATA_RULES = {
  minTitle: 30,
  maxTitle: 60,
  minDescription: 110,
  maxDescription: 155,
} as const;

export interface PageMetaOptions {
  title: string;
  description: string;
  path: string;
  image?: string | undefined;
  ogImage?: string | undefined;
  /** @deprecated Meta keywords tag is intentionally omitted from rendered HTML. */
  keywords?: string[] | undefined;
  noindex?: boolean | undefined;
  robots?: string | undefined;
  type?: ("website" | "article" | "profile") | undefined;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>> | undefined;
}

export function resolveOgImageUrl(rawImage?: string): string {
  const value = (rawImage || "/og-image.png").trim();
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE_URL}${value.startsWith("/") ? value : `/${value}`}`;
}

/**
 * Single metadata helper used by every page.
 * Emits matching <title>, description, canonical, Open Graph, and Twitter Card tags,
 * never outputs <meta name="keywords">, and supports per-page ogImage with /og-image.png fallback.
 */
export function buildPageMeta({
  title,
  description,
  path,
  image,
  ogImage,
  noindex = false,
  robots,
  type = "website",
  jsonLd,
}: PageMetaOptions) {
  const canonicalUrl = buildCanonicalUrl(path);
  const resolvedImage = resolveOgImageUrl(ogImage || image);

  const cleanTitle = title.replace(/\s+/g, " ").trim();
  const cleanDescription = description.replace(/\s+/g, " ").trim();

  const meta: Array<Record<string, string>> = [
    { title: cleanTitle },
    { name: "description", content: cleanDescription },
    { property: "og:title", content: cleanTitle },
    { property: "og:description", content: cleanDescription },
    { property: "og:url", content: canonicalUrl },
    { property: "og:type", content: type },
    { property: "og:site_name", content: BRAND_NAME },
    { property: "og:image", content: resolvedImage },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: cleanTitle },
    { name: "twitter:description", content: cleanDescription },
    { name: "twitter:image", content: resolvedImage },
  ];

  if (robots) {
    meta.push({ name: "robots", content: robots });
  } else if (noindex) {
    meta.push({ name: "robots", content: "noindex, nofollow" });
  } else {
    meta.push({
      name: "robots",
      content: "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1",
    });
  }

  const links: Array<Record<string, string>> = [
    { rel: "canonical", href: canonicalUrl },
  ];

  const scripts: Array<Record<string, string>> = [];
  if (jsonLd) {
    const list = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
    list.forEach((schema) => {
      scripts.push({
        type: "application/ld+json",
        children: JSON.stringify(schema),
      });
    });
  }

  return { meta, links, scripts };
}

// 
// Google Rich Snippet Structured Data (Schema.org) Builders
// 

/**
 * WebSite Schema
 */
export function buildWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: BRAND_NAME,
    url: `${SITE_URL}/`,
    inLanguage: "en",
  };
}

/**
 * Organization Schema for Entity Trust & Knowledge Panel
 */
export function buildOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: BRAND_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/favicon.svg`,
    description: "Privacy-first creative AI utilities, neural matting models, and high-performance image processing tools created by Upanishad.",
    sameAs: [
      "https://github.com/AakashVavadiya",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "Customer Support",
      url: `${SITE_URL}/contact`,
    },
  };
}

/**
 * BreadcrumbList Schema for Google SERP Hierarchy
 */
export function buildBreadcrumbsSchema(
  items: Array<{ name: string; path: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.path.startsWith("http") ? item.path : buildCanonicalUrl(item.path),
    })),
  };
}

/**
 * FAQPage Schema for Expandable Rich Snippets in SERP
 */
export function buildFaqSchema(faqs: Array<{ q: string; a: string }>) {
  if (!faqs || faqs.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.a,
      },
    })),
  };
}

/**
 * HowTo Schema for Step-by-Step Rich Snippets in SERP
 */
export function buildHowToSchema({
  name,
  description,
  steps,
  totalTime = "PT1M",
}: {
  name: string;
  description: string;
  steps: string[];
  totalTime?: string;
}) {
  if (!steps || steps.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: `How to use ${name}`,
    description,
    totalTime,
    step: steps.map((s, idx) => ({
      "@type": "HowToStep",
      position: idx + 1,
      name: `Step ${idx + 1}`,
      text: s,
    })),
  };
}

