import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

export default defineTool({
  description: prompt`
    Normalize Google Ads performance inputs into CPA, ROAS, CTR, CPC, and
    conversion rate. Accepts cost in currency units or cost_micros (÷ 1e6).
    Use before diagnosing bid or budget changes.
  `,
  effect: "read",
  inputSchema: z.object({
    cost: z.number().nonnegative().optional().describe("Spend in account currency"),
    costMicros: z
      .number()
      .nonnegative()
      .optional()
      .describe("Spend in micros; converted as cost = micros / 1_000_000"),
    impressions: z.number().nonnegative().optional(),
    clicks: z.number().nonnegative().optional(),
    conversions: z.number().nonnegative().optional(),
    conversionValue: z
      .number()
      .nonnegative()
      .optional()
      .describe("Revenue / conversion value in account currency"),
    currency: z.string().optional().describe("ISO currency code, e.g. BRL"),
  }),
  async execute(input) {
    const costFromMicros =
      input.costMicros != null ? input.costMicros / 1_000_000 : undefined;
    const cost = input.cost ?? costFromMicros ?? 0;
    const impressions = input.impressions ?? 0;
    const clicks = input.clicks ?? 0;
    const conversions = input.conversions ?? 0;
    const conversionValue = input.conversionValue ?? 0;

    const ctr = impressions > 0 ? clicks / impressions : null;
    const cpc = clicks > 0 ? cost / clicks : null;
    const cpa = conversions > 0 ? cost / conversions : null;
    const roas = cost > 0 ? conversionValue / cost : null;
    const conversionRate = clicks > 0 ? conversions / clicks : null;

    return {
      currency: input.currency ?? null,
      inputs: {
        cost,
        costMicros: input.costMicros ?? null,
        impressions,
        clicks,
        conversions,
        conversionValue,
      },
      metrics: {
        ctr,
        ctrPercent: ctr == null ? null : Number((ctr * 100).toFixed(4)),
        cpc,
        cpa,
        roas,
        conversionRate,
        conversionRatePercent:
          conversionRate == null ? null : Number((conversionRate * 100).toFixed(4)),
      },
    };
  },
});
