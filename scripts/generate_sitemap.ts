import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { tools } from "../src/lib/tools";
import { imageAndAiTools } from "../src/lib/tools-catalog/image-and-ai-tools";
import { pdfCoreTools } from "../src/lib/tools-catalog/pdf-core-tools";
import { pdfLayoutTools } from "../src/lib/tools-catalog/pdf-layout-tools";
import { pdfConversionTools } from "../src/lib/tools-catalog/pdf-conversion-tools";
import { getNewsArticles } from "../src/lib/news";

const BASE_URL = (process.env["SITE_URL"] || "https://bg.tools").replace(/\/+$/, "");
const SAFE_REPO_DIR = process.cwd().replace(/\\/g, "/");

// Exact paths and prefixes that must never appear in sitemap.xml
const EXCLUDED_EXACT = new Set([
  "/search",
  "/admin",
  "/account",
  "/auth",
  "/chat",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/cart",
  "/404",
  "/500",
]);

const EXCLUDED_PREFIXES = [
  "/admin/",
  "/api/v1/",
  "/account/",
  "/auth/",
  "/chat/",
];

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const gitDateCache = new Map<string, string | null>();

function getGitLastMod(relativeFile?: string): string | null {
  if (!relativeFile) return null;
  if (gitDateCache.has(relativeFile)) {
    return gitDateCache.get(relativeFile)!;
  }

  let result: string | null = null;
  try {
    const fullPath = path.resolve(process.cwd(), relativeFile);
    if (fs.existsSync(fullPath)) {
      const out = execSync(
        `git -c safe.directory="${SAFE_REPO_DIR}" log -1 --format=%cs -- "${relativeFile}"`,
        {
          encoding: "utf-8",
          stdio: ["ignore", "pipe", "ignore"],
        }
      ).trim();
      if (out && ISO_DATE_RE.test(out)) {
        result = out;
      }
    }
  } catch {
    result = null;
  }

  gitDateCache.set(relativeFile, result);
  return result;
}

function getRobotsWildcardRules(): { allow: string[]; disallow: string[] } {
  const robotsPath = path.resolve(process.cwd(), "public", "robots.txt");
  if (!fs.existsSync(robotsPath)) return { allow: [], disallow: [] };

  let currentAgents: string[] = [];
  let seenRule = false;
  let wildcardAllow: string[] = [];
  let wildcardDisallow: string[] = [];

  for (const raw of fs.readFileSync(robotsPath, "utf-8").split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) continue;
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();

    if (key === "user-agent") {
      if (seenRule) {
        currentAgents = [];
        seenRule = false;
      }
      currentAgents.push(val);
    } else if (key === "disallow" || key === "allow") {
      seenRule = true;
      if (currentAgents.includes("*") && val) {
        if (key === "disallow") wildcardDisallow.push(val);
        else wildcardAllow.push(val);
      }
    }
  }

  return { allow: wildcardAllow, disallow: wildcardDisallow };
}

function matchPatternLength(targetPath: string, pattern: string): number {
  if (!pattern) return -1;
  const anchoredEnd = pattern.endsWith("$");
  const core = anchoredEnd ? pattern.slice(0, -1) : pattern;
  const escaped = core
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*");
  const re = new RegExp(`^${escaped}${anchoredEnd ? "$" : ""}`);
  return re.test(targetPath) ? pattern.length : -1;
}

function isDisallowedByRobots(
  routePath: string,
  rules: { allow: string[]; disallow: string[] },
): boolean {
  let bestAllow = -1;
  let bestDisallow = -1;

  for (const p of rules.allow) {
    const len = matchPatternLength(routePath, p);
    if (len > bestAllow) bestAllow = len;
  }
  for (const p of rules.disallow) {
    const len = matchPatternLength(routePath, p);
    if (len > bestDisallow) bestDisallow = len;
  }

  if (bestDisallow === -1) return false;
  // RFC 9309: longest match wins; on tie, Allow wins
  return bestDisallow > bestAllow;
}

function isSafePublicRoute(
  routePath: string,
  robotsRules: { allow: string[]; disallow: string[] },
): boolean {
  const normalized = routePath.toLowerCase();
  if (EXCLUDED_EXACT.has(normalized)) return false;
  for (const prefix of EXCLUDED_PREFIXES) {
    if (normalized.startsWith(prefix)) return false;
  }
  if (isDisallowedByRobots(routePath, robotsRules)) return false;
  return true;
}

