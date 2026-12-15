import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export function checkProductionGuards(rootDir = process.cwd()) {
  const errors = [];
  const configPath = path.join(rootDir, "src", "lib", "security", "testing-config.ts");

  if (!fs.existsSync(configPath)) {
    errors.push(`Missing testing config file at ${configPath}`);
  } else {
    const src = fs.readFileSync(configPath, "utf-8");
    const match = src.match(/export\s+const\s+DISABLE_IP_TOOL_LIMIT_FOR_TESTING\s*=\s*(true|false)/);
    if (!match) {
      errors.push("Could not parse DISABLE_IP_TOOL_LIMIT_FOR_TESTING in src/lib/security/testing-config.ts");
    } else if (match[1] !== "false") {
      errors.push(
        "DISABLE_IP_TOOL_LIMIT_FOR_TESTING is set to true in src/lib/security/testing-config.ts. It must be false for production."
      );
    }
  }

  return { ok: errors.length === 0, errors };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const res = checkProductionGuards();
  if (!res.ok) {
    console.error("[production-guards] FAILED:");
    for (const err of res.errors) console.error(`  - ${err}`);
    process.exit(1);
  }
  console.log("[production-guards] PASSED — DISABLE_IP_TOOL_LIMIT_FOR_TESTING is false.");
}
