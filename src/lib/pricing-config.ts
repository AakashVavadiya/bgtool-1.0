import { SITE_URL } from "./seo";

export interface PaygPack {
  credits: number;
  price: number;
  label: string;
}

/**
 * Single source of truth for bg.tools pricing, token allowances, limits, refund policy,
 * and JSON-LD Offer generation. Used across /pricing, checkout validation, footer, FAQ,
 * /terms, and structured data.
 */
export const PAYG_PACKS: PaygPack[] = [
  { credits: 5, price: 199, label: "5 Gold Tokens" },
  { credits: 10, price: 399, label: "10 Gold Tokens" },
  { credits: 75, price: 2499, label: "75 Gold Tokens" },
  { credits: 100, price: 2999, label: "100 Gold Tokens" },
  { credits: 200, price: 5599, label: "200 Gold Tokens" },
  { credits: 500, price: 9999, label: "500 Gold Tokens" },
  { credits: 1200, price: 19999, label: "1,200 Gold Tokens" },
  { credits: 4000, price: 49999, label: "4,000 Gold Tokens" },
  { credits: 8000, price: 99999, label: "8,000 Gold Tokens" },
];

export const GUEST_DAILY_USES = 5;
export const FREE_ACCOUNT_DAILY_BRONZE_TOKENS = 10;
export const MAX_UPLOAD_SIZE_MB = 30;
export const MAX_UPLOAD_MB = MAX_UPLOAD_SIZE_MB;
export const MAX_IMAGE_DIMENSION_PX = 6000;
export const MAX_IMAGE_MEGAPIXELS = 36;
export const MAX_RESOLUTION_LABEL = `${MAX_IMAGE_DIMENSION_PX}×${MAX_IMAGE_DIMENSION_PX} px (${MAX_IMAGE_MEGAPIXELS} MP)`;

export const REFUND_POLICY_TEXT =
  "Refund within 7 days of purchase if no tokens were used. Monthly plans can be cancelled anytime, with no refund for the current billing period. Duplicate or failed-payment charges are refunded.";

export const PRIVACY_SUMMARY_TEXT =
  "Standard image and PDF tools run directly in your browser without uploading files. AI tools (background removal, face blur, server watermark cleanup, and OCR fallback) upload images over HTTPS, process them in volatile server memory (RAM) on CPU workers, and discard image data immediately after returning your result—never archived or used to train AI models. We use Google Analytics 4 and first-party pageview telemetry for site analytics, and never sell personal data.";

export const PRICING_CONFIG = {
  free: {
    name: "Free",
    priceText: "₹0",
    periodText: "/ day",
    tokenType: "bronze" as const,
    tokenQuota: `${FREE_ACCOUNT_DAILY_BRONZE_TOKENS} Bronze Tokens / day (account) · ${GUEST_DAILY_USES} guest uses/day`,
    costPerToken: null,
    features: [
      `${GUEST_DAILY_USES} free guest uses per day without an account`,
      `${FREE_ACCOUNT_DAILY_BRONZE_TOKENS} Bronze Tokens refreshed daily when signed in`,
      "Bronze Tokens expire every day (no rollover)",
      "AI background removal & watermark cleanup",
      "All browser-side image & PDF tools",
      `Full original resolution export (up to ${MAX_IMAGE_DIMENSION_PX}×${MAX_IMAGE_DIMENSION_PX} px, ${MAX_UPLOAD_SIZE_MB} MB)`,
      "No watermarks on exported files",
    ],
    buttonText: "Start free (Login)",
    buttonHref: "/login",
  },
  lite: {
    name: "Lite",
    monthlyPrice: 499,
    yearlyPrice: 4990,
    monthlyCredits: 40,
    tokenType: "silver" as const,
    tokenQuota: "40 Silver Tokens per month",
    costPerTokenMonthly: 12.5,
    costPerTokenYearly: 10.4,
    badge: "Starter",
    features: [
      "40 Silver Tokens per month",
      "Silver Tokens reset monthly (no rollover)",
      "AI background removal & photo editing tools",
      "Erase & restore cutout refinement tools",
      "Full original resolution transparent PNG exports",
      "Developer REST API key access",
    ],
    buttonText: "Subscribe",
  },
  medium: {
    name: "Medium",
    monthlyPrice: 999,
    yearlyPrice: 9990,
    monthlyCredits: 100,
    tokenType: "silver" as const,
    tokenQuota: "100 Silver Tokens per month",
    costPerTokenMonthly: 10.0,
    costPerTokenYearly: 8.3,
    badge: "Most Popular",
    features: [
      "100 Silver Tokens per month",
      "Silver Tokens reset monthly (no rollover)",
      "AI background removal & photo editing tools",
      "Erase & restore cutout refinement tools",
      "Full original resolution exports (up to 6000×6000 px)",
      "Developer REST API key access",
    ],
    buttonText: "Subscribe",
  },
  pro: {
    name: "Pro",
    monthlyPrice: 1999,
    yearlyPrice: 19990,
    monthlyCredits: 200,
    tokenType: "silver" as const,
    tokenQuota: "200 Silver Tokens per month",
    costPerTokenMonthly: 10.0,
    costPerTokenYearly: 8.3,
    badge: "Studio Pro",
    features: [
      "200 Silver Tokens per month",
      "Silver Tokens reset monthly (no rollover)",
      "All AI image, watermark, face blur & PDF tools",
      "Full original resolution exports (up to 6000×6000 px)",
      "Developer REST API key access",
      "Email support via Support@bg.tools",
    ],
    buttonText: "Subscribe",
  },
  payg: {
    name: "Pay-as-you-go",
    basePriceText: "from ₹199 (5 Gold Tokens)",
    periodText: "(one-time)",
    tokenType: "gold" as const,
    dropdownLabel: "Gold Tokens Pack",
    copy: "Gold Tokens never expire. Start with 5 Gold Tokens for ₹199 (~₹39.8/token) and top up anytime on top of your daily or monthly allowance.",
    packs: PAYG_PACKS,
    buttonText: "Buy now",
    features: [
      "Starts at 5 Gold Tokens for ₹199 (~₹39.8/token)",
      "Gold Tokens never expire",
      "Works across all AI tools and the REST API",
      "Full original resolution exports (up to 6000×6000 px)",
      "Zero recurring commitments",
    ],
  },
} as const;

