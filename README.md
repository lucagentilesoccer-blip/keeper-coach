# Keeper Coach

Goalkeeper strength training, quad recovery, and match tracking — built for Luca.

## Cost: $0

- **Hosting (Netlify)**: free tier, no card required.
- **Everything in the app**: workouts, quad tracking, soccer log, goals,
  GK tests, PRs, and history all run entirely in your browser — no API,
  no cost, no account beyond GitHub + Netlify (both free).
- **Coach AI chat**: shown as "Coming Soon" (last tab, far right). It's
  turned off (`COACH_ENABLED = false` in `src/App.jsx`) so the app needs
  no API key and costs nothing to deploy or run.

## Turning Coach chat on later (optional, small cost)

Whenever you're ready:

1. Get an API key at console.anthropic.com (new accounts get some free
   starting credit).
2. In Netlify → Site settings → Environment variables, add
   `ANTHROPIC_API_KEY` = your key.
3. In `src/App.jsx`, change `const COACH_ENABLED = false;` to `true`.
4. Push the change to GitHub — Netlify auto-deploys.

Until you do that, the app costs nothing to run, ever.

## Local development

```bash
npm install
npm run dev
```

## Deploy to Netlify (free)

1. Push this folder to a GitHub repo (GitHub is free).
2. In Netlify: "Add new site" → "Import an existing project" → pick the repo.
   Build settings are already configured in `netlify.toml`.
3. Deploy. No environment variables needed for this version.
4. Open your `*.netlify.app` URL on your phone → Add to Home Screen.

## Notes

- All training/injury/soccer data lives in the browser's localStorage —
  it stays on whichever device you use, no sync between devices.
- The app is a PWA: installable, full-screen, works offline for anything
  already loaded.
