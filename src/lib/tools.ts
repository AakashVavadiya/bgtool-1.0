// Main tool registry combining image, AI, document, and PDF tool catalogs.
// Keeping the catalog split by domain makes individual tool configs easier to maintain.
import { TOOL_CATEGORIES, type Tool, type ToolCategory } from "./tools-catalog/types";
import { imageAndAiTools } from "./tools-catalog/image-and-ai-tools";
import { pdfCoreTools } from "./tools-catalog/pdf-core-tools";
import { pdfLayoutTools } from "./tools-catalog/pdf-layout-tools";
import { pdfConversionTools } from "./tools-catalog/pdf-conversion-tools";
import { getToolMetadata } from "./tool-metadata";
import { PRIORITY_CONTENT } from "./priority-content";

export { TOOL_CATEGORIES, type Tool, type ToolCategory };

const rawTools: Tool[] = [
  ...imageAndAiTools,
  ...pdfCoreTools,
  ...pdfLayoutTools,
  ...pdfConversionTools,
];

export const tools: Tool[] = rawTools.map((tool) => {
  const priority = PRIORITY_CONTENT[tool.slug];
  const mergedTool: Tool = priority
    ? {
        ...tool,
        accepts: priority.accepts,
        outputs: priority.outputs,
        updatedAt: priority.guideDateModified,
        seo: {
          ...tool.seo,
          article: {
            intro: priority.intro,
            howTo: priority.howTo,
            benefits: priority.benefits,
            faqs: priority.faqs,
          },
        },
      }
    : tool;

  const meta = getToolMetadata(mergedTool);
  return {
    ...mergedTool,
    metaTitle: mergedTool.metaTitle || meta.metaTitle,
    metaDescription: mergedTool.metaDescription || meta.metaDescription,
    ogImage: mergedTool.ogImage || meta.ogImage,
  };
});

export const LEGACY_TOOL_SLUG_ALIASES: Record<string, string> = {
  "clean-upscale": "upscale-image",
  "rotate-crop": "rotate-image",
  "convert-compress": "compress-image",
  "images-to-pdf": "image-to-pdf",
  "image-to-text": "image-to-text-ocr",
  "remove-bg": "remove-background",
  "face-blur": "blur-face",
  "convert-image": "convert-to-jpg",
  "batch-png": "convert-from-jpg",
  "create-electronic-invoice": "pdf-invoice-to-einvoice",
  "create-invoice-visually": "create-invoice",
  "pdf-converter": "pdf-to-word",
  "pdf-to-images": "pdf-to-jpg",
  "webpage-to-pdf": "webp-to-pdf",
  "publisher-to-pdf": "pub-to-pdf",
};

export const resolveCanonicalToolSlug = (slug: string): string =>
  LEGACY_TOOL_SLUG_ALIASES[slug] || slug;

export const getTool = (slug: string) => {
  const canonical = resolveCanonicalToolSlug(slug);
  return tools.find((t) => t.slug === canonical);
};
