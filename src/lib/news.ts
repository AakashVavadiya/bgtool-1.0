import { tools, resolveCanonicalToolSlug, type Tool, type ToolCategory } from "@/lib/tools";
import { getGuideMetadata, PRIORITY_TOOL_SLUGS } from "@/lib/tool-metadata";
import { PRIORITY_CONTENT } from "@/lib/priority-content";
import { COMPANY_CONFIG } from "@/lib/company-config";

/**
 * Config flag (Phase 6 / Addendum item 7):
 * When true, guides outside REVIEWED_GUIDE_SLUGS emit `noindex, follow` and are
 * excluded from sitemap.xml while remaining reachable by direct URL.
 * Default is false per owner Addendum item 7 until Search Console impressions are reviewed.
 */
export const INDEX_ONLY_REVIEWED_GUIDES = false;

export const REVIEWED_GUIDE_SLUGS = new Set<string>(PRIORITY_TOOL_SLUGS);

export interface NewsSection {
  id: string;
  heading: string;
  paragraphs?: string[];
  list?: string[];
  ordered?: boolean;
}

export interface NewsFaq {
  q: string;
  a: string;
}

export interface NewsArticle {
  slug: string;
  toolSlug: string;
  toolName: string;
  category: ToolCategory;
  title: string;
  metaTitle: string;
  description: string;
  keywords: string[];
  author: string;
  publishedAt: string;
  updatedAt: string;
  readingMinutes: number;
  reviewed: boolean;
  noindex: boolean;
  sections: NewsSection[];
  faqs: NewsFaq[];
}

export const NEWS_PUBLISHED_AT = "2026-10-20";

const SERVER_AI_SLUGS = new Set(["remove-background", "blur-face"]);
const HYBRID_SLUGS = new Set(["remove-watermark", "image-to-text-ocr"]);

function formatAcceptsPhrase(accepts: string): string {
  const clean = accepts.trim();
  if (/^any image$/i.test(clean)) return "PNG, JPG, and WebP images";
  return clean;
}

function formatOutputsPhrase(outputs: string): string {
  const clean = outputs.trim();
  if (/^transparent png$/i.test(clean)) return "a transparent PNG file";
  return clean.charAt(0).toLowerCase() + clean.slice(1);
}

function getDefaultLimitsAndPrivacy(tool: Tool): {
  limits: string;
  privacy: string[];
  commonProblems: Array<{ problem: string; fix: string }>;
} {
  if (SERVER_AI_SLUGS.has(tool.slug)) {
    return {
      limits:
        "Accepts PNG, JPG, and WebP images up to 30 MB and 6000×6000 px (36 MP), processed 1 image at a time. Full uploaded resolution is exported on both free and paid plans.",
      privacy: [
        `${tool.name} transmits your image over HTTPS to bg.tools CPU inference workers, decodes it in volatile memory (RAM), returns your output, and discards the image immediately.`,
        "No uploaded images are saved to a gallery, archived on disk, or used to train AI models. Guests get 5 free uses/day without an account; signed-in accounts receive 10 daily Bronze Tokens.",
      ],
      commonProblems: [
        {
          problem: "Upload rejected for file size or format",
          fix: "Confirm the file is PNG, JPG, or WebP under 30 MB and no larger than 6000×6000 px.",
        },
        {
          problem: "Soft or imperfect edge detection on a cluttered photo",
          fix: "Start from a well-lit, unblurred original photo rather than a heavily compressed screenshot.",
        },
      ],
    };
  }

  if (HYBRID_SLUGS.has(tool.slug)) {
    return {
      limits:
        "Runs locally in your browser first, with optional server-side in-memory fallback up to 30 MB and 6000×6000 px when needed.",
      privacy: [
        `${tool.name} processes supported tasks directly inside your browser tab. When server fallback is used, files are processed in volatile memory and discarded immediately after returning the result.`,
      ],
      commonProblems: [
        {
          problem: "Low accuracy on heavily compressed or angled inputs",
          fix: "Use a sharp, straight, high-contrast source file before running the tool.",
        },
      ],
    };
  }

  if (tool.category === "PDF Tools") {
    const is25Batch = [
      "watermark-pdf",
      "crop-pdf",
      "resize-pdf",
      "repair-pdf",
      "page-numbers-pdf",
      "optimize-pdf",
      "remove-pdf-metadata",
    ].includes(tool.slug);
    const maxFiles = is25Batch ? 25 : 10;
    return {
      limits: `Runs directly in your browser (up to ${maxFiles} files per selection where multi-file input is supported). Maximum processing size depends on available browser memory.`,
      privacy: [
        `${tool.name} executes client-side inside your browser tab using pdf-lib and PDF.js. Your PDF documents stay on your device and are not uploaded to bg.tools servers.`,
      ],
      commonProblems: [
        {
          problem: "Password-protected PDF cannot be modified immediately",
          fix: "Enter the document password when prompted, or unlock the document first with Unlock PDF.",
        },
        {
          problem: "Very large multi-hundred-page PDF feels slow in the browser",
          fix: "Close unused browser tabs or split the PDF into smaller sections before processing.",
        },
      ],
    };
  }

  return {
    limits: `Accepts ${formatAcceptsPhrase(tool.accepts)} and exports ${formatOutputsPhrase(tool.outputs)} directly in your browser. Processing speed and maximum dimensions depend on your device and browser memory.`,
    privacy: [
      `${tool.name} runs directly inside your browser using HTML5 Canvas / client-side libraries. Your files are not uploaded to bg.tools servers, archived, or used for model training.`,
    ],
    commonProblems: [
      {
        problem: "Unexpected file format or unsupported input error",
        fix: `Check that your source file matches the supported inputs (${formatAcceptsPhrase(tool.accepts)}) and is not empty or corrupted.`,
      },
      {
        problem: "Output quality differs from expectations",
        fix: "Start from the original uncompressed file and review the live preview at 100% zoom before downloading.",
      },
    ],
  };
}

