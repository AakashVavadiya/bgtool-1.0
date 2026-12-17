import { SITE_FACTS } from "@/config/siteFacts";
import { COMPANY_CONFIG } from "@/lib/company-config";
import { buildPricingOffersJsonLd } from "@/lib/pricing-config";
import { buildBreadcrumbsSchema, buildFaqSchema } from "@/lib/seo";
import type { Tool } from "@/lib/tools";
import type { ToolSeoEntry } from "@/seo/toolSeo";
import type { NewsArticle } from "@/lib/news";

const SITE_URL = SITE_FACTS.siteUrl;
const LOGO_URL = `${SITE_URL}${COMPANY_CONFIG.logoPath}`;

/**
 * Home page JSON-LD (@graph): Organization + WebSite (STRICTLY NO SearchAction) + WebApplication.
 * Every price, currency, logo, and social profile comes from SITE_FACTS & COMPANY_CONFIG.
 */
export function buildHomeJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: COMPANY_CONFIG.brandName,
        alternateName: COMPANY_CONFIG.studioName,
        url: SITE_URL,
        logo: {
          "@type": "ImageObject",
          url: LOGO_URL,
        },
        sameAs: COMPANY_CONFIG.socialLinks.map((s) => s.url),
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: COMPANY_CONFIG.supportEmail,
          url: `${SITE_URL}/contact`,
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: COMPANY_CONFIG.brandName,
        inLanguage: "en",
        publisher: {
          "@id": `${SITE_URL}/#organization`,
        },
      },
      {
        "@type": "WebApplication",
        "@id": `${SITE_URL}/#app`,
        name: COMPANY_CONFIG.brandName,
        url: `${SITE_URL}/`,
        description: `Online AI background remover and ${SITE_FACTS.toolCountLabel} browser image and PDF tools with full-resolution exports up to ${SITE_FACTS.maxResolutionLabel}.`,
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Any",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: SITE_FACTS.priceCurrency,
          availability: "https://schema.org/InStock",
          url: `${SITE_URL}/pricing`,
          description: `${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day without login, or ${SITE_FACTS.signedInDailyBronzeTokens} free daily Bronze Tokens with a free account.`,
        },
      },
    ],
  };
}

/**
 * Tool page JSON-LD: WebApplication + BreadcrumbList + visible FAQPage.
 * Only emits price: "0" when hasFreeTier is true (verified in code for all current tools).
 */
export function buildToolPageJsonLd(opts: {
  tool: Tool;
  toolSeo?: ToolSeoEntry | undefined;
  breadcrumbs: Array<{ name: string; path: string }>;
  hasFreeTier?: boolean;
}): Array<Record<string, unknown>> {
  const { tool, toolSeo, breadcrumbs, hasFreeTier = true } = opts;
  const toolUrl = `${SITE_URL}/tools/${tool.slug}`;
  const description =
    toolSeo?.metaDescription ||
    tool.metaDescription ||
    tool.blurb;
  const ogImagePath = toolSeo?.ogImage || tool.ogImage || "/og-image.png";
  const imageUrl = ogImagePath.startsWith("http")
    ? ogImagePath
    : `${SITE_URL}${ogImagePath.startsWith("/") ? ogImagePath : `/${ogImagePath}`}`;

  const applicationCategory =
    tool.category === "PDF Tools"
      ? "BusinessApplication"
      : tool.category === "Creative & Utilities"
        ? "UtilitiesApplication"
        : "MultimediaApplication";

  const offers = hasFreeTier
    ? {
        "@type": "Offer",
        price: "0",
        priceCurrency: SITE_FACTS.priceCurrency,
        availability: "https://schema.org/InStock",
        url: `${SITE_URL}/pricing`,
        description: `${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day or ${SITE_FACTS.signedInDailyBronzeTokens} free daily Bronze Tokens with an account.`,
      }
    : buildPricingOffersJsonLd().filter((o) => Number(o.price) > 0);

  const webApp: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: toolSeo?.h1 || tool.name,
    url: toolUrl,
    description,
    image: imageUrl,
    applicationCategory,
    operatingSystem: "Any",
    offers,
  };

  const schemas: Array<Record<string, unknown>> = [
    webApp,
    buildBreadcrumbsSchema(breadcrumbs),
  ];

  const faqItems = toolSeo?.faq || tool.seo?.article?.faqs || [];
  const faqSchema = buildFaqSchema(faqItems);
  if (faqSchema) schemas.push(faqSchema);

  return schemas;
}

/**
 * Guide page JSON-LD: Article (headline, image, datePublished, dateModified, author, publisher)
 * + BreadcrumbList + visible FAQPage.
 */
export function buildGuideArticleJsonLd(opts: {
  article: NewsArticle;
  breadcrumbs: Array<{ name: string; path: string }>;
}): Array<Record<string, unknown>> {
  const { article, breadcrumbs } = opts;
  const url = `${SITE_URL}/news/${article.slug}`;
  const imageUrl = `${SITE_URL}/og/tools/${article.toolSlug}.png`;

  const articleSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.description,
    image: [imageUrl],
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    author: {
      "@type": "Organization",
      name: article.author || COMPANY_CONFIG.guideAuthor,
      url: SITE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: COMPANY_CONFIG.brandName,
      url: COMPANY_CONFIG.url,
      logo: {
        "@type": "ImageObject",
        url: LOGO_URL,
      },
    },
  };

  const schemas: Array<Record<string, unknown>> = [
    articleSchema,
    buildBreadcrumbsSchema(breadcrumbs),
  ];

  const faqSchema = buildFaqSchema(article.faqs);
  if (faqSchema) schemas.push(faqSchema);

  return schemas;
}

