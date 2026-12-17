import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseRobotsTxt, evaluateRobotsGroup } from "./test-robots.mjs";

const ALLOWED_HOST = "bg.tools";
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const VALID_STATIC_ROUTES = new Set([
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
  "/remove-background/profile-photos",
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
  "/developer",
  "/contact",
  "/privacy",
  "/terms",
  "/about",
]);

const FORBIDDEN_PATHS = new Set([
  "/image-tools",
  "/pdf-tools",
  "/search",
  "/auth",
  "/admin",
  "/account",
  "/chat",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/cart",
  "/404",
  "/500",
  "/how-we-handle-images",
  "/batch-background-remover",
  "/use-cases/product-photos",
  "/use-cases/white-background",
  "/use-cases/profile-photos",
  "/tools/publisher-to-pdf",
  "/news/publisher-to-pdf",
  "/tools/create-electronic-invoice",
  "/news/create-electronic-invoice",
]);

const EXPECTED_CHILD_SITEMAPS = [
  "sitemap-pages.xml",
  "sitemap-tools.xml",
  "sitemap-guides.xml",
];

function loadToolSlugsFromCatalog(rootDir) {
  const catalogDir = path.join(rootDir, "src", "lib", "tools-catalog");
  const slugs = new Set();
  if (!fs.existsSync(catalogDir)) return slugs;

  const files = fs.readdirSync(catalogDir).filter((f) => f.endsWith(".ts") && f !== "types.ts");
  for (const file of files) {
    const content = fs.readFileSync(path.join(catalogDir, file), "utf-8");
    const matches = content.matchAll(/\bslug\s*:\s*["']([^"']+)["']/g);
    for (const m of matches) {
      if (m[1]) slugs.add(m[1]);
    }
  }
  return slugs;
}

function isBlockedByRobots(pathname, groups) {
  const wildcardGroup = groups.find((g) => g.userAgents.includes("*"));
  if (!wildcardGroup) return null;
  const res = evaluateRobotsGroup(pathname, wildcardGroup);
  return res.allowed ? null : res.matchedDisallowRule;
}

/**
 * Reads all page URLs from either a <sitemapindex> (resolving child sitemaps in the same directory)
 * or a single <urlset> sitemap.xml.
 */
export function readAllSitemapUrls(
  sitemapPath = path.resolve(process.cwd(), "public", "sitemap.xml"),
) {
  if (!fs.existsSync(sitemapPath)) {
    return { isIndex: false, childFiles: [], urls: [] };
  }
  const xml = fs.readFileSync(sitemapPath, "utf-8");
  const isIndex = xml.includes("<sitemapindex");
  if (!isIndex) {
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
    return { isIndex: false, childFiles: [path.basename(sitemapPath)], urls };
  }

  const baseDir = path.dirname(sitemapPath);
  const childLocs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const childFiles = [];
  const urls = [];

  for (const loc of childLocs) {
    try {
      const parsed = new URL(loc);
      const fname = path.basename(parsed.pathname);
      childFiles.push(fname);
      const childPath = path.join(baseDir, fname);
      if (fs.existsSync(childPath)) {
        const childXml = fs.readFileSync(childPath, "utf-8");
        for (const m of childXml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
          urls.push(m[1].trim());
        }
      }
    } catch {
      // handled by validateSitemap
    }
  }

  return { isIndex: true, childFiles, urls };
}

