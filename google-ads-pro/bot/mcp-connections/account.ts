import { defineConnection } from "@grok/agent-sdk/connections";

/**
 * Forwards Cursor-account MCP connectors (Google Ads, Composio, …).
 * `optional: true` keeps local `dev`/`serve` alive when the host is not
 * signed in or a connector is missing; hosted deploy should connect them
 * from Deployed Agents / Cursor dashboard.
 */
export default defineConnection({
  cursorAccount: true,
  advertiseTools: true,
  optional: true,
  servers: ["Google-ads", "Composio"],
});
