import { SITE_FACTS } from "@/config/siteFacts";
import { tools, type Tool } from "@/lib/tools";
import { TOOL_SEO } from "./toolSeo";

export type HubId = "ai" | "image" | "pdf" | "convert" | "developer";

export interface HubDefinition {
  id: HubId;
  path: `/tools/${HubId}`;
  name: string;
  shortName: string;
  title: string;
  metaDescription: string;
  h1: string;
  badge: string;
  intro: string;
  workflowSummary: string;
  processingNote: string;
  highlights: [string, string, string];
  faq: Array<{ q: string; a: string }>;
}

export const AI_HUB_SLUGS = new Set<string>([
  "remove-background",
  "upscale-image",
  "remove-watermark",
  "blur-face",
  "image-to-text-ocr",
  "pdf-ocr",
]);

export const DEVELOPER_HUB_SLUGS = new Set<string>([
  "image-to-base64",
  "base64-to-image",
  "image-to-binary",
  "binary-to-image",
  "image-to-hex",
  "hex-to-image",
  "image-to-octal",
  "octal-to-image",
  "image-to-decimal",
  "decimal-to-image",
  "image-to-ascii",
  "ascii-to-image",
  "html-to-image",
  "color-picker-from-image",
  "generate-password",
]);

export const IMAGE_CORE_SLUGS = new Set<string>([
  "remove-background",
  "upscale-image",
  "remove-watermark",
  "blur-face",
  "image-to-text-ocr",
  "photo-editor",
  "compress-image",
  "resize-image",
  "crop-image",
  "rotate-image",
  "square-your-image",
  "watermark-image",
  "meme-generator",
  "color-picker-from-image",
  "convert-to-jpg",
  "convert-from-jpg",
]);

export const CONVERTER_PRIMARY_SLUGS = new Set<string>([
  "convert-to-jpg",
  "convert-from-jpg",
  "image-to-word",
  "image-to-excel",
  "image-to-powerpoint",
  "word-to-image",
  "excel-to-image",
  "powerpoint-to-image",
  "convert-to-pdf",
  "convert-pdf-to",
]);

