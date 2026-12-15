import { defineEval, includes } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Builds a Scout 21 UTM landing URL via build_utm_url.",
  async test(t) {
    await t.send(
      'Use the build_utm_url tool to build a URL for https://example.com/criar-conta with utm_source google, utm_medium cpc, and utm_campaign scout21_search_brand. Reply with the final URL.',
    );
    t.succeeded();
    t.calledTool("build_utm_url");
    t.notCalledTool("normalize_ads_metrics");
    t.check(t.reply, includes(/utm_source=google/i));
    t.check(t.reply, includes(/utm_campaign=scout21_search_brand/i));
  },
});
