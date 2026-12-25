import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

type RuleResult = {
  id: string;
  pass: boolean;
  rule: string;
  remediation: string;
};

export default defineTool({
  description: prompt`
    Gate a proposed Scout 21 marketing or app UI change against Project design
    rules (brand-first hero, no generic AI purple/cream looks, full-bleed heroes,
    cards only when interactive, purposeful motion). Call before shipping visual work.
  `,
  effect: "read",
  inputSchema: z.object({
    changeSummary: z.string().min(1).describe("What visual/layout change is proposed"),
    surface: z
      .enum(["landing", "signup", "in_app", "pricing", "other"])
      .describe("Target surface"),
    checks: z.object({
      brandHeroLevel: z.boolean().describe("Brand remains a hero-level signal"),
      singleCompositionHero: z
        .boolean()
        .describe("First viewport is one composition (not a mini-dashboard)"),
      heroBudgetOk: z
        .boolean()
        .describe("Hero only has brand, headline, support, CTA group, dominant image"),
      fullBleedOrDominantVisual: z
        .boolean()
        .describe("Hero media is edge-dominant / full-bleed, not inset collage cards"),
      noHeroOverlays: z.boolean().describe("No floating badges/stickers on hero media"),
      cardsOnlyInteractive: z.boolean().describe("Cards used only for interaction containers"),
      avoidsAiDefaultLook: z
        .boolean()
        .describe("Avoids purple-on-white, cream+terracotta serif, broadsheet defaults"),
      preservesScoutTokens: z
        .boolean()
        .describe("Keeps Scout black/zinc + cyan #00f0ff language when editing product"),
      motionPurposeful: z.boolean().describe("Motion is intentional hierarchy, not noise"),
      mobileOk: z.boolean().describe("Layout works on mobile viewport"),
    }),
  }),
  async execute({ changeSummary, surface, checks }) {
    const rules: RuleResult[] = [
      {
        id: "brand",
        pass: checks.brandHeroLevel,
        rule: "Brand-first: product name is hero-level, not only nav text.",
        remediation: "Raise SCOUT21 lockup; do not let a competing headline overpower it.",
      },
      {
        id: "composition",
        pass: checks.singleCompositionHero,
        rule: "First viewport reads as one composition, not a dashboard.",
        remediation: "Remove stat strips, schedules, and secondary promo clusters from hero.",
      },
      {
        id: "hero-budget",
        pass: checks.heroBudgetOk,
        rule: "Hero budget: brand, one headline, one support line, one CTA group, one dominant image.",
        remediation: "Cut extra copy blocks and metadata from the first viewport.",
      },
      {
        id: "bleed",
        pass: checks.fullBleedOrDominantVisual,
        rule: "Hero visual is full-bleed or edge-dominant product plane.",
        remediation: "Avoid inset rounded media cards / tiled collages in the hero.",
      },
      {
        id: "overlays",
        pass: checks.noHeroOverlays,
        rule: "No detached labels, badges, or stickers on hero media.",
        remediation: "Move proof below the fold or into dedicated sections.",
      },
      {
        id: "cards",
        pass: checks.cardsOnlyInteractive,
        rule: "Cards only when they contain user interaction.",
        remediation: "Drop decorative borders/shadows/radius when not needed for interaction.",
      },
      {
        id: "anti-ai-look",
        pass: checks.avoidsAiDefaultLook,
        rule: "Avoid generic AI purple / cream+terracotta / broadsheet looks.",
        remediation: "Stay on Scout black + cyan; use product photography/screenshots.",
      },
      {
        id: "tokens",
        pass: checks.preservesScoutTokens,
        rule: "Preserve Scout visual language when editing product surfaces.",
        remediation: "Reuse existing cyan CTA, zinc text, landing typography classes.",
      },
      {
        id: "motion",
        pass: checks.motionPurposeful,
        rule: "Motion creates presence/hierarchy, not noise.",
        remediation: "Ship 2–3 intentional motions max; kill decorative loops on CTAs.",
      },
      {
        id: "mobile",
        pass: checks.mobileOk,
        rule: "Works on desktop and mobile.",
        remediation: "Re-check CTA thumb reach and stacked hero order on small screens.",
      },
    ];

    const failed = rules.filter((r) => !r.pass);
    return {
      surface,
      changeSummary,
      approved: failed.length === 0,
      passCount: rules.length - failed.length,
      failCount: failed.length,
      failed,
      rules,
      nextStep:
        failed.length === 0
          ? "Design rules gate passed — proceed to implement or A/B."
          : "Fix failed rules before implementing visual changes.",
    };
  },
});
