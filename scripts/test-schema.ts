import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readAllSitemapUrls } from "./validate-sitemap.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

function decodeEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function extractJsonLdBlocks(html: string): string[] {
  const blocks: string[] = [];
  const re = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    blocks.push(m[1] ?? "");
  }
  return blocks;
}

function stripScripts(html: string): string {
  return decodeEntities(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " "),
  );
}

function walkObject(node: unknown, pathLabel: string, errors: string[]): void {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    node.forEach((item, idx) => walkObject(item, `${pathLabel}[${idx}]`, errors));
    return;
  }
  const obj = node as Record<string, unknown>;
  for (const [k, v] of Object.entries(obj)) {
    if (k === "aggregateRating" || k === "review") {
      errors.push(`${pathLabel}: forbidden "${k}" markup found`);
    }
    if (k === "@type") {
      const types = Array.isArray(v) ? v : [v];
      if (types.includes("AggregateRating") || types.includes("Review")) {
        errors.push(`${pathLabel}: forbidden @type "${String(v)}" found`);
      }
    }
    walkObject(v, `${pathLabel}.${k}`, errors);
  }
}

function expandNodes(parsed: unknown): Array<Record<string, unknown>> {
  if (!parsed || typeof parsed !== "object") return [];
  if (Array.isArray(parsed)) {
    return parsed.flatMap((x) => expandNodes(x));
  }
  const obj = parsed as Record<string, unknown>;
  if (Array.isArray(obj["@graph"])) {
    return (obj["@graph"] as unknown[]).filter(
      (n): n is Record<string, unknown> => Boolean(n && typeof n === "object"),
    );
  }
  return [obj];
}

