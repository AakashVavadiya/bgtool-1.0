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

  // === BATCH 2 — TOP 10 PDF TOOLS (DRAFT — PENDING OWNER APPROVAL) ===
  "merge-pdf": {
    status: "draft",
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
    status: "draft",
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
    status: "draft",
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
        q: "Why do some PDFs shrink dramatically while others shrink only slightly?",
        a: "PDFs filled with uncompressed photos or scanned pages typically drop in size by a large margin. PDFs that contain mostly plain vector text or already heavily compressed JPEG images have less redundant data left to remove.",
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
    status: "draft",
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
    status: "draft",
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
    status: "draft",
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
    status: "draft",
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
    status: "draft",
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
    status: "draft",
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
        q: "Is this a visual electronic signature or a cryptographic PKI digital certificate?",
        a: "This tool embeds a visual electronic signature image (with optional date and signer label) directly into the PDF page—ideal for standard agreements, forms, and acknowledgments. For regulated filings that legally mandate an Aadhaar eSign, USB token, or qualified PKI digital certificate, use a certified digital-signature provider.",
      },
      {
        q: "Is Sign PDF free and watermark-free?",
        a: `Yes. Signed PDFs (up to ${SITE_FACTS.maxFileSizeLabel}) never receive watermarks. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without logging in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens.`,
      },
    ],
  },

  "edit-pdf": {
    status: "draft",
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
};
