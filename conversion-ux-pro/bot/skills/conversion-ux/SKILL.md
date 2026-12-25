---
description: "Load for Scout 21 conversion audits, landing redesigns, signup/trial friction, in-app activation, CTA/trust/speed work, or A/B test plans."
---

# Conversion UX playbook (Scout 21)

Use this skill when auditing or redesigning marketing/app UX for conversion.
Ground advice in the research brief + live product files. Cite assumptions when
metrics are missing.

## Scout inventory (do not invent paths)

| Surface | Path |
| --- | --- |
| Landing shell | `21Scoutpro/components/landing/LandingPage.tsx` |
| Hero | `…/landing/sections/Hero.tsx` |
| Nav / footer | `LandingNav.tsx`, `LandingFooter.tsx` |
| Proof / trial / FAQ / final CTA | `SocialProof.tsx`, `FreeTrial.tsx`, `Faq.tsx`, `FinalCta.tsx` |
| Signup | `21Scoutpro/components/SignUp.tsx` (`/criar-conta`) |
| Onboarding | `FirstMatchOnboarding.tsx`, `OnboardingChecklist.tsx` |
| Analytics | `21Scoutpro/utils/analytics.ts` (`cta_signup_click`, `signup_completed`) |
| Shots | `21Scoutpro/public/shots/` |

Primary funnel: **landing → `/criar-conta` → trial → first win** (elenco / preparar partida / scout ao vivo / wellness Telegram).

Tokens: black/zinc background, cyan `#00f0ff` primary CTA, `landing-headline` / `landing-body-medium` classes.

## Audit order (always)

1. **Goal** — one primary metric (usually signup or activation).
2. **Hero** — brand-first, outcome headline, one CTA, real product visual, mobile.
3. **Trust** — specific proof + objection microcopy near asks.
4. **Friction** — form fields, verify gates, competing nav exits.
5. **Activation** — empty states / checklist to first win.
6. **Speed** — LCP candidate, INP on CTA, CLS on fonts/frames.
7. **Measurement** — `where` labels on CTAs; signup event fires.

Call `score_conversion_audit` with honest checklist booleans, then rank fixes.

## Landing redesign patterns

- Keep section jobs singular (Audience, PainPoints, HowToStart, …).
- Rewrite feature grids into **benefit → proof screenshot** pairs.
- Do not add hero stat strips, schedule widgets, or promo chips.
- Secondary paths (blog, JP7 calculator) stay visually quieter than trial CTA.
- Preserve FAQ JSON-LD if editing FAQ content.

## Signup / trial

- Prefer minimum fields; consider deferring `teamName` if analytics show drop-off.
- Keep terms checkbox accessible; inline password rules (already mirrored from backend).
- Microcopy must match reality (30 days, no card).
- After signup: point to one activation action — do not dump full product tour.

## In-app conversion

- Empty states sell the next useful action.
- Trial banners: clear value of upgrading + path back to work.
- Permission priming at need-time with why-copy.
- Progressive disclosure over multi-step modal mazes.

## A/B discipline

Use `draft_ab_hypothesis`. First backlog for Scout:

1. Hero headline outcome variants.
2. CTA copy / friction microcopy.
3. Earlier social proof.
4. Signup field reduction.
5. Sticky mobile CTA.

## Design gate

Before visual implementation, call `check_scout_design_rules`. Fail closed on purple/cream AI looks, inset hero cards, badge overlays, and brand-weak heroes.

## Design references

- Prefer the live production marketing site + `/shots` product screenshots.
- Mobbin / Composio MCP when available; if Mobbin returns a paid-plan error, report it and continue without gallery refs.
- Research summary: Project `docs/conversion-ux-research.md`.

## Implementation etiquette

- Touch the smallest set of React files.
- Keep analytics hooks; extend `where` deliberately.
- No secrets in copy or commits.
- Do not merge or deploy unless Bruno explicitly asks.
