import type { Tool } from "./tools-catalog/types";

export const PRIORITY_TOOL_SLUGS = [
  "remove-background",
  "upscale-image",
  "remove-watermark",
  "compress-image",
  "image-to-text-ocr",
  "blur-face",
  "photo-editor",
  "crop-image",
  "resize-image",
  "merge-pdf",
  "image-to-pdf",
  "convert-to-jpg",
  "pdf-to-word",
  "sign-pdf",
  "heic-to-pdf",
] as const;

export interface ToolMetaEntry {
  metaTitle: string;
  metaDescription: string;
  ogImage?: string | undefined;
}

/**
 * Hand-crafted, verified metadata for the 15 priority tools.
 * Flagged as needs-human-review in DECISIONS-NEEDED.md.
 */
export const PRIORITY_TOOL_META: Record<string, ToolMetaEntry> = {
  "remove-background": {
    metaTitle: "Remove Background from Image Free, AI Tool | bg.tools",
    metaDescription:
      "Remove an image background online and download a transparent PNG at full resolution. Try free or sign in for 10 daily credits.",
  },
  "upscale-image": {
    metaTitle: "Upscale Image Online Free — Enlarge Photos | bg.tools",
    metaDescription:
      "Enlarge PNG, JPG, and WebP photos online in your browser with sharp edge preservation and instant preview. Export clean images with no watermark.",
  },
  "remove-watermark": {
    metaTitle: "Remove Watermark from Image Online Free | bg.tools",
    metaDescription:
      "Remove logos, text stamps, and overlays from PNG, JPG, and WebP photos online. Supports automatic detection and manual brush cleanup.",
  },
  "compress-image": {
    metaTitle: "Compress Image Online Free (JPG, PNG, WebP) | bg.tools",
    metaDescription:
      "Shrink JPG, PNG, and WebP file sizes directly in your browser using a quality slider or target KB size. Preview savings before downloading.",
  },
  "image-to-text-ocr": {
    metaTitle: "Image to Text (OCR) Online Free Extractor | bg.tools",
    metaDescription:
      "Extract editable text from JPG, PNG, WebP, and screenshot images online with multi-language OCR. Copy recognized text or download as a file.",
  },
  "blur-face": {
    metaTitle: "Blur Faces in Photos Online Free for Privacy | bg.tools",
    metaDescription:
      "Detect and blur faces in PNG, JPG, and WebP photos online with Gaussian blur, pixelation, or solid masks. Adjust regions manually before export.",
  },
  "photo-editor": {
    metaTitle: "Online Photo Editor Free: Filters & Adjust | bg.tools",
    metaDescription:
      "Edit photos online in your browser with brightness, contrast, saturation, filter presets, rotation, and instant JPG, PNG, or WebP download.",
  },
  "crop-image": {
    metaTitle: "Crop Image Online Free to Custom Ratios | bg.tools",
    metaDescription:
      "Crop PNG, JPG, and WebP images online in your browser using freeform handles or 1:1, 4:3, 16:9, and 9:16 presets with full-resolution export.",
  },
  "resize-image": {
    metaTitle: "Resize Image Online Free by Pixels or Scale | bg.tools",
    metaDescription:
      "Resize JPG, PNG, and WebP images online by exact pixel width and height or percentage scale with locked aspect ratio directly in your browser.",
  },
  "merge-pdf": {
    metaTitle: "Merge PDF Files Online Free in Your Browser | bg.tools",
    metaDescription:
      "Combine up to 10 PDF files into one document directly in your browser. Reorder pages, preview thumbnails, and download your merged PDF.",
  },
  "image-to-pdf": {
    metaTitle: "Convert Images to PDF Online Free (JPG, PNG) | bg.tools",
    metaDescription:
      "Turn JPG, PNG, and WebP images into a single PDF document directly in your browser. Choose page size, margins, and image order before export.",
  },
  "convert-to-jpg": {
    metaTitle: "Convert Images to JPG Online Free in Browser | bg.tools",
    metaDescription:
      "Convert PNG, WebP, BMP, and GIF images to JPG directly in your browser with adjustable compression quality and custom background fill color.",
  },
  "pdf-to-word": {
    metaTitle: "Convert PDF to Word (DOCX) Online Free | bg.tools",
    metaDescription:
      "Convert PDF documents into editable Word DOCX files directly in your browser while preserving text structure and layout for quick editing.",
  },
  "sign-pdf": {
    metaTitle: "Sign PDF Online Free: Draw or Type Signature | bg.tools",
    metaDescription:
      "Add a drawn, typed, or uploaded signature to any PDF page directly in your browser. Position, resize, and download the signed PDF instantly.",
  },
  "heic-to-pdf": {
    metaTitle: "Convert HEIC to PDF Online Free in Browser | bg.tools",
    metaDescription:
      "Convert Apple HEIC and HEIF photos from iPhone or iPad into shareable PDF documents directly in your browser with layout and margin controls.",
  },
};

