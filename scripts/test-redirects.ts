import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readAllSitemapUrls } from "./validate-sitemap.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

type ServerLike = {
  fetch: (request: Request, env?: unknown, ctx?: unknown) => Promise<Response>;
};

const TWIN_PAIR_URLS = [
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

async function followRedirects(
  srv: ServerLike,
  startUrl: string,
  headers?: Record<string, string>,
  maxHops = 5,
): Promise<{ hops: Array<{ url: string; status: number; location: string | null }>; finalStatus: number; finalUrl: string }> {
  const hops: Array<{ url: string; status: number; location: string | null }> = [];
  let currentUrl = startUrl;
  let currentHeaders = headers;

  for (let i = 0; i <= maxHops; i++) {
    const res = await srv.fetch(new Request(currentUrl, { headers: currentHeaders }), {}, {});
    const loc = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && loc) {
      hops.push({ url: currentUrl, status: res.status, location: loc });
      currentUrl = new URL(loc, currentUrl).toString();
      // Subsequent hops simulate the browser requesting the canonical Location directly
      currentHeaders = undefined;
      continue;
    }
    return { hops, finalStatus: res.status, finalUrl: currentUrl };
  }

  return { hops, finalStatus: 0, finalUrl: currentUrl };
}

export async function runRedirectTest(): Promise<{
  checkedRules: number;
  sitemapRoutesChecked: number;
  internalLinksChecked: number;
  errors: string[];
}> {
  const serverPath = path.join(ROOT, "dist", "server", "server.js");
  const sitemapPath = path.join(ROOT, "public", "sitemap.xml");
  const errors: string[] = [];

  if (!fs.existsSync(serverPath) || !fs.existsSync(sitemapPath)) {
    return {
      checkedRules: 0,
      sitemapRoutesChecked: 0,
      internalLinksChecked: 0,
      errors: ["Build artifacts missing (dist/server/server.js or public/sitemap.xml). Run npm run build first."],
    };
  }

  const mod = await import(pathToFileURL(serverPath).href);
  const srv: ServerLike = mod.default;

  // 1. Single-hop HTTP->HTTPS, www->apex, trailing-slash, and tracking-param normalization tests
  const normalizationCases: Array<{
    label: string;
    url: string;
    headers?: Record<string, string>;
    expectedTarget: string;
    expectedFinalStatus: number;
  }> = [
    {
      label: "HTTP apex root -> HTTPS apex root",
      url: "http://bg.tools/",
      expectedTarget: "https://bg.tools/",
      expectedFinalStatus: 200,
    },
    {
      label: "HTTP www root -> HTTPS apex root (1 hop)",
      url: "http://www.bg.tools/",
      expectedTarget: "https://bg.tools/",
      expectedFinalStatus: 200,
    },
    {
      label: "HTTPS www root -> HTTPS apex root (1 hop)",
      url: "https://www.bg.tools/",
      expectedTarget: "https://bg.tools/",
      expectedFinalStatus: 200,
    },
    {
      label: "HTTP apex path -> HTTPS apex path (1 hop)",
      url: "http://bg.tools/pricing",
      expectedTarget: "https://bg.tools/pricing",
      expectedFinalStatus: 200,
    },
    {
      label: "HTTP www + trailing slash -> HTTPS apex no slash (1 hop)",
      url: "http://www.bg.tools/pricing/",
      expectedTarget: "https://bg.tools/pricing",
      expectedFinalStatus: 200,
    },
    {
      label: "HTTPS www + trailing slash on tool -> HTTPS apex no slash (1 hop)",
      url: "https://www.bg.tools/tools/remove-background/",
      expectedTarget: "https://bg.tools/tools/remove-background",
      expectedFinalStatus: 200,
    },
    {
      label: "HTTPS apex trailing slash on tool -> no slash (1 hop)",
      url: "https://bg.tools/tools/remove-background/",
      expectedTarget: "https://bg.tools/tools/remove-background",
      expectedFinalStatus: 200,
    },
    {
      label: "HTTPS apex multiple trailing slashes -> no slash (1 hop)",
      url: "https://bg.tools/tools/remove-background///",
      expectedTarget: "https://bg.tools/tools/remove-background",
      expectedFinalStatus: 200,
    },
    {
      label: "HTTPS apex trailing slash on guide -> no slash (1 hop)",
      url: "https://bg.tools/news/remove-background/",
      expectedTarget: "https://bg.tools/news/remove-background",
      expectedFinalStatus: 200,
    },
    {
      label: "HTTPS apex trailing slash on /faq/ -> /faq (1 hop)",
      url: "https://bg.tools/faq/",
      expectedTarget: "https://bg.tools/faq",
      expectedFinalStatus: 200,
    },
    {
      label: "HTTPS double root slash // -> / (1 hop)",
      url: "https://bg.tools//",
      expectedTarget: "https://bg.tools/",
      expectedFinalStatus: 200,
    },
    {
      label: "HTTP www + trailing slash + utm_source -> clean HTTPS apex (1 hop)",
      url: "http://www.bg.tools/tools/remove-background/?utm_source=test",
      expectedTarget: "https://bg.tools/tools/remove-background",
      expectedFinalStatus: 200,
    },
    {
      label: "Proxied X-Forwarded-Proto http + X-Forwarded-Host www -> HTTPS apex (1 hop)",
      url: "http://127.0.0.1:3000/tools/merge-pdf/",
      headers: {
        "x-forwarded-proto": "http",
        "x-forwarded-host": "www.bg.tools",
      },
      expectedTarget: "https://bg.tools/tools/merge-pdf",
      expectedFinalStatus: 200,
    },
    {
      label: "Unknown URL trailing slash -> 1 hop to 404",
      url: "https://bg.tools/does-not-exist-redirect-test/",
      expectedTarget: "https://bg.tools/does-not-exist-redirect-test",
      expectedFinalStatus: 404,
    },
    {
      label: "Legacy /auth/ -> /login (1 hop)",
      url: "https://bg.tools/auth/",
      expectedTarget: "https://bg.tools/login",
      expectedFinalStatus: 200,
    },
    {
      label: "Legacy /tools/remove-bg/ -> /tools/remove-background (1 hop)",
      url: "https://bg.tools/tools/remove-bg/",
      expectedTarget: "https://bg.tools/tools/remove-background",
      expectedFinalStatus: 200,
    },
    {
      label: "Merged /tools/publisher-to-pdf -> /tools/pub-to-pdf (1 hop)",
      url: "https://bg.tools/tools/publisher-to-pdf",
      expectedTarget: "https://bg.tools/tools/pub-to-pdf",
      expectedFinalStatus: 200,
    },
    {
      label: "Merged /tools/publisher-to-pdf/ -> /tools/pub-to-pdf (1 hop)",
      url: "https://bg.tools/tools/publisher-to-pdf/",
      expectedTarget: "https://bg.tools/tools/pub-to-pdf",
      expectedFinalStatus: 200,
    },
    {
      label: "Merged www /tools/publisher-to-pdf -> https apex /tools/pub-to-pdf (1 hop)",
      url: "https://www.bg.tools/tools/publisher-to-pdf",
      expectedTarget: "https://bg.tools/tools/pub-to-pdf",
      expectedFinalStatus: 200,
    },
    {
      label: "Merged /news/publisher-to-pdf -> /news/pub-to-pdf (1 hop)",
      url: "https://bg.tools/news/publisher-to-pdf",
      expectedTarget: "https://bg.tools/news/pub-to-pdf",
      expectedFinalStatus: 200,
    },
    {
      label: "HTTP www path + query preserved -> HTTPS apex (1 hop)",
      url: "http://www.bg.tools/pricing?plan=pro",
      expectedTarget: "https://bg.tools/pricing?plan=pro",
      expectedFinalStatus: 200,
    },
    {
      label: "HTTPS www tool path + query preserved -> HTTPS apex (1 hop)",
      url: "https://www.bg.tools/tools/remove-background?mode=hd",
      expectedTarget: "https://bg.tools/tools/remove-background?mode=hd",
      expectedFinalStatus: 200,
    },
    {
      label: "HTTPS www /login?redirect=... preserved -> HTTPS apex (1 hop)",
      url: "https://www.bg.tools/login?redirect=%2Faccount",
      expectedTarget: "https://bg.tools/login?redirect=%2Faccount",
      expectedFinalStatus: 200,
    },
    {
      label: "Alias /tools/create-electronic-invoice -> /tools/pdf-invoice-to-einvoice (1 hop)",
      url: "https://bg.tools/tools/create-electronic-invoice",
      expectedTarget: "https://bg.tools/tools/pdf-invoice-to-einvoice",
      expectedFinalStatus: 200,
    },
    {
      label: "Hub 301 /image-tools -> /tools/image (1 hop)",
      url: "https://bg.tools/image-tools",
      expectedTarget: "https://bg.tools/tools/image",
      expectedFinalStatus: 200,
    },
    {
      label: "Hub 301 /pdf-tools -> /tools/pdf (1 hop)",
      url: "https://bg.tools/pdf-tools",
      expectedTarget: "https://bg.tools/tools/pdf",
      expectedFinalStatus: 200,
    },
    {
      label: "Legacy /use-cases/white-background -> /remove-background/white-background (1 hop)",
      url: "https://bg.tools/use-cases/white-background",
      expectedTarget: "https://bg.tools/remove-background/white-background",
      expectedFinalStatus: 200,
    },
    {
      label: "Legacy /use-cases/product-photos -> /remove-background/product-photos (1 hop)",
      url: "https://bg.tools/use-cases/product-photos",
      expectedTarget: "https://bg.tools/remove-background/product-photos",
      expectedFinalStatus: 200,
    },
    {
      label: "Legacy /use-cases/profile-photos -> /remove-background/profile-photos (1 hop)",
      url: "https://bg.tools/use-cases/profile-photos",
      expectedTarget: "https://bg.tools/remove-background/profile-photos",
      expectedFinalStatus: 200,
    },
    {
      label: "Non-Latin-1 www + trailing slash /%E2%80%9Dtest/ -> 1-hop 301 ASCII Location -> 404",
      url: "https://www.bg.tools/%E2%80%9Dtest/",
      expectedTarget: "https://bg.tools/%E2%80%9Dtest",
      expectedFinalStatus: 404,
    },
    {
      label: "Non-Latin-1 apex trailing slash /tools/merge-pdf/%E2%80%9D/ -> 1-hop 301 ASCII Location -> 404",
      url: "https://bg.tools/tools/merge-pdf/%E2%80%9D/",
      expectedTarget: "https://bg.tools/tools/merge-pdf/%E2%80%9D",
      expectedFinalStatus: 404,
    },
    {
      label: "Non-Latin-1 www query /login?redirect=%2F%E2%80%9Dtest -> 1-hop 301 ASCII Location -> 200",
      url: "https://www.bg.tools/login?redirect=%2F%E2%80%9Dtest",
      expectedTarget: "https://bg.tools/login?redirect=%2F%E2%80%9Dtest",
      expectedFinalStatus: 200,
    },
  ];

  for (const tc of normalizationCases) {
    const result = await followRedirects(srv, tc.url, tc.headers);
    if (result.hops.length !== 1) {
      errors.push(`[${tc.label}] expected exactly 1 redirect hop, got ${result.hops.length}: ${JSON.stringify(result.hops)}`);
      continue;
    }
    if (result.hops[0]!.status !== 301) {
      errors.push(`[${tc.label}] expected 301 status, got ${result.hops[0]!.status}`);
    }
    const rawLoc = result.hops[0]!.location || "";
    if (/[^\x00-\x7F]/.test(rawLoc)) {
      errors.push(`[${tc.label}] Location header contains non-ASCII character(s): "${rawLoc}"`);
    }
    if (result.finalUrl !== tc.expectedTarget) {
      errors.push(`[${tc.label}] expected target "${tc.expectedTarget}", got "${result.finalUrl}"`);
    }
    if (result.finalStatus !== tc.expectedFinalStatus) {
      errors.push(`[${tc.label}] expected final status ${tc.expectedFinalStatus}, got ${result.finalStatus}`);
    }
  }

  // ============================================================================
  // 1.5 Deploy A vs Deploy B Gating Test (DISABLE_PAGE_301S=true vs false)
  // Proves EXACTLY which redirects are gated until Deploy B and which are always ON.
  // ============================================================================
  const prevDisableFlag = process.env["DISABLE_PAGE_301S"];
  try {
    process.env["DISABLE_PAGE_301S"] = "true";

    // Must stay 200 under Deploy A (gated until Deploy B)
    for (const gatedPath of [
      "/image-tools",
      "/pdf-tools",
      "/use-cases/white-background",
      "/use-cases/product-photos",
      "/use-cases/profile-photos",
    ]) {
      const r = await followRedirects(srv, `https://bg.tools${gatedPath}`);
      if (r.hops.length !== 0 || r.finalStatus !== 200) {
        errors.push(`[Deploy A gate] ${gatedPath} expected 200 (0 hops) when DISABLE_PAGE_301S=true, got ${r.hops.length} hops, final ${r.finalStatus}`);
      }
    }

    // Must ALWAYS 301 in 1 hop even under Deploy A (never gated)
    for (const alwaysOn of [
      { from: "https://www.bg.tools/", to: "https://bg.tools/" },
      { from: "https://bg.tools/auth", to: "https://bg.tools/login" },
      { from: "https://bg.tools/tools/publisher-to-pdf", to: "https://bg.tools/tools/pub-to-pdf" },
      { from: "https://bg.tools/tools/create-electronic-invoice", to: "https://bg.tools/tools/pdf-invoice-to-einvoice" },
    ]) {
      const r = await followRedirects(srv, alwaysOn.from);
      if (r.hops.length !== 1 || r.hops[0]!.status !== 301 || r.finalUrl !== alwaysOn.to) {
        errors.push(`[Deploy A always-on] ${alwaysOn.from} expected 1-hop 301 -> ${alwaysOn.to}, got ${r.hops.length} hops -> ${r.finalUrl}`);
      }
    }
  } finally {
    if (prevDisableFlag === undefined) delete process.env["DISABLE_PAGE_301S"];
    else process.env["DISABLE_PAGE_301S"] = prevDisableFlag;
  }

  // 2. Confirm unknown URLs (including non-Latin-1 percent-encoded curly quotes) return direct 404 (0 hops, never 500)
  for (const notFoundUrl of [
    "https://bg.tools/does-not-exist-redirect-test",
    "https://bg.tools/%E2%80%9Dtest",
    "https://bg.tools/tools/merge-pdf/%E2%80%9D",
  ]) {
    const notFoundRes = await followRedirects(srv, notFoundUrl);
    if (notFoundRes.hops.length !== 0 || notFoundRes.finalStatus !== 404) {
      errors.push(`[404 check] ${notFoundUrl} expected direct 404 (0 hops), got ${notFoundRes.hops.length} hops, status ${notFoundRes.finalStatus}`);
    }
  }

  // 3. Confirm ALL 12 twin-pair URLs + merged pub-to-pdf + all 5 new category hubs return direct 200 (NO unintended redirects)
  for (const p of [
    ...TWIN_PAIR_URLS,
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
  ]) {
    const res = await followRedirects(srv, `https://bg.tools${p}`);
    if (res.hops.length !== 0 || res.finalStatus !== 200) {
      errors.push(`[no-redirect guard] ${p} expected direct 200 (0 hops), got ${res.hops.length} hops, final ${res.finalStatus}`);
    }
  }

  // 4. Whole-site sitemap & internal-link redirect-chain crawl
  const { urls } = readAllSitemapUrls(sitemapPath);
  const internalTargets = new Set<string>();

  for (const fullUrl of urls) {
    const res = await srv.fetch(new Request(fullUrl), {}, {});
    if (res.status !== 200) {
      errors.push(`[sitemap direct 200] ${fullUrl} returned ${res.status} (location: ${res.headers.get("location") || "none"})`);
      continue;
    }
    const html = await res.text();
    const noScripts = html.replace(/<script\b[\s\S]*?<\/script>/gi, "");
    for (const m of noScripts.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/gi)) {
      const href = m[1]!;
      if (!href.startsWith("/") || href.startsWith("//")) continue;
      if (href.startsWith("/api/v1/")) continue;
      const cleanPath = href.split("#")[0]!;
      if (!cleanPath) continue;
      if (/\.(png|jpg|jpeg|webp|avif|svg|ico|xml|txt|json|pdf|zip)$/i.test(cleanPath)) continue;
      internalTargets.add(cleanPath);
    }
  }

  for (const target of internalTargets) {
    const res = await followRedirects(srv, `https://bg.tools${target}`);
    if (res.hops.length > 0) {
      errors.push(
        `[internal-link redirect] href="${target}" triggered ${res.hops.length} redirect hop(s) -> ${res.finalUrl} (${res.finalStatus})`,
      );
    } else if (res.finalStatus !== 200) {
      errors.push(`[internal-link status] href="${target}" returned HTTP ${res.finalStatus}`);
    }
  }

  return {
    checkedRules: normalizationCases.length + 1 + TWIN_PAIR_URLS.length + 2,
    sitemapRoutesChecked: urls.length,
    internalLinksChecked: internalTargets.size,
    errors,
  };
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  runRedirectTest()
    .then(({ checkedRules, sitemapRoutesChecked, internalLinksChecked, errors }) => {
      if (errors.length > 0) {
        console.error(`[redirect test] FAILED with ${errors.length} error(s):`);
        for (const err of errors.slice(0, 30)) {
          console.error(`  - ${err}`);
        }
        process.exit(1);
      }
      console.log(
        `[redirect test] PASSED — ${checkedRules} redirect/guard rules verified (all 1-hop 301), ${sitemapRoutesChecked} sitemap URLs direct 200, ${internalLinksChecked} unique internal link targets crawled with 0 chains and 0 broken links.`,
      );
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
