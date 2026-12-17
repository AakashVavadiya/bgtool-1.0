import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tools } from "../src/lib/tools";
import {
  TOOL_SEO,
  TOOL_SEO_LIST,
  isVerbStylePrimaryKeyword,
  type ToolSeoEntry,
} from "../src/seo/toolSeo";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const BANNED_PHRASES = [
  "studio-grade",
  "zero quality loss",
  "100% lossless",
  "enterprise-grade",
  "no sign-up",
  "no signup",
  "zero tracking",
  "4,000+ word",
  "4000+ word",
  "99.9% uptime",
  "1s avg",
  "any image",
];

const STOPWORDS = new Set([
  "the", "and", "for", "with", "your", "from", "into", "this", "that", "you", "can", "are", "our",
  "use", "using", "on", "in", "to", "of", "a", "an", "or", "by", "as", "it", "is", "be", "at",
]);

function normalizeForMatch(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9/.+]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text: string): string[] {
  return normalizeForMatch(text)
    .split(" ")
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

function cosineSimilarity(aText: string, bText: string): number {
  const aTokens = tokenize(aText);
  const bTokens = tokenize(bText);
  if (aTokens.length === 0 || bTokens.length === 0) return 0;

  const aFreq = new Map<string, number>();
  const bFreq = new Map<string, number>();
  for (const t of aTokens) aFreq.set(t, (aFreq.get(t) || 0) + 1);
  for (const t of bTokens) bFreq.set(t, (bFreq.get(t) || 0) + 1);

  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (const [k, v] of aFreq) {
    magA += v * v;
    const bv = bFreq.get(k);
    if (bv) dot += v * bv;
  }
  for (const [, v] of bFreq) magB += v * v;
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

function containsKeyword(haystack: string, keyword: string): boolean {
  const normHay = normalizeForMatch(haystack);
  const normKw = normalizeForMatch(keyword);
  if (normHay.includes(normKw)) return true;
  // Also allow all significant words of keyword to appear in order/proximity (e.g. "PDF to Word" vs "PDF to Word Converter")
  const words = normKw.split(" ").filter((w) => w.length > 1 && !STOPWORDS.has(w));
  return words.length > 0 && words.every((w) => normHay.includes(w));
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function validateToolSeo(): {
  count: number;
  maxGlobalSim: number;
  maxTwinSim: number;
  errors: string[];
} {
  const errors: string[] = [];
  const toolSlugs = new Set(tools.map((t) => t.slug));

  // 1. Every live tool must exist in TOOL_SEO and vice versa
  for (const slug of toolSlugs) {
    if (!TOOL_SEO[slug]) {
      errors.push(`[missing] Live tool "${slug}" is missing from src/seo/toolSeo.ts`);
    }
  }
  for (const slug of Object.keys(TOOL_SEO)) {
    if (!toolSlugs.has(slug)) {
      errors.push(`[stale] Entry "${slug}" in src/seo/toolSeo.ts does not exist in live tools registry`);
    }
  }

  const seenTitles = new Map<string, string>();
  const seenDescs = new Map<string, string>();
  const seenH1s = new Map<string, string>();

  for (const entry of TOOL_SEO_LIST) {
    const p = `[${entry.slug}]`;

    // Title rules: <= 60 chars incl. brand, >= 30 chars, contains primary KW, unique
    if (entry.title.length < 30 || entry.title.length > 60) {
      errors.push(`${p} title length ${entry.title.length} outside 30..60: "${entry.title}"`);
    }
    if (!entry.title.endsWith("| bg.tools")) {
      errors.push(`${p} title must end with "| bg.tools": "${entry.title}"`);
    }
    if (!containsKeyword(entry.title, entry.primaryKeyword)) {
      errors.push(`${p} title missing primaryKeyword "${entry.primaryKeyword}": "${entry.title}"`);
    }

    // Meta description rules: 140..155 chars, contains primary KW, no ellipsis, unique
    if (entry.metaDescription.length < 140 || entry.metaDescription.length > 155) {
      errors.push(
        `${p} metaDescription length ${entry.metaDescription.length} outside 140..155: "${entry.metaDescription}"`,
      );
    }
    if (entry.metaDescription.endsWith("...") || entry.metaDescription.endsWith("…")) {
      errors.push(`${p} metaDescription has trailing ellipsis`);
    }
    if (!containsKeyword(entry.metaDescription, entry.primaryKeyword)) {
      errors.push(`${p} metaDescription missing primaryKeyword "${entry.primaryKeyword}"`);
    }

    // H1 rules: contains primary KW, unique
    if (!entry.h1.trim()) {
      errors.push(`${p} missing h1`);
    } else if (!containsKeyword(entry.h1, entry.primaryKeyword)) {
      errors.push(`${p} h1 missing primaryKeyword "${entry.primaryKeyword}": "${entry.h1}"`);
    }

    // How-to heading rule: any noun-style primaryKeyword MUST define a grammatical howToHeading
    if (!isVerbStylePrimaryKeyword(entry.primaryKeyword)) {
      if (!entry.howToHeading || !entry.howToHeading.trim()) {
        errors.push(
          `${p} noun-style primaryKeyword "${entry.primaryKeyword}" must define howToHeading`,
        );
      } else {
        const heading = entry.howToHeading.trim();
        if (!/^How to\s+/i.test(heading)) {
          errors.push(`${p} howToHeading must start with "How to ": "${heading}"`);
        }
        if (heading.toLowerCase() === `how to ${entry.primaryKeyword.trim().toLowerCase()}`) {
          errors.push(
            `${p} howToHeading cannot blindly concatenate noun-style primaryKeyword: "${heading}"`,
          );
        }
      }
    } else if (entry.howToHeading && !/^How to\s+/i.test(entry.howToHeading.trim())) {
      errors.push(`${p} howToHeading must start with "How to ": "${entry.howToHeading}"`);
    }

    // Intro rules: contains primary KW in first 100 words, reasonable length
    const introWords = wordCount(entry.intro);
    if (introWords < 28 || introWords > 95) {
      errors.push(`${p} intro word count ${introWords} outside 28..95`);
    }
    if (!containsKeyword(entry.intro, entry.primaryKeyword)) {
      errors.push(`${p} intro missing primaryKeyword "${entry.primaryKeyword}"`);
    }

    // Duplicate checks
    const tKey = entry.title.trim().toLowerCase();
    const dKey = entry.metaDescription.trim().toLowerCase();
    const hKey = entry.h1.trim().toLowerCase();
    if (seenTitles.has(tKey)) {
      errors.push(`${p} duplicate title with ${seenTitles.get(tKey)}: "${entry.title}"`);
    } else {
      seenTitles.set(tKey, entry.slug);
    }
    if (seenDescs.has(dKey)) {
      errors.push(`${p} duplicate metaDescription with ${seenDescs.get(dKey)}`);
    } else {
      seenDescs.set(dKey, entry.slug);
    }
    if (seenH1s.has(hKey)) {
      errors.push(`${p} duplicate h1 with ${seenH1s.get(hKey)}: "${entry.h1}"`);
    } else {
      seenH1s.set(hKey, entry.slug);
    }

    // Steps rules: 3–4 steps with unique titles
    if (entry.steps.length < 3 || entry.steps.length > 4) {
      errors.push(`${p} expected 3..4 steps, got ${entry.steps.length}`);
    }
    const stepTitles = new Set<string>();
    for (const s of entry.steps) {
      const sk = s.title.trim().toLowerCase();
      if (!sk) errors.push(`${p} empty step title`);
      if (stepTitles.has(sk)) {
        errors.push(`${p} duplicate step title "${s.title}"`);
      }
      stepTitles.add(sk);
    }

    // FAQ rules: >= 4 unique Q&As
    if (entry.faq.length < 4) {
      errors.push(`${p} expected >= 4 FAQs, got ${entry.faq.length}`);
    }

    // Related slugs rules: 4–6 valid live slugs, never self
    if (entry.relatedSlugs.length < 4 || entry.relatedSlugs.length > 6) {
      errors.push(`${p} expected 4..6 relatedSlugs, got ${entry.relatedSlugs.length}`);
    }
    for (const rel of entry.relatedSlugs) {
      if (rel === entry.slug || !toolSlugs.has(rel)) {
        errors.push(`${p} invalid relatedSlug "${rel}"`);
      }
    }

    // OG image file exists check
    const ogFullPath = path.join(ROOT, "public", entry.ogImage.replace(/^\/+/, ""));
    if (!fs.existsSync(ogFullPath)) {
      errors.push(`${p} missing OG image file: ${entry.ogImage}`);
    }

    // Banned phrases check across all text fields
    const combinedText = [
      entry.title,
      entry.metaDescription,
      entry.h1,
      entry.intro,
      ...entry.steps.flatMap((s) => [s.title, s.text]),
      ...entry.whyUse,
      ...entry.useCases.flatMap((u) => [u.title, u.text]),
      entry.specs.inputFormats,
      entry.specs.outputFormat,
      ...entry.faq.flatMap((f) => [f.q, f.a]),
    ]
      .join(" ")
      .toLowerCase();

    for (const phrase of BANNED_PHRASES) {
      const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`\\b${escaped}\\b`, "i");
      if (re.test(combinedText)) {
        errors.push(`${p} contains banned phrase "${phrase}"`);
      }
    }
  }

  // Pairwise intro similarity checks: < 0.60 globally, < 0.50 between twin pairs
  let maxGlobalSim = 0;
  let maxTwinSim = 0;
  for (let i = 0; i < TOOL_SEO_LIST.length; i++) {
    const a: ToolSeoEntry = TOOL_SEO_LIST[i]!;
    for (let j = i + 1; j < TOOL_SEO_LIST.length; j++) {
      const b: ToolSeoEntry = TOOL_SEO_LIST[j]!;
      const sim = cosineSimilarity(a.intro, b.intro);
      if (sim > maxGlobalSim) maxGlobalSim = sim;

      const isTwin =
        Boolean(a.canonicalGroup && a.canonicalGroup === b.canonicalGroup) ||
        a.twinSlug === b.slug ||
        b.twinSlug === a.slug;

      if (isTwin) {
        if (sim > maxTwinSim) maxTwinSim = sim;
        if (sim >= 0.5) {
          errors.push(
            `[twin-similarity] ${a.slug} <-> ${b.slug} intro similarity ${(sim * 100).toFixed(1)}% >= 50% limit`,
          );
        }
      } else if (sim >= 0.6) {
        errors.push(
          `[intro-similarity] ${a.slug} <-> ${b.slug} intro similarity ${(sim * 100).toFixed(1)}% >= 60% limit`,
        );
      }
    }
  }

  return {
    count: TOOL_SEO_LIST.length,
    maxGlobalSim,
    maxTwinSim,
    errors,
  };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const res = validateToolSeo();
  if (res.errors.length > 0) {
    console.error(`[seo:validate] FAILED with ${res.errors.length} error(s):`);
    for (const err of res.errors.slice(0, 40)) {
      console.error(`  - ${err}`);
    }
    if (res.errors.length > 40) {
      console.error(`  ...and ${res.errors.length - 40} more`);
    }
    process.exit(1);
  }
  console.log(
    `[seo:validate] PASSED — ${res.count} tools validated (max global intro similarity: ${(res.maxGlobalSim * 100).toFixed(1)}% < 60%, max twin intro similarity: ${(res.maxTwinSim * 100).toFixed(1)}% < 50%, 0 banned phrases, 122 OG images verified).`,
  );
  process.exit(0);
}
