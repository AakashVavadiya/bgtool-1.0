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

function getRobotsDisallows(): string[] {
  const robotsPath = path.resolve(process.cwd(), "public", "robots.txt");
  if (!fs.existsSync(robotsPath)) return [];
  const rules: string[] = [];
  for (const raw of fs.readFileSync(robotsPath, "utf-8").split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    if (/^disallow\s*:/i.test(line)) {
      const val = line.replace(/^disallow\s*:/i, "").trim();
      if (val) rules.push(val);
    }
  }
  return rules;
}

function isDisallowedByRobots(routePath: string, disallows: string[]): boolean {
  for (const rule of disallows) {
    if (rule.endsWith("?")) {
      if (routePath.includes("?")) return true;
      continue;
    }
    if (routePath === rule || routePath.startsWith(rule)) {
      return true;
    }
  }
  return false;
}

function isSafePublicRoute(routePath: string, robotsDisallows: string[]): boolean {
  const normalized = routePath.toLowerCase();
  if (EXCLUDED_EXACT.has(normalized)) return false;
  for (const prefix of EXCLUDED_PREFIXES) {
    if (normalized.startsWith(prefix)) return false;
  }
  if (isDisallowedByRobots(routePath, robotsDisallows)) return false;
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

const robotsTxt = `User-agent: *
Disallow: /admin
Disallow: /api/v1/
Disallow: /account
Disallow: /auth
Disallow: /chat
Disallow: /login
Disallow: /signup
Disallow: /forgot-password
Disallow: /reset-password
Disallow: /verify-email
Disallow: /search?

Sitemap: ${BASE_URL}/sitemap.xml
`;

fs.writeFileSync(path.join(publicDir, "robots.txt"), robotsTxt, "utf-8");
console.log("Updated public/robots.txt with unified User-agent: * crawl rules.");

const robotsDisallows = getRobotsDisallows();

// 2. Canonical Public Indexable Core Routes (excludes /search, /auth, /admin, account, etc.)
const staticRoutes: Array<{ path: string; file: string; updatedAt?: string }> = [
  { path: "/", file: "src/routes/index.tsx" },
  { path: "/tools", file: "src/routes/tools.index.tsx" },
  { path: "/image-tools", file: "src/routes/image-tools.tsx" },
  { path: "/pdf-tools", file: "src/routes/pdf-tools.tsx" },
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

let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

const seenUrls = new Set<string>();
let includedCount = 0;

function addEntry(routePath: string, lastmod: string | null) {
  if (!isSafePublicRoute(routePath, robotsDisallows)) {
    console.warn(`[Sitemap] Skipped excluded/disallowed route: ${routePath}`);
    return;
  }
  const normalizedPath = routePath === "/" ? "/" : routePath.replace(/\/+$/, "");
  const fullUrl = `${BASE_URL}${normalizedPath}`;
  if (seenUrls.has(fullUrl)) return;
  seenUrls.add(fullUrl);
  xml += formatUrlEntry(fullUrl, lastmod);
  includedCount++;
}

// Core pages
for (const route of staticRoutes) {
  const lastmod =
    route.updatedAt && ISO_DATE_RE.test(route.updatedAt)
      ? route.updatedAt
      : getGitLastMod(route.file);
  addEntry(route.path, lastmod);
}

// Tool pages from tool registry
for (const tool of tools) {
  if (!tool.slug) continue;
  const toolWithDate = tool as { updatedAt?: string };
  const catalogFile = toolSourceFileBySlug.get(tool.slug) || "src/lib/tools.ts";
  const lastmod =
    toolWithDate.updatedAt && ISO_DATE_RE.test(toolWithDate.updatedAt)
      ? toolWithDate.updatedAt
      : getGitLastMod(catalogFile);
  addEntry(`/tools/${tool.slug}`, lastmod);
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
  addEntry(`/news/${art.slug}`, lastmod);
}

xml += `</urlset>\n`;

fs.writeFileSync(path.join(publicDir, "sitemap.xml"), xml, "utf-8");
console.log(
  `Generated public/sitemap.xml with ${includedCount} verified public URLs for ${BASE_URL} (no priority/changefreq, real dates only).`
);