function formatUrlEntry(loc: string, lastmod: string | null): string {
  if (lastmod && ISO_DATE_RE.test(lastmod)) {
    return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>\n`;
  }
  return `  <url>\n    <loc>${loc}</loc>\n  </url>\n`;
}

// 1. Write unified robots.txt FIRST so sitemap generation can cross-check it
const publicDir = path.resolve(process.cwd(), "public");
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

const robotsTxt = `# Maintained in scripts/generate_sitemap.ts (written to public/robots.txt on build and served by src/server.ts).
# Private and utility paths. Exact match plus subpaths, so future pages like /author or /chat-tips are not blocked by accident.
# Blocked groups: all crawlers, and explicitly the AI search/answer bots (they need the same rules repeated, because a bot with its own group ignores the * group).

User-agent: *
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: PerplexityBot
User-agent: Claude-SearchBot
User-agent: Claude-User
Disallow: /admin$
Disallow: /admin/
Disallow: /account$
Disallow: /account/
Disallow: /auth$
Disallow: /auth/
Disallow: /chat$
Disallow: /chat/
Disallow: /signup$
Disallow: /forgot-password$
Disallow: /reset-password$
Disallow: /verify-email$
Disallow: /api/v1/
Disallow: /search
Allow: /

# AI TRAINING crawlers: blocked sitewide (matches our "no AI training" privacy stance)
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: Google-Extended
User-agent: CCBot
User-agent: Applebot-Extended
User-agent: Bytespider
User-agent: Meta-ExternalAgent
Disallow: /

Sitemap: ${BASE_URL}/sitemap.xml
`;

fs.writeFileSync(path.join(publicDir, "robots.txt"), robotsTxt, "utf-8");
console.log("Updated public/robots.txt with hardened crawl rules.");

const robotsRules = getRobotsWildcardRules();

// 2. Canonical Public Indexable Core Routes (excludes /search, /auth, /admin, account, etc.)
const staticRoutes: Array<{ path: string; file: string; updatedAt?: string }> = [
  { path: "/", file: "src/routes/index.tsx" },
  { path: "/tools", file: "src/routes/tools.index.tsx" },
  { path: "/tools/ai", file: "src/routes/tools.ai.tsx" },
  { path: "/tools/image", file: "src/routes/tools.image.tsx" },
  { path: "/tools/pdf", file: "src/routes/tools.pdf.tsx" },
  { path: "/tools/convert", file: "src/routes/tools.convert.tsx" },
  { path: "/tools/developer", file: "src/routes/tools.developer.tsx" },
  { path: "/remove-background/white-background", file: "src/routes/remove-background.white-background.tsx" },
  { path: "/remove-background/product-photos", file: "src/routes/remove-background.product-photos.tsx" },
  { path: "/remove-background/passport-photo", file: "src/routes/remove-background.passport-photo.tsx" },
  { path: "/remove-background/profile-photos", file: "src/routes/remove-background.profile-photos.tsx" },
  { path: "/remove-background/logo", file: "src/routes/remove-background.logo.tsx" },
  { path: "/remove-background/signature", file: "src/routes/remove-background.signature.tsx" },
  { path: "/remove-background/hair", file: "src/routes/remove-background.hair.tsx" },
  { path: "/pricing", file: "src/routes/pricing.tsx" },
  { path: "/faq", file: "src/routes/faq.tsx" },
  { path: "/download", file: "src/routes/download.tsx" },
  { path: "/api", file: "src/routes/api.index.tsx" },
  { path: "/docs/api", file: "src/routes/docs.api.tsx" },
  { path: "/models", file: "src/routes/models.tsx" },
  { path: "/news", file: "src/routes/news.index.tsx" },
  { path: "/about", file: "src/routes/about.tsx" },
  { path: "/developer", file: "src/routes/developer.tsx" },
  { path: "/contact", file: "src/routes/contact.tsx" },
  { path: "/privacy", file: "src/routes/privacy.tsx" },
  { path: "/terms", file: "src/routes/terms.tsx" },
];

// Map each tool slug to its source catalog file for accurate git lastmod
const toolSourceFileBySlug = new Map<string, string>();
for (const t of imageAndAiTools) toolSourceFileBySlug.set(t.slug, "src/lib/tools-catalog/image-and-ai-tools.ts");
for (const t of pdfCoreTools) toolSourceFileBySlug.set(t.slug, "src/lib/tools-catalog/pdf-core-tools.ts");
for (const t of pdfLayoutTools) toolSourceFileBySlug.set(t.slug, "src/lib/tools-catalog/pdf-layout-tools.ts");
for (const t of pdfConversionTools) toolSourceFileBySlug.set(t.slug, "src/lib/tools-catalog/pdf-conversion-tools.ts");

type SitemapEntry = { loc: string; lastmod: string | null };

const seenUrls = new Set<string>();

function collectEntry(bucket: SitemapEntry[], routePath: string, lastmod: string | null) {
  if (!isSafePublicRoute(routePath, robotsRules)) {
    console.warn(`[Sitemap] Skipped excluded/disallowed route: ${routePath}`);
    return;
  }
  const normalizedPath = routePath === "/" ? "/" : routePath.replace(/\/+$/, "");
  const fullUrl = `${BASE_URL}${normalizedPath}`;
  if (seenUrls.has(fullUrl)) return;
  seenUrls.add(fullUrl);
  bucket.push({
    loc: fullUrl,
    lastmod: lastmod && ISO_DATE_RE.test(lastmod) ? lastmod : null,
  });
}

function buildUrlsetXml(entries: SitemapEntry[]): string {
  let out = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
  for (const entry of entries) {
    out += formatUrlEntry(entry.loc, entry.lastmod);
  }
  out += `</urlset>\n`;
  return out;
}

function getMaxLastMod(entries: SitemapEntry[]): string | null {
  let maxDate: string | null = null;
  for (const entry of entries) {
    if (entry.lastmod && ISO_DATE_RE.test(entry.lastmod)) {
      if (!maxDate || entry.lastmod > maxDate) {
        maxDate = entry.lastmod;
      }
    }
  }
  return maxDate;
}

const pageEntries: SitemapEntry[] = [];
const toolEntries: SitemapEntry[] = [];
const guideEntries: SitemapEntry[] = [];

// Core pages
for (const route of staticRoutes) {
  const lastmod =
    route.updatedAt && ISO_DATE_RE.test(route.updatedAt)
      ? route.updatedAt
      : getGitLastMod(route.file);
  collectEntry(pageEntries, route.path, lastmod);
}

// Tool pages from tool registry (includes all 14 differentiated twin-pair URLs)
for (const tool of tools) {
  if (!tool.slug) continue;
  const toolWithDate = tool as { updatedAt?: string };
  const catalogFile = toolSourceFileBySlug.get(tool.slug) || "src/lib/tools.ts";
  const lastmod =
    toolWithDate.updatedAt && ISO_DATE_RE.test(toolWithDate.updatedAt)
      ? toolWithDate.updatedAt
      : getGitLastMod(catalogFile);
  collectEntry(toolEntries, `/tools/${tool.slug}`, lastmod);
}

// Guide pages from guide registry
const articles = getNewsArticles();
const newsFileDate = getGitLastMod("src/lib/news.ts");

for (const art of articles) {
  if (!art.slug) continue;
  const artMeta = art as { noindex?: boolean; updatedAt?: string };
  if (artMeta.noindex) continue;
  const lastmod =
    artMeta.updatedAt && ISO_DATE_RE.test(artMeta.updatedAt)
      ? artMeta.updatedAt
      : newsFileDate;
  collectEntry(guideEntries, `/news/${art.slug}`, lastmod);
}

const childSitemaps = [
  { filename: "sitemap-pages.xml", entries: pageEntries },
  { filename: "sitemap-tools.xml", entries: toolEntries },
  { filename: "sitemap-guides.xml", entries: guideEntries },
];

let indexXml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
for (const child of childSitemaps) {
  const childXml = buildUrlsetXml(child.entries);
  fs.writeFileSync(path.join(publicDir, child.filename), childXml, "utf-8");

  const maxMod = getMaxLastMod(child.entries);
  indexXml += `  <sitemap>\n    <loc>${BASE_URL}/${child.filename}</loc>\n`;
  if (maxMod) {
    indexXml += `    <lastmod>${maxMod}</lastmod>\n`;
  }
  indexXml += `  </sitemap>\n`;
}
indexXml += `</sitemapindex>\n`;

fs.writeFileSync(path.join(publicDir, "sitemap.xml"), indexXml, "utf-8");

// Sync generated crawl files to dist/client if a client build directory exists
const distClientDir = path.resolve(process.cwd(), "dist", "client");
if (fs.existsSync(distClientDir)) {
  for (const fname of ["robots.txt", "sitemap.xml", ...childSitemaps.map((c) => c.filename)]) {
    fs.copyFileSync(path.join(publicDir, fname), path.join(distClientDir, fname));
  }
}

const includedCount = pageEntries.length + toolEntries.length + guideEntries.length;
console.log(
  `Generated sitemap index public/sitemap.xml -> sitemap-pages.xml (${pageEntries.length}), sitemap-tools.xml (${toolEntries.length}), sitemap-guides.xml (${guideEntries.length}) = ${includedCount} verified public URLs for ${BASE_URL} (no priority/changefreq, real dates only).`
);
