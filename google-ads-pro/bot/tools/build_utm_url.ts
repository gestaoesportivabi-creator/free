import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

function sanitizeUtm(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_\-.]/g, "");
}

export default defineTool({
  description: prompt`
    Build a landing URL with standard UTM parameters for Google Ads or other
    paid channels. Prefer this over hand-writing query strings so Scout 21
    campaign naming stays consistent.
  `,
  effect: "read",
  inputSchema: z.object({
    baseUrl: z
      .string()
      .url()
      .describe("Landing page URL, e.g. https://example.com/criar-conta"),
    utmSource: z.string().min(1).describe("utm_source, e.g. google"),
    utmMedium: z.string().min(1).describe("utm_medium, e.g. cpc"),
    utmCampaign: z.string().min(1).describe("utm_campaign name"),
    utmTerm: z.string().optional().describe("utm_term / keyword"),
    utmContent: z.string().optional().describe("utm_content / creative or ad group"),
  }),
  async execute({ baseUrl, utmSource, utmMedium, utmCampaign, utmTerm, utmContent }) {
    const url = new URL(baseUrl);
    const params: Record<string, string> = {
      utm_source: sanitizeUtm(utmSource),
      utm_medium: sanitizeUtm(utmMedium),
      utm_campaign: sanitizeUtm(utmCampaign),
    };
    if (utmTerm?.trim()) params.utm_term = sanitizeUtm(utmTerm);
    if (utmContent?.trim()) params.utm_content = sanitizeUtm(utmContent);
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }
    return {
      url: url.toString(),
      params,
      valueTrackTemplateHint:
        "{lpurl}?utm_source=google&utm_medium=cpc&utm_campaign={_campaign}&utm_term={keyword}&utm_content={creative}",
    };
  },
});