function validateUrlsetXml(xml, label, { errors, seen, robotsGroups, validSlugs, counts }) {
  if (!xml.trim().startsWith('<?xml version="1.0" encoding="UTF-8"?>')) {
    errors.push(`[${label}] Missing or invalid XML declaration (expected <?xml version="1.0" encoding="UTF-8"?>).`);
  }
  if (!xml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">') || !xml.trim().endsWith("</urlset>")) {
    errors.push(`[${label}] Missing or malformed <urlset> wrapper.`);
  }

  if (/<priority\b/i.test(xml)) {
    errors.push(`[${label}] Sitemap must not contain <priority> tags.`);
  }
  if (/<changefreq\b/i.test(xml)) {
    errors.push(`[${label}] Sitemap must not contain <changefreq> tags.`);
  }

  const openUrlCount = (xml.match(/<url>/g) || []).length;
  const closeUrlCount = (xml.match(/<\/url>/g) || []).length;
  if (openUrlCount === 0 || openUrlCount !== closeUrlCount) {
    errors.push(`[${label}] Mismatched or empty <url> blocks (open=${openUrlCount}, close=${closeUrlCount}).`);
  }

  const urlBlocks = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)];
  for (let idx = 0; idx < urlBlocks.length; idx++) {
    const block = urlBlocks[idx][1];
    const locMatch = block.match(/<loc>([^<]+)<\/loc>/);
    if (!locMatch) {
      errors.push(`[${label}] URL entry #${idx + 1} is missing <loc>.`);
      continue;
    }

    const tags = [...block.matchAll(/<([a-zA-Z0-9:_-]+)>/g)].map((m) => m[1]);
    for (const tag of tags) {
      if (tag !== "loc" && tag !== "lastmod") {
        errors.push(`[${label}] URL entry #${idx + 1} contains disallowed tag <${tag}>.`);
      }
    }

    const rawUrl = locMatch[1].trim();
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      errors.push(`[${label}] Invalid URL in <loc>: ${rawUrl}`);
      continue;
    }

    if (parsed.protocol !== "https:") {
      errors.push(`[${label}] Non-HTTPS URL in sitemap: ${rawUrl}`);
    }
    if (parsed.hostname !== ALLOWED_HOST) {
      errors.push(`[${label}] Unexpected host "${parsed.hostname}" (expected ${ALLOWED_HOST}): ${rawUrl}`);
    }
    if (parsed.search || parsed.hash) {
      errors.push(`[${label}] Sitemap URL must not contain query string or hash: ${rawUrl}`);
    }
    if (parsed.pathname.length > 1 && parsed.pathname.endsWith("/")) {
      errors.push(`[${label}] Sitemap URL has trailing slash: ${rawUrl}`);
    }

    if (seen.has(rawUrl)) {
      errors.push(`[${label}] Duplicate URL across sitemaps: ${rawUrl}`);
    }
    seen.add(rawUrl);

    const lastmodMatch = block.match(/<lastmod>([^<]*)<\/lastmod>/);
    if (lastmodMatch) {
      const dateStr = lastmodMatch[1].trim();
      if (!ISO_DATE_RE.test(dateStr) || Number.isNaN(Date.parse(dateStr))) {
        errors.push(`[${label}] Invalid <lastmod> date "${dateStr}" for ${rawUrl}`);
      }
    }

    const pathname = parsed.pathname;
    if (FORBIDDEN_PATHS.has(pathname.toLowerCase())) {
      errors.push(`[${label}] Forbidden/noindexed path found in sitemap: ${pathname}`);
    }
    const blockedRule = isBlockedByRobots(pathname, robotsGroups);
    if (blockedRule) {
      errors.push(`[${label}] Sitemap URL "${pathname}" is disallowed by robots.txt rule "${blockedRule}".`);
    }

    if (VALID_STATIC_ROUTES.has(pathname)) {
      counts.coreCount++;
    } else if (pathname.startsWith("/tools/")) {
      const slug = pathname.slice("/tools/".length);
      if (!validSlugs.has(slug)) {
        errors.push(`[${label}] Tool URL "${pathname}" does not map to a real tool slug in registry.`);
      } else {
        counts.toolCount++;
      }
    } else if (pathname.startsWith("/news/")) {
      const slug = pathname.slice("/news/".length);
      if (!validSlugs.has(slug)) {
        errors.push(`[${label}] Guide URL "${pathname}" does not map to a real guide slug in registry.`);
      } else {
        counts.guideCount++;
      }
    } else {
      errors.push(`[${label}] Sitemap URL "${pathname}" does not map to a known public route.`);
    }
  }
}

