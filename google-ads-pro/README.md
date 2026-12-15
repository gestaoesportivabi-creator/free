# google-ads-pro

Agent SDK bot: Google Ads expert for Scout 21 / Bruno (Search, PMax, QS, conversions, ROAS/CPA, GA4, UTMs, audits).

## Run locally

```bash
cd google-ads-pro
npx --yes "@grok/agent-sdk@0.7.4" login   # needed for model turns + Cursor account MCP
npx --yes "@grok/agent-sdk@0.7.4" dev --mode single
# Playground: http://127.0.0.1:3000/playground
```

## Checks

```bash
npx --yes "@grok/agent-sdk@0.7.4" validate --dir .
npx tsc --noEmit
npx --yes "@grok/agent-sdk@0.7.4" tool call build_utm_url --dir . --input '{"baseUrl":"https://example.com/criar-conta","utmSource":"google","utmMedium":"cpc","utmCampaign":"scout21_search_brand"}'
npx --yes "@grok/agent-sdk@0.7.4" eval --dir . --tag smoke
```

## MCP

`bot/mcp-connections/account.ts` forwards Cursor connectors **Google-ads** and **Composio** (`optional: true`). Connect those in the Cursor dashboard / Deployed Agents. Composio Google Ads needs the 10-digit Customer ID from ads.google.com (top right).

## Scout 21 tracking notes

- GA4: `G-JDLX263HXT`
- `VITE_GOOGLE_ADS_ID` / `VITE_GOOGLE_ADS_CONVERSION_ID` still missing in production build — see skill `google-ads`.
