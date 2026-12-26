# SATURN

**Plan your day. Find your calm.** A personal day planner and focus companion combining an illustrated workspace, a flexible task calendar, mood check-ins, and guided moments of rest.

[Try Saturn](https://scryingorb.github.io/saturn/) · [Design story](https://scryingorb.github.io/saturn/story/) · [Portfolio case study](https://scryingorb.dev/saturn/)

![Saturn's redesigned Today workspace, captured from the production Pages build](docs/screenshots/saturn-today.png)

## Design

Saturn brings daily planning and focused work together. The Today workspace puts the selected task and focus timer side by side, with a navigable calendar and quiet mood and weather controls. Its illustrated daylight and nightfall scenes establish a consistent visual identity across the planner, full-screen focus, breathing, and Ask Saturn views.

| Nightfall focus | Mobile planner |
| --- | --- |
| ![Nightfall focus session](docs/screenshots/saturn-night.png) | ![Mobile Today workspace](docs/screenshots/saturn-mobile.png) |

The screenshots above are from the built React application. The [design story](https://scryingorb.github.io/saturn/story/) documents the original experience, redesign decisions and responsive interactions.

## What you can do

- Plan tasks by day and category (Personal, Work, Wellness, Study), add or edit time and title, complete tasks, and undo removal.
- Navigate the week and month calendar. Work on a selected task without losing the timer when switching between views.
- Start, pause, resume, or reset focus sessions of 5, 15, 25, 45, or 60 minutes; take a short break and return to the remaining time.
- Complete a one-minute guided breathing session, switch between daylight and nightfall, and log one of five illustrated moods per day.
- Look up live weather by city or explicitly requested device location, or clear the saved city.
- Ask Saturn for a playful, built-in encouragement prompt. The redesigned interface answers locally; questions are not sent to an AI service.
- Personalize the display name, scene, and focus duration. Remove sample tasks without deleting your own.

Planning data and mood history persist in your browser on the current origin. Previous Saturn tasks and mood data migrate locally into the redesigned planner; unreadable or unavailable storage is protected rather than silently overwritten. Timers and Ask Saturn questions remain session-only. No account, cloud sync, or desktop installer is required or provided.

## Run locally

Requires Node.js 22.13+ and pnpm 11.25.0.

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd dev
```

Open **http://localhost:5173**. macOS/Linux users can use `pnpm` instead of `pnpm.cmd`.

### Production builds

```powershell
pnpm.cmd build:pages
pnpm.cmd preview:pages
```

The static output is `pages-dist/`. The GitHub Pages base path is `/saturn/`.

For the Worker-compatible Vinext build:

```powershell
pnpm.cmd build
pnpm.cmd start
```

Open **http://127.0.0.1:8787**. Keep `dist/client/` and `dist/server/` together. This starts a local Worker, not a deployment.

## Verification

```powershell
pnpm.cmd test
pnpm.cmd typecheck
pnpm.cmd lint
pnpm.cmd build:pages
pnpm.cmd build
pnpm.cmd check:cloudflare
node --experimental-strip-types scripts/check-weather.mjs
```

The redesign was checked against the approved interactive prototype on desktop and mobile. Its automated tests cover planner storage and migration, scheduling, timers, and existing service contracts. Browser checks exercise task editing and undo, calendar navigation, focus and breathing, preferences, weather failure handling, storage safety, and responsive widths.

## Privacy and deployment

City searches and requested coordinates go directly to Open-Meteo; location permission is requested only when you choose it. The app retains the last successful reading when applicable and does not invent live weather. The keyless Open-Meteo service is for non-commercial use; see its [documentation](https://open-meteo.com/en/docs) and [terms](https://open-meteo.com/en/terms).

The redesigned Ask Saturn interface is local-only. The repository retains the separately optional, server-side affirmation API for Worker deployments; it is not used by the redesigned interface. No secrets are needed for the planner or static build. Do not commit real credentials or publish server output to GitHub Pages. See [deployment details](docs/deployment.md) for the existing Worker endpoint, optional credential configuration, and reproducible production checks.

Built with React 19, TypeScript, Vite/Vinext and browser storage; published with GitHub Pages. Designed and developed by William Stinson.
