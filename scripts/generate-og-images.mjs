import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const require = createRequire(import.meta.url);

// Resolve sharp from local node_modules or npx cache
function loadSharp() {
  try {
    return require("sharp");
  } catch {
    const cachedSharp =
      "C:/Users/com/AppData/Local/npm-cache/_npx/76dc10efc80ca823/node_modules/sharp";
    if (fs.existsSync(cachedSharp)) {
      return require(cachedSharp);
    }
    return null;
  }
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapLines(text, maxCharsPerLine = 26, maxLines = 2) {
  const words = text.trim().split(/\s+/);
  const lines = [];
  let current = "";
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  // Append any remaining words cleanly if still room
  return lines;
}

const SERVER_SLUGS = new Set(["remove-background", "blur-face"]);
const HYBRID_SLUGS = new Set(["remove-watermark", "image-to-text-ocr"]);

function parseCatalogTools(rootDir) {
  const catalogDir = path.join(rootDir, "src", "lib", "tools-catalog");
  const files = [
    "image-and-ai-tools.ts",
    "pdf-core-tools.ts",
    "pdf-layout-tools.ts",
    "pdf-conversion-tools.ts",
  ];
  const items = [];
  for (const fname of files) {
    const full = path.join(catalogDir, fname);
    if (!fs.existsSync(full)) continue;
    const src = fs.readFileSync(full, "utf-8");
    // Match each top-level tool block by slug
    const slugMatches = [...src.matchAll(/\bslug\s*:\s*["']([^"']+)["']/g)];
    for (let i = 0; i < slugMatches.length; i++) {
      const start = slugMatches[i].index;
      const end = i + 1 < slugMatches.length ? slugMatches[i + 1].index : src.length;
      const slice = src.slice(start, end);
      const slug = slugMatches[i][1];
      const name = slice.match(/\bname\s*:\s*["']([^"']+)["']/)?.[1] || slug;
      const category = slice.match(/\bcategory\s*:\s*["']([^"']+)["']/)?.[1] || "Online Tool";
      let accepts = slice.match(/\baccepts\s*:\s*["']([^"']+)["']/)?.[1] || "Files";
      const outputs = slice.match(/\boutputs\s*:\s*["']([^"']+)["']/)?.[1] || "Download";
      if (/^any image$/i.test(accepts.trim())) accepts = "PNG, JPG, WebP";
      if (slug === "docx-to-pdf") accepts = ".docx only";
      if (slug === "xlsx-to-pdf") accepts = ".xlsx only";
      if (slug === "pptx-to-pdf") accepts = ".pptx only";
      items.push({ slug, name, category, accepts, outputs });
    }
  }
  return items;
}

function buildOgSvg(tool) {
  const accent = tool.category === "PDF Tools" ? "#e11d48" : "#ff5500";
  const processingBadge = SERVER_SLUGS.has(tool.slug)
    ? "Temporary RAM AI · Zero File Storage"
    : HYBRID_SLUGS.has(tool.slug)
      ? "Browser-First + Optional RAM Assist"
      : "Runs Locally in Your Browser";

  const titleLines = wrapLines(tool.name.replace(/\.\.\.$/, ""), 22, 2);
  const titleFontSize = titleLines.length > 1 || tool.name.length > 18 ? 64 : 74;
  const titleYStart = titleLines.length > 1 ? 265 : 295;

  const titleSvg = titleLines
    .map(
      (line, idx) =>
        `<text x="80" y="${titleYStart + idx * (titleFontSize + 14)}" font-family="system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif" font-size="${titleFontSize}" font-weight="800" fill="#111114" letter-spacing="-1.5">${escapeXml(line)}${idx === titleLines.length - 1 ? `<tspan fill="${accent}">.</tspan>` : ""}</text>`,
    )
    .join("\n");

  const flowText = `${tool.accepts}  ->  ${tool.outputs}`.slice(0, 62);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fafaf8"/>
      <stop offset="100%" stop-color="#f2f1ed"/>
    </linearGradient>
    <radialGradient id="glow" cx="88%" cy="18%" r="48%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#bgGrad)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>

  <!-- Subtle architectural grid lines -->
  <line x1="0" y1="120" x2="1200" y2="120" stroke="#e4e3de" stroke-width="1"/>
  <line x1="0" y1="530" x2="1200" y2="530" stroke="#e4e3de" stroke-width="1"/>

  <!-- Top Bar: Brand + Category Pill -->
  <text x="80" y="78" font-family="system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif" font-size="40" font-weight="800" fill="#111114" letter-spacing="-1">bg<tspan fill="#ff5500">.</tspan><tspan font-size="22" font-weight="600" fill="#6b7280" letter-spacing="0">tools</tspan></text>

  <rect x="860" y="42" width="260" height="44" rx="22" fill="#ffffff" stroke="#dfded8" stroke-width="1.5"/>
  <text x="990" y="70" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif" font-size="17" font-weight="700" fill="#374151">${escapeXml(tool.category)}</text>

  <!-- Main Tool Title -->
  ${titleSvg}

  <!-- Input -> Output Pill -->
  <rect x="80" y="405" width="760" height="56" rx="14" fill="#ffffff" stroke="#dfded8" stroke-width="1.5"/>
  <text x="108" y="440" font-family="ui-monospace, SFMono-Regular, Consolas, monospace" font-size="20" font-weight="700" fill="#1f2937">${escapeXml(flowText)}</text>

  <!-- Processing Privacy Pill -->
  <circle cx="96" cy="492" r="6" fill="#10b981"/>
  <text x="114" y="499" font-family="system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif" font-size="20" font-weight="600" fill="#4b5563">${escapeXml(processingBadge)}</text>

  <!-- Right Accent Card -->
  <rect x="910" y="185" width="210" height="275" rx="28" fill="#111114"/>
  <text x="1015" y="295" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif" font-size="68" font-weight="900" fill="#ffffff" letter-spacing="-2">bg<tspan fill="${accent}">.</tspan></text>
  <text x="1015" y="346" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Consolas, monospace" font-size="16" font-weight="700" fill="#a1a1aa">FREE ONLINE</text>
  <rect x="945" y="378" width="140" height="38" rx="19" fill="${accent}"/>
  <text x="1015" y="403" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif" font-size="16" font-weight="800" fill="#ffffff">Open Tool →</text>

  <!-- Footer Strip -->
  <text x="80" y="588" font-family="ui-monospace, SFMono-Regular, Consolas, monospace" font-size="20" font-weight="600" fill="#52525b">https://bg.tools/tools/${escapeXml(tool.slug)}</text>
  <text x="1120" y="588" text-anchor="end" font-family="system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif" font-size="18" font-weight="600" fill="#71717a">No Watermark · Up to 6000px</text>
</svg>`;
}

async function main() {
  const force = process.argv.includes("--force");
  const sharp = loadSharp();
  const outDir = path.join(ROOT, "public", "og", "tools");
  fs.mkdirSync(outDir, { recursive: true });

  const catalogTools = parseCatalogTools(ROOT);
  const validFilenames = new Set(catalogTools.map((t) => `${t.slug}.png`));

  // Remove stale OG images (e.g. merged publisher-to-pdf)
  let removed = 0;
  for (const existing of fs.readdirSync(outDir)) {
    if (existing.endsWith(".png") && !validFilenames.has(existing)) {
      fs.unlinkSync(path.join(outDir, existing));
      removed++;
    }
  }

  let generated = 0;
  let skipped = 0;

  for (const tool of catalogTools) {
    const outPath = path.join(outDir, `${tool.slug}.png`);
    if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 2000) {
      skipped++;
      continue;
    }
    if (!sharp) {
      throw new Error(
        "sharp module not found to render OG PNGs. Install sharp or ensure existing public/og/tools/*.png files are present.",
      );
    }
    const svg = buildOgSvg(tool);
    await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true }).toFile(outPath);
    generated++;
  }

  console.log(
    `[generate-og] Ready — ${catalogTools.length} tool OG images (1200x630 PNG) in public/og/tools/ (generated: ${generated}, cached: ${skipped}, pruned: ${removed}).`,
  );
}

main().catch((err) => {
  console.error("[generate-og] FAILED:", err);
  process.exit(1);
});
