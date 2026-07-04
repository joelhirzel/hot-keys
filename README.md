# Hot Keys

A real-time typing race where every keystroke puts distance between you and a steadily accelerating fuse. This project refactors the original `Hot Keys.dc.html` prototype into a React frontend and Convex backend.

## What works

- Complete offline practice race with three simulated opponents
- Landing, lobby, countdown, arena, spectator, and results screens
- Configurable fuse speed, rival skill, and text set
- Responsive desktop/mobile UI with keyboard and reduced-motion support
- Convex room creation, joining, readiness, host start, reactive progress, authoritative finish state, and replay reset
- Shared, tested WPM, accuracy, room-code, and fuse calculations

## Run locally

```bash
npm install
npm run dev
```

The app starts in practice mode at `http://localhost:5173`. No account or backend is required for practice races.

## Connect Convex multiplayer

In a second terminal, run:

```bash
npx convex dev
```

Follow the Convex login/project prompts. The CLI writes `CONVEX_DEPLOYMENT` and `VITE_CONVEX_URL` to `.env.local`, generates the deployment-specific files in `convex/_generated`, and syncs the schema/functions. Restart Vite after the URL is written:

```bash
npm run dev
```

The status pill changes to **Convex connected**, and live room creation/joining becomes available. Open the room in two browser windows to race.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the React frontend |
| `npm run dev:backend` | Run and sync the Convex backend |
| `npm run build` | Typecheck and make a production build |
| `npm test` | Run game-logic tests |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview the production build |

## Project layout

```text
src/
  game/             Pure game calculations, content, and practice engine
  live/             Convex-backed multiplayer controller
  App.tsx           Shared screens and game UI
  styles.css        Responsive visual system and interaction states
convex/
  schema.ts         Rooms and players data model
  rooms.ts          Queries and validated room/race mutations
```

The original `Hot Keys.dc.html` and `support.js` are retained as the legacy prototype/reference. They are not loaded by the new app.

## Backend model

Convex owns durable multiplayer state: room codes, host identity, readiness, selected race text, start time, racer progress, and results. Keystrokes remain local for immediate feedback; the client batches progress to Convex every 140ms. The server clamps monotonic progress and computes burned/finished state from its own clock.

Anonymous players currently use a browser-local session ID. Before a public launch, add authentication, rate limiting, room expiry/cleanup, host migration, and abuse controls.
