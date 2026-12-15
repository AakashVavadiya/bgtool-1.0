import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseRobotsTxt } from "./test-robots.mjs";

const ALLOWED_HOST = "bg.tools";
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const VALID_STATIC_ROUTES = new Set([
  "/",
  "/tools",
  "/image-tools",
  "/pdf-tools",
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
]);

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
  for (const group of groups) {
    for (const rule of group.disallow) {
      if (!rule) continue;
      if (rule.endsWith("?")) {
        if (pathname.includes("?")) return rule;
        continue;
      }
      if (pathname === rule || pathname.startsWith(rule)) {
        return rule;
      }
    }
  }
  return null;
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

  // 1. Basic XML structure checks
  if (!xml.trim().startsWith('<?xml version="1.0" encoding="UTF-8"?>')) {
    errors.push('Missing or invalid XML declaration (expected <?xml version="1.0" encoding="UTF-8"?>).');
  }
  if (!xml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">') || !xml.trim().endsWith("</urlset>")) {
    errors.push("Missing or malformed <urlset> wrapper.");
  }

  // Disallow <priority> and <changefreq> (Phase 2 requirement)
  if (/<priority\b/i.test(xml)) {
    errors.push("Sitemap must not contain <priority> tags.");
  }
  if (/<changefreq\b/i.test(xml)) {
    errors.push("Sitemap must not contain <changefreq> tags.");
  }

  const openUrlCount = (xml.match(/<url>/g) || []).length;
  const closeUrlCount = (xml.match(/<\/url>/g) || []).length;
  if (openUrlCount === 0 || openUrlCount !== closeUrlCount) {
    errors.push(`Mismatched or empty <url> blocks (open=${openUrlCount}, close=${closeUrlCount}).`);
  }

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

  // Parse each <url> block
  const urlBlocks = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)];
  const seen = new Set();
  let coreCount = 0;
  let toolCount = 0;
  let guideCount = 0;

  for (let idx = 0; idx < urlBlocks.length; idx++) {
    const block = urlBlocks[idx][1];
    const locMatch = block.match(/<loc>([^<]+)<\/loc>/);
    if (!locMatch) {
      errors.push(`URL entry #${idx + 1} is missing <loc>.`);
      continue;
    }

    // Check only allowed tags (<loc> and optional <lastmod>) appear in <url>
    const tags = [...block.matchAll(/<([a-zA-Z0-9:_-]+)>/g)].map((m) => m[1]);
    for (const tag of tags) {
      if (tag !== "loc" && tag !== "lastmod") {
        errors.push(`URL entry #${idx + 1} contains disallowed tag <${tag}>.`);
      }
    }

    const rawUrl = locMatch[1].trim();
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      errors.push(`Invalid URL in <loc>: ${rawUrl}`);
      continue;
    }

    if (parsed.protocol !== "https:") {
      errors.push(`Non-HTTPS URL in sitemap: ${rawUrl}`);
    }
    if (parsed.hostname !== ALLOWED_HOST) {
      errors.push(`Unexpected host "${parsed.hostname}" (expected ${ALLOWED_HOST}): ${rawUrl}`);
    }
    if (parsed.search || parsed.hash) {
      errors.push(`Sitemap URL must not contain query string or hash: ${rawUrl}`);
    }
    if (parsed.pathname.length > 1 && parsed.pathname.endsWith("/")) {
      errors.push(`Sitemap URL has trailing slash: ${rawUrl}`);
    }

    if (seen.has(rawUrl)) {
      errors.push(`Duplicate URL in sitemap: ${rawUrl}`);
    }
    seen.add(rawUrl);

    // Check lastmod if present
    const lastmodMatch = block.match(/<lastmod>([^<]*)<\/lastmod>/);
    if (lastmodMatch) {
      const dateStr = lastmodMatch[1].trim();
      if (!ISO_DATE_RE.test(dateStr) || Number.isNaN(Date.parse(dateStr))) {
        errors.push(`Invalid <lastmod> date "${dateStr}" for ${rawUrl}`);
      }
    }

    // Check robots.txt disallow & forbidden paths
    const pathname = parsed.pathname;
    if (FORBIDDEN_PATHS.has(pathname.toLowerCase())) {
      errors.push(`Forbidden/noindexed path found in sitemap: ${pathname}`);
    }
    const blockedRule = isBlockedByRobots(pathname, robotsGroups);
    if (blockedRule) {
      errors.push(`Sitemap URL "${pathname}" is disallowed by robots.txt rule "${blockedRule}".`);
    }

    // Check URL maps to a real route
    if (VALID_STATIC_ROUTES.has(pathname)) {
      coreCount++;
    } else if (pathname.startsWith("/tools/")) {
      const slug = pathname.slice("/tools/".length);
      if (!validSlugs.has(slug)) {
        errors.push(`Tool URL "${pathname}" does not map to a real tool slug in registry.`);
      } else {
        toolCount++;
      }
    } else if (pathname.startsWith("/news/")) {
      const slug = pathname.slice("/news/".length);
      if (!validSlugs.has(slug)) {
        errors.push(`Guide URL "${pathname}" does not map to a real guide slug in registry.`);
      } else {
        guideCount++;
      }
    } else {
      errors.push(`Sitemap URL "${pathname}" does not map to a known public route.`);
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    count: seen.size,
    breakdown: { coreCount, toolCount, guideCount },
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
    `[sitemap validator] PASSED — ${result.count} unique valid HTTPS URLs (core: ${result.breakdown.coreCount}, tools: ${result.breakdown.toolCount}, guides: ${result.breakdown.guideCount}).`,
  );
}
