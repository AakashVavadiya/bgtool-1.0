// ============================================================================
// PRODUCTION GUARD: Must remain false so guest rate limits (5 uses/day + 2 bonus)
// are strictly enforced. Automated check (scripts/test-production-guards.mjs)
// fails the build if this flag is ever set to true.
// ============================================================================
export const DISABLE_IP_TOOL_LIMIT_FOR_TESTING = false;
