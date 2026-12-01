# conversion-ux-pro

Agent SDK bot: **conversion UX / modern site & app layout** specialist for Scout 21 (Bruno).

Mirrors the `google-ads-pro` package shape. Use it to audit and redesign landings, signup/trial, and in-app activation for conversion — with Scout design rules enforced.

## What it can do

- Audit landing / signup / in-app surfaces (`score_conversion_audit`)
- Propose single-variable A/B tests (`draft_ab_hypothesis`)
- Gate visual changes against Scout brand rules (`check_scout_design_rules`)
- Load playbook skill `conversion-ux` (file map, funnel, test backlog)
- Optionally use **Mobbin** / **Composio** MCP for design/research refs (optional connectors)
- Implement React/Vite changes in `21Scoutpro/` when asked (landing sections, SignUp, onboarding)

## Run locally

```bash
cd conversion-ux-pro
npm install
npx --yes "@grok/agent-sdk@0.7.6" login   # needed for model turns + Cursor account MCP
npx --yes "@grok/agent-sdk@0.7.6" dev --mode single
# Open the local playground URL printed by the CLI (Agent SDK default)
```


### Example prompts (Bruno)

- “Audita a landing do Scout 21 e lista P0 de conversão.”
- “Propõe 3 variantes de headline do hero em PT-BR e um A/B limpo.”
- “Revise o `/criar-conta` para menos fricção sem quebrar o trial de 30 dias.”
- “Redesenha a seção SocialProof respeitando as design rules; implementa no React.”

## Checks

```bash
npx --yes "@grok/agent-sdk@0.7.6" validate --dir .
npx tsc --noEmit
npx --yes "@grok/agent-sdk@0.7.6" tool call score_conversion_audit --dir . --input '{"surface":"landing","goalMetric":"trial signup rate","checklist":{"outcomeHeadline":true,"audienceClear":true,"singlePrimaryCta":true,"ctaConcrete":true,"frictionMicrocopy":true,"realProductVisual":true,"brandFirstHero":true,"socialProofSpecific":true,"objectionsInline":true,"formMinimal":true,"mobileCtaUsable":true,"speedAcceptable":true,"activationPath":true,"analyticsInstrumented":true}}'
npx --yes "@grok/agent-sdk@0.7.6" eval --dir . --tag smoke
```

## MCP / secrets

`bot/mcp-connections/account.ts` forwards Cursor connectors **Mobbin** and **Composio** (`optional: true`).

- **No app secrets required** for the bot itself (no Ads Customer ID, no DB URL).
- Connect Mobbin/Composio in Cursor dashboard / Deployed Agents if you want live galleries or web research tools.
- Local `agent-sdk tool call` / `dev` need `agent-sdk login` (or a Cursor API key) when this account MCP file is present — same as `google-ads-pro`.
- Mobbin search may require a **paid Mobbin plan**; if MCP returns a pricing error, the bot should continue with Scout screenshots + the research brief.
- Research brief (Project store): `docs/conversion-ux-research.md`

## Deploy

Same flow as other Agent SDK bots (`agent-sdk deploy` from a machine with Cursor credentials, or Cloud `cursor-agent-sdk-deploy_agent` after Bruno confirms). Do not deploy from CI without explicit approval.
