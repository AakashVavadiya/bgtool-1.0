export interface WhichOneNote {
  summary: string;
  twinAnchor: string;
  twinReason: string;
}

export interface ToolKeywordSeed {
  primaryKeyword: string;
  secondaryKeywords: string[];
  /** Optional concise title (30–60 chars incl. " | bg.tools"); auto-built if omitted */
  title?: string;
  /** Optional explicit H1 containing primaryKeyword */
  h1?: string;
  /** Optional grammatical How-to H2 heading (REQUIRED for noun-style primaryKeyword) */
  howToHeading?: string;
  /** Optional explicit unique meta description (140–155 chars) */
  metaDescription?: string;
  /** Distinct human-written intro (40–80 words, contains primaryKeyword, <50% twin similarity) */
  introOverride?: string;
  /** Optional override for specs inputFormats (e.g. strict .docx/.xlsx/.pptx filters) */
  inputFormats?: string;
  /** Optional override for specs outputFormat */
  outputFormat?: string;
  /** Canonical group for monitoring twin pairs together */
  canonicalGroup?: string;
  /** Paired twin slug */
  twinSlug?: string;
  /** Honest "Which one should I use?" block for the 6 twin pairs */
  whichOneNote?: WhichOneNote;
  /** 4–6 related live tool slugs in the same intent family */
  relatedSlugs: string[];
}

/**
 * Authoritative 122-tool SEO keyword map seeded directly from Part 5 of the bg.tools SEO Audit.
 * Every live tool slug in src/lib/tools.ts MUST appear here (enforced by npm run seo:validate).
 */
