import { tools, type Tool } from "@/lib/tools";

/**
 * Normalize text by lowercasing and converting separators into spaces.
 */
export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[_\-/\\.+:&()[\],]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Strip all non-alphanumeric characters for spaceless/compact matching.
 * e.g. "Fill out PDF" -> "filloutpdf", "PDF to Word" -> "pdftoword"
 */
export function compactSearchText(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Domain synonyms, shorthand aliases, and common spelling/typo variants.
 */
export const SEARCH_SYNONYMS: Record<string, string[]> = {
  bg: ["background", "cutout", "transparent"],
  background: ["bg", "cutout", "transparent"],
  cutout: ["background", "remove", "matting", "transparent"],
  erase: ["remove", "eraser", "watermark", "cleaner"],
  eraser: ["remove", "erase", "watermark"],
  clean: ["remove", "erase", "blur", "repair"],
  del: ["delete", "remove"],
  delete: ["remove", "delete"],
  rem: ["remove", "delete"],
  remove: ["delete", "erase", "remover"],
  remover: ["remove", "eraser", "delete"],
  upscale: ["super", "resolution", "enlarge", "enhance", "hd", "4k", "upscaler"],
  upscaler: ["upscale", "enhance", "4k", "enlarge"],
  compress: ["shrink", "reduce", "optimize", "optimise", "size", "compressor"],
  optimize: ["optimise", "compress", "web", "linearize", "reduce"],
  optimise: ["optimize", "compress", "web", "linearize", "reduce"],
  convert: ["converter", "format", "to", "transform"],
  converter: ["convert", "format", "to"],
  pdf: ["document", "pdfs"],
  pdfs: ["pdf", "document"],
  doc: ["document", "word", "docx", "info"],
  docs: ["document", "word", "docx"],
  document: ["doc", "pdf", "info"],
  word: ["docx", "doc"],
  excel: ["xlsx", "xls", "spreadsheet", "table", "csv"],
  ppt: ["powerpoint", "pptx", "slides", "presentation"],
  pptx: ["powerpoint", "ppt", "slides"],
  img: ["image", "photo", "picture"],
  imgs: ["image", "images", "photo"],
  image: ["img", "photo", "picture", "images"],
  images: ["image", "img", "photos"],
  pic: ["image", "photo", "picture"],
  photo: ["image", "picture", "portrait"],
  jpg: ["jpeg", "image"],
  jpeg: ["jpg", "image"],
  face: ["portrait", "blur", "censor", "privacy"],
  api: ["developer", "rest", "endpoints", "curl", "keys"],
  pricing: ["tokens", "cost", "plans", "bronze", "gold"],
  reduct: ["redact", "censor", "blackout", "hide"],
  redact: ["censor", "blackout", "hide", "privacy"],
  matadata: ["metadata", "exif", "properties", "info"],
  metadata: ["exif", "properties", "info", "document"],
  info: ["information", "metadata", "properties", "document"],
  information: ["info", "metadata", "properties"],
  num: ["number", "numbers"],
  nums: ["numbers", "number"],
  no: ["number", "numbers"],
  number: ["numbers", "page", "numbering"],
  numbers: ["number", "page", "numbering"],
  pg: ["page", "pages"],
  page: ["pages"],
  pages: ["page"],
  reorder: ["rearrange", "organize", "sort"],
  rearrange: ["reorder", "organize", "sort"],
  organize: ["rearrange", "reorder", "manage"],
  organise: ["organize", "rearrange", "reorder"],
  colour: ["color"],
  color: ["colour", "palette", "picker"],
  grey: ["gray", "grayscale"],
  gray: ["grey", "grayscale"],
  fill: ["form", "fillable", "sign", "out"],
  form: ["fill", "fillable", "acroform"],
  sign: ["signature", "esign", "fill"],
  signature: ["sign", "esign"],
  lock: ["protect", "encrypt", "password"],
  protect: ["lock", "encrypt", "password"],
  unlock: ["decrypt", "password", "unprotect"],
  bookmark: ["bookmarks", "outline", "toc", "index"],
  bookmarks: ["bookmark", "outline", "toc"],
  compare: ["diff", "difference", "visual"],
  ocr: ["text", "scan", "extract", "searchable"],
  merge: ["combine", "join", "concat"],
  combine: ["merge", "join"],
  join: ["merge", "combine"],
  split: ["separate", "divide", "extract", "cut"],
  watermark: ["stamp", "logo", "brand"],
  web: ["linearize", "fast", "optimize", "optimise"],
  "2": ["to"],
};

/**
 * Extra domain vocabulary words for spaceless compound splitting (e.g. "filloutpdf", "addpagenumbers").
 */
const EXTRA_VOCABULARY = [
  "pdf", "pdfs", "word", "docx", "doc", "excel", "xlsx", "xls", "csv", "ppt", "pptx", "powerpoint",
  "png", "jpg", "jpeg", "webp", "svg", "gif", "heic", "tiff", "tif", "bmp", "ico", "avif", "html", "txt", "md", "markdown", "json", "xml",
  "bg", "background", "remove", "remover", "erase", "eraser", "cutout", "transparent", "matting",
  "merge", "combine", "join", "split", "compress", "compressor", "shrink", "reduce",
  "fill", "out", "form", "forms", "fillable", "sign", "signature", "edit", "editor", "annotate", "annotation",
  "add", "page", "pages", "number", "numbers", "numbering", "size", "resize", "crop", "rotate", "flip", "mirror",
  "rearrange", "reorder", "organize", "organise", "delete", "extract", "flatten", "repair", "fix",
  "bookmark", "bookmarks", "outline", "redact", "reduct", "censor", "compare", "diff",
  "web", "optimize", "optimise", "optimizer", "linearize",
  "metadata", "matadata", "exif", "change", "document", "info", "information", "properties",
  "protect", "lock", "encrypt", "unlock", "decrypt", "password", "watermark", "stamp",
  "image", "images", "img", "photo", "photos", "pic", "picture", "face", "blur", "pixelate", "privacy",
  "upscale", "upscaler", "enhance", "super", "resolution", "4k", "hd", "sharpen", "denoise",
  "convert", "converter", "to", "from", "into", "create", "creator", "maker", "generator", "builder",
  "passport", "id", "square", "circle", "round", "rounded", "border", "shadow", "frame", "collage", "meme",
  "color", "colour", "palette", "picker", "invert", "grayscale", "greyscale", "sepia", "filter", "filters",
  "ocr", "text", "table", "invoice", "receipt", "qr", "barcode", "base64", "binary", "hex", "ascii",
  "batch", "bulk", "multi", "free", "online", "ai", "neural", "model", "ganga", "api", "developer", "guide", "pricing",
];

let cachedVocabulary: Set<string> | null = null;
let cachedMaxWordLen = 16;

function getVocabulary(): Set<string> {
  if (cachedVocabulary) return cachedVocabulary;

  const vocab = new Set<string>(EXTRA_VOCABULARY);

  for (const key of Object.keys(SEARCH_SYNONYMS)) {
    if (key.length >= 2) vocab.add(key);
    for (const syn of SEARCH_SYNONYMS[key] || []) {
      for (const w of normalizeSearchText(syn).split(" ")) {
        if (w.length >= 2) vocab.add(w);
      }
    }
  }

  for (const tool of tools) {
    const sources = [
      tool.name,
      tool.slug,
      tool.category,
      tool.tag || "",
      tool.accepts || "",
      tool.outputs || "",
      ...(tool.seo?.keywords || []),
    ];
    for (const src of sources) {
      for (const w of normalizeSearchText(src).split(" ")) {
        if (w.length >= 2 && /^[a-z0-9]+$/.test(w)) {
          vocab.add(w);
        }
      }
    }
  }

  let maxLen = 16;
  for (const w of vocab) {
    if (w.length > maxLen) maxLen = w.length;
  }
  cachedMaxWordLen = Math.min(maxLen, 22);
  cachedVocabulary = vocab;
  return vocab;
}

/**
 * Segment a spaceless compound token like "filloutpdf", "pdf2word", "removepdfmetadata",
 * "bgremover", or "addpagenumbers" into meaningful component words using DP.
 */
export function segmentSpacelessToken(rawToken: string): string[] {
  const token = compactSearchText(rawToken);
  if (!token) return [];

  // Handle "2" between letters as "to" (e.g. "pdf2word", "jpg2png", "png2pdf")
  const alpha2Match = token.match(/^([a-z]{2,})2([a-z]{2,})$/);
  if (alpha2Match) {
    const left = segmentSpacelessToken(alpha2Match[1]!);
    const right = segmentSpacelessToken(alpha2Match[2]!);
    return [...left, "to", ...right];
  }

  const vocab = getVocabulary();

  // If it's already a known dictionary word and short/simple, keep as-is
  if (vocab.has(token) || token.length < 4) {
    return [token];
  }

  const n = token.length;
  // DP: minimize cost where known words cost (1 + small penalty for very short words)
  // and unknown single characters cost heavily (only used as last resort).
  const dp: number[] = new Array(n + 1).fill(Infinity);
  const prev: number[] = new Array(n + 1).fill(-1);
  const isKnownEdge: boolean[] = new Array(n + 1).fill(false);
  dp[0] = 0;

  for (let i = 0; i < n; i++) {
    if (dp[i] === Infinity) continue;
    const maxEnd = Math.min(n, i + cachedMaxWordLen);
    for (let j = i + 2; j <= maxEnd; j++) {
      const sub = token.slice(i, j);
      if (vocab.has(sub)) {
        // Strongly prefer longer known words and fewer segments
        const lenBonus = sub.length === 2 ? 1.45 : sub.length === 3 ? 1.1 : 1.0;
        const cost = dp[i]! + lenBonus;
        if (cost < dp[j]!) {
          dp[j] = cost;
          prev[j] = i;
          isKnownEdge[j] = true;
        }
      }
    }
    // Also allow a trailing/leading unknown chunk of length >= 2 (e.g., partial typing "filloutp" -> "fill", "out", "p", or typo "reductpdf" -> "reduct", "pdf")
    for (let j = i + 1; j <= Math.min(n, i + 10); j++) {
      const sub = token.slice(i, j);
      if (vocab.has(sub)) continue;
      // Only penalize slightly less if it's a prefix of a known word at the end of the string (user still typing!)
      let isEndPrefix = false;
      if (j === n && sub.length >= 2) {
        for (const w of vocab) {
          if (w.startsWith(sub)) {
            isEndPrefix = true;
            break;
          }
        }
      }
      const unknownCost = isEndPrefix ? 2.2 : 3.5 + sub.length * 0.65;
      const cost = dp[i]! + unknownCost;
      if (cost < dp[j]!) {
        dp[j] = cost;
        prev[j] = i;
        isKnownEdge[j] = false;
      }
    }
  }

  // Reconstruct segments
  const parts: string[] = [];
  let knownChars = 0;
  let cur = n;
  while (cur > 0 && prev[cur] !== -1) {
    const start = prev[cur]!;
    const piece = token.slice(start, cur);
    parts.push(piece);
    if (isKnownEdge[cur]) knownChars += piece.length;
    cur = start;
  }
  parts.reverse();

  // Only accept the split if at least 2 parts and meaningful known-word coverage (>= 45%)
  if (parts.length >= 2 && knownChars / n >= 0.45) {
    return parts;
  }

  return [token];
}

/**
 * Bounded Damerau-Levenshtein edit distance (fast early exit).
 */
export function editDistance(a: string, b: string, maxDist = 2): number {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;

  const dp: number[][] = Array.from({ length: la + 1 }, () => new Array(lb + 1).fill(0));
  for (let i = 0; i <= la; i++) dp[i]![0] = i;
  for (let j = 0; j <= lb; j++) dp[0]![j] = j;

  for (let i = 1; i <= la; i++) {
    let rowMin = maxDist + 1;
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
        dp[i - 1]![j - 1]! + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2]![j - 2]! + 1);
      }
      dp[i]![j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
  }

  return dp[la]![lb]!;
}

