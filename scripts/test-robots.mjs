import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REQUIRED_DISALLOWS = [
  "/admin$",
  "/admin/",
  "/account$",
  "/account/",
  "/auth$",
  "/auth/",
  "/chat$",
  "/chat/",
  "/signup$",
  "/forgot-password$",
  "/reset-password$",
  "/verify-email$",
  "/api/v1/",
  "/search",
];

const EXPECTED_SITEMAP = "https://bg.tools/sitemap.xml";

const APPROVED_AI_TRAINING_BOTS = new Set([
  "gptbot",
  "claudebot",
  "google-extended",
  "ccbot",
  "applebot-extended",
  "bytespider",
  "meta-externalagent",
]);

const NORMAL_SEARCH_CRAWLERS = [
  "Googlebot",
  "Bingbot",
  "DuckDuckBot",
  "Applebot",
  "Yandex",
];

const PUBLIC_MUST_ALLOW_PATHS = [
  "/",
  "/tools/remove-background",
  "/news/remove-background",
  "/api",
  "/docs/api",
  "/pricing",
  "/faq",
  "/models",
  "/developer",
  "/download",
  "/login",
  "/login?redirect=%2Faccount",
  "/author",
  "/chat-tips",
];

const PRIVATE_MUST_BLOCK_PATHS = [
  "/admin",
  "/admin/users",
  "/account",
  "/account/api-keys",
  "/auth",
  "/auth/x",
  "/chat",
  "/chat/123",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/api/v1/remove-bg",
  "/search",
  "/search?q=a",
];

export function resolveGroupForAgent(agentName, groups) {
  const lower = agentName.toLowerCase();
  const exact = groups.find((g) => g.userAgents.some((ua) => ua.toLowerCase() === lower));
  if (exact) return exact;
  return groups.find((g) => g.userAgents.includes("*")) || null;
}

export function matchRobotsPattern(targetPath, pattern) {
  if (!pattern) return -1;
  const anchoredEnd = pattern.endsWith("$");
  const core = anchoredEnd ? pattern.slice(0, -1) : pattern;
  const escaped = core
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*");
  const re = new RegExp(`^${escaped}${anchoredEnd ? "$" : ""}`);
  return re.test(targetPath) ? pattern.length : -1;
}

/**
 * Evaluates a URL path (+ optional query string) against a parsed robots.txt group
 * following RFC 9309 longest-match precedence (Allow wins ties).
 */
export function evaluateRobotsGroup(targetPath, group) {
  let bestAllow = -1;
  let bestDisallow = -1;
  let matchedDisallowRule = null;

  for (const rule of group.allow || []) {
    const len = matchRobotsPattern(targetPath, rule);
    if (len > bestAllow) bestAllow = len;
  }
  for (const rule of group.disallow || []) {
    const len = matchRobotsPattern(targetPath, rule);
    if (len > bestDisallow) {
      bestDisallow = len;
      matchedDisallowRule = rule;
    }
  }

  const allowed = bestDisallow === -1 || bestAllow >= bestDisallow;
  return { allowed, matchedDisallowRule: allowed ? null : matchedDisallowRule };
}

export function parseRobotsTxt(content) {
  const groups = [];
  const sitemaps = [];
  let currentGroup = null;
  let seenRuleInCurrentGroup = false;

  const lines = content.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;

    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;

    const directive = line.slice(0, colonIdx).trim().toLowerCase();
    const value = line.slice(colonIdx + 1).trim();

    if (directive === "user-agent") {
      if (!currentGroup || seenRuleInCurrentGroup) {
        currentGroup = { userAgents: [], allow: [], disallow: [] };
        groups.push(currentGroup);
        seenRuleInCurrentGroup = false;
      }
      currentGroup.userAgents.push(value);
    } else if (directive === "disallow") {
      if (!currentGroup) {
        throw new Error(`Disallow rule "${value}" appeared before any User-agent directive`);
      }
      seenRuleInCurrentGroup = true;
      currentGroup.disallow.push(value);
    } else if (directive === "allow") {
      if (!currentGroup) {
        throw new Error(`Allow rule "${value}" appeared before any User-agent directive`);
      }
      seenRuleInCurrentGroup = true;
      currentGroup.allow.push(value);
    } else if (directive === "sitemap") {
      sitemaps.push(value);
    }
  }

  return { groups, sitemaps };
}

