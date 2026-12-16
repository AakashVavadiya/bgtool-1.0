import {
  FREE_ACCOUNT_DAILY_BRONZE_TOKENS,
  GUEST_DAILY_USES,
  MAX_IMAGE_DIMENSION_PX,
  MAX_IMAGE_MEGAPIXELS,
  MAX_RESOLUTION_LABEL,
  MAX_UPLOAD_SIZE_MB,
  PAYG_PACKS,
  PRICING_CONFIG,
  PRIVACY_SUMMARY_TEXT,
  REFUND_POLICY_TEXT,
} from "@/lib/pricing-config";
import { SITE_URL } from "@/lib/seo";

export type ProcessingLocation = "browser" | "server" | "hybrid";

/**
 * Verified processing locations derived from src/server.ts & client workers:
 * - "server": uploads over HTTPS to bg.tools CPU workers, processed in temporary RAM, discarded immediately.
 * - "hybrid": browser-first execution with optional server CPU worker pass (temporary RAM, discarded immediately).
 * - "browser": runs locally in client-side JavaScript / Canvas / pdf-lib / pdfjs-dist without uploading files.
 */
export const SERVER_PROCESSING_SLUGS = new Set<string>([
  "remove-background",
  "blur-face",
]);

export const HYBRID_PROCESSING_SLUGS = new Set<string>([
  "remove-watermark",
  "image-to-text-ocr",
]);

export function getProcessingLocation(slug: string): ProcessingLocation {
  if (SERVER_PROCESSING_SLUGS.has(slug)) return "server";
  if (HYBRID_PROCESSING_SLUGS.has(slug)) return "hybrid";
  return "browser";
}

export function getProcessingLocationLabel(location: ProcessingLocation): string {
  switch (location) {
    case "server":
      return "Temporary server memory (HTTPS, discarded immediately)";
    case "hybrid":
      return "Browser-first with optional server RAM assist (discarded immediately)";
    case "browser":
      return "In-browser (runs locally on your device)";
  }
}

export function getProcessingPrivacyNote(location: ProcessingLocation): string {
  switch (location) {
    case "server":
      return "Uploaded over HTTPS, processed in volatile server memory (RAM), and discarded immediately after returning your download—never stored on disk or used for AI training.";
    case "hybrid":
      return "Runs in your browser first; when server-assisted refinement or OCR fallback is used, files travel over HTTPS, run in temporary RAM, and are discarded immediately.";
    case "browser":
      return "Runs directly inside your browser tab using client-side code so your files stay on your device without being uploaded to a remote server.";
  }
}

/**
 * Single source of truth for all site-wide factual claims, limits, pricing, and counts.
 * Every public page, specs table, meta tag, and structured-data template reads from here.
 */
export const SITE_FACTS = {
  brandName: "bg.tools",
  companyName: "Upanishad",
  siteUrl: SITE_URL,
  supportEmail: "Support@bg.tools",

  // Tool count (live catalog = 122 after publisher-to-pdf merge; marketing badge = "120+")
  toolCount: 122,
  toolCountLabel: "120+",

  // Verified technical limits from src/lib/security/config.ts & src/lib/pricing-config.ts
  maxResolutionPx: MAX_IMAGE_DIMENSION_PX,
  maxMegapixels: MAX_IMAGE_MEGAPIXELS,
  maxResolutionLabel: MAX_RESOLUTION_LABEL,
  maxFileSizeMb: MAX_UPLOAD_SIZE_MB,
  maxFileSizeLabel: `${MAX_UPLOAD_SIZE_MB} MB`,

  // Verified allowances & pricing from src/lib/pricing-config.ts
  guestFreeUsesPerDay: GUEST_DAILY_USES,
  signedInDailyBronzeTokens: FREE_ACCOUNT_DAILY_BRONZE_TOKENS,
  priceCurrency: "INR" as const,
  currencySymbol: "₹",
  plans: PRICING_CONFIG,
  goldPacks: PAYG_PACKS,
  minGoldPackPriceInr: PAYG_PACKS[0]!.price,
  minGoldPackCredits: PAYG_PACKS[0]!.credits,

  // Verified policies
  refundPolicy: REFUND_POLICY_TEXT,
  privacySummary: PRIVACY_SUMMARY_TEXT,
} as const;