function validateNode(
  node: Record<string, unknown>,
  routePath: string,
  visibleText: string,
  errors: string[],
): string | null {
  const rawType = node["@type"];
  const type = Array.isArray(rawType) ? String(rawType[0] ?? "") : String(rawType ?? "");
  if (!type) {
    errors.push(`${routePath}: JSON-LD node missing @type`);
    return null;
  }

  const req = (field: string) => {
    const val = node[field];
    if (val === undefined || val === null || val === "") {
      errors.push(`${routePath} (${type}): missing required field "${field}"`);
    }
  };

  switch (type) {
    case "WebSite":
      req("url");
      req("name");
      // Owner Confirmation 1: SearchAction MUST be omitted because /search is disallowed in robots.txt
      if (node["potentialAction"] !== undefined) {
        errors.push(`${routePath} (WebSite): forbidden "potentialAction" / SearchAction found`);
      }
      break;
    case "WebApplication": {
      req("name");
      req("url");
      req("applicationCategory");
      req("operatingSystem");
      req("offers");
      const offers = node["offers"];
      const offerList = Array.isArray(offers) ? offers : offers ? [offers] : [];
      for (const o of offerList) {
        const offerObj = o as Record<string, unknown>;
        if (!offerObj["priceCurrency"] || offerObj["price"] === undefined) {
          errors.push(`${routePath} (WebApplication.offers): missing price or priceCurrency`);
        }
      }
      break;
    }
    case "SoftwareApplication":
      req("name");
      req("applicationCategory");
      req("offers");
      break;
    case "Article":
      req("headline");
      req("image");
      req("datePublished");
      req("dateModified");
      req("author");
      req("publisher");
      req("mainEntityOfPage");
      break;
    case "OfferCatalog": {
      req("name");
      const list = node["itemListElement"];
      if (!Array.isArray(list) || list.length === 0) {
        errors.push(`${routePath} (OfferCatalog): empty itemListElement`);
      } else {
        list.forEach((it, idx) => {
          const offerObj = it as Record<string, unknown>;
          if (offerObj["price"] === undefined || !offerObj["priceCurrency"] || !offerObj["name"]) {
            errors.push(`${routePath} (OfferCatalog[${idx}]): Offer missing name, price, or priceCurrency`);
          }
        });
      }
      break;
    }
    case "BreadcrumbList": {
      const items = node["itemListElement"];
      if (!Array.isArray(items) || items.length === 0) {
        errors.push(`${routePath} (BreadcrumbList): empty itemListElement`);
      } else {
        items.forEach((it, idx) => {
          const itemObj = it as Record<string, unknown>;
          if (!itemObj["position"] || !itemObj["name"] || !itemObj["item"]) {
            errors.push(`${routePath} (BreadcrumbList[${idx}]): missing position/name/item`);
          }
        });
      }
      break;
    }
    case "FAQPage": {
      const mainEntity = node["mainEntity"];
      if (!Array.isArray(mainEntity) || mainEntity.length === 0) {
        errors.push(`${routePath} (FAQPage): empty mainEntity`);
      } else {
        mainEntity.forEach((q, idx) => {
          const qObj = q as Record<string, unknown>;
          const ans = qObj["acceptedAnswer"] as Record<string, unknown> | undefined;
          if (!qObj["name"] || !ans || !ans["text"]) {
            errors.push(`${routePath} (FAQPage[${idx}]): missing question name or acceptedAnswer.text`);
          }
        });
        const firstAns = String(
          ((mainEntity[0] as Record<string, unknown>)?.["acceptedAnswer"] as Record<string, unknown>)?.["text"] ?? "",
        ).trim();
        if (firstAns.length >= 20) {
          const snippet = firstAns.slice(0, 40).replace(/\s+/g, " ");
          if (!visibleText.includes(snippet)) {
            errors.push(
              `${routePath} (FAQPage): FAQ answer not visible in initial SSR HTML (missing "${snippet}...")`,
            );
          }
        }
      }
      break;
    }
    case "Organization":
      req("name");
      req("url");
      req("logo");
      if (!Array.isArray(node["sameAs"]) || (node["sameAs"] as unknown[]).length === 0) {
        errors.push(`${routePath} (Organization): missing sameAs social profiles`);
      }
      break;
    default:
      if (!node["name"] && !node["headline"] && !node["url"]) {
        errors.push(`${routePath} (${type}): missing name/headline/url`);
      }
  }

  return type;
}