export function validateRobotsTxt(robotsPath = path.resolve(process.cwd(), "public", "robots.txt")) {
  const errors = [];

  if (!fs.existsSync(robotsPath)) {
    return { ok: false, errors: [`robots.txt not found at ${robotsPath}`] };
  }

  const content = fs.readFileSync(robotsPath, "utf-8");
  const { groups, sitemaps } = parseRobotsTxt(content);

  if (groups.length === 0) {
    errors.push("robots.txt contains no User-agent groups.");
  }

  const wildcardGroups = groups.filter((g) => g.userAgents.includes("*"));
  if (wildcardGroups.length !== 1) {
    errors.push(`Expected exactly 1 wildcard (User-agent: *) group, found ${wildcardGroups.length}.`);
  }

  // Fail if any named user-agent group exists that neither blocks sitewide (Disallow: /)
  // nor repeats every required Disallow rule from User-agent: *
  for (const group of groups) {
    const isSitewideBlock =
      group.disallow.includes("/") && (!group.allow || group.allow.length === 0);
    if (isSitewideBlock) {
      // Ensure ONLY approved AI training crawlers are blocked sitewide
      for (const agent of group.userAgents) {
        if (!APPROVED_AI_TRAINING_BOTS.has(agent.toLowerCase())) {
          errors.push(
            `Unexpected sitewide block (Disallow: /) on User-agent "${agent}". Only AI training crawlers may be blocked sitewide.`,
          );
        }
      }
      continue;
    }

    const namedAgents = group.userAgents.filter((ua) => ua !== "*");
    for (const agent of namedAgents) {
      const missing = REQUIRED_DISALLOWS.filter((rule) => !group.disallow.includes(rule));
      if (missing.length > 0) {
        errors.push(
          `Named User-agent "${agent}" overrides User-agent: * and is missing required Disallow rules: ${missing.join(", ")}`,
        );
      }
    }
  }

  // Verify the wildcard group contains every required Disallow rule
  for (const group of wildcardGroups) {
    const missing = REQUIRED_DISALLOWS.filter((rule) => !group.disallow.includes(rule));
    if (missing.length > 0) {
      errors.push(`User-agent: * is missing required Disallow rules: ${missing.join(", ")}`);
    }
  }

  // Verify normal search crawlers (Googlebot, Bingbot, etc.) are NOT blocked on public routes
  // and ARE blocked on private/utility routes
  for (const crawler of [...NORMAL_SEARCH_CRAWLERS, "OAI-SearchBot", "PerplexityBot", "*"]) {
    const grp = resolveGroupForAgent(crawler, groups);
    if (!grp) {
      errors.push(`No matching robots.txt group found for "${crawler}".`);
      continue;
    }
    for (const pubPath of PUBLIC_MUST_ALLOW_PATHS) {
      const res = evaluateRobotsGroup(pubPath, grp);
      if (!res.allowed) {
        errors.push(`Crawler "${crawler}" is unexpectedly blocked on public path "${pubPath}" (rule: ${res.matchedDisallowRule}).`);
      }
    }
    for (const privPath of PRIVATE_MUST_BLOCK_PATHS) {
      const res = evaluateRobotsGroup(privPath, grp);
      if (res.allowed) {
        errors.push(`Crawler "${crawler}" is unexpectedly ALLOWED on private/utility path "${privPath}".`);
      }
    }
  }

  // Verify every approved AI training crawler is blocked sitewide
  for (const bot of APPROVED_AI_TRAINING_BOTS) {
    const grp = resolveGroupForAgent(bot, groups);
    if (!grp || evaluateRobotsGroup("/", grp).allowed) {
      errors.push(`AI training bot "${bot}" is not blocked sitewide (expected Disallow: /).`);
    }
  }

  if (!sitemaps.includes(EXPECTED_SITEMAP)) {
    errors.push(`Expected Sitemap: ${EXPECTED_SITEMAP}, found: ${sitemaps.join(", ") || "(none)"}`);
  }

  return { ok: errors.length === 0, errors, groups, sitemaps };
}

// Run directly as CLI
const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const result = validateRobotsTxt();
  if (!result.ok) {
    console.error("[robots.txt test] FAILED:");
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log(
    `[robots.txt test] PASSED (${result.groups.length} group(s), ${result.groups[0].disallow.length} Disallow rules, Sitemap: ${result.sitemaps[0]}).`,
  );
}
