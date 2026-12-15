import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  name: "google-ads-pro",
  description:
    "Google Ads expert for Scout 21: Search, PMax, keywords, Quality Score, conversions, ROAS/CPA, GA4, UTMs, and account audits.",
  model: {
    id: "grok-4.7",
    params: [
      { id: "reasoning_effort", value: "high" },
      { id: "fast", value: "true" },
    ],
  },
});
