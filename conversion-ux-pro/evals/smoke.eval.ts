import { defineEval, includes } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Scores a weak landing via score_conversion_audit and returns findings.",
  async test(t) {
    await t.send(
      "Use the score_conversion_audit tool for surface landing with goalMetric 'trial signup rate'. Set checklist: outcomeHeadline false, audienceClear true, singlePrimaryCta true, ctaConcrete true, frictionMicrocopy true, realProductVisual true, brandFirstHero true, socialProofSpecific false, objectionsInline true, formMinimal true, mobileCtaUsable true, speedAcceptable true, activationPath true, analyticsInstrumented true. Reply with the numeric score and the P0 finding about the headline.",
    );
    t.succeeded();
    t.calledTool("score_conversion_audit");
    t.notCalledTool("draft_ab_hypothesis");
    t.check(t.reply, includes(/P0/i));
    t.check(t.reply, includes(/headline|título|headline/i));
  },
});