/**
 * Hand-crafted, verified metadata for the 15 priority guides.
 * Never reuses the first paragraph and never truncates with ellipsis.
 */
export const PRIORITY_GUIDE_META: Record<string, ToolMetaEntry> = {
  "remove-background": {
    metaTitle: "How to Remove a Background Online: Guide (2026) | bg.tools",
    metaDescription:
      "Step-by-step guide to removing an image background: preparing the photo, handling hair and edges, and exporting a transparent PNG.",
  },
  "upscale-image": {
    metaTitle: "How to Upscale Images Without Blur: Guide | bg.tools",
    metaDescription:
      "Practical guide to enlarging low-resolution photos online: choosing scale factors, preserving sharp edges, and avoiding compression artifacts.",
  },
  "remove-watermark": {
    metaTitle: "How to Remove Watermarks Cleanly: Guide | bg.tools",
    metaDescription:
      "Learn how to erase text stamps and corner overlays from photos you own using automatic detection, brush refinement, and texture blending.",
  },
  "compress-image": {
    metaTitle: "How to Compress Images for Faster Pages | bg.tools",
    metaDescription:
      "Complete guide to shrinking JPG, PNG, and WebP images without visible blur: picking quality levels, target KB caps, and web formats.",
  },
  "image-to-text-ocr": {
    metaTitle: "How to Extract Text from Images (OCR Guide) | bg.tools",
    metaDescription:
      "Step-by-step OCR guide for pulling accurate text from scans, receipts, and screenshots, including lighting tips and common recognition fixes.",
  },
  "blur-face": {
    metaTitle: "How to Blur Faces in Photos Safely: Guide | bg.tools",
    metaDescription:
      "Learn how to anonymize photos before publishing using face detection, Gaussian blur or pixelation, and manual region checks for crowded scenes.",
  },
  "photo-editor": {
    metaTitle: "Browser Photo Editing Guide: Color & Tone | bg.tools",
    metaDescription:
      "Practical walkthrough for adjusting exposure, contrast, saturation, and crop framing in your browser before exporting web-ready images.",
  },
  "crop-image": {
    metaTitle: "How to Crop Photos for Social & Print: Guide | bg.tools",
    metaDescription:
      "Guide to cropping images to exact aspect ratios like 1:1, 4:5, 16:9, and 9:16 without losing resolution or cutting off key framing details.",
  },
  "resize-image": {
    metaTitle: "How to Resize Images Without Distortion | bg.tools",
    metaDescription:
      "Learn when to resize by exact pixel dimensions vs percentage scale, how aspect ratio locking works, and recommended sizes for web and forms.",
  },
  "merge-pdf": {
    metaTitle: "How to Merge Multiple PDFs in Your Browser | bg.tools",
    metaDescription:
      "Step-by-step guide to combining PDF contracts, invoices, and scans locally in your browser, reordering pages, and handling password locks.",
  },
  "image-to-pdf": {
    metaTitle: "How to Combine Images into One PDF: Guide | bg.tools",
    metaDescription:
      "Learn how to convert JPG, PNG, and WebP scans into a clean multi-page PDF with consistent page size, orientation, margins, and file weight.",
  },
  "convert-to-jpg": {
    metaTitle: "How to Convert PNG & WebP to JPG: Guide | bg.tools",
    metaDescription:
      "Guide to converting transparent PNG or WebP images into universal JPG files, picking background matte colors, and balancing file size.",
  },
  "pdf-to-word": {
    metaTitle: "How to Convert PDF to Editable Word (DOCX) | bg.tools",
    metaDescription:
      "Step-by-step guide to turning PDFs into editable Word documents in your browser, what preserves cleanly, and how to handle scanned pages.",
  },
  "sign-pdf": {
    metaTitle: "How to Sign a PDF Document Online: Guide | bg.tools",
    metaDescription:
      "Learn how to create, place, and scale a clean handwritten or typed signature on PDF forms directly in your browser before downloading.",
  },
  "heic-to-pdf": {
    metaTitle: "How to Convert iPhone HEIC Photos to PDF | bg.tools",
    metaDescription:
      "Step-by-step guide to turning Apple HEIC photos into cross-platform PDF documents in your browser for email, forms, and print submissions.",
  },
};

const SERVER_AI_SLUGS = new Set(["remove-background", "remove-watermark", "blur-face"]);

function cleanSentence(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/\.+$/, "")
    .trim();
}

function normalizeFormatList(raw: string): string {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (/^any image$/i.test(cleaned)) return "JPG, PNG, and WebP images";
  return cleaned;
}

