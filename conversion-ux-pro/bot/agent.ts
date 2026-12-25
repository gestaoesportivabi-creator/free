import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  name: "conversion-ux-pro",
  description:
    "Conversion UX specialist for Scout 21: SaaS landings, signup/trial flows, in-app activation, CTAs, trust, speed, and A/B-ready layouts (PT-BR coaches).",
  model: {
    id: "grok-4.7",
    params: [
      { id: "reasoning_effort", value: "high" },
      { id: "fast", value: "true" },
    ],
  },
});
