import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { validateRobotsTxt } from "./test-robots.mjs";
import { validateSitemap, readAllSitemapUrls } from "./validate-sitemap.mjs";
import { runSchemaTest } from "./test-schema";
import { runMetadataTest } from "./test-metadata";
import { runRedirectTest } from "./test-redirects";
import { validateToolSeo } from "./seo-validate";
import { tools, LEGACY_TOOL_SLUG_ALIASES } from "../src/lib/tools";
import { getNewsArticles } from "../src/lib/news";
import { execFileSync } from "node:child_process";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const DRAFT_ROUTES = new Set([
  "/how-we-handle-images",
  "/batch-background-remover",
  "/use-cases/product-photos",
  "/use-cases/white-background",
  "/use-cases/profile-photos",
]);

const KNOWN_APP_ROUTES = new Set([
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
  "/search",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/account",
  "/account/api-keys",
  "/cart",
  "/chat",
  "/admin",
]);

function isValidInternalTarget(rawHref: string, toolSlugs: Set<string>, guideSlugs: Set<string>): boolean {
  if (!rawHref || rawHref.startsWith("#")) return true;
  if (/^(https?:|mailto:|tel:|javascript:|data:)/i.test(rawHref)) return true;

  // Forbid /search?q= crawl traps and deprecated /auth links
  if (rawHref.startsWith("/search?")) return false;
  const cleanPath = rawHref.split("?")[0]!.split("#")[0]!.replace(/\/+$/, "") || "/";
  if (cleanPath === "/auth") return false;
  if (DRAFT_ROUTES.has(cleanPath)) return false;

  // Allow static files/API specs in public or /api/v1/
  if (cleanPath.startsWith("/api/v1/")) return true;
  if (/\.(png|jpg|jpeg|webp|avif|svg|ico|xml|txt|json|pdf|zip)$/i.test(cleanPath)) return true;

  if (KNOWN_APP_ROUTES.has(cleanPath)) return true;

  const toolMatch = cleanPath.match(/^\/tools\/([^/]+)$/);
  if (toolMatch?.[1]) {
    return toolSlugs.has(toolMatch[1]) || Boolean(LEGACY_TOOL_SLUG_ALIASES[toolMatch[1]]);
  }

  const newsMatch = cleanPath.match(/^\/news\/([^/]+)$/);
  if (newsMatch?.[1]) {
    return guideSlugs.has(newsMatch[1]) || Boolean(LEGACY_TOOL_SLUG_ALIASES[newsMatch[1]]);
  }

  return false;
}

function runSubScript(label: string, cmd: string, args: string[], errors: string[]) {
  try {
    execFileSync(cmd, args, { cwd: ROOT, stdio: "inherit" });
  } catch {
    errors.push(`${label} failed`);
  }
}