export async function runSchemaTest(): Promise<{
  pagesChecked: number;
  blocksChecked: number;
  errors: string[];
}> {
  const sitemapPath = path.join(ROOT, "public", "sitemap.xml");
  const serverPath = path.join(ROOT, "dist", "server", "server.js");

  if (!fs.existsSync(serverPath)) {
    return {
      pagesChecked: 0,
      blocksChecked: 0,
      errors: ["dist/server/server.js not found — run npm run build first."],
    };
  }
  if (!fs.existsSync(sitemapPath)) {
    return {
      pagesChecked: 0,
      blocksChecked: 0,
      errors: ["public/sitemap.xml not found — run npm run build first."],
    };
  }

  const { urls: locs } = readAllSitemapUrls(sitemapPath);
  const routes = locs.map((u: string) => new URL(u).pathname || "/");

  const mod = await import(pathToFileURL(serverPath).href);
  const srv = mod.default;

  const errors: string[] = [];
  let pagesChecked = 0;
  let blocksChecked = 0;

  for (const routePath of routes) {
    const res = await srv.fetch(new Request(`https://bg.tools${routePath}`));
    if (res.status !== 200) {
      errors.push(`${routePath}: expected HTTP 200, got ${res.status}`);
      continue;
    }
    const html = await res.text();
    const blocks = extractJsonLdBlocks(html);
    pagesChecked++;

    if (blocks.length === 0) {
      errors.push(`${routePath}: no <script type="application/ld+json"> found`);
      continue;
    }

    const visibleText = stripScripts(html);
    const seenTypes = new Set<string>();

    for (let i = 0; i < blocks.length; i++) {
      const raw = blocks[i]!;
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        errors.push(`${routePath} block #${i + 1}: invalid JSON — ${(err as Error).message}`);
        continue;
      }
      blocksChecked++;
      walkObject(parsed, `${routePath}#${i + 1}`, errors);
      for (const node of expandNodes(parsed)) {
        const t = validateNode(node, routePath, visibleText, errors);
        if (t) seenTypes.add(t);
      }
    }

    const CATEGORY_HUB_ROUTES = new Set([
      "/tools/ai",
      "/tools/image",
      "/tools/pdf",
      "/tools/convert",
      "/tools/developer",
    ]);

    if (routePath === "/") {
      if (!seenTypes.has("Organization")) errors.push("/: missing Organization JSON-LD");
      if (!seenTypes.has("WebSite")) errors.push("/: missing WebSite JSON-LD");
      if (!seenTypes.has("WebApplication")) errors.push("/: missing WebApplication JSON-LD");
    } else if (routePath === "/pricing") {
      if (!seenTypes.has("OfferCatalog")) errors.push("/pricing: missing OfferCatalog JSON-LD");
      if (!seenTypes.has("BreadcrumbList")) errors.push("/pricing: missing BreadcrumbList JSON-LD");
    } else if (CATEGORY_HUB_ROUTES.has(routePath)) {
      if (!seenTypes.has("CollectionPage")) errors.push(`${routePath}: missing CollectionPage JSON-LD`);
      if (!seenTypes.has("BreadcrumbList")) errors.push(`${routePath}: missing BreadcrumbList JSON-LD`);
      if (!seenTypes.has("FAQPage")) errors.push(`${routePath}: missing FAQPage JSON-LD`);
    } else if (routePath.startsWith("/remove-background/")) {
      if (!seenTypes.has("WebPage")) errors.push(`${routePath}: missing WebPage JSON-LD`);
      if (!seenTypes.has("BreadcrumbList")) errors.push(`${routePath}: missing BreadcrumbList JSON-LD`);
      if (!seenTypes.has("FAQPage")) errors.push(`${routePath}: missing FAQPage JSON-LD`);
    } else if (routePath.startsWith("/tools/")) {
      if (!seenTypes.has("WebApplication")) errors.push(`${routePath}: missing WebApplication JSON-LD`);
      if (!seenTypes.has("BreadcrumbList")) errors.push(`${routePath}: missing BreadcrumbList JSON-LD`);
      if (!seenTypes.has("FAQPage")) errors.push(`${routePath}: missing FAQPage JSON-LD`);
    } else if (routePath.startsWith("/news/")) {
      if (!seenTypes.has("Article")) errors.push(`${routePath}: missing Article JSON-LD`);
      if (!seenTypes.has("BreadcrumbList")) errors.push(`${routePath}: missing BreadcrumbList JSON-LD`);
    }

    // Raw-HTML safeguard: fail if aggregateRating or Review schema appears anywhere in HTML
    if (/"@type"\s*:\s*"(AggregateRating|Review)"|["']aggregateRating["']\s*:/i.test(html)) {
      errors.push(`${routePath}: forbidden AggregateRating/Review markup detected in raw HTML`);
    }
  }

  return { pagesChecked, blocksChecked, errors };
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  runSchemaTest().then(({ pagesChecked, blocksChecked, errors }) => {
    if (errors.length > 0) {
      console.error(`[schema test] FAILED with ${errors.length} error(s):`);
      for (const e of errors.slice(0, 30)) console.error(`  - ${e}`);
      if (errors.length > 30) console.error(`  ...and ${errors.length - 30} more`);
      process.exit(1);
    }
    console.log(
      `[schema test] PASSED — ${pagesChecked} built pages, ${blocksChecked} JSON-LD blocks validated (0 invalid, 0 missing fields, 0 aggregateRating/Review).`,
    );
    process.exit(0);
  });
}
