import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REQUIRED_DISALLOWS = [
  "/admin",
  "/api/v1/",
  "/account",
  "/auth",
  "/chat",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/search?",
];

const EXPECTED_SITEMAP = "https://bg.tools/sitemap.xml";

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

  // Fail if any named user-agent group exists that lacks the required Disallow rules
  for (const group of groups) {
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
