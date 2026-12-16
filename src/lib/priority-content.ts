export interface PriorityToolContent {
  accepts: string;
  outputs: string;
  processingMode: "server-ram" | "browser" | "hybrid";
  limitsSummary: string;
  intro: string;
  howTo: string[];
  benefits: Array<{ heading: string; body: string }>;
  faqs: Array<{ q: string; a: string }>;
  commonProblems: Array<{ problem: string; fix: string }>;
  guideDateModified: string;
}

/**
 * Verified, product-accurate content for the 15 priority tools and their corresponding guides.
 * Every format, dimension cap, batch limit, and processing path reflects actual code behaviour.
 * Flagged for human review in DECISIONS-NEEDED.md.
 */
export const PRIORITY_CONTENT: Record<string, PriorityToolContent> = {
  "remove-background": {
    accepts: "PNG, JPG, WebP",
    outputs: "Transparent PNG",
    processingMode: "server-ram",
    limitsSummary:
      "Up to 30 MB per file, maximum 6000×6000 px (36 MP), processed 1 image at a time. Full original resolution is preserved on free and paid plans.",
    intro:
      "Remove Background isolates people, products, pets, and objects from their backdrop using neural segmentation with sub-pixel edge defringing, then exports a transparent PNG at your original uploaded resolution.",
    howTo: [
      "Select or drag a PNG, JPG, or WebP photo (up to 30 MB and 6000×6000 px) into the upload zone.",
      "Wait for the segmentation engine to detect the foreground subject and refine semi-transparent edges.",
      "Inspect the cutout over the transparency grid and optionally add a solid, gradient, or photo backdrop.",
      "Download your full-resolution transparent PNG with no watermark.",
    ],
    benefits: [
      {
        heading: "Hair, Fur & Fine Edge Defringing",
        body: "Alpha mask upscaling paired with edge color decontamination reduces dark or bright halo fringes around hair strands and fur.",
      },
      {
        heading: "Full Original Resolution Output",
        body: "The output PNG matches your original uploaded dimensions up to 6000×6000 px (36 MP) on both free and paid plans.",
      },
      {
        heading: "Enclosed Gap & Cavity Extraction",
        body: "Interior background pockets such as mug handles, chair legs, and arm gaps are cleaned without erasing light-colored foreground objects.",
      },
      {
        heading: "Ephemeral In-Memory Processing",
        body: "Uploads are decoded in volatile server RAM, processed, returned as a transparent PNG, and discarded immediately—never archived or used for training.",
      },
    ],
    faqs: [
      {
        q: "What file formats and sizes are supported?",
        a: "PNG, JPG/JPEG, and WebP images up to 30 MB and 6000×6000 pixels (36 megapixels) are accepted.",
      },
      {
        q: "Does the free tier downscale my transparent PNG?",
        a: "No. Free guest uses (5/day) and signed-in Bronze Tokens (10/day) export at the full uploaded resolution with no watermark.",
      },
      {
        q: "How does it handle hair, fur, and complex edges?",
        a: "The segmentation mask is upscaled to your original image size with smoothstep anti-aliasing and foreground color defringing to preserve fine strands.",
      },
      {
        q: "Are my uploaded photos saved on bg.tools servers?",
        a: "No. Background removal runs in server RAM on CPU workers and discards both input and output bytes immediately after sending the response.",
      },
    ],
    commonProblems: [
      {
        problem: "Low contrast between subject and backdrop (e.g., white shirt on a white wall)",
        fix: "Use a sharper original photo rather than a compressed screenshot, and check the cutout at 100% zoom or use the erase/restore brush.",
      },
      {
        problem: "HTTP 413 or unsupported format error on upload",
        fix: "Confirm the file is PNG, JPG, or WebP (not HEIC or AVIF), under 30 MB, and no wider or taller than 6000 px.",
      },
      {
        problem: "Fine flyaway hair looks slightly soft on dark backgrounds",
        fix: "Start from a well-lit photo with minimal motion blur and export as transparent PNG before compositing in your editor.",
      },
    ],
    guideDateModified: "2026-12-15",
  },

  "upscale-image": {
    accepts: "PNG, JPG, WebP",
    outputs: "Upscaled PNG or JPG",
    processingMode: "browser",
    limitsSummary:
      "Runs directly in your browser using HTML5 Canvas scaling with 2× and 4× presets; very large targets depend on available device memory.",
    intro:
      "Upscale Image increases the pixel dimensions of photos, logos, and screenshots directly in your browser so small visuals look cleaner in presentations, listings, and print layouts.",
    howTo: [
      "Upload a PNG, JPG, or WebP file into the workspace.",
      "Choose your enlargement scale factor (such as 2× or 4×) and output format.",
      "Inspect the enlarged preview to check edge sharpness and text readability.",
      "Download the upscaled image directly from your browser.",
    ],
    benefits: [
      {
        heading: "Direct Browser Execution",
        body: "Scaling runs locally in your browser tab without uploading your image to external servers.",
      },
      {
        heading: "Preset Multipliers",
        body: "Quickly scale images by 2× or 4× while locking the original aspect ratio automatically.",
      },
      {
        heading: "Clean Lossless Export Option",
        body: "Export to PNG to avoid introducing fresh JPEG compression artifacts after enlarging.",
      },
      {
        heading: "Instant Side-by-Side Review",
        body: "Check sharpness and pixel dimensions before downloading the finished file.",
      },
    ],
    faqs: [
      {
        q: "Can upscaling restore detail that was never captured?",
        a: "Upscaling increases pixel dimensions and smooths jagged edges, but heavily blurred or tiny thumbnails cannot recover missing fine textures.",
      },
      {
        q: "Which output format should I choose after upscaling?",
        a: "Choose PNG for logos, UI screenshots, and sharp text; choose JPG or WebP for photographs when file size matters.",
      },
      {
        q: "Are images uploaded to a server when upscaling?",
        a: "No. Image upscaling runs locally in your browser via HTML5 Canvas.",
      },
    ],
    commonProblems: [
      {
        problem: "Enlarged image looks soft or shows JPEG blockiness",
        fix: "Start from the highest-resolution original available and avoid re-upscaling an image that has already been heavily compressed.",
      },
      {
        problem: "Browser tab slows down on 4× enlargement of a large photo",
        fix: "Use 2× scaling for images already over 2000 px wide so canvas memory stays within browser limits.",
      },
    ],
    guideDateModified: "2026-12-15",
  },

  "remove-watermark": {
    accepts: "PNG, JPG, WebP",
    outputs: "Cleaned PNG or JPG",
    processingMode: "hybrid",
    limitsSummary:
      "Tries client-side reverse alpha blending first for supported corner overlays, with server-side in-memory OpenCV fallback up to 30 MB and 6000×6000 px.",
    intro:
      "Remove Watermark helps you clean text stamps, corner badges, and overlays from images you own or have rights to edit, combining mathematical reverse alpha blending in the browser with server-side OpenCV inpainting fallback.",
    howTo: [
      "Upload the PNG, JPG, or WebP photo you own into the workspace.",
      "Run automatic detection or brush directly over the overlay region you want removed.",
      "Adjust sensitivity or alpha gain if faint residue remains around high-contrast edges.",
      "Compare the before/after preview and download the cleaned image.",
    ],
    benefits: [
      {
        heading: "Hybrid Reverse-Alpha & Inpainting",
        body: "Uses exact reverse alpha blending locally when applicable and falls back to OpenCV texture reconstruction on complex overlays.",
      },
      {
        heading: "Manual Brush Refinement",
        body: "Target specific stamps, date imprints, or stray text marks without disturbing the rest of the frame.",
      },
      {
        heading: "Full-Resolution Output",
        body: "Preserves your original image dimensions up to 6000×6000 px with no watermark added by bg.tools.",
      },
      {
        heading: "No Server Archiving",
        body: "Browser passes never leave your device, and server fallback runs in RAM and discards the image immediately.",
      },
    ],
    faqs: [
      {
        q: "Should I only remove watermarks from images I have rights to use?",
        a: "Yes. Only edit photos you own or have explicit permission to modify—removing third-party copyright marks without permission violates copyright law and our Terms.",
      },
      {
        q: "Does watermark removal run in the browser or on the server?",
        a: "It runs locally in the browser first for supported alpha overlays and falls back to our in-memory OpenCV server when general inpainting is needed.",
      },
      {
        q: "What file size limit applies?",
        a: "Server fallback supports PNG, JPG, and WebP files up to 30 MB and 6000×6000 pixels.",
      },
    ],
    commonProblems: [
      {
        problem: "Smudging appears where a dense watermark crossed a detailed face or texture",
        fix: "Use smaller, tighter brush strokes around only the overlay pixels instead of painting a wide rectangle.",
      },
      {
        problem: "Faint ghost outline remains after auto-detection",
        fix: "Slightly adjust the sensitivity or alpha gain slider and re-run on the original untouched file.",
      },
    ],
    guideDateModified: "2026-12-15",
  },

  "compress-image": {
    accepts: "JPG, PNG, WebP",
    outputs: "Compressed JPG, PNG, or WebP",
    processingMode: "browser",
    limitsSummary:
      "Runs 100% in your browser with quality slider (10%–95%) or exact target KB/MB compression.",
    intro:
      "Compress Image reduces JPG, PNG, and WebP file sizes directly in your browser using either a quality slider or an exact target file size in KB or MB for fast web pages and strict upload forms.",
    howTo: [
      "Drop or select a JPG, PNG, or WebP image in the workspace.",
      "Choose either the Quality slider (70%–80% works well for most photos) or Target Size mode (e.g., 100 KB).",
      "Check the live output size and visual preview side by side.",
      "Download your compressed image directly from the browser.",
    ],
    benefits: [
      {
        heading: "Quality Slider & Target KB Mode",
        body: "Dial in an exact quality percentage or let the compressor search for the best quality that fits under a form's KB limit.",
      },
      {
        heading: "100% Browser-Side Processing",
        body: "Compression runs locally via HTML5 Canvas—files are not uploaded to bg.tools servers.",
      },
      {
        heading: "Real-Time Size Savings Readout",
        body: "Compare original vs compressed byte size and percentage saved before downloading.",
      },
      {
        heading: "Supports Web-Ready Formats",
        body: "Compress JPG, PNG, and WebP files cleanly for Core Web Vitals, email attachments, and portals.",
      },
    ],
    faqs: [
      {
        q: "What happens if Target Size mode cannot reach my KB goal at full dimensions?",
        a: "If the lowest quality setting at full size still exceeds your target KB, the compressor gradually reduces dimensions until the target file size is met.",
      },
      {
        q: "Which quality level gives the best balance for websites?",
        a: "For JPG and WebP photos, 75%–82% usually cuts file weight significantly with minimal visible change.",
      },
      {
        q: "Are compressed images uploaded to a server?",
        a: "No. All compression happens inside your browser tab.",
      },
    ],
    commonProblems: [
      {
        problem: "PNG photograph barely shrinks in size",
        fix: "PNG is lossless and stores photographic noise inefficiently—convert photographs to JPG or WebP first for large savings.",
      },
      {
        problem: "Visible banding in smooth sky gradients",
        fix: "Raise the quality slider above 80% or relax the target KB limit.",
      },
    ],
    guideDateModified: "2026-12-15",
  },

  "image-to-text-ocr": {
    accepts: "PNG, JPG, WebP",
    outputs: "Plain text (copy or TXT download)",
    processingMode: "hybrid",
    limitsSummary:
      "Runs client-side Tesseract.js WebAssembly OCR (internally downscaling images over 2200 px for speed), with optional server `/api/ocr` fallback.",
    intro:
      "Image to Text (OCR) extracts selectable, editable text from scanned documents, receipts, book pages, and screenshots using Tesseract optical character recognition.",
    howTo: [
      "Upload a clear PNG, JPG, or WebP image containing printed text.",
      "Select the document language that matches the text in your image.",
      "Run OCR extraction and review the recognized text output.",
      "Copy the text to your clipboard or download it as a TXT file.",
    ],
    benefits: [
      {
        heading: "Browser WebAssembly OCR",
        body: "Runs Tesseract.js directly in your browser tab for fast recognition without installing desktop software.",
      },
      {
        heading: "Multi-Language Support",
        body: "Switch recognition language to improve accuracy on non-English documents and regional scripts.",
      },
      {
        heading: "One-Click Copy & Export",
        body: "Grab extracted paragraphs immediately for editors, spreadsheets, or forms.",
      },
      {
        heading: "Automatic Giant-Image Scaling",
        body: "Oversized camera photos above 2200 px are normalized internally so OCR completes quickly without stalling.",
      },
    ],
    faqs: [
      {
        q: "Does OCR work on handwritten notes?",
        a: "Tesseract OCR is optimized for printed text and screenshots; neat block handwriting may partially work, while cursive handwriting is usually unreliable.",
      },
      {
        q: "Why did a blurry or angled photo produce garbled characters?",
        a: "Low contrast, skew, and shadows confuse character segmentation. Crop tightly to the text block and rotate upright before running OCR.",
      },
      {
        q: "Are my OCR images stored?",
        a: "No. Client-side OCR stays in your browser, and any `/api/ocr` fallback runs in memory without archiving.",
      },
    ],
    commonProblems: [
      {
        problem: "Garbled letters or missing columns on multi-column scans",
        fix: "Crop each column separately using Crop Image before running OCR so lines read in clean left-to-right order.",
      },
      {
        problem: "Low accuracy on dark-mode screenshots",
        fix: "High-contrast dark text on a light background generally yields higher OCR confidence.",
      },
    ],
    guideDateModified: "2026-12-15",
  },

  "blur-face": {
    accepts: "PNG, JPG, WebP",
    outputs: "Anonymized PNG or JPG",
    processingMode: "server-ram",
    limitsSummary:
      "Server-side face detection & blur up to 30 MB and 6000×6000 px, processed in memory, plus manual box adjustment in the browser.",
    intro:
      "Blur Face automatically detects faces in photos and lets you apply Gaussian blur, pixelation, or solid redaction boxes—with manual drag-and-resize boxes for side profiles or missed areas—before publishing or sharing.",
    howTo: [
      "Upload a PNG, JPG, or WebP photo (up to 30 MB and 6000×6000 px).",
      "Review the automatically detected face regions and add or resize boxes for any missed faces or license plates.",
      "Select Gaussian blur, mosaic pixelation, or solid fill and set the blur strength.",
      "Apply redaction and download your anonymized image.",
    ],
    benefits: [
      {
        heading: "Automatic Multi-Face Detection",
        body: "Finds faces in group shots automatically so you do not have to draw every mask from scratch.",
      },
      {
        heading: "Manual Override Controls",
        body: "Drag, resize, add, or remove redaction boxes to cover side profiles, reflections, or background badges.",
      },
      {
        heading: "Multiple Redaction Styles",
        body: "Choose smooth Gaussian blur, strong mosaic pixelation, or opaque masks depending on privacy needs.",
      },
      {
        heading: "Permanent Pixel Overwrite",
        body: "Redaction is baked into the exported image pixels rather than saved as a reversible layer.",
      },
    ],
    faqs: [
      {
        q: "Can someone unblur the exported photo?",
        a: "Strong pixelation or solid masks permanently overwrite the pixels in the exported image; for maximum privacy on sensitive IDs, use a high strength or solid mask.",
      },
      {
        q: "What if a tilted or small background face is not detected?",
        a: "You can draw additional manual redaction boxes directly on the preview before exporting.",
      },
      {
        q: "Are photos stored on bg.tools servers?",
        a: "No. Server face detection and blur process images in volatile RAM and discard them immediately after returning the result.",
      },
    ],
    commonProblems: [
      {
        problem: "Side-profile or partially obscured face missed by auto-detection",
        fix: "Add a manual box over the face in the preview and inspect the final download at 100% zoom.",
      },
      {
        problem: "Light blur still leaves recognizable features",
        fix: "Increase blur intensity or switch to large-block pixelation or solid fill for strict anonymization.",
      },
    ],
    guideDateModified: "2026-12-15",
  },

  "photo-editor": {
    accepts: "PNG, JPG, WebP",
    outputs: "Edited PNG, JPG, or WebP",
    processingMode: "browser",
    limitsSummary:
      "Runs 100% in your browser via HTML5 Canvas with real-time RGB Tone Curves, Layers, Blend Modes, Brush/Spot-Blur, 16 Film Presets, and full-resolution export.",
    intro:
      "Photo Editor is a full browser-based creative studio with RGB Tone Curves, Exposure/Highlights/Shadows/Whites/Blacks, Temperature & Split Toning, 16 Film & Studio Presets, Multi-Layer Text/Shape/Image overlays with 11 Blend Modes, Brush/Eraser/Spot-Blur tools, Crop & Straighten, Duotone, Chromatic Aberration, and a live RGB Histogram.",
    howTo: [
      "Open, drag-and-drop, or Ctrl+V paste a PNG, JPG, or WebP photo into the Photo Editor Studio.",
      "Grade light and color with Exposure, Highlights/Shadows, Temperature, Vibrance, RGB Tone Curves, Split Toning, or 16 Film Presets with strength control.",
      "Use the left tool rail to crop & straighten, paint with brush/eraser, apply localized spot privacy blur, sample colors with Eyedropper, or stack Text, Shape, and Image layers with Blend Modes.",
      "Compare before and after using the split wipe slider and live RGB Histogram, then export at full resolution as PNG, JPEG, or WebP.",
    ],
    benefits: [
      {
        heading: "Pro Light, Color & RGB Tone Curves",
        body: "Fine-tune Exposure, Highlights, Shadows, Whites, Blacks, Temperature, Tint, Vibrance, Clarity, Unsharp Mask Sharpening, Split Toning, and draggable 5-point RGB/R/G/B Curves.",
      },
      {
        heading: "Layers, Blend Modes & Creative Tools",
        body: "Stack Text, Shapes, Arrows, and Logo/Image overlays with 11 Photoshop blend modes (Multiply, Screen, Overlay, Soft Light, etc.), plus Freehand Brush, Eraser, Spot Privacy Blur, and Eyedropper.",
      },
      {
        heading: "16 Studio & Film LUT Looks + Optical FX",
        body: "Apply Portra 400, Teal & Orange, Moody Noir, Dramatic HDR, Duotone Gradient Maps, Chromatic Aberration, Vignette, Film Grain, and Matte Fade with adjustable intensity.",
      },
      {
        heading: "100% Browser Private & Undo History",
        body: "All pixel pipelines run locally in your browser with 30-step Undo/Redo (Ctrl+Z), live RGB Histogram, split Before/After wipe, and watermark-free full-resolution export.",
      },
    ],
    faqs: [
      {
        q: "Does Photo Editor support layers, blend modes, and tone curves?",
        a: "Yes. You can add draggable Text, Shape, Arrow, and Image overlay layers with 11 blend modes (Multiply, Screen, Overlay, Soft Light, etc.), reorder or toggle visibility, and adjust draggable 5-point RGB/R/G/B Tone Curves.",
      },
      {
        q: "Are my photos uploaded to a server during editing?",
        a: "No. All pixel adjustments, curves, brush strokes, layers, and exports run locally inside your browser tab.",
      },
      {
        q: "Can I undo mistakes or compare against my original photo?",
        a: "Yes. Press Ctrl+Z / Ctrl+Shift+Z (or use the toolbar Undo/Redo buttons) for up to 30 history steps, and toggle the Split Before/After slider or hold Before at any time.",
      },
    ],
    commonProblems: [
      {
        problem: "Highlights clip to pure white after raising exposure or contrast",
        fix: "Watch the right edge of the live RGB Histogram and pull Highlights or Whites down slightly to recover detail.",
      },
      {
        problem: "Oversaturated skin tones after applying a bold film preset",
        fix: "Lower the Preset Strength slider or use Vibrance instead of Saturation to protect natural skin tones.",
      },
    ],
    guideDateModified: "2026-12-16",
  },

  "crop-image": {
    accepts: "PNG, JPG, WebP",
    outputs: "Cropped PNG, JPG, or WebP",
    processingMode: "browser",
    limitsSummary: "Runs 100% in your browser with freeform drag handles and locked aspect ratio presets.",
    intro:
      "Crop Image trims unwanted edges and frames photos to exact aspect ratios—including Free, 1:1 square, 4:3, 16:9, and 9:16—directly in your browser without downscaling the kept pixels.",
    howTo: [
      "Select or drag your PNG, JPG, or WebP photo into the crop workspace.",
      "Pick Free crop or a preset aspect ratio (1:1, 4:3, 16:9, or 9:16).",
      "Drag the crop frame and corner handles while checking the live pixel dimension readout.",
      "Apply the crop and download your trimmed image.",
    ],
    benefits: [
      {
        heading: "Preset Social & Video Ratios",
        body: "Lock framing to 1:1, 4:3, 16:9, or 9:16 for thumbnails, feeds, and stories.",
      },
      {
        heading: "Live Pixel Readout",
        body: "See exact output width and height in pixels as you drag the crop handles.",
      },
      {
        heading: "No Resampling Loss on Kept Area",
        body: "Cropping slices directly from the original pixel grid without stretching the remaining area.",
      },
      {
        heading: "100% Browser-Side",
        body: "Your image stays on your device from upload through download.",
      },
    ],
    faqs: [
      {
        q: "Does cropping reduce image sharpness?",
        a: "Cropping keeps the original pixels inside your selection untouched; however, cropping a tiny region will yield smaller pixel dimensions.",
      },
      {
        q: "Can I crop to an exact custom pixel size?",
        a: "Crop to the target aspect ratio first, then use Resize Image to set exact final pixel dimensions.",
      },
    ],
    commonProblems: [
      {
        problem: "Cropped image is smaller than a platform's minimum width",
        fix: "Watch the live pixel readout while dragging handles and avoid cropping tighter than the destination's minimum pixel requirement.",
      },
    ],
    guideDateModified: "2026-12-15",
  },

  "resize-image": {
    accepts: "PNG, JPG, WebP",
    outputs: "Resized PNG, JPG, or WebP",
    processingMode: "browser",
    limitsSummary: "Runs 100% in your browser; supports percentage scaling presets and custom pixel dimensions with aspect ratio lock.",
    intro:
      "Resize Image changes an image's pixel width and height or scales it by percentage directly in your browser while locking the aspect ratio to prevent stretching.",
    howTo: [
      "Upload a PNG, JPG, or WebP image into the workspace.",
      "Enter a target pixel width/height or pick a percentage scale preset (25%, 50%, 75%, or 100%).",
      "Keep aspect ratio lock enabled so proportions stay natural.",
      "Preview the new pixel dimensions and download your resized image.",
    ],
    benefits: [
      {
        heading: "Exact Pixel & Percentage Modes",
        body: "Match strict website, social, or portal pixel specs in one step.",
      },
      {
        heading: "Automatic Aspect Ratio Lock",
        body: "Updating width automatically calculates the proportional height to avoid distorted subjects.",
      },
      {
        heading: "Browser-Side Processing",
        body: "Resizing runs locally via HTML5 Canvas with no server upload.",
      },
      {
        heading: "Pairs Cleanly With Compression",
        body: "Resizing oversized camera photos down to display size is the fastest way to cut web page weight.",
      },
    ],
    faqs: [
      {
        q: "Should I resize before compressing for the web?",
        a: "Yes. Resize to the maximum display width you need first, then compress to get the smallest clean file.",
      },
      {
        q: "Does Resize Image upload my file to a server?",
        a: "No. Everything runs locally inside your browser.",
      },
    ],
    commonProblems: [
      {
        problem: "Image looks stretched or squished after resizing",
        fix: "Keep aspect ratio lock turned on; if you need a different ratio (like 16:9 from a 4:3 photo), crop first with Crop Image.",
      },
    ],
    guideDateModified: "2026-12-15",
  },

  "merge-pdf": {
    accepts: "PDF (up to 10 files per selection)",
    outputs: "Single merged PDF",
    processingMode: "browser",
    limitsSummary: "Up to 10 PDF files per selection, processed 100% in your browser via pdf-lib with page-order preview.",
    intro:
      "Merge PDF combines up to 10 PDF documents into a single ordered file directly in your browser using pdf-lib, letting you arrange document sequence before downloading.",
    howTo: [
      "Select or drag up to 10 PDF files into the merge workspace.",
      "Reorder files in the list so chapters, invoices, or appendices appear in the exact sequence you want.",
      "If any input PDF is password-protected, enter its password when prompted to unlock it locally.",
      "Click Merge and download your combined PDF document.",
    ],
    benefits: [
      {
        heading: "100% Client-Side Merging",
        body: "Contracts, statements, and IDs are combined locally in your browser via pdf-lib—never uploaded to a server.",
      },
      {
        heading: "Drag-and-Drop Sequence Control",
        body: "Reorder uploaded PDFs cleanly before generating the combined file.",
      },
      {
        heading: "Preserves Vector Text & Bookmarks",
        body: "Merges native PDF pages directly without rasterizing sharp text into blurry images.",
      },
      {
        heading: "Handles Password-Locked Inputs",
        body: "Unlock protected PDFs locally when you supply the password instead of failing silently.",
      },
    ],
    faqs: [
      {
        q: "How many PDFs can I merge at once?",
        a: "You can select up to 10 PDF files per batch. To combine more than 10 files, merge them in two batches and then merge the resulting PDFs.",
      },
      {
        q: "Are my PDFs uploaded to bg.tools servers?",
        a: "No. Merge PDF runs entirely inside your browser tab.",
      },
    ],
    commonProblems: [
      {
        problem: "A password-protected PDF blocks merging",
        fix: "Enter the document password when prompted in the workspace, or unlock it first with Unlock PDF.",
      },
      {
        problem: "Merged PDF file size is too large for email",
        fix: "Run the finished document through Compress PDF to reduce embedded image weight.",
      },
    ],
    guideDateModified: "2026-12-15",
  },

  "image-to-pdf": {
    accepts: "JPG, PNG, WebP (up to 10 files per selection)",
    outputs: "Multi-page PDF",
    processingMode: "browser",
    limitsSummary: "Up to 10 image files per selection, converted directly in your browser with page size, orientation, and margin controls.",
    intro:
      "Image to PDF packages JPG, PNG, and WebP photos or document scans into a clean, shareable multi-page PDF directly in your browser with page size, orientation, and margin settings.",
    howTo: [
      "Select or drag up to 10 JPG, PNG, or WebP images into the workspace.",
      "Arrange the image order and pick page size (A4, Letter, or Fit to Image), orientation, and margins.",
      "Review the page layout preview.",
      "Generate and download your multi-page PDF.",
    ],
    benefits: [
      {
        heading: "Browser-Side Conversion",
        body: "Photos and scanned IDs stay on your device and are assembled into PDF locally.",
      },
      {
        heading: "Print-Ready Page Controls",
        body: "Choose A4, US Letter, or Fit-to-Image sizing with custom margins and portrait/landscape orientation.",
      },
      {
        heading: "Easy Page Reordering",
        body: "Arrange multi-page scan sets in the right order before exporting.",
      },
      {
        heading: "No Watermark Added",
        body: "Export clean PDFs ready for applications, invoices, and email submissions.",
      },
    ],
    faqs: [
      {
        q: "How many images can I convert to PDF in one batch?",
        a: "Up to 10 images per selection in the browser workspace.",
      },
      {
        q: "What page size should I choose for phone photos of documents?",
        a: "Use A4 or US Letter with modest margins for printing, or Fit to Image if each photo has a different aspect ratio.",
      },
    ],
    commonProblems: [
      {
        problem: "Output PDF is very large when combining high-megapixel phone photos",
        fix: "Resize or compress large camera photos before converting, or run Compress PDF afterward.",
      },
    ],
    guideDateModified: "2026-12-15",
  },

  "convert-to-jpg": {
    accepts: "PNG, WebP, BMP, GIF",
    outputs: "JPG",
    processingMode: "browser",
    limitsSummary: "Runs 100% in your browser with adjustable JPG quality slider and background fill for transparent PNG/WebP inputs.",
    intro:
      "Convert to JPG turns PNG, WebP, BMP, and GIF images into widely compatible JPG files directly in your browser, letting you control compression quality and flatten transparent backgrounds cleanly.",
    howTo: [
      "Select or drag a PNG, WebP, BMP, or GIF image into the converter.",
      "Adjust the JPG quality slider (80%–90% for crisp photos, 70%–75% for smaller files).",
      "Check the preview—transparent regions are flattened onto a solid matte background since JPG does not support transparency.",
      "Download your converted JPG file.",
    ],
    benefits: [
      {
        heading: "Universal Compatibility",
        body: "Fix WebP or PNG uploads rejected by older CMSes, government portals, and print services.",
      },
      {
        heading: "Adjustable Quality Control",
        body: "Balance image sharpness against file size before downloading.",
      },
      {
        heading: "Clean Transparency Flattening",
        body: "Avoids unexpected black boxes by compositing transparent areas onto a clean background.",
      },
      {
        heading: "Browser-Side Execution",
        body: "Conversion runs locally in your browser without uploading files to bg.tools servers.",
      },
    ],
    faqs: [
      {
        q: "Why did my transparent background turn solid after converting to JPG?",
        a: "The JPG format does not support an alpha transparency channel. Keep PNG or WebP if you need transparency.",
      },
      {
        q: "Are converted files uploaded to a server?",
        a: "No. Format conversion runs directly in your browser.",
      },
    ],
    commonProblems: [
      {
        problem: "Sharp logos or text look fuzzy in JPG",
        fix: "Raise JPG quality to 90%+ or keep PNG for flat graphics and sharp typography.",
      },
    ],
    guideDateModified: "2026-12-15",
  },

  "pdf-to-word": {
    accepts: "PDF",
    outputs: "DOCX (Word document)",
    processingMode: "browser",
    limitsSummary: "Runs in your browser using pdfjs-dist text/layout extraction and OOXML DOCX generation; up to 10 PDF files per selection.",
    intro:
      "PDF to Word extracts text, paragraphs, and structure from PDF documents and builds an editable DOCX file directly in your browser for Microsoft Word, Google Docs, or LibreOffice.",
    howTo: [
      "Select or drag your PDF file into the workspace.",
      "Wait for the browser converter to parse text blocks and page structure via PDF.js.",
      "Download the generated DOCX file.",
      "Open the DOCX in Word or Google Docs to inspect spacing and edit freely.",
    ],
    benefits: [
      {
        heading: "Browser-Side Document Privacy",
        body: "Text extraction and DOCX assembly happen directly in your browser without sending confidential PDFs to a server.",
      },
      {
        heading: "Editable Standard DOCX Output",
        body: "Generates standard OOXML .docx files compatible with Microsoft Word, Google Docs, and LibreOffice.",
      },
      {
        heading: "Preserves Selectable Text Structure",
        body: "Extracts headings and paragraphs cleanly from digital PDFs without manual retyping.",
      },
      {
        heading: "No Watermark Added",
        body: "Download clean documents ready for immediate revision.",
      },
    ],
    faqs: [
      {
        q: "What happens if my PDF is a scanned image rather than selectable text?",
        a: "Image-only scans contain no embedded text layer. Run OCR PDF or Image to Text (OCR) first if you need editable text from a scan.",
      },
      {
        q: "Will complex multi-column magazine layouts stay pixel-identical?",
        a: "Standard reports, letters, and resumes convert cleanly; intricate multi-column designs or custom fonts may need minor spacing tweaks in Word.",
      },
    ],
    commonProblems: [
      {
        problem: "Downloaded DOCX appears empty or image-only",
        fix: "Check whether you can highlight text in the original PDF—if not, it is a scanned image PDF that requires OCR first.",
      },
    ],
    guideDateModified: "2026-12-15",
  },

  "sign-pdf": {
    accepts: "PDF",
    outputs: "Signed PDF",
    processingMode: "browser",
    limitsSummary: "Runs 100% in your browser via pdf-lib; draw, type, or upload a signature image and place it on any page.",
    intro:
      "Sign PDF lets you draw, type, or upload a signature image and place it onto any page of a PDF document directly in your browser—ideal for contracts, forms, and offer letters.",
    howTo: [
      "Upload the PDF document you need to sign into the browser workspace.",
      "Create your signature by drawing with mouse/touch, typing your name, or uploading a transparent signature image.",
      "Click the target page to place your signature, then drag and resize it cleanly onto the signature line.",
      "Apply the signature and download the signed PDF.",
    ],
    benefits: [
      {
        heading: "100% Local Browser Signing",
        body: "Contracts and legal forms never leave your device—signatures are embedded locally via pdf-lib.",
      },
      {
        heading: "Draw, Type, or Upload Signature",
        body: "Pick the fastest signature style for desktop mouse, trackpad, tablet stylus, or phone touchscreen.",
      },
      {
        heading: "Multi-Page Placement & Sizing",
        body: "Navigate across pages to add initials and final signatures at exact positions.",
      },
      {
        heading: "Clean Embedded PDF Output",
        body: "Exports a standard PDF readable in Adobe Acrobat, Chrome, Safari, and mobile viewers.",
      },
    ],
    faqs: [
      {
        q: "Is a visual signature the same as a certificate-based cryptographic signature?",
        a: "Sign PDF embeds a visual electronic signature directly onto the PDF pages. If a government portal requires a hardware DSC or PKI digital certificate, use a certificate-signing client.",
      },
      {
        q: "Are my signed contracts uploaded to bg.tools servers?",
        a: "No. Sign PDF processes your document locally in your browser.",
      },
    ],
    commonProblems: [
      {
        problem: "Uploaded paper signature photo has a gray background box",
        fix: "Run your signature photo through Remove Background first to get a crisp transparent PNG before placing it on the PDF.",
      },
    ],
    guideDateModified: "2026-12-15",
  },

  "heic-to-pdf": {
    accepts: "HEIC, HEIF (up to 10 files per selection)",
    outputs: "PDF",
    processingMode: "browser",
    limitsSummary: "Decodes Apple HEIC/HEIF photos locally in your browser via heic-to and builds a PDF via pdf-lib (up to 10 files per selection).",
    intro:
      "HEIC to PDF decodes iPhone and iPad HEIC/HEIF photos directly in your browser and converts them into universal PDF documents ready for Windows PCs, email attachments, and web upload forms.",
    howTo: [
      "Select or drag up to 10 HEIC or HEIF files from your phone or computer.",
      "Wait for the local HEIC decoder to render image previews in your browser.",
      "Choose page size, orientation, and margins, and arrange photo order if converting multiple shots.",
      "Export and download your standard PDF document.",
    ],
    benefits: [
      {
        heading: "Solves Windows & Portal HEIC Rejections",
        body: "Turns iPhone HEIC files into universal PDF documents that open on any OS or upload portal.",
      },
      {
        heading: "Browser-Side Decoding",
        body: "Uses the local heic-to decoder and pdf-lib so personal iPhone photos stay inside your browser tab.",
      },
      {
        heading: "Multi-Photo Document Assembly",
        body: "Combine up to 10 HEIC receipts, notes, or ID photos into one ordered PDF.",
      },
      {
        heading: "Layout & Margin Options",
        body: "Fit images to A4, Letter, or original photo dimensions before exporting.",
      },
    ],
    faqs: [
      {
        q: "Why won't many websites accept HEIC files directly?",
        a: "HEIC is Apple's High Efficiency Image Container; many non-Apple browsers, Windows tools, and form portals only accept PDF, JPG, or PNG.",
      },
      {
        q: "Are my iPhone HEIC photos uploaded to a server?",
        a: "No. Decoding and PDF generation happen locally inside your browser.",
      },
    ],
    commonProblems: [
      {
        problem: "HEIC decoding takes a few seconds on very large 48 MP ProRAW/HEIF shots",
        fix: "Convert a few large HEIC photos at a time so browser memory stays responsive.",
      },
    ],
    guideDateModified: "2026-12-15",
  },
};