export const CATEGORY_HUBS: Record<HubId, HubDefinition> = {
  ai: {
    id: "ai",
    path: "/tools/ai",
    name: "AI Image & OCR Tools",
    shortName: "AI Tools",
    title: "AI Image Tools Online Free — Cutouts, OCR & Blur | bg.tools",
    metaDescription:
      "Use bg.tools AI image tools online: remove image backgrounds, blur faces, clean watermarks on owned photos, upscale 2x/4x, and extract text via OCR.",
    h1: "AI Image & OCR Tools",
    badge: "AI & Vision Suite",
    intro:
      `Run focused AI and vision workflows without desktop installs across bg.tools. Isolate fine hair and products in Remove Background, anonymize crowd photos in Blur Face, clean owned-image timestamps in Remove Watermark, enlarge graphics 2× or 4× in AI Image Upscaler, and extract selectable text across 79 languages in Image to Text OCR or scanned PDF OCR.`,
    workflowSummary:
      `All tools accept files up to ${SITE_FACTS.maxFileSizeLabel} (and up to ${SITE_FACTS.maxResolutionLabel} for neural image jobs) with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens on a free account—always watermark-free.`,
    processingNote:
      "Remove Background and Blur Face process uploads over encrypted HTTPS in temporary server memory (RAM) and discard them immediately. Remove Watermark and Image to Text OCR use browser-first hybrid pipelines, while AI Image Upscaler and PDF OCR run locally inside your browser tab.",
    highlights: [
      `Original-resolution outputs up to ${SITE_FACTS.maxResolutionLabel} with zero watermarks on free and paid tiers.`,
      "Clear per-tool privacy: volatile server RAM discarded immediately for neural workers; local browser execution for client-side tools.",
      `Try ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day without signing in, or sign in for ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
    ],
    faq: [
      {
        q: "Which bg.tools AI tools upload images to server memory versus running locally?",
        a: "Remove Background and Blur Face upload images over HTTPS to bg.tools CPU workers in temporary server RAM and discard image bytes immediately after returning your download. AI Image Upscaler and PDF OCR run locally in your browser, while Remove Watermark and Image to Text OCR run hybrid browser-first pipelines.",
      },
      {
        q: "Are exported images watermarked on the free tier?",
        a: `No. Both guest users (${SITE_FACTS.guestFreeUsesPerDay} uses/day) and signed-in free accounts (${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens) receive watermark-free exports at original uploaded dimensions up to ${SITE_FACTS.maxResolutionLabel}.`,
      },
      {
        q: "Does bg.tools use uploaded photos to train AI models?",
        a: "No. Uploaded images are never archived, displayed in a gallery, or used to train machine-learning models.",
      },
    ],
  },
  image: {
    id: "image",
    path: "/tools/image",
    name: "Online Image Tools",
    shortName: "Image Tools",
    title: "Online Image Tools Free — Edit, Resize & Cutout | bg.tools",
    metaDescription:
      "Edit, compress, resize, crop, rotate, square, watermark, upscale, and remove backgrounds from PNG, JPG, and WebP photos directly on bg.tools.",
    h1: "Online Image Tools",
    badge: "Image Suite",
    intro:
      `Handle everyday photo prep, social sizing, and creative retouching from one workspace. Open our full-screen Photo Editor with Tone Curves and layers, shrink heavy camera shots to an exact KB target in Compress Image, reframe 1:1 or 16:9 crops, batch-rotate or watermark folders locally, or jump straight into neural background removal.`,
    workflowSummary:
      `Process PNG, JPG, and WebP files up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in—zero watermarks on every download.`,
    processingNote:
      "Standard editing, compressing, resizing, cropping, rotating, squaring, watermarking, and format conversion run completely inside your browser tab so files stay on your device. Neural matting (Remove Background) and Face Blur process over HTTPS in temporary server RAM and discard files immediately.",
    highlights: [
      "Local HTML5 Canvas speed for editing, compressing, cropping, rotating, and watermarking without waiting on uploads.",
      "Target-KB compression, exact pixel resizing, 5 square-padding modes, and full-screen darkroom adjustments in one hub.",
      `Consistent limits up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel} with zero watermarks.`,
    ],
    faq: [
      {
        q: "Which image tools run 100% inside my browser without uploading files?",
        a: "Photo Editor, Compress Image, Resize Image, Crop Image, Rotate Image, Square Your Image, Add Watermark, Meme Generator, Color Picker, AI Image Upscaler, Convert to JPG, and Convert From JPG all run locally inside your browser tab.",
      },
      {
        q: "What file formats and maximum upload size are supported across image tools?",
        a: `Core image tools accept PNG, JPG, and WebP files up to ${SITE_FACTS.maxFileSizeLabel} (with GIF, BMP, and AVIF supported on dedicated format tools and Photo Editor).`,
      },
      {
        q: "Can I resize or watermark multiple photos at once?",
        a: "Yes. Rotate Image and Add Watermark to Image both support multi-image batch mode directly in your browser with bulk ZIP export.",
      },
    ],
  },
  pdf: {
    id: "pdf",
    path: "/tools/pdf",
    name: "Online PDF Tools",
    shortName: "PDF Tools",
    title: "Online PDF Tools Free — Merge, Split, Sign & Edit | bg.tools",
    metaDescription:
      "Merge, split, compress, edit, sign, protect, unlock, OCR, and convert PDF files locally in your browser on bg.tools with zero server uploads.",
    h1: "Online PDF Tools",
    badge: "Browser PDF Suite",
    intro:
      `Organize, sign, compress, secure, and convert PDF documents without uploading confidential contracts or tax filings to remote clouds. Every PDF utility on bg.tools runs inside your browser tab using pdf-lib and client-side converters—covering multi-file merging (up to 10–25 PDFs depending on the tool), target-size compression, visual e-signing, PDF editing, structured e-invoicing, and Office exports.`,
    workflowSummary:
      `Every PDF tool supports files up to ${SITE_FACTS.maxFileSizeLabel} per file, detects password-protected PDFs locally for unlocking, and exports clean documents with zero watermarks.`,
    processingNote:
      "100% browser-side processing: all PDF organizing, editing, signing, redaction, compression, OCR, and format conversions execute directly inside your browser tab so sensitive files never leave your device.",
    highlights: [
      "Private local PDF assembly via pdf-lib—contracts, bank statements, and HR forms stay strictly on your device.",
      "Complete toolkit: organize pages, edit text/shapes, sign, redact, adjust page size/metadata, and convert to/from Word, Excel, PowerPoint, and images.",
      `Free daily access (${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens) with zero watermarks.`,
    ],
    faq: [
      {
        q: "Are my PDF files uploaded to a remote server?",
        a: "No. Every PDF tool on bg.tools runs completely inside your browser tab using client-side libraries, so confidential documents never leave your device.",
      },
      {
        q: "What are the file-size and batch limits on PDF tools?",
        a: `Individual PDF files up to ${SITE_FACTS.maxFileSizeLabel} are supported. Standard multi-file tools (like Merge PDF and Image to PDF) accept up to 10 files per selection, while batch utility tools (like Change PDF Page Size, Watermark, Crop, Repair, Page Numbers, Web Optimize, and Remove Metadata) accept up to 25 files per selection.`,
      },
      {
        q: "Can I process password-protected PDFs?",
        a: "Yes. When you drop a locked PDF into any PDF tool, the workspace detects encryption locally and prompts you for its password so you can unlock and process it in-browser.",
      },
    ],
  },
  convert: {
    id: "convert",
    path: "/tools/convert",
    name: "File & Format Converters",
    shortName: "File Converters",
    title: "Online File Converters Free — PDF, Office & Image | bg.tools",
    metaDescription:
      "Convert PDF to Word, Excel, PowerPoint, JPG, PNG, RTF, ODT, or PDF/A—and convert Office, HEIC, WebP, SVG, and Markdown files to PDF in-browser.",
    h1: "Online File & Format Converters",
    badge: "Format Converters",
    intro:
      `Move smoothly between PDF, Microsoft Office (DOCX, DOC, XLSX, XLS, PPTX, PPT), OpenDocument (ODT, ODS, ODP), web formats (HTML, Markdown, RTF, EPUB), and raster or vector graphics (JPG, PNG, WebP, AVIF, HEIC, SVG, TIFF) right inside your browser. Every converter runs client-side with clear input-format pickers and zero watermarks.`,
    workflowSummary:
      `Convert documents and images up to ${SITE_FACTS.maxFileSizeLabel} locally in your tab with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    processingNote:
      "All file and document format converters in this hub execute locally inside your browser tab—no external file uploads or cloud conversion queues.",
    highlights: [
      "Full two-way Office ↔ PDF coverage including dedicated .docx/.xlsx/.pptx OOXML pickers and legacy .doc/.xls/.ppt support.",
      "Dedicated image converters including PNG/WebP/AVIF → JPG (with automatic white transparency fill) and JPG → 7 formats.",
      `Browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel} with zero watermarks.`,
    ],
    faq: [
      {
        q: "Why does bg.tools offer both Word to PDF and DOCX to PDF (and similar Office pairs)?",
        a: "Word to PDF accepts both legacy .doc and modern .docx files in one picker, whereas DOCX to PDF restricts the picker strictly to modern Office Open XML (.docx) files. The same input-scope split applies to Excel/XLSX and PowerPoint/PPTX.",
      },
      {
        q: "Do PDF to Word, PDF to Excel, and PDF to PowerPoint run locally?",
        a: "Yes. All PDF-to-Office and Office-to-PDF converters execute completely inside your browser tab without uploading your documents to external servers.",
      },
      {
        q: "What happens to transparent PNG areas when converting to JPG?",
        a: "Convert to JPG automatically fills transparent regions with solid white (#FFFFFF) before JPEG encoding so cutouts never turn black.",
      },
    ],
  },
  developer: {
    id: "developer",
    path: "/tools/developer",
    name: "Developer & Encoding Tools",
    shortName: "Developer Tools",
    title: "Developer Image & Encoding Tools Free Online | bg.tools",
    metaDescription:
      "Browser-side developer utilities: Base64, Binary, Hex, Octal, Decimal, and ASCII image encoders/decoders, HTML to Image, Color Picker, and Web Crypto keys.",
    h1: "Developer & Encoding Tools",
    badge: "Developer Utilities",
    intro:
      `Inspect raw image byte streams, generate Data URIs, debug API payloads, render HTML snippets to PNG/JPG, sample exact HEX/RGB/HSL values, or generate Web Crypto keys without installing CLI packages. Every developer utility runs locally inside your browser tab so proprietary icons, firmware arrays, and test payloads stay strictly on your machine.`,
    workflowSummary:
      `Encode or decode PNG, JPG, WebP, GIF, and BMP files up to ${SITE_FACTS.maxFileSizeLabel} with Space, Comma, Newline, or unseparated byte delimiters and zero server logging.`,
    processingNote:
      "100% client-side JavaScript & Web Crypto execution: byte encoders, decoders, HTML canvas rendering, color sampling, and random key generation run exclusively inside your browser tab.",
    highlights: [
      "Complete two-way byte codecs: Base64, Binary (base-2), Hex (base-16), Octal (base-8), Decimal (0–255), and ASCII art.",
      "Frontend & UI helpers: HTML/CSS snippet to PNG/JPG renderer, pixel-accurate HEX/RGB/HSL Color Picker, and window.crypto.getRandomValues key generator.",
      "Zero network calls for your payloads—safe for API fixtures, embedded firmware arrays, and internal screenshots.",
    ],
    faq: [
      {
        q: "Are encoded strings, API payloads, or generated passwords ever sent to bg.tools servers?",
        a: "No. Every encoder, decoder, color sampler, HTML renderer, and Web Crypto password generator in this hub runs strictly inside local browser memory.",
      },
      {
        q: "Which delimiters do the Binary, Hex, Octal, and Decimal encoders support?",
        a: "All four numeric byte encoders let you choose Space, Comma, Newline, or None delimiters to match C arrays, JavaScript Uint8Arrays, Python lists, or shell scripts.",
      },
      {
        q: "Does bg.tools also offer a REST API for automated image processing?",
        a: "Yes. Visit our API Platform (/api) and REST API Documentation (/docs/api) to integrate background removal and image processing into backend pipelines.",
      },
    ],
  },
};

export const HUB_LIST: HubDefinition[] = [
  CATEGORY_HUBS.ai,
  CATEGORY_HUBS.image,
  CATEGORY_HUBS.pdf,
  CATEGORY_HUBS.convert,
  CATEGORY_HUBS.developer,
];

/**
 * Deterministic primary hub for every live tool slug (drives 4-level breadcrumbs: Home > Tools > Hub > Tool).
 */
export function getPrimaryHubForTool(tool: Tool): HubDefinition {
  if (AI_HUB_SLUGS.has(tool.slug) && tool.slug !== "pdf-ocr") {
    return CATEGORY_HUBS.ai;
  }
  if (DEVELOPER_HUB_SLUGS.has(tool.slug)) {
    return CATEGORY_HUBS.developer;
  }
  if (CONVERTER_PRIMARY_SLUGS.has(tool.slug)) {
    return CATEGORY_HUBS.convert;
  }
  if (tool.category === "PDF Tools") {
    return CATEGORY_HUBS.pdf;
  }
  return CATEGORY_HUBS.image;
}

/**
 * Returns the full curated list of live tools belonging to a category hub page.
 */
export function getToolsForHub(hubId: HubId): Tool[] {
  return tools.filter((tool) => {
    switch (hubId) {
      case "ai":
        return AI_HUB_SLUGS.has(tool.slug);
      case "image":
        return IMAGE_CORE_SLUGS.has(tool.slug);
      case "pdf":
        return tool.category === "PDF Tools";
      case "convert":
        return (
          CONVERTER_PRIMARY_SLUGS.has(tool.slug) ||
          (tool.slug.includes("-to-") && !DEVELOPER_HUB_SLUGS.has(tool.slug))
        );
      case "developer":
        return (
          DEVELOPER_HUB_SLUGS.has(tool.slug) ||
          tool.slug === "pdf-to-markdown" ||
          tool.slug === "markdown-to-pdf" ||
          tool.slug === "pdf-to-html" ||
          tool.slug === "pdf-invoice-to-einvoice" ||
          tool.slug === "xml-einvoice-to-pdf"
        );
    }
  });
}

/**
 * Descriptive anchor text for a tool (never generic "Open" or truncated phrases).
 */
export function getDescriptiveToolAnchor(slug: string, fallbackName: string): string {
  const entry = TOOL_SEO[slug];
  if (entry?.h1) {
    return entry.h1.replace(/\.$/, "");
  }
  return fallbackName;
}
