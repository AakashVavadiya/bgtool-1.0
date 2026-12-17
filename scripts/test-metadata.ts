import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { tools } from "../src/lib/tools";
import { getNewsArticles } from "../src/lib/news";
import { getToolSeo } from "../src/seo/toolSeo";
import { METADATA_RULES, SITE_URL } from "../src/lib/seo";

const CORE_INDEXABLE_PATHS = [
  "/",
  "/tools",
  "/tools/ai",
  "/tools/image",
  "/tools/pdf",
  "/tools/convert",
  "/tools/developer",
  "/remove-background/white-background",
  "/remove-background/product-photos",
  "/remove-background/passport-photo",
  "/remove-background/logo",
  "/remove-background/signature",
  "/remove-background/hair",
  "/pricing",
  "/faq",
  "/download",
  "/api",
  "/docs/api",
  "/models",
  "/news",
  "/about",
  "/developer",
  "/contact",
  "/privacy",
  "/terms",
];

// All 6 remaining differentiated twin tool pairs (12 URLs) + merged pub-to-pdf — must each have 200 + self-referencing canonical
const TWIN_PAIR_PATHS = [
  "/tools/pdf-to-word",
  "/tools/pdf-to-docx",
  "/tools/pdf-to-excel",
  "/tools/pdf-to-xlsx",
  "/tools/pdf-to-powerpoint",
  "/tools/pdf-to-pptx",
  "/tools/word-to-pdf",
  "/tools/docx-to-pdf",
  "/tools/excel-to-pdf",
  "/tools/xlsx-to-pdf",
  "/tools/powerpoint-to-pdf",
  "/tools/pptx-to-pdf",
  "/tools/pub-to-pdf",
];

const NOINDEX_EXPECTED_PATHS: Array<{
  path: string;
  expectedRobots: string;
  expectedCanonical?: string;
  expectedXRobotsTag?: string;
}> = [
  {
    path: "/login",
    expectedRobots: "noindex, follow",
    expectedCanonical: `${SITE_URL}/login`,
    expectedXRobotsTag: "noindex, follow",
  },
  {
    path: "/login?redirect=%2Faccount",
    expectedRobots: "noindex, follow",
    expectedCanonical: `${SITE_URL}/login`,
    expectedXRobotsTag: "noindex, follow",
  },
  {
    path: "/signup",
    expectedRobots: "noindex, follow",
    expectedCanonical: `${SITE_URL}/signup`,
  },
  {
    path: "/search",
    expectedRobots: "noindex, follow",
  },
  {
    path: "/use-cases/profile-photos",
    expectedRobots: "noindex, follow",
    expectedCanonical: `${SITE_URL}/use-cases/profile-photos`,
  },
];

