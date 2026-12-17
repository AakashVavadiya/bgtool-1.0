import { tools, type Tool } from "@/lib/tools";
import {
  SITE_FACTS,
  getProcessingLocation,
  getProcessingLocationLabel,
  getProcessingPrivacyNote,
  type ProcessingLocation,
} from "@/config/siteFacts";
import { TOOL_KEYWORD_MAP, type WhichOneNote } from "./keywordMap";
import { BATCH_TOOL_CONTENT } from "./batchContent";

export interface ToolSeoStep {
  title: string;
  text: string;
}

export interface ToolSeoUseCase {
  title: string;
  text: string;
}

export interface ToolSeoFaq {
  q: string;
  a: string;
}

export interface ToolSeoSpecs {
  inputFormats: string;
  maxFileSize: string;
  outputFormat: string;
  processingLocation: ProcessingLocation;
}

export interface ToolSeoEntry {
  slug: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  title: string;
  metaDescription: string;
  h1: string;
  /** Optional grammatical How-to H2 heading (required for noun-style primaryKeyword; fallback: "How to {primaryKeyword}") */
  howToHeading?: string | undefined;
  intro: string;
  steps: ToolSeoStep[];
  whyUse: [string, string, string];
  useCases: ToolSeoUseCase[];
  specs: ToolSeoSpecs;
  faq: ToolSeoFaq[];
  relatedSlugs: string[];
  guideSlug: string;
  ogImage: string;
  canonicalGroup?: string | undefined;
  twinSlug?: string | undefined;
  whichOneNote?: WhichOneNote | undefined;
  rightsNote?: string | undefined;
  pricingCta?: {
    heading: string;
    body: string;
    ctaLabel: string;
  } | undefined;
  status: "draft" | "approved";
}

function sanitizeBannedText(text: string): string {
  return text
    .replace(/\bStudio-Grade\b/gi, "Clean")
    .replace(/\bEnterprise-grade\b/gi, "Reliable")
    .replace(/\b100% lossless\b/gi, "high-clarity")
    .replace(/\bzero quality loss\b/gi, "minimal visual loss")
    .replace(/\bAny image\b/gi, "PNG, JPG, and WebP images");
}

