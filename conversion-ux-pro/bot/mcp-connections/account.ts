import { defineConnection } from "@grok/agent-sdk/connections";

/**
 * Forwards Cursor-account MCP connectors useful for conversion UX work.
 * `optional: true` keeps local `dev`/`serve` alive when connectors are missing.
 * Mobbin may require a paid plan for search; Composio helps with web research.
 */
export default defineConnection({
  cursorAccount: true,
  advertiseTools: true,
  optional: true,
  servers: ["Mobbin", "Composio"],
});