export const TOOL_KEYWORD_MAP: Record<string, ToolKeywordSeed> = {
  // === AI & IMAGE TOOLS ===
  "remove-background": {
    primaryKeyword: "remove background from image",
    secondaryKeywords: [
      "background remover",
      "transparent background maker",
      "remove bg free",
      "make png transparent",
      "cut out image online",
      "remove background hair",
    ],
    title: "Remove Background From Image Free Online | bg.tools",
    h1: "Remove Background From Image",
    metaDescription:
      "Remove background from image online and download a full-resolution transparent PNG up to 6000px. No watermark, 5 guest uses/day or 10 daily credits.",
    introOverride:
      "Isolate portraits, products, and logos cleanly when you remove background from image files on bg.tools. Neural matting preserves wispy hair strands, pet fur, and glass reflections at your original uploaded resolution up to 6000×6000 px. Export a clean transparent PNG with no watermark, or refine individual edges with the erase and restore brush.",
    inputFormats: "PNG, JPG, WebP",
    outputFormat: "Transparent PNG (original resolution)",
    relatedSlugs: ["photo-editor", "upscale-image", "remove-watermark", "blur-face", "compress-image"],
  },
  "upscale-image": {
    primaryKeyword: "ai image upscaler",
    secondaryKeywords: [
      "upscale image online",
      "enlarge image without losing quality",
      "increase image resolution",
      "4x image upscale",
      "upscale photo free",
    ],
    title: "AI Image Upscaler Online Free (2x & 4x) | bg.tools",
    h1: "AI Image Upscaler Online",
    howToHeading: "How to Upscale an Image Online",
    metaDescription:
      "Use our AI image upscaler online to enlarge low-resolution photos 2x or 4x in your browser. Sharpen details for print, product listings, and web.",
    introOverride:
      "Enlarge small product shots, vintage portraits, and compressed graphics cleanly with this AI image upscaler. Choose 2x or 4x scale factors directly in your browser to sharpen edges, recover crisp contours, and export print-ready PNG or JPG files without heavy desktop software.",
    inputFormats: "PNG, JPG, WebP",
    outputFormat: "Upscaled PNG or JPG",
    relatedSlugs: ["remove-background", "compress-image", "resize-image", "photo-editor", "remove-watermark"],
  },
  "remove-watermark": {
    primaryKeyword: "remove watermark from image",
    secondaryKeywords: [
      "watermark remover online",
      "erase watermark from photo",
      "remove text from image",
      "remove logo from picture",
    ],
    title: "Remove Watermark From Image Online Free | bg.tools",
    h1: "Remove Watermark From Image",
    howToHeading: "How to Remove a Watermark From an Image You Own",
    metaDescription:
      "Remove watermark from image files you own with auto scan, corner stamp cleanup, or reverse alpha blending. Preview live and export PNG or JPG.",
    introOverride:
      "Clean up distracting date stamps, overlay text, or corner badges when you remove watermark from image files you own or are licensed to edit. Pick automatic scan, corner cleanup, or reverse alpha blending, compare the restored preview side by side, and export a clean PNG or JPG.",
    inputFormats: "PNG, JPG, WebP",
    outputFormat: "Cleaned PNG or JPG",
    relatedSlugs: ["watermark-image", "remove-background", "photo-editor", "blur-face", "upscale-image"],
  },
  "watermark-image": {
    primaryKeyword: "add watermark to image",
    secondaryKeywords: [
      "watermark photos online",
      "text watermark",
      "logo watermark",
      "batch watermark images",
    ],
    title: "Add Watermark to Image Online Free | bg.tools",
    h1: "Add Watermark to Image",
    metaDescription:
      "Add watermark to image files online with custom text or transparent PNG logos. Control opacity, angle, tiling, and placement directly in your browser.",
    introOverride:
      "Protect client proofs, photography portfolios, and store listings when you add watermark to image assets in seconds. Overlay custom brand text or a transparent PNG logo, tune opacity, rotation angle, and tiled spacing live, and download directly from your browser without uploading files.",
    inputFormats: "PNG, JPG, WebP, GIF, BMP",
    outputFormat: "Watermarked PNG or JPG",
    relatedSlugs: ["remove-watermark", "add-watermark-pdf", "photo-editor", "compress-image", "resize-image"],
  },
  "blur-face": {
    primaryKeyword: "blur face in photo",
    secondaryKeywords: [
      "pixelate face online",
      "anonymize faces",
      "hide face in image",
      "blur faces automatically",
    ],
    title: "Blur Face in Photo Online Free (AI) | bg.tools",
    h1: "Blur Face in Photo",
    metaDescription:
      "Blur face in photo uploads automatically or with draggable mask regions. Choose blur, pixelate, or blackout and export anonymized PNG or JPG.",
    introOverride:
      "Protect individual privacy in street photography, classroom snapshots, and documentation when you blur face in photo files automatically. Detect faces in seconds, fine-tune Gaussian blur or pixelation strength per region, and download anonymized PNG or JPG files discarded from server RAM immediately after processing.",
    inputFormats: "PNG, JPG, WebP",
    outputFormat: "Anonymized PNG or JPG",
    relatedSlugs: ["redact-pdf", "remove-background", "photo-editor", "crop-image", "compress-image"],
  },
  "image-to-text-ocr": {
    primaryKeyword: "image to text converter",
    secondaryKeywords: [
      "ocr online free",
      "extract text from image",
      "picture to text",
      "screenshot to text",
      "jpg to text",
    ],
    title: "Image to Text Converter (Free OCR) | bg.tools",
    h1: "Image to Text Converter (OCR)",
    howToHeading: "How to Extract Text From an Image (OCR)",
    metaDescription:
      "Use our free image to text converter (OCR) to extract editable text from JPG, PNG, WebP photos, receipts, and screenshots directly in your browser.",
    introOverride:
      "Turn scanned receipts, whiteboard notes, and mobile screenshots into editable copy with our browser-first image to text converter. Multi-language optical character recognition reads printed text accurately so you can copy strings to your clipboard or save a clean TXT file in seconds.",
    inputFormats: "PNG, JPG, WebP",
    outputFormat: "Plain text (copy or TXT)",
    relatedSlugs: ["pdf-ocr", "pdf-to-text", "image-to-word", "image-to-excel", "compress-image"],
  },
  "photo-editor": {
    primaryKeyword: "online photo editor",
    secondaryKeywords: [
      "free photo editor",
      "edit photo online",
      "adjust brightness contrast",
      "photo filters online",
      "curves editor",
    ],
    title: "Online Photo Editor Free — Layers & Filters | bg.tools",
    h1: "Online Photo Editor",
    howToHeading: "How to Edit a Photo Online",
    metaDescription:
      "Edit pictures in a full-screen online photo editor with exposure, curves, color sliders, presets, text layers, crop, and brush tools in-browser.",
    introOverride:
      "Retouch portraits, color-grade travel shots, and prepare social graphics in a full-screen online photo editor that runs locally in your browser. Fine-tune exposure, curves, color sliders, creative filters, annotations, and multi-layer overlays, then export high-resolution PNG, JPG, or WebP files with zero watermarks.",
    inputFormats: "PNG, JPG, WebP",
    outputFormat: "Edited PNG, JPG, or WebP",
    relatedSlugs: ["crop-image", "resize-image", "rotate-image", "remove-background", "compress-image"],
  },
  "meme-generator": {
    primaryKeyword: "meme generator",
    secondaryKeywords: [
      "make a meme online",
      "meme maker",
      "add caption to image",
      "custom meme template",
    ],
    title: "Meme Generator Online Free — Custom Captions | bg.tools",
    h1: "Online Meme Generator",
    howToHeading: "How to Make a Meme Online",
    metaDescription:
      "Create custom captions with our free online meme generator. Upload any PNG, JPG, or WebP photo, style bold top and bottom text, and save without marks.",
    introOverride:
      "Caption reaction shots, social announcements, and team jokes fast with this browser-based meme generator. Upload your own image, pick classic outlined Impact typography or modern fonts, position top and bottom lines cleanly, and export a watermark-free image right on your device.",
    inputFormats: "PNG, JPG, WebP, GIF",
    outputFormat: "Meme PNG or JPG",
    relatedSlugs: ["photo-editor", "crop-image", "square-your-image", "watermark-image", "compress-image"],
  },
  "color-picker-from-image": {
    primaryKeyword: "color picker from image",
    secondaryKeywords: [
      "get hex color from image",
      "image color picker",
      "find color code from picture",
      "extract color palette from image",
    ],
    title: "Color Picker From Image Online (HEX & RGB) | bg.tools",
    h1: "Color Picker From Image",
    howToHeading: "How to Pick HEX & RGB Colors From an Image",
    metaDescription:
      "Sample exact HEX, RGB, and HSL codes using our color picker from image tool. Extract dominant brand palettes from any PNG, JPG, or WebP in-browser.",
    introOverride:
      "Inspect exact brand shades, UI swatches, and photography tones with this pixel-accurate color picker from image utility. Click anywhere on your photo to copy HEX, RGB, or HSL color values immediately and extract dominant color palettes locally inside your browser tab.",
    inputFormats: "PNG, JPG, WebP, GIF, BMP",
    outputFormat: "HEX, RGB, HSL color codes",
    relatedSlugs: ["photo-editor", "crop-image", "remove-background", "image-to-base64", "compress-image"],
  },
  "compress-image": {
    primaryKeyword: "compress image online",
    secondaryKeywords: [
      "reduce image size",
      "image compressor",
      "compress jpg",
      "compress png",
      "reduce photo size in kb",
    ],
    title: "Compress Image Online Free (JPG, PNG, WebP) | bg.tools",
    h1: "Compress Image Online",
    metaDescription:
      "Compress image online directly in your browser to shrink JPG, PNG, and WebP file sizes by quality slider or target KB while previewing clarity live.",
    introOverride:
      "Shrink heavy camera photos and web graphics before uploading to portals, emails, or storefronts when you compress image online in your browser. Dial in a custom quality percentage or target KB size, compare before-and-after byte savings live, and download optimized JPG, PNG, or WebP files locally.",
    inputFormats: "JPG, PNG, WebP",
    outputFormat: "Compressed JPG, PNG, or WebP",
    relatedSlugs: ["resize-image", "crop-image", "convert-to-jpg", "convert-from-jpg", "compress-pdf"],
  },
  "resize-image": {
    primaryKeyword: "resize image online",
    secondaryKeywords: [
      "change image size",
      "resize photo in pixels",
      "resize image for instagram",
      "image resizer",
      "bulk resize",
    ],
    title: "Resize Image Online Free by Pixels or Scale | bg.tools",
    h1: "Resize Image Online",
    metaDescription:
      "Resize image online by exact pixel width and height or percentage scale with locked aspect ratio. Fast browser processing for PNG, JPG, and WebP.",
    introOverride:
      "Match exact marketplace dimensions, social banners, and passport upload limits when you resize image online in seconds. Enter custom pixel widths, scale by percentage with aspect-ratio lock enabled, and download cleanly resampled PNG, JPG, or WebP files directly from your browser.",
    inputFormats: "PNG, JPG, WebP",
    outputFormat: "Resized PNG, JPG, or WebP",
    relatedSlugs: ["crop-image", "compress-image", "square-your-image", "rotate-image", "photo-editor"],
  },
  "crop-image": {
    primaryKeyword: "crop image online",
    secondaryKeywords: [
      "photo cropper",
      "crop picture",
      "crop to 1:1",
      "crop to 16:9",
      "crop for instagram",
    ],
    title: "Crop Image Online Free — 1:1 & 16:9 Presets | bg.tools",
    h1: "Crop Image Online",
    metaDescription:
      "Crop image online in your browser with freeform drag handles or 1:1, 4:3, 16:9, and 9:16 aspect ratio presets. Export crisp PNG, JPG, or WebP files.",
    introOverride:
      "Trim cluttered edges and reframe portraits, thumbnails, or product listings accurately when you crop image online. Drag freeform selection handles or lock standard 1:1, 4:3, 16:9, and 9:16 aspect ratios, then save full-resolution PNG, JPG, or WebP outputs right in your browser.",
    inputFormats: "PNG, JPG, WebP",
    outputFormat: "Cropped PNG, JPG, or WebP",
    relatedSlugs: ["resize-image", "rotate-image", "square-your-image", "photo-editor", "compress-image"],
  },
  "rotate-image": {
    primaryKeyword: "rotate image online",
    secondaryKeywords: [
      "flip image",
      "mirror image online",
      "rotate photo 90 degrees",
      "flip picture horizontally",
    ],
    title: "Rotate Image Online Free — 90°, 180° & Flip | bg.tools",
    h1: "Rotate Image Online",
    metaDescription:
      "Rotate image online 90 or 180 degrees, straighten crooked horizons, or mirror photos horizontally and vertically directly inside your browser.",
    introOverride:
      "Fix sideways phone shots, upside-down scans, and mirrored selfies instantly when you rotate image online in your browser. Turn pictures in 90-degree increments, apply custom straighten angles, or flip horizontally and vertically before downloading cleanly to your device.",
    inputFormats: "PNG, JPG, WebP, GIF, BMP",
    outputFormat: "Rotated PNG, JPG, or WebP",
    relatedSlugs: ["crop-image", "resize-image", "photo-editor", "rotate-pdf-pages", "square-your-image"],
  },
  "square-your-image": {
    primaryKeyword: "make image square",
    secondaryKeywords: [
      "square photo for instagram",
      "add padding to make image square",
      "square crop with white background",
    ],
    title: "Make Image Square Online Free (No Crop 1:1) | bg.tools",
    h1: "Make Image Square (1:1 No Crop)",
    metaDescription:
      "Make image square online without cropping your subject. Add clean white, solid color, or blurred 1:1 borders for Instagram and avatars in-browser.",
    introOverride:
      "Fit wide landscape shots and tall portraits into 1:1 social feeds without cutting off important details when you make image square online. Choose crisp white padding, custom brand colors, or a soft blurred backdrop and export a ready-to-post square photo locally.",
    inputFormats: "PNG, JPG, WebP, GIF, BMP",
    outputFormat: "1:1 Square PNG or JPG",
    relatedSlugs: ["crop-image", "resize-image", "photo-editor", "rotate-image", "compress-image"],
  },
  "convert-to-jpg": {
    primaryKeyword: "convert to jpg",
    secondaryKeywords: [
      "png to jpg",
      "webp to jpg",
      "heic to jpg",
      "avif to jpg",
      "image to jpg online",
    ],
    title: "Convert to JPG Online Free (PNG, WebP, HEIC) | bg.tools",
    h1: "Convert to JPG Online",
    metaDescription:
      "Convert to JPG online directly in your browser from PNG, WebP, BMP, and GIF images. Set JPEG quality and fill transparent areas with a solid color.",
    introOverride:
      "Turn incompatible PNG, WebP, GIF, or BMP graphics into universally accepted JPEG files when you convert to JPG in your browser. Pick a solid fill color for transparent backgrounds, dial in compression quality, and save lightweight JPG images on your device.",
    inputFormats: "PNG, WebP, BMP, GIF",
    outputFormat: "JPG (JPEG)",
    relatedSlugs: ["convert-from-jpg", "compress-image", "jpg-to-pdf", "pdf-to-jpg", "resize-image"],
  },
  "convert-from-jpg": {
    primaryKeyword: "convert from jpg",
    secondaryKeywords: [
      "jpg to png",
      "jpg to webp",
      "jpg to gif",
      "jpg to bmp",
    ],
    title: "Convert From JPG Online Free (PNG, WebP) | bg.tools",
    h1: "Convert From JPG Online",
    metaDescription:
      "Convert from JPG online into PNG, WebP, AVIF, GIF, BMP, or TIFF directly inside your browser. Fast local format conversion with zero watermarks.",
    introOverride:
      "Re-encode standard JPEG photos into modern web or archival formats when you convert from JPG locally in your browser. Switch cleanly to PNG, WebP, AVIF, GIF, BMP, or TIFF without installing desktop software or uploading files to external servers.",
    inputFormats: "JPG, JPEG",
    outputFormat: "PNG, WebP, AVIF, GIF, BMP, TIFF",
    relatedSlugs: ["convert-to-jpg", "compress-image", "jpg-to-pdf", "remove-background", "resize-image"],
  },
  "image-to-word": {
    primaryKeyword: "image to word",
    secondaryKeywords: [
      "jpg to word",
      "picture to docx",
      "scanned image to editable word",
    ],
    title: "Image to Word Converter Online Free (DOCX) | bg.tools",
    h1: "Image to Word Converter",
    metaDescription:
      "Convert image to Word (.docx) online in your browser. Turn JPG, PNG, and WebP photos or document captures into editable Word documents quickly.",
    introOverride:
      "Package photographed handouts, scans, and graphics into editable documents using this browser-based image to word converter. Drop your JPG, PNG, or WebP picture to generate a clean Microsoft Word (.docx) file ready for Microsoft Word, Google Docs, or LibreOffice Writer.",
    inputFormats: "PNG, JPG, WebP",
    outputFormat: "Word Document (.docx)",
    relatedSlugs: ["image-to-text-ocr", "pdf-to-word", "word-to-image", "image-to-excel", "image-to-pdf"],
  },
  "image-to-excel": {
    primaryKeyword: "image to excel",
    secondaryKeywords: [
      "picture to excel",
      "table image to excel",
      "screenshot to excel",
    ],
    title: "Image to Excel Converter — Table to XLSX Free | bg.tools",
    h1: "Image to Excel Converter",
    metaDescription:
      "Convert image to Excel (.xlsx) free in your browser. Extract table rows from JPG, PNG, or WebP screenshots via OCR or embed cleanly into a sheet.",
    introOverride:
      "Move tabular screenshots, printed statements, and photographed lists into spreadsheets with our browser-side image to excel converter. Upload your JPG, PNG, or WebP image and export an XLSX workbook you can open immediately in Microsoft Excel or Google Sheets.",
    inputFormats: "PNG, JPG, WebP",
    outputFormat: "Excel Workbook (.xlsx)",
    relatedSlugs: ["pdf-to-excel", "excel-to-image", "image-to-text-ocr", "image-to-word", "excel-to-pdf"],
  },
  "image-to-powerpoint": {
    primaryKeyword: "image to powerpoint",
    secondaryKeywords: [
      "jpg to ppt",
      "images to pptx",
      "photo to slides",
    ],
    title: "Image to PowerPoint — Convert JPG/PNG to PPTX | bg.tools",
    h1: "Image to PowerPoint Converter",
    metaDescription:
      "Convert image to PowerPoint (.pptx) slides free in your browser. Turn JPG, PNG, and WebP photos or screenshots into editable slide decks locally.",
    introOverride:
      "Assemble design mockups, photography portfolios, and visual briefings into slide decks with this browser-based image to powerpoint tool. Import JPG, PNG, or WebP images and export a clean PPTX presentation ready for PowerPoint, Keynote, or Google Slides.",
    inputFormats: "PNG, JPG, WebP",
    outputFormat: "PowerPoint Deck (.pptx)",
    relatedSlugs: ["pdf-to-powerpoint", "powerpoint-to-image", "powerpoint-to-pdf", "image-to-pdf", "image-to-word"],
  },
  "html-to-image": {
    primaryKeyword: "html to image",
    secondaryKeywords: [
      "html to png",
      "html to jpg",
      "webpage to image",
      "html screenshot",
    ],
    title: "HTML to Image Converter Online Free (PNG) | bg.tools",
    h1: "HTML to Image Converter",
    metaDescription:
      "Convert HTML to image (PNG or JPG) directly in your browser. Render HTML snippets, cards, and styled markup into clean shareable pictures fast.",
    introOverride:
      "Capture styled HTML markup, email cards, and UI snippets as sharp raster graphics with our browser-side html to image renderer. Paste your HTML code, preview the live visual layout, and download a crisp PNG or JPG image locally.",
    inputFormats: "HTML markup or snippet",
    outputFormat: "PNG or JPG image",
    relatedSlugs: ["pdf-to-html", "image-to-base64", "convert-to-jpg", "compress-image", "photo-editor"],
  },
  "excel-to-image": {
    primaryKeyword: "excel to image",
    secondaryKeywords: [
      "xlsx to png",
      "spreadsheet to jpg",
      "excel sheet to picture",
    ],
    title: "Excel to Image Converter Online Free (PNG) | bg.tools",
    h1: "Excel to Image Converter",
    metaDescription:
      "Convert Excel to image (PNG or JPG) directly in your browser. Turn .xlsx spreadsheets into crisp, shareable table pictures for slides and reports.",
    introOverride:
      "Share clean spreadsheet snapshots in chats, reports, and slide decks without exposing raw formulas using this excel to image converter. Load an XLSX workbook in your browser and export crisp PNG or JPG pictures of your table layout.",
    inputFormats: "XLSX",
    outputFormat: "PNG or JPG image",
    relatedSlugs: ["excel-to-pdf", "image-to-excel", "pdf-to-excel", "word-to-image", "powerpoint-to-image"],
  },
  "word-to-image": {
    primaryKeyword: "word to image",
    secondaryKeywords: [
      "docx to jpg",
      "word document to png",
      "doc to image",
    ],
    title: "Word to Image Converter — DOCX to PNG or JPG | bg.tools",
    h1: "Word to Image Converter",
    metaDescription:
      "Convert Word to image (PNG or JPG) free in your browser. Render multi-page .docx files locally with page selector and clean download—no Office app.",
    introOverride:
      "Turn DOCX document pages into easy-to-preview visuals for messaging apps, social posts, and web galleries with our word to image converter. Render pages locally in your browser and export individual PNG or JPG images.",
    inputFormats: "DOCX",
    outputFormat: "PNG or JPG images",
    relatedSlugs: ["word-to-pdf", "image-to-word", "pdf-to-image", "excel-to-image", "powerpoint-to-image"],
  },
  "powerpoint-to-image": {
    primaryKeyword: "powerpoint to image",
    secondaryKeywords: [
      "pptx to jpg",
      "slides to png",
      "ppt to image",
    ],
    title: "PowerPoint to Image Converter Free (PNG) | bg.tools",
    h1: "PowerPoint to Image Converter",
    metaDescription:
      "Convert PowerPoint to image (PNG or JPG) online in your browser. Export PPTX presentation slides as crisp standalone graphics for social and docs.",
    introOverride:
      "Extract individual presentation slides as standalone visuals for LinkedIn carousels, blog embeds, and review threads using this powerpoint to image tool. Load a PPTX deck in your browser and download crisp PNG or JPG slide images.",
    inputFormats: "PPTX",
    outputFormat: "PNG or JPG slide images",
    relatedSlugs: ["powerpoint-to-pdf", "image-to-powerpoint", "pdf-to-powerpoint", "word-to-image", "excel-to-image"],
  },

  // === DEVELOPER / ENCODING CONVERTERS ===
  "image-to-base64": {
    primaryKeyword: "image to base64",
    secondaryKeywords: [
      "convert image to base64 string",
      "png to base64",
      "jpg to base64",
      "data uri generator",
    ],
    title: "Image to Base64 Encoder Online Free | bg.tools",
    h1: "Image to Base64 Encoder",
    metaDescription:
      "Convert image to Base64 strings and ready-to-paste HTML or CSS data URIs locally in your browser. Supports PNG, JPG, WebP, GIF, and BMP files.",
    introOverride:
      "Inline small icons, email graphics, and CSS sprites cleanly with our browser-side image to base64 encoder. Drop a PNG, JPG, WebP, or GIF image to copy the raw Base64 payload or complete data URI snippet without sending assets over the network.",
    inputFormats: "PNG, JPG, WebP, GIF, BMP",
    outputFormat: "Base64 string & Data URI",
    relatedSlugs: ["base64-to-image", "image-to-hex", "image-to-binary", "image-to-ascii", "html-to-image"],
  },
  "base64-to-image": {
    primaryKeyword: "base64 to image",
    secondaryKeywords: [
      "decode base64 to image",
      "base64 to png",
      "base64 string to picture",
    ],
    title: "Base64 to Image Decoder — Convert to PNG/JPG | bg.tools",
    h1: "Base64 to Image Decoder",
    metaDescription:
      "Decode Base64 to image (PNG, JPG, or WebP) free in your browser. Paste a raw Base64 string or data URI, tune quality, preview live, and download.",
    introOverride:
      "Inspect API payloads, inline email attachments, and encoded CSS strings fast with our local base64 to image decoder. Paste a raw Base64 string or data URI to render a live preview and download the decoded PNG, JPG, or WebP picture.",
    inputFormats: "Base64 text or Data URI",
    outputFormat: "PNG, JPG, or WebP image",
    relatedSlugs: ["image-to-base64", "hex-to-image", "binary-to-image", "ascii-to-image", "decimal-to-image"],
  },
  "image-to-binary": {
    primaryKeyword: "image to binary",
    secondaryKeywords: [
      "convert image to binary code",
      "picture to binary",
      "image to 0 and 1",
    ],
    title: "Image to Binary Converter Online Free | bg.tools",
    h1: "Image to Binary Converter",
    metaDescription:
      "Convert image to binary (0s and 1s) directly in your browser. Inspect raw bitstreams of PNG, JPG, and WebP files for learning, debugging, or tests.",
    introOverride:
      "Inspect how raster graphics map to raw 0-and-1 bitstreams with this local image to binary converter. Drop a PNG, JPG, or WebP file to generate a copyable binary representation directly inside your browser for CS labs, embedded demos, or encoding tests.",
    inputFormats: "PNG, JPG, WebP, GIF, BMP",
    outputFormat: "Binary text (0s and 1s)",
    relatedSlugs: ["binary-to-image", "image-to-hex", "image-to-base64", "image-to-octal", "image-to-decimal"],
  },
  "binary-to-image": {
    primaryKeyword: "binary to image",
    secondaryKeywords: [
      "binary code to picture",
      "decode binary to image",
    ],
    title: "Binary to Image Decoder Online Free | bg.tools",
    h1: "Binary to Image Decoder",
    metaDescription:
      "Decode binary to image files (PNG or JPG) directly in your browser. Paste binary 0/1 byte streams to reconstruct, preview, and download pictures.",
    introOverride:
      "Reconstruct raster images from raw 0-and-1 byte streams with this browser-based binary to image decoder. Paste encoded binary bytes to verify image headers, preview the rendered picture immediately, and save it as PNG or JPG.",
    inputFormats: "Binary byte text (0s and 1s)",
    outputFormat: "Decoded PNG or JPG image",
    relatedSlugs: ["image-to-binary", "base64-to-image", "hex-to-image", "octal-to-image", "decimal-to-image"],
  },
  "image-to-hex": {
    primaryKeyword: "image to hex",
    secondaryKeywords: [
      "image to hexadecimal",
      "convert picture to hex dump",
    ],
    title: "Image to Hex Converter Online Free | bg.tools",
    h1: "Image to Hex Converter",
    metaDescription:
      "Convert image to hex dump strings locally in your browser. Export hexadecimal byte arrays from PNG, JPG, and WebP files for C/embedded and web dev.",
    introOverride:
      "Generate clean hexadecimal byte dumps from pictures for firmware assets, file-header inspection, and debugging using this image to hex tool. Processing runs completely inside your browser so you can copy or download the hex output immediately.",
    inputFormats: "PNG, JPG, WebP, GIF, BMP",
    outputFormat: "Hexadecimal byte string",
    relatedSlugs: ["hex-to-image", "image-to-binary", "image-to-base64", "image-to-octal", "image-to-decimal"],
  },
  "hex-to-image": {
    primaryKeyword: "hex to image",
    secondaryKeywords: [
      "hexadecimal to image",
      "hex string to png",
    ],
    title: "Hex to Image Decoder Online Free (PNG/JPG) | bg.tools",
    h1: "Hex to Image Decoder",
    metaDescription:
      "Decode hex to image files directly in your browser. Paste hexadecimal byte strings to preview and download reconstructed PNG, JPG, or WebP pictures.",
    introOverride:
      "Turn raw hexadecimal byte arrays back into viewable graphics with our client-side hex to image decoder. Paste hex strings from network logs, firmware dumps, or database blobs to preview and download PNG, JPG, or WebP files locally.",
    inputFormats: "Hexadecimal byte text",
    outputFormat: "PNG, JPG, or WebP image",
    relatedSlugs: ["image-to-hex", "base64-to-image", "binary-to-image", "octal-to-image", "decimal-to-image"],
  },
  "image-to-octal": {
    primaryKeyword: "image to octal",
    secondaryKeywords: [
      "convert image to octal",
      "picture to octal values",
    ],
    title: "Image to Octal Converter Online Free | bg.tools",
    h1: "Image to Octal Converter",
    metaDescription:
      "Convert image to octal base-8 byte sequences directly in your browser. Inspect and copy octal representations of PNG, JPG, and WebP files locally.",
    introOverride:
      "Encode raster image bytes into base-8 values with this lightweight image to octal converter. Useful for computer science coursework, shell escape sequences, and low-level format inspection, everything executes privately inside your browser tab.",
    inputFormats: "PNG, JPG, WebP, GIF, BMP",
    outputFormat: "Octal data text",
    relatedSlugs: ["octal-to-image", "image-to-binary", "image-to-hex", "image-to-decimal", "image-to-base64"],
  },
  "octal-to-image": {
    primaryKeyword: "octal to image",
    secondaryKeywords: [
      "octal code to image",
    ],
    title: "Octal to Image Decoder Online Free | bg.tools",
    h1: "Octal to Image Decoder",
    metaDescription:
      "Decode octal to image files directly in your browser. Paste space-separated base-8 byte sequences to reconstruct, preview, and download pictures.",
    introOverride:
      "Reassemble base-8 byte values back into standard graphics using our browser-based octal to image decoder. Paste octal byte codes, inspect the rendered picture immediately, and save the reconstructed image without server uploads.",
    inputFormats: "Octal data text",
    outputFormat: "Decoded PNG or JPG image",
    relatedSlugs: ["image-to-octal", "binary-to-image", "hex-to-image", "decimal-to-image", "base64-to-image"],
  },
  "image-to-decimal": {
    primaryKeyword: "image to decimal",
    secondaryKeywords: [
      "image to decimal values",
      "picture to decimal array",
    ],
    title: "Image to Decimal Converter Online Free | bg.tools",
    h1: "Image to Decimal Converter",
    metaDescription:
      "Convert image to decimal byte arrays (0–255) locally in your browser. Export numeric byte lists from PNG, JPG, and WebP files for coding and tests.",
    introOverride:
      "Dump every byte of an image into readable 0–255 numeric arrays with this local image to decimal converter. Copy comma- or space-separated byte values directly for Uint8Array test fixtures, scripts, and data-encoding exercises.",
    inputFormats: "PNG, JPG, WebP, GIF, BMP",
    outputFormat: "Decimal byte array text",
    relatedSlugs: ["decimal-to-image", "image-to-hex", "image-to-binary", "image-to-octal", "image-to-base64"],
  },
  "decimal-to-image": {
    primaryKeyword: "decimal to image",
    secondaryKeywords: [
      "decimal values to image",
      "decimal array to picture",
    ],
    title: "Decimal to Image Decoder Online Free | bg.tools",
    h1: "Decimal to Image Decoder",
    metaDescription:
      "Decode decimal to image files (PNG or JPG) directly in your browser. Paste 0–255 numeric byte arrays to preview and download the restored picture.",
    introOverride:
      "Rebuild image files from numeric 0–255 byte arrays with this client-side decimal to image decoder. Paste serialized byte lists from JavaScript buffers or test logs to verify the picture visually and download PNG or JPG output.",
    inputFormats: "Decimal byte values (0–255)",
    outputFormat: "PNG or JPG image",
    relatedSlugs: ["image-to-decimal", "hex-to-image", "binary-to-image", "octal-to-image", "base64-to-image"],
  },
  "image-to-ascii": {
    primaryKeyword: "image to ascii art",
    secondaryKeywords: [
      "ascii art generator",
      "photo to ascii",
      "picture to text art",
    ],
    title: "Image to ASCII Art Generator Online Free | bg.tools",
    h1: "Image to ASCII Art Generator",
    metaDescription:
      "Convert photos into clean monospace text drawings with our free image to ASCII art generator. Tune width and character density locally in-browser.",
    introOverride:
      "Transform portraits, icons, and logos into monospace character drawings using our browser-side image to ascii art generator. Adjust character density, column width, and contrast live, then copy the text art for READMEs, terminals, or code comments.",
    inputFormats: "PNG, JPG, WebP, GIF, BMP",
    outputFormat: "Monospace ASCII text art",
    relatedSlugs: ["ascii-to-image", "image-to-base64", "image-to-binary", "image-to-hex", "meme-generator"],
  },
  "ascii-to-image": {
    primaryKeyword: "ascii to image",
    secondaryKeywords: [
      "ascii art to png",
      "text art to image",
    ],
    title: "ASCII to Image Converter Online Free (PNG) | bg.tools",
    h1: "ASCII to Image Converter",
    metaDescription:
      "Render monospace text drawings into sharp graphics with our free ASCII to image converter. Pick theme colors and export crisp PNG or JPG in-browser.",
    introOverride:
      "Turn monospace text art into crisp, shareable PNG or JPG graphics that never break alignment on social feeds using this ascii to image renderer. Paste your ASCII block, customize foreground and backdrop colors, and export locally.",
    inputFormats: "ASCII text art",
    outputFormat: "PNG or JPG image",
    relatedSlugs: ["image-to-ascii", "html-to-image", "base64-to-image", "convert-to-jpg", "photo-editor"],
  },
  "generate-password": {
    primaryKeyword: "password generator",
    secondaryKeywords: [
      "strong password generator",
      "random password online",
      "secure password generator",
    ],
    title: "Password Generator Online Free — Strong & Local | bg.tools",
    h1: "Strong Random Password Generator",
    howToHeading: "How to Generate a Strong Password Online",
    metaDescription:
      "Generate random keys locally with our free password generator using browser Web Crypto APIs, and optionally lock a PDF with print or copy controls.",
    introOverride:
      "Create unpredictable credentials locally using this browser-side password generator powered by window.crypto.getRandomValues. Generate a strong random key in one click inside your tab, inspect or copy it, and optionally encrypt a PDF with printing and copying controls.",
    inputFormats: "One-click Web Crypto key & optional PDF",
    outputFormat: "Random password key / encrypted PDF",
    relatedSlugs: ["protect-pdf", "unlock-pdf", "redact-pdf", "remove-pdf-metadata", "sign-pdf"],
  },

  // === PDF — ORGANISE & EDIT ===
  "merge-pdf": {
    primaryKeyword: "merge pdf",
    secondaryKeywords: [
      "combine pdf files",
      "join pdf online",
      "merge pdfs into one",
      "merge pdf free",
    ],
    title: "Merge PDF Online Free — Combine PDF Files | bg.tools",
    h1: "Merge PDF Files Online",
    metaDescription:
      "Merge PDF files into one document directly in your browser. Reorder up to 10 PDFs per selection, preview page counts, and download with no watermark.",
    introOverride:
      "Combine contracts, scanned chapters, and monthly receipts into one tidy file when you merge pdf documents in your browser. Add up to 10 PDFs per selection, drag files into the exact sequence you want, and export a single merged PDF locally on your device.",
    inputFormats: "PDF (up to 10 files per selection)",
    outputFormat: "Single merged PDF",
    relatedSlugs: ["split-pdf", "rearrange-pdf-pages", "compress-pdf", "image-to-pdf", "extract-pdf-pages"],
  },
  "split-pdf": {
    primaryKeyword: "split pdf",
    secondaryKeywords: [
      "split pdf by pages",
      "separate pdf pages",
      "split pdf into multiple files",
    ],
    title: "Split PDF Online Free — Separate PDF Pages | bg.tools",
    h1: "Split PDF Online",
    metaDescription:
      "Split PDF files by page range or into individual pages directly in your browser. Preview thumbnails and download separated PDFs with no watermark.",
    introOverride:
      "Break large handbooks, multi-invoice packets, and scanned binders into smaller documents when you split pdf files locally. Choose custom page ranges or burst every page into its own PDF file right inside your browser tab.",
    inputFormats: "PDF",
    outputFormat: "Split PDF files",
    relatedSlugs: ["merge-pdf", "extract-pdf-pages", "remove-pdf-pages", "rearrange-pdf-pages", "halve-pdf-pages"],
  },
  "compress-pdf": {
    primaryKeyword: "compress pdf",
    secondaryKeywords: [
      "reduce pdf size",
      "shrink pdf file",
      "compress pdf to 1mb",
      "pdf compressor",
    ],
    title: "Compress PDF Online Free — Reduce File Size | bg.tools",
    h1: "Compress PDF Online",
    metaDescription:
      "Compress PDF files directly in your browser to shrink oversized attachments for email and upload portals while keeping text readable and clean.",
    introOverride:
      "Shrink bulky reports, portfolios, and scanned applications to meet strict email or portal limits when you compress pdf files in your browser. Pick your compression level, inspect the reduced file size immediately, and save the lighter PDF locally.",
    inputFormats: "PDF",
    outputFormat: "Compressed PDF",
    relatedSlugs: ["web-optimize-pdf", "merge-pdf", "split-pdf", "compress-image", "rasterize-pdf"],
  },
  "edit-pdf": {
    primaryKeyword: "edit pdf online",
    secondaryKeywords: [
      "pdf editor free",
      "add text to pdf",
      "edit pdf without software",
    ],
    title: "Edit PDF Online Free — Add Text & Shapes | bg.tools",
    h1: "Edit PDF Online",
    metaDescription:
      "Edit PDF online directly in your browser. Add text boxes, images, highlights, shapes, and corrections to existing PDF pages with instant download.",
    introOverride:
      "Update forms, fix typos, and insert stamps or images without buying desktop software when you edit pdf online in your browser. Place text, shapes, or logos directly on any page preview and export a clean edited PDF locally.",
    inputFormats: "PDF",
    outputFormat: "Edited PDF",
    relatedSlugs: ["annotate-pdf", "sign-pdf", "fill-pdf", "redact-pdf", "crop-pdf"],
  },
  "sign-pdf": {
    primaryKeyword: "sign pdf online",
    secondaryKeywords: [
      "e-sign pdf",
      "add signature to pdf",
      "sign pdf free",
    ],
    title: "Sign PDF Online Free — Add Signature to PDF | bg.tools",
    h1: "Sign PDF Online",
    metaDescription:
      "Sign PDF online in your browser by drawing, typing, or uploading your signature image. Place signatures on any page and download your signed PDF.",
    introOverride:
      "Approve agreements, offer letters, and school permission slips without printing a single sheet when you sign pdf online. Draw with your mouse or touchscreen, type a cursive signature, or place an uploaded signature image right onto the exact page locally.",
    inputFormats: "PDF",
    outputFormat: "Signed PDF",
    relatedSlugs: ["fill-pdf", "edit-pdf", "annotate-pdf", "protect-pdf", "flatten-pdf"],
  },
  "annotate-pdf": {
    primaryKeyword: "annotate pdf",
    secondaryKeywords: [
      "highlight pdf online",
      "add comments to pdf",
      "markup pdf",
    ],
    title: "Annotate PDF Online Free — Highlight & Markup | bg.tools",
    h1: "Annotate PDF Online",
    metaDescription:
      "Annotate PDF documents online in your browser with highlights, notes, underlines, and shapes. Review drafts and export marked-up PDFs locally.",
    introOverride:
      "Mark up study readings, legal drafts, and design proofs cleanly when you annotate pdf files inside your browser. Add highlights, callout boxes, underlines, and review notes across pages, then save a ready-to-share annotated PDF.",
    inputFormats: "PDF",
    outputFormat: "Annotated PDF",
    relatedSlugs: ["edit-pdf", "sign-pdf", "fill-pdf", "redact-pdf", "compare-pdfs"],
  },
  "fill-pdf": {
    primaryKeyword: "fill pdf form online",
    secondaryKeywords: [
      "fill out pdf",
      "type on pdf",
      "fill pdf free",
    ],
    title: "Fill PDF Form Online Free — Type & Download | bg.tools",
    h1: "Fill PDF Form Online",
    metaDescription:
      "Fill PDF form online directly in your browser. Complete interactive AcroForm fields, checkboxes, and dates, then save or flatten your filled PDF.",
    introOverride:
      "Complete tax forms, onboarding packets, and rental applications without printing when you fill pdf form online in your browser. Type directly into interactive text boxes, tick checkboxes, and export a clean filled PDF right on your device.",
    inputFormats: "PDF with form fields",
    outputFormat: "Filled PDF",
    relatedSlugs: ["create-fillable-pdf", "sign-pdf", "edit-pdf", "flatten-pdf", "pdf-job-application"],
  },
  "create-pdf": {
    primaryKeyword: "create pdf online",
    secondaryKeywords: [
      "make a pdf",
      "pdf maker",
      "build pdf from scratch",
    ],
    title: "Create PDF Online Free — Build PDF From Text | bg.tools",
    h1: "Create PDF Online",
    metaDescription:
      "Create PDF online from scratch in your browser. Combine formatted headings, body text, and images into a clean A4 or Letter PDF ready to download.",
    introOverride:
      "Draft memos, quick handouts, and formatted notices from a blank canvas when you create pdf online in your browser. Add structured text blocks and images, set page margins, and download a standard PDF document locally.",
    inputFormats: "Text & images",
    outputFormat: "PDF document",
    relatedSlugs: ["create-fillable-pdf", "create-invoice", "text-to-pdf", "markdown-to-pdf", "image-to-pdf"],
  },
  "create-fillable-pdf": {
    primaryKeyword: "create fillable pdf form",
    secondaryKeywords: [
      "make pdf fillable",
      "fillable form creator",
      "add form fields to pdf",
    ],
    title: "Create Fillable PDF Form Online Free | bg.tools",
    h1: "Create Fillable PDF Form",
    metaDescription:
      "Create fillable PDF form fields directly in your browser. Add interactive text inputs, checkboxes, and dropdowns to blank or existing PDF pages.",
    introOverride:
      "Turn static intake sheets and questionnaires into interactive documents when you create fillable pdf form fields in your browser. Place AcroForm text inputs, checkboxes, and signature boxes onto an existing PDF or fresh page and export immediately.",
    inputFormats: "Existing PDF or blank page",
    outputFormat: "Fillable PDF form",
    relatedSlugs: ["fill-pdf", "pdf-job-application", "sign-pdf", "edit-pdf", "flatten-pdf"],
  },
  "pdf-job-application": {
    primaryKeyword: "job application pdf template",
    secondaryKeywords: [
      "create job application form pdf",
      "printable job application",
    ],
    title: "Job Application PDF Template Maker Free | bg.tools",
    h1: "Job Application PDF Template Builder",
    howToHeading: "How to Create a Job Application PDF",
    metaDescription:
      "Build a structured job application PDF template online in your browser. Customize candidate fields, work history, and consent blocks, then download.",
    introOverride:
      "Prepare clean hiring forms for retail stores, clinics, and small businesses using this browser-based job application pdf template builder. Configure contact details, work history rows, and availability fields, then download a printable PDF application form.",
    inputFormats: "Form builder fields",
    outputFormat: "PDF Job Application",
    relatedSlugs: ["create-fillable-pdf", "fill-pdf", "create-pdf", "sign-pdf", "create-invoice"],
  },
  "create-invoice": {
    primaryKeyword: "free invoice generator",
    secondaryKeywords: [
      "create invoice online",
      "invoice maker pdf",
      "invoice template",
      "gst invoice generator",
    ],
    title: "Free Invoice Generator Online — PDF Maker | bg.tools",
    h1: "Free Invoice Generator (PDF)",
    howToHeading: "How to Create an Invoice PDF Online",
    metaDescription:
      "Build branded PDF bills with our free invoice generator. Add company logo, line items, GST or VAT tax rates, and currency right in your browser.",
    introOverride:
      "Send polished client bills in minutes using this browser-based free invoice generator. Add your logo, business and client addresses, itemized quantities, automatic GST or VAT calculations, and payment terms, then download an A4 PDF invoice immediately.",
    inputFormats: "Invoice form details & optional logo",
    outputFormat: "Formatted A4 PDF Invoice",
    canonicalGroup: "invoice-tools-family",
    twinSlug: "pdf-invoice-to-einvoice",
    whichOneNote: {
      summary:
        "Use Free Invoice Generator when you want to design and download a visual A4 PDF invoice from scratch.",
      twinAnchor: "PDF Invoice to E-Invoice converter",
      twinReason:
        "Switch to PDF Invoice to E-Invoice if you need structured machine-readable XML (UBL 2.1, Peppol BIS, XRechnung) or a ZUGFeRD / Factur-X hybrid PDF/A-3 file.",
    },
    relatedSlugs: ["pdf-invoice-to-einvoice", "xml-einvoice-to-pdf", "create-pdf", "sign-pdf", "protect-pdf"],
  },
  "add-watermark-pdf": {
    primaryKeyword: "add watermark to pdf",
    secondaryKeywords: [
      "watermark pdf online",
      "text watermark pdf",
      "stamp pdf",
    ],
    title: "Add Watermark to PDF Online Free — Text & Logo | bg.tools",
    h1: "Add Watermark to PDF",
    metaDescription:
      "Add watermark to PDF pages directly in your browser. Apply custom text stamps or PNG/SVG logos with opacity, angle, tiled, and page-range controls.",
    introOverride:
      "Stamp DRAFT, CONFIDENTIAL, or brand ownership notices across every page when you add watermark to pdf files locally. Customize text wording, rotation angle, opacity, font family, and placement before downloading your watermarked PDF.",
    inputFormats: "PDF",
    outputFormat: "Watermarked PDF",
    relatedSlugs: ["watermark-image", "protect-pdf", "add-page-numbers-pdf", "edit-pdf", "flatten-pdf"],
  },
  "add-page-numbers-pdf": {
    primaryKeyword: "add page numbers to pdf",
    secondaryKeywords: [
      "number pdf pages",
      "pdf page numbering",
    ],
    title: "Add Page Numbers to PDF Online Free | bg.tools",
    h1: "Add Page Numbers to PDF",
    metaDescription:
      "Add page numbers to PDF documents directly in your browser. Choose header or footer position, starting number, and format like Page 1 of 10.",
    introOverride:
      "Organize manuscripts, legal exhibits, and course packets cleanly when you add page numbers to pdf documents in your browser. Select top or bottom alignment, starting offset, and numbering formats before exporting your numbered PDF locally.",
    inputFormats: "PDF",
    outputFormat: "Numbered PDF",
    relatedSlugs: ["merge-pdf", "rearrange-pdf-pages", "add-watermark-pdf", "bookmark-pdf", "change-pdf-page-size"],
  },
  "crop-pdf": {
    primaryKeyword: "crop pdf",
    secondaryKeywords: [
      "crop pdf pages online",
      "trim pdf margins",
    ],
    title: "Crop PDF Pages Online Free — Trim Margins | bg.tools",
    h1: "Crop PDF Pages Online",
    metaDescription:
      "Crop PDF pages online in your browser to trim wide white margins, headers, or scanner borders across a single page or an entire PDF document.",
    introOverride:
      "Remove oversized printer margins, scanner shadows, and unwanted running headers when you crop pdf pages locally. Drag visual crop bounds on the preview canvas and apply the trim to selected pages or the entire document.",
    inputFormats: "PDF",
    outputFormat: "Cropped PDF",
    relatedSlugs: ["change-pdf-page-size", "halve-pdf-pages", "rotate-pdf-pages", "crop-image", "edit-pdf"],
  },
  "rearrange-pdf-pages": {
    primaryKeyword: "rearrange pdf pages",
    secondaryKeywords: [
      "reorder pdf pages",
      "organize pdf",
      "move pages in pdf",
    ],
    title: "Rearrange PDF Pages Online Free — Reorder | bg.tools",
    h1: "Rearrange PDF Pages",
    metaDescription:
      "Rearrange PDF pages online with drag-and-drop thumbnails in your browser. Reorder slides, scanned sheets, and appendices, then save a clean PDF.",
    introOverride:
      "Fix out-of-order scans and reorganize slide handouts visually when you rearrange pdf pages right in your browser. Drag page thumbnails into the sequence you want and export an updated PDF without uploading confidential files.",
    inputFormats: "PDF",
    outputFormat: "Reordered PDF",
    relatedSlugs: ["remove-pdf-pages", "extract-pdf-pages", "rotate-pdf-pages", "merge-pdf", "split-pdf"],
  },
  "remove-pdf-pages": {
    primaryKeyword: "delete pages from pdf",
    secondaryKeywords: [
      "remove pages from pdf online",
      "delete pdf pages",
    ],
    title: "Delete Pages From PDF Online Free — Remove | bg.tools",
    h1: "Delete Pages From PDF",
    metaDescription:
      "Delete pages from PDF documents directly in your browser. Click unwanted blank or cover pages in the thumbnail grid and download a cleaned PDF.",
    introOverride:
      "Strip blank scanner sheets, duplicate covers, and confidential appendices quickly when you delete pages from pdf files in your browser. Select unwanted thumbnails or enter page numbers to drop and download the trimmed PDF immediately.",
    inputFormats: "PDF",
    outputFormat: "PDF with selected pages removed",
    relatedSlugs: ["extract-pdf-pages", "split-pdf", "rearrange-pdf-pages", "merge-pdf", "rotate-pdf-pages"],
  },
  "extract-pdf-pages": {
    primaryKeyword: "extract pages from pdf",
    secondaryKeywords: [
      "save selected pdf pages",
      "pull pages out of pdf",
    ],
    title: "Extract Pages From PDF Online Free | bg.tools",
    h1: "Extract Pages From PDF",
    metaDescription:
      "Extract pages from PDF files directly in your browser. Pick individual pages or custom ranges and save them into a new standalone PDF document.",
    introOverride:
      "Pull a single signed page, receipt, or chapter out of a bulky packet when you extract pages from pdf files locally. Click the exact thumbnails or page range you need and download a crisp standalone PDF.",
    inputFormats: "PDF",
    outputFormat: "Extracted PDF",
    relatedSlugs: ["split-pdf", "remove-pdf-pages", "rearrange-pdf-pages", "merge-pdf", "extract-pdf-images"],
  },
  "rotate-pdf-pages": {
    primaryKeyword: "rotate pdf",
    secondaryKeywords: [
      "rotate pdf pages permanently",
      "rotate pdf 90 degrees",
    ],
    title: "Rotate PDF Pages Online Free (90° & 180°) | bg.tools",
    h1: "Rotate PDF Pages Permanently",
    metaDescription:
      "Rotate PDF pages 90, 180, or 270 degrees permanently in your browser. Fix sideways scanned pages individually or all at once and download instantly.",
    introOverride:
      "Turn sideways scans and upside-down charts permanently upright when you rotate pdf documents in your browser. Rotate individual thumbnails or the entire file in 90-degree increments and save the fixed orientation immediately.",
    inputFormats: "PDF",
    outputFormat: "Rotated PDF",
    relatedSlugs: ["rearrange-pdf-pages", "crop-pdf", "rotate-image", "merge-pdf", "split-pdf"],
  },
  "bookmark-pdf": {
    primaryKeyword: "add bookmarks to pdf",
    secondaryKeywords: [
      "pdf bookmarks online",
      "create pdf outline",
    ],
    title: "Add Bookmarks to PDF Online Free — Outline | bg.tools",
    h1: "Add Bookmarks to PDF",
    metaDescription:
      "Add bookmarks to PDF files directly in your browser. Build a clickable chapter outline for ebooks, manuals, and reports, then download immediately.",
    introOverride:
      "Make long technical manuals, theses, and digital reports easy to navigate when you add bookmarks to pdf documents locally. Define chapter titles and target page numbers to embed a clickable sidebar outline in any PDF viewer.",
    inputFormats: "PDF",
    outputFormat: "Bookmarked PDF",
    relatedSlugs: ["add-page-numbers-pdf", "change-pdf-document-info", "set-pdf-viewer-preferences", "merge-pdf", "edit-pdf"],
  },
  "extract-pdf-images": {
    primaryKeyword: "extract images from pdf",
    secondaryKeywords: [
      "save images from pdf",
      "pdf image extractor",
    ],
    title: "Extract Images From PDF Online Free (PNG) | bg.tools",
    h1: "Extract Images From PDF",
    metaDescription:
      "Extract images from PDF documents directly in your browser. Pull embedded photos, diagrams, and figures out of PDF pages and save as JPG or PNG.",
    introOverride:
      "Recover original photos, charts, and product figures embedded inside brochures or reports when you extract images from pdf files locally. Scan every page inside your browser and save extracted assets cleanly as PNG or JPG.",
    inputFormats: "PDF",
    outputFormat: "Extracted JPG / PNG images",
    relatedSlugs: ["pdf-to-image", "pdf-to-png", "pdf-to-jpg", "extract-pdf-pages", "compress-image"],
  },
  "web-optimize-pdf": {
    primaryKeyword: "linearize pdf",
    secondaryKeywords: [
      "optimize pdf for web",
      "fast web view pdf",
    ],
    title: "Linearize PDF Online Free — Fast Web View | bg.tools",
    h1: "Linearize PDF for Fast Web View",
    metaDescription:
      "Linearize PDF documents directly in your browser for faster web streaming and cleaner object structure. Optimize large PDFs for website hosting.",
    introOverride:
      "Prepare catalogs, brochures, and downloadable whitepapers for snappier browser loading when you linearize pdf files locally. Rebuild internal object streams for web delivery so readers see opening pages without waiting for bulky downloads.",
    inputFormats: "PDF",
    outputFormat: "Web-optimized PDF",
    relatedSlugs: ["compress-pdf", "repair-pdf", "remove-pdf-metadata", "pdf-to-pdfa", "set-pdf-viewer-preferences"],
  },
  "pdf-ocr": {
    primaryKeyword: "ocr pdf",
    secondaryKeywords: [
      "make scanned pdf searchable",
      "pdf ocr online free",
      "scanned pdf to text",
    ],
    title: "OCR PDF Online Free — Scanned PDF to Text | bg.tools",
    h1: "OCR PDF — Extract Text From Scans",
    metaDescription:
      "Run OCR PDF recognition directly in your browser via Tesseract.js to extract clean copyable text (.txt) from scanned, image-only PDF documents.",
    introOverride:
      "Unlock text trapped inside scanned contracts, printed book pages, and photographed forms with browser-side ocr pdf recognition. Powered by Tesseract.js directly in your tab, it reads scanned pages and outputs clean, copyable plain text.",
    inputFormats: "Scanned PDF",
    outputFormat: "Extracted plain text (.txt)",
    relatedSlugs: ["image-to-text-ocr", "pdf-to-text", "pdf-to-word", "pdf-to-markdown", "compress-pdf"],
  },
  "repair-pdf": {
    primaryKeyword: "repair pdf",
    secondaryKeywords: [
      "fix corrupted pdf",
      "recover damaged pdf",
    ],
    title: "Repair PDF Online Free — Fix Corrupted PDF | bg.tools",
    h1: "Repair Corrupted PDF",
    metaDescription:
      "Repair PDF files directly in your browser by rebuilding broken cross-reference tables and page trees from damaged or incomplete PDF documents.",
    introOverride:
      "Salvage broken downloads and unreadable archive documents when you repair pdf files locally in your browser. The recovery pass parses surviving pages and rebuilds a clean cross-reference structure so standard PDF viewers can open them again.",
    inputFormats: "Damaged PDF",
    outputFormat: "Repaired PDF",
    relatedSlugs: ["web-optimize-pdf", "compress-pdf", "flatten-pdf", "unlock-pdf", "pdf-to-pdfa"],
  },
  "protect-pdf": {
    primaryKeyword: "password protect pdf",
    secondaryKeywords: [
      "encrypt pdf online",
      "add password to pdf",
    ],
    title: "Password Protect PDF Online Free — Encrypt | bg.tools",
    h1: "Password Protect PDF",
    metaDescription:
      "Password protect PDF files directly in your browser. Lock confidential contracts, payslips, and reports with encryption before sharing by email.",
    introOverride:
      "Secure confidential financial statements, HR files, and legal agreements before emailing them when you password protect pdf documents locally. Set a strong open password right inside your browser so your document stays on your device.",
    inputFormats: "PDF",
    outputFormat: "Password-protected PDF",
    relatedSlugs: ["unlock-pdf", "redact-pdf", "remove-pdf-metadata", "sign-pdf", "generate-password"],
  },
  "unlock-pdf": {
    primaryKeyword: "unlock pdf",
    secondaryKeywords: [
      "remove pdf password",
      "decrypt pdf online",
    ],
    title: "Unlock PDF Online Free — Remove Password | bg.tools",
    h1: "Unlock PDF — Remove Password",
    metaDescription:
      "Unlock PDF files you are authorized to access by removing password prompts directly in your browser. Enter the known password and save unlocked.",
    introOverride:
      "Stop re-typing passwords every time you open your own bank statements or archived bills when you unlock pdf files locally. Enter the authorized password in your browser to strip the open lock and export a convenient decrypted copy.",
    inputFormats: "Password-protected PDF",
    outputFormat: "Unlocked PDF",
    relatedSlugs: ["protect-pdf", "edit-pdf", "merge-pdf", "sign-pdf", "remove-pdf-metadata"],
  },
  "redact-pdf": {
    primaryKeyword: "redact pdf",
    secondaryKeywords: [
      "black out text in pdf",
      "remove sensitive info from pdf",
    ],
    title: "Redact PDF Online Free — Black Out Info | bg.tools",
    h1: "Redact Sensitive Info in PDF",
    metaDescription:
      "Redact PDF pages directly in your browser to black out account numbers, addresses, and private names permanently before sharing legal or ID files.",
    introOverride:
      "Hide personal IDs, account numbers, and confidential clauses cleanly when you redact pdf pages inside your browser. Draw opaque redaction boxes over sensitive regions and export a flattened PDF with zero server uploads.",
    inputFormats: "PDF",
    outputFormat: "Redacted PDF",
    relatedSlugs: ["remove-pdf-metadata", "protect-pdf", "flatten-pdf", "blur-face", "edit-pdf"],
  },
  "compare-pdfs": {
    primaryKeyword: "compare pdf files",
    secondaryKeywords: [
      "pdf diff",
      "find differences between two pdfs",
    ],
    title: "Compare PDF Files Online Free — Visual Diff | bg.tools",
    h1: "Compare Two PDF Files",
    metaDescription:
      "Compare PDF files side by side directly in your browser. Spot text edits, layout shifts, and revised clauses between two document versions fast.",
    introOverride:
      "Verify contract revisions, manuscript edits, and updated invoices accurately when you compare pdf files side by side locally. Load both versions in your browser to inspect page-level differences without uploading confidential drafts.",
    inputFormats: "Two PDF files",
    outputFormat: "Visual comparison view & report",
    relatedSlugs: ["annotate-pdf", "edit-pdf", "pdf-overlay", "merge-pdf", "view-as-pdf"],
  },
  "remove-pdf-metadata": {
    primaryKeyword: "remove pdf metadata",
    secondaryKeywords: [
      "strip pdf metadata",
      "clean pdf properties",
    ],
    title: "Remove PDF Metadata Online Free — Strip Info | bg.tools",
    h1: "Remove PDF Metadata",
    metaDescription:
      "Remove PDF metadata directly in your browser. Strip hidden author names, software producers, creation dates, and keywords before publishing files.",
    introOverride:
      "Scrub hidden author names, editing timestamps, and software fingerprints before publishing documents publicly when you remove pdf metadata locally. Clean internal document properties in seconds directly inside your browser tab.",
    inputFormats: "PDF",
    outputFormat: "Metadata-cleaned PDF",
    relatedSlugs: ["change-pdf-document-info", "redact-pdf", "protect-pdf", "flatten-pdf", "web-optimize-pdf"],
  },
  "change-pdf-document-info": {
    primaryKeyword: "edit pdf metadata",
    secondaryKeywords: [
      "change pdf title author",
      "pdf properties editor",
    ],
    title: "Edit PDF Metadata Online Free — Title & Info | bg.tools",
    h1: "Edit PDF Metadata & Properties",
    metaDescription:
      "Edit PDF metadata fields directly in your browser. Update document Title, Author, Subject, and Keywords properties cleanly before sharing or upload.",
    introOverride:
      "Set clean document titles, author credits, and subject lines for browser tabs and search results when you edit pdf metadata locally. Update internal PDF info fields right in your browser without desktop Acrobat tools.",
    inputFormats: "PDF",
    outputFormat: "PDF with updated metadata",
    relatedSlugs: ["remove-pdf-metadata", "bookmark-pdf", "set-pdf-viewer-preferences", "web-optimize-pdf", "pdf-to-pdfa"],
  },
  "change-pdf-page-size": {
    primaryKeyword: "change pdf page size",
    secondaryKeywords: [
      "resize pdf to a4",
      "convert pdf to letter size",
    ],
    title: "Change PDF Page Size Online Free (A4/Letter) | bg.tools",
    h1: "Change PDF Page Size",
    metaDescription:
      "Change PDF page size directly in your browser. Standardize mixed pages to A4, US Letter, Legal, or custom millimeter dimensions with scaling control.",
    introOverride:
      "Standardize mismatched scanned sheets and international print layouts when you change pdf page size locally. Scale or center existing pages onto uniform A4, US Letter, Legal, or custom dimensions directly in your browser.",
    inputFormats: "PDF",
    outputFormat: "Resized-page PDF",
    relatedSlugs: ["crop-pdf", "pages-per-sheet", "halve-pdf-pages", "rotate-pdf-pages", "merge-pdf"],
  },
  "pages-per-sheet": {
    primaryKeyword: "multiple pages per sheet pdf",
    secondaryKeywords: [
      "n-up pdf",
      "2 pages per sheet",
      "print 4 pages on one page",
    ],
    title: "Multiple Pages per Sheet PDF (N-Up) Free | bg.tools",
    h1: "Multiple Pages per Sheet PDF (N-Up)",
    howToHeading: "How to Put Multiple PDF Pages Per Sheet",
    metaDescription:
      "Arrange multiple pages per sheet PDF layouts (2-up, 4-up, 6-up, or 9-up) directly in your browser to save paper on lecture slides and handouts.",
    introOverride:
      "Condense slide decks, study packets, and reference booklets onto fewer printed sheets with this multiple pages per sheet pdf tool. Pick 2-up, 4-up, 6-up, or 9-up grids locally in your browser and download a print-ready PDF.",
    inputFormats: "PDF",
    outputFormat: "N-up PDF layout",
    relatedSlugs: ["halve-pdf-pages", "change-pdf-page-size", "crop-pdf", "merge-pdf", "compress-pdf"],
  },
  "halve-pdf-pages": {
    primaryKeyword: "split pdf pages in half",
    secondaryKeywords: [
      "cut pdf pages vertically",
      "split scanned spreads",
    ],
    title: "Split PDF Pages in Half Online Free | bg.tools",
    h1: "Split PDF Pages in Half",
    metaDescription:
      "Split PDF pages in half vertically or horizontally directly in your browser. Turn two-page scanned book spreads into crisp individual single pages.",
    introOverride:
      "Convert wide two-page book scans and folded brochures into individual single pages when you split pdf pages in half locally. Slice every spread cleanly down the vertical or horizontal center line right in your browser.",
    inputFormats: "PDF",
    outputFormat: "Single-page split PDF",
    relatedSlugs: ["split-pdf", "crop-pdf", "pages-per-sheet", "change-pdf-page-size", "rearrange-pdf-pages"],
  },
  "rasterize-pdf": {
    primaryKeyword: "rasterize pdf",
    secondaryKeywords: [
      "convert pdf to image-based pdf",
      "flatten pdf to images",
    ],
    title: "Rasterize PDF Online Free — Image-Based PDF | bg.tools",
    h1: "Rasterize PDF Pages",
    metaDescription:
      "Rasterize PDF pages into image-based PDFs directly in your browser. Lock visual appearance, prevent text copying, and fix print font issues.",
    introOverride:
      "Guarantee consistent print output and prevent unintended text edits when you rasterize pdf pages into fixed page images locally. Render every vector layer at your chosen DPI inside your browser and download a self-contained PDF.",
    inputFormats: "PDF",
    outputFormat: "Rasterized image-based PDF",
    relatedSlugs: ["flatten-pdf", "pdf-to-image", "compress-pdf", "redact-pdf", "protect-pdf"],
  },
  "flatten-pdf": {
    primaryKeyword: "flatten pdf",
    secondaryKeywords: [
      "flatten pdf form fields",
      "make pdf non-editable",
    ],
    title: "Flatten PDF Online Free — Lock Form Fields | bg.tools",
    h1: "Flatten PDF Forms & Annotations",
    metaDescription:
      "Flatten PDF form fields, signatures, and annotations directly in your browser so filled entries stay locked and visible across every PDF viewer.",
    introOverride:
      "Lock filled form inputs, signatures, and review markup permanently onto the page layer when you flatten pdf files locally. Prevent accidental edits and avoid missing form values in Apple Preview or mobile PDF readers.",
    inputFormats: "PDF with forms/annotations",
    outputFormat: "Flattened PDF",
    relatedSlugs: ["fill-pdf", "sign-pdf", "rasterize-pdf", "redact-pdf", "protect-pdf"],
  },
  "pdf-overlay": {
    primaryKeyword: "overlay pdf",
    secondaryKeywords: [
      "merge pdf on top of another",
      "pdf stamp overlay",
    ],
    title: "Overlay PDF Online Free — Letterhead Stamp | bg.tools",
    h1: "Overlay PDF Pages",
    metaDescription:
      "Overlay PDF files directly in your browser to stamp company letterheads, backgrounds, or vector templates onto every page of a target document.",
    introOverride:
      "Apply branded company stationery, drafting borders, or multi-layer templates onto existing documents when you overlay pdf files locally. Combine a foreground PDF and background PDF cleanly inside your browser tab.",
    inputFormats: "Two PDF files (base + overlay)",
    outputFormat: "Combined overlay PDF",
    relatedSlugs: ["add-watermark-pdf", "merge-pdf", "compare-pdfs", "edit-pdf", "flatten-pdf"],
  },
  "view-as-pdf": {
    primaryKeyword: "view as pdf",
    secondaryKeywords: [
      "open file as pdf online",
      "preview document as pdf",
    ],
    title: "View as PDF Online Free — Document Previewer | bg.tools",
    h1: "View Any File as PDF Online",
    metaDescription:
      "View as PDF directly in your browser to inspect PDFs, Office documents, images, text, and code with smooth zoom controls and instant download.",
    introOverride:
      "Inspect documents, spreadsheets, images, and code files without installing native desktop readers when you view as pdf in your browser. Zoom through pages smoothly and save a clean PDF copy locally whenever needed.",
    inputFormats: "PDF, Office, Images, Text, Code",
    outputFormat: "Interactive PDF preview & download",
    relatedSlugs: ["convert-to-pdf", "compare-pdfs", "set-pdf-viewer-preferences", "pdf-to-text", "edit-pdf"],
  },
  "set-pdf-viewer-preferences": {
    primaryKeyword: "pdf viewer preferences",
    secondaryKeywords: [
      "set pdf open view",
      "initial zoom pdf",
    ],
    title: "PDF Viewer Preferences Editor Online Free | bg.tools",
    h1: "Set PDF Viewer Preferences",
    howToHeading: "How to Set PDF Viewer Preferences",
    metaDescription:
      "Configure PDF viewer preferences directly in your browser. Set default page layout, initial zoom, full-screen open mode, and toolbar display flags.",
    introOverride:
      "Control how readers first experience your brochure or portfolio by configuring pdf viewer preferences locally. Embed default single-page or two-page spread layouts, initial zoom behavior, and outline pane visibility directly into the PDF.",
    inputFormats: "PDF",
    outputFormat: "Configured PDF",
    relatedSlugs: ["bookmark-pdf", "change-pdf-document-info", "web-optimize-pdf", "view-as-pdf", "pdf-to-pdfa"],
  },
  "pdf-to-pdfa": {
    primaryKeyword: "pdf to pdf/a",
    secondaryKeywords: [
      "convert pdf to pdfa",
      "pdf/a archival converter",
    ],
    title: "PDF to PDF/A Converter Online Free — Archive | bg.tools",
    h1: "Convert PDF to PDF/A (Archival)",
    metaDescription:
      "Convert PDF to PDF/A directly in your browser for long-term archival compliance, clean metadata structure, and consistent document preservation.",
    introOverride:
      "Prepare legal records, government submissions, and financial archives for long-term preservation when you convert pdf to pdf/a locally. Standardize document structure and metadata directly inside your browser without uploading records.",
    inputFormats: "PDF",
    outputFormat: "Archival PDF/A document",
    relatedSlugs: ["web-optimize-pdf", "flatten-pdf", "change-pdf-document-info", "repair-pdf", "pdf-invoice-to-einvoice"],
  },
  "pdf-invoice-to-einvoice": {
    primaryKeyword: "pdf invoice to e-invoice",
    secondaryKeywords: [
      "zugferd converter",
      "factur-x converter",
      "pdf to xml invoice",
      "xrechnung ubl generator",
      "electronic invoice",
      "e-invoicing",
    ],
    title: "PDF Invoice to E-Invoice (ZUGFeRD & UBL) | bg.tools",
    h1: "PDF Invoice to E-Invoice (Electronic Invoice)",
    metaDescription:
      "Convert PDF invoice to e-invoice online in your browser. Generate electronic invoice files in ZUGFeRD hybrid PDF/A-3, XRechnung, UBL 2.1, or Peppol.",
    introOverride:
      "Turn visual PDF invoices into structured electronic invoice files for e-invoicing workflows using our browser-side pdf invoice to e-invoice studio. Upload a PDF invoice, review parsed fields, and generate ZUGFeRD / Factur-X hybrid PDF/A-3 or standalone XRechnung 3.0, OASIS UBL 2.1, and Peppol BIS XML.",
    inputFormats: "PDF Invoice",
    outputFormat: "ZUGFeRD PDF/A-3 or XRechnung / UBL / Peppol XML",
    canonicalGroup: "invoice-tools-family",
    twinSlug: "create-invoice",
    whichOneNote: {
      summary:
        "Use PDF Invoice to E-Invoice when you need a structured XML electronic invoice (XRechnung 3.0, OASIS UBL 2.1, Peppol BIS 3.0) or a ZUGFeRD / Factur-X hybrid PDF/A-3 file.",
      twinAnchor: "Free Invoice Generator (PDF)",
      twinReason:
        "Switch to Free Invoice Generator if you simply want to design and download a visual A4 PDF invoice without XML e-invoice fields.",
    },
    relatedSlugs: ["xml-einvoice-to-pdf", "create-invoice", "pdf-to-pdfa", "pdf-to-excel", "pdf-ocr"],
  },
  "xml-einvoice-to-pdf": {
    primaryKeyword: "xml e-invoice to pdf",
    secondaryKeywords: [
      "xrechnung to pdf",
      "view e-invoice xml",
      "ubl xml invoice to pdf",
    ],
    title: "XML E-Invoice to PDF Viewer & Converter | bg.tools",
    h1: "XML E-Invoice to PDF Converter",
    metaDescription:
      "Convert XML e-invoice to PDF directly in your browser. Render UBL 2.1, XRechnung, Factur-X, ZUGFeRD XML, and GST JSON invoices as readable A4 PDFs.",
    introOverride:
      "Make raw electronic invoice files human-readable in seconds using this local xml e-invoice to pdf converter. Drop a UBL 2.1, XRechnung, Peppol, CII, Factur-X XML, or Indian IRP GST JSON e-invoice to render a clean A4 PDF.",
    inputFormats: "XML (UBL / XRechnung / CII) or GST JSON",
    outputFormat: "Formatted A4 PDF Invoice",
    relatedSlugs: ["pdf-invoice-to-einvoice", "create-invoice", "view-as-pdf", "pdf-to-text", "pdf-to-pdfa"],
  },

  // === PDF — CONVERT FROM PDF (INCLUDES 3 DIFFERENTIATED TWIN PAIRS) ===
  "pdf-to-word": {
    primaryKeyword: "pdf to word",
    secondaryKeywords: [
      "convert pdf to word editable",
      "pdf to doc",
      "pdf to docx free",
      "edit pdf in microsoft word",
    ],
    title: "PDF to Word Converter Online Free — Editable | bg.tools",
    h1: "PDF to Word Converter",
    metaDescription:
      "Convert PDF to Word online in your browser to edit resumes, contracts, and reports in Microsoft Word or Google Docs. Runs locally with no watermark.",
    introOverride:
      "Turn fixed PDF resumes, contracts, and school assignments into editable Microsoft Word documents with this browser-side pdf to word converter. Choose your preferred layout mode, convert directly on your device without server uploads, and open the resulting .docx file in Word immediately.",
    inputFormats: "PDF",
    outputFormat: "Word Document (.docx)",
    canonicalGroup: "pdf-to-word-family",
    twinSlug: "pdf-to-docx",
    whichOneNote: {
      summary:
        "Both tools produce a .docx file. This page is built for people working on everyday Word documents like resumes, contracts, and reports.",
      twinAnchor: "PDF to DOCX converter",
      twinReason:
        "Use the PDF to DOCX page if you specifically need OOXML (.docx) file-extension details for Google Docs, LibreOffice Writer, or Apple Pages.",
    },
    relatedSlugs: ["pdf-to-docx", "word-to-pdf", "pdf-ocr", "pdf-to-text", "edit-pdf"],
  },
  "pdf-to-docx": {
    primaryKeyword: "pdf to docx",
    secondaryKeywords: [
      "convert pdf to docx online",
      "pdf to ooxml word",
      "pdf to docx libreoffice google docs",
    ],
    title: "PDF to DOCX Converter Online Free (OOXML) | bg.tools",
    h1: "PDF to DOCX Converter",
    metaDescription:
      "Convert PDF to DOCX (Office Open XML) locally in your browser. Export standard .docx files compatible with LibreOffice, Google Docs, and Apple Pages.",
    introOverride:
      "Export standardized Office Open XML files directly from any PDF using this client-side pdf to docx utility. Ideal when a workflow, CMS, or cross-platform office suite specifically asks for the modern .docx extension across Google Docs, LibreOffice Writer, Pages, and Microsoft 365.",
    inputFormats: "PDF",
    outputFormat: "OOXML Word (.docx)",
    canonicalGroup: "pdf-to-word-family",
    twinSlug: "pdf-to-word",
    whichOneNote: {
      summary:
        "Both tools produce a .docx file. This page is built for people working specifically with the modern .docx OOXML standard across cross-platform suites.",
      twinAnchor: "PDF to Word converter",
      twinReason:
        "Switch to our PDF to Word guide if you are focused on general Microsoft Word editing for resumes, contracts, or school papers.",
    },
    relatedSlugs: ["pdf-to-word", "docx-to-pdf", "pdf-to-odt", "pdf-to-rtf", "pdf-to-text"],
  },
  "pdf-to-excel": {
    primaryKeyword: "pdf to excel",
    secondaryKeywords: [
      "extract tables from pdf",
      "pdf table to xlsx",
      "convert pdf statement to excel",
    ],
    title: "PDF to Excel Converter Online Free — Tables | bg.tools",
    h1: "PDF to Excel Converter",
    metaDescription:
      "Convert PDF to Excel spreadsheets directly in your browser. Extract rows and financial tables from PDF invoices and statements into clean workbooks.",
    introOverride:
      "Pull financial statements, expense reports, and price lists out of locked documents with this browser-based pdf to excel converter. Choose single-sheet or per-page worksheet grouping and open the generated .xlsx spreadsheet straight in Microsoft Excel for sorting and formulas.",
    inputFormats: "PDF",
    outputFormat: "Excel Workbook (.xlsx)",
    canonicalGroup: "pdf-to-excel-family",
    twinSlug: "pdf-to-xlsx",
    whichOneNote: {
      summary:
        "Both tools produce an .xlsx spreadsheet. This page is tailored for everyday Excel workflows like invoices, bank statements, and financial tables.",
      twinAnchor: "PDF to XLSX converter",
      twinReason:
        "Visit the PDF to XLSX page if you specifically need OOXML .xlsx workbook guidance for Google Sheets, LibreOffice Calc, or Apple Numbers.",
    },
    relatedSlugs: ["pdf-to-xlsx", "excel-to-pdf", "pdf-to-ods", "image-to-excel", "pdf-invoice-to-einvoice"],
  },
  "pdf-to-xlsx": {
    primaryKeyword: "pdf to xlsx",
    secondaryKeywords: [
      "convert pdf to xlsx workbook",
      "pdf to ooxml spreadsheet",
      "pdf to xlsx google sheets",
    ],
    title: "PDF to XLSX Converter Online Free (Workbook) | bg.tools",
    h1: "PDF to XLSX Converter",
    metaDescription:
      "Convert PDF to XLSX (Office Open XML) workbooks locally in your browser. Export clean .xlsx spreadsheets ready for Google Sheets and LibreOffice Calc.",
    introOverride:
      "Generate clean Office Open XML spreadsheet files directly from structured PDFs with this local pdf to xlsx converter. Built for analysts and teams importing .xlsx files into Google Sheets, LibreOffice Calc, Apple Numbers, or automated BI pipelines.",
    inputFormats: "PDF",
    outputFormat: "OOXML Spreadsheet (.xlsx)",
    canonicalGroup: "pdf-to-excel-family",
    twinSlug: "pdf-to-excel",
    whichOneNote: {
      summary:
        "Both tools produce an .xlsx file. This page is built for people working specifically with the .xlsx OOXML workbook format across spreadsheet tools.",
      twinAnchor: "PDF to Excel converter",
      twinReason:
        "Use the PDF to Excel page if you are focused on general Microsoft Excel financial tables, statements, and everyday spreadsheet editing.",
    },
    relatedSlugs: ["pdf-to-excel", "xlsx-to-pdf", "pdf-to-ods", "excel-to-image", "pdf-to-text"],
  },
  "pdf-to-powerpoint": {
    primaryKeyword: "pdf to powerpoint",
    secondaryKeywords: [
      "pdf to ppt",
      "pdf to slides",
      "convert pdf handout to powerpoint",
    ],
    title: "PDF to PowerPoint Converter Online Free | bg.tools",
    h1: "PDF to PowerPoint Converter",
    metaDescription:
      "Convert PDF to PowerPoint slides directly in your browser. Turn PDF pitch decks and lecture handouts into editable PPTX presentations locally.",
    introOverride:
      "Turn exported pitch decks, training handouts, and webinar PDFs back into editable slide decks with this local pdf to powerpoint converter. Render each PDF page onto a clean presentation slide ready to open and refine in Microsoft PowerPoint.",
    inputFormats: "PDF",
    outputFormat: "PowerPoint Deck (.pptx)",
    canonicalGroup: "pdf-to-powerpoint-family",
    twinSlug: "pdf-to-pptx",
    whichOneNote: {
      summary:
        "Both tools produce a .pptx file. This page is built for people preparing Microsoft PowerPoint pitch decks, class presentations, and meeting slides.",
      twinAnchor: "PDF to PPTX converter",
      twinReason:
        "Check the PDF to PPTX page if you need .pptx OOXML compatibility guidance for Google Slides, Apple Keynote, or LibreOffice Impress.",
    },
    relatedSlugs: ["pdf-to-pptx", "powerpoint-to-pdf", "pdf-to-odp", "image-to-powerpoint", "powerpoint-to-image"],
  },
  "pdf-to-pptx": {
    primaryKeyword: "pdf to pptx",
    secondaryKeywords: [
      "convert pdf to pptx online",
      "pdf to ooxml slides",
      "pdf to pptx google slides keynote",
    ],
    title: "PDF to PPTX Converter Online Free (Slides) | bg.tools",
    h1: "PDF to PPTX Converter",
    metaDescription:
      "Convert PDF to PPTX (Office Open XML) decks locally in your browser. Export standard .pptx slides compatible with Google Slides, Keynote, and Impress.",
    introOverride:
      "Create portable Office Open XML presentation files from PDF documents using this client-side pdf to pptx tool. Designed for cross-platform workflows that require the modern .pptx format across Google Slides, Apple Keynote, LibreOffice Impress, and PowerPoint.",
    inputFormats: "PDF",
    outputFormat: "OOXML Presentation (.pptx)",
    canonicalGroup: "pdf-to-powerpoint-family",
    twinSlug: "pdf-to-powerpoint",
    whichOneNote: {
      summary:
        "Both tools produce a .pptx file. This page is built for people working specifically with the modern .pptx OOXML format across slide platforms.",
      twinAnchor: "PDF to PowerPoint converter",
      twinReason:
        "Use the PDF to PowerPoint page if you are working primarily on standard Microsoft PowerPoint pitch decks and lecture presentations.",
    },
    relatedSlugs: ["pdf-to-powerpoint", "pptx-to-pdf", "pdf-to-odp", "powerpoint-to-image", "pdf-to-image"],
  },
  "pdf-to-image": {
    primaryKeyword: "pdf to image",
    secondaryKeywords: [
      "convert pdf pages to images",
      "pdf to picture",
    ],
    title: "PDF to Image Converter Online Free (PNG/JPG) | bg.tools",
    h1: "PDF to Image Converter",
    metaDescription:
      "Convert PDF to image files (PNG or JPG) directly in your browser. Render every PDF page as a sharp picture for slides, previews, and social sharing.",
    introOverride:
      "Turn multi-page brochures, certificates, and diagrams into crisp pictures when you convert pdf to image files in your browser. Choose PNG for sharp text or JPG for compact photo pages and download every rendered page locally.",
    inputFormats: "PDF",
    outputFormat: "PNG or JPG images",
    relatedSlugs: ["pdf-to-jpg", "pdf-to-png", "pdf-to-svg", "pdf-to-tiff", "extract-pdf-images"],
  },
  "pdf-to-jpg": {
    primaryKeyword: "pdf to jpg",
    secondaryKeywords: [
      "convert pdf to jpeg",
      "pdf pages to jpg",
    ],
    title: "PDF to JPG Converter Online Free — Fast | bg.tools",
    h1: "PDF to JPG Converter",
    metaDescription:
      "Convert PDF to JPG images directly in your browser. Export compact, shareable JPEG pages ideal for web galleries, messaging apps, and email embeds.",
    introOverride:
      "Export lightweight JPEG pictures from photo-heavy brochures and flyers with our local pdf to jpg converter. Smaller than lossless PNGs, JPG pages load quickly on websites, messaging apps, and email newsletters right from your browser.",
    inputFormats: "PDF",
    outputFormat: "JPG images",
    relatedSlugs: ["pdf-to-png", "pdf-to-image", "jpg-to-pdf", "convert-to-jpg", "compress-image"],
  },
  "pdf-to-png": {
    primaryKeyword: "pdf to png",
    secondaryKeywords: [
      "pdf to transparent png",
      "high quality pdf to png",
    ],
    title: "PDF to PNG Converter Online Free — Crisp Text | bg.tools",
    h1: "PDF to PNG Converter",
    metaDescription:
      "Convert PDF to PNG images directly in your browser. Preserve razor-sharp text, line art, and UI diagrams without JPEG compression artifacts.",
    introOverride:
      "Render crisp typography, technical schematics, and UI mockups without JPEG blur using this browser-side pdf to png converter. PNG preserves sharp edges on text-heavy PDF pages so every character stays legible in docs and slides.",
    inputFormats: "PDF",
    outputFormat: "PNG images",
    relatedSlugs: ["pdf-to-jpg", "pdf-to-image", "png-to-pdf", "pdf-to-svg", "extract-pdf-images"],
  },
  "pdf-to-svg": {
    primaryKeyword: "pdf to svg",
    secondaryKeywords: [
      "pdf to vector",
      "pdf to svg online",
    ],
    title: "PDF to SVG Converter Online Free — Vector | bg.tools",
    h1: "PDF to SVG Converter",
    metaDescription:
      "Convert PDF to SVG vector graphics directly in your browser. Export scalable page artwork for Figma, Illustrator, and crisp responsive websites.",
    introOverride:
      "Bring PDF diagrams, logos, and editorial graphics into responsive web pages or vector editors using this local pdf to svg converter. Generate scalable SVG files inside your browser tab without uploading design assets.",
    inputFormats: "PDF",
    outputFormat: "SVG vector files",
    relatedSlugs: ["svg-to-pdf", "pdf-to-png", "pdf-to-image", "extract-pdf-images", "pdf-to-html"],
  },
  "pdf-to-tiff": {
    primaryKeyword: "pdf to tiff",
    secondaryKeywords: [
      "pdf to multi-page tiff",
    ],
    title: "PDF to TIFF Converter Online Free | bg.tools",
    h1: "PDF to TIFF Converter",
    metaDescription:
      "Convert PDF to TIFF images directly in your browser. Export archival TIFF files for fax workflows, print prepress, and document management systems.",
    introOverride:
      "Prepare archival raster files for legal e-filing, fax servers, and prepress workflows with our browser-side pdf to tiff converter. Render PDF pages into clean TIFF images locally without desktop conversion software.",
    inputFormats: "PDF",
    outputFormat: "TIFF images",
    relatedSlugs: ["tiff-to-pdf", "pdf-to-png", "pdf-to-jpg", "pdf-to-image", "pdf-to-pdfa"],
  },
  "pdf-to-html": {
    primaryKeyword: "pdf to html",
    secondaryKeywords: [
      "convert pdf to webpage",
    ],
    title: "PDF to HTML Converter Online Free — Webpage | bg.tools",
    h1: "PDF to HTML Converter",
    metaDescription:
      "Convert PDF to HTML markup directly in your browser. Extract structured document headings, paragraphs, and layout into clean web-ready HTML.",
    introOverride:
      "Republish whitepapers, newsletters, and policy manuals as accessible web pages using this browser-side pdf to html converter. Extract headings, paragraphs, and document flow into portable HTML locally on your device.",
    inputFormats: "PDF",
    outputFormat: "HTML webpage file",
    relatedSlugs: ["html-to-image", "pdf-to-markdown", "pdf-to-text", "pdf-to-epub", "pdf-to-word"],
  },
  "pdf-to-text": {
    primaryKeyword: "pdf to text",
    secondaryKeywords: [
      "extract text from pdf",
      "pdf to txt",
    ],
    title: "PDF to Text Converter Online Free (TXT) | bg.tools",
    h1: "PDF to Text Converter (.TXT)",
    metaDescription:
      "Convert PDF to text (.txt) directly in your browser. Extract clean, copyable plain text from multi-page PDF documents with zero server uploads.",
    introOverride:
      "Pull raw copy out of articles, transcripts, and manuals in one step with our local pdf to text extractor. Strip page styling completely inside your browser and copy or download a clean UTF-8 .txt file.",
    inputFormats: "PDF",
    outputFormat: "Plain text (.txt)",
    relatedSlugs: ["text-to-pdf", "pdf-ocr", "pdf-to-markdown", "pdf-to-word", "image-to-text-ocr"],
  },
  "pdf-to-markdown": {
    primaryKeyword: "pdf to markdown",
    secondaryKeywords: [
      "pdf to md",
      "convert pdf for llm",
      "pdf to notes",
    ],
    title: "PDF to Markdown Converter Online Free (.MD) | bg.tools",
    h1: "PDF to Markdown Converter",
    metaDescription:
      "Convert PDF to Markdown (.md) directly in your browser. Extract clean headings and body text ready for Notion, Obsidian, GitHub docs, and LLMs.",
    introOverride:
      "Bring research papers, technical specs, and reference guides straight into Obsidian, Notion, GitHub, or LLM prompts with our local pdf to markdown converter. Export clean .md files directly in your browser tab.",
    inputFormats: "PDF",
    outputFormat: "Markdown (.md)",
    relatedSlugs: ["markdown-to-pdf", "pdf-to-text", "pdf-to-html", "pdf-ocr", "pdf-to-word"],
  },
  "pdf-to-epub": {
    primaryKeyword: "pdf to epub",
    secondaryKeywords: [
      "pdf to ebook",
      "pdf to kindle",
    ],
    title: "PDF to EPUB Converter Online Free — Ebook | bg.tools",
    h1: "PDF to EPUB Ebook Converter",
    metaDescription:
      "Convert PDF to EPUB ebooks directly in your browser. Reflow text for comfortable reading on Apple Books, Kobo, Kindle apps, and mobile e-readers.",
    introOverride:
      "Make dense PDF articles and manuscripts comfortable to read on phones and e-readers with this client-side pdf to epub converter. Package extracted chapters into a reflowable .epub ebook locally without uploading manuscripts.",
    inputFormats: "PDF",
    outputFormat: "EPUB ebook (.epub)",
    relatedSlugs: ["epub-to-pdf", "pdf-to-html", "pdf-to-markdown", "pdf-to-text", "pdf-to-word"],
  },
  "pdf-to-odt": {
    primaryKeyword: "pdf to odt",
    secondaryKeywords: [
      "pdf to libreoffice writer",
    ],
    title: "PDF to ODT Converter Online Free (OpenDoc) | bg.tools",
    h1: "PDF to ODT Converter",
    metaDescription:
      "Convert PDF to ODT (OpenDocument Text) directly in your browser. Create editable .odt documents ready for LibreOffice Writer and OpenOffice.",
    introOverride:
      "Move PDF documents into open-source word processors cleanly with this browser-side pdf to odt converter. Generate OpenDocument Text (.odt) files locally for LibreOffice Writer, OpenOffice, and European public-sector workflows.",
    inputFormats: "PDF",
    outputFormat: "OpenDocument Text (.odt)",
    relatedSlugs: ["odt-to-pdf", "pdf-to-docx", "pdf-to-rtf", "pdf-to-ods", "pdf-to-odp"],
  },
  "pdf-to-ods": {
    primaryKeyword: "pdf to ods",
    secondaryKeywords: [
      "pdf to libreoffice calc",
    ],
    title: "PDF to ODS Converter Online Free (Calc) | bg.tools",
    h1: "PDF to ODS Converter",
    metaDescription:
      "Convert PDF to ODS (OpenDocument Spreadsheet) directly in your browser. Extract tabular PDF data into clean .ods workbooks for LibreOffice Calc.",
    introOverride:
      "Export tabular PDF statements into open-source spreadsheets using our client-side pdf to ods converter. Open the generated OpenDocument Spreadsheet (.ods) directly in LibreOffice Calc or OpenOffice Calc without vendor lock-in.",
    inputFormats: "PDF",
    outputFormat: "OpenDocument Spreadsheet (.ods)",
    relatedSlugs: ["ods-to-pdf", "pdf-to-xlsx", "pdf-to-excel", "pdf-to-odt", "pdf-to-odp"],
  },
  "pdf-to-odp": {
    primaryKeyword: "pdf to odp",
    secondaryKeywords: [
      "pdf to libreoffice impress",
    ],
    title: "PDF to ODP Converter Online Free (Impress) | bg.tools",
    h1: "PDF to ODP Converter",
    metaDescription:
      "Convert PDF to ODP (OpenDocument Presentation) directly in your browser. Turn PDF slide decks into editable .odp files for LibreOffice Impress.",
    introOverride:
      "Convert slide handouts into open-source presentation decks locally with this browser-based pdf to odp converter. Download an OpenDocument Presentation (.odp) file ready to edit in LibreOffice Impress without installing plugins.",
    inputFormats: "PDF",
    outputFormat: "OpenDocument Presentation (.odp)",
    relatedSlugs: ["odp-to-pdf", "pdf-to-pptx", "pdf-to-powerpoint", "pdf-to-odt", "pdf-to-ods"],
  },
  "pdf-to-rtf": {
    primaryKeyword: "pdf to rtf",
    secondaryKeywords: [
      "pdf to rich text format",
    ],
    title: "PDF to RTF Converter — Free Rich Text Export | bg.tools",
    h1: "PDF to RTF Converter",
    metaDescription:
      "Convert PDF to RTF (.rtf) free in your browser. Choose Editable or Exact-Visual layout to open extracted text cleanly in Word, WordPad, or Pages.",
    introOverride:
      "Export universally readable rich text files from PDFs using this local pdf to rtf converter. RTF opens cleanly in macOS TextEdit, Windows WordPad, LibreOffice, and Microsoft Word while staying lightweight and portable.",
    inputFormats: "PDF",
    outputFormat: "Rich Text Format (.rtf)",
    relatedSlugs: ["rtf-to-pdf", "pdf-to-text", "pdf-to-docx", "pdf-to-odt", "pdf-to-word"],
  },
  "convert-pdf-to": {
    primaryKeyword: "convert pdf to any format",
    secondaryKeywords: [
      "pdf converter hub",
      "pdf to office and images",
      "export pdf format",
    ],
    title: "Convert PDF to Any Format Online Free | bg.tools",
    h1: "Convert PDF to Any Format",
    metaDescription:
      "Convert PDF to any format directly in your browser—Word, Excel, PowerPoint, JPG, PNG, SVG, HTML, Markdown, or plain text with instant download.",
    introOverride:
      "Export a PDF into the exact file format your next task needs when you convert pdf to any format from one browser workspace. Switch smoothly between DOCX, XLSX, PPTX, JPG, PNG, HTML, Markdown, and plain text locally.",
    inputFormats: "PDF",
    outputFormat: "DOCX, XLSX, PPTX, Images, Text",
    relatedSlugs: ["pdf-to-word", "pdf-to-excel", "pdf-to-powerpoint", "pdf-to-jpg", "convert-to-pdf"],
  },

  // === PDF — CONVERT TO PDF (INCLUDES 3 REAL INPUT-SCOPE OFFICE PAIRS) ===
  "image-to-pdf": {
    primaryKeyword: "image to pdf",
    secondaryKeywords: [
      "jpg png to pdf",
      "multiple images to one pdf",
      "photos to pdf",
    ],
    title: "Image to PDF Converter Online Free (Batch) | bg.tools",
    h1: "Image to PDF Converter",
    howToHeading: "How to Convert Images to PDF Online",
    metaDescription:
      "Combine JPG, PNG, WebP, HEIC, SVG, and TIFF files with our browser-side image to PDF converter. Merge up to 10 images into one A4 or Letter PDF.",
    introOverride:
      "Compile receipts, ID scans, and multi-photo portfolios into a single document with our local image to pdf converter. Add up to 10 JPG, PNG, WebP, HEIC, SVG, or TIFF files per selection, arrange page order, choose margins and orientation, and download your PDF immediately.",
    inputFormats: "JPG, PNG, WebP, HEIC, SVG, TIFF, BMP (up to 10 files)",
    outputFormat: "Multi-page PDF",
    canonicalGroup: "image-to-pdf-family",
    twinSlug: "jpg-to-pdf",
    whichOneNote: {
      summary:
        "Both tools build a multi-page PDF locally in your browser. Image to PDF accepts mixed formats (JPG, PNG, WebP, HEIC, SVG, TIFF, and BMP) in one batch.",
      twinAnchor: "JPG to PDF converter",
      twinReason:
        "Use JPG to PDF if your folder contains only .jpg or .jpeg camera photos and you want a dedicated JPEG-only file picker.",
    },
    relatedSlugs: ["jpg-to-pdf", "png-to-pdf", "heic-to-pdf", "webp-to-pdf", "merge-pdf"],
  },
  "jpg-to-pdf": {
    primaryKeyword: "jpg to pdf",
    secondaryKeywords: [
      "convert jpeg to pdf",
      "combine jpgs into pdf",
    ],
    title: "JPG to PDF Converter Online Free — Fast | bg.tools",
    h1: "JPG to PDF Converter",
    howToHeading: "How to Convert JPG to PDF Online",
    metaDescription:
      "Convert JPG to PDF directly in your browser. Turn up to 10 JPEG camera photos into a clean A4, Letter, or Fit-size PDF with adjustable margins.",
    introOverride:
      "Turn JPEG camera shots, scanned certificates, and assignment photos into printable documents with this browser-based jpg to pdf converter. Set page size, orientation, and margins locally and save a clean PDF without uploading files.",
    inputFormats: "JPG, JPEG (up to 10 files)",
    outputFormat: "PDF Document",
    canonicalGroup: "image-to-pdf-family",
    twinSlug: "image-to-pdf",
    whichOneNote: {
      summary:
        "Both tools build a multi-page PDF locally in your browser. JPG to PDF is scoped specifically to .jpg and .jpeg photo files.",
      twinAnchor: "Image to PDF converter",
      twinReason:
        "Switch to Image to PDF when you need to mix PNG screenshots, WebP downloads, iPhone HEIC shots, SVG graphics, or TIFF scans in the same PDF.",
    },
    relatedSlugs: ["image-to-pdf", "png-to-pdf", "pdf-to-jpg", "convert-to-jpg", "compress-pdf"],
  },
  "png-to-pdf": {
    primaryKeyword: "png to pdf",
    secondaryKeywords: [
      "convert png to pdf online",
    ],
    title: "PNG to PDF Converter Online Free — Crisp | bg.tools",
    h1: "PNG to PDF Converter",
    metaDescription:
      "Convert PNG to PDF directly in your browser. Keep UI screenshots, transparent graphics, and crisp diagrams sharp inside A4 or Letter PDF pages.",
    introOverride:
      "Package crisp UI screenshots, diagrams, and transparent PNG artwork into clean documents using our local png to pdf converter. Preserve sharp lines and text clarity on A4, Letter, or auto-sized PDF pages right inside your browser.",
    inputFormats: "PNG",
    outputFormat: "PDF Document",
    relatedSlugs: ["image-to-pdf", "jpg-to-pdf", "pdf-to-png", "svg-to-pdf", "merge-pdf"],
  },
  "webp-to-pdf": {
    primaryKeyword: "webp to pdf",
    secondaryKeywords: [
      "webp image to pdf",
    ],
    title: "WebP to PDF Converter Online Free | bg.tools",
    h1: "WebP to PDF Converter",
    metaDescription:
      "Convert WebP to PDF directly in your browser. Turn modern .webp web downloads into printable, universally accepted PDF pages in a few seconds.",
    introOverride:
      "Make modern WebP web downloads easy to print, archive, and attach to forms with our browser-side webp to pdf converter. Decode .webp images locally on your device and export standard PDF pages immediately.",
    inputFormats: "WebP images (.webp)",
    outputFormat: "PDF Document",
    relatedSlugs: ["image-to-pdf", "jpg-to-pdf", "png-to-pdf", "convert-to-jpg", "heic-to-pdf"],
  },
  "heic-to-pdf": {
    primaryKeyword: "heic to pdf",
    secondaryKeywords: [
      "iphone photo to pdf",
      "heic to pdf online",
    ],
    title: "HEIC to PDF Converter Online Free (iPhone) | bg.tools",
    h1: "HEIC to PDF Converter",
    metaDescription:
      "Convert HEIC to PDF directly in your browser. Turn Apple iPhone HEIC and HEIF photos (up to 10 per selection) into shareable PDF documents fast.",
    introOverride:
      "Convert Apple iPhone and iPad photos into universally accepted documents using this local heic to pdf converter. Select up to 10 HEIC or HEIF files at once, decode them directly inside your browser, and download a multi-page PDF.",
    inputFormats: "HEIC, HEIF (up to 10 files)",
    outputFormat: "PDF Document",
    relatedSlugs: ["image-to-pdf", "jpg-to-pdf", "png-to-pdf", "webp-to-pdf", "compress-pdf"],
  },
  "tiff-to-pdf": {
    primaryKeyword: "tiff to pdf",
    secondaryKeywords: [
      "multi-page tiff to pdf",
    ],
    title: "TIFF to PDF Converter Online Free | bg.tools",
    h1: "TIFF to PDF Converter",
    metaDescription:
      "Convert TIFF to PDF directly in your browser. Turn high-resolution .tif and .tiff scans into compact, easy-to-share PDF files with zero uploads.",
    introOverride:
      "Convert bulky office scanner outputs and archival .tif files into portable PDFs using this browser-side tiff to pdf converter. Process TIFF graphics locally in your tab and download a clean PDF readable on any device.",
    inputFormats: "TIFF, TIF",
    outputFormat: "PDF Document",
    relatedSlugs: ["pdf-to-tiff", "image-to-pdf", "png-to-pdf", "compress-pdf", "pdf-to-pdfa"],
  },
  "svg-to-pdf": {
    primaryKeyword: "svg to pdf",
    secondaryKeywords: [
      "vector svg to pdf",
    ],
    title: "SVG to PDF Converter Online Free — Vector | bg.tools",
    h1: "SVG to PDF Converter",
    metaDescription:
      "Convert SVG to PDF directly in your browser. Turn scalable vector logos, icons, diagrams, and web charts into crisp print-ready PDF pages fast.",
    introOverride:
      "Export web vector icons, architectural diagrams, and brand marks as shareable print documents using this local svg to pdf tool. Render clean SVG artwork onto standard PDF pages directly inside your browser.",
    inputFormats: "SVG (.svg)",
    outputFormat: "PDF Document",
    relatedSlugs: ["pdf-to-svg", "png-to-pdf", "image-to-pdf", "html-to-image", "crop-pdf"],
  },
  "word-to-pdf": {
    primaryKeyword: "word to pdf",
    secondaryKeywords: [
      "convert word document to pdf",
      "doc docx to pdf",
      "microsoft word to pdf",
    ],
    title: "Word to PDF Converter Free (.DOC & .DOCX) | bg.tools",
    h1: "Word to PDF Converter (.DOC & .DOCX)",
    metaDescription:
      "Convert Word to PDF directly in your browser from both modern .docx and legacy .doc files. Preserve paragraphs, tables, and images with no uploads.",
    introOverride:
      "Convert both modern .docx documents and legacy Word 97–2003 .doc files into portable PDFs with our browser-side word to pdf converter. Ideal when your folder mixes older and newer Microsoft Word documents that need clean PDF pagination.",
    inputFormats: "Word (.docx, .doc)",
    outputFormat: "PDF Document",
    canonicalGroup: "word-to-pdf-family",
    twinSlug: "docx-to-pdf",
    whichOneNote: {
      summary:
        "Both tools produce a .pdf file. Use Word to PDF when you work with both legacy .doc and modern .docx Word files.",
      twinAnchor: "DOCX to PDF converter",
      twinReason:
        "Switch to DOCX to PDF if you only have modern Office Open XML (.docx) files and want a strict .docx-only file picker.",
    },
    relatedSlugs: ["docx-to-pdf", "doc-to-pdf", "pdf-to-word", "odt-to-pdf", "rtf-to-pdf"],
  },
  "docx-to-pdf": {
    primaryKeyword: "docx to pdf",
    secondaryKeywords: [
      "convert docx to pdf online",
      "ooxml docx to pdf",
      "modern word docx to pdf",
    ],
    title: "DOCX to PDF Converter Online Free (.DOCX) | bg.tools",
    h1: "DOCX to PDF Converter (.DOCX Only)",
    metaDescription:
      "Convert DOCX to PDF directly in your browser. Dedicated to modern Office Open XML (.docx) files from Word, Google Docs, and LibreOffice exports.",
    introOverride:
      "Focused exclusively on modern Office Open XML (.docx) files, this client-side docx to pdf converter parses WordprocessingML headings, tables, and embedded images into a clean PDF. Built for teams exporting .docx drafts from Microsoft 365, Google Docs, or LibreOffice.",
    inputFormats: ".docx only (OOXML)",
    outputFormat: "PDF Document",
    canonicalGroup: "word-to-pdf-family",
    twinSlug: "word-to-pdf",
    whichOneNote: {
      summary:
        "Both tools produce a .pdf file. DOCX to PDF is scoped strictly to modern .docx (Office Open XML) files.",
      twinAnchor: "Word to PDF converter",
      twinReason:
        "Use Word to PDF if your folder also includes legacy .doc files alongside modern .docx documents.",
    },
    relatedSlugs: ["word-to-pdf", "doc-to-pdf", "pdf-to-docx", "odt-to-pdf", "word-to-image"],
  },
  "doc-to-pdf": {
    primaryKeyword: "doc to pdf",
    secondaryKeywords: [
      "legacy .doc to pdf",
      "word 97 2003 to pdf",
    ],
    title: "DOC to PDF Converter Online Free (Legacy) | bg.tools",
    h1: "DOC to PDF Converter (Legacy .DOC)",
    metaDescription:
      "Convert legacy Word 97–2003 .doc files with our browser-side DOC to PDF converter. Extract OLE2 binary text streams into a readable PDF locally.",
    introOverride:
      "Open and archive older Microsoft Word 97–2003 binary documents using this browser-based doc to pdf converter. Built specifically for legacy .doc files stored in older drives and email archives, it typesets a readable PDF locally.",
    inputFormats: "Legacy Word (.doc, plus .docx/.rtf)",
    outputFormat: "PDF Document",
    relatedSlugs: ["word-to-pdf", "docx-to-pdf", "rtf-to-pdf", "odt-to-pdf", "pdf-to-word"],
  },
  "excel-to-pdf": {
    primaryKeyword: "excel to pdf",
    secondaryKeywords: [
      "spreadsheet to pdf",
      "fit excel to one page pdf",
      "xls xlsx csv to pdf",
    ],
    title: "Excel to PDF Converter Free (.XLS/.XLSX/.CSV) | bg.tools",
    h1: "Excel to PDF Converter (.XLSX, .XLS & .CSV)",
    metaDescription:
      "Convert Excel to PDF directly in your browser from .xlsx, legacy .xls, and .csv files. Render auto-fitted columns and crisp grid tables locally.",
    introOverride:
      "Turn modern .xlsx workbooks, legacy .xls spreadsheets, and .csv data tables into print-ready PDFs with our local excel to pdf converter. Pick portrait or landscape orientation and fit wide columns cleanly on every page.",
    inputFormats: "Excel (.xlsx, .xls, .csv)",
    outputFormat: "PDF Document",
    canonicalGroup: "excel-to-pdf-family",
    twinSlug: "xlsx-to-pdf",
    whichOneNote: {
      summary:
        "Both tools produce a .pdf file. Use Excel to PDF when you work across modern .xlsx workbooks, older .xls spreadsheets, or .csv exports.",
      twinAnchor: "XLSX to PDF converter",
      twinReason:
        "Switch to XLSX to PDF if you strictly convert modern Office Open XML (.xlsx) spreadsheets.",
    },
    relatedSlugs: ["xlsx-to-pdf", "xls-to-pdf", "pdf-to-excel", "excel-to-image", "ods-to-pdf"],
  },
  "xlsx-to-pdf": {
    primaryKeyword: "xlsx to pdf",
    secondaryKeywords: [
      "convert xlsx to pdf online",
      "ooxml spreadsheet to pdf",
    ],
    title: "XLSX to PDF Converter Online Free (.XLSX) | bg.tools",
    h1: "XLSX to PDF Converter (.XLSX Only)",
    metaDescription:
      "Convert XLSX to PDF directly in your browser. Dedicated to modern Office Open XML (.xlsx) workbooks with multi-sheet landscape and portrait layouts.",
    introOverride:
      "Dedicated strictly to modern Office Open XML (.xlsx) workbooks, this local xlsx to pdf tool formats multi-sheet financial tables, inventory sheets, and schedules into paginated PDFs right inside your browser without uploading data.",
    inputFormats: ".xlsx only (OOXML)",
    outputFormat: "PDF Document",
    canonicalGroup: "excel-to-pdf-family",
    twinSlug: "excel-to-pdf",
    whichOneNote: {
      summary:
        "Both tools produce a .pdf file. XLSX to PDF is scoped strictly to modern .xlsx (Office Open XML) spreadsheets.",
      twinAnchor: "Excel to PDF converter",
      twinReason:
        "Use Excel to PDF if you also need to convert legacy .xls workbooks or .csv files into PDF.",
    },
    relatedSlugs: ["excel-to-pdf", "xls-to-pdf", "pdf-to-xlsx", "ods-to-pdf", "excel-to-image"],
  },
  "xls-to-pdf": {
    primaryKeyword: "xls to pdf",
    secondaryKeywords: [
      "old excel to pdf",
      "excel 97 2003 to pdf",
    ],
    title: "XLS to PDF Converter Online Free (Legacy) | bg.tools",
    h1: "XLS to PDF Converter (Legacy .XLS)",
    metaDescription:
      "Convert legacy Excel 97–2003 .xls binary workbooks with our local XLS to PDF converter. Render BIFF8 sheets into clean PDF tables in-browser.",
    introOverride:
      "Archive older BIFF8 Excel 97–2003 spreadsheets cleanly with this client-side xls to pdf converter. Parse legacy .xls workbooks directly inside your browser and export clean, structured PDF tables for sharing or record-keeping.",
    inputFormats: "Legacy Excel (.xls)",
    outputFormat: "PDF Document",
    relatedSlugs: ["excel-to-pdf", "xlsx-to-pdf", "ods-to-pdf", "pdf-to-excel", "excel-to-image"],
  },
  "powerpoint-to-pdf": {
    primaryKeyword: "powerpoint to pdf",
    secondaryKeywords: [
      "ppt pptx to pdf",
      "slides to pdf",
      "presentation to pdf",
    ],
    title: "PowerPoint to PDF Converter Free (.PPT/.PPTX) | bg.tools",
    h1: "PowerPoint to PDF Converter (.PPTX & .PPT)",
    metaDescription:
      "Convert PowerPoint to PDF directly in your browser from both modern .pptx and legacy .ppt slide decks. Preserve widescreen slide layouts fast.",
    introOverride:
      "Lock slide typography and share presentations cleanly across any device using our browser-side powerpoint to pdf converter. Accepts both modern .pptx decks and legacy .ppt files to produce a portable widescreen PDF handout.",
    inputFormats: "PowerPoint (.pptx, .ppt)",
    outputFormat: "PDF Slides",
    canonicalGroup: "powerpoint-to-pdf-family",
    twinSlug: "pptx-to-pdf",
    whichOneNote: {
      summary:
        "Both tools produce a .pdf file. Use PowerPoint to PDF when you work with both legacy .ppt decks and modern .pptx presentations.",
      twinAnchor: "PPTX to PDF converter",
      twinReason:
        "Choose PPTX to PDF if you only work with modern Office Open XML (.pptx) presentation files.",
    },
    relatedSlugs: ["pptx-to-pdf", "ppt-to-pdf", "pdf-to-powerpoint", "powerpoint-to-image", "odp-to-pdf"],
  },
  "pptx-to-pdf": {
    primaryKeyword: "pptx to pdf",
    secondaryKeywords: [
      "convert pptx to pdf online",
      "ooxml slides to pdf",
    ],
    title: "PPTX to PDF Converter Online Free (.PPTX) | bg.tools",
    h1: "PPTX to PDF Converter (.PPTX Only)",
    metaDescription:
      "Convert PPTX to PDF directly in your browser. Dedicated to modern Office Open XML (.pptx) presentations exported from PowerPoint or Google Slides.",
    introOverride:
      "Built strictly for modern Office Open XML (.pptx) presentation files, this client-side pptx to pdf converter turns PresentationML slide decks into fixed-aspect PDFs right inside your browser—ideal for Google Slides, Keynote, and PowerPoint 365 exports.",
    inputFormats: ".pptx only (OOXML)",
    outputFormat: "PDF Slides",
    canonicalGroup: "powerpoint-to-pdf-family",
    twinSlug: "powerpoint-to-pdf",
    whichOneNote: {
      summary:
        "Both tools produce a .pdf file. PPTX to PDF is scoped strictly to modern .pptx (Office Open XML) slide decks.",
      twinAnchor: "PowerPoint to PDF converter",
      twinReason:
        "Use PowerPoint to PDF if you also need to convert older legacy .ppt presentations.",
    },
    relatedSlugs: ["powerpoint-to-pdf", "ppt-to-pdf", "pdf-to-pptx", "odp-to-pdf", "powerpoint-to-image"],
  },
  "ppt-to-pdf": {
    primaryKeyword: "ppt to pdf",
    secondaryKeywords: [
      "legacy powerpoint to pdf",
      "powerpoint 97 2003 to pdf",
    ],
    title: "PPT to PDF Converter Online Free (Legacy) | bg.tools",
    h1: "PPT to PDF Converter (Legacy .PPT)",
    metaDescription:
      "Convert legacy PowerPoint 97–2003 .ppt slide decks with our browser-side PPT to PDF converter. Extract OLE2 slides into a clean PDF locally.",
    introOverride:
      "Preserve older PowerPoint 97–2003 slide decks without hunting for legacy Office software using this local ppt to pdf converter. Extract slide text from legacy binary .ppt files and download a readable PDF handout.",
    inputFormats: "Legacy PowerPoint (.ppt)",
    outputFormat: "PDF Slides",
    relatedSlugs: ["powerpoint-to-pdf", "pptx-to-pdf", "odp-to-pdf", "pdf-to-powerpoint", "powerpoint-to-image"],
  },
  "odt-to-pdf": {
    primaryKeyword: "odt to pdf",
    secondaryKeywords: [
      "libreoffice writer to pdf",
      "opendocument text to pdf",
    ],
    title: "ODT to PDF Converter Online Free (Writer) | bg.tools",
    h1: "ODT to PDF Converter",
    metaDescription:
      "Convert ODT to PDF directly in your browser. Turn LibreOffice Writer and OpenOffice (.odt) documents into universally viewable PDFs with no uploads.",
    introOverride:
      "Share LibreOffice Writer and OpenOffice drafts with clients who do not support OpenDocument files using this local odt to pdf converter. Render .odt documents cleanly into standard PDFs directly inside your browser.",
    inputFormats: "OpenDocument Text (.odt)",
    outputFormat: "PDF Document",
    relatedSlugs: ["pdf-to-odt", "word-to-pdf", "rtf-to-pdf", "ods-to-pdf", "odp-to-pdf"],
  },
  "odg-to-pdf": {
    primaryKeyword: "odg to pdf",
    secondaryKeywords: [
      "libreoffice draw to pdf",
      "opendocument graphics to pdf",
    ],
    title: "ODG to PDF Converter Online Free (Draw) | bg.tools",
    h1: "ODG to PDF Converter",
    metaDescription:
      "Convert ODG to PDF directly in your browser. Turn LibreOffice Draw (.odg) flowcharts, diagrams, and vector drawings into printable PDF files.",
    introOverride:
      "Turn LibreOffice Draw schematics, org charts, and floor plans into universally viewable PDFs with our client-side odg to pdf converter. Export clean PDF pages directly inside your browser without installing LibreOffice.",
    inputFormats: "OpenDocument Graphics (.odg)",
    outputFormat: "PDF Document",
    relatedSlugs: ["svg-to-pdf", "odt-to-pdf", "odp-to-pdf", "ods-to-pdf", "convert-to-pdf"],
  },
  "ods-to-pdf": {
    primaryKeyword: "ods to pdf",
    secondaryKeywords: [
      "libreoffice calc to pdf",
      "opendocument spreadsheet to pdf",
    ],
    title: "ODS to PDF Converter Online Free (Calc) | bg.tools",
    h1: "ODS to PDF Converter",
    metaDescription:
      "Convert ODS to PDF directly in your browser. Turn LibreOffice Calc and OpenOffice (.ods) spreadsheets into clean, printable PDF tables locally.",
    introOverride:
      "Prepare LibreOffice Calc budgets, schedules, and data sheets for clean distribution with our local ods to pdf converter. Render OpenDocument Spreadsheet (.ods) tabs into structured PDF tables directly in your browser.",
    inputFormats: "OpenDocument Spreadsheet (.ods)",
    outputFormat: "PDF Document",
    relatedSlugs: ["pdf-to-ods", "excel-to-pdf", "xlsx-to-pdf", "odt-to-pdf", "odp-to-pdf"],
  },
  "odp-to-pdf": {
    primaryKeyword: "odp to pdf",
    secondaryKeywords: [
      "libreoffice impress to pdf",
      "opendocument presentation to pdf",
    ],
    title: "ODP to PDF Converter Online Free (Impress) | bg.tools",
    h1: "ODP to PDF Converter",
    metaDescription:
      "Convert ODP to PDF directly in your browser. Turn LibreOffice Impress (.odp) presentations into fixed-layout PDF decks ready to present anywhere.",
    introOverride:
      "Keep LibreOffice Impress slide decks looking consistent on every projector and laptop using this local odp to pdf converter. Export OpenDocument Presentation (.odp) files directly to portable PDF slides inside your browser.",
    inputFormats: "OpenDocument Presentation (.odp)",
    outputFormat: "PDF Slides",
    relatedSlugs: ["pdf-to-odp", "powerpoint-to-pdf", "pptx-to-pdf", "odt-to-pdf", "ods-to-pdf"],
  },
  "text-to-pdf": {
    primaryKeyword: "text to pdf",
    secondaryKeywords: [
      "txt to pdf",
      "plain text to pdf",
    ],
    title: "Text to PDF Converter Online Free (.TXT) | bg.tools",
    h1: "Text to PDF Converter (.TXT)",
    metaDescription:
      "Convert text to PDF directly in your browser. Turn plain .txt logs, notes, and source listings into cleanly paginated A4 or Letter PDF documents.",
    introOverride:
      "Turn raw .txt notes, code logs, and plain-text drafts into neat, paginated documents with our browser-side text to pdf converter. Set font size and page margins locally and save a clean PDF in seconds.",
    inputFormats: "Plain Text (.txt)",
    outputFormat: "PDF Document",
    relatedSlugs: ["pdf-to-text", "markdown-to-pdf", "rtf-to-pdf", "create-pdf", "convert-to-pdf"],
  },
  "rtf-to-pdf": {
    primaryKeyword: "rtf to pdf",
    secondaryKeywords: [
      "rich text to pdf",
    ],
    title: "RTF to PDF Converter Online Free — Rich Text | bg.tools",
    h1: "RTF to PDF Converter",
    metaDescription:
      "Convert RTF to PDF directly in your browser. Turn Rich Text Format (.rtf) letters and TextEdit documents into clean, printable PDF files locally.",
    introOverride:
      "Lock formatting on macOS TextEdit notes, WordPad letters, and cross-platform .rtf files with this client-side rtf to pdf converter. Generate a clean, printable PDF directly inside your browser without server uploads.",
    inputFormats: "Rich Text Format (.rtf)",
    outputFormat: "PDF Document",
    relatedSlugs: ["pdf-to-rtf", "word-to-pdf", "text-to-pdf", "odt-to-pdf", "doc-to-pdf"],
  },
  "epub-to-pdf": {
    primaryKeyword: "epub to pdf",
    secondaryKeywords: [
      "ebook to pdf",
      "convert epub book to pdf",
    ],
    title: "EPUB to PDF Converter Online Free — Ebook | bg.tools",
    h1: "EPUB to PDF Ebook Converter",
    metaDescription:
      "Convert EPUB to PDF directly in your browser. Turn DRM-free .epub ebooks into printable, fixed-page PDF documents for desktop reading and markup.",
    introOverride:
      "Print chapters, annotate study books, and archive DRM-free digital publications using our local epub to pdf converter. Parse .epub chapters directly in your browser and export a clean paginated PDF file.",
    inputFormats: "DRM-free EPUB (.epub)",
    outputFormat: "PDF Document",
    relatedSlugs: ["pdf-to-epub", "markdown-to-pdf", "text-to-pdf", "bookmark-pdf", "add-page-numbers-pdf"],
  },
  "markdown-to-pdf": {
    primaryKeyword: "markdown to pdf",
    secondaryKeywords: [
      "md to pdf online",
      "readme to pdf",
    ],
    title: "Markdown to PDF Converter Online Free (.MD) | bg.tools",
    h1: "Markdown to PDF Converter",
    metaDescription:
      "Convert Markdown to PDF directly in your browser. Render .md READMEs, technical docs, and code blocks into cleanly typeset A4 or Letter PDFs.",
    introOverride:
      "Publish GitHub READMEs, engineering specs, and Obsidian notes as clean PDFs using this local markdown to pdf converter. Render headings, lists, and fenced code blocks straight inside your browser with zero uploads.",
    inputFormats: "Markdown (.md)",
    outputFormat: "PDF Document",
    relatedSlugs: ["pdf-to-markdown", "text-to-pdf", "create-pdf", "pdf-to-html", "rtf-to-pdf"],
  },
  "pub-to-pdf": {
    primaryKeyword: "pub to pdf",
    secondaryKeywords: [
      "publisher to pdf",
      "microsoft publisher to pdf",
      "convert .pub file to pdf",
    ],
    title: "PUB to PDF Converter Free — Publisher to PDF | bg.tools",
    h1: "PUB to PDF (Microsoft Publisher to PDF)",
    metaDescription:
      "Convert PUB to PDF directly in your browser without Microsoft Publisher installed. Turn .pub brochures, flyers, and newsletters into standard PDFs.",
    introOverride:
      "Open and share Microsoft Publisher (.pub) flyers, brochures, and church newsletters on Mac, Windows, Linux, or mobile using this browser-side pub to pdf converter. Convert Publisher to PDF locally without buying a Microsoft 365 license.",
    inputFormats: "Microsoft Publisher (.pub)",
    outputFormat: "PDF Document",
    relatedSlugs: ["word-to-pdf", "convert-to-pdf", "doc-to-pdf", "view-as-pdf", "compress-pdf"],
  },
  "convert-to-pdf": {
    primaryKeyword: "convert to pdf",
    secondaryKeywords: [
      "any file to pdf",
      "file to pdf converter hub",
      "office and images to pdf",
    ],
    title: "Convert to PDF Online Free — Any File to PDF | bg.tools",
    h1: "Convert Files to PDF Online",
    metaDescription:
      "Convert to PDF directly in your browser from Word, Excel, PowerPoint, images, text, Markdown, EPUB, and OpenDocument files with zero watermarks.",
    introOverride:
      "Turn everyday documents, spreadsheets, slides, and photos into standard PDFs from one place when you convert to pdf in your browser. Supports Office, OpenDocument, plain text, Markdown, and image formats locally.",
    inputFormats: "Word, Excel, PPT, Images, Text, MD",
    outputFormat: "PDF Document",
    relatedSlugs: ["word-to-pdf", "excel-to-pdf", "powerpoint-to-pdf", "image-to-pdf", "convert-pdf-to"],
  },
};
