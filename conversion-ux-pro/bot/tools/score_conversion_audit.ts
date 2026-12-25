import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

type Severity = "P0" | "P1" | "P2";

type Finding = {
  id: string;
  severity: Severity;
  area: string;
  issue: string;
  fix: string;
};

const SEVERITY_WEIGHT: Record<Severity, number> = { P0: 18, P1: 10, P2: 5 };

function clampScore(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export default defineTool({
  description: prompt`
    Score a Scout 21 conversion surface (landing, signup, or in-app) from
    structured checklist answers. Returns a 0–100 score, ranked P0/P1/P2
    findings, and a suggested next experiment. Use before proposing a redesign.
  `,
  effect: "read",
  inputSchema: z.object({
    surface: z
      .enum(["landing", "signup", "in_app", "pricing", "other"])
      .describe("Which surface is being audited"),
    goalMetric: z
      .string()
      .min(1)
      .describe("Primary conversion metric, e.g. trial signup rate"),
    checklist: z.object({
      outcomeHeadline: z.boolean().describe("Hero/headline states a user outcome, not a feature list"),
      audienceClear: z.boolean().describe("Clear who it is for (coaches / sports staff)"),
      singlePrimaryCta: z.boolean().describe("One primary CTA above the fold"),
      ctaConcrete: z.boolean().describe("CTA copy is concrete (trial/action), not Get started"),
      frictionMicrocopy: z.boolean().describe("Risk reducers beside CTA (no card, cancel, etc.)"),
      realProductVisual: z.boolean().describe("Real product UI / screenshot, not stock art"),
      brandFirstHero: z.boolean().describe("Brand is hero-level; survives remove-nav test"),
      socialProofSpecific: z.boolean().describe("Proof is specific/quantified when present"),
      objectionsInline: z.boolean().describe("Key objections handled near CTA, not only FAQ"),
      formMinimal: z.boolean().describe("Signup asks only essential fields (or N/A if not signup)"),
      mobileCtaUsable: z.boolean().describe("Primary CTA easy to tap without hunting on mobile"),
      speedAcceptable: z.boolean().describe("LCP/INP feel good / CWV not obviously broken"),
      activationPath: z.boolean().describe("After signup, a clear first-win path exists (or N/A)"),
      analyticsInstrumented: z.boolean().describe("CTA/signup events tracked with useful where/labels"),
    }),
    notes: z.string().optional().describe("Optional free-text observations from the auditor"),
  }),
  async execute({ surface, goalMetric, checklist, notes }) {
    const findings: Finding[] = [];

    const push = (
      id: string,
      severity: Severity,
      area: string,
      issue: string,
      fix: string,
      failed: boolean,
    ) => {
      if (failed) findings.push({ id, severity, area, issue, fix });
    };

    push(
      "headline",
      "P0",
      "hero",
      "Headline is feature-led or vague — visitors cannot answer 'is this for me?' fast.",
      "Rewrite to an outcome for BR coaches (prontidão / carga / coleta), keep Scout brand lockup.",
      !checklist.outcomeHeadline,
    );
    push(
      "audience",
      "P0",
      "hero",
      "Audience is unclear in the first viewport.",
      "Name coaches/comissões técnicas and sport context (futsal) in subheadline or support line.",
      !checklist.audienceClear,
    );
    push(
      "cta-primary",
      "P0",
      "cta",
      "Competing or missing primary CTA above the fold.",
      "One cyan primary button to /criar-conta; demote secondary to text link.",
      !checklist.singlePrimaryCta,
    );
    push(
      "cta-copy",
      "P1",
      "cta",
      "CTA copy is generic.",
      "Use concrete PT-BR: 'Começar teste de 30 dias' + microcopy Sem cartão.",
      !checklist.ctaConcrete,
    );
    push(
      "friction",
      "P0",
      "trust",
      "Missing commitment/risk microcopy near the ask.",
      "Keep Sem cartão · Acesso completo · Cancele quando quiser (or equivalent truth).",
      !checklist.frictionMicrocopy,
    );
    push(
      "visual",
      "P0",
      "hero",
      "Hero visual is not real product proof.",
      "Use full-bleed / dominant /shots product screenshot; no stock collage.",
      !checklist.realProductVisual,
    );
    push(
      "brand",
      "P0",
      "brand",
      "Brand is too weak in the first viewport.",
      "Elevate SCOUT21 as hero-level signal; do not let a generic headline overpower it.",
      !checklist.brandFirstHero,
    );
    push(
      "proof",
      "P1",
      "trust",
      "Social proof is missing or too vague.",
      "Prefer quantified coach outcomes; avoid fake logos/stars.",
      !checklist.socialProofSpecific,
    );
    push(
      "objections",
      "P1",
      "trust",
      "Objections only in FAQ.",
      "Surface Telegram/no-install, no-card, solo live collection near CTAs.",
      !checklist.objectionsInline,
    );
    push(
      "form",
      "P0",
      "signup",
      "Signup asks for non-essential fields too early.",
      "Defer team name / profiling until after first win if drop-off is high.",
      surface === "signup" && !checklist.formMinimal,
    );
    push(
      "mobile-cta",
      "P0",
      "mobile",
      "Primary CTA is hard to reach or easy to miss on mobile.",
      "Test sticky mobile CTA or earlier CTA; large tap targets.",
      !checklist.mobileCtaUsable,
    );
    push(
      "speed",
      "P1",
      "performance",
      "Page feels slow or CWV likely hurts conversion.",
      "Prioritize LCP image, cut above-fold JS, watch INP on CTA.",
      !checklist.speedAcceptable,
    );
    push(
      "activation",
      "P1",
      "activation",
      "No clear first-win after signup.",
      "Guide one action: elenco, preparar partida, or first live scout.",
      (surface === "in_app" || surface === "signup") && !checklist.activationPath,
    );
    push(
      "analytics",
      "P2",
      "measurement",
      "CTA/signup instrumentation gaps.",
      "Keep cta_signup_click where=… and signup_completed; extend labels for new placements.",
      !checklist.analyticsInstrumented,
    );

    const penalty = findings.reduce((sum, f) => sum + SEVERITY_WEIGHT[f.severity], 0);
    const score = clampScore(100 - penalty);
    const order: Record<Severity, number> = { P0: 0, P1: 1, P2: 2 };
    findings.sort((a, b) => order[a.severity] - order[b.severity]);

    const nextExperiment =
      findings.find((f) => f.id === "headline")?.fix ??
      findings.find((f) => f.id === "cta-copy")?.fix ??
      findings.find((f) => f.severity === "P0")?.fix ??
      "Run a single-variable hero headline A/B with draft_ab_hypothesis.";

    return {
      surface,
      goalMetric,
      score,
      grade: score >= 85 ? "strong" : score >= 70 ? "ok" : score >= 50 ? "weak" : "critical",
      findingCount: findings.length,
      findings,
      nextExperiment,
      notes: notes?.trim() || null,
      scoutReminder:
        "Preserve black/cyan Scout language; brand-first full-bleed heroes; no purple/cream AI themes.",
    };
  },
});