function isFuzzyWordMatch(queryWord: string, targetWord: string): boolean {
  if (queryWord.length < 4 || targetWord.length < 4) return false;
  // First char match or transposition reduces false positives drastically
  const maxDist = queryWord.length >= 7 && targetWord.length >= 7 ? 2 : 1;
  return editDistance(queryWord, targetWord, maxDist) <= maxDist;
}

export interface ParsedSearchQuery {
  raw: string;
  normalized: string;
  compact: string;
  /** Primary tokens (original space-separated + segmented spaceless parts) */
  tokens: string[];
  /** Expanded synonym/alias tokens (excluding primary tokens) */
  synonymTokens: string[];
  /** Terms to highlight in UI cards */
  highlightTerms: string[];
}

export function parseSearchQuery(input: string): ParsedSearchQuery {
  const raw = input.trim().toLowerCase();
  const normalized = normalizeSearchText(raw);
  const compact = compactSearchText(raw);

  if (!normalized && !compact) {
    return {
      raw: "",
      normalized: "",
      compact: "",
      tokens: [],
      synonymTokens: [],
      highlightTerms: [],
    };
  }

  const baseTokens = normalized ? normalized.split(" ").filter(Boolean) : [];
  const tokenSet = new Set<string>();

  for (const tok of baseTokens) {
    const segmented = segmentSpacelessToken(tok);
    for (const part of segmented) {
      if (part) tokenSet.add(part);
    }
    // Keep the original token too if it wasn't split or is useful as a whole
    if (segmented.length === 1) {
      tokenSet.add(tok);
    }
  }

  const tokens = Array.from(tokenSet);

  // Build synonyms (only non-primary expansions)
  const synSet = new Set<string>();
  for (const t of tokens) {
    const syns = SEARCH_SYNONYMS[t];
    if (syns) {
      for (const s of syns) {
        if (!tokenSet.has(s)) synSet.add(s);
      }
    }
  }
  // Also check compact query directly in synonyms (e.g., "bg" or "reduct")
  if (SEARCH_SYNONYMS[compact]) {
    for (const s of SEARCH_SYNONYMS[compact]!) {
      if (!tokenSet.has(s)) synSet.add(s);
    }
  }

  const highlightTerms = Array.from(
    new Set([
      ...(raw.length >= 2 ? [raw] : []),
      ...tokens.filter((t) => t.length >= 2),
    ])
  ).sort((a, b) => b.length - a.length);

  return {
    raw,
    normalized,
    compact,
    tokens,
    synonymTokens: Array.from(synSet),
    highlightTerms,
  };
}

