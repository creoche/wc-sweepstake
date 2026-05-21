# World Cup 2026 Sweepstake 🏆

Single-page React app for running a 48-team World Cup sweepstake. The organiser
holds the source of truth in their browser; players see a read-only share view
that auto-refreshes with the latest snapshot and live scores.

Live: https://wc-sweepstake.vercel.app/

## Features

- **Tiered draw** with a ceremony-style reveal modal (auto-play or click-by-click)
- Handles **any participant count** — distributes all 48 teams with at most a
  1-team difference between players, rotating "first served" across pots for
  fairness
- **Multi-instance** support — run separate sweepstakes for work, family, pub
  etc. via `?instance=<name>`; each has its own data, share link and snapshot
- **PPT-based scoring** — points per team normalises rankings across uneven
  team counts. Aggregate points shown as a secondary column
- **Three prizes** (🏆 Overall, 📊 Top Scorer, 🥄 Wooden Spoon) with structured
  tie-break rules and an organiser-triggered coin-flip when needed
- **Live scores** from TheSportsDB (free, no key), 45s polling. Share viewers
  poll the API themselves so updates flow without the organiser doing anything
- **Cloud publishing** to Vercel Blob (private) with a single click
- **Share mode** (`?share`) hides Setup + Admin, shows Dashboard + Fixtures
  only — perfect for player-facing links
- **Host country theming** — USA/Mexico/Canada tri-stripe and palette
- **External links** (BBC Sport, FIFA) for full fixture detail

## Run locally

```bash
npm install
npm run dev      # http://localhost:5180
npm run build    # outputs to dist/
```

Cloud publish requires a Vercel deployment — locally, the app falls back to
downloading a `data.json` you can drop into `public/` for a redeploy.

## Deploy to Vercel

```bash
npm i -g vercel
vercel deploy --prod
```

### One-time setup for cloud publishing

1. After the first deploy, open the project in the Vercel dashboard.
2. **Storage** → create a **Blob** store (private/restricted is fine) and
   connect it to the project. This auto-adds `BLOB_READ_WRITE_TOKEN` to all
   environments.
3. **Settings → Environment Variables** → add `PUBLISH_TOKEN` with any secret
   string of your choice (this is the password the organiser types into the
   Admin UI to publish).
4. Redeploy so the new env vars take effect.

## Workflow

1. **Organiser** opens the deployed URL (no `?share`).
   - Use the 📋 dropdown in the header to switch / create instances.
   - **Setup** — add players, then 🎬 *Start the draw* to launch the reveal.
   - **Admin** — manual results overrides, scoring tweaks, tie-break coin-flip.
2. **Publish a snapshot**: Admin → *Share with players* → enter your
   `PUBLISH_TOKEN` → **☁ Publish to cloud**. The button pushes the current
   state to Vercel Blob.
3. **Players** open the share URL:
   `https://your-app.vercel.app/?share&instance=<your-instance>`
   They see Dashboard + Fixtures (auto-refreshing) with their own per-instance
   filter saved between visits.

After the initial publish, the organiser only needs to re-publish for:
- Scoring rule changes
- Manual match corrections
- Coin-flip tie-break decisions
- Adding/removing players

Live scores during matches flow automatically — share viewers poll the football
API themselves and merge it with the snapshot.

## How it all fits together

```
┌──────────────────┐  Bearer PUBLISH_TOKEN   ┌─────────────────────┐
│  Organiser UI    │ ──────────────────────▶ │  /api/publish       │
│  (Setup/Admin)   │                         │  → @vercel/blob     │
└──────────────────┘                         └──────────┬──────────┘
                                                        │
                                              ┌─────────▼─────────┐
                                              │  Vercel Blob      │
                                              │  sweepstake-      │
                                              │  <instance>.json  │
                                              └─────────┬─────────┘
                                                        │
┌─────────────────┐  poll snapshot every 30s ┌──────────▼──────────┐
│ Player browsers │ ◀──────────────────────── │  /api/snapshot     │
│ (?share view)   │                            │  (instance-scoped) │
│                 │  poll football API 45s    └────────────────────┘
│                 │ ◀──── TheSportsDB ── live scores & fixtures
└─────────────────┘
```

## Scoring & tie-breaks

- **Group stage**: configurable points for win / draw (default 1 / 0.5)
- **Knockout**: configurable points per stage reached (R32 → R16 → QF → SF →
  Final → Champion)
- **Primary rank** is points-per-team (PPT), so uneven team counts compete
  fairly. Aggregate shown alongside.

Tie-breaks (in order, reversed for the wooden spoon):

1. Most teams alive
2. Furthest stage reached by a single team
3. Best goal-difference per team
4. Most goals-for per team
5. Coin flip — triggered manually from Admin

## File structure

```
api/
  publish.js          POST /api/publish — writes snapshot to Blob
  snapshot.js         GET  /api/snapshot — reads snapshot from Blob
public/
  data.json           static fallback snapshot
src/
  components/         Layout, DrawReveal, InstanceSwitcher
  data/               48-team default roster
  lib/                draw, scoring, storage, footballApi, store, instance
  pages/              Dashboard, Setup, Fixtures, Admin
vercel.json           Cache-Control on /data.json
```