async function main() {
  const isPrebuild = process.argv.includes("--prebuild");
  const errors: string[] = [];

  console.log(`\n=== bg.tools SEO Check (${isPrebuild ? "PREBUILD STATIC" : "FULL POST-BUILD"}) ===\n`);

  // 1. Production guards (DISABLE_IP_TOOL_LIMIT_FOR_TESTING === false)
  runSubScript("production-guards", process.execPath, [path.join(ROOT, "scripts", "test-production-guards.mjs")], errors);

  // 2. robots.txt check
  const robotsResult = validateRobotsTxt(path.join(ROOT, "public", "robots.txt"));
  if (!robotsResult.ok) {
    errors.push(...robotsResult.errors.map((e: string) => `[robots.txt] ${e}`));
  } else {
    const groupsCount = robotsResult.groups?.length ?? 1;
    const disallowCount = robotsResult.groups?.[0]?.disallow?.length ?? 0;
    console.log(`[seo:check] robots.txt OK (${groupsCount} group, ${disallowCount} Disallow rules)`);
  }

  // 3. claims.config.json sanity
  const claimsPath = path.join(ROOT, "claims.config.json");
  if (!fs.existsSync(claimsPath)) {
    errors.push("claims.config.json missing in repo root");
  }
  const claimsCfg = fs.existsSync(claimsPath)
    ? (JSON.parse(fs.readFileSync(claimsPath, "utf-8")) as { bannedClaims: string[] })
    : { bannedClaims: [] };

  // 4. Metadata registry rules
  const metaRes = await runMetadataTest({ skipSsr: isPrebuild });
  if (metaRes.errors.length > 0) {
    errors.push(...metaRes.errors.map((e) => `[metadata] ${e}`));
  } else {
    console.log(
      `[seo:check] metadata OK (${metaRes.uniqueCount} unique pages validated${isPrebuild ? ", registry prebuild mode" : ", including SSR core tags"})`,
    );
  }

  // 4.5 Tool SEO registry validation (titles, meta, primary KW, FAQs, similarity <60% / <50% twins, OG images)
  const toolSeoRes = validateToolSeo();
  if (toolSeoRes.errors.length > 0) {
    errors.push(...toolSeoRes.errors.map((e) => `[seo:validate] ${e}`));
  } else {
    console.log(
      `[seo:check] toolSeo OK (${toolSeoRes.count} tools, max global sim ${(toolSeoRes.maxGlobalSim * 100).toFixed(1)}%, max twin sim ${(toolSeoRes.maxTwinSim * 100).toFixed(1)}%)`,
    );
  }

  if (isPrebuild) {
    if (errors.length > 0) {
      console.error(`\n[seo:check --prebuild] FAILED with ${errors.length} error(s):`);
      for (const e of errors) console.error(`  - ${e}`);
      process.exit(1);
    }
    console.log("\n[seo:check --prebuild] PASSED.\n");
    process.exit(0);
  }

  // --- Full Post-Build Checks ---

  // 5. Sitemap validator
  const sitemapRes = validateSitemap(
    path.join(ROOT, "public", "sitemap.xml"),
    path.join(ROOT, "public", "robots.txt"),
  );
  if (!sitemapRes.ok) {
    errors.push(...sitemapRes.errors.map((e: string) => `[sitemap] ${e}`));
  } else {
    console.log(`[seo:check] sitemap.xml OK (${sitemapRes.count} URLs)`);
  }

  // 6. JSON-LD Schema test across all built pages
  const schemaRes = await runSchemaTest();
  if (schemaRes.errors.length > 0) {
    errors.push(...schemaRes.errors.map((e) => `[schema] ${e}`));
  } else {
    console.log(`[seo:check] JSON-LD OK (${schemaRes.pagesChecked} pages, ${schemaRes.blocksChecked} blocks)`);
  }

  // 6.5 Redirect & redirect-chain check across whole site
  const redirectRes = await runRedirectTest();
  if (redirectRes.errors.length > 0) {
    errors.push(...redirectRes.errors.map((e) => `[redirects] ${e}`));
  } else {
    console.log(
      `[seo:check] redirects OK (${redirectRes.checkedRules} rules, ${redirectRes.sitemapRoutesChecked} sitemap 200s, ${redirectRes.internalLinksChecked} internal links, 0 chains)`,
    );
  }

  // 7-10. Single-pass SSR HTML audit across ALL built indexable routes:
  //   - built HTML completeness (<title>, canonical, <h1>, body text)
  //   - banned claims from claims.config.json
  //   - heading order (H2 never before H1)
  //   - internal links valid (no 404s, no /auth, no /search?q=, no links to drafts)
  //   - every <img> has an alt attribute
  const serverPath = path.join(ROOT, "dist", "server", "server.js");
  const sitemapPath = path.join(ROOT, "public", "sitemap.xml");
  if (!fs.existsSync(serverPath) || !fs.existsSync(sitemapPath)) {
    errors.push("dist/server/server.js or public/sitemap.xml missing — run npm run build first.");
  } else {
    const { urls } = readAllSitemapUrls(sitemapPath);
    const routes = urls.map((u: string) => new URL(u).pathname || "/");

    const mod = await import(pathToFileURL(serverPath).href);
    const srv = mod.default;

    // Verify static crawl endpoints are served with 200 + proper Content-Type (not HTML shell)
    for (const crawlCheck of [
      { path: "/robots.txt", expectedType: "text/plain" },
      { path: "/sitemap.xml", expectedType: "application/xml" },
      { path: "/sitemap-pages.xml", expectedType: "application/xml" },
      { path: "/sitemap-tools.xml", expectedType: "application/xml" },
      { path: "/sitemap-guides.xml", expectedType: "application/xml" },
    ]) {
      const r = await srv.fetch(new Request(`https://bg.tools${crawlCheck.path}`));
      const ct = (r.headers.get("content-type") || "").toLowerCase();
      if (r.status !== 200 || !ct.includes(crawlCheck.expectedType)) {
        errors.push(`[crawl-endpoint] ${crawlCheck.path}: expected 200 ${crawlCheck.expectedType}, got ${r.status} "${ct}"`);
      }
    }

    const toolSlugs = new Set(tools.map((t) => t.slug));
    const guideSlugs = new Set(getNewsArticles().map((g) => g.slug));
    const bannedLower = claimsCfg.bannedClaims.map((c) => ({ raw: c, lower: c.toLowerCase() }));

    let totalImgs = 0;
    let totalLinks = 0;

    for (const routePath of routes) {
      const res = await srv.fetch(new Request(`https://bg.tools${routePath}`));
      if (res.status !== 200) {
        errors.push(`[ssr] ${routePath}: expected 200, got ${res.status}`);
        continue;
      }
      const html = await res.text();

      // Strip scripts/styles for body/heading/img/link/claim inspection
      const noScripts = html
        .replace(/<script\b[\s\S]*?<\/script>/gi, "")
        .replace(/<style\b[\s\S]*?<\/style>/gi, "");

      // 7. Completeness: <title>, exact self-referencing canonical, <h1>, body text
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      if (!titleMatch || !titleMatch[1]?.trim()) {
        errors.push(`[html] ${routePath}: missing <title>`);
      }
      const canonMatch = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/i);
      const expectedCanonical = `https://bg.tools${routePath}`;
      if (!canonMatch || canonMatch[1] !== expectedCanonical) {
        errors.push(
          `[canonical] ${routePath}: canonical "${canonMatch?.[1] ?? "(missing)"}" !== expected self-referencing "${expectedCanonical}"`,
        );
      }
      const h1Idx = noScripts.search(/<h1\b/i);
      if (h1Idx === -1) {
        errors.push(`[html] ${routePath}: missing <h1>`);
      }
      const bodyMatch = noScripts.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
      const visibleText = (bodyMatch?.[1] ?? noScripts).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      if (visibleText.length < 100) {
        errors.push(`[html] ${routePath}: body text too short (${visibleText.length} chars)`);
      }

      // 8. Heading order: H2 before H1
      const h2Idx = noScripts.search(/<h2\b/i);
      if (h1Idx !== -1 && h2Idx !== -1 && h2Idx < h1Idx) {
        errors.push(`[headings] ${routePath}: <h2> appears before <h1>`);
      }

      // 9. Banned claims in built HTML (check visible + meta/head, excluding inline JS/data chunks)
      const headAndBodyLower = noScripts.toLowerCase();
      for (const claim of bannedLower) {
        if (headAndBodyLower.includes(claim.lower)) {
          errors.push(`[banned-claim] ${routePath}: contains banned claim "${claim.raw}"`);
        }
      }

      // 10. Internal links
      const hrefMatches = noScripts.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/gi);
      for (const m of hrefMatches) {
        const href = m[1]!;
        if (href.startsWith("/")) {
          totalLinks++;
          if (!isValidInternalTarget(href, toolSlugs, guideSlugs)) {
            errors.push(`[links] ${routePath}: invalid/forbidden internal link "${href}"`);
          }
        }
      }

      // 11. Images alt check
      const imgTags = noScripts.match(/<img\b[^>]*>/gi) || [];
      for (const tag of imgTags) {
        totalImgs++;
        if (!/\balt\s*=/i.test(tag)) {
          errors.push(`[alt] ${routePath}: <img> missing alt attribute -> ${tag.slice(0, 100)}`);
        }
      }
    }

    console.log(
      `[seo:check] SSR HTML audit scanned ${routes.length} routes (${totalLinks} internal links, ${totalImgs} <img> tags, ${bannedLower.length} banned claims).`,
    );
  }

  if (errors.length > 0) {
    console.error(`\n[seo:check] FAILED with ${errors.length} error(s):`);
    for (const e of errors.slice(0, 40)) console.error(`  - ${e}`);
    if (errors.length > 40) console.error(`  ...and ${errors.length - 40} more`);
    process.exit(1);
  }

  console.log("\n[seo:check] ALL CHECKS PASSED.\n");
  process.exit(0);
}

main();