/**
 * Score how well a single token matches a list of words + full normalized text.
 * Returns: 3 = exact word, 2 = word prefix, 1.5 = substring, 1 = fuzzy typo match, 0 = none
 */
function matchTokenInField(token: string, words: string[], fullText: string): number {
  if (!token || !fullText) return 0;
  for (const w of words) {
    if (w === token) return 3;
  }
  if (token.length >= 2) {
    for (const w of words) {
      if (w.startsWith(token)) return 2;
    }
  }
  if (token.length >= 3 && fullText.includes(token)) {
    return 1.5;
  }
  if (token.length >= 4) {
    for (const w of words) {
      if (isFuzzyWordMatch(token, w)) return 1;
    }
  }
  return 0;
}

/**
 * Score a Tool against a parsed search query.
 * Higher score = more relevant. 0 = no match.
 */
export function scoreToolMatch(tool: Tool, parsed: ParsedSearchQuery): number {
  if (!parsed.compact) return 0;

  let score = 0;

  const nameNorm = normalizeSearchText(tool.name);
  const nameCompact = compactSearchText(tool.name);
  const nameWords = nameNorm.split(" ").filter(Boolean);

  const slugNorm = normalizeSearchText(tool.slug);
  const slugCompact = compactSearchText(tool.slug);
  const slugWords = slugNorm.split(" ").filter(Boolean);

  const tagNorm = normalizeSearchText(tool.tag || "");
  const tagWords = tagNorm ? tagNorm.split(" ").filter(Boolean) : [];

  const catNorm = normalizeSearchText(tool.category);
  const catWords = catNorm.split(" ").filter(Boolean);

  const blurbNorm = normalizeSearchText(tool.blurb);
  const blurbWords = blurbNorm.split(" ").filter(Boolean);

  const ioNorm = normalizeSearchText(`${tool.accepts || ""} ${tool.outputs || ""}`);
  const ioWords = ioNorm ? ioNorm.split(" ").filter(Boolean) : [];

  const keywordsArr = (tool.seo?.keywords || []).map((k) => normalizeSearchText(k)).filter(Boolean);
  const keywordsText = keywordsArr.join(" ");
  const keywordsWords = keywordsText ? keywordsText.split(" ").filter(Boolean) : [];
  const keywordsCompact = keywordsArr.map((k) => compactSearchText(k));

  const qCompact = parsed.compact;
  const qNorm = parsed.normalized;

  // 1. Exact & Compact (spaceless) Name / Slug / Keyword Matches
  if (nameNorm === qNorm || nameCompact === qCompact) {
    score += 420;
  } else if (slugCompact === qCompact) {
    score += 380;
  } else if (qCompact.length >= 3 && nameCompact.startsWith(qCompact)) {
    score += 270;
  } else if (qCompact.length >= 3 && nameCompact.includes(qCompact)) {
    score += 210;
  } else if (qCompact.length >= 3 && slugCompact.includes(qCompact)) {
    score += 175;
  } else if (qNorm.length >= 2 && nameNorm.includes(qNorm)) {
    score += 170;
  }

  if (qCompact.length >= 4 && keywordsCompact.some((kc) => kc === qCompact)) {
    score += 220;
  } else if (qCompact.length >= 4 && keywordsCompact.some((kc) => kc.includes(qCompact))) {
    score += 130;
  }

  // 2. Primary Token Scoring + Coverage Ratio
  let matchedTokenCount = 0;
  let nameMatchedTokenCount = 0;

  for (const tok of parsed.tokens) {
    let tokHit = false;

    const nameHit = matchTokenInField(tok, nameWords, nameNorm);
    if (nameHit > 0) {
      score += nameHit === 3 ? 75 : nameHit === 2 ? 55 : nameHit === 1.5 ? 38 : 30;
      tokHit = true;
      nameMatchedTokenCount++;
    }

    const slugHit = matchTokenInField(tok, slugWords, slugNorm);
    if (slugHit > 0) {
      score += slugHit === 3 ? 50 : slugHit === 2 ? 36 : slugHit === 1.5 ? 24 : 18;
      tokHit = true;
    }

    const tagHit = matchTokenInField(tok, tagWords, tagNorm);
    if (tagHit > 0) {
      score += tagHit >= 2 ? 32 : 18;
      tokHit = true;
    }

    const kwHit = matchTokenInField(tok, keywordsWords, keywordsText);
    if (kwHit > 0) {
      score += kwHit >= 2 ? 30 : 18;
      tokHit = true;
    }

    const catHit = matchTokenInField(tok, catWords, catNorm);
    if (catHit > 0) {
      score += catHit >= 2 ? 22 : 12;
      tokHit = true;
    }

    const ioHit = matchTokenInField(tok, ioWords, ioNorm);
    if (ioHit > 0) {
      score += ioHit >= 2 ? 18 : 10;
      tokHit = true;
    }

    const blurbHit = matchTokenInField(tok, blurbWords, blurbNorm);
    if (blurbHit > 0) {
      score += blurbHit >= 2 ? 16 : 9;
      tokHit = true;
    }

    // Also allow synonym expansion of this individual token to count towards coverage
    if (!tokHit) {
      const syns = SEARCH_SYNONYMS[tok];
      if (syns) {
        for (const s of syns) {
          if (
            matchTokenInField(s, nameWords, nameNorm) > 0 ||
            matchTokenInField(s, slugWords, slugNorm) > 0 ||
            matchTokenInField(s, keywordsWords, keywordsText) > 0
          ) {
            tokHit = true;
            break;
          }
        }
      }
    }

    if (tokHit) matchedTokenCount++;
  }

  // Big boost when ALL query tokens match (crucial for multi-word & spaceless queries!)
  const totalTokens = parsed.tokens.length;
  if (totalTokens >= 2) {
    if (nameMatchedTokenCount === totalTokens) {
      score += 180;
      // Preserve directional order (e.g. "pdf2word" -> "PDF to Word" ahead of "Word to PDF")
      let pos = 0;
      let inOrder = true;
      for (const tok of parsed.tokens) {
        const idx = nameNorm.indexOf(tok, pos);
        if (idx === -1) {
          inOrder = false;
          break;
        }
        pos = idx + tok.length;
      }
      if (inOrder) score += 45;
    } else if (matchedTokenCount === totalTokens) {
      score += 115;
    } else if (matchedTokenCount / totalTokens >= 0.66) {
      score += 45;
    }
  }

  // 3. Synonym Expansion Boost (for relevant related tools)
  for (const syn of parsed.synonymTokens) {
    if (matchTokenInField(syn, nameWords, nameNorm) >= 2) score += 26;
    else if (matchTokenInField(syn, slugWords, slugNorm) >= 2) score += 18;
    else if (matchTokenInField(syn, keywordsWords, keywordsText) >= 2) score += 14;
    else if (matchTokenInField(syn, blurbWords, blurbNorm) >= 2) score += 8;
  }

  return score;
}