export interface ComparisonRow {
  feature: string;
  free: string | boolean;
  lite: string | boolean;
  medium: string | boolean;
  pro: string | boolean;
  payg: string | boolean;
}

export const COMPARISON_TABLE: ComparisonRow[] = [
  { feature: "Remove background", free: true, lite: true, medium: true, pro: true, payg: true },
  { feature: "Browser image & PDF tools", free: true, lite: true, medium: true, pro: true, payg: true },
  { feature: "Export resolution", free: "Original (up to 6000px)", lite: "Original (up to 6000px)", medium: "Original (up to 6000px)", pro: "Original (up to 6000px)", payg: "Original (up to 6000px)" },
  { feature: "No watermark on output", free: true, lite: true, medium: true, pro: true, payg: true },
  { feature: "Background editor & brush", free: true, lite: true, medium: true, pro: true, payg: true },
  { feature: "Max file size per upload", free: "30 MB", lite: "30 MB", medium: "30 MB", pro: "30 MB", payg: "30 MB" },
  { feature: "Token type", free: "Bronze", lite: "Silver", medium: "Silver", pro: "Silver", payg: "Gold" },
  { feature: "Token allowance", free: "10 / day (login) · 5 guest", lite: "40 / mo", medium: "100 / mo", pro: "200 / mo", payg: "5 to 8,000 pack" },
  { feature: "Token expiry", free: "Daily reset", lite: "Monthly reset", medium: "Monthly reset", pro: "Monthly reset", payg: "Never expire" },
];

export function buildPricingOffersJsonLd() {
  const starterPack = PAYG_PACKS[0]!;
  return [
    {
      "@type": "Offer",
      name: "Free Daily Bronze Tokens",
      price: "0",
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/pricing`,
      description: `${GUEST_DAILY_USES} free guest uses/day without login, or ${FREE_ACCOUNT_DAILY_BRONZE_TOKENS} daily Bronze Tokens with a free account.`,
    },
    {
      "@type": "Offer",
      name: `Pay-as-you-go (${starterPack.label})`,
      price: String(starterPack.price),
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/pricing`,
      description: `One-time Gold Token packs starting at ${starterPack.label} for ₹${starterPack.price}. Gold Tokens never expire.`,
    },
    {
      "@type": "Offer",
      name: "Lite Monthly Subscription",
      price: String(PRICING_CONFIG.lite.monthlyPrice),
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/pricing`,
      description: `${PRICING_CONFIG.lite.monthlyCredits} Silver Tokens per month.`,
    },
    {
      "@type": "Offer",
      name: "Medium Monthly Subscription",
      price: String(PRICING_CONFIG.medium.monthlyPrice),
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/pricing`,
      description: `${PRICING_CONFIG.medium.monthlyCredits} Silver Tokens per month.`,
    },
    {
      "@type": "Offer",
      name: "Pro Monthly Subscription",
      price: String(PRICING_CONFIG.pro.monthlyPrice),
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/pricing`,
      description: `${PRICING_CONFIG.pro.monthlyCredits} Silver Tokens per month.`,
    },
  ];
}