function buildFittedTitle(candidates: string[], fallbackBase: string): string {
  for (const c of candidates) {
    const clean = c.replace(/\s+/g, " ").trim();
    if (clean.length >= 30 && clean.length <= 60) {
      return clean;
    }
  }
  const suffix = " | bg.tools";
  const maxBase = 60 - suffix.length;
  const words = fallbackBase.replace(/\s+/g, " ").trim().split(" ");
  let out = "";
  for (const w of words) {
    const next = out ? `${out} ${w}` : w;
    if (next.length <= maxBase) out = next;
    else break;
  }
  if (!out) out = fallbackBase.slice(0, maxBase).trim();
  const titled = `${out}${suffix}`;
  if (titled.length >= 30) return titled;
  return `${out} Online Tool${suffix}`.slice(0, 60);
}

function fitDescription(candidates: string[], toolName: string): string {
  for (const c of candidates) {
    const clean = c.replace(/\s+/g, " ").trim();
    if (clean.length >= 110 && clean.length <= 155 && !clean.endsWith("...") && !clean.endsWith("…")) {
      return clean;
    }
  }
  // Safe deterministic builder guaranteed within 110..155 chars without ellipsis
  const base = `Use ${toolName} online on bg.tools to process your files quickly with clean controls, instant preview, and direct download.`;
  if (base.length >= 110 && base.length <= 155) return base;
  if (base.length < 110) {
    return `${base} Works in modern desktop and mobile browsers.`;
  }
  return `Use ${toolName} online on bg.tools for fast file processing with clean controls, instant preview, and direct download in your browser.`.slice(0, 155);
}

export function getToolMetadata(tool: Tool): ToolMetaEntry {
  const override = PRIORITY_TOOL_META[tool.slug];
  if (override) return override;

  const n = tool.name.trim();
  const titleCandidates = [
    `${n} Online Free | bg.tools`,
    `${n} Free Online Tool | bg.tools`,
    `${n} Online Tool | bg.tools`,
    `${n} Online | bg.tools`,
    `${n} | bg.tools`,
  ];
  const metaTitle = buildFittedTitle(titleCandidates, n);

  const blurb = cleanSentence(tool.blurb);
  const accepts = normalizeFormatList(tool.accepts);
  const outputs = cleanSentence(tool.outputs);
  const where = SERVER_AI_SLUGS.has(tool.slug)
    ? "online with ephemeral memory processing"
    : "directly in your browser";

  const descCandidates = [
    `${n} ${where} on bg.tools. ${blurb}. Accepts ${accepts} and outputs ${outputs}.`,
    `Use ${n} ${where} on bg.tools. ${blurb}. Supports ${accepts} with instant preview and clean export.`,
    `${n} online free on bg.tools: ${blurb}. Accepts ${accepts}, outputs ${outputs}, and downloads cleanly.`,
    `${n} ${where}: accepts ${accepts} and exports ${outputs}. Fast controls and preview with no watermark on bg.tools.`,
    `Run ${n} ${where} on bg.tools. Supports ${accepts} and delivers ${outputs} with clear settings and instant download.`,
    `Process ${accepts} with ${n} ${where} on bg.tools and download ${outputs} with clean controls and no watermark.`,
  ];

  const metaDescription = fitDescription(descCandidates, n);
  return { metaTitle, metaDescription, ogImage: tool.ogImage };
}

export function getGuideMetadata(tool: Tool): ToolMetaEntry {
  const override = PRIORITY_GUIDE_META[tool.slug];
  if (override) return override;

  const n = tool.name.trim();
  const titleCandidates = [
    `How to Use ${n}: Complete Guide | bg.tools`,
    `${n}: Step-by-Step Guide (2026) | bg.tools`,
    `${n}: Step-by-Step Guide | bg.tools`,
    `${n} Guide & Tips | bg.tools`,
    `${n} Guide | bg.tools`,
  ];
  const metaTitle = buildFittedTitle(titleCandidates, `${n} Guide`);

  const accepts = normalizeFormatList(tool.accepts);
  const outputs = cleanSentence(tool.outputs);
  const where = SERVER_AI_SLUGS.has(tool.slug)
    ? "online"
    : "in your browser";

  const descCandidates = [
    `Step-by-step ${n} guide: supported ${accepts} inputs, workflow settings, troubleshooting tips, and clean ${outputs} export ${where}.`,
    `Learn how to use ${n} ${where} on bg.tools: prepare ${accepts} files, pick the right options, avoid common errors, and export ${outputs}.`,
    `Practical ${n} tutorial covering ${accepts} input prep, key tool settings, troubleshooting fixes, and exporting ${outputs} on bg.tools.`,
    `Complete walkthrough for ${n} on bg.tools with step-by-step instructions, supported formats, troubleshooting advice, and privacy details.`,
    `How to get clean results with ${n} on bg.tools: input requirements, step-by-step workflow, common fixes, and export tips for ${outputs}.`,
  ];

  const metaDescription = fitDescription(descCandidates, `${n} guide`);
  return { metaTitle, metaDescription, ogImage: tool.ogImage };
}
