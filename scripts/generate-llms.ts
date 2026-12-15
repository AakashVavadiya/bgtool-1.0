import fs from "node:fs";
import path from "node:path";
import { tools } from "../src/lib/tools";
import { PRIORITY_TOOL_SLUGS } from "../src/lib/tool-metadata";
import { COMPANY_CONFIG } from "../src/lib/company-config";

const SITE_URL = COMPANY_CONFIG.url.replace(/\/+$/, "");

const CORE_LINKS: Array<{ label: string; path: string; note: string }> = [
  { label: "Home", path: "/", note: "AI background remover and online image and PDF toolkit overview." },
  { label: "All Tools", path: "/tools", note: "Complete directory of 123 image, PDF, and utility tools." },
  { label: "Image Tools", path: "/image-tools", note: "Browser and AI image editors, converters, resizers, and compressors." },
  { label: "PDF Tools", path: "/pdf-tools", note: "Browser-based PDF merging, splitting, signing, protection, and conversion tools." },
  { label: "Pricing", path: "/pricing", note: "Free daily Bronze Tokens, monthly Silver Token plans (Lite, Medium, Pro), and permanent Gold Token packs from ₹199." },
  { label: "FAQ", path: "/faq", note: "Answers about free guest limits, daily Bronze Tokens, plans, privacy, and refunds." },
  { label: "AI Models", path: "/models", note: "Overview of bg.tools processing engines and segmentation workflows." },
  { label: "Developer API", path: "/api", note: "REST API overview, per-call credit pricing, and default rate limits." },
  { label: "API Documentation", path: "/docs/api", note: "Authentication, cURL examples, endpoints, headers, and error codes for /api/v1/." },
  { label: "Guides", path: "/news", note: "Step-by-step guides covering image and PDF workflows." },
  { label: "About", path: "/about", note: "Verified team, contact, and processing overview for bg.tools." },
  { label: "Privacy Policy", path: "/privacy", note: "How browser tools, temporary server RAM AI processing, analytics, and payments work." },
  { label: "Terms of Service", path: "/terms", note: "Usage terms and official refund policy." },
  { label: "Contact", path: "/contact", note: "Support contact details for bg.tools." },
];

function generateLlmsTxt(): string {
  const toolBySlug = new Map(tools.map((t) => [t.slug, t]));

  const lines: string[] = [
    `# ${COMPANY_CONFIG.brandName}`,
    "",
    "> Online AI background remover and 120+ browser image and PDF tools with full-resolution transparent PNG exports, 5 free guest uses/day, and 10 daily Bronze Tokens with a free account.",
    "",
    "## Core Pages",
    "",
    ...CORE_LINKS.map((item) => `- [${item.label}](${SITE_URL}${item.path}): ${item.note}`),
    "",
    "## Priority Tools",
    "",
  ];

  for (const slug of PRIORITY_TOOL_SLUGS) {
    const tool = toolBySlug.get(slug);
    if (!tool) continue;
    const desc = (tool.blurb || tool.metaDescription || "").replace(/\s+/g, " ").trim();
    lines.push(`- [${tool.name}](${SITE_URL}/tools/${tool.slug}): ${desc}`);
  }

  lines.push("");
  return lines.join("\n");
}

function main() {
  const outPath = path.resolve(process.cwd(), "public", "llms.txt");
  const content = generateLlmsTxt();
  fs.writeFileSync(outPath, content, "utf-8");
  console.log(`Generated public/llms.txt (${CORE_LINKS.length} core pages, ${PRIORITY_TOOL_SLUGS.length} priority tools).`);
}

main();
