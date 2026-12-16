import { SITE_FACTS } from "@/config/siteFacts";
import type { ToolSeoFaq, ToolSeoStep, ToolSeoUseCase } from "./toolSeo";

export interface ToolRichContentOverride {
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
  // === BATCH 1, ROUND 1 ===
  "remove-background": {
    status: "draft",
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
    status: "draft",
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
    status: "draft",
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
      "Purpose-built cleanup modes: instead of a single blunt blur brush, switch between corner stamp removal, reverse alpha restoration for semi-transparent badges, and detail-preserving inpainting.",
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
};
