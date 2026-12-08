# Ray's EV Service — Website

Mobile Tesla repair and diagnostics across Southern California (within 100 miles of Eastvale). Built with Next.js 15, Sanity CMS, Tailwind CSS, deployed on Vercel.

## Stack

- **Framework**: Next.js 15 (App Router)
- **CMS**: Sanity v3 — studio at `/studio`
- **Styling**: Tailwind CSS v3
- **Fonts**: Oswald (display) + Source Sans 3 (body) via next/font/google
- **Deployment**: Vercel

## Pages & Routes

| Route | Description |
|---|---|
| `/` | Home |
| `/services` | Services & pricing |
| `/coverage` | Coverage map & ZIP fee checker (100-mile radius from Eastvale) |
| `/service-area/[city]` | Regional & city service-area pages |
| `/ev-guide` | New owners guide |
| `/blog` | Blog index |
| `/blog/[slug]` | Individual blog post |
| `/about` | About Ray |
| `/contact` | Contact & booking form |
| `/api/contact` | Contact form API endpoint (Turnstile verification + Resend email) |
| `/gear` | Ray's gear recommendations (placeholder — hidden from nav until launch) |
| `/studio` | Sanity CMS studio |

## Getting started

```bash
npm install
cp .env.example .env.local
# Fill in NEXT_PUBLIC_SANITY_PROJECT_ID and other keys
npm run dev
```

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Yes | From sanity.io/manage |
| `NEXT_PUBLIC_SANITY_DATASET` | No | Defaults to `production` |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | For coverage page | Maps JavaScript API key |
| `RESEND_API_KEY` | For contact form | Resend API key used by `/api/contact` |
| `CONTACT_FROM_EMAIL` | For contact form | Verified sender address in Resend (e.g. `Ray's EV Service <noreply@raysevservice.com>`) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | For contact form | Cloudflare Turnstile site key (client widget) |
| `TURNSTILE_SECRET_KEY` | For contact form | Cloudflare Turnstile secret key (server verification in `/api/contact`) |

## Sanity schema types

- **siteSettings** — Singleton for phone, email, normal hours, extended-hours fee, and travel-ring fees (falls back to `siteConfig.ts` / `serviceArea.ts`)
- **service** — Services & pricing, category group, included bullet items, and card icon (editable without code)
- **blogPost** — Blog posts with rich body (`specTable`, `inlineImage`, `fieldNote`, `warningNote`, `faultCodeBlock`, `checklist`, `serviceCTA`)
- **gear** — Ray's gear recommendations with Amazon affiliate links

## Brand

- Green: `#1A5C00`
- Blue: `#2B5FA6`
- Amber: `#F5A623`
- Display font: Oswald
- Body font: Source Sans 3

## Contact

Ray Novelo · (951) 622-6222 · RaysEVService@gmail.com · raysevservice.com
