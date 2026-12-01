import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

export default defineTool({
  description: prompt`
    Draft a disciplined single-variable A/B hypothesis for Scout 21 conversion
    tests (landing, signup, in-app). Enforces one primary metric and one changed
    element so results stay interpretable.
  `,
  effect: "read",
  inputSchema: z.object({
    surface: z
      .enum(["landing", "signup", "in_app", "pricing", "other"])
      .describe("Where the test runs"),
    element: z
      .string()
      .min(1)
      .describe("Single element under test, e.g. hero headline, CTA copy, form fields"),
    control: z.string().min(1).describe("Current / control version (A)"),
    variant: z.string().min(1).describe("Challenger version (B)"),
    primaryMetric: z
      .string()
      .min(1)
      .describe("One success metric, e.g. signup rate from landing sessions"),
    secondaryMetrics: z
      .array(z.string())
      .optional()
      .describe("Optional guardrail metrics (bounce, activation, CTR)"),
    expectedDirection: z
      .enum(["increase", "decrease", "improve"])
      .default("increase")
      .describe("Expected movement of the primary metric"),
    rationale: z.string().min(1).describe("Why this should move the metric"),
    trafficNotes: z
      .string()
      .optional()
      .describe("Split, duration, or sample-size notes"),
  }),
  async execute(input) {
    const secondary = input.secondaryMetrics?.filter((s) => s.trim()) ?? [];
    const hypothesis = `If we change ${input.element} from [${input.control}] to [${input.variant}] on ${input.surface}, then ${input.primaryMetric} will ${input.expectedDirection} because ${input.rationale}`;

    return {
      hypothesis,
      design: {
        surface: input.surface,
        element: input.element,
        variablesChanged: 1,
        control: input.control,
        variant: input.variant,
        primaryMetric: input.primaryMetric,
        secondaryMetrics: secondary,
        expectedDirection: input.expectedDirection,
      },
      runRules: [
        "Change only this one element (no simultaneous headline+CTA+form edits).",
        "Split traffic evenly over the same period.",
        "Pick the primary metric before launch; do not switch after peeking.",
        "Run at least one full business cycle; avoid calling early winners.",
        "Log the result (win or lose) so the Project does not retest settled questions.",
      ],
      instrumentationHints: [
        "cta_signup_click with where= (hero, nav, final_cta, …)",
        "signup_completed / GA4 sign_up",
        "Optional activation event after first scout or roster save",
      ],
      trafficNotes: input.trafficNotes?.trim() || null,
      ready: true,
    };
  },
});