export function validateSitemap(
  sitemapPath = path.resolve(process.cwd(), "public", "sitemap.xml"),
  robotsPath = path.resolve(process.cwd(), "public", "robots.txt"),
) {
  const errors = [];
  const rootDir = process.cwd();

  if (!fs.existsSync(sitemapPath)) {
    return { ok: false, errors: [`sitemap.xml not found at ${sitemapPath}`], count: 0 };
  }

  const xml = fs.readFileSync(sitemapPath, "utf-8");

  // Parse robots.txt rules
  let robotsGroups = [];
  if (fs.existsSync(robotsPath)) {
    const robotsContent = fs.readFileSync(robotsPath, "utf-8");
    robotsGroups = parseRobotsTxt(robotsContent).groups;
  } else {
    errors.push(`robots.txt not found at ${robotsPath}`);
  }

  // Load real slugs from tool catalogs (guides are 1:1 with tool slugs)
  const validSlugs = loadToolSlugsFromCatalog(rootDir);
  if (validSlugs.size === 0) {
    errors.push("Could not load any tool slugs from src/lib/tools-catalog/*.ts.");
  }

  const seen = new Set();
  const counts = { coreCount: 0, toolCount: 0, guideCount: 0 };
  const childFiles = [];

  if (!xml.trim().startsWith('<?xml version="1.0" encoding="UTF-8"?>')) {
    errors.push('[sitemap.xml] Missing or invalid XML declaration (expected <?xml version="1.0" encoding="UTF-8"?>).');
  }
  if (
    !xml.includes('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">') ||
    !xml.trim().endsWith("</sitemapindex>")
  ) {
    errors.push("[sitemap.xml] Expected a valid <sitemapindex> root element referencing child sitemaps.");
  }

  const openCount = (xml.match(/<sitemap>/g) || []).length;
  const closeCount = (xml.match(/<\/sitemap>/g) || []).length;
  if (openCount === 0 || openCount !== closeCount) {
    errors.push(`[sitemap.xml] Mismatched or empty <sitemap> blocks (open=${openCount}, close=${closeCount}).`);
  }

  const baseDir = path.dirname(sitemapPath);
  const sitemapBlocks = [...xml.matchAll(/<sitemap>([\s\S]*?)<\/sitemap>/g)];
  const seenChildFiles = new Set();

  for (let idx = 0; idx < sitemapBlocks.length; idx++) {
    const block = sitemapBlocks[idx][1];
    const locMatch = block.match(/<loc>([^<]+)<\/loc>/);
    if (!locMatch) {
      errors.push(`[sitemap.xml] <sitemap> entry #${idx + 1} missing <loc>.`);
      continue;
    }

    const rawUrl = locMatch[1].trim();
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      errors.push(`[sitemap.xml] Invalid child sitemap URL: ${rawUrl}`);
      continue;
    }
    if (parsed.protocol !== "https:" || parsed.hostname !== ALLOWED_HOST) {
      errors.push(`[sitemap.xml] Child sitemap URL must be HTTPS on ${ALLOWED_HOST}: ${rawUrl}`);
    }

    const lastmodMatch = block.match(/<lastmod>([^<]*)<\/lastmod>/);
    if (lastmodMatch) {
      const dateStr = lastmodMatch[1].trim();
      if (!ISO_DATE_RE.test(dateStr) || Number.isNaN(Date.parse(dateStr))) {
        errors.push(`[sitemap.xml] Invalid <lastmod> date "${dateStr}" for child sitemap ${rawUrl}`);
      }
    }

    const fname = path.basename(parsed.pathname);
    if (seenChildFiles.has(fname)) {
      errors.push(`[sitemap.xml] Duplicate child sitemap reference: ${fname}`);
      continue;
    }
    seenChildFiles.add(fname);
    childFiles.push(fname);

    const childPath = path.join(baseDir, fname);
    if (!fs.existsSync(childPath)) {
      errors.push(`[sitemap.xml] Referenced child sitemap file not found: ${childPath}`);
      continue;
    }

    const childXml = fs.readFileSync(childPath, "utf-8");
    validateUrlsetXml(childXml, fname, { errors, seen, robotsGroups, validSlugs, counts });
  }

  for (const expectedChild of EXPECTED_CHILD_SITEMAPS) {
    if (!seenChildFiles.has(expectedChild)) {
      errors.push(`[sitemap.xml] Missing expected child sitemap "${expectedChild}".`);
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    count: seen.size,
    childFiles,
    breakdown: counts,
  };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const result = validateSitemap();
  if (!result.ok) {
    console.error(`[sitemap validator] FAILED with ${result.errors.length} error(s):`);
    for (const err of result.errors.slice(0, 30)) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log(
    `[sitemap validator] PASSED — sitemap index (${result.childFiles.join(", ")}) with ${result.count} unique valid HTTPS URLs (core: ${result.breakdown.coreCount}, tools: ${result.breakdown.toolCount}, guides: ${result.breakdown.guideCount}).`,
  );
}
