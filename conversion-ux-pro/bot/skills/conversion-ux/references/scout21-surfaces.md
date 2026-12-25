# Scout 21 conversion surfaces (quick map)

## Landing sections (order in `LandingPage.tsx`)

1. `LandingNav` — signup / login / calculator / blog
2. `Hero` — brand, outcome H1, primary CTA → `/criar-conta`, ranking screenshot
3. `Audience`
4. `PainPoints`
5. `ThreeQuestions` — mid-page CTAs
6. `AiAssistant`
7. `TelegramAthlete` — no-install athlete path
8. `FeatureGrid`
9. `SocialProof`
10. `HowToStart`
11. `FreeTrial`
12. `Faq` (+ JSON-LD in page shell)
13. `FinalCta`
14. `LandingFooter`

## Signup fields (`SignUp.tsx`)

- name, email (blur availability check), password, **teamName optional in UI** (autofills `Equipe de [nome]` if empty — backend still requires ≥2 chars), acceptedTerms
- Microcopy mirrors hero: brand SCOUT21 + outcome H1 + “Sem cartão · Produto completo · Cancele quando quiser”
- CTA: “Começar teste de 30 dias”
- Events: signup success → `trackSignupCompleted`

## Suggested activation wins

- Add/import roster (elenco)
- Prepare first match
- Complete one live scout event
- Athlete replies via Telegram wellness
