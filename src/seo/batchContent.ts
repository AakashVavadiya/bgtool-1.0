import { SITE_FACTS } from "@/config/siteFacts";
import type { ToolSeoFaq, ToolSeoStep, ToolSeoUseCase } from "./toolSeo";

export interface ToolRichContentOverride {
  howToHeading?: string | undefined;
  intro: string;
  steps: ToolSeoStep[];
  whyUse: [string, string, string];
  useCases: ToolSeoUseCase[];
  faq: ToolSeoFaq[];
  /** Optional legal/ethical usage note rendered below the intro */
  rightsNote?: string | undefined;
  /** Optional pricing CTA shown ONLY on tools that consume server/AI tokens */
  pricingCta?: {
    heading: string;
    body: string;
    ctaLabel: string;
  } | undefined;
  status: "draft" | "approved";
}

/**
 * Phase 4 Batched Content Rewrites.
 * Every factual claim (limits, resolution, processing location, free tier, prices) reads directly from SITE_FACTS.
 * Entries stay status: "draft" until explicitly approved by the owner.
 */
export const BATCH_TOOL_CONTENT: Record<string, ToolRichContentOverride> = {
  // === BATCH 1, ROUND 1 (APPROVED) ===
  "remove-background": {
    status: "approved",
    howToHeading: "How to Remove a Background From an Image",
    intro:
      `When you need to remove background from image files without spending twenty minutes tracing paths by hand, bg.tools isolates people, products, and logos in one pass. Upload a PNG, JPG, or WebP file up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel}, inspect fine hair and glass edges on a transparency checkerboard, refine stray pixels with the erase and restore brush, and download a full-resolution transparent PNG with no watermark.`,
    steps: [
      {
        title: "Upload Your Source Photo",
        text: `Drop or select a single PNG, JPG, or WebP image (up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel}) into the workspace above. Clear subject-to-background contrast produces the cleanest first pass.`,
      },
      {
        title: "Run Neural Edge Matting",
        text: "Your photo travels over HTTPS to bg.tools CPU workers, where segmentation detects the primary subject and builds a soft alpha mask around hair strands, fur, shadows, and translucent edges in volatile server RAM.",
      },
      {
        title: "Refine Edges or Swap Backdrop",
        text: "Compare the cutout against the original photo, zoom into tricky edges with the Cutout Brush Editor to erase leftovers or restore missed details, or drop your subject onto white, a brand color, or a gradient.",
      },
      {
        title: "Download Transparent PNG",
        text: "Export your finished cutout at your original uploaded resolution as a transparent PNG with zero watermarks. The temporary copy in server memory is discarded immediately after your result returns.",
      },
    ],
    whyUse: [
      `Original resolution without paywall downgrades: both free and paid users export at the uploaded pixel dimensions up to ${SITE_FACTS.maxResolutionLabel} and ${SITE_FACTS.maxFileSizeLabel}, with no watermarks stamped onto finished PNGs.`,
      `Ephemeral server-RAM handling: images upload over encrypted HTTPS, process in volatile server memory, and are discarded right after returning your download—never saved to a gallery or used to train AI models.`,
      `Flexible free allowance and transparent pricing: try ${SITE_FACTS.guestFreeUsesPerDay} guest uses per day without creating an account, or sign in for ${SITE_FACTS.signedInDailyBronzeTokens} free daily Bronze Tokens before upgrading only if you need higher volume.`,
    ],
    useCases: [
      {
        title: "E-Commerce Product Cutouts",
        text: "Prepare clean white or transparent product listings for Amazon, Shopify, Flipkart, and Meesho catalogs. Keep crisp packaging corners and handle subtle reflections on bottles, cosmetics, and footwear before exporting at full resolution.",
      },
      {
        title: "Hair, Portraits & LinkedIn Headshots",
        text: "Remove busy office or outdoor backgrounds from portraits while preserving curly hair, stray strands, and eyeglasses frames. Place the isolated portrait on a neutral gray, soft gradient, or solid brand color in seconds.",
      },
      {
        title: "Make PNG Transparent for Logos & Stickers",
        text: "Strip solid white or colored boxes behind scanned signatures, brand marks, and merchandise artwork so they sit cleanly over dark websites, pitch decks, YouTube thumbnails, and print-on-demand apparel mockups.",
      },
      {
        title: "Real Estate, Vehicles & Social Creatives",
        text: "Cut out cars, furniture pieces, or presenter cutouts for promotional banners and social posts without firing up desktop Photoshop layers. Fine-tune wheel wells or tight inner gaps directly with the manual brush editor.",
      },
    ],
    faq: [
      {
        q: "Can I remove a background without losing fine hair or fur detail?",
        a: "Yes. The matting pass computes soft alpha transparency along subject edges rather than a hard binary cut, which keeps curly hair, pet fur, and wispy outlines natural. For complex lighting where background tones match hair color, open the built-in Cutout Brush Editor to restore or erase edge pixels manually before saving.",
      },
      {
        q: "Is the background remover free, and do I need an account?",
        a: `You can try up to ${SITE_FACTS.guestFreeUsesPerDay} free guest uses per day without signing in. Creating a free account unlocks ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens that refresh every day. All exports on both free and paid tiers download at your original resolution with no watermark.`,
      },
      {
        q: "Where is my photo processed and how long is it kept?",
        a: "Background removal runs on bg.tools server CPU workers. Your image uploads over HTTPS, is decoded and processed strictly in temporary server memory (RAM), and is discarded immediately after the transparent PNG is returned. Nothing is saved to disk, archived in a gallery, or used for AI training.",
      },
      {
        q: "What file formats, maximum size, and resolution are supported?",
        a: `You can upload PNG, JPG, and WebP files up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel}. Each web job processes one image at a time and exports a transparent PNG (or styled backdrop image) at the same dimensions you uploaded.`,
      },
      {
        q: "Does the background remover work on iPhone and Android?",
        a: "Yes. Because bg.tools runs inside standard mobile browsers like Safari and Chrome, you can pick a photo straight from your camera roll, inspect the cutout, and save the transparent PNG to your device without installing a native app.",
      },
      {
        q: "What if an area of my subject gets erased by mistake?",
        a: "Click the Cutout Brush Editor button after the automatic pass finishes. Switch to the Restore brush to paint missing edges back in, or use the Erase brush to remove small background fragments between arms, handles, or foliage.",
      },
    ],
    pricingCta: {
      heading: "Processing catalogs or daily team shoots?",
      body: `Start with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens on a free account. Upgrade to Silver monthly plans (Lite ${SITE_FACTS.currencySymbol}${SITE_FACTS.plans.lite.monthlyPrice}, Medium ${SITE_FACTS.currencySymbol}${SITE_FACTS.plans.medium.monthlyPrice}, Pro ${SITE_FACTS.currencySymbol}${SITE_FACTS.plans.pro.monthlyPrice.toLocaleString("en-IN")}) or permanent Gold Token packs starting at ${SITE_FACTS.currencySymbol}${SITE_FACTS.minGoldPackPriceInr} for ${SITE_FACTS.minGoldPackCredits} Gold Tokens.`,
      ctaLabel: "View Pricing & Token Packs",
    },
  },

  "upscale-image": {
    status: "approved",
    howToHeading: "How to Upscale an Image Online",
    intro:
      `When a small logo, old portrait, or cropped screenshot turns blurry the moment you stretch it, this browser-based AI image upscaler enlarges your picture cleanly by 2× (200%) or 4× (400%) directly on your device. Preview the exact output pixel dimensions before exporting, tune detail enhancement and denoising locally in your tab, and save a crisp PNG or JPG with zero watermarks.`,
    steps: [
      {
        title: "Open Your Low-Resolution Image",
        text: `Launch the workspace above and drop a PNG, JPG, or WebP file up to ${SITE_FACTS.maxFileSizeLabel}. The toolbar reads your original width and height immediately so you can plan the final print or web size.`,
      },
      {
        title: "Choose 2× or 4× Upscale Multiplier",
        text: "Select either the 2× (200%) or 4× (400%) scale button and verify the live pixel readout shown beside the control—for example, enlarging a 1000×1000 px graphic to 2000×2000 px or 4000×4000 px.",
      },
      {
        title: "Select Mode & Inspect Preview",
        text: "Pick Balanced Super-HD, Photo & Portrait, Anime & Digital Art, or Text & Documents, then tune detail enhancement and denoise sliders locally in your tab. Inspect zoomed regions side by side to confirm text, product labels, and facial contours look clean without halo artifacts.",
      },
      {
        title: "Export Upscaled PNG or JPG",
        text: "Save your enlarged image locally as a PNG for crisp logos and UI screenshots or as a JPG for compact photographic sharing—with no watermarks added to your file.",
      },
    ],
    whyUse: [
      "Private local browser execution: image upscaling runs inside your browser tab using client-side Canvas resampling and sharpening, so personal photos and unreleased product artwork never leave your device.",
      "Predictable 2× and 4× pixel math: see the exact output width and height before you export, making it easy to hit marketplace minimums or poster print requirements without trial and error.",
      `No watermark and practical limits: upscale PNG, JPG, and WebP assets up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Upscale Image Online for E-Commerce Zoom",
        text: "Many marketplaces require product photos of at least 1000–2000 px on the longest side to unlock hover zoom. Enlarge supplier thumbnails by 2× or 4× locally before uploading to your store catalog.",
      },
      {
        title: "Enlarge Image for Print & Flyers",
        text: "Prepare small portraits, event posters, and menu graphics for 300 DPI desktop printing by increasing pixel dimensions cleanly without jagged pixel stair-stepping.",
      },
      {
        title: "Increase Image Resolution for Presentations",
        text: "Prevent logos, charts, and cropped app screenshots from looking fuzzy on widescreen projectors or high-DPI retina monitors by scaling them up cleanly before inserting into PowerPoint or Google Slides.",
      },
      {
        title: "Restore Legacy Digital Camera & Chat Photos",
        text: "Photos forwarded through messaging apps often arrive shrunk to 800 px wide. Scale treasured family snapshots or reference shots back up to display cleanly in albums and desktop wallpapers.",
      },
    ],
    faq: [
      {
        q: "Does the image upscaler run in my browser or upload my photos to a server?",
        a: "It runs directly in your browser using client-side Canvas resampling and sharpening. Because your image is processed locally inside your tab, your file stays on your device without being uploaded to remote storage.",
      },
      {
        q: "Which upscale multipliers and file formats are supported?",
        a: `You can enlarge PNG, JPG, and WebP files (up to ${SITE_FACTS.maxFileSizeLabel}) using either the 2× (200%) or 4× (400%) multiplier. Output downloads cleanly as PNG or JPG at the exact multiplied pixel dimensions.`,
      },
      {
        q: "Will 4× upscaling invent fine details that were never in a tiny thumbnail?",
        a: "No upscaler can genuinely recover text or facial details that do not exist in a severely compressed 100 px thumbnail. Browser upscaling delivers the sharpest results on clean source files between 400 px and 2000 px where edges and textures are still visible.",
      },
      {
        q: "Is image upscaling free and watermark-free?",
        a: `Yes. Exported files never carry a watermark. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses per day without logging in, and signing in gives ${SITE_FACTS.signedInDailyBronzeTokens} free daily Bronze Tokens across bg.tools.`,
      },
      {
        q: "Should I export my upscaled image as PNG or JPG?",
        a: "Choose PNG for logos, typography, UI screenshots, and line art where sharp edges matter most. Choose JPG for full-bleed photographs where you want a smaller file size for web upload or email.",
      },
    ],
  },

  "remove-watermark": {
    status: "approved",
    howToHeading: "How to Remove a Watermark From an Image You Own",
    rightsNote:
      "Authorized use only: use this tool strictly on images you own, created yourself, or have explicit legal permission to edit (such as your own camera date stamps, draft proofs, or personal AI exports). Do not remove copyright marks from third-party stock photos or work you do not have rights to use.",
    intro:
      `Clean up unwanted camera date stamps, draft labels, or corner badges on images you own when you remove watermark from image files on bg.tools. Choose between automatic scan, corner stamp cleanup, or reverse alpha blending for semi-transparent badges, adjust detection sensitivity live, and download a clean PNG or JPG up to ${SITE_FACTS.maxFileSizeLabel} with no added watermark.`,
    steps: [
      {
        title: "Upload an Image You Own",
        text: `Drop a PNG, JPG, or WebP photo (up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel}) that you own or have permission to edit into the workspace above.`,
      },
      {
        title: "Pick the Matching Cleanup Mode",
        text: "Select Full Auto Scan for general overlay detection, Corner Logos & Stamps for camera timestamps and corner badges, or Reverse Alpha Blending for semi-transparent corner marks.",
      },
      {
        title: "Tune Sensitivity & Detail Preservation",
        text: "Adjust the detection sensitivity slider, alpha gain, and detail-preservation option while checking the live preview so surrounding textures stay natural without smudging.",
      },
      {
        title: "Download Your Cleaned Image",
        text: "Compare the before and after preview closely, then export your restored image as PNG or JPG with zero watermarks added by bg.tools.",
      },
    ],
    whyUse: [
      "Browser-first hybrid processing: reverse alpha blending and local inpainting run right in your browser tab; if a server-assisted cleanup mode is invoked, the image travels over HTTPS to temporary server RAM and is discarded immediately.",
      "Purpose-built cleanup modes: instead of a single uniform blur pass, switch between corner stamp removal, reverse alpha restoration for semi-transparent badges, and detail-preserving inpainting.",
      `Transparent free allowance and resolution limits: clean PNG, JPG, and WebP files up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with a free account.`,
    ],
    useCases: [
      {
        title: "Erase Camera Date Stamps & Timestamps",
        text: "Old digital cameras and mobile camera apps often burn bright orange dates into the bottom-right corner of personal family photos. Clean those timestamps cleanly while preserving surrounding grass, fabric, or floor texture.",
      },
      {
        title: "Clean Your Own Draft Proof Overlays",
        text: "When you accidentally misplace the unwatermarked master of your own design mockup or client proof, remove your own DRAFT text label cleanly without re-rendering the entire scene.",
      },
      {
        title: "Remove Text From Image Banners You Created",
        text: "Reuse your own seasonal social banners or presentation slides by clearing outdated sale dates, version numbers, or corner tags before adding updated typography.",
      },
      {
        title: "Clean Corner Badges on Personal Exports",
        text: "Restore clean corners on personal screenshots or self-created artwork using Reverse Alpha Blending and fine-tuned sensitivity controls before printing or publishing.",
      },
    ],
    faq: [
      {
        q: "Is it legal to remove a watermark from an image?",
        a: "Only when you own the copyright to the image or hold explicit permission from the rights holder—for example, cleaning date stamps on your own camera photos or removing your own draft overlays. Removing copyright marks from stock photography or another creator's work without permission can violate copyright law.",
      },
      {
        q: "How is my image processed when using Remove Watermark?",
        a: "Remove Watermark uses a browser-first hybrid pipeline. Reverse alpha blending and local inpainting run directly inside your browser tab; when a server-assisted cleanup mode runs via bg.tools CPU workers, the file uploads over HTTPS into volatile server memory (RAM) and is discarded immediately after returning your result.",
      },
      {
        q: "Which file formats and sizes are supported?",
        a: `You can upload PNG, JPG, and WebP images up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel}, and download the cleaned output as PNG or JPG with no watermark added.`,
      },
      {
        q: "Why did an automatic pass leave a faint trace on textured backgrounds?",
        a: "Complex textures like brick, foliage, or patterned fabric are harder to reconstruct automatically than flat skies or studio walls. Try switching to Corner Logos & Stamps, raising or lowering the sensitivity slider slightly, and keeping Detail Preservation enabled.",
      },
      {
        q: "Is Remove Watermark free to try?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses per day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens. Paid Silver subscriptions and permanent Gold Token packs are available on the pricing page for higher volume.`,
      },
    ],
    pricingCta: {
      heading: "Need higher daily volume for studio cleanup?",
      body: `Free guests get ${SITE_FACTS.guestFreeUsesPerDay} uses/day and signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens. Monthly Silver plans start at ${SITE_FACTS.currencySymbol}${SITE_FACTS.plans.lite.monthlyPrice} (${SITE_FACTS.plans.lite.monthlyCredits} tokens) and permanent Gold Token packs start at ${SITE_FACTS.currencySymbol}${SITE_FACTS.minGoldPackPriceInr}.`,
      ctaLabel: "See Plans & Token Packs",
    },
  },

  // === BATCH 1, ROUND 2 (APPROVED AFTER FACT AUDIT) ===
  "compress-image": {
    status: "approved",
    howToHeading: "How to Compress an Image Online",
    intro:
      `Heavy smartphone shots and unoptimized PNG assets slow down web pages and bounce off strict upload forms. When you compress image online with bg.tools, everything runs locally inside your browser tab—switch between a 5%–98% quality slider or an exact target KB/MB size limit, inspect byte savings before downloading, and export lighter JPG, PNG, or WebP files up to ${SITE_FACTS.maxFileSizeLabel} with no watermarks.`,
    steps: [
      {
        title: "Add Your JPG, PNG, or WebP File",
        text: `Drop an image up to ${SITE_FACTS.maxFileSizeLabel} into the compressor above. The workspace reads its original byte size and dimensions locally without uploading the file.`,
      },
      {
        title: "Choose Quality Slider or Target File Size",
        text: "Stay in Quality mode to drag the 5%–98% slider (High Fidelity, Balanced Size, or Max Savings), or switch to Size mode to enter a strict KB or MB ceiling using smart target presets.",
      },
      {
        title: "Compare Visual Clarity & Byte Savings",
        text: "Run compression in your tab and check the side-by-side preview and exact file-size reduction percentage to verify fine text, skin tones, and product edges stay sharp.",
      },
      {
        title: "Save Your Optimized Image",
        text: "Download your compressed JPG, PNG, or WebP file directly to your device—watermark-free and ready for web uploads, emails, or portal forms.",
      },
    ],
    whyUse: [
      "Two precision compression modes: control visual balance directly with the 5%–98% quality seekbar, or let Target Size mode hit strict government, exam, or job-portal KB caps automatically.",
      "Local in-browser compression: your personal documents, ID scans, and draft marketing visuals stay inside your browser tab without traveling to external cloud storage.",
      `Generous file limit and free daily allowance: optimize images up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Reduce Photo Size in KB for Application Portals",
        text: "Passport applications, university admissions, and government portals frequently reject photos above 50 KB, 100 KB, or 200 KB. Enter the exact KB limit in Size mode so your upload passes on the first try.",
      },
      {
        title: "Compress JPG & WebP for Faster Core Web Vitals",
        text: "Hero banners and blog illustrations are the most common cause of slow LCP scores. Shrink multi-megabyte exports down to lean web-ready weights before publishing to WordPress, Shopify, or custom sites.",
      },
      {
        title: "Shrink PNG Screenshots for Email & Docs",
        text: "High-DPI Retina screenshots often weigh 3–8 MB each and bloat pitch decks or support tickets. Compress them locally before attaching to emails, Slack threads, or Notion pages.",
      },
      {
        title: "Optimize Product Galleries for Mobile Shoppers",
        text: "Keep crisp product edges while cutting mobile page weight across catalog photos so storefront pages load quickly on 4G connections.",
      },
    ],
    faq: [
      {
        q: "Does image compression upload my files to a remote server?",
        a: "No. Image compression runs locally in your browser using client-side Canvas encoding. Your original and compressed files remain on your device throughout the entire workflow.",
      },
      {
        q: "Can I compress a photo to an exact KB size like 100 KB or 200 KB?",
        a: "Yes. Switch from Quality mode to Target Size mode, type your target KB or MB value (or tap one of the smart preset buttons below your original file size), and the encoder iterates locally to meet your target cap.",
      },
      {
        q: "Which image formats and maximum file size are supported?",
        a: `You can upload JPG, PNG, and WebP files up to ${SITE_FACTS.maxFileSizeLabel} and export compressed JPG, PNG, or WebP files with no watermarks added.`,
      },
      {
        q: "What quality percentage should I pick for web photos?",
        a: "For most photographs, 75%–85% (Balanced Size to High Fidelity) removes substantial file weight while keeping edges, skin tones, and textures clean. Drop closer to 50%–65% only when hitting tight portal KB limits.",
      },
      {
        q: "Is the image compressor free to use?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses per day without logging in, and signing in gives ${SITE_FACTS.signedInDailyBronzeTokens} free daily Bronze Tokens across bg.tools with no watermarks on downloads.`,
      },
    ],
  },

  "resize-image": {
    status: "approved",
    howToHeading: "How to Resize an Image Online",
    intro:
      `Whether you need an exact 1080×1080 Instagram square, a 1200×630 social share card, or a smaller width for an email header, resize image online locally in your browser with bg.tools. Type exact pixel dimensions or apply percentage presets with Aspect Ratio Lock enabled, choose between Same Quality and Quality Improvement modes, verify the live Output Size Summary, and save PNG, JPG, or WebP files up to ${SITE_FACTS.maxFileSizeLabel}.`,
    steps: [
      {
        title: "Load Your Source Image",
        text: `Drop a PNG, JPG, or WebP image up to ${SITE_FACTS.maxFileSizeLabel} into the workspace. Original pixel dimensions and file size appear immediately inside the Output Size Summary card.`,
      },
      {
        title: "Enter Exact Pixels or Scale Percentage",
        text: "Type your target width or height in pixels, or tap a percentage preset. Keep Maintain Aspect Ratio checked to prevent stretched portraits or squished product packaging.",
      },
      {
        title: "Pick Same Quality or Quality Improvement",
        text: "Select Same Quality to keep the file compact and lightweight, or choose Quality Improvement to apply multi-step HD sharpening when you need extra edge crispness.",
      },
      {
        title: "Review Output Summary & Download",
        text: "Confirm the predicted output dimensions and estimated file weight, run the local resize, and save your resized PNG, JPG, or WebP directly from your browser.",
      },
    ],
    whyUse: [
      "Exact pixel control with distortion protection: lock aspect ratios automatically while typing width or height, or unlock proportions only when you intentionally need custom dimensions.",
      "Two dedicated resampling modes: keep file sizes lean with Same Quality, or enable multi-step sharpening with Quality Improvement directly in your browser tab.",
      `Private client-side processing and clear limits: resize PNG, JPG, and WebP files up to ${SITE_FACTS.maxFileSizeLabel} on your device with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Resize Image for Instagram, LinkedIn & YouTube",
        text: "Scale high-megapixel DSLR exports cleanly down to 1080×1080, 1080×1350, 1280×720, or 1584×396 pixels so social platforms do not aggressively re-compress your artwork.",
      },
      {
        title: "Standardize Storefront Product Thumbnails",
        text: "Match uniform pixel widths across every SKU photo in your Shopify, WooCommerce, or Amazon catalog so product grids align evenly without layout shift.",
      },
      {
        title: "Fit Email Newsletter & CMS Width Limits",
        text: "Downsize 4000 px camera photos to 800 px or 1200 px wide before dropping them into Mailchimp newsletters, Substack posts, or CMS blog templates.",
      },
      {
        title: "Meet Strict Exam, Visa & HR Upload Dimensions",
        text: "Hit exact width-by-height pixel requirements for passport portals, ID badges, and corporate HR directories in seconds without installing desktop image editors.",
      },
    ],
    faq: [
      {
        q: "Does resizing happen in my browser or on a server?",
        a: "Resizing runs completely inside your browser tab using local Canvas resampling. Your image never uploads to remote storage.",
      },
      {
        q: "How do I resize a photo without stretching or distorting it?",
        a: "Leave Maintain Aspect Ratio enabled before typing a new width or height. Updating one dimension calculates the matching side automatically so faces and logos stay proportional.",
      },
      {
        q: "What is the difference between Same Quality and Quality Improvement?",
        a: "Same Quality resizes cleanly while keeping the exported file size compact. Quality Improvement runs multi-step HD sharpening at higher output bitrate to emphasize fine contours, which typically produces a larger file.",
      },
      {
        q: "Which formats and file sizes can I resize?",
        a: `You can resize PNG, JPG, and WebP images up to ${SITE_FACTS.maxFileSizeLabel} and download the resized file in your chosen web format with no watermark.`,
      },
      {
        q: "Is the online image resizer free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses per day without signing in, and signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens refreshed every day.`,
      },
    ],
  },

  "crop-image": {
    status: "approved",
    howToHeading: "How to Crop an Image Online",
    intro:
      `Trim distracting edges, reframe off-center subjects, or cut photos into exact social ratios when you crop image online directly in your browser. Drag corner and edge handles right over the preview canvas, lock to Free, 1:1, 4:3, 16:9, or 9:16 aspect ratios while reading live pixel dimensions, and download your cropped PNG, JPG, or WebP up to ${SITE_FACTS.maxFileSizeLabel} with zero watermarks.`,
    steps: [
      {
        title: "Open Your Photo in the Crop Workspace",
        text: `Drop a PNG, JPG, or WebP picture (up to ${SITE_FACTS.maxFileSizeLabel}) into the drop zone above. It opens locally in your tab with an interactive crop frame overlaid.`,
      },
      {
        title: "Choose an Aspect Ratio Preset or Freeform",
        text: "Click Free for custom cuts, or lock proportions to 1:1 (square avatars and Instagram), 4:3 (slides), 16:9 (YouTube thumbnails), or 9:16 (Reels, TikTok, and Shorts).",
      },
      {
        title: "Drag Crop Handles & Verify Pixel Size",
        text: "Move the crop box and pull any corner or edge handle directly on the preview while watching the live Crop Selection pixel readout update in real time.",
      },
      {
        title: "Apply Crop & Download",
        text: "Click process to cut the selected region cleanly in your browser and save your cropped PNG, JPG, or WebP with no watermarks added.",
      },
    ],
    whyUse: [
      "Direct on-canvas framing with live pixel readout: see exact cropped width × height dimensions as you drag handles so you never guess whether a thumbnail meets minimum pixel thresholds.",
      "Built-in social & widescreen presets: jump immediately between Free, 1:1, 4:3, 16:9, and 9:16 ratios without manually calculating aspect math.",
      `100% browser-side privacy and clear limits: crop PNG, JPG, and WebP images up to ${SITE_FACTS.maxFileSizeLabel} locally on your device with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens on a free account.`,
    ],
    useCases: [
      {
        title: "Crop to 1:1 for Profile Pictures & Avatars",
        text: "Center headshots and brand marks cleanly into a crisp 1:1 square for LinkedIn, GitHub, WhatsApp, X, and Slack profiles without awkward auto-cropping.",
      },
      {
        title: "Crop to 16:9 for YouTube Thumbnails & Slides",
        text: "Reframe vertical or 4:3 camera shots into widescreen 16:9 frames that fill video players, blog hero cards, and presentation decks cleanly.",
      },
      {
        title: "Cut 9:16 Vertical Frames for Reels & Stories",
        text: "Turn landscape event photos and horizontal product shots into full-height 9:16 vertical creatives for Instagram Stories, YouTube Shorts, and mobile ads.",
      },
      {
        title: "Trim Screenshots, Receipts & White Margins",
        text: "Use Free aspect mode to clip away browser chrome, desktop taskbars, or blank margins around scanned documents before attaching them to reports.",
      },
    ],
    faq: [
      {
        q: "Which aspect ratio presets are included in Crop Image?",
        a: "The crop toolbar includes five quick presets: Free (unconstrained), 1:1 (square), 4:3 (standard), 16:9 (widescreen), and 9:16 (vertical mobile). You can drag any corner or edge handle directly on the preview image.",
      },
      {
        q: "Does cropping reduce the resolution of the area I keep?",
        a: "Cropping removes pixels outside your selection box without rescaling the pixels inside it, so the retained area keeps its original pixel sharpness.",
      },
      {
        q: "Are my photos uploaded to a server when I crop them?",
        a: "No. Cropping runs strictly inside your browser tab on your device—your photos never leave your computer or phone.",
      },
      {
        q: "What file formats and maximum upload size are supported?",
        a: `You can crop PNG, JPG, and WebP images up to ${SITE_FACTS.maxFileSizeLabel} and export without any watermark.`,
      },
      {
        q: "Can I crop photos on mobile browsers?",
        a: "Yes. Touch-drag the crop frame directly inside Safari or Chrome on iPhone and Android to reframe photos straight from your gallery.",
      },
    ],
  },

  "convert-to-jpg": {
    status: "approved",
    howToHeading: "How to Convert an Image to JPG",
    intro:
      `When a form, printer, or legacy CMS refuses modern WebP, AVIF, or heavy transparent PNG uploads, convert to jpg locally in seconds with bg.tools. Drop a PNG, WebP, GIF, BMP, or AVIF image up to ${SITE_FACTS.maxFileSizeLabel} right into your browser—transparent areas automatically receive a clean solid white backdrop so cutouts never turn black, and your full-quality .jpg downloads with zero watermarks.`,
    steps: [
      {
        title: "Select Your PNG, WebP, GIF, BMP, or AVIF",
        text: `Drop or browse any supported image up to ${SITE_FACTS.maxFileSizeLabel}. Your file decodes locally in your browser without uploading to external storage.`,
      },
      {
        title: "Automatic White Fill for Transparent Pixels",
        text: "Because the JPEG format does not support transparency, bg.tools automatically paints a clean solid white (#FFFFFF) canvas beneath transparent PNG or WebP layers so edges stay crisp rather than turning black.",
      },
      {
        title: "Encode Full-Quality JPEG Locally",
        text: "Run conversion in your tab to encode a universally compatible .jpg file at your image's full pixel dimensions without stripping clarity unnecessarily.",
      },
      {
        title: "Download Your Compatible .JPG File",
        text: "Save the converted .jpg straight to your device—ready for government portals, print labs, email clients, and older CMS uploaders.",
      },
    ],
    whyUse: [
      "Clean transparent-to-white handling: transparent PNG and WebP cutouts are automatically flattened onto solid white (#FFFFFF) instead of producing ugly black boxes.",
      "Broad modern format intake in-browser: convert PNG, WebP, AVIF, GIF, and BMP files directly inside your tab with zero server uploads.",
      `No watermarks and clear daily access: convert images up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "PNG to JPG for Smaller Uploads & Portals",
        text: "Turn multi-megabyte lossless PNG exports and screenshots into lightweight .jpg files accepted by virtually every HR portal, university form, and email attachment limit.",
      },
      {
        title: "WebP to JPG & AVIF to JPG Compatibility",
        text: "Images saved from modern websites often download as .webp or .avif files that older desktop apps, PowerPoint versions, and print kiosks refuse to open. Convert them cleanly to standard JPEG in one click.",
      },
      {
        title: "Flatten Transparent Cutouts Onto White",
        text: "Quickly convert a transparent product PNG into a clean white-background JPEG ready for marketplace guidelines that disallow alpha channels.",
      },
      {
        title: "BMP & Static GIF to JPG Conversion",
        text: "Shrink uncompressed Windows BMP scans or turn static GIF graphics into compact, universally readable JPEG photographs.",
      },
    ],
    faq: [
      {
        q: "What happens to transparent areas when I convert PNG or WebP to JPG?",
        a: "JPEG does not support transparent pixels. bg.tools automatically fills transparent regions with clean solid white (#FFFFFF) before encoding so product cutouts and logos never show black artifacts.",
      },
      {
        q: "Which input formats can I convert to JPG?",
        a: `You can convert PNG, WebP, GIF, BMP, and AVIF files up to ${SITE_FACTS.maxFileSizeLabel} into standard .jpg files directly in your browser. If you need to convert from JPG into PNG, WebP, AVIF, GIF, BMP, or TIFF instead, use our Convert From JPG tool.`,
      },
      {
        q: "Are my images uploaded to a server during conversion?",
        a: "No. Conversion runs completely inside your browser tab via local Canvas decoding and JPEG encoding, so private files never leave your device.",
      },
      {
        q: "Will converting to JPG shrink my file size?",
        a: "Almost always, especially when converting large PNG or uncompressed BMP images into JPEG. If you also need to hit a strict target KB limit, open the output in our Compress Image tool afterward.",
      },
      {
        q: "Is Convert to JPG free and watermark-free?",
        a: `Yes. Converted .jpg files never include watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "image-to-text-ocr": {
    status: "approved",
    howToHeading: "How to Extract Text From an Image (OCR)",
    intro:
      `Stop retyping printed invoices, book pages, or mobile screenshots by hand. This hybrid image to text converter runs optical character recognition across 79 built-in languages—including English, Hindi, Gujarati, Spanish, French, German, and Chinese—plus detects embedded QR codes and barcodes. Upload PNG, JPG, or WebP files up to ${SITE_FACTS.maxFileSizeLabel}, copy clean editable text in one click, or save a TXT file.`,
    steps: [
      {
        title: "Upload a Clear Photo or Screenshot",
        text: `Drop a PNG, JPG, or WebP image (up to ${SITE_FACTS.maxFileSizeLabel}) into the OCR workspace. Sharp, evenly lit, upright text produces the highest recognition accuracy.`,
      },
      {
        title: "Choose Your OCR Language (79 Supported)",
        text: "Keep English selected or open the language selector to pick from 79 languages—including Hindi, Gujarati, Spanish, French, German, and Chinese—or enter a custom Tesseract language code.",
      },
      {
        title: "Run Hybrid OCR & Code Detection",
        text: "The OCR pipeline scans embedded QR codes and barcodes locally, then runs Tesseract.js in your browser tab (or optional /api/ocr server RAM pass when available) to extract printed text cleanly.",
      },
      {
        title: "Copy Extracted Text or Download TXT",
        text: "Review the extracted text directly in the output panel, switch formatting as needed, copy everything to your clipboard in one click, or export a clean .txt file.",
      },
    ],
    whyUse: [
      "79 built-in OCR languages plus custom Tesseract support: extract text from English documents as well as Indian and global scripts like Hindi, Gujarati, Spanish, French, German, and Chinese.",
      "Hybrid privacy architecture: runs client-side Tesseract.js in your browser tab, and when an optional /api/ocr server RAM pass is used, files travel over HTTPS into volatile memory and are discarded immediately.",
      `Combined text, barcode, and QR reading: capture printed copy and embedded code payloads from PNG, JPG, or WebP files up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Screenshot to Text for Code, Notes & Slides",
        text: "Pull selectable paragraphs, error messages, and lecture bullet points out of non-selectable PNG or JPG screenshots without manual transcription.",
      },
      {
        title: "Extract Text From Receipts, Bills & Invoices",
        text: "Digitize vendor names, line totals, and invoice numbers from paper receipts and shipping labels straight into spreadsheets or accounting tools.",
      },
      {
        title: "Multi-Language Printed Documents & Books",
        text: "Scan printed Hindi, Gujarati, European, or Chinese pages by matching the exact OCR language pack before running recognition.",
      },
      {
        title: "Read Embedded QR Codes & Barcodes Together",
        text: "Capture product label text alongside QR URLs or serial barcodes in one pass, formatted cleanly as plain text, structured output, or JSON.",
      },
    ],
    faq: [
      {
        q: "How many languages does the image to text converter support?",
        a: "The built-in language selector includes 79 languages—such as English, Hindi, Gujarati, Spanish, French, German, Simplified Chinese, and Traditional Chinese—plus support for entering custom Tesseract language strings.",
      },
      {
        q: "Where does OCR processing happen and is my document stored?",
        a: "Image to Text OCR uses a hybrid pipeline: Tesseract.js runs locally inside your browser tab, and when an optional /api/ocr server pass is active, the image uploads over HTTPS into volatile server memory (RAM) and is discarded immediately after returning the extracted text—never archived or used to train AI models.",
      },
      {
        q: "Does OCR work well on handwritten notes?",
        a: "Optical character recognition is optimized for crisp printed fonts, screenshots, and clean typed scans. Neat block handwriting can work partially, while cursive or heavily angled notes may require manual proofreading.",
      },
      {
        q: "What image formats and maximum file size can I upload?",
        a: `You can upload PNG, JPG, and WebP images up to ${SITE_FACTS.maxFileSizeLabel}. Transparent images are automatically flattened onto a white canvas before scanning so dark text stays legible.`,
      },
      {
        q: "Is the online OCR tool free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses per day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens. For multi-page scanned PDFs, use our dedicated PDF OCR tool.`,
      },
    ],
    pricingCta: {
      heading: "Digitizing high-volume scans or receipts?",
      body: `Try ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens on a free account. Upgrade to Silver monthly plans starting at ${SITE_FACTS.currencySymbol}${SITE_FACTS.plans.lite.monthlyPrice} (${SITE_FACTS.plans.lite.monthlyCredits} tokens) or permanent Gold Token packs from ${SITE_FACTS.currencySymbol}${SITE_FACTS.minGoldPackPriceInr}.`,
      ctaLabel: "View Pricing & Token Packs",
    },
  },

  "blur-face": {
    status: "approved",
    howToHeading: "How to Blur a Face in a Photo",
    intro:
      `Protect bystanders, minors, and private identities before sharing photos online when you blur face in photo uploads on bg.tools. Automatic face detection locates people in your picture over HTTPS in volatile server RAM, lets you drag or resize oval and rectangular masks, switch between Gaussian Blur, Mosaic Pixelation, or solid Blackout, adjust intensity from 5% to 50%, and download an anonymized PNG or JPG up to ${SITE_FACTS.maxFileSizeLabel}.`,
    steps: [
      {
        title: "Upload Your Photo for Face Detection",
        text: `Drop a PNG, JPG, or WebP photo (up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel}). Face detection runs over HTTPS in temporary server RAM and highlights detected faces automatically.`,
      },
      {
        title: "Adjust, Add, or Remove Face Masks",
        text: "Drag any mask directly on the photo to reposition it, pull corner handles to resize coverage, remove a mask from someone who consented to appear, or add manual masks for side profiles and license plates.",
      },
      {
        title: "Choose Blur, Pixelate, or Blackout Style",
        text: "Pick Gaussian Blur, Mosaic Pixelation, or solid Blackout, switch between Oval / Ellipse and Rectangle shapes, and dial Blur Strength or Mosaic Block Intensity between 5% and 50% (with 15%, 25%, and 40% quick presets).",
      },
      {
        title: "Export Your Anonymized Photo",
        text: "Confirm every sensitive face is cleanly obscured, then download your final PNG or JPG with no watermarks. Your uploaded photo is discarded from server memory immediately after processing.",
      },
    ],
    whyUse: [
      "Automatic detection plus full manual control: auto-detect group faces in seconds, then drag, resize, add, or delete individual oval or rectangular masks right on the preview.",
      "Three anonymization styles in one place: choose soft Gaussian Blur for editorial photos, Mosaic Pixelation for street shots, or solid Blackout for strict compliance redaction.",
      `Ephemeral server-RAM processing and clear allowances: photos upload over encrypted HTTPS, process in volatile server RAM, and are discarded immediately—up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel}, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Anonymize Faces in Street & Event Photography",
        text: "Keep the main subject in focus while blurring strangers and crowd bystanders before publishing event recaps, travel blogs, or local news coverage.",
      },
      {
        title: "Hide Children's Faces for School & Family Sharing",
        text: "Protect minors' privacy on classroom photos, sports team snapshots, and public social media posts using clean oval blur or pixelation masks.",
      },
      {
        title: "Pixelate Faces for Journalism & Case Studies",
        text: "Apply unmistakable 25%–40% mosaic blocks or solid blackout bars for witness protection, HR documentation, workplace safety reports, and customer testimonials.",
      },
      {
        title: "Obscure License Plates, Badges & Sensitive Regions",
        text: "Switch mask shape to Rectangle and drag manual regions over car number plates, employee ID cards, or monitor screens visible in the background.",
      },
    ],
    faq: [
      {
        q: "Are my photos stored after face detection and blurring?",
        a: "No. Blur Face processes images over encrypted HTTPS on bg.tools server CPU workers strictly inside temporary memory (RAM). Image bytes are discarded immediately after returning your anonymized download—never saved to disk, displayed in a gallery, or used to train AI models.",
      },
      {
        q: "Can I blur only certain faces while keeping others visible?",
        a: "Yes. After automatic detection highlights faces in your photo, click to delete any mask over people who should remain visible, or drag and resize individual masks to fine-tune coverage.",
      },
      {
        q: "What anonymization styles and mask shapes are available?",
        a: "You can switch between Gaussian Blur, Mosaic Pixelation, and solid Blackout, choose Oval / Ellipse or Rectangle masks, and set strength from 5% to 50% (including 15%, 25%, and 40% quick presets).",
      },
      {
        q: "Can strong pixelation or blur be reversed after download?",
        a: "Once exported as a flattened PNG or JPG, the original pixels under the blurred or blacked-out region are overwritten and not embedded in the downloaded file. For maximum irreversibility on sensitive records, choose high strength (40%–50%) or solid Blackout.",
      },
      {
        q: "What file formats and limits apply to Blur Face?",
        a: `You can upload PNG, JPG, and WebP photos up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel}. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with no watermarks.`,
      },
    ],
    pricingCta: {
      heading: "Anonymizing large event albums or newsroom shoots?",
      body: `Start with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens on a free account. Silver monthly plans start at ${SITE_FACTS.currencySymbol}${SITE_FACTS.plans.lite.monthlyPrice} (${SITE_FACTS.plans.lite.monthlyCredits} tokens) and permanent Gold Token packs start at ${SITE_FACTS.currencySymbol}${SITE_FACTS.minGoldPackPriceInr}.`,
      ctaLabel: "View Pricing & Token Packs",
    },
  },

  "photo-editor": {
    status: "approved",
    howToHeading: "How to Edit a Photo Online",
    intro:
      `Skip heavy desktop installs when you need real darkroom and layer controls in an online photo editor. Open PNG, JPG, or WebP files up to ${SITE_FACTS.maxFileSizeLabel} inside a full-screen browser studio featuring a live RGB and Luminance histogram, Exposure/Highlights/Shadows/Color sliders, RGB & per-channel Tone Curves, Studio Presets, 11 blend modes, text/shape/image layers, and Brush, Eraser, Spot-Blur, and Crop tools—exported locally with zero watermarks.`,
    steps: [
      {
        title: "Open Your Image in the Full-Screen Studio",
        text: `Drop a PNG, JPG, or WebP photo (up to ${SITE_FACTS.maxFileSizeLabel}) into the upload area. Your photo opens locally inside the full-screen canvas with a live RGB + Luminance histogram and split before/after toggle.`,
      },
      {
        title: "Adjust Light, Color & Tone Curves",
        text: "Use Auto Enhance or manually dial Exposure, Brightness, Contrast, Highlights, Shadows, Whites, Blacks, Temperature, Tint, Vibrance, Saturation, and interactive RGB/R/G/B Tone Curves.",
      },
      {
        title: "Apply Presets, Effects, Brushes & Layers",
        text: "Browse one-click Studio Presets, add Clarity, Sharpen, Vignette, Grain, Duotone, or Split Toning, paint with Brush/Eraser/Spot-Blur, crop or straighten, and stack Text, Shape, or Image layers with 11 blend modes.",
      },
      {
        title: "Export Edited PNG, JPG, or WebP",
        text: "Toggle Split or Before view to verify your color grade, choose PNG, JPG, or WebP export format, and download your finished edit locally with zero watermarks.",
      },
    ],
    whyUse: [
      "Real darkroom + layer toolset in one browser tab: combines Exposure/Highlights/Shadows, RGB Tone Curves, live RGB histogram, Studio Presets, and multi-layer Text/Shape/Image overlays with 11 blend modes.",
      "Local client-side canvas rendering: every brush stroke, curve adjustment, and export renders inside your browser so unpublished photos and brand layouts stay on your device.",
      `Fast desktop-style shortcuts and clean exports: switch tools with keyboard shortcuts (V, H, C, B, E, R, T, U, I), compare Split before/after live, and export PNG, JPG, or WebP up to ${SITE_FACTS.maxFileSizeLabel} without watermarks.`,
    ],
    useCases: [
      {
        title: "Adjust Brightness, Contrast & Tone Curves on Portraits",
        text: "Recover blown highlights, lift muddy shadows, balance skin warmth with Temperature and Tint, and apply subtle S-Contrast Tone Curves while watching the live RGB histogram.",
      },
      {
        title: "Apply Photo Filters & Creative Color Grades Online",
        text: "Test Studio Presets with adjustable strength, add film grain, vignette framing, split toning, or duotone washes to give social galleries and editorial banners a consistent look.",
      },
      {
        title: "Add Typography, Shapes & Logo Overlays With Layers",
        text: "Build promotional cards, event passes, and YouTube thumbnails by stacking Text, Shape, and PNG logo layers using Multiply, Screen, Overlay, or Soft Light blend modes.",
      },
      {
        title: "Crop, Straighten & Spot-Blur Distractions Locally",
        text: "Fix crooked horizons with straighten controls, crop to exact ratios, sample exact hex colors with the Eyedropper, and soften background clutter with the Spot-Blur brush.",
      },
    ],
    faq: [
      {
        q: "Does the online photo editor upload my pictures to a cloud server?",
        a: "No. The full-screen Photo Editor runs locally inside your browser using HTML5 Canvas compositing. Your photos, layers, and adjustments stay on your device until you click Export.",
      },
      {
        q: "What editing tools and color controls are included?",
        a: "You get Light sliders (Exposure, Brightness, Contrast, Highlights, Shadows, Whites, Blacks, Fade), Color sliders (Temperature, Tint, Vibrance, Saturation, Hue, Grayscale, Sepia), RGB & per-channel Tone Curves, a live RGB/Luminance Histogram, Studio Presets, Clarity, Sharpen, Vignette, Grain, Duotone, Split Toning, Crop/Rotate/Straighten, Brush, Eraser, Spot-Blur, Eyedropper, and Text/Shape/Image layers with 11 blend modes.",
      },
      {
        q: "Which export formats does the photo editor support?",
        a: `You can open PNG, JPG, and WebP files up to ${SITE_FACTS.maxFileSizeLabel} and export finished edits locally as PNG, JPG, or WebP with no watermarks.`,
      },
      {
        q: "Can I compare my edits against the original photo before exporting?",
        a: "Yes. Use the Split comparison toggle or hold/toggle the Before button in the top toolbar to check your color grade and retouching against the unedited original at any time.",
      },
      {
        q: "Does the photo editor work on mobile screens?",
        a: "Yes. The full-screen editor adapts its toolbar and tabbed panels (Adjust, Presets, Effects, Layers) for mobile browsers so you can retouch and export photos on phones or tablets without installing an app.",
      },
    ],
  },

  // === BATCH 2 — TOP 10 PDF TOOLS (APPROVED AFTER CLAIMS AUDIT) ===
  "merge-pdf": {
    status: "approved",
    howToHeading: "How to Merge PDF Files Online",
    intro:
      `When contracts, monthly invoices, and scanned appendices live across scattered files, merge pdf documents cleanly in one browser tab with bg.tools. Add up to 10 PDF files per selection (up to ${SITE_FACTS.maxFileSizeLabel} each), verify page counts, arrange files into the exact order you need, unlock password-protected PDFs locally if prompted, and download one combined PDF with zero watermarks.`,
    steps: [
      {
        title: "Add Up to 10 PDF Documents",
        text: `Drop or select up to 10 PDF files (up to ${SITE_FACTS.maxFileSizeLabel} per file) into the workspace. Every file stays inside your browser tab, and password-protected PDFs trigger a local unlock prompt if needed.`,
      },
      {
        title: "Arrange File Sequence & Check Page Counts",
        text: "Review each file's page count and reorder your queued PDFs so cover letters, statements, and appendices appear in the exact sequence you want.",
      },
      {
        title: "Combine Pages Locally via PDF-Lib",
        text: "Click Merge to copy every page cleanly in sequence using client-side pdf-lib assembly—preserving text selectability and vector graphics without uploading files to external storage.",
      },
      {
        title: "Download Your Single Merged PDF",
        text: "Save the combined PDF straight to your device with zero watermarks added and the total page count confirmed immediately.",
      },
    ],
    whyUse: [
      "Private client-side merging: sensitive legal contracts, tax filings, and HR packets assemble directly inside your browser tab without uploading documents to remote servers.",
      "Up to 10 files per selection with encryption handling: combine up to 10 PDFs at once (up to 30 MB each), with built-in unlock prompts for password-protected PDFs.",
      `Clean exports and predictable free allowance: merge PDFs watermark-free with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Combine PDF Files for Job & Visa Applications",
        text: "Bundle your resume, cover letter, reference letters, and degree certificates into a single ordered PDF packet required by online hiring or immigration portals.",
      },
      {
        title: "Join Monthly Receipts & Expense Reports",
        text: "Merge scattered airline tickets, hotel bills, and supplier invoices into one clean monthly PDF for finance teams and accounting audits.",
      },
      {
        title: "Assemble Client Proposals & Signed Addenda",
        text: "Attach pricing schedules, statements of work, and signed signature pages behind your main agreement without needing desktop Acrobat licenses.",
      },
      {
        title: "Compile Course Chapters & Study Handouts",
        text: "Unite weekly lecture PDFs and syllabus sheets into one searchable study binder before exams.",
      },
    ],
    faq: [
      {
        q: "How many PDF files can I merge at once, and what is the file size limit?",
        a: `You can select up to 10 PDF files per batch, with each file up to ${SITE_FACTS.maxFileSizeLabel}. Everything merges locally in your browser into a single combined PDF.`,
      },
      {
        q: "Are my PDF documents uploaded to a server during merging?",
        a: "No. Merge PDF runs strictly inside your browser tab using client-side pdf-lib processing, so confidential contracts and personal records never leave your device.",
      },
      {
        q: "Can I merge a password-protected PDF?",
        a: "Yes. If you add a password-locked PDF, the workspace detects encryption locally and prompts you to enter its password so the unlocked pages can be included cleanly in the merged output.",
      },
      {
        q: "Does merging PDFs keep original text selectable?",
        a: "Yes. Pages are copied directly at the PDF document object level rather than rasterized into images, so searchable text and links stay intact.",
      },
      {
        q: "Is Merge PDF free and watermark-free?",
        a: `Yes. Merged PDFs never receive a watermark. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses per day without logging in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "split-pdf": {
    status: "approved",
    howToHeading: "How to Split a PDF Online",
    intro:
      `Pull a single signed page out of a 60-page contract or break an entire scanned handbook into separate files when you split pdf documents locally in your browser. Upload a PDF up to ${SITE_FACTS.maxFileSizeLabel}, switch between custom page ranges (like 1-3, 5, 8-10), burst-all single-page extraction, or halve mode, and download clean separated PDFs with zero watermarks.`,
    steps: [
      {
        title: "Load Your Multi-Page PDF",
        text: `Drop a PDF file up to ${SITE_FACTS.maxFileSizeLabel} into the workspace. Page count and thumbnails load locally inside your browser tab without server uploads.`,
      },
      {
        title: "Pick Custom Ranges, All Pages, or Halve Mode",
        text: "Enter exact page numbers and ranges (such as 1-3, 6, 9-12), choose All Pages to burst every page into its own standalone PDF, or switch to Halve mode when splitting spreads.",
      },
      {
        title: "Split Locally With PDF-Lib",
        text: "Run splitting directly on your device so text layers, vector shapes, and embedded images remain crisp without re-encoding pages unnecessarily.",
      },
      {
        title: "Download Your Separated PDF Files",
        text: "Save your extracted range PDF or multi-file bundle immediately to your device with zero watermarks added.",
      },
    ],
    whyUse: [
      "Three flexible splitting modes: extract custom comma-separated page ranges, burst every page into individual PDFs, or split double-page spreads in one browser workspace.",
      "Zero server uploads for sensitive binders: legal briefs, bank statements, and HR packets split directly inside your browser tab on your own device.",
      `Clear limits and watermark-free downloads: split PDFs up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Split PDF by Pages for Single Invoices or Receipts",
        text: "Separate individual customer invoices out of a combined monthly billing export so each client receives only their own pages.",
      },
      {
        title: "Separate Signature & Cover Pages From Long Contracts",
        text: "Pull just the final executed signature pages (for example, pages 14-15) to share with legal or accounting without attaching the entire agreement.",
      },
      {
        title: "Break Large Textbooks & Manuals Into Chapters",
        text: "Divide heavy reference manuals into chapter-by-chapter PDFs that open faster on phones, tablets, and e-readers.",
      },
      {
        title: "Burst Multi-Page Scans Into Standalone Files",
        text: "When an office feeder scans five separate forms into one PDF, split every page into its own file in one pass.",
      },
    ],
    faq: [
      {
        q: "How do I specify custom page ranges when splitting a PDF?",
        a: "In Ranges mode, enter comma-separated page numbers or hyphenated spans—such as 1-3, 5, 8-10. The splitter extracts only those exact pages into a clean new PDF.",
      },
      {
        q: "Can I split every page of a PDF into separate single-page PDF files?",
        a: "Yes. Switch to All Pages mode to burst every page of your uploaded PDF into its own standalone single-page file locally in your browser.",
      },
      {
        q: "Does Split PDF upload my document to external servers?",
        a: "No. Splitting runs entirely in your browser tab via client-side pdf-lib processing, so private financial and legal documents stay on your device.",
      },
      {
        q: "What is the maximum PDF file size supported?",
        a: `You can split PDF files up to ${SITE_FACTS.maxFileSizeLabel}. Password-protected PDFs are detected automatically so you can unlock them locally before splitting.`,
      },
      {
        q: "Are watermarks added to split PDF files?",
        a: `Never. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens across bg.tools.`,
      },
    ],
  },

  "compress-pdf": {
    status: "approved",
    howToHeading: "How to Compress a PDF Online",
    intro:
      `Oversized pitch decks, portfolio exports, and high-DPI scans regularly exceed email attachment caps and government upload ceilings. When you compress pdf files locally in your browser on bg.tools, pick Target File Size mode to aim for a specific KB/MB budget or choose Extreme, Recommended, or High quality presets—review exact before-and-after byte savings immediately, and download a lighter PDF up to ${SITE_FACTS.maxFileSizeLabel} with no watermark.`,
    steps: [
      {
        title: "Drop Your Oversized PDF",
        text: `Select a PDF up to ${SITE_FACTS.maxFileSizeLabel}. The tool reads your original byte size and page count locally inside your browser tab without uploading the document.`,
      },
      {
        title: "Choose Target Size Mode or Quality Preset",
        text: "Stay in Target mode to specify an exact KB/MB file-size goal, or switch to Preset mode to select Extreme (maximum shrinkage), Recommended (balanced clarity), or High (minimal visual change).",
      },
      {
        title: "Run Local PDF Compression",
        text: "Compress the document directly in your browser and inspect the exact original versus compressed byte size comparison before saving.",
      },
      {
        title: "Download Your Lighter PDF",
        text: "Save the smaller PDF straight to your device—watermark-free and ready for strict portal uploads or email attachments.",
      },
    ],
    whyUse: [
      "Target size AND three quality presets: aim for strict 1 MB / 500 KB / 200 KB portal caps in Target mode, or choose Extreme, Recommended, or High in Preset mode.",
      "100% browser-side compression privacy: tax returns, resumes, medical reports, and legal scans shrink inside your own browser tab with zero server uploads.",
      `Exact before/after byte reporting and clear limits: compress PDFs up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Compress PDF to 1 MB or Under for Job & Visa Portals",
        text: "Government forms, university portals, and HR uploaders frequently enforce 500 KB or 1 MB ceilings. Use Target mode to bring scanned certificates and resumes under the cap cleanly.",
      },
      {
        title: "Shrink Pitch Decks & Design Portfolios for Email",
        text: "Reduce 20 MB Canva, Figma, or PowerPoint PDF exports into lean attachments that pass corporate email gateways without requiring cloud-drive links.",
      },
      {
        title: "Reduce Scanned Contract & Invoice Weight",
        text: "Office multifunction scanners often save unoptimized multi-megabyte PDFs. Run Recommended compression locally before archiving or sharing over WhatsApp and Slack.",
      },
      {
        title: "Optimize Brochures & Manuals for Web Downloads",
        text: "Lighter PDF catalogs open faster for mobile visitors and reduce bandwidth across product documentation hubs.",
      },
    ],
    faq: [
      {
        q: "What compression modes are available in Compress PDF?",
        a: "You can choose Target Size mode to aim for a specific KB or MB file-size goal, or switch to Preset mode with three levels: Extreme (smallest output), Recommended (balanced size and readability), and High (gentlest compression).",
      },
      {
        q: "Does compressing a PDF upload my file to a remote server?",
        a: "No. Compression runs completely inside your browser tab on your device—your document is never uploaded to external cloud storage.",
      },
      {
        q: "Why do some PDFs shrink more than others?",
        a: "Actual compression results depend on the file's structure and embedded images. PDFs containing large uncompressed scans or high-resolution photos have more redundant visual data to reduce, while PDFs made mostly of plain text or already-compressed JPEGs will see smaller reductions.",
      },
      {
        q: "What is the maximum PDF upload size?",
        a: `You can compress PDF files up to ${SITE_FACTS.maxFileSizeLabel} per file. Password-protected PDFs can be unlocked locally in the browser before compression.`,
      },
      {
        q: "Is Compress PDF free and watermark-free?",
        a: `Yes. Compressed PDFs never carry watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "image-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert Images to PDF Online",
    intro:
      `When a folder mixes PNG screenshots, iPhone HEIC photos, WebP downloads, SVG graphics, and JPG scans, this browser-side image to pdf converter packs up to 10 mixed-format files (up to ${SITE_FACTS.maxFileSizeLabel} each) into one tidy document. Reorder pages, pick A4, Letter, or Fit page sizing with Portrait, Landscape, or Auto orientation and custom margins, and export locally with zero watermarks.`,
    steps: [
      {
        title: "Select Up to 10 Mixed-Format Images",
        text: `Drop up to 10 JPG, PNG, WebP, HEIC, SVG, TIFF, or BMP images (up to ${SITE_FACTS.maxFileSizeLabel} each) into the workspace. Everything decodes locally in your browser tab.`,
      },
      {
        title: "Order Images Into Your Page Sequence",
        text: "Review thumbnails and arrange your selected files so cover graphics, receipts, and supporting screenshots land on the exact PDF pages you want.",
      },
      {
        title: "Configure Page Size, Orientation & Margins",
        text: "Select A4, US Letter, or Fit-to-Image sizing, choose Portrait, Landscape, or Auto orientation, and adjust page margins cleanly for print or screen reading.",
      },
      {
        title: "Build & Download Your Multi-Page PDF",
        text: "Assemble the finished PDF directly on your device with client-side pdf-lib and save it watermark-free.",
      },
    ],
    whyUse: [
      "True multi-format intake in one PDF: combine JPG, PNG, WebP, HEIC, SVG, TIFF, and BMP assets together without pre-converting every file first.",
      "Print-ready page controls in-browser: switch between A4, Letter, or Fit page dimensions with Portrait, Landscape, or Auto orientation and custom margins locally.",
      `Private local assembly up to 10 files: process up to 10 images per batch (up to ${SITE_FACTS.maxFileSizeLabel} each) on your device with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "JPG, PNG & WebP Screenshots Into One Report",
        text: "Combine web screenshots (PNG/WebP) and mobile camera photos (JPG/HEIC) into one unified bug report, QA walkthrough, or client update PDF.",
      },
      {
        title: "Multiple Images to One PDF for Expense Claims",
        text: "Merge restaurant bills, taxi receipts, and hotel screenshots captured in mixed phone formats into a single accounting submission.",
      },
      {
        title: "Build Printable Lookbooks & Mood Boards",
        text: "Pack product mockups, SVG brand marks, and reference photography onto uniform A4 or Letter pages with consistent whitespace margins.",
      },
      {
        title: "Submit Mixed ID & Document Scans to Portals",
        text: "Compile front-and-back ID photos, PNG signatures, and supporting scans into one PDF accepted by bank, KYC, and admission uploaders.",
      },
    ],
    faq: [
      {
        q: "Which image formats does Image to PDF accept in a single batch?",
        a: "Image to PDF accepts JPG, JPEG, PNG, WebP, HEIC, HEIF, SVG, TIFF, and BMP files—allowing you to mix multiple image formats inside one combined PDF.",
      },
      {
        q: "How is Image to PDF different from the JPG to PDF page?",
        a: "Both tools build a PDF locally in your browser with the same layout controls. Image to PDF is built for mixed image formats (PNG, WebP, HEIC, SVG, TIFF, BMP, and JPG), whereas JPG to PDF uses a focused .jpg/.jpeg-only file picker for pure JPEG photo sets.",
      },
      {
        q: "How many images can I combine at once?",
        a: `You can combine up to 10 images per selection (up to ${SITE_FACTS.maxFileSizeLabel} per file) into one multi-page PDF locally in your browser.`,
      },
      {
        q: "Can I choose A4, Letter, or original image page dimensions?",
        a: "Yes. Pick A4 or US Letter with Portrait, Landscape, or Auto orientation and adjustable margins for printing, or choose Fit so each PDF page matches its image proportions.",
      },
      {
        q: "Are my images uploaded to a server?",
        a: "No. Decoding and PDF generation happen strictly inside your browser tab, so personal photos and ID scans never leave your device.",
      },
    ],
  },

  "jpg-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert JPG to PDF Online",
    intro:
      `Turn camera-roll JPEG shots, scanned exam papers, and studio contact sheets into a clean document with this browser-based jpg to pdf tool. Queue up to 10 .jpg or .jpeg photographs (${SITE_FACTS.maxFileSizeLabel} cap per photo), pick your preferred sheet dimensions and rotation directly inside your tab, and save a watermark-free PDF straight to your device without server uploads.`,
    steps: [
      {
        title: "Pick Up to 10 JPG or JPEG Photos",
        text: `Select up to 10 .jpg or .jpeg files (up to ${SITE_FACTS.maxFileSizeLabel} each) from your computer or phone gallery. The dedicated JPEG picker filters out unrelated files automatically.`,
      },
      {
        title: "Order Your JPEG Pages",
        text: "Arrange photos in the exact reading order for multi-page assignments, scanned letters, or photography contact sheets.",
      },
      {
        title: "Set A4, Letter, or Fit Layout & Margins",
        text: "Choose standard A4 or US Letter sheets for clean home printing, or Fit-to-Photo pages for borderless digital viewing, with Portrait, Landscape, or Auto rotation.",
      },
      {
        title: "Export Your JPEG-Based PDF Locally",
        text: "Generate and download your print-ready PDF straight inside your browser tab with zero watermarks added.",
      },
    ],
    whyUse: [
      "Focused JPEG-only photo workflow: tailored specifically for .jpg and .jpeg camera shots, DSLR proofs, and scanner outputs without extra clutter.",
      "Print-ready page formatting locally: embed JPEG photos cleanly onto A4, Letter, or Fit pages with adjustable orientation and whitespace margins.",
      `Browser-only privacy and clear limits: combine up to 10 JPGs per selection (up to ${SITE_FACTS.maxFileSizeLabel} each) on your device with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Convert JPEG Camera Photos of Handwritten Notes",
        text: "Photograph class notebooks, whiteboard sketches, or homework sheets on your phone and bundle the .jpg files into one neat PDF submission.",
      },
      {
        title: "Combine JPGs Into PDF for Certificates & Paper Scans",
        text: "Package signed paper agreements, diplomas, and passport-copy JPEGs into a standard A4 PDF for email or HR filing.",
      },
      {
        title: "Share Photography Proof Sheets With Clients",
        text: "Assemble up to 10 JPEG portrait or product selects into one easy-to-scroll client review PDF without attaching ten separate photos.",
      },
      {
        title: "Prepare Print-Ready Photo Flyers on Letter or A4",
        text: "Place full-bleed or margined JPEG artwork onto exact print paper sizes so local print shops reproduce dimensions accurately.",
      },
    ],
    faq: [
      {
        q: "Does JPG to PDF accept both .jpg and .jpeg file extensions?",
        a: "Yes. Both .jpg and .jpeg files (MIME type image/jpeg) are supported—up to 10 photos per selection and up to 30 MB per file.",
      },
      {
        q: "When should I use JPG to PDF versus Image to PDF?",
        a: "Use JPG to PDF when all your files are .jpg/.jpeg photos and you want a dedicated JPEG picker. If you also need to mix PNG screenshots, iPhone HEIC photos, WebP, SVG, or TIFF files in the same PDF, use our Image to PDF converter.",
      },
      {
        q: "Does converting JPG to PDF happen in my browser?",
        a: "Yes. PDF creation runs locally inside your browser tab using client-side pdf-lib, so your photos are never uploaded to external servers.",
      },
      {
        q: "Can I put each JPEG on standard A4 or US Letter pages?",
        a: "Yes. Choose A4, Letter, or Fit page sizing along with Portrait, Landscape, or Auto orientation and custom page margins before downloading.",
      },
      {
        q: "Is JPG to PDF free without watermarks?",
        a: `Yes. Exported PDFs never carry watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "pdf-to-word": {
    status: "approved",
    howToHeading: "How to Convert PDF to Word Online",
    intro:
      `Updating a locked resume, redlining a client agreement, or revising a school report is much faster once the document opens inside Microsoft Word. Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into this browser-side pdf to word converter, pick Editable or Exact-Visual layout mode, convert directly on your device with zero server uploads, and download an editable .docx Word document with no watermark.`,
    steps: [
      {
        title: "Open Your PDF Document",
        text: `Drop a PDF resume, contract, or report (up to ${SITE_FACTS.maxFileSizeLabel}) into the converter. If the PDF is password-protected, enter its password locally when prompted.`,
      },
      {
        title: "Choose Editable or Exact-Visual Layout Mode",
        text: "Select Editable mode when you want flowing paragraphs you can rewrite freely in Microsoft Word, or Exact-Visual mode when preserving visual page positioning matters most.",
      },
      {
        title: "Convert Locally Inside Your Browser",
        text: "Your browser extracts text runs, paragraphs, and page visuals into a clean Word (.docx) package locally—never uploading private agreements to cloud servers.",
      },
      {
        title: "Download & Edit in Microsoft Word",
        text: "Save the finished .docx file to your device with zero watermarks and open it straight inside Microsoft Word, Word Online, or Google Docs.",
      },
    ],
    whyUse: [
      "Two practical Word layout modes: switch between Editable reflowable paragraphs for heavy revisions and Exact-Visual mode when visual page fidelity is the priority.",
      "Zero server uploads for confidential paperwork: employment offers, legal contracts, and academic manuscripts convert locally inside your own browser tab.",
      `Clear limits and watermark-free .docx exports: convert PDFs up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Update Locked PDF Resumes & Cover Letters",
        text: "Lost the original Word file for your CV? Convert your exported PDF back into an editable Microsoft Word document to add new roles, update dates, and tweak bullet points.",
      },
      {
        title: "Redline Contracts & Business Proposals in Word",
        text: "Move client agreements and vendor terms out of read-only PDFs so you can use Microsoft Word's Track Changes and inline comments during negotiation.",
      },
      {
        title: "Edit School Assignments, Reports & Study Guides",
        text: "Repurpose classroom PDFs, lab templates, and research summaries into editable Word documents without retyping paragraphs manually.",
      },
      {
        title: "Extract Reusable Copy From Brochures & Manuals",
        text: "Pull product specifications, policies, and SOP text from legacy PDF manuals into fresh Word drafts for your team.",
      },
    ],
    faq: [
      {
        q: "What file format does PDF to Word output?",
        a: "PDF to Word exports a standard .docx Word document that opens directly in Microsoft Word (Windows, macOS, and Web) as well as Google Docs, LibreOffice Writer, and Apple Pages.",
      },
      {
        q: "What is the difference between PDF to Word and PDF to DOCX on bg.tools?",
        a: "Both tools generate a .docx file locally in your browser using the same converter. This PDF to Word page is tailored for everyday Microsoft Word workflows (resumes, contracts, reports), while the PDF to DOCX page focuses on OOXML .docx compatibility across Google Docs, LibreOffice, and cross-platform suites.",
      },
      {
        q: "What is the difference between Editable and Exact-Visual mode?",
        a: "Editable mode structures extracted text into standard paragraphs so you can insert sentences and reformat freely. Exact-Visual mode prioritizes visual page positioning when exact appearance matters more than heavy text reflow.",
      },
      {
        q: "Can I convert a scanned image-only PDF to Word?",
        a: "Native digital PDFs with selectable text convert directly into editable paragraphs. If your PDF is a flat camera scan with no text layer, run it through our PDF OCR tool first to extract the text cleanly.",
      },
      {
        q: "Does PDF to Word upload my documents to a server?",
        a: `No. Conversion runs completely inside your browser tab up to ${SITE_FACTS.maxFileSizeLabel}, with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in and no watermarks.`,
      },
    ],
  },

  "word-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert Word to PDF Online",
    intro:
      `Share resumes, proposals, and formal letters without worrying about broken fonts or shifted margins on someone else's computer. This browser-side word to pdf converter accepts both modern .docx and legacy Word 97–2003 .doc files (up to ${SITE_FACTS.maxFileSizeLabel}), preserves headings, paragraphs, lists, tables, and embedded images, lets you pick A4, Letter, or Fit page layouts, and exports a clean PDF locally with zero watermarks.`,
    steps: [
      {
        title: "Upload Your .DOC or .DOCX Word File",
        text: `Select either a modern .docx file or a legacy Word 97–2003 .doc document (up to ${SITE_FACTS.maxFileSizeLabel}). Your file stays inside your browser tab with no remote server upload.`,
      },
      {
        title: "Adjust PDF Page Size, Orientation & Margins",
        text: "Pick A4, US Letter, or Fit page dimensions, select Portrait, Landscape, or Auto orientation, and tune page margins to match your document layout.",
      },
      {
        title: "Parse Headings, Tables & Images Locally",
        text: "Your browser converts Word headings, paragraphs, bullet lists, tables, and embedded graphics into clean paginated PDF pages.",
      },
      {
        title: "Download Your Portable PDF",
        text: "Save the locked, universally readable PDF straight to your device—watermark-free and consistent across Windows, macOS, iOS, and Android.",
      },
    ],
    whyUse: [
      "Accepts both .doc and .docx in one picker: convert modern Microsoft 365 .docx files and older Word 97–2003 .doc documents without switching tools.",
      "Complete browser-side privacy: confidential NDAs, HR offer letters, and client proposals never leave your computer or phone during conversion.",
      `Consistent print layouts and clear limits: format Word files up to ${SITE_FACTS.maxFileSizeLabel} onto A4 or Letter PDFs with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Lock Resume & CV Formatting Before Applying",
        text: "Prevent recruiter software or different Word versions from shifting your tables and column spacing by converting your .docx or .doc resume to PDF before uploading.",
      },
      {
        title: "Convert Legacy .DOC Archives Into Portable PDFs",
        text: "Modernize older Microsoft Word 97–2003 .doc files sitting in project folders so teammates on phones, Chromebooks, or Macs can open them instantly.",
      },
      {
        title: "Finalize Client Proposals, Quotes & Agreements",
        text: "Export clean, read-only PDF versions of Word proposals and contracts ready for e-signing or print distribution.",
      },
      {
        title: "Submit Academic Essays & Print-Ready Handouts",
        text: "Turn Word essays, lab reports, and formatted guides into crisp A4 or US Letter PDFs that print identically on campus or office printers.",
      },
    ],
    faq: [
      {
        q: "Does Word to PDF support both legacy .doc and modern .docx files?",
        a: "Yes. Word to PDF accepts both .docx (Office Open XML) and legacy .doc (Word 97–2003) files up to 30 MB directly in your browser.",
      },
      {
        q: "What is the difference between Word to PDF and DOCX to PDF?",
        a: "Both tools produce a clean PDF in your browser. Word to PDF accepts both .doc and .docx files—ideal when your folder mixes older and newer Word formats—while DOCX to PDF restricts the file picker strictly to modern .docx files.",
      },
      {
        q: "Are my Word documents uploaded to a server?",
        a: "No. Parsing and PDF generation run completely inside your browser tab, keeping sensitive contracts, resumes, and drafts private on your device.",
      },
      {
        q: "Will tables, bullet lists, and embedded images carry over into the PDF?",
        a: "Yes. The converter preserves standard Word headings, paragraphs, lists, tables, and embedded images when paginating your document onto A4, Letter, or Fit PDF pages.",
      },
      {
        q: "Is Word to PDF free and watermark-free?",
        a: `Yes. Exported PDFs never carry watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "pdf-to-jpg": {
    status: "approved",
    howToHeading: "How to Convert PDF to JPG Online",
    intro:
      `Need compact, universally shareable pictures from a multi-page flyer, certificate, or presentation deck? This browser-side pdf to jpg converter renders every page of your PDF (up to ${SITE_FACTS.maxFileSizeLabel}) into crisp .jpg images locally—let you pick 72, 150, 200, or 300 DPI resolution and tune JPEG quality from 50 to 100 before downloading individual images or a multi-page ZIP with zero watermarks.`,
    steps: [
      {
        title: "Load Your PDF Document",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into the converter. Page previews render directly inside your browser tab with zero remote server uploads.`,
      },
      {
        title: "Choose DPI Resolution & JPEG Quality",
        text: "Select 72 DPI for lightweight web thumbnails, 150 DPI for standard screens, or 200–300 DPI for sharp print and slide inserts, then dial JPEG quality between 50 and 100.",
      },
      {
        title: "Render PDF Pages Locally",
        text: "Your browser rasterizes each page cleanly onto a white background and encodes compact JPEG images without sending private documents off your device.",
      },
      {
        title: "Download Single JPG or Multi-Page ZIP",
        text: "Save a single page immediately as a .jpg file, or download all rendered pages bundled in one clean ZIP archive with zero watermarks.",
      },
    ],
    whyUse: [
      "Selectable 72, 150, 200, and 300 DPI output: match lightweight web previews or sharp high-DPI slide inserts with an adjustable 50–100 JPEG quality control.",
      "Automatic multi-page ZIP bundling locally: convert multi-page decks and catalogs inside your browser tab without saving dozens of images one by one.",
      `Private client-side rendering and clear limits: convert PDFs up to ${SITE_FACTS.maxFileSizeLabel} on your device with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Share PDF Flyers & Menus on WhatsApp & Instagram",
        text: "Social feeds and chat apps display JPG images inline without forcing recipients to open an external PDF viewer.",
      },
      {
        title: "Embed PDF Pages Into PowerPoint, Docs & Web Pages",
        text: "Turn certificates, charts, and executive summary pages into compact 150–200 DPI JPEGs that drop cleanly into slides, CMS posts, and newsletters.",
      },
      {
        title: "Create Lightweight Visual Previews for Portals",
        text: "Render 72–150 DPI JPEG thumbnails from multi-page brochures for fast-loading web galleries and product listings.",
      },
      {
        title: "Export Photo-Heavy Brochures at Smaller File Sizes",
        text: "For photographic PDFs, JPG output is much smaller than lossless PNG—keeping sharing fast while preserving crisp visual detail at quality 85–95.",
      },
    ],
    faq: [
      {
        q: "What DPI and quality settings can I choose when converting PDF to JPG?",
        a: "You can render pages at 72, 150, 200, or 300 DPI and adjust JPEG output quality from 50 to 100 before exporting.",
      },
      {
        q: "How are multi-page PDFs downloaded?",
        a: "Single-page PDFs download directly as a .jpg image, while multi-page PDFs are automatically packaged into one convenient ZIP archive containing every numbered page.",
      },
      {
        q: "Should I pick PDF to JPG or PDF to PNG?",
        a: "Choose PDF to JPG for photographic brochures, flyers, and social sharing where smaller file sizes matter. Choose PDF to PNG for text-heavy pages, schematics, or transparent backgrounds where lossless edge sharpness matters most.",
      },
      {
        q: "Does PDF to JPG upload my files to a server?",
        a: "No. Page rendering and JPEG encoding run strictly inside your browser tab, so private documents stay on your device.",
      },
      {
        q: "What is the maximum file size and free usage limit?",
        a: `You can convert PDFs up to ${SITE_FACTS.maxFileSizeLabel} with no watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "sign-pdf": {
    status: "approved",
    howToHeading: "How to Sign a PDF Online",
    intro:
      `Stop printing, signing with a pen, and rescanning every offer letter or rental lease. When you sign pdf online with bg.tools, everything stays private inside your browser tab—draw your signature with a mouse or touchscreen, type a cursive signature, or upload a signature image, place and resize it on one page or every page, optionally add a date stamp and signer name, and download your signed PDF up to ${SITE_FACTS.maxFileSizeLabel} with zero watermarks.`,
    steps: [
      {
        title: "Open Your PDF Agreement",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into the signing workspace. Pages render locally in your browser without uploading confidential agreements to external servers.`,
      },
      {
        title: "Draw, Type, or Upload Your Signature",
        text: "Sketch a natural signature on the drawing pad, type your name in a cursive signature style, or upload a clean signature image from your device.",
      },
      {
        title: "Position Signature, Date & Signer Name",
        text: "Drag and resize your signature directly onto the exact signature line, toggle optional date text and signer name stamps, or apply the signature across all pages when initialing multi-page contracts.",
      },
      {
        title: "Embed & Download Signed PDF",
        text: "Click Apply to embed your signature directly into the PDF locally via pdf-lib and download the ready-to-send file with zero watermarks.",
      },
    ],
    whyUse: [
      "Three signature creation methods: draw smoothly with mouse or touch, type a live cursive signature, or place an existing signature image without leaving your browser.",
      "Built-in date, signer name, and all-pages support: stamp today's date and signer label cleanly or apply your initials/signature across every page of a multi-page agreement.",
      `Private local signing with clear limits: sensitive HR letters, NDAs, and leases stay inside your browser tab (up to ${SITE_FACTS.maxFileSizeLabel}) with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "E-Sign Offer Letters, NDAs & Freelance Contracts",
        text: "Sign onboarding paperwork, independent contractor agreements, and SOWs in under a minute from your laptop or phone without touching a printer.",
      },
      {
        title: "Approve Leases, Invoices & Purchase Orders",
        text: "Place an authorized signatory stamp with date and signer name directly onto rental agreements, vendor POs, and client estimates.",
      },
      {
        title: "Initial Every Page of Multi-Page Legal Forms",
        text: "Enable Sign All Pages when a multi-page tenancy agreement or compliance policy requires your mark at the bottom of every sheet.",
      },
      {
        title: "Complete School Permission Slips & Consent Forms",
        text: "Sign parent consent forms and medical intake PDFs straight from a mobile browser and email them right back.",
      },
    ],
    faq: [
      {
        q: "How can I create my signature in Sign PDF?",
        a: "You can draw your signature directly with a mouse, trackpad, or touchscreen, type your name to generate a cursive signature automatically, or upload an image of your handwritten signature.",
      },
      {
        q: "Can I add the signing date, signer name, or sign every page at once?",
        a: "Yes. Sign PDF supports toggling an optional date stamp and signer name alongside your signature, as well as a Sign All Pages option for multi-page documents.",
      },
      {
        q: "Does Sign PDF upload my contract or signature image to a server?",
        a: "No. Both your PDF document and your signature stay strictly inside your browser tab—signing and saving happen locally via client-side pdf-lib.",
      },
      {
        q: "What kind of signature does Sign PDF place on my document?",
        a: "Sign PDF embeds a drawn, typed, or uploaded visual signature image (with optional date text and signer name) directly onto your chosen PDF page or every page. It does not generate or attach a cryptographic digital certificate.",
      },
      {
        q: "Is Sign PDF free and watermark-free?",
        a: `Yes. Signed PDFs (up to ${SITE_FACTS.maxFileSizeLabel}) never receive watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without logging in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "edit-pdf": {
    status: "approved",
    howToHeading: "How to Edit a PDF Online",
    intro:
      `Fix a typo on a sent quote, whiteout an outdated phone number, highlight key clauses, or insert a company logo without buying desktop software when you edit pdf online in your browser. Open any PDF up to ${SITE_FACTS.maxFileSizeLabel} locally, add or replace text across 12 standard PDF fonts, draw rectangles, circles, lines, highlights, whiteout patches, and shaped images with full Undo/Redo, and download an edited PDF with zero watermarks.`,
    steps: [
      {
        title: "Load Your PDF Into the Interactive Editor",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into the workspace. Pages render locally in your browser with clickable text/element extraction and full Undo/Redo support.`,
      },
      {
        title: "Add or Edit Text, Whiteout & Highlights",
        text: "Place new text boxes using 12 standard PDF fonts, cover mistakes cleanly with Whiteout boxes, or mark key paragraphs with translucent Highlight strips.",
      },
      {
        title: "Insert Shapes & Masked Images",
        text: "Draw rectangles, circles, and divider lines, or insert logos and photos cropped into rectangle, rounded, circle, pill, or diamond shapes directly onto any page.",
      },
      {
        title: "Apply Edits & Download Clean PDF",
        text: "Save your updated PDF locally via client-side pdf-lib with zero watermarks and all changes embedded cleanly onto the selected pages.",
      },
    ],
    whyUse: [
      "Seven native PDF edit tools plus Undo/Redo: combine Text (12 standard PDF fonts), Whiteout, Highlight, Rectangle, Circle, Line, and shaped Image insertion in one clean browser editor.",
      "Direct in-browser privacy: edit confidential invoices, contracts, and forms directly inside your tab without sending files to external servers.",
      `No software install and clear limits: edit PDFs up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in, with zero watermarks.`,
    ],
    useCases: [
      {
        title: "Add Text to PDF Forms & Non-Fillable Worksheets",
        text: "Type dates, addresses, and notes directly onto flat PDF applications that lack interactive AcroForm fields, without printing or handwriting.",
      },
      {
        title: "Whiteout Outdated Prices, Dates & Typos",
        text: "Cover obsolete contact numbers or typo lines cleanly with Whiteout and type the corrected text right on top using matching font sizes.",
      },
      {
        title: "Insert Logos, Stamps & Photos Onto PDF Pages",
        text: "Drop brand marks, QR graphics, or headshot badges (rectangle, rounded, circle, pill, or diamond) onto invoices, proposals, and certificates.",
      },
      {
        title: "Call Out Clauses With Highlights & Vector Shapes",
        text: "Highlight action items, box totals with rectangles, and add divider lines before sharing reviewed PDFs with clients or teammates.",
      },
    ],
    faq: [
      {
        q: "What editing elements can I add to a PDF online?",
        a: "Edit PDF includes seven element types: Text (across 12 standard PostScript PDF fonts), Whiteout cover boxes, Highlights, Rectangles, Circles, Lines, and Images (with rectangle, rounded, circle, pill, and diamond mask shapes), plus full Undo and Redo.",
      },
      {
        q: "Can I edit existing text inside a PDF?",
        a: "Yes. The editor extracts existing text boxes so you can replace or cover outdated lines cleanly with Whiteout and new text aligned to the page baseline. For heavy multi-page paragraph rewrites, consider converting via PDF to Word first.",
      },
      {
        q: "Does Edit PDF upload my document to a server?",
        a: "No. Page rendering and PDF editing run strictly inside your browser tab via client-side pdf-lib, so sensitive files stay on your device.",
      },
      {
        q: "Does Edit PDF handle password-protected PDFs?",
        a: "Yes. Password-locked PDFs are detected on load and prompt you to unlock them locally in your browser before you begin editing.",
      },
      {
        q: "Is Edit PDF free and watermark-free?",
        a: `Yes. Edited PDFs (up to ${SITE_FACTS.maxFileSizeLabel}) never include watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  // === BATCH 3 — OFFICE/PDF TWIN CLUSTER (10 TOOLS, APPROVED) ===
  "docx-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert DOCX to PDF Online",
    intro:
      `Built exclusively around modern Office Open XML (.docx) files, this browser-side docx to pdf converter parses WordprocessingML headings, tables, lists, and embedded graphics into clean paginated PDF pages right on your device. Drop a single .docx file up to ${SITE_FACTS.maxFileSizeLabel} exported from Microsoft 365, Google Docs, or LibreOffice Writer, adjust sheet layout, and save without watermarks.`,
    steps: [
      {
        title: "Select Your .DOCX File (.docx Only)",
        text: `Choose a modern Office Open XML .docx file (up to ${SITE_FACTS.maxFileSizeLabel}). This dedicated picker accepts .docx files exclusively so older binary formats never slip into an OOXML pipeline.`,
      },
      {
        title: "Pick Sheet Size, Orientation & Margins",
        text: "Configure A4, US Letter, or Fit page dimensions, select Portrait, Landscape, or Auto orientation, and adjust page margins locally inside your browser tab.",
      },
      {
        title: "Render OOXML Paragraphs, Tables & Graphics",
        text: "Your browser unpacks the .docx ZIP/XML structure locally, converting headings, body paragraphs, tables, and embedded images into a clean PDF with zero server uploads.",
      },
      {
        title: "Download Your Paginated PDF",
        text: "Save the generated PDF straight to your computer or phone—watermark-free and ready for printing, archiving, or sharing across platforms.",
      },
    ],
    whyUse: [
      "Strict .docx (Office Open XML) input scope: filters specifically for modern .docx files exported from Microsoft 365, Google Docs, Apple Pages, or LibreOffice Writer.",
      "Zero server uploads for sensitive drafts: XML unpacking and PDF assembly run strictly inside your browser tab so private specifications and reports never leave your device.",
      `Print-ready formatting and clear limits: format .docx files up to ${SITE_FACTS.maxFileSizeLabel} onto A4, Letter, or Fit PDF pages with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Convert Google Docs & LibreOffice .DOCX Exports",
        text: "Turn downloaded .docx files from Google Workspace or LibreOffice Writer into uniform A4 or Letter PDFs without opening desktop Word.",
      },
      {
        title: "Publish Technical Specs & SOPs From OOXML Drafts",
        text: "Package structured headings, checklists, and tables authored in modern WordprocessingML (.docx) into clean read-only PDF manuals.",
      },
      {
        title: "Prepare Microsoft 365 Reports for Cross-Platform Viewing",
        text: "Share quarterly summaries and briefs as fixed-layout PDFs so tables and graphics render predictably on phones, tablets, and Linux desktops.",
      },
      {
        title: "Export Clean .DOCX Manuscripts for Archival Filing",
        text: "Lock modern .docx whitepapers, grant drafts, and academic theses into portable PDF files before portal submission.",
      },
    ],
    faq: [
      {
        q: "Which file extensions does DOCX to PDF accept?",
        a: `DOCX to PDF accepts modern Office Open XML .docx files only (up to ${SITE_FACTS.maxFileSizeLabel}). If you also have older Word 97–2003 .doc files to convert, use our Word to PDF converter instead.`,
      },
      {
        q: "How is DOCX to PDF different from Word to PDF on bg.tools?",
        a: "Both tools produce a clean PDF locally in your browser. DOCX to PDF restricts the file picker strictly to modern .docx files, whereas Word to PDF accepts both legacy .doc and modern .docx files.",
      },
      {
        q: "Are my .docx files uploaded to a remote server?",
        a: "No. Everything runs locally inside your browser tab so confidential documents never leave your device.",
      },
      {
        q: "Can I control A4 or Letter page sizing and margins?",
        a: "Yes. Before converting, choose A4, US Letter, or Fit page dimensions along with Portrait, Landscape, or Auto orientation and custom page margins.",
      },
      {
        q: "Is DOCX to PDF free and watermark-free?",
        a: `Yes. Exported PDFs never carry watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "pdf-to-docx": {
    status: "approved",
    howToHeading: "How to Convert PDF to DOCX Online",
    intro:
      `Generate standardized Office Open XML (.docx) documents directly inside your browser with this client-side pdf to docx utility. Ideal when Google Docs, LibreOffice Writer, Apple Pages, or a publishing CMS specifically requires the modern .docx file extension—drop a PDF up to ${SITE_FACTS.maxFileSizeLabel}, pick Editable or Exact-Visual layout mode, and save locally with no watermarks.`,
    steps: [
      {
        title: "Select Your Source PDF File",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into the converter. Locked PDFs prompt for local password entry so files stay strictly inside your browser tab.`,
      },
      {
        title: "Choose Editable or Exact-Visual OOXML Layout",
        text: "Select Editable mode for reflowable paragraphs suited to Google Docs and LibreOffice editing, or Exact-Visual mode when preserving visual page structure matters most.",
      },
      {
        title: "Build Standards-Compliant .DOCX Locally",
        text: "Your browser packages extracted text, headings, and page content into a standard Office Open XML (.docx) archive with zero server uploads.",
      },
      {
        title: "Save Your .DOCX Document",
        text: "Download the watermark-free .docx file and open it in Google Docs, LibreOffice Writer, Apple Pages, or Microsoft 365.",
      },
    ],
    whyUse: [
      "Modern OOXML (.docx) portability across suites: produces standard .docx files that upload cleanly to Google Drive, import into LibreOffice Writer, and open natively on macOS Pages.",
      "Two layout strategies locally in-browser: switch between Editable reflowable prose and Exact-Visual positioning without sending documents to remote servers.",
      `Clear upload limits and watermark-free output: convert PDFs up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Import PDF Content Into Google Docs as .DOCX",
        text: "Upload the exported .docx file straight into Google Drive to collaborate with comments, suggestions, and version history across remote teams.",
      },
      {
        title: "Open PDF Text Inside LibreOffice Writer & Apple Pages",
        text: "Move fixed PDF specs and policy handbooks into open-source or macOS word processors using the widely supported .docx extension.",
      },
      {
        title: "Satisfy CMS & Submission Portals Requiring .DOCX",
        text: "Many editorial portals, translation systems, and academic uploaders explicitly reject .pdf and older .doc formats while requiring modern .docx files.",
      },
      {
        title: "Archive Reusable OOXML Copies of Distributed Handouts",
        text: "Keep editable .docx working files alongside finalized PDFs so future updates do not require starting from scratch.",
      },
    ],
    faq: [
      {
        q: "Does the exported .docx work in Google Docs, LibreOffice, and Apple Pages?",
        a: "Yes. The output uses the standard Office Open XML (.docx) container format supported across Google Docs, LibreOffice Writer, Apple Pages, and Microsoft 365.",
      },
      {
        q: "How is PDF to DOCX different from PDF to Word on bg.tools?",
        a: "Both tools produce a .docx file locally using the same browser converter. PDF to DOCX focuses on the modern .docx OOXML file standard and cross-suite compatibility (Google Docs, LibreOffice, Pages), while PDF to Word is written for general Microsoft Word workflows like resumes and contracts.",
      },
      {
        q: "Should I pick Editable or Exact-Visual layout mode?",
        a: "Pick Editable mode when you want standard flowing paragraphs for rewriting in Google Docs or LibreOffice. Pick Exact-Visual mode when keeping visual page positioning is more important than reflowing text.",
      },
      {
        q: "Does PDF to DOCX work on scanned image-only PDFs?",
        a: "Digital PDFs with selectable text convert directly into editable paragraphs. For camera scans without an embedded text layer, run our PDF OCR tool first to extract the text.",
      },
      {
        q: "Are my files uploaded to a server during conversion?",
        a: `No. Conversion runs strictly inside your browser tab (up to ${SITE_FACTS.maxFileSizeLabel}) with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in and zero watermarks.`,
      },
    ],
  },

  "powerpoint-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert PowerPoint to PDF Online",
    intro:
      `Share pitch decks, classroom lectures, and quarterly review slides without worrying about missing fonts or shifting animations. This browser-side powerpoint to pdf converter accepts both modern .pptx presentations and legacy .ppt slide decks (up to ${SITE_FACTS.maxFileSizeLabel}), preserves slide titles, bullet lists, and embedded graphics, and exports a clean widescreen PDF deck locally with zero watermarks.`,
    steps: [
      {
        title: "Upload Your .PPT or .PPTX Presentation",
        text: `Select either a modern .pptx deck or an older PowerPoint 97–2003 .ppt file (up to ${SITE_FACTS.maxFileSizeLabel}). Processing stays inside your browser tab without uploading slides.`,
      },
      {
        title: "Configure Page Layout & Orientation",
        text: "Keep natural slide aspect or select A4, US Letter, or Fit sizing with Landscape, Portrait, or Auto orientation and clean margins.",
      },
      {
        title: "Render Slide Titles, Bullets & Graphics Locally",
        text: "Your browser converts slide decks into fixed-layout PDF pages directly on your device so charts and layouts stay intact everywhere.",
      },
      {
        title: "Download Your Portable PDF Slide Deck",
        text: "Save the finished PDF handout straight to your device—watermark-free and ready for email, tablets, or conference projectors.",
      },
    ],
    whyUse: [
      "Handles both legacy .ppt and modern .pptx files: convert older PowerPoint 97–2003 decks alongside modern Microsoft 365 .pptx slides in one tool.",
      "Zero cloud uploads for confidential pitch decks: fundraising slides, board reviews, and sales decks convert strictly inside your browser tab.",
      `Clean widescreen PDFs and clear limits: export PowerPoint files up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Send Investor Pitch Decks as Read-Only PDFs",
        text: "Lock slide alignment before emailing founders' decks so investors viewing on phones or macOS Preview see crisp, unshifted layouts.",
      },
      {
        title: "Convert Legacy .PPT Lecture Decks Into Handouts",
        text: "Turn older university .ppt teaching decks into lightweight PDFs students can annotate on tablets and laptops.",
      },
      {
        title: "Share Client Proposals & Sales Presentations",
        text: "Export polished PDF proposals that open instantaneously in browser tabs without requiring Microsoft PowerPoint installed.",
      },
      {
        title: "Prepare Printable Conference & Workshop Slides",
        text: "Convert slide decks to PDF first so print shops and office printers preserve margins and slide order accurately.",
      },
    ],
    faq: [
      {
        q: "Does PowerPoint to PDF accept both .ppt and .pptx files?",
        a: `Yes. PowerPoint to PDF accepts both modern .pptx and legacy PowerPoint 97–2003 .ppt presentations up to ${SITE_FACTS.maxFileSizeLabel} locally in your browser.`,
      },
      {
        q: "What is the difference between PowerPoint to PDF and PPTX to PDF?",
        a: "Both tools export a clean PDF locally in your browser. PowerPoint to PDF accepts both legacy .ppt and modern .pptx files, whereas PPTX to PDF limits the file picker strictly to modern .pptx files.",
      },
      {
        q: "Are my presentation slides uploaded to a server?",
        a: "No. Slide parsing and PDF assembly execute strictly inside your browser tab so unreleased strategies and client decks stay private on your device.",
      },
      {
        q: "Will animations or embedded videos play inside the exported PDF?",
        a: "No. PDF is a static document format, so each slide exports as a clean visual page without slide transitions or active video playback.",
      },
      {
        q: "Is PowerPoint to PDF free and watermark-free?",
        a: `Yes. Exported PDF decks never carry watermarks. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "pptx-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert PPTX to PDF Online",
    intro:
      `Scoped strictly to modern Office Open XML (.pptx) presentation files, this client-side pptx to pdf converter renders PresentationML slide decks at true aspect ratio with text and embedded media right inside your browser. Drop a .pptx export from Google Slides, Keynote, or PowerPoint 365 (up to ${SITE_FACTS.maxFileSizeLabel}) and download a clean PDF handout with zero watermarks.`,
    steps: [
      {
        title: "Choose Your .PPTX File (.pptx Only)",
        text: `Select a modern .pptx presentation file (up to ${SITE_FACTS.maxFileSizeLabel}). The dedicated OOXML picker accepts .pptx files exclusively for clean PresentationML workflows.`,
      },
      {
        title: "Confirm Aspect Ratio & Page Settings",
        text: "Choose Fit-to-Slide for native 16:9 presentation framing or A4/Letter sheets with Landscape or Auto orientation for printed packets.",
      },
      {
        title: "Parse PresentationML Slides in Your Browser",
        text: "Your browser unpacks the .pptx XML structure locally and lays out slide text, shapes, and embedded images onto PDF pages with zero server uploads.",
      },
      {
        title: "Save Your Fixed-Layout PDF",
        text: "Download the watermark-free PDF deck directly to your device for consistent sharing across browsers and mobile screens.",
      },
    ],
    whyUse: [
      "Dedicated .pptx-only OOXML scope: tailored specifically for modern .pptx exports from PowerPoint 365, Google Slides, Apple Keynote, and Canva.",
      "Private local PresentationML rendering: board decks and product roadmaps stay inside your browser tab without touching cloud servers.",
      `True-aspect slide export and clear allowances: convert .pptx files up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Export Google Slides & Keynote .PPTX Files to PDF",
        text: "Turn downloaded .pptx decks from Google Slides or Apple Keynote into fixed-layout PDFs ready for web portals and email distribution.",
      },
      {
        title: "Lock Modern PowerPoint 365 Widescreen Decks",
        text: "Freeze 16:9 widescreen slide proportions so external stakeholders see clean slides without installing Office fonts.",
      },
      {
        title: "Archive Training Modules & Onboarding Decks",
        text: "Convert .pptx SOPs and employee training presentations into lightweight PDFs for internal wikis and LMS platforms.",
      },
      {
        title: "Prepare Webinar Slide Handouts for Attendees",
        text: "Export clean post-webinar PDF decks attendees can download and view on any smartphone immediately.",
      },
    ],
    faq: [
      {
        q: "Which file format does PPTX to PDF accept?",
        a: `PPTX to PDF accepts modern Office Open XML .pptx presentations only (up to ${SITE_FACTS.maxFileSizeLabel}). If you also need to convert older PowerPoint 97–2003 .ppt files, use our PowerPoint to PDF converter.`,
      },
      {
        q: "How is PPTX to PDF different from PowerPoint to PDF?",
        a: "Both tools generate a PDF locally in your browser. PPTX to PDF is scoped strictly to modern .pptx files, while PowerPoint to PDF accepts both legacy .ppt and modern .pptx presentations.",
      },
      {
        q: "Does PPTX to PDF upload my presentation to external servers?",
        a: "No. Unpacking the .pptx file and generating the PDF happen entirely inside your browser tab on your device.",
      },
      {
        q: "Can I keep widescreen slide dimensions instead of forcing portrait pages?",
        a: "Yes. Select Fit page sizing or Landscape orientation to keep widescreen slides framed cleanly without awkward vertical whitespace.",
      },
      {
        q: "Is PPTX to PDF free and watermark-free?",
        a: `Yes. Exported PDFs never carry watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without logging in, and signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "pdf-to-powerpoint": {
    status: "approved",
    howToHeading: "How to Convert PDF to PowerPoint Online",
    intro:
      `Need to revive an exported pitch deck, webinar handout, or classroom slide packet inside Microsoft PowerPoint? Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into this browser-side pdf to powerpoint converter, choose Editable or Exact-Visual layout mode, convert directly on your device without server uploads, and download an editable .pptx deck with zero watermarks.`,
    steps: [
      {
        title: "Add Your PDF Slide Handout",
        text: `Select a PDF deck or report (up to ${SITE_FACTS.maxFileSizeLabel}). Password-protected PDFs can be unlocked locally in your browser tab before converting.`,
      },
      {
        title: "Choose Editable or Exact-Visual Mode",
        text: "Pick Editable mode when you want movable text blocks to update titles and bullets in PowerPoint, or Exact-Visual mode to preserve exact page visuals slide by slide.",
      },
      {
        title: "Generate PowerPoint Slides Locally",
        text: "Your browser maps each PDF page onto its own presentation slide inside a clean .pptx deck without uploading confidential materials.",
      },
      {
        title: "Download & Edit in Microsoft PowerPoint",
        text: "Save the watermark-free .pptx file straight to your device and open it immediately in Microsoft PowerPoint to customize themes, speaker notes, or slide order.",
      },
    ],
    whyUse: [
      "Two practical slide layout modes: switch between Editable slide text for revising headlines and bullets or Exact-Visual mode for faithful page-to-slide rendering.",
      "Zero server uploads for sensitive decks: client pitches, executive summaries, and class decks convert inside your browser tab on your own device.",
      `Clear limits and watermark-free .pptx output: convert PDFs up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Recover Lost PowerPoint Source Files From PDFs",
        text: "When only the finalized PDF version of last year's sales deck remains, convert it back to a PowerPoint deck so you can refresh dates and metrics.",
      },
      {
        title: "Turn PDF Reports Into Meeting Slide Decks",
        text: "Convert executive summaries and quarterly PDFs into individual slides you can present live in boardrooms or Zoom calls.",
      },
      {
        title: "Reuse Training Handouts & Course PDFs",
        text: "Bring professor-distributed PDF handouts into PowerPoint to add speaker notes, highlight slides, or reorganize study sections.",
      },
      {
        title: "Extract Individual Visual Slides From Brochures",
        text: "Convert multi-page PDF lookbooks into a slide deck so your marketing team can drop specific pages into wider presentations.",
      },
    ],
    faq: [
      {
        q: "What file format does PDF to PowerPoint export?",
        a: "PDF to PowerPoint outputs a standard .pptx presentation file that opens directly in Microsoft PowerPoint as well as Google Slides, Apple Keynote, and LibreOffice Impress.",
      },
      {
        q: "What is the difference between PDF to PowerPoint and PDF to PPTX on bg.tools?",
        a: "Both tools generate a .pptx deck locally using the same browser converter. This PDF to PowerPoint page is tailored for everyday Microsoft PowerPoint decks and presentations, while PDF to PPTX focuses on cross-platform OOXML .pptx compatibility across Google Slides, Keynote, and Impress.",
      },
      {
        q: "Should I select Editable or Exact-Visual layout mode?",
        a: "Choose Editable mode when you want to edit slide headlines and bullet copy directly. Choose Exact-Visual mode when preserving exact graphic placement on each slide matters most.",
      },
      {
        q: "Does PDF to PowerPoint upload my PDF to external servers?",
        a: "No. Slide extraction and .pptx packaging run strictly inside your browser tab so private decks stay on your device.",
      },
      {
        q: "Is PDF to PowerPoint free and watermark-free?",
        a: `Yes. Exported decks (up to ${SITE_FACTS.maxFileSizeLabel} input) never carry watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "pdf-to-pptx": {
    status: "approved",
    howToHeading: "How to Convert PDF to PPTX Online",
    intro:
      `Build portable Office Open XML (.pptx) presentation files straight from PDF documents using this browser-side pdf to pptx converter. Geared toward cross-platform slide workflows across Google Slides, Apple Keynote, LibreOffice Impress, and PowerPoint 365—load a PDF up to ${SITE_FACTS.maxFileSizeLabel}, select Editable or Exact-Visual mode, and save locally with no watermarks.`,
    steps: [
      {
        title: "Load Your Source PDF",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into the converter. Every page decodes locally inside your browser tab without uploading files.`,
      },
      {
        title: "Select Editable or Exact-Visual Slide Layout",
        text: "Pick Editable layout for adjustable text boxes suited to Google Slides and Keynote, or Exact-Visual mode when preserving visual page fidelity is top priority.",
      },
      {
        title: "Assemble Standards-Based .PPTX Locally",
        text: "Your browser packages slides into a modern PresentationML (.pptx) archive directly on your device with zero server transfer.",
      },
      {
        title: "Download & Import Into Your Slide Suite",
        text: "Save the watermark-free .pptx deck and import it cleanly into Google Slides, Apple Keynote, LibreOffice Impress, or Microsoft 365.",
      },
    ],
    whyUse: [
      "Cross-platform OOXML (.pptx) standard: opens reliably in Google Slides, macOS Keynote, Linux LibreOffice Impress, and Microsoft 365 without legacy binary issues.",
      "Editable and Exact-Visual modes in-browser: tailor the slide structure to your workflow while keeping files completely on your local device.",
      `Transparent limits and zero watermarks: convert PDFs up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Import PDF Decks Into Google Slides as .PPTX",
        text: "Upload the resulting .pptx file straight into Google Drive to collaborate on slides live with teammates across browsers.",
      },
      {
        title: "Open PDF Presentations in Apple Keynote & LibreOffice",
        text: "Convert shared PDF decks into the universal .pptx container so Mac and Linux presenters can refine slides natively.",
      },
      {
        title: "Meet Learning-Platform & Conference .PPTX Requirements",
        text: "Many event organizers and LMS portals specifically request modern .pptx uploads rather than raw PDFs.",
      },
      {
        title: "Repurpose Multi-Page PDFs Across Cloud Design Tools",
        text: "Import clean .pptx slide containers into Canva, Pitch, or Figma slide plugins for rapid redesign.",
      },
    ],
    faq: [
      {
        q: "Can I open the exported .pptx file in Google Slides and Apple Keynote?",
        a: "Yes. The output uses the modern Office Open XML (.pptx) container supported natively by Google Slides, Apple Keynote, LibreOffice Impress, and Microsoft PowerPoint.",
      },
      {
        q: "How is PDF to PPTX different from PDF to PowerPoint on bg.tools?",
        a: "Both tools produce a .pptx file locally using the same browser converter. PDF to PPTX is written for cross-platform OOXML .pptx workflows (Google Slides, Keynote, Impress), while PDF to PowerPoint focuses on everyday Microsoft PowerPoint decks.",
      },
      {
        q: "What do Editable and Exact-Visual layout modes do?",
        a: "Editable mode converts extracted text into editable slide elements you can revise in your presentation app. Exact-Visual mode prioritizes visual appearance slide by slide.",
      },
      {
        q: "Does PDF to PPTX send my file to external servers?",
        a: "No. Conversion executes locally in your browser tab so sensitive slide decks remain private on your device.",
      },
      {
        q: "What file size limit and free usage apply?",
        a: `You can convert PDFs up to ${SITE_FACTS.maxFileSizeLabel} with zero watermarks—${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day without signing in, or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens on a free account.`,
      },
    ],
  },

  "excel-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert Excel to PDF Online",
    intro:
      `Prevent wide financial sheets from splitting awkwardly across random printer pages when you share spreadsheets. This browser-side excel to pdf converter accepts modern .xlsx workbooks, legacy .xls spreadsheets, and .csv data files (up to ${SITE_FACTS.maxFileSizeLabel}), renders worksheets with auto-fitted columns, headers, and grid borders, and exports a clean Portrait or Landscape PDF locally with zero watermarks.`,
    steps: [
      {
        title: "Upload Your .XLSX, .XLS, or .CSV File",
        text: `Select a modern .xlsx workbook, legacy Excel 97–2003 .xls spreadsheet, or .csv table (up to ${SITE_FACTS.maxFileSizeLabel}). Your financial data stays strictly inside your browser tab.`,
      },
      {
        title: "Choose Portrait or Landscape Page Layout",
        text: "Switch to Landscape for wide multi-column ledgers or Portrait for compact invoices and lists, and choose A4, US Letter, or Fit sizing with custom margins.",
      },
      {
        title: "Render Auto-Fitted Worksheet Tables Locally",
        text: "Your browser reads all workbook sheets and formats headers, cell values, and grid borders cleanly onto paginated PDF sheets with zero cloud upload.",
      },
      {
        title: "Download Your Shareable PDF Ledger",
        text: "Save the finished PDF straight to your device—watermark-free and ready for clients, auditors, or printing.",
      },
    ],
    whyUse: [
      "Broad Excel intake (.xlsx, .xls, and .csv): convert modern workbooks, legacy Excel 97–2003 files, and raw CSV exports in one browser tool.",
      "Auto-fitted columns and crisp grid borders: render wide spreadsheets into readable Landscape or Portrait PDF tables without manually wrestling with print areas.",
      `Private local conversion for financial data: payroll sheets, budgets, and client quotes (up to ${SITE_FACTS.maxFileSizeLabel}) never leave your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Export Financial Statements & Budgets as Read-Only PDFs",
        text: "Lock monthly P&L statements, cash-flow sheets, and expense ledgers so stakeholders cannot accidentally break formulas.",
      },
      {
        title: "Convert Legacy .XLS & .CSV Exports Into Clean Reports",
        text: "Turn older .xls accounting files or ERP .csv downloads into neatly bordered PDF tables suitable for email attachments.",
      },
      {
        title: "Fit Wide Spreadsheets Onto Landscape A4 or Letter Pages",
        text: "Switch orientation to Landscape so 10-column schedules, price lists, and inventory rosters remain legible on printed pages.",
      },
      {
        title: "Share Client Quotes, Schedules & Timesheets",
        text: "Send clean, printable PDF versions of Excel estimates and project timelines that open cleanly on phones.",
      },
    ],
    faq: [
      {
        q: "Which spreadsheet formats does Excel to PDF accept?",
        a: `Excel to PDF accepts modern .xlsx workbooks, legacy Excel 97–2003 .xls files, and .csv spreadsheets up to ${SITE_FACTS.maxFileSizeLabel} locally in your browser.`,
      },
      {
        q: "What is the difference between Excel to PDF and XLSX to PDF?",
        a: "Both tools generate a clean PDF locally in your browser. Excel to PDF accepts .xlsx, legacy .xls, and .csv files in one picker, whereas XLSX to PDF restricts uploads strictly to modern .xlsx workbooks.",
      },
      {
        q: "Are my spreadsheets uploaded to a server?",
        a: "No. Parsing worksheets and rendering PDF tables run strictly inside your browser tab so sensitive financial numbers never leave your device.",
      },
      {
        q: "Can I render wide Excel sheets in Landscape orientation?",
        a: "Yes. Select Landscape orientation along with A4, Letter, or Fit page sizing to give wide column tables comfortable horizontal room.",
      },
      {
        q: "Is Excel to PDF free and watermark-free?",
        a: `Yes. Exported PDFs never carry watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "xlsx-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert XLSX to PDF Online",
    intro:
      `Lock wide columns, multi-tab budgets, and shift rosters into clean printable pages with this .xlsx-only xlsx to pdf tool. Built strictly for modern .xlsx spreadsheets (up to ${SITE_FACTS.maxFileSizeLabel}), it renders bordered Portrait or Landscape PDFs inside your tab so numbers stay fixed on paper and mobile screens with zero watermarks.`,
    steps: [
      {
        title: "Select Your .XLSX Workbook (.xlsx Only)",
        text: `Choose a modern .xlsx spreadsheet (up to ${SITE_FACTS.maxFileSizeLabel}). This OOXML-only picker accepts .xlsx files exclusively for clean modern workbook workflows.`,
      },
      {
        title: "Set Landscape or Portrait Page Layout",
        text: "Choose Landscape for wide multi-column workbooks or Portrait for narrow tables, plus A4, US Letter, or Fit page dimensions and margins.",
      },
      {
        title: "Convert Multi-Sheet .XLSX Tables Locally",
        text: "Your browser unpacks the .xlsx XML worksheets locally and renders clean headers, auto-fitted columns, and bordered rows with zero server uploads.",
      },
      {
        title: "Download Your Formatted PDF Tables",
        text: "Save the finished PDF straight to your device—watermark-free and ready for distribution or printing.",
      },
    ],
    whyUse: [
      "Strict .xlsx-only OOXML input scope: built specifically for modern .xlsx files exported from Google Sheets, Microsoft 365, Apple Numbers, and LibreOffice Calc.",
      "Zero server uploads for private workbooks: SpreadsheetML parsing and PDF table layout execute strictly inside your browser tab.",
      `Clean multi-sheet pagination and clear limits: convert .xlsx files up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Convert Google Sheets & Numbers .XLSX Exports to PDF",
        text: "Turn downloaded .xlsx workbooks into clean, printable PDF tables without installing desktop Excel.",
      },
      {
        title: "Publish Multi-Sheet Inventory & Pricing Tables",
        text: "Format multi-tab .xlsx catalogs into crisp bordered PDFs customers and vendors can read on any device.",
      },
      {
        title: "Archive Monthly KPI & Analytics Workbooks",
        text: "Freeze modern .xlsx dashboards and reporting tables into static PDFs for quarterly board packs and compliance folders.",
      },
      {
        title: "Print Wide Schedules & Rosters Cleanly",
        text: "Use Landscape A4 or Letter layouts to prevent awkward right-edge column cutoffs when printing shift rosters or class timetables.",
      },
    ],
    faq: [
      {
        q: "Which files does XLSX to PDF accept?",
        a: `XLSX to PDF accepts modern Office Open XML .xlsx workbooks only (up to ${SITE_FACTS.maxFileSizeLabel}). If you also need to convert older .xls spreadsheets or .csv files, use our Excel to PDF converter.`,
      },
      {
        q: "How is XLSX to PDF different from Excel to PDF?",
        a: "Both tools produce a formatted PDF locally in your browser. XLSX to PDF restricts the file picker strictly to modern .xlsx files, while Excel to PDF accepts .xlsx, legacy .xls, and .csv files.",
      },
      {
        q: "Does XLSX to PDF upload my workbook to external servers?",
        a: "No. Worksheet parsing and PDF generation run completely inside your browser tab on your own device.",
      },
      {
        q: "Does it handle workbooks with multiple sheets?",
        a: "Yes. Multi-sheet .xlsx workbooks are rendered cleanly across paginated PDF pages in either Portrait or Landscape orientation.",
      },
      {
        q: "Is XLSX to PDF free and watermark-free?",
        a: `Yes. Exported PDFs never carry watermarks. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "pdf-to-excel": {
    status: "approved",
    howToHeading: "How to Convert PDF to Excel Online",
    intro:
      `Retyping rows of numbers from bank statements, supplier invoices, and expense reports wastes hours and introduces copy errors. Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into this browser-side pdf to excel converter, choose per-page worksheets or a single combined sheet, extract tabular rows locally with zero server uploads, and open the generated .xlsx file right inside Microsoft Excel with no watermarks.`,
    steps: [
      {
        title: "Load Your Tabular PDF Statement or Invoice",
        text: `Drop a PDF containing tables, statements, or price lists (up to ${SITE_FACTS.maxFileSizeLabel}) into the converter. Locked PDFs prompt for local unlock in your browser.`,
      },
      {
        title: "Choose Per-Page or Single-Sheet Grouping",
        text: "Select Per-Page mode to place each PDF page on its own Excel worksheet tab, or Single-Sheet mode to stack multi-page tables into one continuous sheet.",
      },
      {
        title: "Extract Rows & Columns Locally",
        text: "Your browser reads PDF text coordinates locally to reconstruct rows and columns into an Excel (.xlsx) workbook without uploading financial records.",
      },
      {
        title: "Download & Analyze in Microsoft Excel",
        text: "Save the watermark-free .xlsx workbook to your device and open it straight in Microsoft Excel for sorting, totals, and pivot tables.",
      },
    ],
    whyUse: [
      "Per-page or single-sheet Excel organization: stack long multi-page bank statements onto one worksheet for easy SUM formulas, or split each PDF page into its own tab.",
      "Zero cloud uploads for confidential finances: bank statements, payroll PDFs, and vendor invoices extract strictly inside your browser tab.",
      `Clear limits and watermark-free .xlsx output: convert PDFs up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Convert PDF Bank & Card Statements to Excel",
        text: "Pull transaction dates, descriptions, and amounts into one continuous Excel sheet for reconciliation and budgeting.",
      },
      {
        title: "Extract Line Items From Supplier Invoices & POs",
        text: "Move itemized invoice tables out of locked PDFs into Excel spreadsheets for bookkeeping and tax prep.",
      },
      {
        title: "Import Vendor Price Lists & Product Catalogs",
        text: "Convert SKU tables and wholesale rate sheets into sortable Excel columns without manual data entry.",
      },
      {
        title: "Audit Financial Reports & Survey Tables",
        text: "Extract published tabular datasets from quarterly PDF reports so you can chart and filter numbers in Excel.",
      },
    ],
    faq: [
      {
        q: "What file format does PDF to Excel export?",
        a: "PDF to Excel outputs a standard .xlsx spreadsheet workbook that opens natively in Microsoft Excel as well as Google Sheets, LibreOffice Calc, and Apple Numbers.",
      },
      {
        q: "What is the difference between PDF to Excel and PDF to XLSX on bg.tools?",
        a: "Both tools generate an .xlsx workbook locally using the same browser converter. PDF to Excel is tailored for everyday Microsoft Excel tasks like bank statements and invoices, while PDF to XLSX focuses on cross-platform OOXML .xlsx workflows across Google Sheets, LibreOffice Calc, and BI imports.",
      },
      {
        q: "What is the difference between Per-Page and Single-Sheet mode?",
        a: "Per-Page mode creates a separate worksheet tab for every PDF page. Single-Sheet mode combines all extracted rows into one continuous sheet, which is handy for multi-page statements.",
      },
      {
        q: "Does PDF to Excel upload my financial statements to a server?",
        a: "No. Extraction and .xlsx creation run strictly inside your browser tab, so private statements stay on your device.",
      },
      {
        q: "Is PDF to Excel free and watermark-free?",
        a: `Yes. Exported workbooks (up to ${SITE_FACTS.maxFileSizeLabel} input) never carry watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without logging in, and signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "pdf-to-xlsx": {
    status: "approved",
    howToHeading: "How to Convert PDF to XLSX Online",
    intro:
      `Generate clean Office Open XML (.xlsx) workbooks from structured PDF tables directly inside your browser with this client-side pdf to xlsx tool. Built for analysts and teams importing standard .xlsx files into Google Sheets, LibreOffice Calc, Apple Numbers, or BI pipelines—drop a PDF up to ${SITE_FACTS.maxFileSizeLabel}, pick Per-Page or Single-Sheet layout, and save locally without watermarks.`,
    steps: [
      {
        title: "Select Your Structured PDF",
        text: `Load a digital PDF with tabular data (up to ${SITE_FACTS.maxFileSizeLabel}). All parsing stays strictly inside your browser tab with no remote upload.`,
      },
      {
        title: "Pick Per-Page Tabs or Single-Sheet Output",
        text: "Choose Per-Page mode to mirror PDF pagination as separate OOXML worksheet tabs, or Single-Sheet mode to consolidate tabular rows into one sheet.",
      },
      {
        title: "Build Standards-Based .XLSX Locally",
        text: "Your browser packages detected rows and cells into a clean SpreadsheetML (.xlsx) file directly on your device.",
      },
      {
        title: "Save & Import Into Your Spreadsheet Suite",
        text: "Download the watermark-free .xlsx workbook and open it cleanly in Google Sheets, LibreOffice Calc, Apple Numbers, Power BI, or Excel.",
      },
    ],
    whyUse: [
      "Portable OOXML (.xlsx) container: imports cleanly into Google Sheets, LibreOffice Calc, Apple Numbers, Python/pandas scripts, and cloud BI dashboards.",
      "Flexible sheet grouping locally in-browser: toggle between Per-Page tabs and Single-Sheet consolidation without uploading internal datasets to remote storage.",
      `Predictable limits and zero watermarks: convert PDFs up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Import Tabular PDFs Into Google Sheets as .XLSX",
        text: "Upload the exported .xlsx workbook straight into Google Drive to collaborate on live formulas, filters, and shared charts.",
      },
      {
        title: "Open Extracted Tables in LibreOffice Calc & Apple Numbers",
        text: "Work with structured PDF data on Linux or macOS without requiring a Microsoft Office desktop license.",
      },
      {
        title: "Feed Clean .XLSX Datasets Into BI & Data Pipelines",
        text: "Generate standardized .xlsx files ready for Power BI, Looker Studio, Tableau, or pandas ingestion scripts.",
      },
      {
        title: "Consolidate Multi-Page Reference Tables Into One Sheet",
        text: "Use Single-Sheet mode to flatten multi-page PDF directories or logs into one clean tabular dataset.",
      },
    ],
    faq: [
      {
        q: "Does the exported .xlsx work in Google Sheets, LibreOffice Calc, and Apple Numbers?",
        a: "Yes. The output uses the standard Office Open XML (.xlsx) workbook format supported natively across Google Sheets, LibreOffice Calc, Apple Numbers, and Microsoft Excel.",
      },
      {
        q: "How is PDF to XLSX different from PDF to Excel on bg.tools?",
        a: "Both tools produce an .xlsx file locally using the same browser converter. PDF to XLSX is written for the modern .xlsx OOXML workbook format across Google Sheets, LibreOffice, and BI tools, while PDF to Excel focuses on everyday Microsoft Excel statements and invoices.",
      },
      {
        q: "Can I combine all PDF pages onto one .xlsx worksheet?",
        a: "Yes. Switch Sheet Mode to Single-Sheet to place every extracted row onto one continuous tab, or keep Per-Page mode to give each PDF page its own tab.",
      },
      {
        q: "Does PDF to XLSX upload my data to a server?",
        a: "No. Extraction and .xlsx workbook creation happen strictly inside your browser tab on your device.",
      },
      {
        q: "What file size limit and free allowance apply?",
        a: `You can convert PDFs up to ${SITE_FACTS.maxFileSizeLabel} with zero watermarks—${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day without signing in, or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens on a free account.`,
      },
    ],
  },

  // === BATCH 4 — INVOICE PAIR + HIGH-IMPRESSION & PROTECTED TOOLS (16 TOOLS, APPROVED) ===
  "create-invoice": {
    status: "approved",
    howToHeading: "How to Create an Invoice PDF Online",
    intro:
      `Draft clean client bills without fighting spreadsheet borders using this browser-based free invoice generator. Enter your business and client details, upload an optional company logo, add itemized line rows with quantities, discounts, and GST or VAT tax percentages, pick your billing currency, and export a formatted A4 PDF invoice directly on your device with zero watermarks.`,
    steps: [
      {
        title: "Enter Business, Client & Currency Details",
        text: "Fill in your company name, optional logo, client billing address, invoice number, issue and due dates, and preferred currency right inside your browser tab.",
      },
      {
        title: "Add Line Items, Discounts & Tax Rates",
        text: "Insert products or billable hours with unit rates and quantities, apply percentage or flat discounts, and set GST or VAT tax rates so subtotals and grand totals calculate automatically.",
      },
      {
        title: "Review Live A4 Preview & Payment Notes",
        text: "Add payment instructions, bank references, or footer notes while inspecting the live A4 layout to verify spacing and line totals.",
      },
      {
        title: "Download Your A4 PDF Invoice",
        text: "Generate and save the finished A4 PDF invoice locally via client-side pdf-lib with zero watermarks and zero server uploads.",
      },
    ],
    whyUse: [
      "Visual A4 PDF invoice builder in-browser: add logos, itemized lines, discounts, GST/VAT calculations, and custom payment notes with live total math.",
      "Private local generation: client names, line-item rates, and bank payment details stay strictly inside your browser tab rather than being stored in a third-party accounting cloud.",
      `No watermarks and clear daily access: generate clean A4 PDF invoices locally with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Freelance & Consulting Project Billing",
        text: "Create crisp milestone or hourly A4 PDF invoices for design, engineering, writing, and photography clients in minutes.",
      },
      {
        title: "Small-Business & Agency Client Estimates",
        text: "Add your business logo, itemized deliverables, tax percentages, and net-14 payment notes before emailing a polished PDF bill.",
      },
      {
        title: "GST or VAT Itemized Service Bills",
        text: "Calculate line-level tax percentages and totals cleanly on printable A4 sheets without manual spreadsheet formulas.",
      },
      {
        title: "Quick One-Off Printable Receipts",
        text: "Produce a structured A4 PDF receipt for equipment sales, workshops, or coaching sessions without signing up for monthly bookkeeping software.",
      },
    ],
    faq: [
      {
        q: "What file format does Free Invoice Generator output?",
        a: "It generates a formatted A4 PDF invoice locally in your browser using client-side pdf-lib. It outputs a visual PDF only—not structured XML.",
      },
      {
        q: "How is Free Invoice Generator different from PDF Invoice to E-Invoice?",
        a: "Free Invoice Generator builds a visual A4 PDF invoice from scratch for emailing or printing. If you need a structured XML electronic invoice (XRechnung 3.0, OASIS UBL 2.1, Peppol BIS 3.0) or a ZUGFeRD / Factur-X hybrid PDF/A-3 file, use our PDF Invoice to E-Invoice tool.",
      },
      {
        q: "Are my invoice amounts and client details sent to a server?",
        a: "No. Everything is rendered locally inside your browser tab so sensitive billing details stay on your device.",
      },
      {
        q: "Does this tool guarantee tax-authority compliance in my country?",
        a: "No. The generator formats standard visual A4 PDF invoices with editable tax and note fields, so always verify that your invoice numbers, tax IDs, and required disclosures match your local accountant or jurisdiction's rules.",
      },
      {
        q: "Is Free Invoice Generator free and watermark-free?",
        a: `Yes. Exported A4 PDF invoices never carry watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "pdf-invoice-to-einvoice": {
    status: "approved",
    howToHeading: "How to Convert a PDF Invoice to an Electronic Invoice (E-Invoice)",
    intro:
      `When a client or accounting workflow asks for a structured electronic invoice instead of a plain PDF, this browser-side pdf invoice to e-invoice studio parses an uploaded PDF invoice (up to ${SITE_FACTS.maxFileSizeLabel}) into 12 editable billing sections. Review seller, buyer, tax, and line-item values, optionally save a JSON profile, and generate files in the ZUGFeRD / Factur-X hybrid PDF/A-3, XRechnung 3.0 (UBL 2.1), OASIS UBL 2.1, or Peppol BIS 3.0 XML formats locally.`,
    steps: [
      {
        title: "Upload Your Source PDF Invoice",
        text: `Drop an existing PDF invoice (up to ${SITE_FACTS.maxFileSizeLabel}) into the e-invoicing studio. Text parsing extracts seller, buyer, line-item, and tax values into editable cards inside your browser tab.`,
      },
      {
        title: "Review & Edit the 12 Structured Invoice Cards",
        text: "Check parsed totals, tax breakdowns, currency, language (EN, DE, or FR), and optional biller logo, fix any extracted fields, run the built-in field completeness check, or export/import a JSON data profile.",
      },
      {
        title: "Choose Your E-Invoice Output Format",
        text: "Select ZUGFeRD / Factur-X hybrid PDF/A-3 (PDF with embedded factur-x.xml) or standalone XML in XRechnung 3.0 (UBL 2.1), OASIS UBL 2.1, or Peppol BIS Billing 3.0 format.",
      },
      {
        title: "Download Your Electronic Invoice Locally",
        text: "Save the generated hybrid PDF/A-3 or XML e-invoice directly from your browser with zero server uploads and zero watermarks.",
      },
    ],
    whyUse: [
      "Four real structured e-invoicing outputs: generates ZUGFeRD / Factur-X hybrid PDF/A-3 (embedded factur-x.xml) or standalone XML in XRechnung 3.0 (UBL 2.1), OASIS UBL 2.1, and Peppol BIS 3.0 formats.",
      "Editable 12-card studio with JSON profiles & field check: refine extracted PDF fields in EN, DE, or FR, run the built-in completeness check, and reuse JSON profiles locally.",
      `Browser-side privacy for accounting documents: uploaded PDF invoices (up to ${SITE_FACTS.maxFileSizeLabel}) stay on your device, with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Generate ZUGFeRD / Factur-X Hybrid PDF/A-3 Electronic Invoices",
        text: "Attach structured factur-x.xml data inside a PDF/A-3 file so both accounting software and human reviewers can open the same electronic invoice.",
      },
      {
        title: "Export Standalone OASIS UBL 2.1 & Peppol BIS 3.0 XML",
        text: "Convert an uploaded visual PDF bill into structured UBL 2.1 or Peppol BIS 3.0 XML files formatted for B2B e-invoicing imports.",
      },
      {
        title: "Create XRechnung 3.0 (UBL 2.1) Format XML Files",
        text: "Extract fields from an existing PDF invoice, review required buyer and seller identifiers, and output standalone XML in the XRechnung 3.0 (UBL 2.1) format.",
      },
      {
        title: "Reuse Saved JSON Profiles Across Repeat E-Invoicing Runs",
        text: "Export your edited billing profile as JSON locally so repeat supplier and buyer details reload cleanly on your next PDF conversion.",
      },
    ],
    faq: [
      {
        q: "Which electronic invoice formats does PDF Invoice to E-Invoice generate?",
        a: "It generates files in four formats exposed in the studio: ZUGFeRD / Factur-X hybrid PDF/A-3 (PDF with embedded factur-x.xml), XRechnung 3.0 (UBL 2.1) XML, OASIS UBL 2.1 XML, and Peppol BIS Billing 3.0 XML.",
      },
      {
        q: "Does this tool convert an uploaded PDF invoice or create one from scratch?",
        a: "It is designed around uploading an existing PDF invoice (up to 30 MB) to extract billing data into 12 editable structured cards for e-invoicing XML or hybrid PDF/A-3 export. If you want to design a visual A4 PDF invoice from scratch without XML, use our Free Invoice Generator.",
      },
      {
        q: "Should I validate exported e-invoice XML before sending it to a buyer or portal?",
        a: "Yes. While the studio includes a built-in field completeness check and formats files in ZUGFeRD, XRechnung 3.0, UBL 2.1, and Peppol BIS 3.0 syntax, it does not replace official third-party validation—always verify output files with your recipient's or portal's validator.",
      },
      {
        q: "Are my uploaded PDF invoices sent to external servers?",
        a: "No. PDF text extraction, form editing, and XML or hybrid PDF/A-3 generation run strictly inside your browser tab on your device.",
      },
      {
        q: "What file size limit and free usage apply?",
        a: `You can upload PDF invoices up to ${SITE_FACTS.maxFileSizeLabel} with zero watermarks—${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day without signing in, or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
      },
    ],
  },

  "image-to-excel": {
    status: "approved",
    howToHeading: "How to Convert an Image to Excel Online",
    intro:
      `Move photographed price lists, printed ledgers, and table screenshots straight into a spreadsheet using this browser-based image to excel converter. Upload a PNG, JPG, or WebP picture (up to ${SITE_FACTS.maxFileSizeLabel}), extract table rows via OCR into editable spreadsheet cells—or embed the visual directly inside an .xlsx sheet—and download a clean Excel workbook locally with zero watermarks.`,
    steps: [
      {
        title: "Upload Your Table Photo or Screenshot",
        text: `Drop a PNG, JPG, or WebP image (up to ${SITE_FACTS.maxFileSizeLabel}) into the workspace. Clear, straight, high-contrast table screenshots give the cleanest column alignment.`,
      },
      {
        title: "Select OCR Language & Table Options",
        text: "Pick the document language so optical character recognition parses numbers, dates, and column labels accurately inside your browser tab.",
      },
      {
        title: "Build Editable .XLSX Rows Locally",
        text: "The converter maps detected text lines into spreadsheet columns and builds an Office Open XML (.xlsx) workbook directly on your device.",
      },
      {
        title: "Download & Open in Excel or Google Sheets",
        text: "Save the watermark-free .xlsx file and open it immediately in Microsoft Excel, Google Sheets, or LibreOffice Calc for sorting and formulas.",
      },
    ],
    whyUse: [
      "OCR table extraction to real .xlsx workbooks: converts printed table rows from screenshots and scans into spreadsheet cells you can edit and sum.",
      "Local client-side spreadsheet assembly: builds .xlsx files directly inside your browser tab so financial screenshots and inventory lists stay private.",
      `Clear upload limits and watermark-free output: convert PNG, JPG, and WebP images up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Screenshot to Excel for Reports & Dashboards",
        text: "Turn non-selectable web dashboard tables or slide screenshots into editable Excel rows without retyping every cell.",
      },
      {
        title: "Digitize Printed Price Lists & Inventory Sheets",
        text: "Photograph supplier rate cards or warehouse count sheets and move the rows into an .xlsx workbook for quick filtering.",
      },
      {
        title: "Capture Paper Receipts & Expense Logs",
        text: "Extract tabular itemized bills into Excel so totals and category sums can be audited cleanly.",
      },
      {
        title: "Convert Multi-Column Notes Into Google Sheets",
        text: "Export a standard .xlsx file ready to import into Google Sheets or LibreOffice Calc across any operating system.",
      },
    ],
    faq: [
      {
        q: "Does Image to Excel extract editable cells or just paste a picture?",
        a: "It runs OCR text extraction to parse detected lines into editable .xlsx spreadsheet rows, and also supports embedding the visual directly into an Excel sheet when needed.",
      },
      {
        q: "Which image formats and file size limit are supported?",
        a: `You can upload PNG, JPG, and WebP files up to ${SITE_FACTS.maxFileSizeLabel} and download an Office Open XML (.xlsx) workbook with no watermarks.`,
      },
      {
        q: "How can I get cleaner column alignment from a table photo?",
        a: "Crop away non-table margins first, keep rows horizontal rather than tilted, and use evenly lit, high-contrast screenshots or scans before running OCR.",
      },
      {
        q: "Does the exported .xlsx work in Google Sheets and LibreOffice Calc?",
        a: "Yes. The output uses standard .xlsx format compatible with Microsoft Excel, Google Sheets, LibreOffice Calc, and Apple Numbers.",
      },
      {
        q: "Is Image to Excel free to use?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "binary-to-image": {
    status: "approved",
    howToHeading: "How to Convert Binary to an Image Online",
    intro:
      `Reconstruct viewable graphics from raw 0-and-1 bitstreams with this browser-based binary to image decoder. Paste 8-bit binary byte strings or load a text file locally inside your tab to detect PNG, JPG, WebP, GIF, or BMP headers automatically, preview the restored picture live, and download it cleanly without server uploads or watermarks.`,
    steps: [
      {
        title: "Paste Binary 0/1 Bits or Load a Text File",
        text: "Paste space-, comma-, newline-, or unseparated 8-bit binary bytes into the input box—or upload a saved text file—right inside your browser tab.",
      },
      {
        title: "Auto-Detect Image Signature Locally",
        text: "The decoder groups 8-bit binary bytes into raw octets and inspects magic bytes (PNG, JPEG, WebP, GIF, BMP) locally on your device without network transfer.",
      },
      {
        title: "Inspect Live Reconstructed Preview",
        text: "Verify pixel dimensions and visual integrity directly in the preview panel to confirm your bitstream decoded without truncation.",
      },
      {
        title: "Download Your Decoded Picture",
        text: "Save the restored PNG or JPG image locally to your device with zero watermarks added.",
      },
    ],
    whyUse: [
      "Flexible delimiter parsing: handles space-separated, comma-separated, newline-delimited, or continuous 8-bit binary sequences cleanly.",
      "100% browser-side decoding: raw binary dumps from CS labs, network captures, and firmware tests stay strictly inside your tab.",
      `Instant preview and watermark-free download: decode binary streams locally with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Verify Binary Byte Streams in Computer Science Labs",
        text: "Check whether an 8-bit binary encoding exercise or custom encoder produces a valid PNG or JPEG header and viewable image.",
      },
      {
        title: "Decode Binary Payloads From Logs & Test Fixtures",
        text: "Paste raw binary sequences from serial monitors, CTF challenges, or automated test snapshots to inspect the embedded picture immediately.",
      },
      {
        title: "Round-Trip Test With Image to Binary",
        text: "Pair with our Image to Binary converter to demonstrate lossless binary encoding and decoding visually in classrooms or tutorials.",
      },
      {
        title: "Recover Embedded Graphics From Bit-Level Exports",
        text: "Reassemble binary byte dumps back into downloadable PNG or JPG assets without writing a custom Python script.",
      },
    ],
    faq: [
      {
        q: "What binary input formats can Binary to Image decode?",
        a: "Paste 8-bit binary byte strings separated by spaces, commas, newlines, or no delimiter at all. The decoder converts each 8-bit group into bytes and renders valid PNG, JPG, WebP, GIF, or BMP data.",
      },
      {
        q: "Why did my binary string fail to show an image?",
        a: "An image requires a valid file header (such as PNG 89 50 4E 47 or JPEG FF D8 FF) and a complete byte count divisible by 8. Truncated snippets or plain text bits will not form a valid raster image.",
      },
      {
        q: "Does Binary to Image upload my data to a server?",
        a: "No. Decoding runs completely inside your browser tab using client-side JavaScript so your payloads never leave your device.",
      },
      {
        q: "Can I also convert an existing picture into 0s and 1s?",
        a: "Yes. Use our companion Image to Binary tool to export any PNG, JPG, WebP, GIF, or BMP file into space-, comma-, newline-, or unseparated binary strings.",
      },
      {
        q: "Is Binary to Image free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "html-to-image": {
    status: "approved",
    howToHeading: "How to Convert HTML to an Image Online",
    intro:
      `Turn styled HTML cards, email headers, invoices, and UI snippets into crisp shareable pictures with this browser-side html to image converter. Paste raw HTML/CSS markup or open the full-screen code editor, configure canvas width, height, and background color, preview the rendered output live, and export a clean PNG or JPG locally with zero watermarks.`,
    steps: [
      {
        title: "Paste HTML & Inline CSS Markup",
        text: "Paste your HTML snippet directly into the editor (or launch the full-screen HTML editor) right inside your browser tab.",
      },
      {
        title: "Set Canvas Width, Height & Background Color",
        text: "Customize render dimensions and choose a solid backdrop color so cards, banners, or code blocks frame cleanly without clipping.",
      },
      {
        title: "Pick PNG or JPG Output & Preview Live",
        text: "Inspect the rendered visual directly in the preview canvas and toggle between PNG (crisp UI text and lines) or JPG (compact photographic sharing).",
      },
      {
        title: "Download Your Rendered Image",
        text: "Save the generated PNG or JPG straight to your device locally—watermark-free and ready for social posts, docs, or slide decks.",
      },
    ],
    whyUse: [
      "Custom viewport dimensions and background control: set exact pixel width, height, and backdrop color alongside a full-screen HTML editor.",
      "Local in-browser canvas rendering: prototype UI cards, internal badges, and HTML email components without sending markup to external screenshot APIs.",
      `Crisp PNG and JPG exports: capture styled snippets locally with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in and zero watermarks.`,
    ],
    useCases: [
      {
        title: "HTML to PNG for Social Cards & Open Graph Previews",
        text: "Render styled HTML/CSS templates into exact 1200×630 PNG share cards for blogs, newsletters, and social announcements.",
      },
      {
        title: "Capture HTML Email Snippets & Badges",
        text: "Convert promo banners, event passes, or formatted HTML tables into portable PNG or JPG attachments that display identically everywhere.",
      },
      {
        title: "Turn Styled Tables & Invoices Into Pictures",
        text: "Snapshot clean HTML pricing grids or comparison tables for slide decks, Notion docs, and GitHub READMEs.",
      },
      {
        title: "Generate Visual Mockups From Frontend Code",
        text: "Share quick static visual previews of HTML/CSS components with clients or teammates without deploying a staging URL.",
      },
    ],
    faq: [
      {
        q: "Can I choose between PNG and JPG output formats?",
        a: "Yes. Toggle between PNG (recommended for sharp text, UI borders, and cards) and JPG (smaller file sizes for web sharing) before downloading.",
      },
      {
        q: "Can I customize the output width, height, and background color?",
        a: "Yes. Set custom pixel width and height dimensions and pick your canvas background color before rendering the HTML snippet locally.",
      },
      {
        q: "Why don't external third-party images or blocked fonts always load?",
        a: "Browser security rules (CORS) prevent local Canvas rendering from reading external cross-origin assets that disallow sharing. Inline CSS styles and data-URI images render most reliably.",
      },
      {
        q: "Does HTML to Image upload my code to a server?",
        a: "No. Rendering happens locally inside your browser tab so private templates and internal UI snippets stay on your device.",
      },
      {
        q: "Is HTML to Image free and watermark-free?",
        a: `Yes. Exported PNG and JPG files never carry watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "base64-to-image": {
    status: "approved",
    howToHeading: "How to Decode Base64 to an Image Online",
    intro:
      `Inspect API responses, CSS inline icons, and email payload attachments quickly with this browser-side base64 to image decoder. Paste a raw Base64 string, drop a .txt/.b64 file, or paste a full data:image/... URI to preview decoded dimensions live, choose PNG, JPG, or WebP output with adjustable quality, copy the image, or download locally with zero watermarks.`,
    steps: [
      {
        title: "Paste Base64 Text or Drop a .TXT/.B64 File",
        text: "Paste a raw Base64 payload or complete data URI (such as data:image/png;base64,...)—or load a text file containing Base64—directly in your browser tab.",
      },
      {
        title: "Inspect Live Decoded Image & Metadata",
        text: "The decoder validates the payload locally, renders the restored picture immediately, and displays decoded image details.",
      },
      {
        title: "Choose PNG, JPG, or WebP Export & Quality",
        text: "Select PNG for lossless transparency, or switch to JPG or WebP and tune the output quality slider to balance visual clarity and byte size.",
      },
      {
        title: "Copy Image or Download Locally",
        text: "Copy the decoded picture straight to your clipboard or download the PNG, JPG, or WebP file directly to your device with zero watermarks.",
      },
    ],
    whyUse: [
      "Supports both raw Base64 strings and full Data URIs: paste strings straight from JSON API logs, HTML img tags, CSS rules, or .txt/.b64 files.",
      "Flexible PNG, JPG, and WebP re-export with quality control: convert decoded Base64 payloads into your target web format and copy to clipboard in one click.",
      `100% client-side privacy: sensitive tokens, screenshots, and API payloads decode strictly inside your browser tab with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Debug JSON API & Webhook Image Payloads",
        text: "Verify Base64-encoded thumbnails, signatures, or receipts returned by REST APIs without writing a throwaway Node or Python decoder.",
      },
      {
        title: "Extract Inline CSS & HTML Data-URI Icons",
        text: "Paste a data:image/png;base64 string from a stylesheet or HTML email template to recover a standalone PNG, JPG, or WebP file.",
      },
      {
        title: "Convert Base64 Strings to Transparent PNG or WebP",
        text: "Decode Base64 artwork and immediately re-export it as compact WebP or standard JPG with custom compression quality.",
      },
      {
        title: "Inspect Base64 Files Saved as .TXT or .B64",
        text: "Drop saved text logs containing encoded image strings to render and download the picture locally.",
      },
    ],
    faq: [
      {
        q: "Do I need the data:image/png;base64, prefix or does raw Base64 work too?",
        a: "Both work. You can paste a full Data URI with its MIME prefix or a raw Base64 string, and the decoder strips whitespace and detects the image format automatically.",
      },
      {
        q: "Which formats can I download after decoding Base64?",
        a: "You can export the decoded image as PNG, JPG, or WebP (with an adjustable quality slider for JPG and WebP), or copy the decoded image straight to your clipboard.",
      },
      {
        q: "Are my Base64 strings sent to a remote server?",
        a: "No. Decoding and image export run strictly inside your browser tab so private API payloads and screenshots stay on your device.",
      },
      {
        q: "Can I also convert an image into a Base64 string?",
        a: "Yes. Use our companion Image to Base64 encoder to generate raw Base64 strings and ready-to-paste HTML/CSS Data URIs locally.",
      },
      {
        q: "Is Base64 to Image free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "image-to-powerpoint": {
    status: "approved",
    howToHeading: "How to Convert an Image to PowerPoint Online",
    intro:
      `Turn product photos, UI mockups, and whiteboard screenshots into presentation slides without opening desktop Office using this browser-side image to powerpoint converter. Upload a PNG, JPG, or WebP file (up to ${SITE_FACTS.maxFileSizeLabel}), generate a clean .pptx slide locally—either with OCR text extraction alongside your graphic or as a full-bleed slide image—and download with zero watermarks.`,
    steps: [
      {
        title: "Upload Your PNG, JPG, or WebP Visual",
        text: `Drop an image up to ${SITE_FACTS.maxFileSizeLabel} into the workspace. Your file stays inside your browser tab with zero remote server upload.`,
      },
      {
        title: "Pick Slide Extraction or Visual Placement",
        text: "Run OCR-assisted slide creation to bring readable slide copy into PowerPoint, or embed your high-resolution visual cleanly onto a presentation slide.",
      },
      {
        title: "Assemble Your .PPTX File Locally",
        text: "Your browser packages the slide into a standard Office Open XML (.pptx) presentation deck directly on your device.",
      },
      {
        title: "Download & Present in PowerPoint or Slides",
        text: "Save the watermark-free .pptx file and open it immediately in Microsoft PowerPoint, Google Slides, Apple Keynote, or LibreOffice Impress.",
      },
    ],
    whyUse: [
      "Standard .pptx output ready for every slide app: opens cleanly in Microsoft PowerPoint, Google Slides, Apple Keynote, and LibreOffice Impress.",
      "OCR text extraction plus clean visual embedding: turn photographed slide handouts into editable text or frame design mockups directly on slides.",
      `Browser-side privacy and clear limits: convert PNG, JPG, and WebP images up to ${SITE_FACTS.maxFileSizeLabel} locally with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Turn Whiteboard & Conference Slide Photos Into PPTX",
        text: "Convert snapshots of conference presentations or brainstorming boards into slides you can refine for your team recap.",
      },
      {
        title: "Drop UI Mockups & Design Exports Into Pitch Decks",
        text: "Package Figma or Photoshop PNG exports into a ready-to-present .pptx slide without manually resizing canvas frames.",
      },
      {
        title: "Prepare Photo-to-Slides Visual Briefings",
        text: "Convert architectural renders, product shots, or campaign banners into standalone PowerPoint slides in seconds.",
      },
      {
        title: "Import Into Google Slides & Keynote Cleanly",
        text: "Generate portable .pptx files that import cleanly across Windows, macOS, and cloud slide editors.",
      },
    ],
    faq: [
      {
        q: "What presentation format does Image to PowerPoint export?",
        a: "It exports a standard .pptx (Office Open XML) file compatible with Microsoft PowerPoint, Google Slides, Apple Keynote, and LibreOffice Impress.",
      },
      {
        q: "Which image formats and file size limit are supported?",
        a: `You can upload PNG, JPG, and WebP images up to ${SITE_FACTS.maxFileSizeLabel} and export a watermark-free .pptx presentation locally.`,
      },
      {
        q: "Does Image to PowerPoint upload my visuals to external servers?",
        a: "No. Slide assembly and .pptx packaging run locally inside your browser tab so unreleased mockups and internal photos remain on your device.",
      },
      {
        q: "Can I also convert an existing PowerPoint deck into images?",
        a: "Yes. Use our PowerPoint to Image tool to export .pptx slides as standalone PNG or JPG pictures.",
      },
      {
        q: "Is Image to PowerPoint free to use?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without logging in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "word-to-image": {
    status: "approved",
    howToHeading: "How to Convert a Word Document to Images Online",
    intro:
      `Share a page of a Microsoft Word contract, resume, or flyer inside WhatsApp, Slack, or social posts without forcing recipients to download a document viewer. Drop a .docx file (up to ${SITE_FACTS.maxFileSizeLabel}) into this browser-side word to image converter, step through pages with the built-in page selector, choose PNG or JPG export, and save crisp page pictures locally with zero watermarks.`,
    steps: [
      {
        title: "Upload Your .DOCX Word Document",
        text: `Select a .docx file up to ${SITE_FACTS.maxFileSizeLabel}. Your document renders locally inside your browser tab without uploading private text to cloud servers.`,
      },
      {
        title: "Preview Pages & Toggle Header Layout",
        text: "Step through multi-page documents with the page navigator and toggle header styling as needed while checking text legibility.",
      },
      {
        title: "Select PNG or JPG Output Format",
        text: "Pick PNG for razor-sharp document typography and crisp borders, or choose JPG for compact file sizes when sharing over chat or email.",
      },
      {
        title: "Download Your Document Page Images",
        text: "Save rendered pages directly to your device—watermark-free and ready for social previews, slides, or messaging apps.",
      },
    ],
    whyUse: [
      "Multi-page .docx rendering with page navigation: inspect every page of your Word file locally and export clean PNG or JPG snapshots without installing Microsoft Office.",
      "Zero server uploads for private documents: contracts, resumes, and drafts convert strictly inside your browser tab.",
      `Clear limits and watermark-free output: convert .docx files up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Share Word Announcements & Flyers on WhatsApp or LinkedIn",
        text: "Turn .docx event posters and notices into inline PNG or JPG graphics people can read immediately in mobile feeds.",
      },
      {
        title: "Embed Resume or Document Previews in Portfolios",
        text: "Export crisp PNG thumbnails of Word pages for web case studies, slide decks, and GitHub documentation.",
      },
      {
        title: "Send Read-Only Visual Proofs Without Office",
        text: "Let reviewers check wording and layout on any phone as a flat image without risking accidental edits.",
      },
      {
        title: "Extract Specific Pages of a Multi-Page DOCX as JPG",
        text: "Navigate straight to the page you need and save a lightweight JPEG picture in seconds.",
      },
    ],
    faq: [
      {
        q: "Which Word format does Word to Image accept?",
        a: `Word to Image accepts modern .docx documents up to ${SITE_FACTS.maxFileSizeLabel} and exports crisp PNG or JPG page images directly in your browser.`,
      },
      {
        q: "Should I export Word pages as PNG or JPG?",
        a: "Choose PNG for crisp black-on-white typography, tables, and screenshots with zero compression blur. Choose JPG when you want smaller files for chat apps or photo-heavy flyers.",
      },
      {
        q: "Are my Word files uploaded to external servers?",
        a: "No. Parsing and canvas rendering run strictly inside your browser tab so sensitive agreements and resumes stay on your device.",
      },
      {
        q: "What if I want a PDF instead of PNG or JPG images?",
        a: "Use our Word to PDF converter (which supports both .doc and .docx files) to export a paginated, text-selectable PDF document.",
      },
      {
        q: "Is Word to Image free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "ascii-to-image": {
    status: "approved",
    howToHeading: "How to Convert ASCII Art to an Image Online",
    intro:
      `Monospace ASCII drawings break the moment a social network swaps fonts or wraps narrow mobile lines. With this browser-side ascii to image converter, paste your text art—or an encoded ASCII byte payload—directly in your tab to decode or render crisp fixed-width graphics locally, preview alignment live, and save a clean PNG or JPG with zero watermarks.`,
    steps: [
      {
        title: "Paste Your ASCII Text Art or Encoded String",
        text: "Drop your multi-line ASCII drawing (or ASCII-encoded image payload) into the input box directly inside your browser tab.",
      },
      {
        title: "Auto-Decode or Render Fixed-Width Canvas",
        text: "If your input contains an ASCII-encoded image payload, the tool decodes it automatically; otherwise it renders every character cleanly onto a monospace canvas.",
      },
      {
        title: "Verify Alignment & Contrast in Live Preview",
        text: "Check line spacing, character alignment, and edges directly in the preview panel so nothing wraps awkwardly.",
      },
      {
        title: "Download Your Sharp PNG or JPG",
        text: "Save the finished graphic locally to your device—watermark-free and locked in crisp pixel alignment for any screen.",
      },
    ],
    whyUse: [
      "Preserves exact monospace alignment everywhere: freezes character art into crisp raster pixels so Twitter/X, LinkedIn, Discord, and mobile phones never break spacing.",
      "Dual decode-or-render intelligence: handles both visual ASCII text art rendering and decoding ASCII-encoded image payloads locally in-browser.",
      `Private local rendering with clear access: convert ASCII text right inside your tab with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Share Terminal Banners & Retro ASCII Art on Social Feeds",
        text: "Turn CLI logos, figlet headers, and retro text illustrations into PNG images that display identically on desktop and mobile.",
      },
      {
        title: "Embed Monospace Diagrams in Docs & Slide Decks",
        text: "Convert ASCII architecture boxes and flowcharts from code comments into clean visuals for presentations and Notion pages.",
      },
      {
        title: "Round-Trip Decode ASCII Image Payloads",
        text: "Pair with our Image to ASCII Art tool to test text-art generation and pixel-locked export locally.",
      },
      {
        title: "Create Crisp Thumbnails for Developer Blogs & READMEs",
        text: "Export high-contrast terminal art graphics without taking blurry OS window screenshots.",
      },
    ],
    faq: [
      {
        q: "Does ASCII to Image keep monospace characters aligned properly?",
        a: "Yes. Visual text art renders on a fixed-width monospace grid so every column lines up cleanly in the exported PNG or JPG without line-wrap distortion.",
      },
      {
        q: "Can it also decode ASCII-encoded image data back to the original picture?",
        a: "Yes. The tool first checks whether the pasted string is an ASCII-encoded image payload and decodes it; otherwise it renders your ASCII art onto a crisp image canvas.",
      },
      {
        q: "Are my ASCII files uploaded to a server?",
        a: "No. Everything runs completely inside your browser tab on your device.",
      },
      {
        q: "Can I generate ASCII art from an existing photo?",
        a: "Yes. Open our companion Image to ASCII Art Generator to turn PNG, JPG, or WebP photos into copyable monospace drawings.",
      },
      {
        q: "Is ASCII to Image free and watermark-free?",
        a: `Yes. Exported PNG and JPG graphics never carry watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "image-to-binary": {
    status: "approved",
    howToHeading: "How to Convert an Image to Binary Online",
    intro:
      `See exactly how a picture translates into raw 0s and 1s with this browser-side image to binary converter. Upload a PNG, JPG, WebP, GIF, or BMP file (up to ${SITE_FACTS.maxFileSizeLabel}), choose Space, Comma, None, or Newline byte delimiters, inspect the 8-bit binary bitstream locally in your tab, and copy or download the text with zero server uploads.`,
    steps: [
      {
        title: "Upload Your Raster Image",
        text: `Drop a PNG, JPG, WebP, GIF, or BMP file (up to ${SITE_FACTS.maxFileSizeLabel}) into the converter. Binary conversion runs locally inside your browser tab.`,
      },
      {
        title: "Select Your Byte Delimiter Format",
        text: "Choose Space, Comma, None (continuous bitstream), or Newline separation depending on whether you are pasting into code, CSV logs, or classroom worksheets.",
      },
      {
        title: "Generate 8-Bit Binary Output Locally",
        text: "Each byte of your image encodes into its exact 8-bit 0/1 representation directly on your device without transmitting files.",
      },
      {
        title: "Copy Binary Code or Download Text",
        text: "Copy the generated binary sequence to your clipboard in one click or save it as a plain text file for testing and study.",
      },
    ],
    whyUse: [
      "Four clean byte delimiters: switch instantly between Space, Comma, None, and Newline formatting for scripts, arrays, and coursework.",
      "Local client-side byte encoding: inspect raw binary headers and bitstreams without uploading images to remote servers.",
      `Broad image intake and clear limits: encode PNG, JPG, WebP, GIF, and BMP files up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Teach Digital Image Representation in CS Classes",
        text: "Demonstrate how PNG magic bytes and raster files are stored as 8-bit 0-and-1 sequences inside computers.",
      },
      {
        title: "Create Test Fixtures for Bit-Level Parsers",
        text: "Export space- or comma-delimited binary bytes from tiny icons to unit-test embedded decoders and protocol parsers.",
      },
      {
        title: "Inspect File Headers & Compression Differences",
        text: "Compare raw bitstreams of tiny PNG versus JPG files side by side directly in your browser.",
      },
      {
        title: "Pair With Binary to Image for Round-Trip Verification",
        text: "Paste the generated bitstream back into our Binary to Image decoder to verify lossless reconstruction.",
      },
    ],
    faq: [
      {
        q: "What delimiters can I use between binary bytes?",
        a: "You can format the 8-bit binary output using Space, Comma, Newline, or None (continuous 0s and 1s) directly in the settings panel.",
      },
      {
        q: "Why is the binary text output so large for a normal photo?",
        a: "Every single byte expands into 8 binary characters (plus any delimiter), so a 100 KB photo becomes over 800,000 characters. Small icons and thumbnails under 50 KB are fastest to copy and inspect.",
      },
      {
        q: "Are my images uploaded to a server?",
        a: "No. Binary encoding runs strictly inside your browser tab using local JavaScript.",
      },
      {
        q: "Can I convert the binary output back into an image?",
        a: "Yes. Paste the generated binary text into our Binary to Image decoder to reconstruct and download the original image.",
      },
      {
        q: "Which image formats and upload limit are supported?",
        a: `You can encode PNG, JPG, WebP, GIF, and BMP files up to ${SITE_FACTS.maxFileSizeLabel}, with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
      },
    ],
  },

  "pdf-to-rtf": {
    status: "approved",
    howToHeading: "How to Convert PDF to RTF Online",
    intro:
      `Need a lightweight, universally readable rich-text copy of a PDF that opens cleanly in Windows WordPad, macOS TextEdit, LibreOffice, and Microsoft Word? Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into this browser-side pdf to rtf converter, pick Editable or Exact-Visual layout mode, convert locally on your device with zero server uploads, and download a clean .rtf file with zero watermarks.`,
    steps: [
      {
        title: "Load Your PDF Document",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into the converter. Locked PDFs prompt for local password unlock right inside your browser tab.`,
      },
      {
        title: "Choose Editable or Exact-Visual Mode",
        text: "Select Editable mode for clean flowing rich text suited to WordPad, TextEdit, and Word, or Exact-Visual mode when preserving visual structure matters most.",
      },
      {
        title: "Build Unicode-Safe .RTF Locally",
        text: "Your browser extracts headings, paragraphs, tables, and page breaks into Rich Text Format (.rtf) with Unicode support on your device.",
      },
      {
        title: "Download Your Portable .RTF File",
        text: "Save the watermark-free .rtf document straight to your device and open it in almost any text or word processor.",
      },
    ],
    whyUse: [
      "Universal cross-platform rich text: .rtf opens natively in macOS TextEdit, Windows WordPad, Microsoft Word, LibreOffice Writer, and legacy legal/publishing tools.",
      "Editable & Exact-Visual modes with Unicode support: preserve headings, tables, and page breaks directly inside your browser without uploading files.",
      `Private local conversion and clear limits: convert PDFs up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Edit PDF Text Without Microsoft Word Installed",
        text: "Convert a PDF to .rtf so you can revise headings and paragraphs directly inside built-in macOS TextEdit or Windows WordPad.",
      },
      {
        title: "Import Clean Copy Into Desktop Publishing & Legal Apps",
        text: "Many editorial layout tools, legal drafting suites, and translation systems prefer lightweight .rtf imports over heavy .docx XML.",
      },
      {
        title: "Archive Lightweight Editable Copies of Contracts",
        text: "Store compact Rich Text versions of agreements and policies that remain readable across older and newer operating systems.",
      },
      {
        title: "Preserve Basic Formatting While Stripping Complex Bloat",
        text: "Keep bold text, headings, and paragraphs intact without carrying complex PDF layout layers.",
      },
    ],
    faq: [
      {
        q: "Which apps open the exported .rtf file?",
        a: "Rich Text Format (.rtf) opens natively in macOS TextEdit, Windows WordPad, Microsoft Word, LibreOffice Writer, Apple Pages, and Google Docs.",
      },
      {
        q: "What is the difference between Editable and Exact-Visual mode?",
        a: "Editable mode structures extracted copy into flowing paragraphs for easy rewriting. Exact-Visual mode prioritizes keeping visual page placement closer to the original PDF.",
      },
      {
        q: "Should I choose PDF to RTF or PDF to Word (.docx)?",
        a: "Choose PDF to RTF when you want a lightweight file for TextEdit, WordPad, or older publishing apps. Choose PDF to Word (.docx) when you need full modern Word styles and collaboration features.",
      },
      {
        q: "Does PDF to RTF upload my document to a server?",
        a: "No. Text extraction and .rtf assembly run strictly inside your browser tab so private documents stay on your device.",
      },
      {
        q: "Is PDF to RTF free and watermark-free?",
        a: `Yes. Exported .rtf files (from PDFs up to ${SITE_FACTS.maxFileSizeLabel}) never include watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "decimal-to-image": {
    status: "approved",
    howToHeading: "How to Decode Decimal Bytes to an Image Online",
    intro:
      `Rebuild viewable PNG or JPG pictures directly from numeric 0–255 byte arrays using this browser-side decimal to image decoder. Paste comma- or space-separated decimal values from JavaScript Uint8Array logs, Python bytes lists, or database exports locally in your tab, preview the restored image immediately, and download it with zero server uploads or watermarks.`,
    steps: [
      {
        title: "Paste Your 0–255 Decimal Byte Array",
        text: "Paste space-, comma-, or newline-separated decimal numbers (each between 0 and 255)—such as 137 80 78 71 for a PNG header—right into the input field.",
      },
      {
        title: "Parse & Validate Numeric Octets Locally",
        text: "Your browser converts each decimal number into a raw byte locally and identifies valid raster headers (PNG, JPEG, WebP, GIF, BMP) without sending data over the network.",
      },
      {
        title: "Preview Your Reconstructed Graphic",
        text: "Inspect the rendered picture live in the workspace to verify your byte array is complete and uncorrupted.",
      },
      {
        title: "Download PNG or JPG Output",
        text: "Save the decoded graphic straight to your device locally with zero watermarks added.",
      },
    ],
    whyUse: [
      "Direct support for JavaScript/Python byte dumps: accepts space-, comma-, and newline-separated 0–255 integer arrays without manual reformatting.",
      "Zero network transfer for debug logs: paste serialized buffers from local dev tools, unit tests, or database rows completely inside your browser tab.",
      `Fast visual verification and watermark-free export: decode decimal byte arrays with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Inspect JavaScript Uint8Array & Node Buffer Dumps",
        text: "Paste decimal arrays logged from console.log(Array.from(uint8Array)) to see instantly whether a canvas or API buffer holds a valid picture.",
      },
      {
        title: "Verify Python & Embedded C Byte Arrays Visually",
        text: "Check decimal integer lists exported from Python list(raw_bytes) or microcontroller firmware arrays without writing matplotlib scripts.",
      },
      {
        title: "Debug Serialized Database Image Columns",
        text: "Confirm that integer-encoded binary blobs stored in JSON fixtures or SQL dumps reconstruct cleanly into PNG or JPG files.",
      },
      {
        title: "Round-Trip Test With Image to Decimal",
        text: "Combine with our Image to Decimal tool to teach base-10 byte encoding and lossless decoding in coding tutorials.",
      },
    ],
    faq: [
      {
        q: "What number format should I paste into Decimal to Image?",
        a: "Paste base-10 integers between 0 and 255 separated by spaces, commas, or newlines (for example, a PNG starts with 137, 80, 78, 71).",
      },
      {
        q: "Why won't an arbitrary list of numbers render as an image?",
        a: "The decimal values must represent the complete raw bytes of a valid image format (such as PNG, JPEG, WebP, GIF, or BMP), including its header bytes.",
      },
      {
        q: "Does Decimal to Image upload my byte array to a server?",
        a: "No. Decoding runs completely inside your browser tab using client-side JavaScript so private test data stays on your device.",
      },
      {
        q: "Can I also convert an image into a decimal 0–255 array?",
        a: "Yes. Use our companion Image to Decimal converter to export PNG, JPG, WebP, GIF, or BMP files into decimal byte lists locally.",
      },
      {
        q: "Is Decimal to Image free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "meme-generator": {
    status: "approved",
    howToHeading: "How to Make a Meme Online",
    intro:
      `Caption reaction photos, team announcements, and social jokes fast without watermarks stamped in the corner using this browser-side meme generator. Upload a PNG, JPG, WebP, or GIF image (up to ${SITE_FACTS.maxFileSizeLabel}), type top and bottom captions, pick Impact or modern meme fonts, tune font size, outline stroke width, and vertical placement live, and save directly on your device.`,
    steps: [
      {
        title: "Upload Your Meme Template or Photo",
        text: `Drop a PNG, JPG, WebP, or GIF picture (up to ${SITE_FACTS.maxFileSizeLabel}) into the editor. Your image stays locally inside your browser tab.`,
      },
      {
        title: "Type Top & Bottom Captions",
        text: "Enter punchy top and bottom lines and watch the live canvas preview update immediately as you type.",
      },
      {
        title: "Style Font, Size, Stroke Width & Position",
        text: "Switch between classic outlined Impact and modern fonts, adjust font size and outline stroke thickness, and fine-tune top and bottom vertical position sliders.",
      },
      {
        title: "Download Your Watermark-Free Meme",
        text: "Export your finished meme as a clean PNG or JPG directly from your browser with zero bg.tools branding stamped onto it.",
      },
    ],
    whyUse: [
      "Zero watermarks on finished memes: unlike ad-heavy meme sites that stamp logos across the bottom corner, bg.tools exports clean PNG or JPG graphics.",
      "Full typography & placement control: customize font family (including Impact), font size, outline stroke width, text color, and top/bottom vertical positions live.",
      `Private in-browser creation: caption personal photos and internal team jokes (up to ${SITE_FACTS.maxFileSizeLabel}) locally on your device with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Add Caption to Image for Social Posts & Threads",
        text: "Create crisp, readable reaction images for X, Instagram, Reddit, and Discord with bold high-contrast outlined lettering.",
      },
      {
        title: "Make Internal Team & Slack Announcement Memes",
        text: "Keep private workplace inside jokes and sprint celebration memes strictly inside your browser without uploading team photos to public meme galleries.",
      },
      {
        title: "Create Custom Meme Templates From Personal Photos",
        text: "Turn pet snapshots, travel bloopers, or product launch reactions into shareable memes with adjustable top and bottom text spacing.",
      },
      {
        title: "Caption Thumbnails & Community Polls",
        text: "Add bold, readable headline text over screenshots or graphics for YouTube community tabs and group chats.",
      },
    ],
    faq: [
      {
        q: "Does Meme Generator add a watermark to my image?",
        a: "No. Exported memes download cleanly as PNG or JPG with zero watermarks or site logos added.",
      },
      {
        q: "Can I change the font, size, outline thickness, and text position?",
        a: "Yes. You can switch between classic Impact and additional meme fonts, dial font size and outline stroke width, and adjust top and bottom vertical position percentages live.",
      },
      {
        q: "Are my uploaded meme photos saved to a public gallery?",
        a: "No. Meme creation runs locally inside your browser tab via HTML5 Canvas, so your images are never uploaded or published anywhere.",
      },
      {
        q: "Which image formats and upload size are supported?",
        a: `You can upload PNG, JPG, WebP, and GIF images up to ${SITE_FACTS.maxFileSizeLabel} and download the captioned result cleanly.`,
      },
      {
        q: "Is the online meme maker free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "change-pdf-document-info": {
    status: "approved",
    howToHeading: "How to Edit PDF Metadata Online",
    intro:
      `Fix embarrassing browser-tab filenames like "Draft_v7_final" before publishing a brochure or whitepaper when you edit pdf metadata locally on bg.tools. Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into your browser to update Title, Author, Subject, Keywords, Creator, Producer, Creation and Modification dates, document Language, custom entries, and optional XMP packet sync—then download cleanly with zero watermarks.`,
    steps: [
      {
        title: "Upload Your PDF to Inspect Current Properties",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into the metadata editor. Existing Title, Author, Subject, Keywords, and date properties load locally inside your browser tab.`,
      },
      {
        title: "Update Title, Author, Subject & Keywords",
        text: "Edit core PDF Info dictionary fields—plus Creator, Producer, Language, creation/modification timestamps, and optional custom metadata key-value entries.",
      },
      {
        title: "Choose XMP Packet Sync Behavior",
        text: "Keep Adobe XMP XML metadata synchronized with your edited values (or strip stale XMP packets) so modern browsers and PDF viewers display consistent titles.",
      },
      {
        title: "Save Your Updated PDF Locally",
        text: "Write the revised properties directly inside your browser via pdf-lib and download the updated PDF with zero watermarks.",
      },
    ],
    whyUse: [
      "Complete metadata + XMP synchronization: edit Title, Author, Subject, Keywords, Creator, Producer, dates, Language, and custom entries while syncing or clearing the XMP XML stream.",
      "Zero server uploads for confidential filings: update internal document properties on contracts, resumes, and whitepapers strictly inside your browser tab.",
      `Clean exports without touching page layout: updates metadata on PDFs up to ${SITE_FACTS.maxFileSizeLabel} without re-rendering pages, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Set Clean Browser-Tab Titles for Public PDFs",
        text: "Make published whitepapers, menus, and product manuals show a polished document title in Chrome, Safari, and search results instead of a raw filename.",
      },
      {
        title: "Update Author & Subject Fields Before Client Delivery",
        text: "Replace personal contractor usernames or template creator names with your company brand before emailing final reports.",
      },
      {
        title: "Standardize Keywords & Language for Accessibility",
        text: "Add structured document Language tags, Subject summaries, and Keywords for internal search portals and archival repositories.",
      },
      {
        title: "Sync or Clean Stale Adobe XMP Metadata",
        text: "Ensure the embedded XMP XML stream matches your updated Info dictionary so conflicting legacy titles never reappear.",
      },
    ],
    faq: [
      {
        q: "Which PDF metadata fields can I edit?",
        a: "You can edit Title, Author, Subject, Keywords, Creator, Producer, Creation Date, Modification Date, Language, and custom metadata entries, plus control Adobe XMP packet synchronization.",
      },
      {
        q: "Does editing PDF metadata alter the visual pages or fonts?",
        a: "No. Updating metadata modifies only the document's Info dictionary and XMP metadata stream without rasterizing or altering page content.",
      },
      {
        q: "What if I want to wipe all metadata instead of editing it?",
        a: "Use our companion Remove PDF Metadata tool to scrub author names, creator software strings, and timestamps cleanly in one click.",
      },
      {
        q: "Does Edit PDF Metadata upload my file to a server?",
        a: "No. Reading and writing PDF metadata run strictly inside your browser tab on your device.",
      },
      {
        q: "Is Edit PDF Metadata free and watermark-free?",
        a: `Yes. PDFs up to ${SITE_FACTS.maxFileSizeLabel} export cleanly with zero watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "pdf-ocr": {
    status: "approved",
    howToHeading: "How to Run OCR on a Scanned PDF Online",
    intro:
      `Extract copyable text locked inside flat, image-only scans when you ocr pdf documents locally with Tesseract.js on bg.tools. Drop a scanned PDF up to ${SITE_FACTS.maxFileSizeLabel} into your browser, select 150, 200, or 300 DPI scan resolution to balance speed and fine-print legibility, recognize printed text page by page without server uploads, and download a clean .txt file with zero watermarks.`,
    steps: [
      {
        title: "Upload Your Scanned Image-Only PDF",
        text: `Drop a scanned PDF (up to ${SITE_FACTS.maxFileSizeLabel}) into the workspace. Pages decode locally inside your browser tab without sending documents to remote servers.`,
      },
      {
        title: "Select OCR Scan DPI (150, 200, or 300)",
        text: "Choose 150 DPI for fast drafts, 200 DPI for standard office scans, or 300 DPI when recognizing small-print contracts and dense book pages.",
      },
      {
        title: "Run Browser-Side Tesseract.js Recognition",
        text: "Tesseract.js processes each rendered PDF page locally in your tab and extracts readable text lines across the document.",
      },
      {
        title: "Copy Extracted Text or Download .TXT",
        text: "Review the recognized output directly in your browser and download a clean plain-text (.txt) file ready to paste into Word, Notion, or Docs.",
      },
    ],
    whyUse: [
      "Client-side Tesseract.js privacy: scanned tax forms, legal contracts, and medical records run OCR inside your browser tab without uploading pages to cloud OCR APIs.",
      "Adjustable 150, 200, and 300 DPI rasterization: bump scan resolution to 300 DPI when small footnotes or faded photocopies need sharper character recognition.",
      `Clean .txt output and predictable limits: process scanned PDFs up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Extract Copyable Text From Scanned Contracts",
        text: "Pull clauses and terms out of flat office-scanner PDFs so you can quote, search, or summarize them without manual retyping.",
      },
      {
        title: "Digitize Printed Book Chapters & Study Readings",
        text: "Turn photographed syllabus packets and library scans into clean .txt notes ready for Obsidian, Notion, or Google Docs.",
      },
      {
        title: "Recover Text From Legacy Archived Invoices",
        text: "Convert image-only historical statements into plain text for search indexing and spreadsheet cleanup.",
      },
      {
        title: "Use 300 DPI Mode for Fine Print & Receipts",
        text: "Increase OCR rendering DPI locally when standard 150 DPI struggles with tight typography or small numerical tables.",
      },
    ],
    faq: [
      {
        q: "What output format does OCR PDF produce?",
        a: "OCR PDF extracts recognized text from every scanned page via Tesseract.js and outputs a clean, copyable plain text (.txt) file.",
      },
      {
        q: "Which OCR DPI resolutions can I select?",
        a: "You can choose 150 DPI (fastest), 200 DPI (balanced default), or 300 DPI (sharpest for small print and dense pages) before running recognition.",
      },
      {
        q: "Does OCR PDF upload my scanned documents to a server?",
        a: "No. Page rendering and Tesseract.js optical character recognition run locally inside your browser tab so confidential scans remain on your device.",
      },
      {
        q: "What if my PDF already contains selectable digital text?",
        a: "If you can already highlight text in your PDF viewer, use our faster PDF to Text tool to pull the exact embedded text layer immediately without running OCR.",
      },
      {
        q: "Is OCR PDF free to use?",
        a: `Yes. Scanned PDFs up to ${SITE_FACTS.maxFileSizeLabel} run locally with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day without signing in, or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens on a free account.`,
      },
    ],
  },

  "image-to-octal": {
    status: "approved",
    howToHeading: "How to Convert an Image to Octal Online",
    intro:
      `Generate base-8 numeric streams for POSIX shell escapes, C string literals, and computer science assignments with this local image to octal tool. Load a raster picture (${SITE_FACTS.maxFileSizeLabel} cap) directly inside your browser, pick your separator style, and copy or export the base-8 values privately without remote processing.`,
    steps: [
      {
        title: "Upload Your Source Image",
        text: `Select a PNG, JPG, WebP, GIF, or BMP image (up to ${SITE_FACTS.maxFileSizeLabel}). Encoding runs completely inside your browser tab.`,
      },
      {
        title: "Pick Space, Comma, Newline, or No Delimiter",
        text: "Choose how base-8 octal tokens are separated so the output matches your shell script, coursework assignment, or byte-inspection workflow.",
      },
      {
        title: "Encode Raster Bytes to Base-8 Locally",
        text: "Your browser converts every byte of the file into its octal representation directly on your device without remote uploads.",
      },
      {
        title: "Copy Octal Sequence or Save Text",
        text: "Copy the generated octal values to your clipboard in one click or export them cleanly as text.",
      },
    ],
    whyUse: [
      "Four clean output delimiters: switch between Space, Comma, Newline, and None formatting for Unix escape sequences, labs, and scripts.",
      "100% browser-side byte encoding: inspect base-8 representations of PNG, JPG, WebP, GIF, and BMP headers without uploading assets.",
      `Clear limits and instant round-trip pairing: encode files up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Generate Base-8 Escapes for Shell & C Strings",
        text: "Convert tiny icons or test sprites into octal byte sequences usable in POSIX shell scripts and C escape literals.",
      },
      {
        title: "Compare Base-8, Base-2 & Base-16 in CS Coursework",
        text: "Inspect how identical image file headers look in octal versus binary and hexadecimal encodings.",
      },
      {
        title: "Create Compact Numeric Fixtures for Decoder Tests",
        text: "Export space- or comma-separated octal sequences from small PNGs to test custom parsers and educational scripts.",
      },
      {
        title: "Verify Round-Trip Decoding With Octal to Image",
        text: "Paste the generated octal stream into our Octal to Image decoder to confirm lossless visual reconstruction.",
      },
    ],
    faq: [
      {
        q: "What output delimiters does Image to Octal support?",
        a: "You can separate each base-8 byte with Space, Comma, Newline, or None directly in the converter settings.",
      },
      {
        q: "Which image formats and file size limit are supported?",
        a: `You can upload PNG, JPG, WebP, GIF, and BMP files up to ${SITE_FACTS.maxFileSizeLabel}. Smaller icons and thumbnails under 100 KB are easiest to copy and inspect as text.`,
      },
      {
        q: "Are my images uploaded to a server during encoding?",
        a: "No. All byte reading and base-8 octal formatting run strictly inside your browser tab.",
      },
      {
        q: "Can I convert octal numbers back into a viewable image?",
        a: "Yes. Paste your octal byte sequence into our companion Octal to Image decoder to reconstruct and download the picture.",
      },
      {
        q: "Is Image to Octal free to use?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  // === BATCH 5 — GSC IMPRESSIONS + REMAINING IMAGE & DEVELOPER TOOLS (20 TOOLS, APPROVED) ===
  "pdf-to-tiff": {
    status: "approved",
    howToHeading: "How to Convert PDF to TIFF Online",
    intro:
      `Prepare archival raster files for legal e-filing, fax workflows, and print prepress with this browser-side pdf to tiff converter. Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel}, choose 72, 150, 200, or 300 DPI, toggle linked multi-page Baseline TIFF 6.0 IFDs, pick PackBits or Uncompressed encoding in RGB or Grayscale, and export locally with zero watermarks.`,
    steps: [
      {
        title: "Upload Your Source PDF",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into the workspace. Rendering happens strictly inside your browser tab without uploading legal or medical records.`,
      },
      {
        title: "Select DPI, Compression & Color Mode",
        text: "Pick 72, 150, 200, or 300 DPI, choose PackBits or Uncompressed TIFF packing, switch between RGB and Grayscale, and enable multi-page TIFF if needed.",
      },
      {
        title: "Build Baseline TIFF 6.0 Locally",
        text: "Your browser rasterizes each page cleanly and writes linked multi-page IFDs inside a standard Baseline TIFF 6.0 container.",
      },
      {
        title: "Download Your TIFF File",
        text: "Save the watermark-free .tiff image or multi-page TIFF archive straight to your device.",
      },
    ],
    whyUse: [
      "True multi-page Baseline TIFF 6.0: packages multi-page PDFs into linked TIFF IFDs with selectable PackBits or Uncompressed output.",
      "Adjustable DPI & Grayscale mode: dial 72–300 DPI and Grayscale output locally for fax servers, OCR pipelines, and document-management archives.",
      `Private local conversion up to ${SITE_FACTS.maxFileSizeLabel}: files never leave your browser, with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Legal E-Filing & Fax Server Submissions",
        text: "Export crisp 200–300 DPI grayscale multi-page TIFFs required by courts, insurance claim portals, and enterprise fax gateways.",
      },
      {
        title: "Prepress & High-Resolution Print Archiving",
        text: "Render 300 DPI RGB TIFF images with PackBits or no compression for desktop publishing and print shops.",
      },
      {
        title: "Document Management System (DMS) Ingestion",
        text: "Turn multi-page PDF contracts into single linked multi-page TIFF files compatible with legacy archival repositories.",
      },
      {
        title: "Medical & Engineering Scan Interoperability",
        text: "Convert technical schematics and forms into uncompressed raster pages locally without cloud transfers.",
      },
    ],
    faq: [
      {
        q: "Does PDF to TIFF create multi-page TIFF files?",
        a: "Yes. You can toggle multi-page TIFF output to pack all PDF pages into linked IFDs inside a single Baseline TIFF 6.0 file.",
      },
      {
        q: "Which DPI, compression, and color options are available?",
        a: "Choose 72, 150, 200, or 300 DPI, PackBits or Uncompressed encoding, and RGB or Grayscale color mode directly in the settings panel.",
      },
      {
        q: "Are my PDFs uploaded to external servers?",
        a: "No. Rasterization and TIFF encoding execute strictly inside your browser tab on your device.",
      },
      {
        q: "Why are TIFF files larger than JPG exports?",
        a: "TIFF preserves lossless uncompressed or PackBits-encoded pixel data designed for printing and archiving, whereas JPG uses lossy web compression.",
      },
      {
        q: "Is PDF to TIFF free and watermark-free?",
        a: `Yes. PDFs up to ${SITE_FACTS.maxFileSizeLabel} convert with zero watermarks—${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens on a free account.`,
      },
    ],
  },

  "pdf-to-odt": {
    status: "approved",
    howToHeading: "How to Convert PDF to ODT Online",
    intro:
      `Move read-only PDFs straight into open-source word processors using this browser-side pdf to odt converter. Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into your tab, pick Editable or Exact-Visual layout mode, generate an OASIS OpenDocument Text (.odt) file locally without server uploads, and open it cleanly in LibreOffice Writer, OpenOffice, or Google Docs.`,
    steps: [
      {
        title: "Select Your PDF Document",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into the converter. Locked files trigger a local password prompt inside your browser tab.`,
      },
      {
        title: "Pick Editable or Exact-Visual Layout Mode",
        text: "Choose Editable mode for flowing paragraphs you can revise in LibreOffice Writer, or Exact-Visual mode when preserving page positioning matters most.",
      },
      {
        title: "Assemble OASIS OpenDocument (.ODT) Locally",
        text: "Your browser packages extracted headings, paragraphs, and visual layout into a standard .odt archive on your device.",
      },
      {
        title: "Download & Edit in LibreOffice Writer",
        text: "Save your watermark-free .odt file and open it immediately in LibreOffice Writer, Apache OpenOffice, or Google Docs.",
      },
    ],
    whyUse: [
      "Native OASIS OpenDocument Text (.odt) output: built for LibreOffice Writer, Apache OpenOffice, Linux desktops, and open-standards document workflows.",
      "Editable and Exact-Visual modes in-browser: control whether text reflows freely or mirrors visual placement without uploading files.",
      `Private local processing up to ${SITE_FACTS.maxFileSizeLabel}: convert PDFs watermark-free with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Edit PDFs in LibreOffice Writer on Linux or Windows",
        text: "Convert locked reports and memos into native .odt files so you never need a paid Microsoft Office subscription.",
      },
      {
        title: "Meet Open-Format Public Sector & Academic Requirements",
        text: "Export clean OASIS .odt copies for universities, NGOs, and institutions standardized on OpenDocument formats.",
      },
      {
        title: "Repurpose Legacy Manuals Into Editable Drafts",
        text: "Extract text from existing PDF guides into Editable .odt paragraphs for fast team revisions.",
      },
      {
        title: "Import OpenDocument Files Into Google Docs",
        text: "Upload the exported .odt file directly into Google Drive for browser-based editing and sharing.",
      },
    ],
    faq: [
      {
        q: "Which word processors open the exported .odt file?",
        a: "The exported OASIS OpenDocument Text (.odt) file opens natively in LibreOffice Writer, Apache OpenOffice, Google Docs, and modern Microsoft Word.",
      },
      {
        q: "What is the difference between Editable and Exact-Visual mode?",
        a: "Editable mode creates reflowable paragraphs for easy rewriting. Exact-Visual mode emphasizes keeping visual page positioning closer to the source PDF.",
      },
      {
        q: "Does PDF to ODT upload my documents to a server?",
        a: "No. Conversion executes strictly inside your browser tab so sensitive drafts stay on your device.",
      },
      {
        q: "Can I also convert an .odt file back into a PDF?",
        a: "Yes. Use our companion ODT to PDF converter to turn LibreOffice Writer files back into fixed-layout PDFs locally.",
      },
      {
        q: "Is PDF to ODT free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "pdf-to-pdfa": {
    status: "approved",
    howToHeading: "How to Convert PDF to PDF/A Online",
    intro:
      `Prepare long-term records for archival storage using this browser-side pdf to pdf/a converter. Upload a PDF up to ${SITE_FACTS.maxFileSizeLabel}, choose PDF/A-1b, PDF/A-2b, or PDF/A-3b structure, embed an sRGB ICC OutputIntent alongside XMP pdfaid metadata directly inside your browser tab, and download an archival-formatted PDF with zero server uploads or watermarks.`,
    steps: [
      {
        title: "Load Your Standard PDF File",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into the converter. Processing stays strictly inside your browser tab on your device.`,
      },
      {
        title: "Choose PDF/A-1b, 2b, or 3b Level",
        text: "Pick 1b for classic baseline archiving, 2b for modern JPEG2000/transparency support, or 3b when embedding attachments alongside archival structure.",
      },
      {
        title: "Embed sRGB OutputIntent & XMP Metadata",
        text: "Your browser writes an sRGB ICC OutputIntent profile and ISO 19005 XMP pdfaid metadata entries directly into the PDF structure locally.",
      },
      {
        title: "Download Your PDF/A Document",
        text: "Save the archival-structured PDF straight to your device with zero watermarks, then verify with your organization's archival checker if required.",
      },
    ],
    whyUse: [
      "Selectable PDF/A-1b, 2b, and 3b profiles: generates ISO 19005 archival metadata (XMP pdfaid) and embeds an sRGB ICC OutputIntent locally.",
      "Zero server uploads for sensitive records: legal deeds, financial ledgers, and medical charts stay strictly inside your browser tab.",
      `Clear limits and watermark-free output: convert PDFs up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Archive Contracts & Tax Records for Long-Term Storage",
        text: "Standardize color output intent and archival metadata before moving finalized contracts into cold storage.",
      },
      {
        title: "Prepare Academic Theses & Library Submissions",
        text: "Format research papers into PDF/A-1b or PDF/A-2b structure for university repository uploads.",
      },
      {
        title: "Standardize Scanned Office Documents",
        text: "Add sRGB OutputIntent and XMP archival identifiers to multi-page scans locally without desktop Acrobat.",
      },
      {
        title: "Prepare PDF/A-3b Containers for Digital Archives",
        text: "Use the 3b option when your workflow expects PDF/A-3 structure alongside structured document pipelines.",
      },
    ],
    faq: [
      {
        q: "Which PDF/A levels can I select?",
        a: "You can choose PDF/A-1b, PDF/A-2b, or PDF/A-3b directly in the converter settings before exporting.",
      },
      {
        q: "What does PDF to PDF/A add to my document?",
        a: "It embeds an sRGB ICC OutputIntent profile and XMP pdfaid metadata entries formatted for ISO 19005 archival structure.",
      },
      {
        q: "Should I verify the output in an external PDF/A validator for strict institutional filings?",
        a: "Yes. For court or government repositories with strict automated checks, always verify the exported file with your target institution's validator (such as veraPDF).",
      },
      {
        q: "Does PDF to PDF/A upload my records to a server?",
        a: "No. Everything executes strictly inside your browser tab on your device.",
      },
      {
        q: "Is PDF to PDF/A free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "powerpoint-to-image": {
    status: "approved",
    howToHeading: "How to Convert PowerPoint Slides to Images Online",
    intro:
      `Export individual presentation slides as shareable visuals for LinkedIn carousels, blog posts, and review threads with this browser-side powerpoint to image converter. Drop a .pptx file (up to ${SITE_FACTS.maxFileSizeLabel}), navigate slide by slide in the preview, choose PNG or JPG output format, and save crisp slide graphics locally with zero watermarks.`,
    steps: [
      {
        title: "Upload Your .PPTX Presentation Deck",
        text: `Select a modern .pptx presentation (up to ${SITE_FACTS.maxFileSizeLabel}). Your slides render locally inside your browser tab without uploading unreleased decks.`,
      },
      {
        title: "Browse Slides in the Interactive Preview",
        text: "Step through your presentation slides to inspect layout, typography, and embedded visuals before saving.",
      },
      {
        title: "Choose PNG or JPG Output Format",
        text: "Select PNG for crisp charts, icons, and text, or choose JPG for compact photographic slides suited to chat and email.",
      },
      {
        title: "Download Your Slide Images Locally",
        text: "Save individual slide graphics directly to your device—watermark-free and ready for social posts or documentation.",
      },
    ],
    whyUse: [
      "Direct .pptx-to-image rendering without Office: turn PowerPoint 365, Google Slides, or Keynote .pptx exports into PNG or JPG images straight in your browser.",
      "Zero cloud uploads for confidential pitch decks: internal roadmaps and sales presentations stay strictly on your device.",
      `Clear limits and watermark-free output: convert .pptx files up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Create LinkedIn & Instagram Carousel Graphics",
        text: "Export clean PNG or JPG slides from your .pptx deck to post swipeable educational carousels on social channels.",
      },
      {
        title: "Embed Key Deck Slides Into Blog Posts & Docs",
        text: "Pull individual roadmap, pricing, or chart slides as crisp PNG visuals for Notion pages, newsletters, and articles.",
      },
      {
        title: "Share Visual Slide Previews in Slack or WhatsApp",
        text: "Send a flat JPG image of a single slide so teammates can review copy instantly on mobile without opening PowerPoint.",
      },
      {
        title: "Build Video Thumbnails From Slide Layouts",
        text: "Design a clean widescreen cover slide in PowerPoint and export it directly as a crisp PNG image.",
      },
    ],
    faq: [
      {
        q: "Which presentation format does PowerPoint to Image accept?",
        a: `PowerPoint to Image accepts modern .pptx files up to ${SITE_FACTS.maxFileSizeLabel} and exports PNG or JPG slide images directly in your browser.`,
      },
      {
        q: "Should I export slides as PNG or JPG?",
        a: "Choose PNG for crisp typography, diagrams, and clean flat backgrounds. Choose JPG for slides dominated by photographs where smaller file size matters.",
      },
      {
        q: "Are my presentations uploaded to a server?",
        a: "No. Slide parsing and canvas rendering run completely inside your browser tab.",
      },
      {
        q: "What if I want a multi-page PDF handout instead of images?",
        a: "Use our PowerPoint to PDF tool (which supports both .ppt and .pptx) to export a complete widescreen PDF deck.",
      },
      {
        q: "Is PowerPoint to Image free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "excel-to-image": {
    status: "approved",
    howToHeading: "How to Convert an Excel Sheet to an Image Online",
    intro:
      `Share clean spreadsheet snapshots in chats, status emails, and slide decks without exposing raw formulas using this browser-side excel to image converter. Drop an .xlsx workbook (up to ${SITE_FACTS.maxFileSizeLabel}), pick the worksheet you want to capture, select PNG or JPG output, and save crisp table pictures locally with zero server uploads or watermarks.`,
    steps: [
      {
        title: "Upload Your .XLSX Excel Workbook",
        text: `Select an .xlsx file up to ${SITE_FACTS.maxFileSizeLabel}. Worksheet reading stays strictly inside your browser tab so financial numbers never leave your device.`,
      },
      {
        title: "Select Worksheet & Preview Table Layout",
        text: "Inspect the rendered rows, headers, and cell borders directly in the preview panel to confirm columns read cleanly.",
      },
      {
        title: "Choose PNG or JPG Output Format",
        text: "Pick PNG for sharp spreadsheet numbers and crisp gridlines, or choose JPG for compact attachments.",
      },
      {
        title: "Download Your Table Snapshot Locally",
        text: "Save the watermark-free PNG or JPG directly to your computer or phone for slides, docs, or chat threads.",
      },
    ],
    whyUse: [
      "Share results without exposing formulas: turn .xlsx workbooks into flat PNG or JPG visuals so recipients see clean figures without editing cells.",
      "Zero server uploads for financial data: budgets, KPI trackers, and payroll summaries render strictly inside your browser tab.",
      `Clear limits and watermark-free exports: convert .xlsx files up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Drop KPI Tables Into Executive Slides & Docs",
        text: "Export crisp PNG table graphics from .xlsx sheets to paste into PowerPoint, Google Slides, or Notion reports.",
      },
      {
        title: "Share Price Lists & Schedules Over WhatsApp or Slack",
        text: "Send a readable JPG snapshot of weekly shifts or product rates that opens inline on any smartphone.",
      },
      {
        title: "Publish Clean Comparison Charts in Blog Posts",
        text: "Turn structured Excel benchmarks into sharp PNG graphics without taking low-DPI desktop screenshots.",
      },
      {
        title: "Protect Proprietary Pricing Formulas From Clients",
        text: "Send a flat image of the final quote table while keeping your underlying Excel calculation sheet private.",
      },
    ],
    faq: [
      {
        q: "Which spreadsheet format does Excel to Image accept?",
        a: `Excel to Image accepts modern .xlsx workbooks up to ${SITE_FACTS.maxFileSizeLabel} and exports crisp PNG or JPG table images locally in your browser.`,
      },
      {
        q: "Should I choose PNG or JPG for spreadsheet images?",
        a: "PNG is best for spreadsheets because lossless encoding keeps small digits, gridlines, and text razor-sharp without JPEG blur.",
      },
      {
        q: "Does Excel to Image upload my spreadsheet to a server?",
        a: "No. Parsing and canvas rendering run strictly inside your browser tab on your device.",
      },
      {
        q: "What if I want a printable multi-page PDF instead of an image?",
        a: "Use our Excel to PDF converter (which accepts .xlsx, legacy .xls, and .csv) to export paginated Portrait or Landscape PDF tables.",
      },
      {
        q: "Is Excel to Image free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "extract-pdf-images": {
    status: "approved",
    howToHeading: "How to Extract Images From a PDF Online",
    intro:
      `Pull embedded photos, product shots, and diagrams straight out of a brochure or report without taking blurry screenshots when you extract images from pdf files locally on bg.tools. Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into your browser, inspect every extracted asset, choose Original native format, PNG, JPG, or WebP output, and download individual files or a ZIP archive with zero watermarks.`,
    steps: [
      {
        title: "Upload Your PDF Document",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into the extractor. Your browser scans embedded image streams locally without sending files to external servers.`,
      },
      {
        title: "Browse All Detected Embedded Images",
        text: "Review thumbnails and resolutions of every photo, chart, or logo found inside the PDF—or switch to rendering pages as high-DPI images when artwork is vector-drawn.",
      },
      {
        title: "Pick Original, PNG, JPG, or WebP Output",
        text: "Keep images in their original embedded format for zero re-encoding, or convert all extracted assets cleanly into PNG, JPG, or WebP.",
      },
      {
        title: "Download Single Assets or a ZIP Bundle",
        text: "Save individual pictures or export every extracted image in one ZIP download straight from your browser with zero watermarks.",
      },
    ],
    whyUse: [
      "Native-resolution asset extraction: pulls embedded images directly from PDF XObject streams in Original format—or converts cleanly to PNG, JPG, or WebP.",
      "Zero server uploads for brand assets: product catalogs, client brochures, and personal albums extract strictly inside your browser tab.",
      `Batch ZIP export and clear limits: process PDFs up to ${SITE_FACTS.maxFileSizeLabel} with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Recover Original Photos From Design Proofs & Brochures",
        text: "Pull clean product photography out of PDF catalogs without cropping low-resolution screen captures.",
      },
      {
        title: "Save Charts & Diagrams From Research Papers",
        text: "Extract embedded figures from technical PDFs in PNG or Original format to reuse in study notes or slide decks.",
      },
      {
        title: "Pull Logos & Brand Graphics From Client Guidelines",
        text: "Retrieve embedded PNG or JPEG artwork stored inside PDF brand books directly in your browser.",
      },
      {
        title: "Convert Extracted Assets Directly to WebP or JPG",
        text: "Switch export format to WebP or JPG before downloading the ZIP so extracted photos are immediately web-ready.",
      },
    ],
    faq: [
      {
        q: "What output formats can Extract Images From PDF save?",
        a: "You can save extracted assets in their Original embedded format, or convert them locally to PNG, JPG, or WebP—individually or as a ZIP archive.",
      },
      {
        q: "Why didn't a diagram appear as an embedded image?",
        a: "Some PDF charts and logos are drawn using vector paths rather than embedded raster images. For vector graphics, use the page-render option or our PDF to PNG / PDF to SVG tools.",
      },
      {
        q: "Are my PDFs uploaded to a server during extraction?",
        a: "No. Image stream extraction runs strictly inside your browser tab on your device.",
      },
      {
        q: "Does extraction lower the quality of embedded photos?",
        a: "Choosing Original format extracts the raw embedded image stream without re-compressing it.",
      },
      {
        q: "Is Extract Images From PDF free and watermark-free?",
        a: `Yes. PDFs up to ${SITE_FACTS.maxFileSizeLabel} extract with zero watermarks—${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens on a free account.`,
      },
    ],
  },

  "change-pdf-page-size": {
    status: "approved",
    howToHeading: "How to Change PDF Page Size Online",
    intro:
      `Fix mismatched scanned pages or convert US Letter handouts to international A4 sheets cleanly when you change pdf page size locally on bg.tools. Add up to 25 PDFs (up to ${SITE_FACTS.maxFileSizeLabel} each), pick from 10 standard paper sizes—A4, US Letter, US Legal, A3, A5, A6, B5, B4, Tabloid, and Executive—or enter custom millimeter dimensions, and download standardized PDFs with zero watermarks.`,
    steps: [
      {
        title: "Add Up to 25 PDF Files",
        text: `Drop one or up to 25 PDF documents (up to ${SITE_FACTS.maxFileSizeLabel} per file) into the workspace. All resizing executes locally inside your browser tab.`,
      },
      {
        title: "Pick From 10 Standard Sizes or Custom Dimensions",
        text: "Choose A4 (210×297 mm), US Letter (8.5×11 in), US Legal, A3, A5, A6, B5, B4, Tabloid, or Executive—or type custom dimensions.",
      },
      {
        title: "Scale & Center Pages Locally",
        text: "Your browser rescales or centers each PDF page onto the target paper size via pdf-lib without clipping text or uploading private files.",
      },
      {
        title: "Download Your Standardized PDF",
        text: "Save your uniformly sized PDF (or batch ZIP) directly to your device with zero watermarks.",
      },
    ],
    whyUse: [
      "10 standard international & US paper sizes: switch effortlessly between A4, US Letter, US Legal, A3, A5, A6, B5, B4, Tabloid, and Executive.",
      "Up to 25 PDFs per batch in-browser: standardize multi-document print runs locally without sending files to cloud servers.",
      `Exact scaling without watermarks: resize PDFs up to ${SITE_FACTS.maxFileSizeLabel} each with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Convert US Letter PDFs to International A4",
        text: "Adapt American contracts, worksheets, and manuals cleanly to A4 paper before printing in India, Europe, or Australia.",
      },
      {
        title: "Resize A4 Documents to US Letter or Legal",
        text: "Refit international PDFs to 8.5×11 in Letter sheets so office printers in North America never clip page footers.",
      },
      {
        title: "Unify Mixed-Size Scanned Binders",
        text: "Normalize merged PDFs that combine receipt scans, A5 notes, and Letter sheets onto one uniform page dimension.",
      },
      {
        title: "Scale Posters & Booklets to A3, A5, or Tabloid",
        text: "Prepare clean print sheets for flyers, event programs, and compact A5/A6 handouts locally.",
      },
    ],
    faq: [
      {
        q: "Which standard paper sizes are built into Change PDF Page Size?",
        a: "Ten standard presets are included: A4, US Letter, US Legal, A3, A5, A6, B5 (ISO), B4 (ISO), Tabloid, and Executive, plus custom dimensions.",
      },
      {
        q: "How many PDFs can I resize at once?",
        a: `Change PDF Page Size supports up to 25 PDF files per selection (up to ${SITE_FACTS.maxFileSizeLabel} per file) locally inside your browser.`,
      },
      {
        q: "Are my documents uploaded to a server?",
        a: "No. Page resizing runs completely inside your browser tab via client-side pdf-lib.",
      },
      {
        q: "Will text remain selectable after changing page size?",
        a: "Yes. Pages are scaled cleanly inside the PDF coordinate system rather than rasterized into flat images, preserving selectable text and vectors.",
      },
      {
        q: "Is Change PDF Page Size free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "set-pdf-viewer-preferences": {
    status: "approved",
    howToHeading: "How to Set PDF Viewer Preferences Online",
    intro:
      `Control how readers experience your brochure, ebook, or client deck the instant they open it by configuring pdf viewer preferences locally on bg.tools. Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into your browser to set default Page Layout, Page Mode (bookmarks/thumbnails/full screen), Initial Page, Zoom Mode (including 25%–400% custom zoom), and Reading Direction—then download with zero watermarks.`,
    steps: [
      {
        title: "Upload Your PDF to Inspect Current Flags",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into the workspace. Existing viewer flags and OpenAction settings load locally inside your browser tab.`,
      },
      {
        title: "Set Page Layout, Page Mode & Reading Direction",
        text: "Choose single-page, continuous, or two-page spread layouts, pick whether bookmarks or thumbnails open automatically, and configure Left-to-Right or Right-to-Left reading direction.",
      },
      {
        title: "Choose Initial Page & Zoom Level (25%–400%)",
        text: "Set which 1-indexed page opens first and configure Fit Page, Fit Width, Actual Size, or a custom zoom percentage between 25% and 400%.",
      },
      {
        title: "Save Your Configured PDF Locally",
        text: "Embed the ViewerPreferences dictionary directly inside your browser via pdf-lib and download the updated PDF with zero watermarks.",
      },
    ],
    whyUse: [
      "Granular PDF catalog & ViewerPreferences control: configure Page Layout, Page Mode, Non-Full-Screen Mode, Initial Page, Zoom Mode (25%–400%), and Reading Direction.",
      "Zero visual alteration or server upload: updates only PDF catalog viewer flags locally inside your tab without re-encoding page content.",
      `Clean exports up to ${SITE_FACTS.maxFileSizeLabel}: configure PDFs watermark-free with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Open Magazine & Brochure PDFs in Two-Page Spread View",
        text: "Make editorial catalogs and lookbooks default to two-page facing spreads automatically in desktop PDF readers.",
      },
      {
        title: "Show the Bookmarks Outline Automatically for Long Manuals",
        text: "Set Page Mode to display the bookmarks sidebar on open so readers can jump straight between chapters.",
      },
      {
        title: "Configure Full-Screen Open Mode for Pitch Decks",
        text: "Set presentations to open cleanly at Fit-Page zoom or Full-Screen mode without distracting toolbars.",
      },
      {
        title: "Set Right-to-Left Reading Direction for Arabic, Hebrew & Manga",
        text: "Embed proper R2L reading direction flags so two-page spreads order pages accurately in compliant viewers.",
      },
    ],
    faq: [
      {
        q: "Which PDF viewer settings can I configure?",
        a: "You can configure Page Layout, Page Mode, Non-Full-Screen Page Mode, Initial Page number, Initial Zoom Mode (including 25%–400% custom zoom), and Reading Direction.",
      },
      {
        q: "Do all PDF viewers honor embedded ViewerPreferences?",
        a: "Desktop viewers like Adobe Acrobat Reader, Foxit, and PDF-XChange honor almost all flags; lightweight browser tabs and mobile viewers honor a subset such as initial page and layout.",
      },
      {
        q: "Does changing viewer preferences alter the pages or compress images?",
        a: "No. It updates only the PDF catalog's ViewerPreferences and OpenAction entries without modifying page graphics or text.",
      },
      {
        q: "Are my PDFs uploaded to a server?",
        a: "No. Inspecting and writing viewer flags run strictly inside your browser tab.",
      },
      {
        q: "Is Set PDF Viewer Preferences free and watermark-free?",
        a: `Yes. PDFs up to ${SITE_FACTS.maxFileSizeLabel} export with zero watermarks—${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens on a free account.`,
      },
    ],
  },

  "image-to-hex": {
    status: "approved",
    howToHeading: "How to Convert an Image to Hex Online",
    intro:
      `Generate clean hexadecimal byte dumps for firmware arrays, file-signature inspection, and unit tests using this browser-side image to hex converter. Upload a PNG, JPG, WebP, GIF, or BMP file (up to ${SITE_FACTS.maxFileSizeLabel}), pick Space, Comma, Newline, or No delimiter, inspect base-16 hex bytes locally in your tab, and copy or save with zero server uploads.`,
    steps: [
      {
        title: "Upload Your Source Image",
        text: `Drop a PNG, JPG, WebP, GIF, or BMP graphic (up to ${SITE_FACTS.maxFileSizeLabel}) into the encoder. Byte inspection stays locally inside your browser tab.`,
      },
      {
        title: "Choose Your Hex Delimiter Style",
        text: "Switch between Space, Comma, Newline, or None (continuous hex string) depending on whether you are pasting into C arrays, hex editors, or SQL queries.",
      },
      {
        title: "Encode Raw Bytes to Base-16 Locally",
        text: "Your browser translates every byte of the image into two-digit hexadecimal notation (00–FF) without sending files over the network.",
      },
      {
        title: "Copy Hex Dump or Save Text",
        text: "Copy the hexadecimal byte array in one click or save it as plain text for embedded code and debugging.",
      },
    ],
    whyUse: [
      "Four developer-friendly delimiters: toggle Space, Comma, Newline, or unseparated hex output for C/C++, Rust, Go, and SQL literals.",
      "Local client-side byte reading: verify PNG (89 50 4E 47) and JPEG (FF D8 FF) headers directly inside your browser tab.",
      `Broad raster support up to ${SITE_FACTS.maxFileSizeLabel}: encode PNG, JPG, WebP, GIF, and BMP files with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Create Embedded Firmware & OLED Icon Byte Arrays",
        text: "Dump tiny monochrome or PNG icons to comma-separated hexadecimal bytes for Arduino, ESP32, and STM32 C headers.",
      },
      {
        title: "Inspect File Magic Numbers & Binary Headers",
        text: "Verify whether an uploaded asset is genuinely a PNG, JPEG, GIF, or WebP by reading its leading hex bytes immediately.",
      },
      {
        title: "Build Database BLOB & Unit-Test Fixtures",
        text: "Export compact hex strings for Postgres bytea literals, SQLite BLOBs, and automated parser tests.",
      },
      {
        title: "Verify Round-Trip Decoding With Hex to Image",
        text: "Paste the generated hex stream into our Hex to Image decoder to verify lossless reconstruction.",
      },
    ],
    faq: [
      {
        q: "What hex delimiter formats are supported?",
        a: "You can separate two-digit hexadecimal bytes with Space, Comma, Newline, or None (continuous hex stream).",
      },
      {
        q: "Which image formats and upload size can I convert to hex?",
        a: `You can encode PNG, JPG, WebP, GIF, and BMP files up to ${SITE_FACTS.maxFileSizeLabel}. Small icons under 100 KB are quickest to copy into code editors.`,
      },
      {
        q: "Are my images uploaded to a server?",
        a: "No. Hex encoding runs strictly inside your browser tab using client-side JavaScript.",
      },
      {
        q: "Can I turn a hex dump back into an image?",
        a: "Yes. Paste the hexadecimal bytes into our companion Hex to Image decoder to preview and download the reconstructed picture.",
      },
      {
        q: "Is Image to Hex free to use?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "hex-to-image": {
    status: "approved",
    howToHeading: "How to Decode Hex to an Image Online",
    intro:
      `Reconstruct viewable graphics from raw hexadecimal byte dumps with this browser-side hex to image decoder. Paste space-, comma-, or continuous base-16 strings from network captures, Postgres bytea columns, or firmware buffers directly in your tab, preview the decoded picture live, and download a clean PNG, JPG, or WebP locally with zero watermarks.`,
    steps: [
      {
        title: "Paste Your Hexadecimal Byte String",
        text: "Paste two-digit base-16 hex bytes (with spaces, commas, newlines, or no separators)—for example starting with 89 50 4E 47 for PNG—into the decoder box.",
      },
      {
        title: "Parse Base-16 Octets & Detect Header Locally",
        text: "Your browser converts every hex pair into raw bytes locally and identifies PNG, JPEG, WebP, GIF, or BMP image signatures without uploading data.",
      },
      {
        title: "Inspect Live Reconstructed Preview",
        text: "Verify visually that your hex dump rendered cleanly without missing bytes or corrupt headers.",
      },
      {
        title: "Download Your Decoded Picture",
        text: "Save the restored PNG, JPG, or WebP file directly to your device with zero watermarks added.",
      },
    ],
    whyUse: [
      "Accepts messy real-world hex dumps: strips whitespace, commas, and line breaks cleanly so database exports and Wireshark dumps decode immediately.",
      "100% browser-side decoding privacy: inspect sensitive binary logs, API dumps, and database BLOBs strictly inside your browser tab.",
      `Fast visual verification and watermark-free export: decode hex payloads locally with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Inspect Database BLOB & Postgres Bytea Image Columns",
        text: "Paste hex-encoded image strings copied from SQL consoles to verify stored thumbnails or user avatars immediately.",
      },
      {
        title: "Decode Network Packet & Proxy Hex Dumps",
        text: "Turn captured HTTP/TCP payload hex bytes back into viewable pictures during API debugging.",
      },
      {
        title: "Verify Firmware & Embedded Asset Arrays",
        text: "Confirm that C/C++ hexadecimal icon tables render accurately before flashing microcontrollers.",
      },
      {
        title: "Round-Trip Test With Image to Hex",
        text: "Pair with our Image to Hex tool to demonstrate lossless hex encoding and reconstruction.",
      },
    ],
    faq: [
      {
        q: "What hex string formats can Hex to Image decode?",
        a: "Paste base-16 byte pairs separated by spaces, commas, newlines, or continuous hex text representing a valid PNG, JPEG, WebP, GIF, or BMP file.",
      },
      {
        q: "Why didn't my hex string display an image?",
        a: "The hex string must contain an even number of valid 0–9/A–F digits representing a complete raster file with a valid format header (such as 89504E47 for PNG or FFD8FF for JPG).",
      },
      {
        q: "Does Hex to Image send my hex dump to a server?",
        a: "No. Decoding runs strictly inside your browser tab on your own device.",
      },
      {
        q: "Can I also convert an existing picture into hexadecimal?",
        a: "Yes. Use our companion Image to Hex tool to dump PNG, JPG, WebP, GIF, or BMP files into hex byte strings locally.",
      },
      {
        q: "Is Hex to Image free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "octal-to-image": {
    status: "approved",
    howToHeading: "How to Decode Octal Bytes to an Image Online",
    intro:
      `Turn base-8 octal byte sequences back into viewable graphics with this browser-side octal to image decoder. Paste space-, comma-, or newline-separated octal numbers from Unix shell scripts, C string literals, or CS coursework locally in your tab, preview the reconstructed raster picture immediately, and save PNG or JPG output with zero watermarks.`,
    steps: [
      {
        title: "Paste Your Base-8 Octal Byte Sequence",
        text: "Paste space-, comma-, or newline-separated octal byte tokens (000–377)—representing a valid raster image—directly into the decoder input.",
      },
      {
        title: "Convert Base-8 Tokens Into Raw Bytes Locally",
        text: "Your browser translates each octal token into its exact byte value and checks for PNG, JPEG, WebP, GIF, or BMP headers without network transfer.",
      },
      {
        title: "Check Reconstructed Image Preview",
        text: "Inspect the rendered picture live to confirm every octal byte decoded accurately.",
      },
      {
        title: "Download Your Restored PNG or JPG",
        text: "Save the decoded graphic locally to your device with zero watermarks added.",
      },
    ],
    whyUse: [
      "Clean base-8 byte parsing: handles space-, comma-, and newline-separated octal values (0–377) from shell dumps and lab exercises.",
      "Zero server uploads: octal payloads decode completely inside your browser tab using client-side JavaScript.",
      `Instant preview and watermark-free export: verify and save reconstructed graphics with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Verify Unix `od` & Shell Octal Image Dumps",
        text: "Paste octal byte outputs generated by POSIX tools or shell scripts to confirm they rebuild a valid picture.",
      },
      {
        title: "Check Computer Science Base-8 Encoding Assignments",
        text: "Test student or custom base-8 encoders visually without writing separate decoder scripts.",
      },
      {
        title: "Recover Graphics From Octal-Escaped Logs",
        text: "Reconstruct embedded raster blobs stored as octal byte sequences in legacy logs or C fixtures.",
      },
      {
        title: "Round-Trip Verify With Image to Octal",
        text: "Pair with our Image to Octal converter to test end-to-end base-8 encoding and decoding locally.",
      },
    ],
    faq: [
      {
        q: "What octal values are valid in Octal to Image?",
        a: "Each byte should be a base-8 integer between 0 and 377 (using digits 0–7), separated by spaces, commas, or newlines, forming a complete PNG, JPG, WebP, GIF, or BMP file.",
      },
      {
        q: "Why did my octal sequence fail to render?",
        a: "Any digit 8 or 9 is invalid in base-8 octal, and the decoded bytes must include a complete valid image header and body.",
      },
      {
        q: "Does Octal to Image upload my data to a server?",
        a: "No. Everything decodes strictly inside your browser tab on your device.",
      },
      {
        q: "Can I convert an image into octal numbers too?",
        a: "Yes. Open our companion Image to Octal tool to encode PNG, JPG, WebP, GIF, or BMP files into base-8 streams locally.",
      },
      {
        q: "Is Octal to Image free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "image-to-base64": {
    status: "approved",
    howToHeading: "How to Convert an Image to Base64 Online",
    intro:
      `Inline small UI icons, email logos, and CSS background sprites without extra HTTP requests using this browser-side image to base64 encoder. Upload a PNG, JPG, WebP, GIF, or BMP file (up to ${SITE_FACTS.maxFileSizeLabel}) locally in your tab, generate the raw Base64 payload and ready-to-paste Data URI string, and copy or export with zero server uploads.`,
    steps: [
      {
        title: "Drop Your PNG, JPG, WebP, GIF, or BMP",
        text: `Select an image up to ${SITE_FACTS.maxFileSizeLabel}. Encoding executes completely inside your browser tab without uploading assets.`,
      },
      {
        title: "Generate Base64 & Data URI Locally",
        text: "Your browser reads the binary file locally and outputs both the raw Base64 string and the MIME-prefixed data:image/...;base64 URI.",
      },
      {
        title: "Inspect Encoded Output Size",
        text: "Review the encoded string before pasting into HTML, CSS, or JSON so you keep inline assets lean.",
      },
      {
        title: "Copy to Clipboard or Download Text",
        text: "Copy the Base64 string in one click for your stylesheet, React component, or API test payload.",
      },
    ],
    whyUse: [
      "Ready-to-paste Data URIs & raw Base64: copy clean HTML img src or CSS background-image payloads immediately without terminal commands.",
      "Zero network transfer for proprietary icons: unreleased brand marks and internal screenshots encode strictly inside your browser tab.",
      `Broad format support up to ${SITE_FACTS.maxFileSizeLabel}: encode PNG, JPG, WebP, GIF, and BMP files with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Inline Small Icons Into HTML Emails & Single-File Templates",
        text: "Embed lightweight PNG badges as Base64 Data URIs so offline HTML reports and templates stay self-contained.",
      },
      {
        title: "Embed Tiny UI Sprites in CSS Stylesheets",
        text: "Eliminate tiny extra HTTP round-trips for small custom checkboxes, cursors, or decorative dividers.",
      },
      {
        title: "Build JSON & REST API Base64 Test Payloads",
        text: "Generate real Base64 image strings quickly when testing file-upload endpoints in Postman, Insomnia, or cURL.",
      },
      {
        title: "Round-Trip Verify With Base64 to Image",
        text: "Paste your encoded string into our Base64 to Image decoder to double-check visual fidelity and dimensions.",
      },
    ],
    faq: [
      {
        q: "Does Image to Base64 include the data:image MIME prefix?",
        a: "Yes. You get ready-to-use Data URI output alongside raw Base64 text suitable for HTML, CSS, and JSON APIs.",
      },
      {
        q: "Why is a Base64 string about 33% larger than the original image file?",
        a: "Base64 represents every 3 binary bytes as 4 printable ASCII characters, adding roughly 33% text overhead. That makes Base64 ideal for small icons and test payloads, while large hero photos should stay regular image files.",
      },
      {
        q: "Are my images uploaded to a server?",
        a: "No. Encoding runs strictly inside your browser tab via local FileReader/Canvas APIs.",
      },
      {
        q: "Can I decode a Base64 string back into a downloadable PNG or JPG?",
        a: "Yes. Use our companion Base64 to Image decoder to preview and save PNG, JPG, or WebP files locally.",
      },
      {
        q: "Is Image to Base64 free to use?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "image-to-ascii": {
    status: "approved",
    howToHeading: "How to Convert an Image to ASCII Art Online",
    intro:
      `Turn portraits, brand icons, and retro sprites into crisp monospace character drawings with this browser-side image to ascii art generator. Upload a PNG, JPG, WebP, GIF, or BMP file (up to ${SITE_FACTS.maxFileSizeLabel}) locally in your tab, map pixel luminance into balanced ASCII character densities, preview the text art live, and copy it straight into READMEs, CLI banners, or code comments.`,
    steps: [
      {
        title: "Upload a High-Contrast Photo or Logo",
        text: `Drop a PNG, JPG, WebP, GIF, or BMP file (up to ${SITE_FACTS.maxFileSizeLabel}) into the workspace. Bold silhouettes and clean contrast produce the sharpest ASCII art.`,
      },
      {
        title: "Adjust Character Density & Width",
        text: "Tune column width and tonal mapping locally inside your browser tab until shadows and highlights read clearly in monospace.",
      },
      {
        title: "Preview Monospace Text Art Live",
        text: "Check proportions in the live monospace output window to confirm facial contours or logo edges look recognizable.",
      },
      {
        title: "Copy ASCII Text or Save Locally",
        text: "Copy the finished character drawing to your clipboard in one click for GitHub READMEs, terminals, or source-code headers.",
      },
    ],
    whyUse: [
      "Clean monospace tonal mapping: converts pixel brightness into readable ASCII ramps directly inside your browser without command-line dependencies.",
      "Zero server uploads: personal portraits and internal CLI logos convert strictly inside your browser tab.",
      `Broad raster intake up to ${SITE_FACTS.maxFileSizeLabel}: generate ASCII art from PNG, JPG, WebP, GIF, and BMP files with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Design CLI Startup Banners & Terminal Splash Art",
        text: "Convert your project logo into compact ASCII art to print cleanly in Node, Python, or Go command-line tools.",
      },
      {
        title: "Decorate GitHub READMEs & Code Comments",
        text: "Drop crisp monospace illustrations inside fenced code blocks without hosting external image files.",
      },
      {
        title: "Create Retro Text-Art Avatars & Signatures",
        text: "Turn portraits and pixel sprites into nostalgic ASCII drawings for forums, emails, and developer profiles.",
      },
      {
        title: "Export ASCII Art Back to PNG With ASCII to Image",
        text: "Paste your generated text drawing into our ASCII to Image tool when you want a pixel-locked graphic for social media.",
      },
    ],
    faq: [
      {
        q: "What kinds of images look best as ASCII art?",
        a: "Bold logos, high-contrast portraits, and simple silhouettes produce the clearest ASCII art. Cluttered backgrounds with tiny details are harder to distinguish in monospace characters.",
      },
      {
        q: "Why does ASCII art look stretched in a regular chat box?",
        a: "ASCII art relies on a fixed-width (monospace) font where every character has identical width. Always wrap it in a code block (triple backticks) or export it as a PNG via our ASCII to Image tool.",
      },
      {
        q: "Are my photos uploaded to external servers?",
        a: "No. Luminance sampling and character mapping run completely inside your browser tab.",
      },
      {
        q: "Which image formats and file size limit are supported?",
        a: `You can upload PNG, JPG, WebP, GIF, and BMP images up to ${SITE_FACTS.maxFileSizeLabel}.`,
      },
      {
        q: "Is the ASCII art generator free to use?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "image-to-decimal": {
    status: "approved",
    howToHeading: "How to Convert an Image to Decimal Bytes Online",
    intro:
      `Dump every raw byte of a picture into readable base-10 numbers (0–255) using this browser-side image to decimal converter. Load a PNG, JPG, WebP, GIF, or BMP file (up to ${SITE_FACTS.maxFileSizeLabel}) locally in your tab, pick Space, Comma, Newline, or No delimiter, and copy ready-to-paste numeric arrays for JavaScript Uint8Array fixtures, Python lists, or byte-level study.`,
    steps: [
      {
        title: "Upload Your Source Picture",
        text: `Drop a PNG, JPG, WebP, GIF, or BMP asset (up to ${SITE_FACTS.maxFileSizeLabel}) into the converter. Reading stays strictly inside your browser tab.`,
      },
      {
        title: "Pick Your Array Delimiter",
        text: "Select Comma for JavaScript/Python arrays, Space for readable logs, Newline for column data, or None directly in the settings.",
      },
      {
        title: "Convert File Bytes to 0–255 Integers Locally",
        text: "Your browser converts every byte of the file into its base-10 integer value (0–255) on your device without server transfer.",
      },
      {
        title: "Copy Decimal Array or Save Text",
        text: "Copy the numeric byte list to your clipboard in one click or save it locally for scripts and unit tests.",
      },
    ],
    whyUse: [
      "Direct Uint8Array & Python-ready lists: comma-separated 0–255 integers paste straight into JavaScript typed arrays and Python bytes() fixtures.",
      "Zero server uploads: inspect raw image byte distributions privately inside your browser tab.",
      `Broad format support up to ${SITE_FACTS.maxFileSizeLabel}: encode PNG, JPG, WebP, GIF, and BMP files with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Create JavaScript Uint8Array & Buffer Unit-Test Fixtures",
        text: "Export tiny PNG icons as comma-separated 0–255 numbers to embed minimal test images directly inside Jest or Vitest suites.",
      },
      {
        title: "Inspect File Signatures in Plain Base-10 Numbers",
        text: "See leading format signatures (like 137 80 78 71 for PNG) in human-readable base-10 notation.",
      },
      {
        title: "Export Byte Arrays for Python & Data Science Notebooks",
        text: "Convert small sample graphics into numeric arrays for NumPy, educational scripts, or signal-processing exercises.",
      },
      {
        title: "Round-Trip Verify With Decimal to Image",
        text: "Paste the exported 0–255 list into our Decimal to Image decoder to verify lossless reconstruction.",
      },
    ],
    faq: [
      {
        q: "What range of numbers does Image to Decimal produce?",
        a: "Every byte in the uploaded image outputs as a base-10 integer from 0 to 255, separated by your chosen delimiter (Space, Comma, Newline, or None).",
      },
      {
        q: "Which image formats and upload size are supported?",
        a: `You can encode PNG, JPG, WebP, GIF, and BMP files up to ${SITE_FACTS.maxFileSizeLabel}. Small icons under 50 KB are easiest to copy into source code.`,
      },
      {
        q: "Are my images uploaded to external servers?",
        a: "No. Byte extraction and base-10 formatting run completely inside your browser tab.",
      },
      {
        q: "Can I turn a decimal 0–255 array back into an image?",
        a: "Yes. Paste the decimal byte sequence into our companion Decimal to Image decoder to preview and download the restored picture.",
      },
      {
        q: "Is Image to Decimal free to use?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "color-picker-from-image": {
    status: "approved",
    howToHeading: "How to Pick HEX & RGB Colors From an Image",
    intro:
      `Match exact brand shades, UI button colors, and photography tones in seconds with this browser-side color picker from image utility. Upload a PNG, JPG, WebP, GIF, or BMP file (up to ${SITE_FACTS.maxFileSizeLabel}), click anywhere on your photo with the precision crosshair eyedropper to inspect exact HEX, RGB, and HSL codes, view extracted palette swatches, and copy values locally with zero server uploads.`,
    steps: [
      {
        title: "Open Your Reference Image",
        text: `Drop a PNG, JPG, WebP, GIF, or BMP file (up to ${SITE_FACTS.maxFileSizeLabel}) into the workspace. Your picture loads locally inside your browser tab.`,
      },
      {
        title: "Click Any Pixel With the Crosshair Eyedropper",
        text: "Move the crosshair cursor across logos, UI screenshots, or photos and click to sample exact pixel color values.",
      },
      {
        title: "Inspect HEX, RGB, HSL & Dominant Palette",
        text: "Read the sampled swatch in HEX, RGB, and HSL formats alongside automatically extracted palette shades from your image.",
      },
      {
        title: "Copy Color Codes Straight Into CSS or Figma",
        text: "Click any swatch or code readout to copy exact values to your clipboard for CSS variables, Tailwind configs, or design systems.",
      },
    ],
    whyUse: [
      "Pixel-accurate crosshair sampling + palette extraction: inspect individual pixels AND capture dominant color themes from one local workspace.",
      "Instant HEX, RGB, and HSL readouts: grab exact web-ready color codes without opening Photoshop or installing browser extensions.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: sample unreleased brand decks and UI mockups on your device with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Get HEX Color From Logos & Brand Guidelines",
        text: "Sample exact primary and accent hex codes from a client's PNG logo when brand guidelines are missing.",
      },
      {
        title: "Extract Color Palettes From Photography & Mood Boards",
        text: "Pull harmonious background, highlight, and accent swatches from travel or product photos to style landing pages.",
      },
      {
        title: "Match UI Screenshot Shades for CSS & Tailwind",
        text: "Inspect exact RGB and HSL values from app mockups and copy them straight into stylesheets.",
      },
      {
        title: "Sample Interior, Fashion & Illustration Swatches",
        text: "Pick exact paint, fabric, or artwork hues locally from camera-roll photos on desktop or mobile.",
      },
    ],
    faq: [
      {
        q: "Which color formats does Color Picker From Image display?",
        a: "It displays sampled pixel colors in HEX, RGB, and HSL formats so you can copy whichever format your CSS, Figma, or design tool uses.",
      },
      {
        q: "Does it upload my image to a server to read colors?",
        a: "No. Pixel color sampling uses local HTML5 Canvas reading directly inside your browser tab so unreleased brand assets never leave your device.",
      },
      {
        q: "Which image formats and upload size are supported?",
        a: `You can sample colors from PNG, JPG, WebP, GIF, and BMP images up to ${SITE_FACTS.maxFileSizeLabel}.`,
      },
      {
        q: "Why might two neighboring pixels in a JPG have slightly different HEX codes?",
        a: "JPEG compression introduces tiny color variations across smooth gradients. For exact flat brand colors, sample from a lossless PNG when available.",
      },
      {
        q: "Is Color Picker From Image free to use?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "rotate-image": {
    status: "approved",
    howToHeading: "How to Rotate or Flip an Image Online",
    intro:
      `Fix sideways phone portraits, mirror selfies, or straighten crooked scans when you rotate image online locally in your browser. Upload one photo or a multi-image batch (up to ${SITE_FACTS.maxFileSizeLabel} per file), apply 90° left/right rotations, horizontal/vertical flips, or custom angles with solid color, gradient, blur, or transparent corner fills, and export PNG, JPG, or WebP with zero watermarks.`,
    steps: [
      {
        title: "Upload One Image or a Multi-Image Batch",
        text: `Drop a single PNG, JPG, or WebP photo—or select multiple images at once (up to ${SITE_FACTS.maxFileSizeLabel} each)—directly inside your browser tab.`,
      },
      {
        title: "Rotate 90°, Set Custom Angle, or Flip/Mirror",
        text: "Tap quick 90° left/right buttons, mirror horizontally or vertically, or dial a custom angle while previewing live.",
      },
      {
        title: "Pick Corner Fill & Export Format",
        text: "For custom tilt angles, pick solid color, gradient, blurred edge, or transparent fill, and choose PNG, JPG, or WebP output format.",
      },
      {
        title: "Download Your Rotated Image or Batch",
        text: "Save your corrected picture (or rotated batch) directly from your browser with zero watermarks added.",
      },
    ],
    whyUse: [
      "Single AND multi-image batch rotation: rotate an entire folder of sideways scans or product shots together locally with PNG, JPG, or WebP output.",
      "Smart custom-angle corner fills: fill rotated canvas corners with solid color, gradient presets, blurred edge extension, or transparency.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: fix orientation on personal photos locally with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Fix Sideways Smartphone Photos & Scanned Pages",
        text: "Rotate upside-down receipts, ID scans, and mobile portraits by 90° or 180° in one click so they open upright everywhere.",
      },
      {
        title: "Mirror Selfies & Flip Product Shots Horizontally",
        text: "Flip reversed front-camera selfies or mirror product layouts so packaging labels read left-to-right.",
      },
      {
        title: "Batch-Rotate Multiple Event or Catalog Photos",
        text: "Load multiple misoriented photos together and export all corrected images in PNG, JPG, or WebP locally.",
      },
      {
        title: "Straighten Tilted Horizons With Custom Angles",
        text: "Dial small degree adjustments and blend corner gaps cleanly with blurred or matching color backdrops.",
      },
    ],
    faq: [
      {
        q: "Can I rotate multiple images at the same time?",
        a: "Yes. Rotate Image supports multi-image batch mode—applying rotations and flips across your queued images locally and exporting in PNG, JPG, or WebP.",
      },
      {
        q: "What fills the corners when I rotate by a custom angle like 15 degrees?",
        a: "You can pick a solid background color, a gradient preset, a blurred edge fill, or transparency (when exporting PNG or WebP).",
      },
      {
        q: "Are my photos uploaded to a server during rotation?",
        a: "No. Canvas rotation and flipping run completely inside your browser tab on your device.",
      },
      {
        q: "Does flipping an image horizontally or vertically reduce quality?",
        a: "90° rotations and horizontal/vertical flips remap pixels cleanly without introducing tilt interpolation blur.",
      },
      {
        q: "Is Rotate Image free and watermark-free?",
        a: `Yes. Images up to ${SITE_FACTS.maxFileSizeLabel} export watermark-free—${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens on a free account.`,
      },
    ],
  },

  "square-your-image": {
    status: "approved",
    howToHeading: "How to Make an Image Square Online",
    intro:
      `Fit tall portraits or wide product banners into a crisp 1:1 square without slicing off heads or packaging edges when you make image square locally on bg.tools. Upload a PNG, JPG, or WebP file (up to ${SITE_FACTS.maxFileSizeLabel}), choose Blur, Solid Color, Gradient, Transparent, or Fit framing, and download a watermark-free square PNG, JPG, or WebP straight from your browser.`,
    steps: [
      {
        title: "Upload Your Rectangular Photo",
        text: `Drop a PNG, JPG, or WebP picture (up to ${SITE_FACTS.maxFileSizeLabel}) into the workspace. Your file stays locally inside your browser tab.`,
      },
      {
        title: "Choose One of 5 Square Framing Modes",
        text: "Pad sides with Blurred photo edges, a Solid Color (like crisp white for catalogs), a Gradient backdrop, Transparent padding, or Fit mode.",
      },
      {
        title: "Inspect Your 1:1 Square Preview Live",
        text: "Check alignment and padding balance in real time so your entire subject stays intact inside the 1:1 frame.",
      },
      {
        title: "Export Square PNG, JPG, or WebP",
        text: "Select PNG (lossless/transparent), JPG (compact), or modern WebP and download your square graphic with zero watermarks.",
      },
    ],
    whyUse: [
      "Five non-destructive 1:1 framing modes: Blur, Solid Color, Gradient, Transparent, and Fit let you square photos without cropping off edges.",
      "Direct PNG, JPG, and WebP output: keep transparent square frames in PNG/WebP or export clean white-padded JPGs for storefronts.",
      `Private local processing up to ${SITE_FACTS.maxFileSizeLabel}: square personal portraits and SKU photos inside your tab with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Square Photos for Instagram Feeds Without Cropping",
        text: "Add soft blurred or minimalist white borders to horizontal landscapes and tall portraits so the entire shot fits 1:1.",
      },
      {
        title: "Standardize E-Commerce Product Grids on Pure White",
        text: "Pad tall bottles, shoes, or accessories onto solid white 1:1 squares for Shopify, Amazon, and Flipkart listings.",
      },
      {
        title: "Create Centered 1:1 Avatars & Podcast Cover Art",
        text: "Frame logos and headshots cleanly on brand gradients or transparent squares for profiles and directories.",
      },
      {
        title: "Prepare Uniform Square Thumbnails for Web Galleries",
        text: "Export lightweight 1:1 WebP or JPG cards so website grids never jump or distort aspect ratios.",
      },
    ],
    faq: [
      {
        q: "How does Make Image Square differ from cropping to 1:1?",
        a: "Cropping cuts away the edges of your photo to make it square. Make Image Square keeps your entire photo visible by adding Blur, Solid Color, Gradient, or Transparent padding around the shorter edges (plus a Fit mode).",
      },
      {
        q: "Which export formats are supported?",
        a: "You can export your finished 1:1 square image as PNG (best for Transparent padding), JPG (smaller size), or WebP.",
      },
      {
        q: "Are my images uploaded to a server?",
        a: "No. Canvas framing and export run completely inside your browser tab on your device.",
      },
      {
        q: "What file size limit applies?",
        a: `You can process PNG, JPG, and WebP files up to ${SITE_FACTS.maxFileSizeLabel} with zero watermarks.`,
      },
      {
        q: "Is Square Your Image free to use?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "convert-from-jpg": {
    status: "approved",
    howToHeading: "How to Convert From JPG to PNG, WebP, or AVIF Online",
    intro:
      `Need a standard camera JPEG re-encoded for modern web performance, print workflows, or legacy desktop apps? When you convert from jpg locally on bg.tools, drop a .jpg or .jpeg file (up to ${SITE_FACTS.maxFileSizeLabel}), pick from seven target formats—PNG, WebP, AVIF, GIF, BMP, TIFF, or JPEG—and download cleanly straight from your browser with zero server uploads or watermarks.`,
    steps: [
      {
        title: "Upload Your .JPG or .JPEG Photo",
        text: `Drop a JPEG image up to ${SITE_FACTS.maxFileSizeLabel} into the workspace. Decoding stays strictly inside your browser tab.`,
      },
      {
        title: "Pick Your Target Output Format (7 Supported)",
        text: "Choose PNG, WebP, AVIF, GIF, BMP, TIFF, or JPEG from the format selector depending on your web, editing, or archival goal.",
      },
      {
        title: "Re-Encode Locally in Your Browser",
        text: "Your browser converts the JPEG pixel buffer into the target container locally without sending photos to external storage.",
      },
      {
        title: "Download Your Converted File",
        text: "Save your new PNG, WebP, AVIF, GIF, BMP, or TIFF image directly to your device with zero watermarks.",
      },
    ],
    whyUse: [
      "Seven export formats in one clean picker: convert JPG to PNG, WebP, AVIF, GIF, BMP, TIFF, or re-saved JPEG without juggling separate converters.",
      "Modern WebP & AVIF optimization locally: shrink web-page photo weights in your browser without uploading site assets.",
      `Private local conversion up to ${SITE_FACTS.maxFileSizeLabel}: convert JPEGs watermark-free with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "JPG to WebP & AVIF for Faster Websites",
        text: "Re-encode JPEG blog banners and product photos into modern WebP or AVIF formats to trim page payload sizes.",
      },
      {
        title: "JPG to PNG for Lossless Editing Workflows",
        text: "Convert a JPEG into PNG before making repeated graphic edits or adding overlays so no further JPEG generation loss occurs.",
      },
      {
        title: "JPG to TIFF for Print Prepress & Archival Systems",
        text: "Export standard TIFF copies from camera JPEGs when a print lab or DMS specifically requests .tiff uploads.",
      },
      {
        title: "JPG to GIF or BMP for Legacy Applications",
        text: "Generate classic BMP bitmaps or static GIFs required by older embedded displays, Windows utilities, or CMS forms.",
      },
    ],
    faq: [
      {
        q: "Which formats can Convert From JPG export?",
        a: "You can convert .jpg/.jpeg files into seven formats: PNG, WebP, AVIF, GIF, BMP, TIFF, and JPEG.",
      },
      {
        q: "Does converting a JPG to PNG automatically make the background transparent?",
        a: "No. Converting JPG to PNG changes the file container to lossless PNG, keeping the existing solid background. To make a background transparent, use our Remove Background tool first.",
      },
      {
        q: "Are my photos uploaded to a server during conversion?",
        a: "No. Re-encoding runs strictly inside your browser tab on your device.",
      },
      {
        q: "What if I want to convert PNG or WebP into JPG instead?",
        a: "Use our companion Convert to JPG tool, which automatically fills transparent areas with solid white before encoding.",
      },
      {
        q: "Is Convert From JPG free and watermark-free?",
        a: `Yes. Files up to ${SITE_FACTS.maxFileSizeLabel} convert with zero watermarks—${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens on a free account.`,
      },
    ],
  },

  "watermark-image": {
    status: "approved",
    howToHeading: "How to Add a Watermark to an Image Online",
    intro:
      `Protect client photography proofs, storefront visuals, and portfolio previews before sharing them online when you add watermark to image files locally on bg.tools. Load one picture or a multi-image batch (up to ${SITE_FACTS.maxFileSizeLabel} per file), switch between custom Text or PNG/SVG Logo overlays, drag placement live, tune opacity, angle, and tiling, and export single images or a bulk ZIP with zero bg.tools branding.`,
    steps: [
      {
        title: "Add One Image or a Multi-Image Batch",
        text: `Drop a PNG, JPG, WebP, GIF, or BMP file—or add multiple photos at once (up to ${SITE_FACTS.maxFileSizeLabel} each)—directly inside your browser tab.`,
      },
      {
        title: "Choose Text Watermark or Logo Image Mode",
        text: "Type custom copyright text (such as your studio name) or upload a transparent PNG, SVG, JPG, or WebP brand logo.",
      },
      {
        title: "Position Live & Tune Opacity, Size & Tiling",
        text: "Drag the watermark directly on the preview canvas, adjust opacity, scale, rotation angle, or repeating tile spacing until it protects the image cleanly.",
      },
      {
        title: "Download Your Watermarked Image or Bulk ZIP",
        text: "Save a single watermarked PNG/JPG or download all batch-watermarked photos packaged in one ZIP locally.",
      },
    ],
    whyUse: [
      "Both Text and Logo overlays plus bulk ZIP batching: brand dozens of client proofs or product photos in one local session.",
      "Direct drag-and-drop canvas positioning: move your logo or copyright text smoothly across the live preview before exporting.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: unpublished photography and client proofs never leave your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Watermark Client Photography & Wedding Proofs",
        text: "Apply subtle tiled or corner studio copyright text across preview albums before clients approve final selects.",
      },
      {
        title: "Stamp Brand Logos on E-Commerce & Real Estate Listings",
        text: "Overlay a transparent PNG or SVG agency logo consistently across multiple listing photos using batch ZIP mode.",
      },
      {
        title: "Mark Draft Mockups & Confidential Presentations",
        text: "Add semi-transparent DRAFT or INTERNAL labels over design concepts before sending them out for review.",
      },
      {
        title: "Protect Original Digital Art & Social Infographics",
        text: "Place your handle or website URL cleanly in the corner so shared graphics stay attributed back to you.",
      },
    ],
    faq: [
      {
        q: "Can I add a transparent PNG or SVG logo as my watermark?",
        a: "Yes. Switch to Logo Image mode and upload a PNG, SVG, JPG, or WebP logo, then resize, position, and adjust its opacity live on the canvas.",
      },
      {
        q: "Can I watermark multiple photos at once?",
        a: "Yes. Add multiple images to the queue to apply the same text or logo watermark consistently across every file and download them in a single bulk ZIP.",
      },
      {
        q: "Are my photos or brand logos uploaded to a server?",
        a: "No. Canvas compositing runs strictly inside your browser tab on your device.",
      },
      {
        q: "Does bg.tools add its own logo alongside my watermark?",
        a: "Never. Only the text or logo watermark you configure appears on your downloaded images.",
      },
      {
        q: "Is Add Watermark to Image free to use?",
        a: `Yes. Images up to ${SITE_FACTS.maxFileSizeLabel} process locally with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens on a free account.`,
      },
    ],
  },

  "generate-password": {
    status: "approved",
    howToHeading: "How to Generate a Strong Password Online",
    intro:
      `Create unpredictable credentials locally using your browser's cryptographic randomness with this client-side password generator. Click Generate Strong Key powered by window.crypto.getRandomValues right inside your tab, toggle visibility to copy your key, and optionally apply that key straight onto a PDF (up to ${SITE_FACTS.maxFileSizeLabel}) with Allow Printing and Allow Copy Text permission controls—zero network transmission.`,
    steps: [
      {
        title: "Click Generate Strong Key Locally",
        text: "Tap Generate Strong Key to produce a random password using your browser's native window.crypto.getRandomValues API without touching any server.",
      },
      {
        title: "Inspect & Copy Your Generated Key",
        text: "Use the show/hide eye toggle to review the generated key and copy it straight into your password manager.",
      },
      {
        title: "Optionally Attach a PDF & Set Permissions",
        text: `If you are locking a sensitive document (up to ${SITE_FACTS.maxFileSizeLabel}), load your PDF and toggle Allow Printing and Allow Copy Text checkboxes as needed.`,
      },
      {
        title: "Download Your Encrypted PDF (Optional)",
        text: "Apply the generated password locally in your browser to export a password-protected PDF with zero watermarks and zero cloud uploads.",
      },
    ],
    whyUse: [
      "Backed by Web Crypto API (window.crypto.getRandomValues): uses your browser's built-in cryptographic random generator rather than predictable Math.random().",
      "Zero server logging or transmission: generated passwords exist solely in your local browser memory and are never transmitted or stored remotely.",
      `Built-in PDF encryption option: immediately use your new key to lock confidential PDFs (up to ${SITE_FACTS.maxFileSizeLabel}) with printing and copy controls, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Generate Strong Random Keys for Encrypted PDFs",
        text: "Create a fresh random password and apply it immediately to tax returns, salary slips, or legal contracts in one local workspace.",
      },
      {
        title: "Create Unique Passwords for Online Accounts",
        text: "Click Generate Strong Key to produce an unpredictable password locally and save it straight into your password manager.",
      },
      {
        title: "Lock Client Deliverables With Print & Copy Controls",
        text: "Combine a strong generated password with Allow Printing and Allow Copy Text checkboxes before emailing sensitive drafts.",
      },
      {
        title: "Generate One-Time Shared Keys Offline in Your Tab",
        text: "Produce fresh credentials for temporary archives or ZIP shares completely inside local browser memory.",
      },
    ],
    faq: [
      {
        q: "How does Password Generator create random passwords?",
        a: "It uses your browser's built-in Web Crypto API (window.crypto.getRandomValues) locally in your tab rather than non-cryptographic Math.random().",
      },
      {
        q: "Are generated passwords sent to or logged by bg.tools servers?",
        a: "No. Password generation—and optional PDF encryption—runs strictly inside your browser tab memory. We never transmit, log, or store passwords.",
      },
      {
        q: "Can I use the generated password to lock a PDF right away?",
        a: `Yes. You can load a PDF (up to ${SITE_FACTS.maxFileSizeLabel}), toggle Allow Printing and Allow Copy Text permissions, and export a password-protected PDF directly from the same workspace.`,
      },
      {
        q: "What if I forget the password I used to encrypt a PDF?",
        a: "Because nothing is sent to our servers, we cannot recover forgotten passwords. Always store your generated key in a password manager before closing the tab.",
      },
      {
        q: "Is Password Generator free to use?",
        a: `Yes. Generating strong keys locally is free, and optional PDF encryption follows the standard ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  // ============================================================================
  // BATCH 6 (19 TOOLS — DRAFT PENDING OWNER REVIEW)
  // ============================================================================

  "image-to-word": {
    status: "approved",
    howToHeading: "How to Convert an Image to Word (.DOCX) Online",
    intro:
      `Turn photographed printed letters, textbook pages, or scanned tables into editable paragraphs using this browser-side image to word converter. Upload a PNG, JPG, or WebP picture (up to ${SITE_FACTS.maxFileSizeLabel}), run client-side OCR with your chosen language and contrast preset—or embed the original image—and export a clean .docx file locally without sending private scans to remote servers.`,
    steps: [
      {
        title: "Upload Your Document Photo or Screenshot",
        text: `Select a PNG, JPG, or WebP picture (up to ${SITE_FACTS.maxFileSizeLabel}) from your phone or computer. All OCR analysis and DOCX assembly stay locally inside your browser tab.`,
      },
      {
        title: "Select OCR Language, Contrast & Word Mode",
        text: "Pick the matching document language, tune contrast preprocessing for faint prints, and choose editable OCR text with detected tables or image-embedded DOCX mode.",
      },
      {
        title: "Set Font Family, Size & Inspect Extracted Text",
        text: "Adjust the output Word font family and font size, then review the extracted OCR text lines and table grid live before saving.",
      },
      {
        title: "Download Your Editable .DOCX File",
        text: "Save the generated .docx document directly to your device ready for Microsoft Word, Google Docs, or LibreOffice Writer with zero watermarks.",
      },
    ],
    whyUse: [
      "Client-side OCR + table grid detection: extracts selectable paragraphs and structured tables into standard OOXML .docx locally inside your tab.",
      "Flexible typography and mode controls: pick your preferred Word font family, font size, contrast preprocessing, or image-only embedding before export.",
      `Private browser execution up to ${SITE_FACTS.maxFileSizeLabel}: sensitive letters and contracts stay on your device, with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Digitize Printed Contracts & Signed Letters Into Word",
        text: "Photograph paper correspondence and convert it into editable .docx paragraphs so you can revise clauses instead of retyping from scratch.",
      },
      {
        title: "Capture Textbook Excerpts & Lecture Handouts for Study Notes",
        text: "Snap clear photos of printed handouts and extract selectable Word text with clean formatting for revision sheets.",
      },
      {
        title: "Pull Printed Tables & Price Lists Into Editable Docs",
        text: "Preserve simple columnar structures from photographed menus or specification sheets as editable Word tables.",
      },
      {
        title: "Embed High-Resolution Scans Directly in a .DOCX File",
        text: "Switch to image-only mode when you want a visual scan wrapped neatly inside a Word document without OCR reflow.",
      },
    ],
    faq: [
      {
        q: "Does Image to Word produce genuinely editable text inside the .docx file?",
        a: "Yes. Unless you select image-only mode, built-in client-side OCR recognizes text lines and table grids and writes standard editable OOXML paragraphs into the .docx file.",
      },
      {
        q: "Which image formats and file size limits are supported?",
        a: `You can upload PNG, JPG, and WebP photos or screenshots up to ${SITE_FACTS.maxFileSizeLabel}. Clear, front-lit, high-contrast shots deliver the most accurate text recognition.`,
      },
      {
        q: "Are my scanned photos uploaded to bg.tools servers?",
        a: "No. OCR processing and .docx packaging execute locally inside your browser tab so personal documents stay on your device.",
      },
      {
        q: "What if I only want plain copyable text instead of a Word document?",
        a: "Use our companion Image to Text (OCR) tool to copy plain text straight to your clipboard, or Image to Excel when your scan is primarily a spreadsheet table.",
      },
      {
        q: "Is Image to Word free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "pdf-to-image": {
    status: "approved",
    howToHeading: "How to Convert a PDF to Image Files Online",
    intro:
      `Render slide decks, receipts, or single-page flyers into crisp shareable pictures with this multi-format pdf to image workspace. Load any PDF up to ${SITE_FACTS.maxFileSizeLabel} directly in your browser (including password-protected PDFs when you know the password), choose PNG or JPG output, pick DPI scale and backdrop color, and save one page or all pages with zero server uploads.`,
    steps: [
      {
        title: "Open Your PDF Document Locally",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into the workspace. If the PDF has an open password, enter it locally in your browser to unlock page previews.`,
      },
      {
        title: "Choose Output Image Format, DPI & Backdrop",
        text: "Pick PNG for lossless graphics or JPG for compact photo-friendly exports, adjust the DPI render scale, and select a background fill color.",
      },
      {
        title: "Export a Single Page or Every Page at Once",
        text: "Preview page 1 immediately, jump to a specific page number for single-page export, or toggle All Pages mode for multi-page documents.",
      },
      {
        title: "Download Your Rendered Page Images",
        text: "Save your exported PNG or JPG files straight to your device locally with zero watermarks.",
      },
    ],
    whyUse: [
      "Format flexibility in one workspace: switch seamlessly between PNG and JPG output with adjustable DPI scale and background fill color.",
      "Built-in local password prompt for encrypted PDFs: unlock authorized password-protected files inside your browser tab before rendering.",
      `100% browser-side rendering up to ${SITE_FACTS.maxFileSizeLabel}: confidential PDFs stay on your device, with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Share PDF Flyers & Menus on WhatsApp or Social Feeds",
        text: "Convert multi-page restaurant menus, event posters, and brochures into crisp PNG or JPG pictures that open directly in chat apps.",
      },
      {
        title: "Insert Specific PDF Pages Into Keynote or PowerPoint Slides",
        text: "Render just page 4 of a quarterly deck as a high-DPI picture to drop cleanly into a presentation without blurry screenshots.",
      },
      {
        title: "Generate Thumbnail Previews for Document Portals",
        text: "Render cover pages of PDF reports into lightweight JPG thumbnails for internal wikis or download cards.",
      },
      {
        title: "Choose Dedicated PNG or JPG Pipelines When Needed",
        text: "Need transparent PNG backdrops? Use our dedicated PDF to PNG tool; need ultra-small batch JPEGs? Open PDF to JPG.",
      },
    ],
    faq: [
      {
        q: "What is the difference between PDF to Image, PDF to PNG, and PDF to JPG?",
        a: "PDF to Image is the flexible all-in-one renderer where you can toggle between PNG and JPG with custom backdrop colors and password unlock. PDF to PNG adds transparent-background support, while PDF to JPG focuses on compact JPEG compression.",
      },
      {
        q: "Can I convert a password-protected PDF to images?",
        a: "Yes, if you know the document password. Enter it in the local browser prompt to decrypt and render pages without uploading the file or password.",
      },
      {
        q: "Are my PDF pages sent to remote servers during rendering?",
        a: "No. Page rendering runs strictly inside your browser tab using client-side PDF rendering.",
      },
      {
        q: "Can I export just one page instead of the whole PDF?",
        a: "Yes. Switch between Single Page mode (picking any page number) and All Pages mode before clicking convert.",
      },
      {
        q: "Is PDF to Image free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "pdf-to-png": {
    status: "approved",
    howToHeading: "How to Convert PDF Pages to Lossless PNG Images",
    intro:
      `Keep razor-sharp typography, CAD schematics, and UI wireframes free of JPEG ringing artifacts by converting pdf to png locally in your browser. Load a PDF up to ${SITE_FACTS.maxFileSizeLabel}, choose 72, 150, 200, or 300 DPI resolution, optionally enable a transparent background, and download a crisp PNG or multi-page ZIP archive with zero uploads.`,
    steps: [
      {
        title: "Load Your PDF File in Your Browser",
        text: `Upload a PDF document (up to ${SITE_FACTS.maxFileSizeLabel}) containing diagrams, text layouts, or transparent vector artwork.`,
      },
      {
        title: "Select DPI Resolution (72 to 300 DPI)",
        text: "Pick 72 DPI for lightweight previews, 150–200 DPI for crisp screen sharing, or 300 DPI for print-sharp typography and fine technical lines.",
      },
      {
        title: "Toggle Optional Transparent Background",
        text: "Turn on Transparent Background when exporting PDF logos, icons, or vector stamps so the white page backdrop stays transparent in the PNG.",
      },
      {
        title: "Download Single PNG or Multi-Page ZIP",
        text: "Save a single lossless PNG directly—or download every page neatly numbered inside a ZIP bundle—with zero watermarks.",
      },
    ],
    whyUse: [
      "Lossless PNG fidelity with 72 / 150 / 200 / 300 DPI presets: preserves sharp text edges and thin diagram strokes without JPEG compression fuzz.",
      "Optional transparent-background export: lift vector artwork, stamps, and diagrams off white PDF pages cleanly into alpha-channel PNGs.",
      `Runs strictly in your browser up to ${SITE_FACTS.maxFileSizeLabel}: multi-page ZIP downloads happen locally, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Export Crisp Diagrams, Charts & Engineering Drawings",
        text: "Avoid blurry JPEG haloing around fine lines and small axis labels by rendering technical PDF pages at 300 DPI lossless PNG.",
      },
      {
        title: "Extract Transparent PNG Logos & Stamps From Print PDFs",
        text: "Enable Transparent Background to turn single-page PDF brand proofs into transparent PNG overlays for web headers and slide decks.",
      },
      {
        title: "Embed High-Contrast PDF Tables in Documentation & Wikis",
        text: "Render clean PNG snapshots of financial tables or architecture diagrams for Notion, Confluence, and GitHub READMEs.",
      },
      {
        title: "Batch-Convert Multi-Page Slide Decks Into a PNG ZIP",
        text: "Convert every page of a presentation PDF into numbered lossless PNG images packaged in one local ZIP download.",
      },
    ],
    faq: [
      {
        q: "Why choose PDF to PNG instead of PDF to JPG?",
        a: "PNG uses lossless compression so small text, sharp borders, and diagrams stay crystal clear without JPEG mosquito noise—and PNG also supports our Transparent Background toggle.",
      },
      {
        q: "Which DPI settings are available in PDF to PNG?",
        a: "You can render pages at 72, 150, 200, or 300 DPI. Higher DPI increases pixel dimensions for sharper zooming and printing.",
      },
      {
        q: "How does multi-page PDF to PNG export work?",
        a: "A 1-page PDF downloads as a direct .png file, while multi-page PDFs package all rendered PNG pages cleanly into a single ZIP archive.",
      },
      {
        q: "Are my PDFs uploaded to a server during conversion?",
        a: "No. Canvas rendering and ZIP creation run strictly inside your browser tab on your device.",
      },
      {
        q: "Is PDF to PNG free and watermark-free?",
        a: `Yes. Files up to ${SITE_FACTS.maxFileSizeLabel} export watermark-free with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens on a free account.`,
      },
    ],
  },

  "pdf-to-text": {
    status: "approved",
    howToHeading: "How to Extract Plain Text (.TXT) From a PDF Online",
    intro:
      `Strip away heavy page styling and pull raw selectable copy out of manuals, transcripts, and research papers with this browser-side pdf to text extractor. Drop any text-based PDF up to ${SITE_FACTS.maxFileSizeLabel}, optionally include page-break headers to track page numbers, and download clean UTF-8 .txt locally without uploading confidential files.`,
    steps: [
      {
        title: "Select Your PDF Document",
        text: `Upload a text-based PDF (up to ${SITE_FACTS.maxFileSizeLabel}) directly into your browser tab. Parsing stays 100% local on your device.`,
      },
      {
        title: "Toggle Optional Page Break Headers",
        text: "Enable Include Page Break Headers if you want clear page markers separating each PDF page inside the exported plain text file.",
      },
      {
        title: "Extract Reading-Order UTF-8 Text Locally",
        text: "The converter reads text streams in natural reading order across paragraphs and multi-column sections directly in browser memory.",
      },
      {
        title: "Download Your Clean .TXT File",
        text: "Save the UTF-8 .txt file immediately for scripts, text editors, search indexing, or copy-pasting with zero watermarks.",
      },
    ],
    whyUse: [
      "Clean UTF-8 plain text in reading order: strips visual PDF clutter while keeping optional page-break headers so references stay traceable.",
      "Zero server transmission for sensitive documents: legal transcripts, medical summaries, and internal memos extract strictly inside your tab.",
      `Fast local processing up to ${SITE_FACTS.maxFileSizeLabel}: free to use with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Feed Clean Document Text Into Scripts & Diff Tools",
        text: "Extract raw UTF-8 .txt from PDF reports so command-line tools, regex searches, or Python scripts can parse data cleanly.",
      },
      {
        title: "Copy Long Research Quotes Without Broken PDF Line Wraps",
        text: "Pull continuous paragraphs from academic PDFs without fighting erratic multi-column copy-paste selection inside PDF viewers.",
      },
      {
        title: "Archive Lightweight Searchable Transcripts",
        text: "Store tiny plain-text copies alongside multi-megabyte PDFs for rapid full-text search across local folders.",
      },
      {
        title: "Pair With PDF OCR for Image-Only Scanned PDFs",
        text: "If your PDF contains scanned pictures with no embedded text layer, run our PDF OCR tool first to recognize characters.",
      },
    ],
    faq: [
      {
        q: "Does PDF to Text work on scanned image-only PDFs?",
        a: "PDF to Text extracts embedded selectable text layers directly from the PDF. If your PDF is a flat camera scan with no text layer, use our PDF OCR tool instead.",
      },
      {
        q: "What encoding does the exported .txt file use?",
        a: "Output files are saved as clean UTF-8 plain text (text/plain; charset=utf-8), preserving accented characters and Unicode symbols.",
      },
      {
        q: "Can I keep page boundaries marked in the text output?",
        a: "Yes. Enable the Include Page Break Headers toggle before converting to insert clear page dividers between pages.",
      },
      {
        q: "Are my PDFs uploaded to bg.tools servers?",
        a: "No. Text stream extraction runs locally inside your browser tab without uploading your document.",
      },
      {
        q: "Is PDF to Text free to use?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "pdf-to-html": {
    status: "approved",
    howToHeading: "How to Convert a PDF to HTML5 Webpages Online",
    intro:
      `Publish policy manuals, product datasheets, and newsletters directly to the web without forcing visitors to download bulky attachments using this browser-side pdf to html converter. Load a PDF up to ${SITE_FACTS.maxFileSizeLabel}, choose Editable semantic HTML5 (headings, lists, tables, clean CSS) or Exact-Visual layout mode, and save a self-contained .html file locally.`,
    steps: [
      {
        title: "Upload Your Source PDF File",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into the converter. Document parsing and HTML generation run locally inside your browser tab.`,
      },
      {
        title: "Choose Editable Semantic or Exact-Visual Mode",
        text: "Pick Editable mode for responsive semantic HTML5 headings, paragraphs, lists, and tables—or Exact-Visual mode to preserve fixed page appearances.",
      },
      {
        title: "Generate Self-Contained HTML5 & Embedded CSS",
        text: "Your browser compiles a single clean .html file with embedded styles and no external CDN dependencies.",
      },
      {
        title: "Download Your Web-Ready .HTML File",
        text: "Save the finished .html page locally to open in any browser, inspect in VS Code, or paste into your CMS.",
      },
    ],
    whyUse: [
      "Two practical layout modes: generate responsive, editable semantic HTML5 markup or preserve exact visual page fidelity depending on your publishing goal.",
      "Self-contained single-file HTML5 output: includes clean inline CSS so the exported webpage opens reliably offline or on any static host.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: draft docs and intranet handbooks convert locally, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Migrate PDF Policies & Manuals Into Web Help Centers",
        text: "Convert static HR handbooks, terms PDFs, and user manuals into clean semantic HTML headings and paragraphs ready for CMS publishing.",
      },
      {
        title: "Make PDF Reports Mobile-Readable in Any Browser",
        text: "Turn pinch-to-zoom A4 reports into responsive HTML5 pages that reflow comfortably on phones and tablets.",
      },
      {
        title: "Preserve Exact Print Styling for Web Previews",
        text: "Switch to Exact-Visual mode when displaying brochures or certificates online where fixed visual alignment matters most.",
      },
      {
        title: "Inspect Extracted Markup in Code Editors",
        text: "Open the standalone .html file in VS Code to borrow structured tables and headings without manually re-coding from a PDF viewer.",
      },
    ],
    faq: [
      {
        q: "What is the difference between Editable and Exact-Visual modes in PDF to HTML?",
        a: "Editable mode outputs clean semantic HTML5 (headings, paragraphs, lists, and tables) with responsive CSS that you can easily edit or paste into a CMS. Exact-Visual mode prioritizes matching the fixed visual look of each PDF page.",
      },
      {
        q: "Does the exported HTML file require external stylesheets or scripts?",
        a: "No. It exports a self-contained HTML5 document with embedded CSS so it opens cleanly offline or on any web server.",
      },
      {
        q: "Are my PDFs uploaded to a server during conversion?",
        a: "No. All PDF parsing and HTML generation run strictly inside your browser tab.",
      },
      {
        q: "What if I want Markdown instead of HTML for Notion or GitHub?",
        a: "Use our companion PDF to Markdown converter, which outputs clean GitHub-Flavored Markdown (.md) with optional YAML frontmatter.",
      },
      {
        q: "Is PDF to HTML free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "pdf-to-markdown": {
    status: "approved",
    howToHeading: "How to Convert a PDF to Markdown (.MD) Online",
    intro:
      `Move technical specs, whitepapers, and SOPs cleanly into Obsidian, Notion, GitHub wikis, or LLM prompt pipelines with this browser-side pdf to markdown converter. Upload a PDF up to ${SITE_FACTS.maxFileSizeLabel}, optionally include YAML frontmatter and page dividers, and export structured GitHub-Flavored Markdown (.md) with headings, bullet lists, and pipe tables locally.`,
    steps: [
      {
        title: "Load Your PDF Into Your Browser",
        text: `Drop a text-based PDF up to ${SITE_FACTS.maxFileSizeLabel} into the workspace. All text structure analysis runs locally on your device.`,
      },
      {
        title: "Toggle Frontmatter & Page Dividers",
        text: "Enable Include Frontmatter & Page Dividers to prepend YAML metadata and horizontal page separators for knowledge bases like Obsidian.",
      },
      {
        title: "Convert Structure Into GitHub-Flavored Markdown",
        text: "Your browser maps PDF heading hierarchy, bulleted lists, paragraphs, and simple tables into clean .md syntax automatically.",
      },
      {
        title: "Download Your Clean .MD File",
        text: "Save the UTF-8 .md file locally ready to commit to Git, paste into Notion, or chunk for AI retrieval workflows.",
      },
    ],
    whyUse: [
      "Structured GitHub-Flavored Markdown output: preserves headings, bullet lists, and pipe tables rather than dumping a flat wall of unformatted text.",
      "Optional YAML frontmatter & page dividers: tailored for Obsidian vaults, Hugo/Docusaurus sites, and structured LLM context pipelines.",
      `Private local browser conversion up to ${SITE_FACTS.maxFileSizeLabel}: proprietary engineering docs stay on your machine, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Prepare Technical PDFs for LLM Prompts & RAG Pipelines",
        text: "Convert lengthy specs and research PDFs into token-efficient Markdown with clean headings and pipe tables for AI workflows.",
      },
      {
        title: "Import Reference PDFs Into Obsidian & Notion Knowledge Bases",
        text: "Enable YAML frontmatter and drop clean .md notes straight into your personal wiki or team workspace.",
      },
      {
        title: "Migrate Legacy PDF Docs Into GitHub Repositories",
        text: "Turn static PDF onboarding guides and API handbooks into version-controlled README.md and docs/*.md files.",
      },
      {
        title: "Round-Trip Back to PDF After Editing",
        text: "Revise the exported .md file in your favorite editor and re-typeset it anytime with our companion Markdown to PDF tool.",
      },
    ],
    faq: [
      {
        q: "Does PDF to Markdown preserve headings, lists, and tables?",
        a: "Yes. The converter outputs GitHub-Flavored Markdown (.md), translating detected headings, bullet lists, and simple tabular layouts into Markdown headings, lists, and pipe tables.",
      },
      {
        q: "What does the Include Frontmatter & Page Dividers option add?",
        a: "When enabled, it adds a clean YAML frontmatter metadata header at the top of the .md file and inserts page break dividers between PDF pages.",
      },
      {
        q: "Does PDF to Markdown work on scanned image-only PDFs?",
        a: "It extracts embedded PDF text layers. For scanned PDFs with no selectable text, run our PDF OCR tool first to create a searchable text layer.",
      },
      {
        q: "Are my confidential technical PDFs uploaded to a server?",
        a: "No. Conversion runs strictly inside your browser tab without sending files over the network.",
      },
      {
        q: "Is PDF to Markdown free to use?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "pdf-to-epub": {
    status: "approved",
    howToHeading: "How to Convert a PDF to an EPUB 3.0 E-Book Online",
    intro:
      `Read long manuscripts, academic articles, and essays comfortably on small e-ink screens without constant zooming using this browser-side pdf to epub converter. Drop any PDF up to ${SITE_FACTS.maxFileSizeLabel}, choose Editable reflowable text or Exact-Visual layout mode, and generate a standard EPUB 3.0 (.epub) e-book with table-of-contents navigation locally.`,
    steps: [
      {
        title: "Upload Your PDF Manuscript or Book",
        text: `Select a PDF up to ${SITE_FACTS.maxFileSizeLabel} from your device. Parsing and EPUB 3.0 ZIP packaging run completely inside your browser tab.`,
      },
      {
        title: "Pick Editable Reflowable or Exact-Visual Layout",
        text: "Choose Editable mode so e-readers can resize fonts and reflow paragraphs cleanly, or Exact-Visual mode for illustrated fixed-layout pages.",
      },
      {
        title: "Build Standards-Compliant EPUB 3.0 Package Locally",
        text: "Your browser generates chapters, table-of-contents navigation, and valid application/epub+zip structure without cloud queues.",
      },
      {
        title: "Download Your .EPUB E-Book",
        text: "Save the .epub file locally to transfer into Apple Books, Kobo, Calibre, PocketBook, or Send-to-Kindle apps.",
      },
    ],
    whyUse: [
      "Standards-based EPUB 3.0 with TOC navigation: opens cleanly in Apple Books, Kobo, Calibre, Android readers, and Kindle import workflows.",
      "Reflowable Editable mode or Exact-Visual mode: adapt prose books for adjustable e-reader font sizes or keep visual pages intact.",
      `100% client-side conversion up to ${SITE_FACTS.maxFileSizeLabel}: unpublished manuscripts never leave your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Read Academic Papers & Whitepapers on Kobo or Kindle",
        text: "Reflow cramped two-column research PDFs into comfortable single-column EPUB chapters with adjustable typography.",
      },
      {
        title: "Preview Self-Published Drafts in Apple Books & Calibre",
        text: "Test how an exported manuscript PDF reads across mobile phones and tablets before final publishing.",
      },
      {
        title: "Archive Public-Domain Books & Long Essays for Offline E-Readers",
        text: "Convert lengthy historical PDFs into portable .epub files with built-in chapter navigation.",
      },
      {
        title: "Convert Back to Printable PDF Anytime",
        text: "Need a fixed-page printable copy from an e-book later? Use our companion EPUB to PDF tool.",
      },
    ],
    faq: [
      {
        q: "Which e-readers support the exported EPUB 3.0 files?",
        a: "Standard EPUB 3.0 (.epub) files work natively in Apple Books, Kobo, Calibre, Google Play Books, PocketBook, and Amazon's Send to Kindle service.",
      },
      {
        q: "Should I pick Editable or Exact-Visual mode for PDF to EPUB?",
        a: "Choose Editable mode for text-heavy books and essays so you can change font size and margins on your e-reader. Choose Exact-Visual mode for heavily illustrated layouts where page design must stay fixed.",
      },
      {
        q: "Are my manuscripts uploaded to external servers?",
        a: "No. Everything—from text extraction to EPUB 3.0 packaging—runs locally inside your browser tab.",
      },
      {
        q: "Can it convert DRM-protected PDFs?",
        a: "No. DRM-locked files cannot be read; standard unprotected PDFs up to 30 MB convert cleanly.",
      },
      {
        q: "Is PDF to EPUB free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "pdf-to-svg": {
    status: "approved",
    howToHeading: "How to Convert a PDF to Scalable SVG Online",
    intro:
      `Bring print diagrams, vector logos, and architectural sheets into Figma, Illustrator, or responsive web pages with this local pdf to svg converter. Load a PDF up to ${SITE_FACTS.maxFileSizeLabel}, switch between Hybrid-Exact fidelity or Pure-Vector-Text SVG output plus 72–300 DPI settings, and export clean .svg files straight from your browser.`,
    steps: [
      {
        title: "Drop Your PDF Artwork Into the Workspace",
        text: `Select a PDF up to ${SITE_FACTS.maxFileSizeLabel} containing logos, diagrams, charts, or multi-page vector illustrations.`,
      },
      {
        title: "Choose Hybrid-Exact or Pure-Vector-Text SVG Mode",
        text: "Pick Hybrid-Exact mode for pixel-faithful visual reproduction, or Pure-Vector-Text mode for lightweight editable text and vector shapes.",
      },
      {
        title: "Pick Output Resolution (72, 150, 200, or 300 DPI)",
        text: "Adjust the DPI setting when raster fallbacks are embedded inside hybrid SVGs so textures and gradients stay crisp.",
      },
      {
        title: "Download Your .SVG File or Multi-Page ZIP",
        text: "Save a single .svg file directly—or a ZIP archive of numbered SVGs for multi-page PDFs—locally with zero watermarks.",
      },
    ],
    whyUse: [
      "Dual SVG modes (Hybrid-Exact & Pure-Vector-Text): choose between exact visual matching or lightweight editable SVG text and geometry.",
      "Resolution control (72–300 DPI) plus multi-page ZIP export: smoothly handle single-page brand marks or multi-page technical sheets.",
      `Runs strictly in your browser up to ${SITE_FACTS.maxFileSizeLabel}: unreleased design proofs stay on your machine, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Import PDF Logos & Brand Sheets Into Figma or Illustrator",
        text: "Convert single-page PDF brand assets into clean .svg files you can drop directly onto design canvases.",
      },
      {
        title: "Embed Sharp Diagrams & Charts on Retina Websites",
        text: "Export PDF flowcharts and infographics as scalable SVG markup that stays crisp on high-DPI displays.",
      },
      {
        title: "Extract Selectable Vector Text Layers for Slide Graphics",
        text: "Use Pure-Vector-Text mode to bring structured diagram labels into vector editors without blurry raster screenshots.",
      },
      {
        title: "Batch-Export Multi-Page PDF Sheets to SVG Archives",
        text: "Convert multi-page architectural or pattern PDFs into one numbered ZIP of SVG pages locally.",
      },
    ],
    faq: [
      {
        q: "What is the difference between Hybrid-Exact and Pure-Vector-Text in PDF to SVG?",
        a: "Hybrid-Exact preserves exact visual fidelity (combining SVG structure with high-DPI rendering where needed), while Pure-Vector-Text outputs lightweight scalable text and shapes for editing in tools like Figma or Inkscape.",
      },
      {
        q: "Can I open the exported .svg files in Figma, Illustrator, and Inkscape?",
        a: "Yes. The output uses standards-compliant SVG (image/svg+xml) compatible with modern browsers and vector design apps.",
      },
      {
        q: "Will a scanned photo inside a PDF automatically become traced vector paths?",
        a: "No. Raster photographs embedded inside a PDF remain bitmap images inside the SVG container; native PDF text and vector drawings convert cleanly.",
      },
      {
        q: "Are my design PDFs uploaded to a server?",
        a: "No. Conversion executes locally inside your browser tab without remote uploads.",
      },
      {
        q: "Is PDF to SVG free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "text-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert Plain Text (.TXT / .TEX) to PDF Online",
    intro:
      `Package server logs, plain-text notes, LaTeX source files, or structured data dumps into cleanly paginated documents using this local text to pdf converter. Upload .txt, .tex, .latex, .log, .csv, .json, or .xml files (up to ${SITE_FACTS.maxFileSizeLabel}), set page layout and typography locally in your browser, and download a clean PDF with zero watermarks.`,
    steps: [
      {
        title: "Select Your .TXT, .TEX, or Plain-Text File",
        text: `Upload a .txt, .tex, .latex, .log, .csv, .json, or .xml file (up to ${SITE_FACTS.maxFileSizeLabel}) directly inside your browser tab.`,
      },
      {
        title: "Configure Page Size, Orientation & Margins",
        text: "Choose A4 or US Letter page dimensions, Portrait or Landscape layout, and readable margins suited to prose or wide log lines.",
      },
      {
        title: "Typeset & Paginate Locally in Your Browser",
        text: "Your browser wraps long lines cleanly and inserts automatic page breaks without sending private notes or logs to remote servers.",
      },
      {
        title: "Download Your Paginated PDF Document",
        text: "Save your clean, printable PDF straight to your device with zero watermarks.",
      },
    ],
    whyUse: [
      "Broad plain-text input support: handles .txt, .tex, .latex, .log, .csv, .json, and .xml source files in one local picker.",
      "Clean automatic pagination and wrapping: prevents clipped right-hand edges on long server logs, notes, and source listings.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: sensitive logs and config snippets never leave your machine, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Archive Audit Logs, Config Files & Incident Timelines",
        text: "Turn raw .log, .json, or .xml exports into fixed, printable PDF attachments for compliance reviews and ticket handoffs.",
      },
      {
        title: "Print Plain-Text Drafts, Meeting Notes & Checklists",
        text: "Convert simple Notepad or macOS TextEdit .txt notes into neat A4 or Letter PDFs that look identical on every device.",
      },
      {
        title: "Share Plain-Text Receipts & Legacy System Reports",
        text: "Wrap fixed-width ERP or terminal text reports into clean PDF pages for clients and accounting teams.",
      },
      {
        title: "Convert Formatted Markdown When You Need Headings & Tables",
        text: "If your source file uses Markdown syntax (# headings, tables, code fences), use our dedicated Markdown to PDF converter.",
      },
    ],
    faq: [
      {
        q: "Which text file extensions does Text to PDF accept?",
        a: `It accepts .txt, .tex, .latex, .log, .csv, .json, and .xml plain-text files up to ${SITE_FACTS.maxFileSizeLabel} locally in your browser.`,
      },
      {
        q: "Does Text to PDF compile full TeX/LaTeX packages like pdflatex?",
        a: "It typesets .txt and .tex source text cleanly into paginated PDF pages inside your browser; complex LaTeX macro packages and custom bibliography engines still require a local TeX distribution.",
      },
      {
        q: "Are my log files or notes uploaded to a server?",
        a: "No. Reading and PDF generation execute strictly inside your browser tab on your device.",
      },
      {
        q: "Will long lines get cut off at the right margin?",
        a: "No. The local layout builder wraps long lines cleanly within your selected page margins and paginates automatically.",
      },
      {
        q: "Is Text to PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "markdown-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert Markdown (.MD) to PDF Online",
    intro:
      `Turn GitHub READMEs, architecture specs, and Obsidian notes into polished, shareable documents with this local markdown to pdf converter. Upload any .md, .markdown, or .txt file (up to ${SITE_FACTS.maxFileSizeLabel}), render GitHub-Flavored Markdown headings, tables, fenced code blocks, lists, and blockquotes right in your tab, and save a crisp PDF with zero uploads.`,
    steps: [
      {
        title: "Upload Your .MD or .Markdown File",
        text: `Select a .md, .markdown, or .txt file (up to ${SITE_FACTS.maxFileSizeLabel}) from your device. Parsing stays strictly inside your browser.`,
      },
      {
        title: "Choose Page Size, Margins & Layout Preferences",
        text: "Configure A4 or Letter sizing, orientation, and spacing so code blocks and Markdown tables fit comfortably across pages.",
      },
      {
        title: "Render GFM Headings, Code Fences & Tables Locally",
        text: "The browser parser formats headings, bold/italic text, ordered and bullet lists, blockquotes, pipe tables, and fenced code blocks cleanly.",
      },
      {
        title: "Download Your Typeset PDF",
        text: "Export the finished PDF straight to your computer with zero watermarks and zero server uploads.",
      },
    ],
    whyUse: [
      "Full GitHub-Flavored Markdown rendering: neatly styles headings, tables, fenced code blocks, lists, and blockquotes without installing Pandoc or headless Chrome.",
      "Zero cloud upload for private repositories: internal RFCs, design docs, and proprietary READMEs render strictly in your browser tab.",
      `Clear limits up to ${SITE_FACTS.maxFileSizeLabel}: export watermark-free PDFs with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens when signed in.`,
    ],
    useCases: [
      {
        title: "Export GitHub READMEs & Technical Proposals for Stakeholders",
        text: "Share clean PDF versions of repository documentation and engineering RFCs with non-technical clients who don't use Git.",
      },
      {
        title: "Print Study Guides & Notes Written in Obsidian or VS Code",
        text: "Turn structured Markdown study sheets with code snippets and summary tables into crisp printable PDFs.",
      },
      {
        title: "Create Deliverable Changelogs & Release Notes",
        text: "Format CHANGELOG.md files into clean PDF handoff documents for enterprise release approvals.",
      },
      {
        title: "Combine With Add Page Numbers or Protect PDF",
        text: "After exporting your Markdown to PDF, add footers with Add Page Numbers or lock distribution with Password Protect PDF.",
      },
    ],
    faq: [
      {
        q: "Which Markdown elements does Markdown to PDF support?",
        a: "It renders GitHub-Flavored Markdown including H1–H6 headings, paragraphs, bold/italic inline styles, bulleted and numbered lists, pipe tables, blockquotes, and fenced code blocks.",
      },
      {
        q: "Which file extensions are accepted?",
        a: `You can upload .md, .markdown, and .txt files up to ${SITE_FACTS.maxFileSizeLabel} directly in your browser.`,
      },
      {
        q: "Are my private technical docs sent to a server?",
        a: "No. Markdown parsing and PDF layout building run 100% locally inside your browser tab.",
      },
      {
        q: "Can I convert a PDF back into Markdown later?",
        a: "Yes. Use our companion PDF to Markdown converter to extract headings, lists, and tables from a PDF into clean .md syntax.",
      },
      {
        q: "Is Markdown to PDF free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "epub-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert an EPUB E-Book to PDF Online",
    intro:
      `Turn DRM-free digital books into printable, fixed-page documents for highlighting, desktop review, or physical binding with this local epub to pdf converter. Drop any .epub file up to ${SITE_FACTS.maxFileSizeLabel} into your browser to extract chapters in spine reading order with cover metadata and clean pagination—completely on your device.`,
    steps: [
      {
        title: "Select Your DRM-Free .EPUB E-Book",
        text: `Upload an unprotected .epub file (up to ${SITE_FACTS.maxFileSizeLabel}). Archive unpacking and chapter parsing run locally inside your browser tab.`,
      },
      {
        title: "Pick Page Size, Margins & Orientation",
        text: "Choose A4 or US Letter page size and comfortable margins for desktop reading, annotation, or two-sided printing.",
      },
      {
        title: "Parse Spine Chapters & Metadata Locally",
        text: "The browser engine reads the EPUB spine in exact chapter order along with cover metadata and lays out paginated PDF pages.",
      },
      {
        title: "Download Your Printable PDF Book",
        text: "Save the generated PDF directly to your device with zero watermarks and zero cloud storage.",
      },
    ],
    whyUse: [
      "Exact spine-order chapter extraction: follows the EPUB OPF spine manifest so chapters, frontmatter, and appendices stay in proper reading order.",
      "Fixed-page output ready for markup & printing: annotate chapters in any PDF reader or print clean study copies on A4 or Letter paper.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: DRM-free e-books and draft manuscripts convert locally, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Print DRM-Free Technical E-Books & Study Guides",
        text: "Convert open-source programming books and course readers from .epub into clean paginated PDFs for physical printing.",
      },
      {
        title: "Highlight & Annotate Chapters in Desktop PDF Tools",
        text: "Move an e-book into fixed PDF pages so you can add margin notes with Annotate PDF or Apple Preview.",
      },
      {
        title: "Share Beta-Reader Manuscripts Without Requiring an E-Reader App",
        text: "Turn an author-exported .epub draft into a universal PDF reviewers can open on any laptop or phone.",
      },
      {
        title: "Extract Only Specific Chapters After Conversion",
        text: "Run the resulting PDF through Extract Pages From PDF to pull out a single chapter for class distribution.",
      },
    ],
    faq: [
      {
        q: "Does EPUB to PDF work on DRM-protected Kindle or Adobe Digital Editions books?",
        a: "No. Only DRM-free .epub files can be read and converted. DRM-encrypted store purchases cannot be decrypted by this tool.",
      },
      {
        q: "Does it keep chapters in the book's original reading order?",
        a: "Yes. The converter reads the EPUB package spine manifest to extract and paginate chapters in their intended reading order along with cover metadata.",
      },
      {
        q: "Are my .epub files uploaded to bg.tools servers?",
        a: "No. Unpacking the EPUB container and building the PDF run strictly inside your browser tab.",
      },
      {
        q: "What is the maximum .epub file size supported?",
        a: `You can convert DRM-free .epub files up to ${SITE_FACTS.maxFileSizeLabel} directly in your browser.`,
      },
      {
        q: "Is EPUB to PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "rotate-pdf-pages": {
    status: "approved",
    howToHeading: "How to Rotate PDF Pages Permanently Online",
    intro:
      `Fix upside-down scanner batches, sideways landscape tables, or mixed-orientation contracts permanently when you rotate pdf pages locally in your browser. Load any PDF up to ${SITE_FACTS.maxFileSizeLabel}, spin individual thumbnails or rotate All, Odd, Even, or Current pages by 90°, 180°, or 270°, and save a lossless PDF whose upright orientation sticks in every viewer.`,
    steps: [
      {
        title: "Open Your PDF in the Thumbnail Workspace",
        text: `Upload a PDF up to ${SITE_FACTS.maxFileSizeLabel}. Every page renders locally in your browser so you can spot sideways or inverted sheets at a glance.`,
      },
      {
        title: "Rotate Individual Pages or Choose a Batch Scope",
        text: "Click per-page rotate controls on specific sideways pages, or apply 90°, 180°, or 270° rotation uniformly across All, Odd, Even, or Current pages.",
      },
      {
        title: "Verify Upright Alignment in the Live Preview",
        text: "Check that every portrait and landscape page reads upright before saving—rotation updates native PDF page metadata without re-compressing images.",
      },
      {
        title: "Download Your Permanently Rotated PDF",
        text: "Save the corrected PDF immediately to your device with zero watermarks and preserved text searchability.",
      },
    ],
    whyUse: [
      "Per-page and batch rotation scopes: rotate individual thumbnails by custom angles or apply 90°, 180°, or 270° across All, Odd, Even, or Current pages.",
      "Lossless native PDF rotation via pdf-lib: updates page rotation metadata directly so text stays selectable and embedded photos never lose sharpness.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: scanned IDs and contracts never leave your machine, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Fix Upside-Down Duplex Office Scans",
        text: "Select Even pages and apply 180° rotation in one click when a double-sided office scanner flips every back page upside down.",
      },
      {
        title: "Turn Sideways Landscape Financial Tables Upright",
        text: "Rotate just pages 7 and 8 by 90° while keeping the rest of your portrait annual report untouched.",
      },
      {
        title: "Correct Phone-Captured Receipts & Forms Before Filing",
        text: "Permanently save portrait orientation so accountants and HR portals don't have to rotate pages every time they open the file.",
      },
      {
        title: "Combine Rotation With Reordering or Page Deletion",
        text: "Need to drag pages into a new order at the same time? Open our companion Rearrange PDF Pages workspace.",
      },
    ],
    faq: [
      {
        q: "Does rotating a PDF save the new orientation permanently?",
        a: "Yes. Unlike temporary viewer rotation buttons, this tool writes the updated 90°, 180°, or 270° rotation directly into the PDF file so it opens upright in Chrome, Acrobat, Preview, and mobile viewers.",
      },
      {
        q: "Can I rotate only specific pages or just odd/even pages?",
        a: "Yes. You can rotate individual pages independently using per-page controls, or apply a uniform 90°, 180°, or 270° turn to All, Odd, Even, or Current pages.",
      },
      {
        q: "Does rotating a PDF lower image quality or break selectable text?",
        a: "No. Rotation updates each page's native PDF rotation attribute losslessly via pdf-lib—text remains selectable and images are not re-compressed.",
      },
      {
        q: "Are my PDFs uploaded to a server?",
        a: "No. Thumbnail previews and PDF saving run strictly inside your browser tab on your device.",
      },
      {
        q: "Is Rotate PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "rearrange-pdf-pages": {
    status: "approved",
    howToHeading: "How to Rearrange PDF Pages Online",
    intro:
      `Put out-of-order scans, appendix sheets, and presentation slides back into the exact sequence you need when you rearrange pdf pages visually in your browser. Load a PDF up to ${SITE_FACTS.maxFileSizeLabel}, drag page thumbnails into place—and duplicate, rotate, delete, or insert blank separator pages as needed—then save a clean PDF locally while keeping document metadata intact.`,
    steps: [
      {
        title: "Upload Your Multi-Page PDF",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into your browser tab to generate an interactive thumbnail grid of every page locally.`,
      },
      {
        title: "Drag & Drop Pages Into Your Desired Sequence",
        text: "Grab any page thumbnail and move it to its new position to reorganize chapters, move cover sheets, or fix shuffled scan stacks.",
      },
      {
        title: "Optional: Duplicate, Rotate, Delete, or Insert Blank Pages",
        text: "Fine-tune your deck in the same pass by duplicating key pages, rotating sideways sheets, removing unwanted pages, or inserting blank divider pages.",
      },
      {
        title: "Download Your Reordered PDF",
        text: "Export the rebuilt PDF directly from your browser with preserved Title, Author, and Subject metadata and zero watermarks.",
      },
    ],
    whyUse: [
      "Complete page organizer in one visual grid: reorder by drag-and-drop plus duplicate, rotate, delete, or insert blank pages matching your document's page size.",
      "Lossless page copying with metadata preserved: copies native PDF page objects via pdf-lib without rasterizing text or degrading embedded graphics.",
      `Private browser-side editing up to ${SITE_FACTS.maxFileSizeLabel}: client binders and legal exhibits stay on your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Fix Shuffled Multi-Page Scanner Outputs",
        text: "Drag mis-fed paper scans back into proper chronological order without re-scanning the entire stack.",
      },
      {
        title: "Move Executive Summaries & Cover Pages to the Front",
        text: "Reorganize merged project reports by pulling summary sheets ahead of technical appendices.",
      },
      {
        title: "Insert Blank Backing Pages for Duplex Book Printing",
        text: "Drop blank separator pages before new chapters so every section starts cleanly on a right-hand printed page.",
      },
      {
        title: "Duplicate Template Forms Inside One Packet",
        text: "Clone a reusable checklist or inspection sheet multiple times inside one PDF before printing.",
      },
    ],
    faq: [
      {
        q: "Can I also rotate, delete, duplicate, or insert blank pages while rearranging?",
        a: "Yes. The Rearrange PDF Pages engine supports drag-and-drop reordering, per-page rotation, duplication, page removal, and inserting blank pages sized to match your document.",
      },
      {
        q: "Does rearranging pages reduce PDF text or image quality?",
        a: "No. Pages are copied losslessly at the PDF object level using pdf-lib, preserving crisp vector text, links, and original Title/Author/Subject metadata.",
      },
      {
        q: "Are my PDFs uploaded to bg.tools servers?",
        a: "No. All thumbnail rendering and PDF assembly happen locally inside your browser tab.",
      },
      {
        q: "What if I want to combine pages from two different PDF files?",
        a: "Combine the files first using Merge PDF, then reorder individual pages here if needed.",
      },
      {
        q: "Is Rearrange PDF Pages free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "remove-pdf-pages": {
    status: "approved",
    howToHeading: "How to Delete Pages From a PDF Online",
    intro:
      `Strip out accidental blank scans, outdated cover letters, or confidential internal pages cleanly when you delete pages from pdf files locally in your browser. Open any PDF up to ${SITE_FACTS.maxFileSizeLabel}, click the unwanted thumbnails to mark them for removal (leaving at least one page), and save a trimmed lossless PDF with zero server uploads.`,
    steps: [
      {
        title: "Load Your PDF Document Locally",
        text: `Upload a PDF up to ${SITE_FACTS.maxFileSizeLabel} directly inside your browser tab to preview every page thumbnail.`,
      },
      {
        title: "Click the Pages You Want to Delete",
        text: "Select individual blank sheets, duplicate scans, or unneeded appendix pages in the visual grid (at least 1 page must remain in the document).",
      },
      {
        title: "Review Remaining Pages Before Saving",
        text: "Verify the updated page count and remaining sequence before rebuilding the trimmed PDF losslessly in browser memory.",
      },
      {
        title: "Download Your Trimmed PDF",
        text: "Save the cleaned PDF straight to your device with preserved document metadata and zero watermarks.",
      },
    ],
    whyUse: [
      "Visual thumbnail selection prevents accidental cuts: inspect every page before marking blank, duplicate, or sensitive pages for deletion.",
      "Lossless pdf-lib reconstruction: copies kept pages directly without re-encoding text or embedded images, while preserving Title, Author, and Subject metadata.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: remove confidential internal sheets before emailing clients, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Remove Blank Back-Side Pages From Duplex Scans",
        text: "Clean up multi-page office scans by clicking out empty reverse pages before archiving or emailing.",
      },
      {
        title: "Strip Internal Pricing Notes Before Sharing Client Proposals",
        text: "Delete internal-only worksheets or draft cover sheets locally so clients receive only the final pages.",
      },
      {
        title: "Trim Trailing Terms & Boilerplate Pages From Statements",
        text: "Cut redundant instruction pages from bank statements, travel bookings, or utility bills before expense filing.",
      },
      {
        title: "Pull Out Kept Pages Instead With Extract Pages From PDF",
        text: "If you want to keep only 2 pages out of a 100-page manual, our companion Extract Pages From PDF tool is even faster.",
      },
    ],
    faq: [
      {
        q: "Does deleting pages modify or compress the remaining PDF pages?",
        a: "No. The kept pages are copied directly into a new PDF document via pdf-lib without rasterizing text or re-compressing embedded images.",
      },
      {
        q: "Can I delete all pages from a PDF?",
        a: "No. A valid PDF requires at least 1 remaining page, so the tool prevents deleting every page in the document.",
      },
      {
        q: "Are my confidential PDFs uploaded to a server when I remove pages?",
        a: "No. Page inspection and PDF rebuilding run strictly inside your browser tab on your device.",
      },
      {
        q: "What is the difference between Delete Pages From PDF and Extract Pages From PDF?",
        a: "Delete Pages removes the pages you select and keeps everything else; Extract Pages keeps only the pages you select (into one combined PDF or separate 1-page PDFs).",
      },
      {
        q: "Is Delete Pages From PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "extract-pdf-pages": {
    status: "approved",
    howToHeading: "How to Extract Pages From a PDF Online",
    intro:
      `Pull a single signed signature page, one tax schedule, or a hand-picked chapter out of a bulky binder when you extract pages from pdf files locally in your browser. Load any PDF up to ${SITE_FACTS.maxFileSizeLabel}, pick individual thumbnails or custom page ranges, and export them either as one combined standalone PDF or as separate 1-page PDF files with zero uploads.`,
    steps: [
      {
        title: "Upload Your Source PDF File",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into your browser tab to inspect page thumbnails locally without uploading sensitive files.`,
      },
      {
        title: "Select Individual Pages or Custom Page Ranges",
        text: "Click the specific pages you want to pull out—or enter page ranges (such as 1, 3–5, 9)—for exact selection.",
      },
      {
        title: "Choose Combined PDF or Separate 1-Page Files",
        text: "Save all selected pages together in a single standalone PDF, or export each extracted page as its own individual 1-page PDF file.",
      },
      {
        title: "Download Your Extracted PDF Output",
        text: "Save your clean extracted PDF (or separate page files) directly to your device with zero watermarks.",
      },
    ],
    whyUse: [
      "Two export options built in: bundle selected pages into one clean PDF or export every chosen page as its own standalone 1-page PDF.",
      "Lossless native page extraction via pdf-lib: keeps sharp vector typography, links, and Title/Author/Subject metadata untouched.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: pull sensitive clauses from multi-page contracts locally, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Pull Only the Signed Signature Page Out of a 40-Page Contract",
        text: "Extract page 39 cleanly as a lightweight standalone PDF for compliance archiving without emailing the whole agreement.",
      },
      {
        title: "Separate Individual Invoices From a Monthly Billing Packet",
        text: "Export each selected invoice page as its own standalone 1-page PDF file ready for per-vendor bookkeeping folders.",
      },
      {
        title: "Share One Chapter or Worksheet From a Course Textbook",
        text: "Select a specific chapter page range and save a focused study PDF for students or teammates.",
      },
      {
        title: "Need Embedded Photos Instead of Pages?",
        text: "To pull raw JPG/PNG photographs out of a PDF brochure, use our companion Extract PDF Images tool.",
      },
    ],
    faq: [
      {
        q: "Can I extract pages as one combined PDF or as individual single-page PDFs?",
        a: "Yes. Both modes are supported: you can save all selected pages together inside one new PDF, or export each selected page as its own standalone 1-page PDF.",
      },
      {
        q: "Does extracting pages reduce text clarity or image quality?",
        a: "No. Pages are copied losslessly at the PDF object level using pdf-lib, preserving original text searchability and graphic resolution.",
      },
      {
        q: "Are my PDFs uploaded to bg.tools servers?",
        a: "No. Page previewing and extraction run strictly inside your browser tab on your device.",
      },
      {
        q: "How is Extract Pages From PDF different from Split PDF?",
        a: "Split PDF divides an entire document at break points or fixed intervals, while Extract Pages lets you cherry-pick exact non-contiguous pages (like pages 2, 5, and 11) to save.",
      },
      {
        q: "Is Extract Pages From PDF free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "protect-pdf": {
    status: "approved",
    howToHeading: "How to Password Protect a PDF Online",
    intro:
      `Add an open password and basic print/copy permissions before emailing salary slips, tax filings, or client drafts when you password protect pdf files locally in your browser. Upload a PDF up to ${SITE_FACTS.maxFileSizeLabel}, set a user password (plus optional owner password and Allow Printing / Allow Copying toggles), and apply ISO 32000-1 128-bit RC4 PDF encryption right inside your tab—neither your file nor your password is ever sent to a server.`,
    steps: [
      {
        title: "Load Your PDF Locally in Your Browser",
        text: `Select a PDF up to ${SITE_FACTS.maxFileSizeLabel} from your device. Both the PDF bytes and your password stay strictly inside local browser memory.`,
      },
      {
        title: "Set Your User Open Password (and Optional Owner Password)",
        text: "Type a strong user password required to open the file—or use our built-in random key generator—and optionally define a separate owner password.",
      },
      {
        title: "Configure Printing & Copying Permission Checkboxes",
        text: "Toggle Allow Printing and Allow Copying according to how recipients should interact with the document in standard PDF viewers.",
      },
      {
        title: "Encrypt Locally & Download Protected PDF",
        text: "Your browser applies ISO 32000-1 128-bit RC4 PDF encryption and downloads the password-protected PDF straight to your device with zero watermarks.",
      },
    ],
    whyUse: [
      "100% client-side encryption in your browser tab: neither your PDF document nor the password you type is ever uploaded, transmitted, or logged on bg.tools servers.",
      "Standard ISO 32000-1 128-bit RC4 PDF encryption with permission flags: compatible with Adobe Acrobat, Chrome, Edge, macOS Preview, and mobile PDF viewers.",
      `Clear limits up to ${SITE_FACTS.maxFileSizeLabel}: lock payslips and contracts watermark-free with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Require a Password Before Opening Emailed Payslips & Tax Returns",
        text: "Add a user open password locally so sensitive HR or accounting PDFs prompt for credentials before displaying content.",
      },
      {
        title: "Share Client Proposals With Print & Copy Permission Flags",
        text: "Set an owner password alongside printing and text-copying toggles for standard PDF viewer restrictions.",
      },
      {
        title: "Protect Scanned ID Copies Sent to Banks or Landlords",
        text: "Encrypt personal document bundles right inside your browser tab before attaching them to an email, then share the password via a separate channel.",
      },
      {
        title: "Remove the Password Later When No Longer Needed",
        text: "Whenever you need an unlocked archive copy and still have the password, open our companion Unlock PDF tool.",
      },
    ],
    faq: [
      {
        q: "Where does PDF encryption happen—are my file or password sent to a server?",
        a: "Encryption runs strictly locally inside your browser tab using client-side JavaScript. Neither your PDF nor your password is ever uploaded to or logged by bg.tools servers.",
      },
      {
        q: "What encryption standard does Password Protect PDF use?",
        a: "It applies standard ISO 32000-1 128-bit RC4 PDF encryption with user/owner passwords and standard Allow Printing and Allow Copying permission flags. For regulatory or high-assurance workflows requiring AES-256, use a dedicated desktop PDF suite.",
      },
      {
        q: "Can bg.tools recover my PDF if I forget the password?",
        a: "No. Because your password never leaves your browser, we have no way to recover or reset it. Always store the password safely in a password manager before closing the tab.",
      },
      {
        q: "Will every PDF viewer enforce the Allow Printing and Allow Copying flags?",
        a: "Standard viewers such as Adobe Acrobat and major browsers honor standard PDF permission flags, though third-party tools may ignore owner-only restrictions if no user open password is set.",
      },
      {
        q: "Is Password Protect PDF free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "unlock-pdf": {
    status: "approved",
    howToHeading: "How to Unlock a Password-Protected PDF Online",
    intro:
      `Remove repetitive password prompts from bank statements, utility bills, or contracts you own or are authorized to edit when you unlock pdf files locally in your browser. Load your PDF up to ${SITE_FACTS.maxFileSizeLabel}, enter the known open password to decrypt RC4-40, RC4-128, AES-128, or AES-256 protection inside your tab (or rebuild permission-restricted files you own without an open password), and download a clean unencrypted PDF without uploading your file or password.`,
    steps: [
      {
        title: "Select Your Protected PDF Locally",
        text: `Upload a password-protected or permission-restricted PDF (up to ${SITE_FACTS.maxFileSizeLabel}). All decryption runs locally inside your browser tab.`,
      },
      {
        title: "Enter the Known Document Password",
        text: "Type the valid password for the PDF when prompted. Unlock PDF verifies authorization locally and does not crack or brute-force unknown passwords.",
      },
      {
        title: "Decrypt & Rebuild an Unencrypted PDF in Browser Memory",
        text: "Your browser decrypts supported RC4-40, RC4-128, AES-128, and AES-256 PDFs via pdfjs-dist and rebuilds a brand-new unencrypted PDF (rebuilding unencrypted files losslessly, or reconstructing encrypted pages at 2× crisp resolution).",
      },
      {
        title: "Download Your Unlocked PDF",
        text: "Save the password-free PDF directly to your device ready for archiving, printing, or merging with zero watermarks.",
      },
    ],
    whyUse: [
      "100% local browser decryption: your sensitive statements and known password never leave your device or touch bg.tools servers.",
      "Supports standard RC4-40, RC4-128, AES-128, and AES-256 PDFs (with the valid password): removes open passwords cleanly for everyday filing.",
      `Transparent limits up to ${SITE_FACTS.maxFileSizeLabel}: unlock authorized files watermark-free with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Remove Repetitive Passwords From Monthly Bank & Credit Card Statements",
        text: "Enter your statement password once locally to save an unlocked copy into your encrypted personal tax or bookkeeping folder.",
      },
      {
        title: "Prepare Authorized Protected PDFs for Merging or Splitting",
        text: "Unlock a password-gated appendix locally first so you can combine it cleanly inside Merge PDF or Extract Pages.",
      },
      {
        title: "Save Permanent Unlocked Copies of Payslips & Insurance Policies",
        text: "Stop typing your date of birth or policy ID every time you open your own archived documents.",
      },
      {
        title: "Re-Lock With a New Password When Sharing Externally",
        text: "Need a fresh recipient password afterward? Open our companion Password Protect PDF tool locally.",
      },
    ],
    faq: [
      {
        q: "Can Unlock PDF open a file if I don't know the password?",
        a: "No. For user-password-protected PDFs, you must enter the valid open password—this tool never attempts password cracking or brute-forcing. If a PDF you own or are authorized to edit has only viewer/owner permission restrictions (no open password), the browser tool can rebuild an unrestricted copy directly.",
      },
      {
        q: "Where are my PDF and password processed?",
        a: "Strictly locally inside your browser tab via client-side pdfjs-dist and pdf-lib. Neither your file nor your password is ever uploaded to or logged by bg.tools servers.",
      },
      {
        q: "Which PDF encryption formats can Unlock PDF decrypt (with the known password)?",
        a: "It supports standard RC4-40, RC4-128, AES-128, and AES-256 encrypted PDFs when you provide the valid password.",
      },
      {
        q: "Will text remain selectable after unlocking a password-encrypted PDF?",
        a: "Unencrypted files are rebuilt losslessly as native vector PDFs; password-encrypted PDFs are decrypted and reconstructed as crisp 2× rendered pages in the new unlocked PDF, so text selection may be flattened on those files.",
      },
      {
        q: "Is Unlock PDF free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "compare-pdfs": {
    status: "approved",
    howToHeading: "How to Compare Two PDF Files Side by Side Online",
    intro:
      `Catch subtle contract edits, revised invoice totals, or shifted page layouts before signing when you compare pdf files directly inside your browser. Load two PDF versions (up to ${SITE_FACTS.maxFileSizeLabel} each), run combined Text + Visual diffing with word-level LCS highlights, visual difference heatmaps (Low/Medium/High sensitivity), and ignore-case/whitespace/punctuation filters, then export a structured PDF comparison report, CSV, or TXT log locally.`,
    steps: [
      {
        title: "Load Original (File A) and Revised (File B) PDFs",
        text: `Select both PDF versions (up to ${SITE_FACTS.maxFileSizeLabel} each) directly in your browser tab. Confidential legal and financial drafts stay 100% on your device.`,
      },
      {
        title: "Choose Text, Visual, or Combined Diff Mode & Filters",
        text: "Run Both Text & Visual diffing (or either mode individually), set Visual Sensitivity (Low, Medium, High), and toggle Ignore Case, Ignore Whitespace, or Ignore Punctuation.",
      },
      {
        title: "Inspect Page-by-Page Text Changes & Visual Heatmaps",
        text: "Review line-aligned and word-level additions, removals, and edits alongside pixel-level visual layout diff overlays and extracted AcroForm field values.",
      },
      {
        title: "Export a PDF Comparison Report, CSV, or TXT Log",
        text: "Download a structured PDF comparison report with summary metrics, page matrix, change log, and visual snapshots—or export CSV/TXT locally.",
      },
    ],
    whyUse: [
      "Text + Visual + AcroForm comparison in one browser workspace: combines word-level LCS text diffs with pixel-level visual heatmaps (Low/Medium/High sensitivity) and form-field extraction.",
      "Noise-reduction filters and audit exports: toggle Ignore Case, Ignore Whitespace, or Ignore Punctuation, then download a PDF Comparison Report, CSV, or TXT summary.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel} per file: confidential contract redlines never leave your machine, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Audit Contract Redlines & Vendor Agreements Before Signing",
        text: "Spot quietly added or removed words, altered dates, and changed fee figures between draft v1 and final v2 locally.",
      },
      {
        title: "Verify Print Proofs & Packaging Layout Revisions",
        text: "Switch to Visual or Both mode with High sensitivity to catch shifted logos, missing icons, or font-wrap changes between design proofs.",
      },
      {
        title: "Check Filled Form Values Across Revised Submissions",
        text: "Inspect differences in interactive AcroForm fields and annotations across updated application PDFs.",
      },
      {
        title: "Archive a Shareable PDF Diff Report for Compliance Review",
        text: "Export the executive PDF comparison report or CSV change list to document exactly what changed between policy revisions.",
      },
    ],
    faq: [
      {
        q: "Does Compare PDFs check both text changes and visual layout shifts?",
        a: "Yes. You can run Both mode (text + visual), Text-only word-level LCS diffing, or Visual-only pixel heatmap comparison with Low, Medium, or High sensitivity.",
      },
      {
        q: "Can I ignore harmless formatting differences like extra spaces or capitalization?",
        a: "Yes. Toggle Ignore Whitespace, Ignore Case, and Ignore Punctuation before comparing so real wording changes stand out clearly.",
      },
      {
        q: "What report formats can I download after comparing two PDFs?",
        a: "You can export a structured PDF Comparison Report (with summary stats, page matrix, change log, and visual snapshots) as well as CSV or plain TXT logs.",
      },
      {
        q: "Are my confidential contracts uploaded to a server during comparison?",
        a: "No. Text extraction, visual rendering, diff computation, and report generation all run strictly inside your browser tab.",
      },
      {
        q: "Is Compare PDFs free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "add-watermark-pdf": {
    status: "approved",
    howToHeading: "How to Add a Watermark to a PDF Online",
    intro:
      `Mark draft contracts, confidential board packs, or branded handouts clearly before distribution when you add watermark to pdf files locally in your browser. Upload a PDF up to ${SITE_FACTS.maxFileSizeLabel}, switch between custom Text stamps (6 standard PDF fonts) or PNG/JPG/WebP/SVG Logo overlays, tune opacity, angle, tiled mosaic spacing, and All/Odd/Even/Custom page ranges, and download cleanly with zero server uploads.`,
    steps: [
      {
        title: "Open Your PDF Locally in Your Browser",
        text: `Upload a PDF up to ${SITE_FACTS.maxFileSizeLabel} into your browser tab. Every page stays strictly on your device throughout stamping.`,
      },
      {
        title: "Choose Text Stamp or Image Logo Mode",
        text: "Type custom wording like DRAFT or CONFIDENTIAL (choosing from Helvetica, Times, or Courier fonts and hex color) or upload a transparent PNG, JPG, WebP, or SVG logo.",
      },
      {
        title: "Configure Placement, Tiling, Opacity, Angle & Page Range",
        text: "Pick Center, any of the 8 corners/edges, or Tiled Mosaic mode; dial in opacity (5%–100%), rotation (-180° to 180°), margins, and All, Odd, Even, or Custom pages.",
      },
      {
        title: "Download Your Watermarked PDF",
        text: "Export the finished PDF directly to your computer with only your chosen watermark and zero bg.tools branding.",
      },
    ],
    whyUse: [
      "Both Text and Logo overlays plus Tiled Mosaic mode: stamp 6 standard PDF fonts or transparent PNG/SVG logos in 10 placement presets (including full-page tiling).",
      "Granular page-range and visual controls: target All, Odd, Even, or Custom page numbers with exact opacity (5%–100%), rotation angle (-180° to 180°), and margin tuning.",
      `100% browser-side execution up to ${SITE_FACTS.maxFileSizeLabel}: confidential drafts never leave your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Stamp DRAFT or CONFIDENTIAL Across Unapproved Contracts",
        text: "Apply a subtle diagonal 35% opacity text stamp across every page of draft agreements before external review.",
      },
      {
        title: "Brand Client Proposals & Training Handouts With a Logo",
        text: "Switch to Image mode and stamp a semi-transparent company PNG or SVG logo cleanly in the corner or center of selected pages.",
      },
      {
        title: "Apply Full-Page Tiled Watermarks on Paid Course E-Books",
        text: "Enable Tiled mode with custom spacing to repeat subtle attribution text across every sheet of downloadable study materials.",
      },
      {
        title: "Skip the Cover Page With Custom Page Ranges",
        text: "Use Custom page selection (such as pages 2–20) so your document cover stays clean while all interior pages carry your stamp.",
      },
    ],
    faq: [
      {
        q: "Can I add an image logo watermark to a PDF, or only text?",
        a: "Both are supported. Switch between Text mode (with 6 standard PDF fonts and custom hex colors) and Image mode (accepting PNG, JPG, WebP, or SVG logos).",
      },
      {
        q: "Can I tile a watermark repeatedly across the whole page?",
        a: "Yes. Select the Tiled placement option and adjust tile spacing, opacity (5%–100%), and rotation angle (-180° to 180°).",
      },
      {
        q: "Can I watermark only specific pages (for example, skipping page 1)?",
        a: "Yes. Choose All, Odd, Even, or Custom page ranges so cover pages or appendices stay unstamped when needed.",
      },
      {
        q: "Are my PDFs or company logos uploaded to a server?",
        a: "No. Watermark rendering and PDF saving run strictly inside your browser tab via pdf-lib.",
      },
      {
        q: "Is Add Watermark to PDF free and free of bg.tools branding?",
        a: `Yes. Only your configured text or logo appears on the exported PDF, with ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens on a free account.`,
      },
    ],
  },

  // ============================================================================
  // BATCH 7 (19 PDF EDITING, FORMS, LAYOUT & OPTIMIZATION TOOLS — DRAFT)
  // ============================================================================

  "create-pdf": {
    status: "approved",
    howToHeading: "How to Create a PDF Online From Scratch",
    intro:
      `Draft clean letters, notices, and illustrated handouts straight inside your browser without opening a heavy word processor when you create pdf online on bg.tools. Type formatted headings and body text, drop in supporting PNG or JPG images (up to ${SITE_FACTS.maxFileSizeLabel}), set A4 or Letter dimensions locally, and export a ready-to-share PDF with zero server uploads or watermarks.`,
    steps: [
      {
        title: "Start a Fresh Blank Document Locally",
        text: "Open the workspace to begin with a blank A4 or US Letter canvas directly inside your browser tab—no desktop software install required.",
      },
      {
        title: "Add Headings, Paragraphs & Images",
        text: "Type your copy, insert section headings, and drop in PNG or JPG pictures, logos, or diagrams to illustrate your document.",
      },
      {
        title: "Adjust Page Layout, Margins & Visual Order",
        text: "Arrange content blocks across one or more pages and inspect spacing in the live preview before exporting.",
      },
      {
        title: "Download Your Finished PDF",
        text: "Build and save the vector PDF locally on your device with zero bg.tools watermarks.",
      },
    ],
    whyUse: [
      "Zero-install PDF authoring: compose structured text-and-image documents directly in Chrome, Safari, Edge, or Firefox.",
      "Clean vector typography & sharp image embedding: builds standard PDFs via pdf-lib so recipients see identical spacing on every screen.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: personal letters and drafts stay on your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Draft Quick Official Letters & Rental Notices",
        text: "Write a clean formatted notice, export straight to A4 or Letter PDF, and email it without hunting for Word or Docs.",
      },
      {
        title: "Build Simple Illustrated One-Pagers & Flyers",
        text: "Pair concise copy with product photos or event graphics to share lightweight single-page PDFs.",
      },
      {
        title: "Assemble Printable Checklists & Classroom Handouts",
        text: "Create crisp worksheets and step lists formatted for immediate printing.",
      },
      {
        title: "Need Interactive Form Fields Instead?",
        text: "Switch to Create Fillable PDF Form whenever recipients need clickable checkboxes and typed input boxes.",
      },
    ],
    faq: [
      {
        q: "Can I combine both text and images when creating a PDF?",
        a: "Yes. You can write headings and body paragraphs alongside embedded PNG or JPG images inside the same PDF document.",
      },
      {
        q: "Are my drafted documents uploaded to bg.tools servers?",
        a: "No. Authoring and PDF assembly run strictly locally inside your browser tab on your device.",
      },
      {
        q: "What if I want to build an invoice with automatic tax totals?",
        a: "Use our dedicated Free Invoice Generator (/tools/create-invoice) for itemized A4 PDF invoices with tax calculations.",
      },
      {
        q: "Will my created PDF open properly in Adobe Acrobat and mobile viewers?",
        a: "Yes. The output is a standards-compliant PDF built with pdf-lib that opens cleanly on Windows, macOS, iOS, Android, and web browsers.",
      },
      {
        q: "Is Create PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "create-fillable-pdf": {
    status: "approved",
    howToHeading: "How to Create a Fillable PDF Form Online",
    intro:
      `Turn static applications, intake sheets, or blank pages into interactive AcroForm documents recipients can type straight into when you create fillable pdf form layouts locally on bg.tools. Start from a blank canvas or upload an existing PDF (up to ${SITE_FACTS.maxFileSizeLabel}), place real text inputs, checkboxes, radio options, and dropdowns inside your browser, and download a fillable PDF with zero server uploads.`,
    steps: [
      {
        title: "Choose a Blank Page or Upload an Existing PDF",
        text: `Start from scratch or load an existing flat PDF form (up to ${SITE_FACTS.maxFileSizeLabel}) directly inside your browser tab.`,
      },
      {
        title: "Place Interactive AcroForm Inputs on the Page",
        text: "Add single-line or multi-line text fields, checkboxes, dropdown lists, and date or signature prompts wherever respondents need to type.",
      },
      {
        title: "Label Fields & Preview Interactive Behavior",
        text: "Set clear field labels, default values, and alignment so tabbing through the form feels natural in standard PDF viewers.",
      },
      {
        title: "Download Your Interactive Fillable PDF",
        text: "Save the finished AcroForm PDF locally ready for Adobe Acrobat, Chrome, Edge, macOS Preview, or our Fill PDF workspace.",
      },
    ],
    whyUse: [
      "Real standard PDF AcroForm fields via pdf-lib: recipients can click, type, and tick checkboxes directly in modern browsers and desktop PDF readers.",
      "Works on blank pages or existing flat PDFs: modernize scanned or Word-exported forms without rebuilding the whole layout from scratch.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: HR intake sheets and client questionnaires never leave your computer, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Build Client Onboarding & Project Brief Questionnaires",
        text: "Send agencies and freelancers clean fillable intake forms clients can complete digitally without printing or scanning.",
      },
      {
        title: "Upgrade Flat HR, Lease & Consent PDFs Into Typed Forms",
        text: "Upload an old non-interactive PDF and overlay native AcroForm text inputs and checkboxes directly over the blank lines.",
      },
      {
        title: "Create Standardized Clinic, School & Event Registration Sheets",
        text: "Combine dropdown selectors, checkboxes, and structured text boxes so handwritten errors disappear.",
      },
      {
        title: "Start Faster With a Prebuilt Job Application Form",
        text: "Hiring candidates? Open our companion Job Application PDF Template preloaded with candidate and work-history fields.",
      },
    ],
    faq: [
      {
        q: "Can I add fillable fields to an existing PDF, or only create from scratch?",
        a: `Both are supported. You can start from a blank layout or upload an existing PDF up to ${SITE_FACTS.maxFileSizeLabel} and place interactive AcroForm fields right on top of its pages.`,
      },
      {
        q: "Which interactive field types can I add to a fillable PDF?",
        a: "You can place standard AcroForm text inputs, multi-line fields, checkboxes, dropdown menus, and structured section labels directly in your browser.",
      },
      {
        q: "Will recipients be able to type into the form in Chrome, Preview, and Acrobat?",
        a: "Yes. Fields are created as standard PDF AcroForm widgets recognized by Adobe Acrobat, Chrome, Edge, Firefox, and macOS Preview.",
      },
      {
        q: "Are my form templates uploaded to a server?",
        a: "No. Form layout and AcroForm generation execute strictly inside your browser tab.",
      },
      {
        q: "Is Create Fillable PDF Form free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "pdf-job-application": {
    status: "approved",
    howToHeading: "How to Build a Job Application PDF Template Online",
    intro:
      `Equip small-business hiring teams, retail managers, and HR coordinators with a clean, fillable job application pdf template built right inside your browser. Customize pre-structured candidate contact fields, employment history blocks, education entries, availability checkboxes, and applicant consent lines locally, then export a printable and digitally fillable PDF with zero uploads.`,
    steps: [
      {
        title: "Open the Pre-Structured Job Application Builder",
        text: "Start with a ready-made hiring layout covering applicant details, position sought, work history, education, references, and declaration.",
      },
      {
        title: "Customize Fields, Sections & Company Header",
        text: "Edit field prompts, add or remove job-specific questions, and tailor checkbox options to match your role and hiring workflow.",
      },
      {
        title: "Review Print & Interactive Fillable Layout",
        text: "Inspect every interactive AcroForm text box and checkbox on screen so candidates can either type digitally or print and fill by hand.",
      },
      {
        title: "Download Your Fillable Job Application PDF",
        text: "Save the finished PDF template directly to your device with zero bg.tools branding or watermarks.",
      },
    ],
    whyUse: [
      "Preloaded hiring structure saves setup time: starts with organized candidate info, work history, education, and consent sections instead of an empty page.",
      "Dual digital & printable AcroForm output: applicants can type straight into the PDF in any browser or print crisp A4/Letter copies for walk-in interviews.",
      `100% browser-side privacy: company details and custom hiring questions stay strictly on your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Standardize Walk-In & Local Retail Hiring Forms",
        text: "Print crisp, uniform job application sheets for cafes, clinics, salons, and retail storefronts without clunky spreadsheet layouts.",
      },
      {
        title: "Collect Digital Candidate Applications by Email",
        text: "Email a fillable PDF application candidates can complete on their laptop and return cleanly typed.",
      },
      {
        title: "Tailor Role-Specific Screening Questions",
        text: "Add custom shift availability checkboxes, license fields, or portfolio URL inputs before exporting your template.",
      },
      {
        title: "Build General Custom Forms Too",
        text: "Need a non-hiring form like a client intake or consent waiver? Open our general Create Fillable PDF Form builder.",
      },
    ],
    faq: [
      {
        q: "Can candidates type directly into the downloaded job application PDF?",
        a: "Yes. The template exports with real interactive AcroForm fields so applicants can type answers and check boxes in Chrome, Acrobat, or macOS Preview—or print it to fill by hand.",
      },
      {
        q: "Can I edit the questions and section labels before downloading?",
        a: "Yes. Because it runs on our fillable PDF form builder, you can customize candidate prompts, work-history blocks, and consent wording to match your role.",
      },
      {
        q: "Does this template guarantee compliance with local employment laws?",
        a: "No. It provides a clean general-purpose structure; always review the questions against your local labor and privacy regulations before using it with applicants.",
      },
      {
        q: "Is any company or candidate data sent to bg.tools servers?",
        a: "No. Everything is assembled locally inside your browser tab on your device.",
      },
      {
        q: "Is the Job Application PDF Template Maker free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "annotate-pdf": {
    status: "approved",
    howToHeading: "How to Annotate a PDF Online With Highlights & Notes",
    intro:
      `Mark up research papers, review design proofs, and leave clear revision feedback when you annotate pdf documents locally inside your browser. Load any PDF up to ${SITE_FACTS.maxFileSizeLabel}, use vector tools including Highlight, Underline, Strikethrough, Squiggly, Sticky Note popups, Free Text, Lines, Arrows, Rectangles, Ellipses, Callouts, Freehand Ink, Stamps, and Image overlays, and download your marked-up PDF with zero server uploads.`,
    steps: [
      {
        title: "Upload Your PDF for Markup",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into your browser tab. Every page stays strictly on your device throughout review.`,
      },
      {
        title: "Highlight, Comment & Draw With Vector Tools",
        text: "Pick Highlight, Underline, Strikethrough, Squiggly, Sticky Notes (native PDF /Annot popups), Free Text, Arrows, Shapes, Callouts, Freehand Ink, Stamps, or Images.",
      },
      {
        title: "Refine Colors, Placement & Undo Mistakes With Eraser",
        text: "Switch to Select or Eraser anytime to reposition callouts, tweak stroke colors, or remove unwanted marks across any page.",
      },
      {
        title: "Export Your Annotated PDF Locally",
        text: "Save the marked-up PDF straight to your device with crisp vector annotations and zero bg.tools watermarks.",
      },
    ],
    whyUse: [
      "Full 14-tool vector annotation kit: covers Highlight, Underline, Strikethrough, Squiggly, native PDF Sticky Note popups, Free Text, Line, Arrow, Rectangle, Ellipse, Callout, Freehand Ink, Stamp, and Image.",
      "Crisp pdf-lib vector output: annotations write cleanly onto the PDF without rasterizing your underlying text or blurring fine print.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: legal reviews, academic manuscripts, and client proofs never leave your machine, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Highlight & Take Sticky-Note Margin Notes on Research Papers",
        text: "Mark key citations in color and attach clickable PDF sticky-note comments while studying multi-page journals.",
      },
      {
        title: "Leave Visual Callouts & Arrows on Architectural or UI Proofs",
        text: "Circle layout tweaks with Rectangles, Ellipses, and Callout boxes so designers see exact change requests immediately.",
      },
      {
        title: "Proofread Contracts With Strikethrough & Squiggly Marks",
        text: "Flag clauses to cut or clarify during team review before sending redlines back to counsel.",
      },
      {
        title: "Lock Annotations Before Final Distribution",
        text: "Want recipients unable to move or delete your markup? Run the exported file through Flatten PDF afterward.",
      },
    ],
    faq: [
      {
        q: "Which markup tools are included in Annotate PDF?",
        a: "The studio includes Highlight, Underline, Strikethrough, Squiggly, Sticky Note (PDF /Annot popup), Free Text, Line, Arrow, Rectangle, Ellipse, Callout, Freehand Ink, Stamp, Image, Select, and Eraser.",
      },
      {
        q: "Do annotations blur or flatten the text inside my PDF?",
        a: "No. Annotations are written as crisp vector elements and standard PDF note popups via pdf-lib, keeping the underlying document text sharp and selectable.",
      },
      {
        q: "Are my confidential drafts uploaded to bg.tools servers?",
        a: "No. Rendering pages and saving annotated PDFs execute strictly locally inside your browser tab.",
      },
      {
        q: "How is Annotate PDF different from Edit PDF?",
        a: "Annotate PDF focuses on review markup (highlights, sticky notes, arrows, callouts, freehand ink), while Edit PDF is geared toward modifying document text blocks and page layout.",
      },
      {
        q: "Is Annotate PDF free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "fill-pdf": {
    status: "approved",
    howToHeading: "How to Fill a PDF Form Online",
    intro:
      `Complete tax schedules, rental agreements, or government applications without printing a single sheet when you fill pdf form online directly inside your browser. Load any PDF up to ${SITE_FACTS.maxFileSizeLabel}—whether it has interactive AcroForm fields or flat printable lines—type into detected fields, check boxes, place freehand/typed overlays, and save an editable or flattened PDF locally with zero uploads.`,
    steps: [
      {
        title: "Open Your PDF Form Locally",
        text: `Upload an interactive AcroForm PDF or flat form PDF (up to ${SITE_FACTS.maxFileSizeLabel}) into your browser tab. Personal form entries stay strictly on your device.`,
      },
      {
        title: "Type Into Detected AcroForm or Smart Flat Fields",
        text: "The form studio auto-detects interactive AcroForm inputs and smart flat form regions so you can click straight into text boxes, checkboxes, and date lines.",
      },
      {
        title: "Add Extra Text, Checkmarks or Signatures Where Needed",
        text: "Use overlay tools to drop extra text labels, checkmarks, or initials onto blank lines that weren't originally tagged as form fields.",
      },
      {
        title: "Save Your Completed PDF (Editable or Flattened)",
        text: "Export the filled PDF directly from your browser—optionally flattening fields so entries cannot shift in other viewers—with zero watermarks.",
      },
    ],
    whyUse: [
      "Handles BOTH interactive AcroForm PDFs and flat non-fillable PDFs: auto-detects native fields and smart flat lines in one local studio.",
      "Optional field flattening on export: lock typed entries and checkmarks directly into the page so recipient viewers never display blank fields.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: tax IDs, bank details, and medical intake forms stay strictly on your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Fill Out Tax, Visa & Insurance PDFs Without a Printer",
        text: "Complete multi-page government or HR forms digitally with legible typed text and crisp checkmarks.",
      },
      {
        title: "Type Onto Scanned or Flat Non-Interactive Applications",
        text: "Use smart flat-field detection and text overlays to fill out older PDFs that lack clickable AcroForm boxes.",
      },
      {
        title: "Flatten Completed Forms Before Emailing Portals",
        text: "Lock your filled values into static page content so mobile viewers and agency portals always render your answers accurately.",
      },
      {
        title: "Add a Handwritten Signature Right After Filling",
        text: "Need to sign at the bottom too? Open Sign PDF right after saving your filled form.",
      },
    ],
    faq: [
      {
        q: "Can Fill PDF work on flat PDFs that don't have clickable form fields?",
        a: "Yes. In addition to detecting native interactive AcroForm fields, the studio includes smart flat-field detection and overlay text/checkmark tools so you can type cleanly onto flat PDF forms.",
      },
      {
        q: "Are sensitive details I type into a PDF form sent to bg.tools servers?",
        a: "No. Field detection, typing, and PDF export run strictly locally inside your browser tab—your personal details never leave your device.",
      },
      {
        q: "Should I flatten my filled PDF before emailing it?",
        a: "Flattening is helpful when submitting final forms to portals or email recipients because it locks your typed values into the page so they won't accidentally clear or edit in another viewer.",
      },
      {
        q: "What is the maximum PDF file size supported?",
        a: `You can fill PDF forms up to ${SITE_FACTS.maxFileSizeLabel} locally in your browser.`,
      },
      {
        q: "Is Fill PDF Form Online free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "add-page-numbers-pdf": {
    status: "approved",
    howToHeading: "How to Add Page Numbers to a PDF Online",
    intro:
      `Keep multi-page briefs, thesis chapters, and merged client decks organized when you add page numbers to pdf documents locally in your browser. Load a PDF up to ${SITE_FACTS.maxFileSizeLabel}, customize header or footer placement, numbering style, starting number, skip-first-page cover handling, format templates like "Page {n} of {total}", font, size (7–48 pt), hex color, and opacity, then download cleanly with zero server uploads.`,
    steps: [
      {
        title: "Upload Your PDF Document Locally",
        text: `Select a PDF up to ${SITE_FACTS.maxFileSizeLabel} directly inside your browser tab. Page numbering runs 100% locally via pdf-lib.`,
      },
      {
        title: "Choose Placement, Format Template & Starting Number",
        text: "Position numbers in the header, middle, or footer; pick a template such as Page {n} of {total}, set a custom starting number, and optionally skip page 1 (cover page).",
      },
      {
        title: "Style Font Family, Size, Color & Opacity",
        text: "Choose from 6 standard PDF fonts (Helvetica, Times, Courier regular or bold), font size (7–48 pt), hex color, and opacity.",
      },
      {
        title: "Download Your Numbered PDF",
        text: "Export the cleanly numbered vector PDF straight to your device with zero bg.tools watermarks.",
      },
    ],
    whyUse: [
      "Flexible templates & cover-page control: supports custom tokens like Page {n} of {total}, custom starting numbers, numbering styles, and Skip First Page for clean covers.",
      "Crisp vector typography via pdf-lib: embeds clean vector text in 6 standard PDF fonts (7–48 pt) without rasterizing pages or increasing file bloat.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: court bundles and internal handbooks stay on your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Number Merged Client Packets & Legal Exhibits",
        text: "After combining separate documents with Merge PDF, stamp consistent Page 1 of N footers across the entire binder.",
      },
      {
        title: "Skip the Title Page on Academic Theses & Reports",
        text: "Enable Skip First Page so your cover sheet stays clean while body numbering begins on page 2.",
      },
      {
        title: "Continue Page Numbering Across Split Book Volumes",
        text: "Set a custom starting page number (for example starting at page 51) for Volume 2 of a multi-file manual.",
      },
      {
        title: "Pair With Bookmarks for Easy Navigation",
        text: "Add clickable chapter outlines right afterward using our companion Add Bookmarks to PDF tool.",
      },
    ],
    faq: [
      {
        q: "Can I skip numbering the cover page (page 1)?",
        a: "Yes. Enable the Skip First Page option so your cover page remains clean while numbering starts cleanly on the following page.",
      },
      {
        q: "What page-number formats and fonts are supported?",
        a: "You can customize templates using {n} and {total} (such as Page {n} of {total}), choose numbering styles and starting numbers, and pick from Helvetica, Times-Roman, or Courier (regular or bold) from 7 to 48 pt.",
      },
      {
        q: "Does adding page numbers lower the quality of text or images?",
        a: "No. Numbers are drawn as native vector text via pdf-lib, leaving existing text searchability and embedded image quality completely untouched.",
      },
      {
        q: "Are my PDFs uploaded to a server?",
        a: "No. Everything runs locally inside your browser tab on your device.",
      },
      {
        q: "Is Add Page Numbers to PDF free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "crop-pdf": {
    status: "approved",
    howToHeading: "How to Crop PDF Pages Online",
    intro:
      `Trim oversized white scanner borders, awkward print headers, or unwanted page footers cleanly when you crop pdf pages directly in your browser. Open a PDF up to ${SITE_FACTS.maxFileSizeLabel}, drag the visual crop box to exact margins across a single page or every page in the document, and export a cleanly framed vector PDF locally with zero uploads.`,
    steps: [
      {
        title: "Load Your PDF Into the Visual Crop Canvas",
        text: `Upload a PDF up to ${SITE_FACTS.maxFileSizeLabel} directly in your browser tab to preview page framing locally.`,
      },
      {
        title: "Drag Crop Margins to Trim Borders or Headers",
        text: "Adjust top, bottom, left, and right crop bounds interactively around the exact content area you want to keep.",
      },
      {
        title: "Apply Crop to Current Page or All Pages",
        text: "Choose whether to crop just the active page or apply uniform margin trimming across the entire multi-page PDF.",
      },
      {
        title: "Download Your Cropped PDF",
        text: "Export the freshly framed PDF locally with crisp vector text preserved and zero watermarks.",
      },
    ],
    whyUse: [
      "Interactive visual margin preview: see exactly what gets trimmed around tables, headers, and scan edges before saving.",
      "Lossless PDF crop-box adjustment via pdf-lib: reframes pages cleanly without re-compressing embedded photos or breaking selectable text.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: shipping labels, receipts, and e-books crop locally on your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Crop Shipping Labels & Boarding Passes for Thermal Printers",
        text: "Trim a full A4 courier PDF down tightly around the 4×6 shipping label before printing.",
      },
      {
        title: "Remove Wide Margins From Academic PDFs for Tablet Reading",
        text: "Eliminate wasted white space across every page so journal text appears larger on iPads and e-readers.",
      },
      {
        title: "Clean Up Black Scanner Edges & Punch-Hole Borders",
        text: "Trim uneven dark borders left around scanned book pages or binder sheets in one batch pass.",
      },
      {
        title: "Need to Redact Sensitive Text Permanently Instead?",
        text: "Cropping hides outside margins visually—to permanently destroy confidential text inside a page, use our Redact PDF tool.",
      },
    ],
    faq: [
      {
        q: "Can I crop all pages of a PDF at once or just one page?",
        a: "Both are supported. You can trim a single page individually or apply the exact same crop margins across every page in the document.",
      },
      {
        q: "Does cropping a PDF reduce text sharpness or break searchability?",
        a: "No. Cropping updates the PDF page crop geometry via pdf-lib without rasterizing text or re-encoding images.",
      },
      {
        q: "Should I use Crop PDF to remove confidential information near the edge of a page?",
        a: "No—standard PDF cropping changes the visible page box, which may still leave clipped objects in the underlying PDF stream. For permanent removal of sensitive data, use our Redact PDF tool.",
      },
      {
        q: "Are my PDFs uploaded to bg.tools servers?",
        a: "No. Previewing and cropping execute strictly locally inside your browser tab.",
      },
      {
        q: "Is Crop PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "bookmark-pdf": {
    status: "approved",
    howToHeading: "How to Add Bookmarks & Outline Navigation to a PDF Online",
    intro:
      `Make lengthy manuals, e-books, and legal binders effortless to navigate when you add bookmarks to pdf files locally in your browser. Load any PDF up to ${SITE_FACTS.maxFileSizeLabel}, inspect existing outlines or auto-detect chapter headings automatically, build nested clickable table-of-contents bookmarks right in your tab, and export a cleanly indexed PDF with zero server uploads.`,
    steps: [
      {
        title: "Upload Your Multi-Page PDF Locally",
        text: `Open a PDF up to ${SITE_FACTS.maxFileSizeLabel} in your browser. Any existing PDF outline bookmarks are extracted automatically for editing.`,
      },
      {
        title: "Auto-Detect Headings or Add Custom Bookmarks",
        text: "Run automatic heading detection to draft chapter entries from document typography, or add, rename, and nest custom bookmark items pointing to exact pages.",
      },
      {
        title: "Organize Hierarchy & Verify Target Pages",
        text: "Arrange top-level chapters and sub-sections cleanly and click entries in the preview to verify every jump destination.",
      },
      {
        title: "Download Your Bookmarked PDF",
        text: "Export the PDF with standard clickable PDF /Outlines embedded natively for Acrobat, Chrome, macOS Preview, and e-readers.",
      },
    ],
    whyUse: [
      "Existing outline reader + automatic heading detection: reads current PDF bookmarks and can scan headings to jump-start large manuals quickly.",
      "Standard native PDF /Outlines structure: builds real sidebar navigation recognized by Adobe Acrobat, Chrome, Edge, Firefox, and macOS Preview.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: proprietary handbooks and legal binders stay on your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Build Clickable Chapter Sidebars for E-Books & Course Packs",
        text: "Help readers jump directly between chapters and appendices instead of scrolling through 200 pages.",
      },
      {
        title: "Index Merged Court Exhibits & Audit Binders",
        text: "Create named bookmarks for Exhibit A, Exhibit B, and financial schedules right after merging files.",
      },
      {
        title: "Fix Missing or Broken Outlines in Exported Word/Canva PDFs",
        text: "Add clean hierarchical navigation to design-tool PDFs that exported without sidebar bookmarks.",
      },
      {
        title: "Set the Sidebar to Open Automatically on Load",
        text: "Pair with Set PDF Viewer Preferences to make the bookmarks panel open immediately when recipients view the PDF.",
      },
    ],
    faq: [
      {
        q: "Can Add Bookmarks to PDF detect headings automatically?",
        a: "Yes. The studio includes an automatic heading scanner (autoDetectPdfHeadings) that analyzes document typography to suggest chapter bookmarks, which you can then edit, nest, or reorder.",
      },
      {
        q: "Does it preserve existing bookmarks when I upload a PDF?",
        a: "Yes. Existing PDF outline entries are extracted when you load the file so you can add new sections or rename existing ones without starting over.",
      },
      {
        q: "Will the bookmarks work in Chrome, Acrobat, and macOS Preview?",
        a: "Yes. Bookmarks are written as standard PDF outline dictionaries compatible with desktop and browser PDF viewers.",
      },
      {
        q: "Are my PDFs uploaded to a server?",
        a: "No. Outline extraction, heading detection, and PDF saving run strictly locally inside your browser tab.",
      },
      {
        q: "Is Add Bookmarks to PDF free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "web-optimize-pdf": {
    status: "approved",
    howToHeading: "How to Linearize & Web-Optimize a PDF Online",
    intro:
      `Speed up browser loading for website brochures, documentation downloads, and large catalogs when you linearize pdf and optimize web structure locally on bg.tools. Load a PDF up to ${SITE_FACTS.maxFileSizeLabel} for a pre-flight web-readiness audit, choose Balanced, Fast Streaming, High Quality, Lossless-Only, or Custom presets, downsample embedded raster photos while keeping vector text sharp, strip XMP/PieceInfo/comment/JS bloat, enable PDF 1.5+ compressed Object Streams, and download cleanly in your browser.`,
    steps: [
      {
        title: "Run the Local Pre-Flight Web Audit",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into your browser to inspect embedded image bloat, XMP metadata, Adobe PieceInfo, thumbnails, comments, and scripts.`,
      },
      {
        title: "Choose a Web Optimization Preset or Custom Settings",
        text: "Pick Balanced, Fast Streaming, High Quality, Lossless-Only, or Custom—setting target embedded image DPI (72–300 DPI), JPEG quality (50–95), or grayscale.",
      },
      {
        title: "Select Bloat Stripping & Initial Web Viewer Layout",
        text: "Toggle compressed Object Streams, purge orphaned objects, strip XMP/PieceInfo/thumbnails/comments/JavaScript (while preserving clickable links), and choose initial page layout.",
      },
      {
        title: "Download Your Web-Optimized PDF",
        text: "Export the lean, vector-sharp PDF straight from your browser ready for CDN or website hosting with zero watermarks.",
      },
    ],
    whyUse: [
      "Vector-preserving optimization: downsamples heavy embedded raster photos in place while keeping every vector letter, font, and clickable URL hyperlink razor sharp.",
      "Pre-flight audit + granular bloat removal: strips incremental edit history, orphaned objects, Adobe PieceInfo, thumbnails, XMP bloat, and embedded JavaScript via compressed PDF 1.5+ Object Streams.",
      `100% browser-side processing up to ${SITE_FACTS.maxFileSizeLabel}: unreleased marketing catalogs stay on your machine, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Optimize Website Product Catalogs & Whitepapers for Fast Downloads",
        text: "Cut dead edit history, Adobe app bloat, and oversized 300 DPI photos down to crisp 150 DPI web-ready PDFs.",
      },
      {
        title: "Strip Embedded JavaScript & Review Comments Before Public Hosting",
        text: "Clean stray review popups and PDF scripts while keeping table-of-contents links and external URLs intact.",
      },
      {
        title: "Use Lossless-Only Mode for Pure Structural Cleanup",
        text: "Purge orphaned objects and apply compressed Object Streams without touching image pixels at all.",
      },
      {
        title: "Configure Initial Browser Page Layout & Sidebar Panel",
        text: "Set continuous scrolling (OneColumn) or TwoColumnLeft and default sidebar visibility for web readers.",
      },
    ],
    faq: [
      {
        q: "Does Web Optimize PDF keep vector text and clickable hyperlinks intact?",
        a: "Yes. Embedded raster images are optimized in place while vector typography, fonts, paths, and clickable /Link URLs remain sharp and functional.",
      },
      {
        q: "Which optimization presets are available?",
        a: "You can pick Balanced (150 DPI, quality 80), Fast Streaming, High Quality, Lossless-Only (structural cleanup without re-encoding images), or Custom controls (72–300 DPI, quality 50–95, optional grayscale).",
      },
      {
        q: "How much smaller will my PDF become?",
        a: "Savings depend on the file—PDFs with uncompressed images, Adobe PieceInfo, or heavy edit history shrink dramatically, while already-minimal text PDFs change only slightly.",
      },
      {
        q: "Are my PDFs uploaded to a server during optimization?",
        a: "No. Pre-flight auditing, image optimization, and PDF rebuilding run strictly inside your browser tab.",
      },
      {
        q: "Is Web Optimize PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "repair-pdf": {
    status: "approved",
    howToHeading: "How to Repair a Damaged or Corrupted PDF Online",
    intro:
      `Recover unreadable downloads, truncated email attachments, or broken cross-reference tables when you repair pdf files locally inside your browser. Load a damaged PDF up to ${SITE_FACTS.maxFileSizeLabel} for a pre-scan health diagnostic (header offset, %%EOF, XRef/startxref, strict parse check), then run Auto, Structural-Only, or Deep-Visual recovery across up to four progressive recovery stages without uploading private files.`,
    steps: [
      {
        title: "Upload Your Damaged PDF for Health Diagnostics",
        text: `Select a broken PDF (up to ${SITE_FACTS.maxFileSizeLabel}) in your browser to inspect header offsets, missing %%EOF markers, XRef tables, object counts, and strict parse errors.`,
      },
      {
        title: "Pick Auto, Structural-Only, or Deep-Visual Mode",
        text: "Keep Auto mode to run progressive stages automatically (binary XRef rebuild → pdf-lib structural rebuild → pdfjs-dist Deep Visual Recovery → forensic asset salvage), or force a specific mode.",
      },
      {
        title: "Choose Recovery Options (Skip Corrupt Pages, DPI)",
        text: "Configure XRef rebuilding, skipping unrecoverable pages, flattening broken forms, metadata preservation, and 150–300 DPI for deep visual fallback.",
      },
      {
        title: "Review Repair Report & Download Fixed PDF",
        text: "Check which strategy succeeded and how many pages were recovered, then save the repaired PDF locally with zero watermarks.",
      },
    ],
    whyUse: [
      "4-stage progressive browser recovery: runs binary header/XRef repair, lossless pdf-lib per-page rebuild, forgiving pdfjs-dist Deep Visual Recovery, and raw JPEG/PNG/text stream salvage.",
      "Transparent pre-scan & repair summary: shows the exact structural faults detected (missing %%EOF, bad startxref, trailing garbage) and which pages were recovered or skipped.",
      `100% client-side recovery up to ${SITE_FACTS.maxFileSizeLabel}: damaged financial or legal files never leave your computer, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Fix 'Failed to Load PDF Document' Browser Errors",
        text: "Rebuild truncated trailers, missing %%EOF markers, and corrupted XRef byte offsets caused by interrupted downloads.",
      },
      {
        title: "Recover Readable Pages When One Corrupt Page Crashes Acrobat",
        text: "Enable Skip Corrupt Pages so intact pages are copied cleanly into a fresh healthy PDF.",
      },
      {
        title: "Salvage Visual Content From Files With Broken Font Tables",
        text: "Use Deep-Visual mode (150–300 DPI) when strict PDF parsers reject malformed content streams or font dictionaries.",
      },
      {
        title: "Extract Remaining Embedded Scans From Severely Truncated Files",
        text: "Even on heavily corrupted binary files, Stage 4 forensic salvage attempts to recover intact embedded JPEG/PNG images and text.",
      },
    ],
    faq: [
      {
        q: "Can Repair PDF fix every corrupted PDF file?",
        a: "No tool can guarantee 100% recovery if the underlying file bytes were overwritten or zeroed out. Our 4-stage engine tries binary XRef repair, lossless structural rebuild, forgiving visual recovery, and raw asset salvage to recover as much intact content as exists.",
      },
      {
        q: "Does Repair PDF preserve selectable text?",
        a: "Yes whenever Stage 1 or Stage 2 structural rebuild succeeds. If a file has severely broken fonts or streams and falls back to Deep Visual Recovery, recovered pages are rendered as crisp 150–300 DPI images.",
      },
      {
        q: "Are my corrupted private PDFs uploaded to a server?",
        a: "No. Diagnostics and all four repair stages execute strictly inside your browser tab on your device.",
      },
      {
        q: "Can it repair a password-encrypted PDF without the password?",
        a: "No. Encrypted PDFs require decryption with the valid password first (see Unlock PDF).",
      },
      {
        q: "Is Repair PDF free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "redact-pdf": {
    status: "approved",
    howToHeading: "How to Redact Sensitive Info From a PDF Online",
    intro:
      `Permanently black out account numbers, phone numbers, email addresses, and private names before sharing contracts or ID scans when you redact pdf pages locally in your browser. Load a PDF up to ${SITE_FACTS.maxFileSizeLabel}, draw manual redaction boxes, search exact keywords, or run 1-click PII pattern detection (Emails, Phones, ID numbers, Credit Cards, Currency), then burn solid blocks permanently into rasterized pages (150–300 DPI) and strip metadata with zero server uploads.`,
    steps: [
      {
        title: "Open Your Confidential PDF Locally",
        text: `Upload a PDF up to ${SITE_FACTS.maxFileSizeLabel} directly inside your browser tab—sensitive personal data never travels over the network.`,
      },
      {
        title: "Mark Manual Boxes, Search Terms, or Auto-Detect PII",
        text: "Draw solid redaction boxes over regions, search exact words to mark across pages, or scan for Emails, Phones, ID numbers, Credit Cards, and Currency strings.",
      },
      {
        title: "Configure Permanent Burn-In, Label & Metadata Sanitization",
        text: "Keep Permanent Burn-In enabled (150, 200, or 300 DPI), pick fill color and optional overlay label (e.g. REDACTED), and leave Sanitize Metadata checked to strip hidden XMP/Info/comments.",
      },
      {
        title: "Download Your Permanently Redacted PDF",
        text: "Save the sanitized PDF locally after verifying that redacted areas cannot be selected or copied underneath.",
      },
    ],
    whyUse: [
      "True permanent burn-in redaction (default on): rasterizes redacted pages at 150–300 DPI with solid opaque blocks so underlying text and images cannot be highlighted or copied from beneath the box.",
      "Search & Redact + 5 built-in PII detectors + metadata sanitization: locate Emails, Phones, ID numbers, Credit Cards, and Currency fast, and strip Author/Title/XMP/PieceInfo/comments in the same pass.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: unredacted private records never touch remote servers, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Black Out Account & Card Numbers on Bank Statements",
        text: "Use 1-click PII detection plus manual boxes to permanently obscure account digits before submitting proof of address.",
      },
      {
        title: "Sanitize Client Names & Pricing Before Sharing Case Studies",
        text: "Search exact company names across every page and burn solid black blocks with optional REDACTED labels.",
      },
      {
        title: "Prepare Legal Exhibits & HR Files With Metadata Stripped",
        text: "Combine permanent page burn-in (or Flatten All Pages) with full XMP, Author, and review-comment sanitization.",
      },
      {
        title: "Strip Metadata Alone When Page Content Needs No Blackouts",
        text: "Only want to clean hidden document properties? Open our dedicated Remove PDF Metadata tool.",
      },
    ],
    faq: [
      {
        q: "Does Redact PDF actually destroy the text underneath the black box?",
        a: "Yes when Permanent Burn-In is enabled (on by default). Redacted pages are rendered at 150–300 DPI with solid opaque blocks burned into the pixels so the original hidden text and images underneath are removed from those pages.",
      },
      {
        q: "Can I rely on automatic PII detection alone without reviewing the document?",
        a: "No. Automated pattern matching (Emails, Phones, ID numbers, Credit Cards, Currency) speeds up discovery, but you should always visually inspect every page and draw manual boxes for any missed items before sharing.",
      },
      {
        q: "Does Redact PDF also remove hidden metadata and comments?",
        a: "Yes. With Sanitize Metadata enabled (default on), it strips standard Author/Title/Creator info, XMP XML metadata, PieceInfo, embedded thumbnails, comments, and outlines.",
      },
      {
        q: "Are my unredacted confidential files uploaded to bg.tools servers?",
        a: "No. PII scanning, canvas burn-in, and PDF export run strictly locally inside your browser tab.",
      },
      {
        q: "Is Redact PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "remove-pdf-metadata": {
    status: "approved",
    howToHeading: "How to Remove Hidden Metadata From a PDF Online",
    intro:
      `Inspect and scrub hidden author names, software producer tags, creation timestamps, XMP XML blocks, review comments, and embedded scripts when you remove pdf metadata locally in your browser. Load a PDF up to ${SITE_FACTS.maxFileSizeLabel}, review every detected hidden property in the live audit, check the exact categories to clear, and download a sanitized PDF with zero server uploads.`,
    steps: [
      {
        title: "Inspect Hidden PDF Metadata Locally",
        text: `Upload a PDF up to ${SITE_FACTS.maxFileSizeLabel} in your browser to reveal Title, Author, Creator, Producer, dates, custom properties, XMP XML size, PieceInfo, thumbnails, comments, and JavaScript.`,
      },
      {
        title: "Choose Which Metadata Categories to Strip",
        text: "Keep all 8 privacy toggles enabled—Standard Info, Custom Properties, XMP Metadata, Adobe PieceInfo, Thumbnails, Comments, JavaScript, and Language—or clear specific items selectively.",
      },
      {
        title: "Scrub Document Dictionaries Cleanly in Browser Memory",
        text: "Your browser strips the selected dictionaries and rebuilds a clean vector PDF without altering visible page content.",
      },
      {
        title: "Download Your Cleaned PDF",
        text: "Save the metadata-scrubbed PDF straight to your device with zero watermarks.",
      },
    ],
    whyUse: [
      "Full pre-scrub privacy audit: shows exact byte sizes and values for Standard Info, Custom Properties, XMP XML, Adobe PieceInfo, embedded Thumbnails, Comments, and JavaScript before you delete them.",
      "8 granular removal switches: scrub everything in one click or keep specific properties while removing private author/producer trails.",
      `100% browser-side execution up to ${SITE_FACTS.maxFileSizeLabel}: anonymous submissions and public reports clean locally, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Prepare Anonymous Peer-Review Manuscripts & Bid Proposals",
        text: "Clear Author, Creator, XMP XML, and custom properties so reviewer identities or internal usernames aren't exposed.",
      },
      {
        title: "Clean Public Website Brochures Before Publishing",
        text: "Remove Adobe PieceInfo app bloat, old review comments, and internal edit timestamps from customer-facing PDFs.",
      },
      {
        title: "Strip Embedded JavaScript & Hidden Thumbnails From Incoming Files",
        text: "Sanitize PDFs cleanly before archiving or redistributing them inside your organization.",
      },
      {
        title: "Edit Metadata Instead of Deleting Everything",
        text: "Want to set a clean public Title, Author, and Keywords instead? Use Edit PDF Metadata (/tools/change-pdf-document-info).",
      },
    ],
    faq: [
      {
        q: "What hidden data does Remove PDF Metadata inspect and delete?",
        a: "It detects and can strip Standard Info (Title, Author, Subject, Keywords, Creator, Producer, Dates), Custom Properties, XMP XML metadata, Adobe PieceInfo, embedded page Thumbnails, review Comments, JavaScript actions, and Language tags.",
      },
      {
        q: "Does stripping metadata change the visible pages or text quality?",
        a: "No. Visible page content, fonts, and images stay completely untouched—only the selected metadata and hidden dictionaries are cleared.",
      },
      {
        q: "Are my PDFs uploaded to a server during metadata removal?",
        a: "No. Inspection and metadata scrubbing run strictly inside your browser tab on your device.",
      },
      {
        q: "Does this also redact sensitive text printed visibly on the page?",
        a: "No. To permanently black out visible text or numbers on a PDF page, use our companion Redact PDF tool.",
      },
      {
        q: "Is Remove PDF Metadata free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "xml-einvoice-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert an XML E-Invoice to a Readable PDF Online",
    intro:
      `Turn raw machine-readable invoice files into a clean, printable A4 layout you can actually read and verify with this local xml e-invoice to pdf viewer and converter. Drop an XML or JSON e-invoice (up to ${SITE_FACTS.maxFileSizeLabel})—supporting UBL 2.1, Peppol, CII, Factur-X, ZUGFeRD XML, and Indian IRP GST E-Invoice JSON—inspect seller, buyer, line items, and tax totals in your browser, and export a formatted A4 PDF with zero server uploads.`,
    steps: [
      {
        title: "Upload Your XML or JSON E-Invoice File",
        text: `Drop a UBL 2.1, Peppol, CII, XRechnung, Factur-X / ZUGFeRD XML, or GST JSON e-invoice (up to ${SITE_FACTS.maxFileSizeLabel}) into your browser tab.`,
      },
      {
        title: "Inspect Parsed Seller, Buyer & Line-Item Fields",
        text: "Your browser parses invoice numbers, issue/due dates, seller and buyer details, HSN/SAC codes, quantities, unit rates, and tax percentages locally.",
      },
      {
        title: "Verify Totals & Layout Before Exporting",
        text: "Review the structured invoice breakdown and amount-in-words preview to catch billing discrepancies quickly.",
      },
      {
        title: "Download Your Formatted A4 PDF Invoice",
        text: "Save a clean, human-readable A4 PDF invoice directly to your device for accounting approval, archiving, or printing with zero watermarks.",
      },
    ],
    whyUse: [
      "Multi-schema e-invoice parser built in: reads UBL 2.1, Peppol, CII / Factur-X / ZUGFeRD / XRechnung XML as well as Indian IRP GST JSON e-invoices in one workspace.",
      "Instant human-readable A4 PDF rendering: turns raw nested XML tags into a clean itemized invoice layout with seller/buyer blocks and tax summaries.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: supplier pricing, GSTINs, and tax records never leave your machine, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Read Incoming XRechnung, UBL & Peppol Supplier XML Invoices",
        text: "Open European B2B/B2G XML invoices as clean A4 PDFs so finance teams can verify line items without reading raw XML code.",
      },
      {
        title: "Render Indian IRP GST E-Invoice JSON Payloads Into Printable PDFs",
        text: "Convert raw GST e-invoice JSON files (DocDtls, SellerDtls, BuyerDtls, ItemList) into formatted tax invoices locally.",
      },
      {
        title: "Print Visual Copies for Management Sign-Off & Bookkeeping",
        text: "Export clean A4 PDF copies alongside the original XML/JSON file for physical binders and audit trails.",
      },
      {
        title: "Need to Go the Other Direction (PDF → XML E-Invoice)?",
        text: "Use our companion PDF Invoice to E-Invoice tool to build ZUGFeRD/Factur-X, XRechnung 3.0, UBL 2.1, or Peppol BIS 3.0 outputs.",
      },
    ],
    faq: [
      {
        q: "Which e-invoice file formats does XML E-Invoice to PDF accept?",
        a: "It parses standard UBL 2.1, Peppol, CII, XRechnung, Factur-X, and ZUGFeRD XML files as well as Indian IRP GST E-Invoice JSON files locally in your browser.",
      },
      {
        q: "Does this tool validate legal tax compliance or register invoices with a government portal?",
        a: "No. It is a client-side viewer and PDF renderer that displays your XML/JSON invoice data in a readable A4 PDF—always verify statutory compliance with your accounting software or tax portal.",
      },
      {
        q: "Are my supplier XML or GST JSON invoices uploaded to bg.tools servers?",
        a: "No. Parsing and A4 PDF rendering execute strictly inside your browser tab on your device.",
      },
      {
        q: "Should I still archive the original XML/JSON file after exporting the PDF?",
        a: "Yes. Many tax jurisdictions treat the structured XML/JSON as the legal original while the PDF serves as a human-readable visual copy.",
      },
      {
        q: "Is XML E-Invoice to PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "pdf-overlay": {
    status: "approved",
    howToHeading: "How to Overlay Two PDF Files Online",
    intro:
      `Stamp crisp vector company letterheads, background stationery, or approval templates onto every page of a report when you overlay pdf files directly in your browser. Load your base PDF and one or more PDF or image overlay layers (up to ${SITE_FACTS.maxFileSizeLabel}), choose Over or Under placement, Fit/Fill/Original scaling, alignment, and page-mapping rules, and export a crisp combined vector PDF with zero server uploads.`,
    steps: [
      {
        title: "Upload Your Base PDF & Overlay Layer(s)",
        text: `Select your main target PDF plus a PDF letterhead or PNG/JPG overlay layer (up to ${SITE_FACTS.maxFileSizeLabel}) directly inside your browser tab.`,
      },
      {
        title: "Choose Over (Stamp) or Under (Stationery Background)",
        text: "Place the overlay Underneath the base PDF for letterheads and backgrounds, or Over the base PDF for approval stamps and borders.",
      },
      {
        title: "Configure Scaling, Alignment & Page Mapping",
        text: "Pick Fit, Fill, or Original scaling, align position (or set custom coordinates), and map single or multi-page overlays across target pages.",
      },
      {
        title: "Download Your Combined Vector PDF",
        text: "Save the cleanly merged vector PDF locally with crisp text preserved and zero watermarks.",
      },
    ],
    whyUse: [
      "Supports Over and Under layering with PDF or image layers: stamp logos/borders on top or slide vector company stationery cleanly underneath existing text.",
      "Precise placement & multi-page mapping: control Fit/Fill/Original sizing, alignment, and explicit page-to-page overlay rules via pdf-lib.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: corporate letterheads and executive letters stay on your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Apply Vector Company Letterhead Underneath Plain Reports",
        text: "Use Under mode to slide branded header/footer stationery behind plain exported quotes, letters, or proposals.",
      },
      {
        title: "Stamp Full-Page Form Grids or Print Bleed Guides Over Drafts",
        text: "Use Over mode to superimpose reference grids, die-cut lines, or official approval templates onto every sheet.",
      },
      {
        title: "Apply Different Page 1 and Continuation Stationery Automatically",
        text: "Map cover letterhead to page 1 and lighter continuation stationery to pages 2+ in one local pass.",
      },
      {
        title: "Need Simple Text or Logo Stamps Instead?",
        text: "For quick diagonal DRAFT text or tiled watermarks, use our companion Add Watermark to PDF tool.",
      },
    ],
    faq: [
      {
        q: "Can I place the overlay PDF behind (under) my main document text?",
        a: "Yes. Switch between Under mode (ideal for letterheads and stationery backgrounds) and Over mode (ideal for stamps, templates, and borders).",
      },
      {
        q: "Does PDF Overlay support both PDF and image overlays?",
        a: "Yes. The multi-layer engine accepts both vector PDF overlays and raster image layers with Fit, Fill, or Original sizing and custom alignment.",
      },
      {
        q: "Does overlaying two PDFs blur vector text?",
        a: "No. PDF pages are embedded natively via pdf-lib so vector fonts, lines, and selectable text remain crisp.",
      },
      {
        q: "Are my company letterheads or reports uploaded to a server?",
        a: "No. Layer compositing and PDF export run strictly inside your browser tab.",
      },
      {
        q: "Is Overlay PDF free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "pages-per-sheet": {
    status: "approved",
    howToHeading: "How to Arrange Multiple Pages per Sheet (N-Up) in a PDF",
    intro:
      `Cut paper use and turn bulky slide decks into compact handouts by setting up multiple pages per sheet pdf layouts directly in your browser. Load any PDF up to ${SITE_FACTS.maxFileSizeLabel}, choose 2-up, 4-up, 6-up, 8-up, 9-up, or 16-up grids, pick A4, Letter, Legal, A3, Tabloid, or Original sheet size, set Portrait/Landscape orientation and LTR/RTL/TTB reading order, and download a vector N-up PDF locally.`,
    steps: [
      {
        title: "Upload Your Source PDF Locally",
        text: `Drop a multi-page PDF (up to ${SITE_FACTS.maxFileSizeLabel}) such as lecture slides, study notes, or booklets into your browser tab.`,
      },
      {
        title: "Pick Grid Density (2, 4, 6, 8, 9, or 16 Pages per Sheet)",
        text: "Select how many source pages fit onto each output sheet—from spacious 2-up handouts to dense 16-up proof contact sheets.",
      },
      {
        title: "Set Sheet Size, Orientation & Reading Flow Order",
        text: "Choose A4, Letter, Legal, A3, Tabloid, or Original paper size; Auto, Portrait, or Landscape orientation; and Left-to-Right, Right-to-Left, or Top-to-Bottom flow.",
      },
      {
        title: "Download Your N-Up Imposed PDF",
        text: "Export the compact vector PDF locally ready for duplex printing with zero watermarks.",
      },
    ],
    whyUse: [
      "Six N-up grid layouts (2, 4, 6, 8, 9, and 16 pages/sheet) across 6 standard sheet sizes (A4, Letter, Legal, A3, Tabloid, Original).",
      "Full reading-flow control (LTR, RTL, TTB) & vector pdf-lib imposition: keeps scaled-down slide text razor sharp rather than blurry.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: class decks and meeting packets stay on your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Print 4-Up or 6-Up Lecture Slides to Save Paper",
        text: "Turn a 60-slide university presentation into a crisp 10-page landscape handout for exam review.",
      },
      {
        title: "Create 9-Up or 16-Up Visual Proof Contact Sheets",
        text: "Inspect thumbnail grids of catalog pages or storyboards on a single A3 or Tabloid proof sheet.",
      },
      {
        title: "Set Up Right-to-Left (RTL) Multi-Page Handouts",
        text: "Switch flow order to RTL when imposing Arabic, Hebrew, or manga layouts cleanly onto shared sheets.",
      },
      {
        title: "Need to Split 2-Up Scans Back Into Single Pages?",
        text: "Go the opposite direction with our companion Split PDF Pages in Half tool.",
      },
    ],
    faq: [
      {
        q: "Which N-up grid options and paper sizes are supported?",
        a: "You can arrange 2, 4, 6, 8, 9, or 16 pages per sheet on A4, Letter, Legal, A3, Tabloid, or Original sheet sizes in Auto, Portrait, or Landscape orientation.",
      },
      {
        q: "Can I control the reading order of pages on each sheet?",
        a: "Yes. Choose Left-to-Right (LTR), Right-to-Left (RTL), or Top-to-Bottom (TTB) flow order.",
      },
      {
        q: "Does arranging multiple pages per sheet blur the text?",
        a: "No. Source pages are embedded as crisp scaled PDF form XObjects via pdf-lib, preserving vector typography at any zoom level.",
      },
      {
        q: "Are my PDFs uploaded to a server?",
        a: "No. N-up grid calculation and PDF imposition run strictly inside your browser tab.",
      },
      {
        q: "Is Multiple Pages per Sheet PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "halve-pdf-pages": {
    status: "approved",
    howToHeading: "How to Split PDF Pages in Half Online",
    intro:
      `Turn wide two-page scanned book spreads or double-sheet brochures into readable single pages when you split pdf pages in half locally inside your browser. Load a PDF up to ${SITE_FACTS.maxFileSizeLabel}, pick Vertical (left/right book spreads) or Horizontal (top/bottom halves) slicing, Normal or Reverse reading order (for RTL books), and target page scope, then download cleanly with zero server uploads.`,
    steps: [
      {
        title: "Upload Your Two-Page Spread PDF Locally",
        text: `Select a PDF up to ${SITE_FACTS.maxFileSizeLabel} containing scanned two-page book spreads or stacked double-page sheets.`,
      },
      {
        title: "Choose Vertical or Horizontal Cut Direction",
        text: "Pick Vertical split to separate left and right facing book pages, or Horizontal split to slice stacked top and bottom halves.",
      },
      {
        title: "Set Reading Order & Optional Page Filtering",
        text: "Keep Normal order (left then right / top then bottom) or switch to Reverse order for right-to-left books, and skip single cover pages if needed.",
      },
      {
        title: "Download Your Single-Page PDF",
        text: "Export the freshly sliced PDF directly from your browser with crisp vector fidelity and zero watermarks.",
      },
    ],
    whyUse: [
      "Vertical & Horizontal slicing plus Normal/Reverse page order: handles both Western LTR book scans, RTL manga/books, and top/bottom duplex sheets.",
      "Lossless pdf-lib page splitting: preserves sharp text and original scan resolution without re-compressing pages.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: scanned books and personal notebooks slice locally, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Convert Scanned Two-Page Book Spreads Into Individual Pages",
        text: "Slice flatbed book scans down the center gutter so every page reads comfortably on phones, tablets, and e-readers.",
      },
      {
        title: "Split Right-to-Left (RTL) Book & Manga Spreads in Proper Order",
        text: "Enable Reverse order with Vertical split so the right-hand page appears before the left-hand page.",
      },
      {
        title: "Separate Stacked Half-Sheet Receipts or Two-Up Flyers",
        text: "Use Horizontal split to cut top and bottom halves into separate individual PDF pages.",
      },
      {
        title: "Keep Single Cover Pages Untouched While Splitting Interior Spreads",
        text: "Apply page filtering so single-width covers aren't cut in half alongside interior spreads.",
      },
    ],
    faq: [
      {
        q: "Can I split pages vertically (left/right) and horizontally (top/bottom)?",
        a: "Yes. Switch between Vertical slicing for facing two-page book spreads and Horizontal slicing for stacked top-and-bottom halves.",
      },
      {
        q: "Does it support right-to-left (RTL) book reading order?",
        a: "Yes. Select Reverse order so right-hand pages precede left-hand pages in the exported single-page PDF.",
      },
      {
        q: "Will splitting pages in half reduce scan quality or break selectable text?",
        a: "No. Pages are sliced cleanly at the PDF layout level via pdf-lib without rasterizing or re-compressing your document.",
      },
      {
        q: "Are my scanned PDFs uploaded to a server?",
        a: "No. Page slicing runs strictly locally inside your browser tab on your device.",
      },
      {
        q: "Is Split PDF Pages in Half free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "rasterize-pdf": {
    status: "approved",
    howToHeading: "How to Rasterize a PDF Into an Image-Based PDF Online",
    intro:
      `Lock complex custom fonts, overlapping transparencies, and print artwork permanently into fixed page bitmaps when you rasterize pdf documents locally in your browser. Load a PDF up to ${SITE_FACTS.maxFileSizeLabel}, choose 72, 100, 150, 200, or 300 DPI resolution, Color, Grayscale, or Black-and-White mode, and JPEG or PNG image encoding, then save a clean image-based PDF with zero server uploads.`,
    steps: [
      {
        title: "Upload Your Vector or Font-Heavy PDF",
        text: `Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into your browser tab. Every page renders locally using client-side pdfjs-dist.`,
      },
      {
        title: "Select DPI Resolution (72 to 300 DPI)",
        text: "Choose 72–100 DPI for compact web proofs, 150–200 DPI for crisp screen reading, or 300 DPI for print-shop artwork.",
      },
      {
        title: "Pick Color Mode & Image Container (JPEG or PNG)",
        text: "Switch between Full Color, Grayscale, or Black & White, and select compact JPEG or lossless PNG page encoding.",
      },
      {
        title: "Download Your Rasterized Image-Based PDF",
        text: "Save the flattened image-based PDF straight to your device—rendering identically on every printer and viewer with zero watermarks.",
      },
    ],
    whyUse: [
      "Full control over raster output: 5 DPI presets (72, 100, 150, 200, 300 DPI), 3 color modes (Color, Grayscale, B&W), and JPEG or PNG page embedding.",
      "Eliminates missing-font & print-driver glitches: turns fragile vector layers and transparencies into fixed pixels that print identically anywhere.",
      `100% browser-side processing up to ${SITE_FACTS.maxFileSizeLabel}: client proofs and legal drafts never leave your machine, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Fix Garbled Fonts & Transparency Bugs at Print Shops",
        text: "Rasterize complex Illustrator or Canva PDFs at 300 DPI so office printers never substitute missing fonts.",
      },
      {
        title: "Convert Color PDFs to Crisp Grayscale or Black & White",
        text: "Switch to Grayscale or B&W mode to prepare high-contrast monochrome copies for laser printing.",
      },
      {
        title: "Discourage Casual Copy-Paste of Text From Proof Drafts",
        text: "Replace selectable text layers with rendered page images before sharing non-final quotes or drafts (note: OCR can still read images).",
      },
      {
        title: "Keep Text Selectable While Locking Forms Instead?",
        text: "Use Flatten PDF in Vector mode if you want to lock form fields while keeping your PDF text crisp and searchable.",
      },
    ],
    faq: [
      {
        q: "Which DPI, color, and format options does Rasterize PDF support?",
        a: "You can choose 72, 100, 150, 200, or 300 DPI, Color, Grayscale, or Black & White mode, and JPEG or PNG image embedding per page.",
      },
      {
        q: "Will text remain selectable or searchable after rasterizing a PDF?",
        a: "No. Rasterizing intentionally converts each PDF page into a flat bitmap image, removing selectable text layers so appearance stays locked.",
      },
      {
        q: "Does rasterizing make a PDF larger or smaller?",
        a: "Results depend on the file and chosen DPI/format: 300 DPI PNG creates larger files than vector text, while 100–150 DPI JPEG often shrinks complex vector-heavy maps or CAD sheets.",
      },
      {
        q: "Are my PDFs uploaded to bg.tools servers?",
        a: "No. Page rasterization and PDF rebuilding execute strictly inside your browser tab.",
      },
      {
        q: "Is Rasterize PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "flatten-pdf": {
    status: "approved",
    howToHeading: "How to Flatten PDF Form Fields & Annotations Online",
    intro:
      `Lock completed form answers, visual signatures, and review comments permanently into your document when you flatten pdf files locally in your browser. Upload a PDF up to ${SITE_FACTS.maxFileSizeLabel} to inspect detected interactive fields and annotations first, choose Vector flattening (keeps text sharp and selectable) or Visual flattening (150, 200, or 300 DPI), and export a locked PDF with zero server uploads.`,
    steps: [
      {
        title: "Audit Interactive Layers in Your PDF Locally",
        text: `Upload a PDF up to ${SITE_FACTS.maxFileSizeLabel} in your browser to scan AcroForm fields, checkboxes, signatures, and annotations before flattening.`,
      },
      {
        title: "Choose Vector Flatten or Visual Flatten Mode",
        text: "Pick Vector mode to bake form fields and annotations into static vector content (keeping text selectable), or Visual mode (150, 200, or 300 DPI) for total pixel-level locking.",
      },
      {
        title: "Confirm Flattening Options in Browser Memory",
        text: "Review the audit count of detected interactive elements and run flattening directly inside your tab.",
      },
      {
        title: "Download Your Flattened PDF",
        text: "Save the locked PDF locally so filled answers and stamps display identically across Chrome, Preview, Acrobat, and mobile portals.",
      },
    ],
    whyUse: [
      "Pre-flatten interactive audit + dual modes: inspects exact interactive form fields and annotations, then lets you choose Vector mode (searchable text kept) or Visual mode (150/200/300 DPI).",
      "Fixes blank-form bugs in mobile viewers & portals: baking form appearances directly into the page guarantees filled data never vanishes on Apple Preview or government uploaders.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: signed forms and tax filings never leave your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Lock Filled Tax, Visa & Insurance Forms Before Submission",
        text: "Bake interactive AcroForm values into static page content so agencies can't accidentally overwrite or view blank fields.",
      },
      {
        title: "Freeze Review Comments, Highlights & Stamps on Approved Drafts",
        text: "Turn editable annotation layers into permanent marks before archiving final sign-off copies.",
      },
      {
        title: "Keep Vector Text Sharp With Vector Flatten Mode",
        text: "Unlike pure rasterization, Vector mode locks interactive widgets while keeping body paragraphs crisp and searchable.",
      },
      {
        title: "Use Visual Mode (300 DPI) for Print-Ready Final Copies",
        text: "Switch to Visual flattening when sending layered design proofs to commercial printers.",
      },
    ],
    faq: [
      {
        q: "What is the difference between Vector and Visual flattening in Flatten PDF?",
        a: "Vector mode merges interactive AcroForm fields and annotations into static PDF objects while keeping text crisp and searchable. Visual mode renders pages at 150, 200, or 300 DPI into fixed visual layers.",
      },
      {
        q: "Why do filled PDF forms sometimes appear blank when emailed?",
        a: "Some lightweight mobile viewers and upload portals ignore unflattened AcroForm field values. Flattening burns the filled text directly onto the page so every viewer displays it reliably.",
      },
      {
        q: "Can a flattened PDF form be un-flattened back into editable fields later?",
        a: "No—flattening permanently removes the interactive form widgets, so always keep a backup copy of your original editable PDF if you might edit it again.",
      },
      {
        q: "Are my filled forms uploaded to bg.tools servers?",
        a: "No. Layer inspection and flattening run strictly locally inside your browser tab.",
      },
      {
        q: "Is Flatten PDF free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "view-as-pdf": {
    status: "approved",
    howToHeading: "How to Open & View Any Document as a PDF Online",
    intro:
      `Inspect PDFs, Office files, images, plain text, or source code cleanly inside one unified reader when you view as pdf directly in your browser. Drop any supported file up to ${SITE_FACTS.maxFileSizeLabel}—non-PDF documents auto-convert locally into an interactive paginated PDF preview with smooth zoom controls and one-click PDF download, with zero server uploads.`,
    steps: [
      {
        title: "Drop a PDF or Any Supported File Into the Viewer",
        text: `Upload a PDF, Word/Excel/PowerPoint document, image, Markdown, text, or code file (up to ${SITE_FACTS.maxFileSizeLabel}) directly inside your browser tab.`,
      },
      {
        title: "Auto-Convert Non-PDF Files Locally Into Paginated Pages",
        text: "If you drop a non-PDF file, your browser automatically renders it locally into a clean paginated PDF view without sending data to a server.",
      },
      {
        title: "Zoom, Scroll & Inspect Every Page Cleanly",
        text: "Navigate pages smoothly, zoom in on tables and small print, and verify page breaks right inside the reader.",
      },
      {
        title: "Download the Viewed Document as a Standard PDF",
        text: "Save the generated or opened PDF directly to your device anytime with zero watermarks.",
      },
    ],
    whyUse: [
      "Universal browser document previewer: inspect PDFs, Office files, images, plain text, and code without installing Microsoft Office or desktop readers.",
      "Automatic local PDF conversion + download: non-PDF files convert in browser memory so you can preview pages and save a portable PDF in one click.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: private attachments open strictly on your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Open Office Attachments on Devices Without Microsoft Office",
        text: "Preview .docx, .xlsx, .pptx, or OpenDocument files as clean paginated pages straight in Chrome or Safari.",
      },
      {
        title: "Preview Code, Logs & Markdown in Paginated Print Layout",
        text: "Check how plain-text logs, JSON payloads, or Markdown notes break across A4 pages before sharing.",
      },
      {
        title: "Inspect Incoming PDFs Safely Inside Your Browser",
        text: "Scroll through multi-page PDF attachments cleanly with smooth zoom controls without cluttering your Downloads folder.",
      },
      {
        title: "Jump Straight Into Editing or Annotation If Needed",
        text: "Spot a typo or need to sign? Move the PDF right into Edit PDF, Annotate PDF, or Sign PDF.",
      },
    ],
    faq: [
      {
        q: "Which file types can I open with View as PDF?",
        a: `You can view standard PDFs as well as Office documents, images, plain text, Markdown, and code files up to ${SITE_FACTS.maxFileSizeLabel}—non-PDF files are auto-converted locally into a viewable PDF.`,
      },
      {
        q: "Can I download the previewed file as a PDF?",
        a: "Yes. After inspecting the paginated preview, click Download anytime to save a clean, watermark-free PDF to your device.",
      },
      {
        q: "Are my files uploaded to bg.tools servers to generate the preview?",
        a: "No. Conversion and interactive page rendering execute strictly locally inside your browser tab.",
      },
      {
        q: "Does View as PDF work on mobile phones and tablets?",
        a: "Yes. It runs directly inside modern desktop and mobile web browsers with zero software installation.",
      },
      {
        q: "Is View as PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  // ============================================================================
  // BATCH 8 (FINAL 18 FORMAT CONVERTERS — DRAFT PENDING OWNER REVIEW)
  // Concise, non-padded copy; zero reused sentences across OpenDocument pages.
  // ============================================================================

  "convert-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert Any File to PDF Online",
    intro:
      `When you have a mix of office attachments, plain notes, e-books, and photos to bundle as portable documents, use this universal convert to pdf hub right in your browser. It auto-detects 25+ extensions—including DOCX, DOC, XLSX, XLS, PPTX, PPT, ODT, ODG, ODS, ODP, RTF, EPUB, Markdown, TXT, TEX, PUB, PNG, JPG, WebP, SVG, TIFF, and HEIC (up to ${SITE_FACTS.maxFileSizeLabel})—and exports clean PDFs locally.`,
    steps: [
      {
        title: "Drop One or More Supported Files",
        text: `Select any Office, OpenDocument, text, e-book, or image file (up to ${SITE_FACTS.maxFileSizeLabel}) inside your browser tab.`,
      },
      {
        title: "Auto-Detect Format & Pick Page Setup",
        text: "The hub identifies each file type automatically so you can choose A4, Letter, or Fit sizing, orientation, and margins.",
      },
      {
        title: "Download Your Portable PDF",
        text: "Save the generated PDF directly to your device with zero server uploads and zero watermarks.",
      },
    ],
    whyUse: [
      "25+ formats in one upload box: skips hunting for separate converters when handling mixed attachments.",
      "Links straight to dedicated format pipelines: jump directly to Word, Excel, PowerPoint, HEIC, or Markdown converters anytime.",
      `Browser-side processing up to ${SITE_FACTS.maxFileSizeLabel}: ${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Standardize Mixed Client Submissions Into Uniform PDFs",
        text: "Turn incoming Word resumes, PNG scans, and LibreOffice files into consistent PDF packets in one tab.",
      },
      {
        title: "Convert Unfamiliar Extensions Without Installing Extra Apps",
        text: "Handle .rtf, .odt, .epub, .pub, or .heic attachments locally without buying desktop suites.",
      },
      {
        title: "Combine Multiple Images & Documents Before Merging",
        text: "Convert each source file cleanly to PDF, then assemble them in Merge PDF.",
      },
    ],
    faq: [
      {
        q: "Which file formats does Universal Convert to PDF detect?",
        a: "It auto-detects .docx, .doc, .xlsx, .xls, .pptx, .ppt, .odt, .odg, .ods, .odp, .rtf, .epub, .md, .txt, .tex, .pub, .png, .jpg, .jpeg, .webp, .svg, .tif, .tiff, .heic, and .heif files locally.",
      },
      {
        q: "Can I upload multiple images at once?",
        a: "Yes. Multi-file selection is supported so multiple photos combine into one multi-page PDF.",
      },
      {
        q: "Are my files uploaded to a server during conversion?",
        a: "No. Format detection and PDF creation execute strictly inside your browser tab.",
      },
      {
        q: "Is Convert to PDF free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "png-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert PNG Images to PDF Online",
    intro:
      `Keep sharp UI captures, transparent diagrams, and lossless design exports free of JPEG muddiness with this dedicated png to pdf packer. Select one or multiple .png files (up to ${SITE_FACTS.maxFileSizeLabel}), arrange page order, pick A4, Letter, or Fit page bounds, and build a crisp PDF inside your browser without uploading screenshots.`,
    steps: [
      {
        title: "Select One or Multiple .PNG Files",
        text: `Drop single or batch .png screenshots and diagrams (up to ${SITE_FACTS.maxFileSizeLabel}) into your browser tab.`,
      },
      {
        title: "Arrange Page Order & Fit Settings",
        text: "Reorder PNG pages and pick A4, US Letter, or exact image-fit sizing with Portrait or Landscape orientation.",
      },
      {
        title: "Download Your Crisp PNG-Based PDF",
        text: "Export the multi-page PDF locally with sharp UI text and zero watermarks.",
      },
    ],
    whyUse: [
      "Lossless PNG embedding: keeps small interface fonts, line drawings, and CAD screenshots crisp.",
      "Multi-PNG batch packing: combine dozens of numbered screenshots into one tidy review deck.",
      `Runs strictly in your browser up to ${SITE_FACTS.maxFileSizeLabel}: ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Bundle App Screenshots for QA Bug Reports",
        text: "Pack sequential PNG error captures into one clean PDF ticket attachment.",
      },
      {
        title: "Package Design Mockups & Wireframes for Client Review",
        text: "Combine Figma or Photoshop PNG exports into a single multi-page presentation PDF.",
      },
      {
        title: "Submit Lossless Chart Exports to Academic Journals",
        text: "Preserve crisp axis labels from Matplotlib or R PNG plots inside A4 pages.",
      },
    ],
    faq: [
      {
        q: "Can I combine multiple PNG files into one PDF?",
        a: "Yes. Multi-file upload lets you drop several .png images and pack them into one ordered multi-page PDF.",
      },
      {
        q: "How are transparent areas in PNG files handled?",
        a: "Transparent PNG regions sit cleanly over the white PDF page background so graphics print predictably.",
      },
      {
        q: "Are my PNG screenshots uploaded to a server?",
        a: "No. Decoding and PDF packaging execute strictly inside your browser tab.",
      },
      {
        q: "Is PNG to PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "webp-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert WebP Images to PDF Online",
    intro:
      `Many portals and office printers still reject modern .webp downloads saved from web browsers. This local webp to pdf converter decodes one or multiple .webp images at native pixel resolution (up to ${SITE_FACTS.maxFileSizeLabel}) inside your tab and wraps them into a standard PDF anyone can print or archive.`,
    steps: [
      {
        title: "Upload One or More .WEBP Files",
        text: `Select single or batch .webp images (up to ${SITE_FACTS.maxFileSizeLabel}) saved from Chrome, Edge, or e-commerce pages.`,
      },
      {
        title: "Choose Page Size & Orientation",
        text: "Pick A4, Letter, or Fit-to-Image sizing plus margins so web graphics print cleanly without cropping.",
      },
      {
        title: "Export Your Printable PDF",
        text: "Download the finished PDF directly from your browser with zero watermarks.",
      },
    ],
    whyUse: [
      "Native-resolution browser WebP decoding: eliminates the awkward extra step of converting WebP to JPG before making a PDF.",
      "Multi-file WebP support: stack multiple web product images or receipts into one PDF file.",
      `100% client-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Print Online Receipts & Order Confirmations Saved as WebP",
        text: "Turn stubborn .webp browser images into universal A4 PDFs accepted by expense systems.",
      },
      {
        title: "Assemble Inspiration Moodboards From Web Downloads",
        text: "Combine multiple .webp reference images into one shareable design PDF.",
      },
      {
        title: "Submit Web Graphics to Portals That Only Accept PDF",
        text: "Wrap modern .webp assets cleanly without losing visual clarity.",
      },
    ],
    faq: [
      {
        q: "Can I combine several .webp images into a single PDF?",
        a: "Yes. Select multiple .webp files at once to pack them into a single multi-page PDF locally.",
      },
      {
        q: "Does WebP to PDF downscale my images?",
        a: "Images decode at full native resolution inside your browser before fitting cleanly to your chosen page size.",
      },
      {
        q: "Are my WebP files uploaded to bg.tools servers?",
        a: "No. Decoding and PDF generation happen strictly inside your browser tab.",
      },
      {
        q: "Is WebP to PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "heic-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert iPhone HEIC Photos to PDF Online",
    intro:
      `Share Apple iPhone and iPad camera-roll shots cleanly with Windows PCs, HR portals, and print shops using this browser-side heic to pdf converter. Pick up to 10 .heic or .heif photos per selection (up to ${SITE_FACTS.maxFileSizeLabel} each), set A4, Letter, or Fit page layout, and bundle them into one universal PDF without uploading personal photos.`,
    steps: [
      {
        title: "Select Your .HEIC or .HEIF Photos",
        text: `Choose one or up to 10 Apple .heic/.heif photos per selection (up to ${SITE_FACTS.maxFileSizeLabel} each) directly in your browser.`,
      },
      {
        title: "Set Page Sizing, Orientation & Order",
        text: "Arrange photo sequence and select A4, Letter, or Fit-to-Photo pages for clean viewing on non-Apple devices.",
      },
      {
        title: "Download Your Universal PDF",
        text: "Save the finished PDF locally—opening reliably on Windows, Android, macOS, and every office printer.",
      },
    ],
    whyUse: [
      "Built for Apple HEIC/HEIF camera files: bypasses Windows 'HEVC extension required' errors completely in your browser.",
      "Multi-photo batching (up to 10 files per selection): combine multi-page iPhone document snaps into one PDF.",
      `Private browser execution up to ${SITE_FACTS.maxFileSizeLabel}: ID photos and receipts never leave your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Submit iPhone Photos of Paper Forms to Windows HR Portals",
        text: "Convert multi-page camera snaps of signed paperwork from .heic into one universally accepted PDF.",
      },
      {
        title: "Send Real Estate or Inspection Photo Logs by Email",
        text: "Bundle up to 10 site photos per selection into a single tidy PDF report.",
      },
      {
        title: "Archive Family Recipes & Travel Receipts for Printing",
        text: "Turn .heif phone captures into A4 pages ready for any home or shop printer.",
      },
    ],
    faq: [
      {
        q: "How many HEIC photos can I convert in one selection?",
        a: `You can pick up to 10 .heic or .heif files per selection (up to ${SITE_FACTS.maxFileSizeLabel} per file) and combine them into one PDF.`,
      },
      {
        q: "Does HEIC to PDF work on Windows and Android browsers?",
        a: "Yes. Decoding runs inside your web browser without needing Apple Photos or paid Windows HEIC codecs.",
      },
      {
        q: "Are my personal iPhone photos uploaded to a server?",
        a: "No. HEIC decoding and PDF assembly execute strictly inside your browser tab.",
      },
      {
        q: "Is HEIC to PDF free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "svg-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert SVG Vector Graphics to PDF Online",
    intro:
      `Prepare Figma icons, web charts, and vector logos for print proofs or slide handoffs with this browser-side svg to pdf converter. Drop one or multiple .svg files (up to ${SITE_FACTS.maxFileSizeLabel}), choose Fit-to-Artwork or standard A4/Letter framing, and export sharp print-ready PDF pages locally with zero server uploads.`,
    steps: [
      {
        title: "Select One or More .SVG Files",
        text: `Upload single or multiple .svg vector graphics (up to ${SITE_FACTS.maxFileSizeLabel}) directly into your browser tab.`,
      },
      {
        title: "Choose Page Dimensions & Margins",
        text: "Fit pages tightly to each SVG canvas or center artwork cleanly onto A4 or US Letter sheets.",
      },
      {
        title: "Download Your Print-Ready PDF",
        text: "Save the high-resolution PDF locally with zero watermarks.",
      },
    ],
    whyUse: [
      "Crisp high-resolution SVG rendering: keeps brand marks, technical plots, and geometric icons sharp on print sheets.",
      "Multi-SVG batch support: assemble an icon set or multi-diagram proof pack into a single PDF.",
      `100% browser-side execution up to ${SITE_FACTS.maxFileSizeLabel}: unpublished brand artwork stays on your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Send Vector Logos to Print Vendors Who Require PDF Proofs",
        text: "Convert website .svg brand marks cleanly into printable PDF sheets for signage or stationery.",
      },
      {
        title: "Export D3, Mermaid & Dashboard SVG Charts Into Reports",
        text: "Wrap browser-generated SVG graphs into A4 PDF pages you can merge into executive decks.",
      },
      {
        title: "Package Multiple SVG Floor Plans or Patterns Together",
        text: "Combine several numbered .svg drawings into one multi-page PDF handout.",
      },
    ],
    faq: [
      {
        q: "Can I convert multiple SVG files into one PDF?",
        a: "Yes. Multi-file upload lets you select several .svg graphics and export them as consecutive pages in one PDF.",
      },
      {
        q: "What if my SVG references external web fonts or remote images?",
        a: "Self-contained SVGs with inline paths and styles convert most reliably; external web URLs blocked by CORS may not load inside local browser rendering.",
      },
      {
        q: "Are my SVG design files uploaded to bg.tools servers?",
        a: "No. Rendering and PDF generation run strictly inside your browser tab.",
      },
      {
        q: "Is SVG to PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "tiff-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert Single & Multi-Page TIFF Files to PDF",
    intro:
      `Turn bulky fax archives, medical film scans, and multi-page flatbed captures into compact, easy-to-email documents with this local tiff to pdf converter. Drop one or more .tif or .tiff files (up to ${SITE_FACTS.maxFileSizeLabel})—supporting single and multi-page Baseline TIFF (Uncompressed, PackBits, and LZW)—and export a standard PDF right inside your browser.`,
    steps: [
      {
        title: "Upload Single or Multi-Page .TIF / .TIFF Scans",
        text: `Select one or multiple .tif/.tiff files (up to ${SITE_FACTS.maxFileSizeLabel}) locally inside your browser tab.`,
      },
      {
        title: "Configure Page Sizing & Orientation",
        text: "Match original scan proportions or normalize sheets cleanly onto A4 or US Letter pages.",
      },
      {
        title: "Download Your Portable PDF",
        text: "Save the converted multi-page PDF locally with zero watermarks.",
      },
    ],
    whyUse: [
      "Decodes single and multi-page Baseline TIFF natively: supports Uncompressed, PackBits, and LZW TIFF streams directly in browser JavaScript.",
      "Multi-file batching: combine separate scanned .tif sheets into one sequential PDF.",
      `100% client-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: sensitive fax and archival scans stay on your computer, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Convert Multi-Page Office Fax & Legal Discovery TIFFs",
        text: "Turn multi-IFD .tiff stacks into universally viewable PDFs for desktop and mobile review.",
      },
      {
        title: "Share High-Resolution Scanner Captures by Email",
        text: "Wrap bulky .tif scans into standard PDF pages colleagues can open without specialized image viewers.",
      },
      {
        title: "Archive Print-Shop Proofs Into Portable PDF Binders",
        text: "Combine multiple .tiff proof plates into a single review packet.",
      },
    ],
    faq: [
      {
        q: "Does TIFF to PDF handle multi-page TIFF files?",
        a: "Yes. The browser decoder unpacks every page in multi-page Baseline TIFF containers (Uncompressed, PackBits, and LZW) into separate PDF pages.",
      },
      {
        q: "Can I upload multiple separate .tif files into one PDF?",
        a: "Yes. Multi-file upload combines all selected TIFF images into a single ordered PDF.",
      },
      {
        q: "Are my archival TIFF scans uploaded to a server?",
        a: "No. Decoding and PDF generation execute strictly inside your browser tab.",
      },
      {
        q: "Is TIFF to PDF free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "doc-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert Legacy Word 97–2003 (.DOC) Files to PDF",
    intro:
      `Rescue older Word 97–2003 binary attachments when modern viewers stumble with this legacy doc to pdf converter. Built to read OLE2 binary .doc text streams directly inside your browser (up to ${SITE_FACTS.maxFileSizeLabel}; also accepts .docx and .rtf), it typesets archived letters and reports into clean, paginated PDF pages without uploading files.`,
    steps: [
      {
        title: "Select Your Legacy .DOC File",
        text: `Upload a Word 97–2003 .doc file (up to ${SITE_FACTS.maxFileSizeLabel}; .docx and .rtf are also accepted) into your browser tab.`,
      },
      {
        title: "Set Page Size, Font & Margins",
        text: "Choose A4 or US Letter sizing, Portrait or Landscape layout, and readable typography for extracted legacy text.",
      },
      {
        title: "Download Your Clean PDF",
        text: "Export the paginated PDF locally—opening reliably on phones, tablets, and modern desktops with zero watermarks.",
      },
    ],
    whyUse: [
      "Reads legacy OLE2 binary .doc streams in-browser: opens decades-old Word 97–2003 archives without installing old Microsoft Office releases.",
      "Distinct from modern DOCX-only workflows: use DOCX to PDF for strict OOXML .docx files, or DOC to PDF for older .doc archives.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: historic contracts and records stay on your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Archive Legacy 1997–2003 Word Contracts & Policy Docs",
        text: "Convert old .doc files stored on backup drives into durable, universally readable PDF copies.",
      },
      {
        title: "Read Old .DOC Email Attachments on Chromebooks & Phones",
        text: "Turn legacy binary Word attachments into crisp PDFs without desktop software.",
      },
      {
        title: "Modernize Template Letters Before Archiving",
        text: "Typeset extracted legacy paragraphs onto uniform A4 or Letter pages.",
      },
    ],
    faq: [
      {
        q: "How is DOC to PDF different from DOCX to PDF and Word to PDF?",
        a: "DOC to PDF targets legacy Word 97–2003 binary (.doc) OLE2 files (while also accepting .docx/.rtf). DOCX to PDF accepts modern .docx files exclusively, and Word to PDF is the general Word entry point.",
      },
      {
        q: "Will complex Word 97 macros or intricate embedded drawings survive?",
        a: "The browser parser extracts OLE2 binary text streams and typesets a clean paginated PDF; macros and deeply nested legacy WordArt are not executed.",
      },
      {
        q: "Are my legacy .doc files uploaded to a server?",
        a: "No. OLE2 parsing and PDF creation run strictly inside your browser tab.",
      },
      {
        q: "Is DOC to PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "ppt-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert Legacy PowerPoint 97–2003 (.PPT) to PDF",
    intro:
      `Open and preserve classic PowerPoint 97–2003 slide decks without hunting for legacy Office software using this browser-side ppt to pdf converter. Drop a binary OLE2 .ppt deck (up to ${SITE_FACTS.maxFileSizeLabel}; .pptx also accepted) to extract slide text and layout locally into a clean, shareable PDF presentation.`,
    steps: [
      {
        title: "Upload Your Legacy .PPT Presentation",
        text: `Select a PowerPoint 97–2003 .ppt deck (up to ${SITE_FACTS.maxFileSizeLabel}; .pptx also accepted) directly inside your browser.`,
      },
      {
        title: "Configure Slide Orientation & Margins",
        text: "Pick Landscape widescreen or Portrait handout layout and verify page setup locally.",
      },
      {
        title: "Download Your Portable PDF Deck",
        text: "Save the converted slide PDF straight to your device with zero watermarks.",
      },
    ],
    whyUse: [
      "Parses legacy OLE2 .ppt binary streams locally: extracts older lecture decks and conference talks without legacy PowerPoint installed.",
      "Clear companion to modern PPTX to PDF: dedicated to classic .ppt files while PPTX to PDF handles modern OOXML .pptx decks strictly.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: archived training decks stay on your computer, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Archive Older University Lecture .PPT Decks",
        text: "Convert legacy course slides into clean PDF handouts readable on tablets and laptops.",
      },
      {
        title: "Inspect Historic Pitch Decks From Backup Folders",
        text: "Turn old binary .ppt presentations into universal PDFs without desktop Office.",
      },
      {
        title: "Print Compact Handouts After Converting",
        text: "Run the resulting PDF through Multiple Pages per Sheet (4-up or 6-up) to save paper.",
      },
    ],
    faq: [
      {
        q: "What is the difference between PPT to PDF and PPTX to PDF?",
        a: "PPT to PDF is built for legacy PowerPoint 97–2003 binary (.ppt) OLE2 files (also accepting .pptx), whereas PPTX to PDF accepts modern OOXML .pptx files exclusively.",
      },
      {
        q: "Are animations or slide transitions included in the PDF?",
        a: "No. PDF is a static slide format, so slide content renders as clean fixed pages without animations.",
      },
      {
        q: "Are my presentations uploaded to bg.tools servers?",
        a: "No. OLE2 extraction and PDF export run strictly inside your browser tab.",
      },
      {
        q: "Is PPT to PDF free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "xls-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert Legacy Excel 97–2003 (.XLS) to PDF",
    intro:
      `Turn older BIFF8 Excel 97–2003 workbooks into fixed, printable tables with this browser-side xls to pdf converter. Upload a legacy .xls file (up to ${SITE_FACTS.maxFileSizeLabel}; .xlsx and .csv also accepted), parse binary worksheets locally inside your tab, and export structured Portrait or Landscape PDF tables with zero server uploads.`,
    steps: [
      {
        title: "Select Your Legacy .XLS Workbook",
        text: `Upload an Excel 97–2003 .xls binary workbook (up to ${SITE_FACTS.maxFileSizeLabel}; .xlsx and .csv also accepted) in your browser.`,
      },
      {
        title: "Pick Landscape or Portrait Table Layout",
        text: "Choose Landscape for wide financial ledgers or Portrait for compact lists, along with A4 or Letter sheet sizing.",
      },
      {
        title: "Download Your Printable PDF Tables",
        text: "Save the structured PDF locally with zero watermarks.",
      },
    ],
    whyUse: [
      "Decodes legacy BIFF8 .xls binary workbooks locally: converts older accounting exports and ERP sheets without legacy Excel installed.",
      "Distinct from modern XLSX-only workflows: built for classic .xls archives while XLSX to PDF accepts modern .xlsx files strictly.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: historic ledgers stay on your machine, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Convert Legacy ERP & Banking .XLS Exports for Auditing",
        text: "Turn older software reports exported in Excel 97–2003 .xls format into fixed PDF tables.",
      },
      {
        title: "Archive Historical Tax & Inventory Ledgers",
        text: "Preserve multi-sheet .xls records as portable Landscape PDFs.",
      },
      {
        title: "Share Read-Only Spreadsheet Snapshots on Mobile",
        text: "Prevent accidental formula edits when emailing legacy tables to stakeholders.",
      },
    ],
    faq: [
      {
        q: "How is XLS to PDF different from XLSX to PDF and Excel to PDF?",
        a: "XLS to PDF targets legacy BIFF8 Excel 97–2003 (.xls) binary files (also accepting .xlsx/.csv), whereas XLSX to PDF accepts modern .xlsx workbooks exclusively.",
      },
      {
        q: "Should I pick Landscape orientation for wide .xls sheets?",
        a: "Yes. Switching to Landscape gives multi-column ledgers more horizontal space on A4 or Letter pages.",
      },
      {
        q: "Are my financial spreadsheets uploaded to a server?",
        a: "No. BIFF8 parsing and PDF table rendering execute strictly inside your browser tab.",
      },
      {
        q: "Is XLS to PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "odt-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert ODT (LibreOffice Writer) to PDF Online",
    intro:
      `Share LibreOffice Writer and Apache OpenOffice prose documents reliably with Microsoft Office or mobile readers using this concise odt to pdf converter. Load any .odt file up to ${SITE_FACTS.maxFileSizeLabel} to render headings, paragraphs, tables, and inline images cleanly to PDF inside your browser.`,
    steps: [
      {
        title: "Upload Your .ODT Writer File",
        text: `Drop an OpenDocument Text (.odt) file up to ${SITE_FACTS.maxFileSizeLabel} into your browser tab.`,
      },
      {
        title: "Set Page Dimensions & Margins",
        text: "Pick A4 or US Letter paper and Portrait or Landscape layout for clean pagination.",
      },
      {
        title: "Download Your Standard PDF",
        text: "Export the finished PDF locally with zero watermarks.",
      },
    ],
    whyUse: [
      "Direct OASIS .odt container parsing: reads Writer headings, paragraphs, tables, and embedded images without LibreOffice installed.",
      "Eliminates font-shift surprises when emailing open-source prose documents to Windows or macOS users.",
      `Private browser conversion up to ${SITE_FACTS.maxFileSizeLabel}: ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Submit LibreOffice Writer Resumes & Academic Essays",
        text: "Lock your .odt CV or thesis formatting into a universal PDF before uploading to job or university portals.",
      },
      {
        title: "Share Public-Sector OpenDocument Forms Broadly",
        text: "Convert government or Linux desktop .odt drafts into PDFs readable on any smartphone.",
      },
      {
        title: "Convert Back From PDF to ODT Anytime",
        text: "Need an editable Writer copy later? Use our companion PDF to ODT tool.",
      },
    ],
    faq: [
      {
        q: "Does ODT to PDF preserve headings, tables, and embedded images?",
        a: "Yes. The browser parser reads OASIS .odt content XML and embedded media to build a paginated PDF with headings, tables, and images.",
      },
      {
        q: "Do I need LibreOffice or OpenOffice installed?",
        a: "No. Everything runs inside your browser tab on Windows, macOS, Linux, or mobile.",
      },
      {
        q: "Are my .odt documents uploaded to a server?",
        a: "No. Parsing and PDF generation stay strictly on your device.",
      },
      {
        q: "Is ODT to PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "odg-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert ODG (LibreOffice Draw) Drawings to PDF",
    intro:
      `Turn OpenDocument Graphics flowcharts, organizational charts, and technical sketches into printable sheets with this focused odg to pdf converter. Drop any .odg drawing up to ${SITE_FACTS.maxFileSizeLabel} to render shapes, diagrams, text frames, and embedded graphics into a portable PDF locally.`,
    steps: [
      {
        title: "Load Your .ODG Drawing File",
        text: `Select an OpenDocument Graphics (.odg) file up to ${SITE_FACTS.maxFileSizeLabel} directly in your browser.`,
      },
      {
        title: "Pick Fit, A4, or Letter Sheet Orientation",
        text: "Match wide diagram proportions in Landscape or fit vertical posters cleanly in Portrait.",
      },
      {
        title: "Save Your Portable Diagram PDF",
        text: "Download the exported PDF locally with zero watermarks.",
      },
    ],
    whyUse: [
      "Dedicated OpenDocument Graphics (.odg) parser: handles shapes, connectors, text frames, and diagram images from LibreOffice Draw.",
      "Makes Linux and OpenOffice diagrams viewable on devices that cannot open .odg files natively.",
      `Runs locally in your browser up to ${SITE_FACTS.maxFileSizeLabel}: ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Share Network Diagrams & Flowcharts With Non-LibreOffice Teams",
        text: "Export .odg system diagrams to PDF so reviewers on macOS or Windows can inspect every label immediately.",
      },
      {
        title: "Print Posters, Floor Plans & Org Charts Cleanly",
        text: "Turn LibreOffice Draw layouts into fixed PDF sheets ready for office plotters.",
      },
      {
        title: "Embed Diagrams Inside Larger PDF Proposals",
        text: "Convert your .odg graphic to PDF, then append it using Merge PDF.",
      },
    ],
    faq: [
      {
        q: "What kinds of content does ODG to PDF convert?",
        a: "It renders OpenDocument Graphics (.odg) shapes, diagrams, text frames, and embedded images into cleanly framed PDF pages.",
      },
      {
        q: "Can I convert .odg drawings on Windows or mobile without LibreOffice?",
        a: "Yes. Parsing and PDF rendering execute directly in your web browser.",
      },
      {
        q: "Are my diagrams uploaded to bg.tools servers?",
        a: "No. Conversion stays strictly inside your browser tab.",
      },
      {
        q: "Is ODG to PDF free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "ods-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert ODS (LibreOffice Calc) Spreadsheets to PDF",
    intro:
      `Export OpenDocument Calc budgets, timetables, and inventory logs as locked printable tables with this concise ods to pdf converter. Upload any .ods workbook up to ${SITE_FACTS.maxFileSizeLabel} to align columns, headers, and worksheet data into crisp Landscape or Portrait PDF pages inside your browser.`,
    steps: [
      {
        title: "Select Your .ODS Spreadsheet",
        text: `Upload an OpenDocument Spreadsheet (.ods) workbook up to ${SITE_FACTS.maxFileSizeLabel} in your browser tab.`,
      },
      {
        title: "Choose Landscape or Portrait Grid Framing",
        text: "Use Landscape for wide multi-column sheets or Portrait for narrower lists on A4 or Letter paper.",
      },
      {
        title: "Download Your Printable PDF Tables",
        text: "Save the locked spreadsheet PDF locally with zero watermarks.",
      },
    ],
    whyUse: [
      "Direct OASIS .ods worksheet parser: preserves aligned columns, row headers, and cell values cleanly without Calc installed.",
      "Locks financial figures against accidental edits before sharing with clients or accountants.",
      `Browser-only execution up to ${SITE_FACTS.maxFileSizeLabel}: ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Distribute Monthly Budgets & Expense Tables From LibreOffice Calc",
        text: "Turn editable .ods sheets into clean read-only PDF tables anyone can open on a phone.",
      },
      {
        title: "Print Shift Schedules & Class Timetables Without Column Cutoff",
        text: "Lay out wide Calc grids cleanly in Landscape A4 or Letter PDF format.",
      },
      {
        title: "Extract PDF Tables Back Into Calc Later",
        text: "Need to go from PDF to .ods instead? Open our companion PDF to ODS converter.",
      },
    ],
    faq: [
      {
        q: "Does ODS to PDF keep columns and headers aligned across worksheets?",
        a: "Yes. The browser parser reads OpenDocument Calc sheets and lays out aligned columns and headers cleanly on A4 or Letter PDF pages.",
      },
      {
        q: "Are my spreadsheets sent to a server?",
        a: "No. Worksheet parsing and PDF building execute strictly inside your browser tab.",
      },
      {
        q: "Should I pick Landscape orientation for wide .ods tables?",
        a: "Yes—Landscape gives wide multi-column budgets and rosters noticeably more breathing room.",
      },
      {
        q: "Is ODS to PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "odp-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert ODP (LibreOffice Impress) Slides to PDF",
    intro:
      `Freeze OpenDocument Impress slide decks into fixed presentation pages before stepping onto a projector laptop with this lean odp to pdf converter. Drop any .odp file up to ${SITE_FACTS.maxFileSizeLabel} to package slides and embedded graphics into a portable PDF locally—preventing missing-font layout drift.`,
    steps: [
      {
        title: "Upload Your .ODP Slide Deck",
        text: `Select an OpenDocument Presentation (.odp) file up to ${SITE_FACTS.maxFileSizeLabel} inside your browser tab.`,
      },
      {
        title: "Verify Slide Layout & Page Orientation",
        text: "Keep widescreen Landscape slide framing for screen presenting or handout printing.",
      },
      {
        title: "Download Your Fixed-Layout PDF Deck",
        text: "Save the presentation PDF locally with zero watermarks.",
      },
    ],
    whyUse: [
      "Parses OASIS .odp slides and graphics natively: turns LibreOffice Impress talks into universal decks without installing Impress.",
      "Prevents broken bullet wrapping when presenting on conference Windows or macOS machines.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Bring a Reliable PDF Backup to Talks & Conferences",
        text: "Convert your .odp deck ahead of time so it displays identically on any venue computer.",
      },
      {
        title: "Share Workshop Slides as Downloadable Handouts",
        text: "Distribute fixed PDF slides attendees can read on phones without an OpenDocument viewer.",
      },
      {
        title: "Convert PDF Slide Decks Back Into Impress Slides",
        text: "Need an editable .odp file from a PDF? Use our companion PDF to ODP tool.",
      },
    ],
    faq: [
      {
        q: "Does ODP to PDF preserve slide text and embedded graphics?",
        a: "Yes. The browser engine reads OASIS .odp slide XML and embedded images to generate clean fixed-page presentation PDFs.",
      },
      {
        q: "Are slide transitions or animations kept in the PDF?",
        a: "No. Each slide exports as a crisp static page suitable for sharing, archiving, and reliable presenting.",
      },
      {
        q: "Are my slide decks uploaded to bg.tools servers?",
        a: "No. Unpacking and PDF export run strictly inside your browser tab.",
      },
      {
        q: "Is ODP to PDF free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "rtf-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert RTF (Rich Text Format) to PDF Online",
    intro:
      `Turn macOS TextEdit notes, Windows WordPad letters, and legal court exports saved as Rich Text Format into clean paginated documents with this focused rtf to pdf converter. Upload any .rtf file up to ${SITE_FACTS.maxFileSizeLabel} to parse headings, bold/italic styles, tables, and Unicode locally into a standard PDF.`,
    steps: [
      {
        title: "Select Your .RTF Document",
        text: `Upload a Rich Text Format (.rtf) file up to ${SITE_FACTS.maxFileSizeLabel} inside your browser tab.`,
      },
      {
        title: "Pick Paper Size & Margins",
        text: "Select A4 or US Letter sizing and margins suited to formal letters or transcripts.",
      },
      {
        title: "Download Your Paginated PDF",
        text: "Save the clean PDF locally with zero watermarks.",
      },
    ],
    whyUse: [
      "Parses RTF formatting & Unicode locally: preserves headings, bold/italic runs, and structured tables straight from .rtf control words.",
      "Opens WordPad, TextEdit, and Scrivener .rtf exports reliably on any phone or desktop.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: legal letters and personal notes never leave your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Lock macOS TextEdit & Windows WordPad Letters Before Emailing",
        text: "Convert simple .rtf correspondence into fixed-layout PDFs that won't reflow in webmail.",
      },
      {
        title: "Archive Court Transcripts & Legal Dictation Exports",
        text: "Turn raw .rtf transcripts into clean printable A4 or Letter PDF copies.",
      },
      {
        title: "Convert PDF Back Into Editable RTF",
        text: "Need a lightweight .rtf copy from a PDF? Open our companion PDF to RTF tool.",
      },
    ],
    faq: [
      {
        q: "Does RTF to PDF keep bold, italic, headings, tables, and Unicode?",
        a: "Yes. The browser RTF parser preserves headings, bold/italic emphasis, tables, and Unicode text when building the paginated PDF.",
      },
      {
        q: "Are my .rtf letters uploaded to a server?",
        a: "No. Parsing and PDF generation execute strictly inside your browser tab.",
      },
      {
        q: "What file size limit applies to RTF to PDF?",
        a: `You can convert .rtf documents up to ${SITE_FACTS.maxFileSizeLabel} directly in your browser.`,
      },
      {
        q: "Is RTF to PDF free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "pub-to-pdf": {
    status: "approved",
    howToHeading: "How to Convert PUB (Microsoft Publisher to PDF) Online",
    intro:
      `Open and archive legacy Microsoft Publisher flyers, church bulletins, and newsletters without needing Microsoft Publisher installed using this local pub to pdf converter. Drop any .pub file up to ${SITE_FACTS.maxFileSizeLabel} to extract OLE2 text frames and embedded images directly inside your browser and save a readable PDF.`,
    steps: [
      {
        title: "Upload Your Microsoft Publisher (.PUB) File",
        text: `Select a .pub file (up to ${SITE_FACTS.maxFileSizeLabel}) directly in your browser tab—no Microsoft Publisher license required.`,
      },
      {
        title: "Extract OLE2 Text Frames & Embedded Images",
        text: "Your browser unpacks Publisher OLE2 streams locally and organizes extracted copy and artwork onto clean PDF pages.",
      },
      {
        title: "Download Your Converted PDF",
        text: "Save the portable PDF locally so anyone on macOS, Linux, Windows, or mobile can read and print it with zero watermarks.",
      },
    ],
    whyUse: [
      "No Microsoft Publisher required: converts .pub brochures, newsletters, and flyers right inside Chrome, Safari, Edge, or Firefox.",
      "Extracts both OLE2 text frames and embedded images locally: rescues archived Publisher content as Microsoft phases out desktop Publisher.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: community newsletters and company brochures stay on your computer, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Migrate Legacy Microsoft Publisher to PDF Before Desktop Retirement",
        text: "Archive old .pub newsletters, certificates, and event flyers into standard PDFs before losing access to Microsoft Publisher.",
      },
      {
        title: "Open .PUB Attachments on macOS, Chromebooks & Phones",
        text: "Read Publisher files sent by Windows colleagues without installing virtual machines.",
      },
      {
        title: "Recover Copy & Images From Older Marketing Brochures",
        text: "Turn inaccessible .pub layouts into readable PDF reference copies you can review or print.",
      },
    ],
    faq: [
      {
        q: "Can I convert Microsoft Publisher to PDF on a Mac or without Publisher installed?",
        a: "Yes. Our PUB to PDF (Publisher to PDF) converter parses .pub OLE2 streams directly inside your web browser on macOS, Windows, Linux, and mobile.",
      },
      {
        q: "Does PUB to PDF replicate exact desktop Publisher complex multi-column positioning?",
        a: "It extracts OLE2 text frames and embedded images into a clean readable PDF. Complex desktop-publishing overlapping layers may reflow compared to native Microsoft Publisher print output.",
      },
      {
        q: "Are my .pub files uploaded to bg.tools servers?",
        a: "No. OLE2 extraction and PDF creation run strictly inside your browser tab.",
      },
      {
        q: "Is PUB to PDF free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "convert-pdf-to": {
    status: "approved",
    howToHeading: "How to Convert a PDF to Any Format Online",
    intro:
      `Start from one PDF upload and export into 15+ document, spreadsheet, presentation, image, web, and archival targets using this all-in-one convert pdf to any format hub. Drop a PDF up to ${SITE_FACTS.maxFileSizeLabel} into your browser, pick DOCX, XLSX, PPTX, JPG, PNG, SVG, TIFF, HTML, TXT, Markdown, EPUB, ODT, ODS, ODP, RTF, or PDF/A, and download locally with zero server uploads.`,
    steps: [
      {
        title: "Upload Your Source PDF Locally",
        text: `Select a PDF up to ${SITE_FACTS.maxFileSizeLabel} directly inside your browser tab.`,
      },
      {
        title: "Pick Your Target Output Format & Options",
        text: "Choose Document (DOCX, ODT, RTF), Spreadsheet (XLSX, ODS), Presentation (PPTX, ODP), Image (JPG, PNG, SVG, TIFF), Web/Text (HTML, TXT, MD, EPUB), or PDF/A.",
      },
      {
        title: "Download Your Converted Output",
        text: "Export the finished file (or multi-page ZIP for images) directly from your browser with zero watermarks.",
      },
    ],
    whyUse: [
      "16 export targets in one selector: switch output formats without re-uploading your PDF.",
      "Format-specific controls adapt automatically: Editable vs Exact-Visual layout, 72–300 DPI, sheet grouping, or archival PDF/A conformance.",
      `100% browser-side privacy up to ${SITE_FACTS.maxFileSizeLabel}: ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Export One Report Into Word, PNG & Markdown From One Tab",
        text: "Upload a PDF once and generate multiple deliverables for editors, designers, and developers.",
      },
      {
        title: "Discover the Right Format for Your Target App",
        text: "Compare Office (DOCX/XLSX/PPTX), OpenDocument (ODT/ODS/ODP), and web formats side by side before exporting.",
      },
      {
        title: "Jump Directly to Dedicated Converters Anytime",
        text: "Need repeat single-format bookmarks? Use dedicated links like PDF to Word, PDF to Excel, or PDF to PNG.",
      },
    ],
    faq: [
      {
        q: "Which output formats are included in Convert PDF to Any Format?",
        a: "You can export to DOCX, XLSX, PPTX, JPG, PNG, SVG, TIFF, HTML, TXT, Markdown (.md), EPUB, ODT, ODS, ODP, RTF, and archival PDF/A.",
      },
      {
        q: "Does it work on scanned image-only PDFs?",
        a: "Image exports (JPG, PNG, TIFF) and Exact-Visual modes work on any PDF; for editable text extraction from scans, run PDF OCR first.",
      },
      {
        q: "Are my PDFs uploaded to bg.tools servers?",
        a: "No. All conversions execute strictly inside your browser tab.",
      },
      {
        q: "Is Convert PDF to Any Format free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "pdf-to-ods": {
    status: "approved",
    howToHeading: "How to Convert PDF Tables to ODS (LibreOffice Calc)",
    intro:
      `Extract tabular figures out of bank statements, price lists, or public data PDFs straight into LibreOffice Calc with this concise pdf to ods converter. Load a text-based PDF up to ${SITE_FACTS.maxFileSizeLabel}, choose Per-Page sheets or Single-Sheet consolidation, and export an OASIS .ods workbook with aligned columns and numeric values locally.`,
    steps: [
      {
        title: "Load Your Tabular PDF Locally",
        text: `Upload a PDF containing tables (up to ${SITE_FACTS.maxFileSizeLabel}) directly inside your browser tab.`,
      },
      {
        title: "Choose Per-Page Tabs or Single Combined Sheet",
        text: "Pick Per-Page mode to give each PDF page its own Calc tab, or Single-Sheet mode to stack continuous multi-page tables.",
      },
      {
        title: "Download Your .ODS Workbook",
        text: "Save the OASIS OpenDocument Spreadsheet (.ods) file locally ready for LibreOffice Calc or OpenOffice.",
      },
    ],
    whyUse: [
      "Native OASIS .ods output with aligned columns & numeric values: opens cleanly in LibreOffice Calc without converting through Microsoft Excel.",
      "Per-Page or Single-Sheet layout modes: match multi-page statements or separate departmental tables effortlessly.",
      `Browser-only processing up to ${SITE_FACTS.maxFileSizeLabel}: financial PDFs never leave your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Import PDF Expense Statements Into LibreOffice Calc",
        text: "Use Single-Sheet mode to combine multi-page transaction tables into one sortable Calc ledger.",
      },
      {
        title: "Pull Open-Government Statistical Tables Into OpenDocument Format",
        text: "Convert published PDF datasets directly into open-standard .ods spreadsheets for Linux workflows.",
      },
      {
        title: "Export Back to Printable PDF After Calculating Totals",
        text: "Once you finish editing formulas in Calc, convert back cleanly with ODS to PDF.",
      },
    ],
    faq: [
      {
        q: "Can I combine all PDF pages onto one Calc sheet or separate them per page?",
        a: "Yes. Switch between Single-Sheet mode (great for continuous multi-page statements) and Per-Page mode before exporting.",
      },
      {
        q: "Does PDF to ODS work on scanned image-only PDFs?",
        a: "It extracts embedded PDF text layers into aligned columns. For flat scanned tables, run PDF OCR first.",
      },
      {
        q: "Are my financial PDFs uploaded to a server?",
        a: "No. Column extraction and .ods packaging run strictly inside your browser tab.",
      },
      {
        q: "Is PDF to ODS free and watermark-free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "pdf-to-odp": {
    status: "approved",
    howToHeading: "How to Convert a PDF to ODP (LibreOffice Impress)",
    intro:
      `Bring static PDF slide decks back into LibreOffice Impress for editing or classroom updates using this focused pdf to odp converter. Upload any PDF up to ${SITE_FACTS.maxFileSizeLabel}, choose Editable text-box slides or Exact-Visual slide fidelity, and save a standard OASIS .odp presentation directly inside your browser.`,
    steps: [
      {
        title: "Upload Your PDF Slide Deck Locally",
        text: `Drop a PDF presentation (up to ${SITE_FACTS.maxFileSizeLabel}) directly into your browser tab.`,
      },
      {
        title: "Pick Editable Text Boxes or Exact-Visual Slides",
        text: "Choose Editable mode to modify slide headlines and bullets in Impress, or Exact-Visual mode to preserve complex graphic layouts.",
      },
      {
        title: "Download Your .ODP Presentation",
        text: "Save the OASIS OpenDocument Presentation (.odp) file locally ready for LibreOffice Impress or Apache OpenOffice.",
      },
    ],
    whyUse: [
      "Native OASIS .odp output with Editable and Exact-Visual modes: tailor slide editability vs visual fidelity per deck.",
      "Built for open-source Linux & LibreOffice Impress workflows without needing PowerPoint in the middle.",
      `100% browser-side execution up to ${SITE_FACTS.maxFileSizeLabel}: draft presentations stay on your device, with ${SITE_FACTS.guestFreeUsesPerDay} guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens signed in.`,
    ],
    useCases: [
      {
        title: "Edit Outdated Course Slides Distributed Only as PDF",
        text: "Use Editable mode to refresh dates, bullets, and examples directly inside LibreOffice Impress.",
      },
      {
        title: "Import Visual PDF Mockups Into an OpenDocument Deck",
        text: "Pick Exact-Visual mode to keep intricate charts and diagrams intact on every Impress slide.",
      },
      {
        title: "Export Updated Impress Decks Back to PDF",
        text: "Lock your revised slides back into a portable PDF with our companion ODP to PDF tool.",
      },
    ],
    faq: [
      {
        q: "What is the difference between Editable and Exact-Visual mode in PDF to ODP?",
        a: "Editable mode builds modifiable Impress text boxes so you can rewrite titles and bullets; Exact-Visual mode preserves exact slide visuals as high-DPI page artwork.",
      },
      {
        q: "Will the .odp file open in LibreOffice Impress and Apache OpenOffice?",
        a: "Yes. Output follows the OASIS OpenDocument Presentation (.odp) specification.",
      },
      {
        q: "Are my PDF slides uploaded to bg.tools servers?",
        a: "No. Slide extraction and .odp packaging run strictly inside your browser tab.",
      },
      {
        q: "Is PDF to ODP free and watermark-free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },
};