function buildArticle(tool: Tool): NewsArticle {
  const n = tool.name;
  const art = tool.seo.article;
  const priority = PRIORITY_CONTENT[tool.slug];
  const defaults = getDefaultLimitsAndPrivacy(tool);

  const acceptsText = formatAcceptsPhrase(priority?.accepts || tool.accepts);
  const outputsText = formatOutputsPhrase(priority?.outputs || tool.outputs);
  const limitsText = priority?.limitsSummary || defaults.limits;
  const commonProblems = priority?.commonProblems || defaults.commonProblems;
  const privacyParagraphs = defaults.privacy;

  const sections: NewsSection[] = [
    {
      id: "overview",
      heading: `What ${n} Does`,
      paragraphs: [
        priority?.intro || art.intro,
        `${n} accepts ${acceptsText} and outputs ${outputsText}.`,
      ],
    },
    {
      id: "formats-and-limits",
      heading: "Supported Formats and Real Limits",
      list: [
        `Supported input: ${acceptsText}`,
        `Output format: ${priority?.outputs || tool.outputs}`,
        `Limits & execution: ${limitsText}`,
      ],
    },
    {
      id: "how-to",
      heading: `How to Use ${n} Step by Step`,
      list: priority?.howTo || art.howTo,
      ordered: true,
    },
    {
      id: "common-problems",
      heading: "Common Problems and Fixes",
      list: commonProblems.map((item) => `${item.problem}: ${item.fix}`),
    },
    {
      id: "privacy",
      heading: "How Your Files Are Handled",
      paragraphs: privacyParagraphs,
    },
  ];

  const faqs: NewsFaq[] = (priority?.faqs || art.faqs).map((f) => ({ q: f.q, a: f.a }));

  const allText = sections
    .map((s) => [s.heading, ...(s.paragraphs ?? []), ...(s.list ?? [])].join(" "))
    .concat(faqs.map((f) => `${f.q} ${f.a}`))
    .join(" ");
  const wordCount = allText.trim().split(/\s+/).filter(Boolean).length;

  const guideMeta = getGuideMetadata(tool);
  const reviewed = REVIEWED_GUIDE_SLUGS.has(tool.slug);
  const noindex = INDEX_ONLY_REVIEWED_GUIDES && !reviewed;

  return {
    slug: tool.slug,
    toolSlug: tool.slug,
    toolName: n,
    category: tool.category,
    title: `${n}: Practical Guide, Formats & Troubleshooting`,
    metaTitle: guideMeta.metaTitle,
    description: guideMeta.metaDescription,
    keywords: tool.seo.keywords,
    author: COMPANY_CONFIG.guideAuthor,
    publishedAt: NEWS_PUBLISHED_AT,
    updatedAt: priority?.guideDateModified || tool.updatedAt || NEWS_PUBLISHED_AT,
    readingMinutes: Math.max(1, Math.ceil(wordCount / 200)),
    reviewed,
    noindex,
    sections,
    faqs,
  };
}

let cache: NewsArticle[] | null = null;

export function getNewsArticles(): NewsArticle[] {
  if (!cache) cache = tools.map(buildArticle);
  return cache;
}

export function getNewsArticle(slug: string): NewsArticle | undefined {
  const canonical = resolveCanonicalToolSlug(slug);
  return getNewsArticles().find((a) => a.slug === canonical);
}

export function getRelatedArticles(article: NewsArticle, limit = 4): NewsArticle[] {
  const all = getNewsArticles();
  const same = all.filter((a) => a.category === article.category && a.slug !== article.slug);
  const startIdx = same.findIndex((a) => a.slug > article.slug);
  const rotated =
    startIdx > 0 ? [...same.slice(startIdx), ...same.slice(0, startIdx)] : same;
  return rotated.slice(0, limit);
}

export function articleCharCount(article: NewsArticle): number {
  const sectionText = article.sections
    .map((s) => [s.heading, ...(s.paragraphs ?? []), ...(s.list ?? [])].join(" "))
    .join(" ");
  const faqText = article.faqs.map((f) => `${f.q} ${f.a}`).join(" ");
  return sectionText.length + faqText.length;
}
