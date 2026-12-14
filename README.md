# RoomSync

Snap a photo of your room. An AI vision model builds a 3D copy of it, finds the chores, and scores you when a later photo shows them done.

## How it works

- **One photo per scan.** `api/analyze.js` sends the photo, plus your still-open chores, to Claude (`claude-opus-5-5`, structured JSON output). The AI returns:
  - the room's objects, with rough positions and colors, used to build the 3D world in `src/components/World3D.jsx`
  - the chores it can see
  - which earlier chores are now done
  - a cleanliness rating from 0 to 100
- **Score (worked out on the server):** the points of each chore the AI confirms done (each chore's points are fixed when it is first found; at most 250 per scan), plus a bonus for beating your best cleanliness rating.
- **Users:** pick a unique username. `api/users.js` stores users and the leaderboard.

## Setup on Vercel

1. **Required:** Project Settings → Environment Variables → `GEMINI_API_KEY` (free from aistudio.google.com). Optional: `GEMINI_MODEL` to pick another Gemini model, or `ANTHROPIC_API_KEY` to use Claude instead.
2. **For a permanent leaderboard:** Storage / Marketplace → add **Upstash for Redis** to the project. It sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`. Without it, the leaderboard lives in memory and resets now and then.
3. Redeploy: `npx vercel --prod`

## Local dev

```bash
npm install
ANTHROPIC_API_KEY=... npm run dev
```

The Vite dev server also serves the `/api` functions.

The previous version of the app is kept in `_legacy/`, which is not built or deployed.

## Admin dashboard

Open `/admin` (for example https://roomsync-psi-five.vercel.app/admin) and log in with the admin password.
It shows player and scan totals, every player (edit a score or delete a player), and the latest scans.

Set it up: Vercel → Settings → Environment Variables → add `ADMIN_PASSWORD` (a long password only you know), then redeploy.