/**
 * Pricing page JSON-LD: OfferCatalog with every real plan & Gold Token pack from SITE_FACTS
 * + WebApplication + BreadcrumbList.
 */
export function buildPricingJsonLd(
  breadcrumbs: Array<{ name: string; path: string }>,
): Array<Record<string, unknown>> {
  const planOffers = [
    {
      "@type": "Offer",
      name: "Free Plan (Bronze Tokens)",
      price: "0",
      priceCurrency: SITE_FACTS.priceCurrency,
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/pricing`,
      description: `${SITE_FACTS.guestFreeUsesPerDay} free guest uses/day without login, or ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with a free account.`,
    },
    {
      "@type": "Offer",
      name: "Lite Monthly Subscription (40 Silver Tokens)",
      price: String(SITE_FACTS.plans.lite.monthlyPrice),
      priceCurrency: SITE_FACTS.priceCurrency,
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/pricing`,
      description: `${SITE_FACTS.plans.lite.monthlyCredits} Silver Tokens per month.`,
    },
    {
      "@type": "Offer",
      name: "Medium Monthly Subscription (100 Silver Tokens)",
      price: String(SITE_FACTS.plans.medium.monthlyPrice),
      priceCurrency: SITE_FACTS.priceCurrency,
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/pricing`,
      description: `${SITE_FACTS.plans.medium.monthlyCredits} Silver Tokens per month.`,
    },
    {
      "@type": "Offer",
      name: "Pro Monthly Subscription (200 Silver Tokens)",
      price: String(SITE_FACTS.plans.pro.monthlyPrice),
      priceCurrency: SITE_FACTS.priceCurrency,
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/pricing`,
      description: `${SITE_FACTS.plans.pro.monthlyCredits} Silver Tokens per month.`,
    },
    ...SITE_FACTS.goldPacks.map((pack) => ({
      "@type": "Offer",
      name: `Pay-as-you-go (${pack.label})`,
      price: String(pack.price),
      priceCurrency: SITE_FACTS.priceCurrency,
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/pricing`,
      description: `One-time pack of ${pack.label} for ${SITE_FACTS.currencySymbol}${pack.price.toLocaleString("en-IN")}. Gold Tokens never expire.`,
    })),
  ];

  const offerCatalog: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "OfferCatalog",
    name: "bg.tools Token Plans & Pay-as-you-go Packs",
    url: `${SITE_URL}/pricing`,
    itemListElement: planOffers,
  };

  const webApp: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: COMPANY_CONFIG.brandName,
    url: `${SITE_URL}/pricing`,
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Any",
    description:
      "Free daily Bronze Tokens, monthly Silver Token plans (Lite, Medium, Pro), and permanent Gold Token packs starting at 5 Gold Tokens for ₹199.",
    offers: buildPricingOffersJsonLd(),
  };

  return [
    buildBreadcrumbsSchema(breadcrumbs),
    offerCatalog,
    webApp,
  ];
}

/**
 * Category hub page JSON-LD: CollectionPage + BreadcrumbList + visible FAQPage.
 */
export function buildHubPageJsonLd(opts: {
  name: string;
  description: string;
  path: string;
  breadcrumbs: Array<{ name: string; path: string }>;
  faq: Array<{ q: string; a: string }>;
}): Array<Record<string, unknown>> {
  const url = `${SITE_URL}${opts.path.startsWith("/") ? opts.path : `/${opts.path}`}`;
  const collectionPage: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: opts.name,
    description: opts.description,
    url,
    isPartOf: { "@id": `${SITE_URL}/#website` },
  };
  const schemas: Array<Record<string, unknown>> = [
    collectionPage,
    buildBreadcrumbsSchema(opts.breadcrumbs),
  ];
  const faqSchema = buildFaqSchema(opts.faq);
  if (faqSchema) schemas.push(faqSchema);
  return schemas;
}

/**
 * Use-case landing page JSON-LD: WebPage + BreadcrumbList + visible FAQPage.
 */
export function buildUseCasePageJsonLd(opts: {
  name: string;
  description: string;
  path: string;
  breadcrumbs: Array<{ name: string; path: string }>;
  faq: Array<{ q: string; a: string }>;
}): Array<Record<string, unknown>> {
  const url = `${SITE_URL}${opts.path.startsWith("/") ? opts.path : `/${opts.path}`}`;
  const webPage: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: opts.name,
    description: opts.description,
    url,
    isPartOf: { "@id": `${SITE_URL}/#website` },
  };
  const schemas: Array<Record<string, unknown>> = [
    webPage,
    buildBreadcrumbsSchema(opts.breadcrumbs),
  ];
  const faqSchema = buildFaqSchema(opts.faq);
  if (faqSchema) schemas.push(faqSchema);
  return schemas;
}
