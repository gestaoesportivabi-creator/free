# Scout 21 — Ads + GA4 tracking checklist

## Env

| Variable | Role | Production status |
| --- | --- | --- |
| `VITE_GA4_ID` | GA4 measurement ID | Set: `G-JDLX263HXT` |
| `VITE_GOOGLE_ADS_ID` | AW- account / tag | Missing / commented in `.env.production` |
| `VITE_GOOGLE_ADS_CONVERSION_ID` | `AW-…/label` for gtag `conversion` | Missing / commented |

Code: `21Scoutpro/utils/analytics.ts`, `21Scoutpro/.env.example`, `docs/CHECKLIST_EMAIL_GA4.md`.

## Funnel events

1. Page view (gtag / GA4).
2. Consent Accept → unlocks `ad_storage` + analytics.
3. Signup success → `signup_completed` + `sign_up` (beacon).
4. Optional Ads conversion when `VITE_GOOGLE_ADS_CONVERSION_ID` is defined.

## Recommended ops sequence

1. Vercel: set Ads env vars after creating the conversion action.
2. GA4: key event on `sign_up`.
3. Link GA4 property to Google Ads.
4. Import or tag-based conversion — pick one primary path.
5. Tag Assistant + Ads “conversion status” green before scaling budget.
6. Search Console verified for scout21.com.br (organic + brand hygiene).