/**
 * Generic text-fields scorer for Models, Guides, and Static Pages.
 */
export function scoreGenericItem(
  fields: {
    primary: string;
    secondary?: string | undefined;
    tags?: string[] | undefined;
    description?: string | undefined;
  },
  parsed: ParsedSearchQuery
): number {
  if (!parsed.compact) return 0;

  let score = 0;

  const primaryNorm = normalizeSearchText(fields.primary);
  const primaryCompact = compactSearchText(fields.primary);
  const primaryWords = primaryNorm.split(" ").filter(Boolean);

  const secondaryNorm = normalizeSearchText(fields.secondary || "");
  const secondaryCompact = compactSearchText(fields.secondary || "");
  const secondaryWords = secondaryNorm ? secondaryNorm.split(" ").filter(Boolean) : [];

  const tagsNorm = normalizeSearchText((fields.tags || []).join(" "));
  const tagsWords = tagsNorm ? tagsNorm.split(" ").filter(Boolean) : [];

  const descNorm = normalizeSearchText(fields.description || "");
  const descWords = descNorm ? descNorm.split(" ").filter(Boolean) : [];

  const qCompact = parsed.compact;
  const qNorm = parsed.normalized;

  if (primaryNorm === qNorm || primaryCompact === qCompact) {
    score += 360;
  } else if (qCompact.length >= 3 && primaryCompact.startsWith(qCompact)) {
    score += 220;
  } else if (qCompact.length >= 3 && primaryCompact.includes(qCompact)) {
    score += 170;
  } else if (qNorm.length >= 2 && primaryNorm.includes(qNorm)) {
    score += 140;
  }

  if (qCompact.length >= 3 && secondaryCompact.includes(qCompact)) {
    score += 120;
  }

  let matchedCount = 0;
  for (const tok of parsed.tokens) {
    let hit = false;
    const pHit = matchTokenInField(tok, primaryWords, primaryNorm);
    if (pHit > 0) {
      score += pHit >= 2 ? 48 : 26;
      hit = true;
    }
    const sHit = matchTokenInField(tok, secondaryWords, secondaryNorm);
    if (sHit > 0) {
      score += sHit >= 2 ? 32 : 18;
      hit = true;
    }
    const tHit = matchTokenInField(tok, tagsWords, tagsNorm);
    if (tHit > 0) {
      score += tHit >= 2 ? 26 : 15;
      hit = true;
    }
    const dHit = matchTokenInField(tok, descWords, descNorm);
    if (dHit > 0) {
      score += dHit >= 2 ? 14 : 8;
      hit = true;
    }
    if (hit) matchedCount++;
  }

  if (parsed.tokens.length >= 2 && matchedCount === parsed.tokens.length) {
    score += 80;
  }

  for (const syn of parsed.synonymTokens) {
    if (matchTokenInField(syn, primaryWords, primaryNorm) >= 2) score += 16;
    else if (matchTokenInField(syn, secondaryWords, secondaryNorm) >= 2) score += 12;
    else if (matchTokenInField(syn, tagsWords, tagsNorm) >= 2) score += 10;
  }

  return score;
}

/**
 * Filter and rank a list of tools using the smart search engine.
 * Preserves original order when query is empty.
 */
export function filterAndRankTools(list: Tool[], query: string): Tool[] {
  const parsed = parseSearchQuery(query);
  if (!parsed.compact) return list;

  return list
    .map((tool) => ({ tool, score: scoreToolMatch(tool, parsed) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.tool);
}