const TEMPLATE_TOKEN_RE = /\{\{|\}\}|\$\{|\[EDIT:|TODO\b|\$slug\b/i;

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'");
}

function checkTextField(
  route: string,
  field: "title" | "description",
  value: string,
  min: number,
  max: number,
  errors: string[]
) {
  const clean = value.trim();
  if (!clean) {
    errors.push(`[${route}] missing ${field}`);
    return;
  }
  if (clean.length < min || clean.length > max) {
    errors.push(`[${route}] ${field} length ${clean.length} outside ${min}..${max}: "${clean}"`);
  }
  if (clean.endsWith("...") || clean.endsWith("…")) {
    errors.push(`[${route}] ${field} has trailing ellipsis: "${clean}"`);
  }
  if (TEMPLATE_TOKEN_RE.test(clean)) {
    errors.push(`[${route}] ${field} has unfilled template token: "${clean}"`);
  }
}

function extractMeta(html: string, attrName: string, attrVal: string): string | null {
  const re1 = new RegExp(`<meta[^>]*${attrName}=["']${attrVal}["'][^>]*content=["']([^"']*)["'][^>]*>`, "i");
  const re2 = new RegExp(`<meta[^>]*content=["']([^"']*)["'][^>]*${attrName}=["']${attrVal}["'][^>]*>`, "i");
  const m = html.match(re1) || html.match(re2);
  return m ? decodeHtmlEntities(m[1]!) : null;
}

export async function runMetadataTest(options: { skipSsr?: boolean } = {}) {
  const errors: string[] = [];
  const seenTitles = new Map<string, string>();
  const seenDescs = new Map<string, string>();

  function registerUnique(route: string, title: string, description: string) {
    const tKey = title.trim().toLowerCase();
    const dKey = description.trim().toLowerCase();
    if (seenTitles.has(tKey)) {
      errors.push(`[${route}] duplicate title with ${seenTitles.get(tKey)}: "${title}"`);
    } else {
      seenTitles.set(tKey, route);
    }
    if (seenDescs.has(dKey)) {
      errors.push(`[${route}] duplicate description with ${seenDescs.get(dKey)}: "${description}"`);
    } else {
      seenDescs.set(dKey, route);
    }
  }

  // 1. Check all live tool registry entries (driven by src/seo/toolSeo.ts)
  for (const tool of tools) {
    const route = `/tools/${tool.slug}`;
    const seoEntry = getToolSeo(tool.slug);
    const title = seoEntry?.title || tool.metaTitle || "";
    const desc = seoEntry?.metaDescription || tool.metaDescription || "";
    checkTextField(route, "title", title, METADATA_RULES.minTitle, METADATA_RULES.maxTitle, errors);
    checkTextField(route, "description", desc, METADATA_RULES.minDescription, METADATA_RULES.maxDescription, errors);
    registerUnique(route, title, desc);
  }

  // 2. Check all 123 guide registry entries
  const articles = getNewsArticles();
  for (const art of articles) {
    const route = `/news/${art.slug}`;
    checkTextField(route, "title", art.metaTitle, METADATA_RULES.minTitle, METADATA_RULES.maxTitle, errors);
    checkTextField(route, "description", art.description, METADATA_RULES.minDescription, METADATA_RULES.maxDescription, errors);
    registerUnique(route, art.metaTitle, art.description);
  }

  // 3. Probe built SSR server for all core routes + representative tool & guide routes
  const serverPath = path.resolve(process.cwd(), "dist", "server", "server.js");
  if (!options.skipSsr) {
    if (!fs.existsSync(serverPath)) {
      errors.push(`Built server not found at ${serverPath}. Run npm run build first.`);
    } else {
    const mod = await import(pathToFileURL(serverPath).href);
    const server = mod.default;

    const ssrPaths = [
      ...CORE_INDEXABLE_PATHS,
      "/tools/remove-background",
      "/tools/merge-pdf",
      "/news/remove-background",
      "/news/merge-pdf",
      ...TWIN_PAIR_PATHS,
    ];

    for (const p of ssrPaths) {
      const res = await server.fetch(new Request(`${SITE_URL}${p}`), {}, {});
      if (res.status !== 200) {
        errors.push(`[SSR ${p}] expected 200, got ${res.status}`);
        continue;
      }
      const html = await res.text();

      // Ensure zero <meta name="keywords">
      if (/<meta[^>]*name=["']keywords["'][^>]*>/i.test(html)) {
        errors.push(`[SSR ${p}] contains forbidden <meta name="keywords"> tag`);
      }

      // Ensure indexable pages do NOT emit noindex
      const robotsMeta = (extractMeta(html, "name", "robots") || "").toLowerCase();
      if (robotsMeta.includes("noindex")) {
        errors.push(`[SSR ${p}] indexable route unexpectedly contains noindex ("${robotsMeta}")`);
      }

      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const title = titleMatch ? decodeHtmlEntities(titleMatch[1]!).trim() : "";
      const desc = extractMeta(html, "name", "description") || "";
      const ogTitle = extractMeta(html, "property", "og:title") || "";
      const ogDesc = extractMeta(html, "property", "og:description") || "";
      const ogImg = extractMeta(html, "property", "og:image") || "";
      const twTitle = extractMeta(html, "name", "twitter:title") || "";
      const twDesc = extractMeta(html, "name", "twitter:description") || "";
      const twImg = extractMeta(html, "name", "twitter:image") || "";
      const canonMatch = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/i);
      const canonical = canonMatch ? canonMatch[1]! : "";

      const expectedCanonical = `${SITE_URL}${p}`;
      if (canonical !== expectedCanonical) {
        errors.push(`[SSR ${p}] canonical "${canonical}" !== expected "${expectedCanonical}"`);
      }
      if (ogTitle !== title) {
        errors.push(`[SSR ${p}] og:title "${ogTitle}" !== title "${title}"`);
      }
      if (twTitle !== title) {
        errors.push(`[SSR ${p}] twitter:title "${twTitle}" !== title "${title}"`);
      }
      if (ogDesc !== desc) {
        errors.push(`[SSR ${p}] og:description does not match meta description`);
      }
      if (twDesc !== desc) {
        errors.push(`[SSR ${p}] twitter:description does not match meta description`);
      }
      if (!ogImg.startsWith("https://") || !twImg.startsWith("https://")) {
        errors.push(`[SSR ${p}] missing HTTPS og:image or twitter:image`);
      }

      if (CORE_INDEXABLE_PATHS.includes(p)) {
        checkTextField(p, "title", title, METADATA_RULES.minTitle, METADATA_RULES.maxTitle, errors);
        checkTextField(p, "description", desc, METADATA_RULES.minDescription, METADATA_RULES.maxDescription, errors);
        registerUnique(p, title, desc);
      }
    }

    // 4. Verify noindex directives, X-Robots-Tag headers & self-canonicals on utility/auth pages
    for (const check of NOINDEX_EXPECTED_PATHS) {
      const res = await server.fetch(new Request(`${SITE_URL}${check.path}`), {}, {});
      if (res.status !== 200) {
        errors.push(`[SSR noindex ${check.path}] expected 200, got ${res.status}`);
        continue;
      }
      if (check.expectedXRobotsTag) {
        const xRobots = (res.headers.get("x-robots-tag") || "").toLowerCase();
        if (xRobots !== check.expectedXRobotsTag.toLowerCase()) {
          errors.push(
            `[SSR noindex ${check.path}] X-Robots-Tag "${xRobots || "(missing)"}" !== expected "${check.expectedXRobotsTag}"`,
          );
        }
      }
      const html = await res.text();
      const robotsMeta = (extractMeta(html, "name", "robots") || "").toLowerCase();
      if (!robotsMeta.includes("noindex")) {
        errors.push(`[SSR noindex ${check.path}] missing noindex in robots meta (got "${robotsMeta}")`);
      }
      if (check.expectedCanonical) {
        const canonMatch = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/i);
        const canonical = canonMatch ? canonMatch[1]! : "";
        if (canonical !== check.expectedCanonical) {
          errors.push(`[SSR noindex ${check.path}] canonical "${canonical}" !== expected "${check.expectedCanonical}"`);
        }
      }
    }
    }
  }

  return {
    uniqueCount: seenTitles.size,
    toolCount: tools.length,
    guideCount: articles.length,
    coreCount: CORE_INDEXABLE_PATHS.length,
    errors,
  };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isDirectRun) {
  runMetadataTest()
    .then(({ uniqueCount, toolCount, guideCount, coreCount, errors }) => {
      if (errors.length > 0) {
        console.error(`[metadata test] FAILED with ${errors.length} error(s):`);
        for (const err of errors.slice(0, 40)) {
          console.error(`  - ${err}`);
        }
        process.exit(1);
      }
      console.log(
        `[metadata test] PASSED — ${uniqueCount} unique pages validated (${coreCount} core + ${toolCount} tools + ${guideCount} guides), 0 meta keywords, matching OG/Twitter/canonical tags.`,
      );
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
