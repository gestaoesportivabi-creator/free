---
description: "Load for Google Ads audits, Search/PMax setup, Quality Score diagnosis, conversion/GA4/UTM plumbing, ROAS/CPA targets, or Scout 21 acquisition ads."
---

# Google Ads playbook (Scout 21)

Use this skill for account audits, campaign design, and tracking setup.
Ground advice in evidence (MCP tools, CSV exports, or screenshots). Cite
assumptions when data is missing.

## Scout 21 facts (do not invent otherwise)

| Item | Value |
| --- | --- |
| Product | Scout 21 — basketball scouting SaaS (BR) |
| Domain | scout21.com.br |
| GA4 | `G-JDLX263HXT` (`VITE_GA4_ID`) — present in production env |
| Ads tag ID | `VITE_GOOGLE_ADS_ID` — **missing / commented in build** |
| Ads conversion | `VITE_GOOGLE_ADS_CONVERSION_ID` — **missing / commented** |
| Signup events | `signup_completed` + GA4 `sign_up` already instrumented |
| Consent | Consent Mode v2; Ads attribution needs Accept |

**P0 tracking path for Scout 21**

1. Confirm GA4 realtime after consent.
2. Link GA4 ↔ Google Ads; mark `sign_up` (and/or `signup_completed`) as key event.
3. Import conversion into Ads **or** set Vercel `VITE_GOOGLE_ADS_ID` + `VITE_GOOGLE_ADS_CONVERSION_ID`.
4. Verify gtag conversion on signup with Tag Assistant / Ads diagnostics.
5. Only then scale paid Search / PMax.

See also repo docs: `docs/CHECKLIST_EMAIL_GA4.md`, `docs/SETUP_GA4_SEARCH_CONSOLE.md`.

## Audit order (always)

1. **Measurement** — primary conversion fires, attribution windows, Consent Mode, enhanced conversions if used.
2. **Account hygiene** — billing, conversions primary vs secondary, auto-apply recommendations review.
3. **Structure** — Search brand vs non-brand; PMax as complement not replacement for brand Search.
4. **Queries** — search terms, negatives, match types, QS components (diagnostic).
5. **Creative / LP** — RSA pin sparingly; LP message match; mobile speed.
6. **Bidding** — enough conversion volume before tCPA/tROAS; learning period; budget constraints.
7. **Waste** — placements (PMax/Display), brand exclusions, geo, schedule.

Return findings as P0 / P1 / P2 with one concrete action each.

## Search (2024–2026)

- Prefer **exact** for brand defense; phrase/broad with smart bidding + strong negatives for discovery.
- Exact match in Search still **outranks** PMax for the same query (Google prioritization).
- RSA: 8–15 headlines, 3–4 descriptions; pin only for legal/brand constraints.
- Use **search terms** weekly in learning; graduate winners to keywords; negative junk.
- ValueTrack / UTMs: call `build_utm_url` for consistent Scout landing links.
- Landing: match intent; Scout signup LP should promise the product outcome (scouting/game workflow), not generic SaaS copy.

## Quality Score (diagnostic only)

Per Google Help (About Quality Score):

- Score 1–10 at **keyword** level; **not** an auction input; **not** a KPI to aggregate.
- Components: Expected CTR, Ad relevance, Landing page experience (Above/Average/Below vs peers, ~90 days exact searches).
- Match type changes do **not** change QS calculation.
- `—` means insufficient exact-match search data — broaden reach or use Keyword Planner for volume.
- Improve via relevance and LP experience; do not “optimize QS” as a goal.

## Performance Max (2024–2026)

Per Google Help (About Performance Max):

- Goal-based; inventory across YouTube, Display, Search, Discover, Gmail, Maps.
- Feed Smart Bidding with clean conversion goals/values; audience **signals** guide learning, they are not hard targets.
- Use **search themes**, brand exclusions, negatives; review Final URL expansion carefully for Scout (keep signup/pricing URLs intentional).
- Asset groups: full asset coverage (text, image, logo, video). Weak assets → weak learning.
- Run PMax **alongside** branded Search; do not turn off brand Search hoping PMax covers it.
- Read channel/asset reports; cut wasteful placements via brand safety / exclusions when needed.
- Ask Advisor (beta) can help diagnosis inside Google Ads UI — still verify with your conversion definition.

## Conversion, GA4, ROAS/CPA

- Define **one primary** conversion for bidding (Scout: `sign_up` / trial start). Secondary: engagement.
- Import GA4 key events into Ads **or** use Ads tag `send_to` conversion — avoid double-counting the same signup.
- Enhanced conversions / consented first-party data improve attribution under privacy constraints.
- Volume rule of thumb before tight tCPA/tROAS: enough conversions in the lookback (account-dependent; often 30+/month as a soft floor — state uncertainty).
- Use `normalize_ads_metrics` for CPA = cost/conversions, ROAS = value/cost, CTR, CPC.
- Scout early stage: prioritize **CPA to signup** and funnel quality over ROAS until paid revenue attribution is solid.

## UTM conventions (Scout)

| Param | Example |
| --- | --- |
| utm_source | `google` |
| utm_medium | `cpc` |
| utm_campaign | `scout21_search_brand` / `scout21_pmax_signups` |
| utm_term | `{keyword}` or literal |
| utm_content | ad/creative id or RSA label |

Landing paths: `/` and `/criar-conta` on the production apex host (`scout21.com.br`).

## Live data via MCP

When Google Ads / Composio tools are advertised:

1. List accessible customers; pick the **non-manager** client for metrics.
2. Prefer GAQL with date bounds and LIMIT; never request metrics on an MCC context.
3. Typical: campaigns → spend/conv → search terms / keywords QS → one campaign deep dive.
4. Connected Composio Google Ads accounts may include multiple customers — confirm which Scout 21 / Bruno account to use before mutating.

If MCP is unavailable, ask for Ads Editor CSV or UI screenshots and continue with the audit order.

## References

- `references/scout21-tracking.md` — env + funnel checklist
- Google Ads Help: Quality Score (answer/6167118), Performance Max (answer/10724817)
