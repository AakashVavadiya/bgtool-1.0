import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readAllSitemapUrls } from "./validate-sitemap.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

/**
 * Verifies every <img> element across all built indexable SSR pages has an explicit alt attribute
 * (meaningful text for content images or alt="" for decorative images).
 */
export async function runImageAltTest(): Promise<{
  pagesChecked: number;
  imagesChecked: number;
  errors: string[];
}> {
  const sitemapPath = path.join(ROOT, "public", "sitemap.xml");
  const serverPath = path.join(ROOT, "dist", "server", "server.js");

  if (!fs.existsSync(serverPath) || !fs.existsSync(sitemapPath)) {
    return {
      pagesChecked: 0,
      imagesChecked: 0,
      errors: ["Build artifacts missing (dist/server/server.js or public/sitemap.xml). Run npm run build first."],
    };
  }

  const { urls } = readAllSitemapUrls(sitemapPath);
  const routes = urls.map((u: string) => new URL(u).pathname || "/");

  const mod = await import(pathToFileURL(serverPath).href);
  const srv = mod.default;

  const errors: string[] = [];
  let pagesChecked = 0;
  let imagesChecked = 0;

  for (const routePath of routes) {
    const res = await srv.fetch(new Request(`https://bg.tools${routePath}`));
    if (res.status !== 200) continue;
    const html = await res.text();
    pagesChecked++;

    // Strip scripts/templates so we only inspect rendered HTML <img> tags
    const stripped = html.replace(/<script\b[\s\S]*?<\/script>/gi, "");
    const imgTags = stripped.match(/<img\b[^>]*>/gi) || [];

    for (const tag of imgTags) {
      imagesChecked++;
      if (!/\balt\s*=/i.test(tag)) {
        errors.push(`${routePath}: <img> missing alt attribute -> ${tag.slice(0, 120)}`);
      }
    }
  }

  return { pagesChecked, imagesChecked, errors };
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  runImageAltTest().then(({ pagesChecked, imagesChecked, errors }) => {
    if (errors.length > 0) {
      console.error(`[image alt test] FAILED with ${errors.length} error(s):`);
      for (const e of errors.slice(0, 30)) console.error(`  - ${e}`);
      process.exit(1);
    }
    console.log(
      `[image alt test] PASSED — ${pagesChecked} built pages, ${imagesChecked} <img> tags checked (0 missing alt attributes).`,
    );
    process.exit(0);
  });
}
