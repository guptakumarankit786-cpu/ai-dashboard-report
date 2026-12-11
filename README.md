# AI Dashboard Report

Tracks how AI engines (ChatGPT, Perplexity, Gemini, Claude, and more to come) mention, rank and cite a brand against its competitors. See [docs/REVERSE-ENGINEERING.md](docs/REVERSE-ENGINEERING.md) for the product teardown, metric formulas and roadmap.

## Setup

1. `npm install`
2. Create a Supabase project and run the files in `supabase/migrations/` in order in its SQL editor. In Auth > URL Configuration, add `<your-site>/auth/callback` as a redirect URL.
3. Copy `.env.example` to `.env.local` and fill in the Supabase keys, `CRON_SECRET`, and an API key for each engine you want tracked.
4. Start the app with `npm run dev`.

## How it works

- `GET /api/runs` (daily via Vercel Cron, see `vercel.json`) asks every active prompt on every enabled engine. It then stores the answer, the brands found (with position and sentiment) and the cited sources.
- `src/lib/engines/`: one file per engine. To add one, implement `Engine` and register it in `index.ts`.
- `src/lib/extract.ts`: brand detection and sentiment scoring.
- `src/lib/metrics.ts`: visibility, position, share of voice, sentiment, citation rate, leaderboard and top sources.

To trigger a run locally:

```
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/runs
```

## Scripts

- `npm test` runs the unit tests (vitest).
- `npm run build` makes a production build.
- `npm run lint` runs ESLint.