function titleCase(phrase: string): string {
  return phrase
    .split(/\s+/)
    .map((w) => {
      const upper = w.toUpperCase();
      if (["PDF", "PNG", "JPG", "JPEG", "WEBP", "HEIC", "SVG", "TIFF", "OCR", "AI", "DOC", "DOCX", "XLS", "XLSX", "PPT", "PPTX", "ODT", "ODS", "ODP", "ODG", "RTF", "EPUB", "PUB", "HTML", "XML", "ASCII", "HEX", "TXT", "MD", "KB", "MB", "DPI", "PDF/A", "E-INVOICE"].includes(upper)) {
        return upper;
      }
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(" ");
}

function deriveUniqueStepTitle(stepText: string, index: number, total: number, used: Set<string>): string {
  const lower = stepText.toLowerCase();
  let candidate = "";

  if (index === 0) {
    if (lower.includes("paste")) candidate = "Paste Your Input";
    else if (lower.includes("enter") || lower.includes("configure")) candidate = "Enter Details";
    else if (lower.includes("select")) candidate = "Select Source File";
    else candidate = "Upload Your File";
  } else if (index === total - 1) {
    if (lower.includes("copy")) candidate = "Copy or Save Output";
    else if (lower.includes("download")) candidate = "Download Output";
    else candidate = "Export Finished File";
  } else if (lower.includes("preview") || lower.includes("inspect") || lower.includes("review") || lower.includes("compare")) {
    candidate = "Preview Before Saving";
  } else if (lower.includes("reorder") || lower.includes("arrange") || lower.includes("drag")) {
    candidate = "Arrange Order";
  } else if (lower.includes("password") || lower.includes("encrypt")) {
    candidate = "Set Security Options";
  } else if (lower.includes("convert") || lower.includes("extract") || lower.includes("parse") || lower.includes("process") || lower.includes("wait")) {
    candidate = "Run Conversion";
  } else if (lower.includes("sign") || lower.includes("signature")) {
    candidate = "Place Signature";
  } else if (lower.includes("crop") || lower.includes("resize") || lower.includes("rotate") || lower.includes("angle")) {
    candidate = "Adjust Dimensions";
  } else {
    candidate = "Configure Options";
  }

  if (used.has(candidate)) {
    const fallbacks = [
      "Adjust Settings",
      "Check Live Preview",
      "Finalize Output",
      `Complete Step ${index + 1}`,
    ];
    candidate = fallbacks.find((f) => !used.has(f)) || `Step ${index + 1}`;
  }
  used.add(candidate);
  return candidate;
}

function buildSteps(tool: Tool): ToolSeoStep[] {
  const rawSteps = (tool.seo?.article?.howTo || []).slice(0, 4);
  const baseSteps =
    rawSteps.length >= 3
      ? rawSteps
      : [
          `Select your ${tool.accepts} file from your device.`,
          `Adjust the available ${tool.name} settings and check the preview.`,
          `Download the finished ${tool.outputs} result directly to your device.`,
        ];

  const used = new Set<string>();
  return baseSteps.map((step, i) => ({
    title: deriveUniqueStepTitle(step, i, baseSteps.length, used),
    text: sanitizeBannedText(step),
  }));
}

function buildWhyUse(
  tool: Tool,
  inputFormats: string,
  outputFormat: string,
  loc: ProcessingLocation,
): [string, string, string] {
  const privacyPoint =
    loc === "server"
      ? `Temporary RAM processing: files travel over HTTPS, run in volatile server memory, and are discarded immediately after returning your ${outputFormat}.`
      : loc === "hybrid"
        ? `Browser-first privacy: starts locally in your tab, and any optional server refinement pass discards uploaded data from RAM right after export.`
        : `Local browser execution: ${tool.name} runs directly on your device in client-side code without uploading ${inputFormats} files to remote storage.`;

  const limitPoint =
    loc === "server"
      ? `Full-resolution exports up to ${SITE_FACTS.maxResolutionLabel} and ${SITE_FACTS.maxFileSizeLabel} per file, with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with an account.`
      : `Clean ${outputFormat} output with zero watermarks, transparent controls, and direct local download up to ${SITE_FACTS.maxFileSizeLabel}.`;

  const existingBenefit = tool.seo?.article?.benefits?.[0];
  const workflowPoint = existingBenefit
    ? sanitizeBannedText(`${existingBenefit.heading}: ${existingBenefit.body}`)
    : `Purpose-built for ${inputFormats} → ${outputFormat} workflows without installing desktop software.`;

  return [privacyPoint, limitPoint, workflowPoint];
}

function buildUseCases(
  tool: Tool,
  primaryKeyword: string,
  secondaryKeywords: string[],
  outputFormat: string,
): ToolSeoUseCase[] {
  const seeds = secondaryKeywords.slice(0, 4);
  while (seeds.length < 3) {
    seeds.push(`${primaryKeyword} workflow ${seeds.length + 1}`);
  }
  const templates = [
    (kw: string) =>
      `Use ${tool.name} for ${kw} tasks when you need fast ${outputFormat} output directly in your web browser without desktop installs.`,
    (kw: string) =>
      `Streamline ${kw} jobs across desktop or mobile browsers with clear controls, instant preview, and direct file export.`,
    (kw: string) =>
      `Handle ${kw} requirements cleanly for work, study, or publishing while keeping output free of watermarks.`,
    (kw: string) =>
      `Prepare consistent ${outputFormat} deliverables for ${kw} workflows with predictable formatting and transparent limits.`,
  ];

  return seeds.map((kw, idx) => ({
    title: titleCase(kw),
    text: sanitizeBannedText(templates[idx % templates.length]!(kw)),
  }));
}

function buildFaqs(
  tool: Tool,
  primaryKeyword: string,
  inputFormats: string,
  outputFormat: string,
  loc: ProcessingLocation,
): ToolSeoFaq[] {
  const faqs: ToolSeoFaq[] = [];
  const seenQ = new Set<string>();

  const pushFaq = (q: string, a: string) => {
    const cleanQ = sanitizeBannedText(q).trim();
    const cleanA = sanitizeBannedText(a).trim();
    const key = cleanQ.toLowerCase();
    if (!cleanQ || !cleanA || seenQ.has(key)) return;
    seenQ.add(key);
    faqs.push({ q: cleanQ, a: cleanA });
  };

  for (const item of tool.seo?.article?.faqs || []) {
    pushFaq(item.q, item.a);
  }

  // Ensure every tool has at least 4 factual, tool-specific Q&As aligned with SITE_FACTS
  if (faqs.length < 4) {
    pushFaq(
      `Is ${tool.name} free to use on bg.tools?`,
      loc === "server"
        ? `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses per day without an account, and signing in unlocks ${SITE_FACTS.signedInDailyBronzeTokens} free daily Bronze Tokens. Paid Silver subscriptions and permanent Gold packs are available for higher volume.`
        : `Yes. ${tool.name} runs directly in your browser with no watermark on exported ${outputFormat} files. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free daily uses and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
    );
  }

  if (faqs.length < 4) {
    pushFaq(
      `Are my files uploaded when I use ${primaryKeyword}?`,
      getProcessingPrivacyNote(loc),
    );
  }

  if (faqs.length < 4) {
    pushFaq(
      `What file formats and size limits does ${tool.name} support?`,
      `${tool.name} accepts ${inputFormats} up to ${SITE_FACTS.maxFileSizeLabel} per file and exports ${outputFormat}. For images, bg.tools supports dimensions up to ${SITE_FACTS.maxResolutionLabel}.`,
    );
  }

  if (faqs.length < 4) {
    pushFaq(
      `Does ${tool.name} work on mobile browsers like iPhone and Android?`,
      `Yes. Because ${tool.name} runs inside standard modern browsers (Chrome, Safari, Edge, and Firefox), you can upload and save ${outputFormat} files on iPhone, iPad, Android, Windows, macOS, and Linux.`,
    );
  }

  return faqs.slice(0, 6);
}

const VERB_STYLE_KEYWORD_PREFIXES = [
  "remove ",
  "add ",
  "blur ",
  "compress ",
  "resize ",
  "crop ",
  "rotate ",
  "make ",
  "convert ",
  "merge ",
  "split ",
  "edit ",
  "sign ",
  "annotate ",
  "fill ",
  "create ",
  "rearrange ",
  "delete ",
  "extract ",
  "linearize ",
  "ocr ",
  "repair ",
  "password protect ",
  "unlock ",
  "redact ",
  "compare ",
  "change ",
  "rasterize ",
  "flatten ",
  "overlay ",
  "view ",
];

/**
 * Returns true when a primary keyword starts with an imperative verb phrase that reads
 * grammatically after "How to " (e.g., "remove background from image").
 * Noun-style keywords (e.g., "ai image upscaler", "online photo editor", "pdf to word")
 * return false and MUST define an explicit `howToHeading`.
 */
export function isVerbStylePrimaryKeyword(primaryKeyword: string): boolean {
  const norm = primaryKeyword.trim().toLowerCase();
  return VERB_STYLE_KEYWORD_PREFIXES.some((prefix) => norm.startsWith(prefix));
}

function formatConverterTarget(raw: string): string {
  const upperTokens = new Set([
    "pdf", "pdf/a", "jpg", "jpeg", "png", "webp", "heic", "tiff", "svg", "html",
    "docx", "doc", "xlsx", "xls", "pptx", "ppt", "odt", "odg", "ods", "odp",
    "rtf", "epub", "pub", "xml", "ascii", "ocr", "ai", "hex", "rgb", "base64",
  ]);
  return raw
    .split(/\s+/)
    .map((word) => {
      const lower = word.toLowerCase();
      if (lower === "to") return "to";
      if (lower === "base64") return "Base64";
      if (lower === "e-invoice") return "E-Invoice";
      if (upperTokens.has(lower)) return lower.toUpperCase();
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

function deriveConverterHowToHeading(primaryKeyword: string): string | undefined {
  const norm = primaryKeyword.trim().toLowerCase();
  // Match noun-style "X to Y" converters (e.g. "pdf to word", "image to base64", "xml e-invoice to pdf")
  if (!isVerbStylePrimaryKeyword(norm) && /\bto\b/.test(norm) && !/\bconverter\b/.test(norm)) {
    return `How to Convert ${formatConverterTarget(norm)}`;
  }
  return undefined;
}

function buildEntry(tool: Tool): ToolSeoEntry {
  const seed = TOOL_KEYWORD_MAP[tool.slug];
  const loc = getProcessingLocation(tool.slug);
  const primaryKeyword = seed?.primaryKeyword || tool.name.toLowerCase();
  const secondaryKeywords = seed?.secondaryKeywords || tool.seo.keywords.slice(0, 4);

  const rawAccepts = seed?.inputFormats || tool.accepts;
  const inputFormats = /^any image$/i.test(rawAccepts.trim())
    ? "PNG, JPG, WebP, GIF, BMP"
    : sanitizeBannedText(rawAccepts);
  const outputFormat = sanitizeBannedText(seed?.outputFormat || tool.outputs);

  const title = seed?.title || `${titleCase(primaryKeyword)} Free Online | bg.tools`;
  const h1 = seed?.h1 || titleCase(primaryKeyword);
  const metaDescription =
    seed?.metaDescription ||
    `Use ${primaryKeyword} online on bg.tools. Accepts ${inputFormats}, outputs ${outputFormat}, and runs cleanly with zero watermarks and instant download.`;

  const intro = sanitizeBannedText(
    seed?.introOverride ||
      `${tool.seo.article.intro} Use ${primaryKeyword} directly on bg.tools with ${inputFormats} inputs and ${outputFormat} output (${getProcessingLocationLabel(loc).toLowerCase()}).`,
  );

  const validToolSlugs = new Set(tools.map((t) => t.slug));
  const relatedSlugs = (seed?.relatedSlugs || [])
    .filter((s) => s !== tool.slug && validToolSlugs.has(s))
    .slice(0, 6);

  const rich = BATCH_TOOL_CONTENT[tool.slug];
  const howToHeading =
    rich?.howToHeading ||
    seed?.howToHeading ||
    deriveConverterHowToHeading(primaryKeyword);

  return {
    slug: tool.slug,
    primaryKeyword,
    secondaryKeywords,
    title,
    metaDescription,
    h1,
    howToHeading,
    intro: rich ? sanitizeBannedText(rich.intro) : intro,
    steps: rich ? rich.steps : buildSteps(tool),
    whyUse: rich ? rich.whyUse : buildWhyUse(tool, inputFormats, outputFormat, loc),
    useCases: rich
      ? rich.useCases
      : buildUseCases(tool, primaryKeyword, secondaryKeywords, outputFormat),
    specs: {
      inputFormats,
      maxFileSize: SITE_FACTS.maxFileSizeLabel,
      outputFormat,
      processingLocation: loc,
    },
    faq: rich ? rich.faq : buildFaqs(tool, primaryKeyword, inputFormats, outputFormat, loc),
    relatedSlugs,
    guideSlug: tool.slug,
    ogImage: `/og/tools/${tool.slug}.png`,
    canonicalGroup: seed?.canonicalGroup,
    twinSlug: seed?.twinSlug,
    whichOneNote: seed?.whichOneNote,
    rightsNote: rich?.rightsNote,
    pricingCta: rich?.pricingCta,
    status: rich?.status || "draft",
  };
}

export const TOOL_SEO: Record<string, ToolSeoEntry> = Object.fromEntries(
  tools.map((tool) => [tool.slug, buildEntry(tool)]),
);

export const TOOL_SEO_LIST: ToolSeoEntry[] = tools.map((tool) => TOOL_SEO[tool.slug]!);

export function getToolSeo(slug: string): ToolSeoEntry | undefined {
  return TOOL_SEO[slug];
}
