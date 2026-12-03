# tavo

> **Plan trips together.**

Tavo is a collaborative travel planner. A group builds one multi-destination trip: they arrange days on an itinerary, see the route on a map, track spending, split costs fairly, and see each other's edits live.

<!-- Add a screenshot or GIF here: docs/screenshot.png -->

**Live demo:** _add your Vercel link_ · **Demo video:** _add your link_

## Features

- **Trips and roles.** Invite by code. Roles: owner, editor, viewer.
- **Itinerary and map.** Destinations and day-by-day activities with drag and drop, shown on an interactive map with the route.
- **Expenses and settle.** Equal or custom splits, budget alerts at 80% and 100%, and the fewest payments to clear everyone's balance.
- **Group decisions.** Propose an activity, vote, and approve it into the plan.
- **Real-time.** Live updates, who is online, who edited last, and a warning when someone else saved first.
- **Route optimization.** Reorders stops to cut distance or time, and shows the saving before you apply it.
- **Conflict detection.** Flags overlaps, unrealistic travel gaps, overloaded days, and bad weather for outdoor plans.
- **Weather.** Daily forecast on each day of a stop, from Open-Meteo.
- **Recommendations.** Real nearby places, picked by an LLM to fit the free hours and budget.
- **AI trip draft ("Plan it for me").** Describe a trip, review the draft, then add it. Nothing is saved until you approve.
- **Share and export.** Calendar file (`.ics`), print or save as PDF, and a public read-only link that never shows money, members or notes.

## Tech stack

| Part | Technology |
|---|---|
| Client | React 18, Vite, Tailwind CSS, TanStack Query, Zustand, Leaflet |
| Server | Node.js 20+, Express, MongoDB with Mongoose, Socket.io, Zod, JWT |
| Services | OSRM (routing), Nominatim (places), Open-Meteo (weather), OpenTripMap and an LLM (both optional) |

## Quick start

You need Node 20+ and MongoDB (local, or a free Atlas cluster).

```bash
git clone <your-repo> tavo && cd tavo
npm install

cp server/.env.example server/.env      # set MONGO_URI and JWT_SECRET
cp client/.env.example client/.env

npm run seed      # optional: demo trip and accounts
npm run dev       # API on :5000, client on :5173
```

**Demo accounts** (password `tavo-demo-1`): `aarav@tavo.demo` (owner), `meera@tavo.demo` and `kabir@tavo.demo` (editors), `isha@tavo.demo` (viewer). Invite code: `DEMOTRIP`.

## Configuration

| Variable | Where | Needed | Notes |
|---|---|---|---|
| `MONGO_URI`, `JWT_SECRET` | server | yes | |
| `CLIENT_URL` | server | in production | Comma separated for several origins |
| `VITE_API_URL`, `VITE_SOCKET_URL` | client | yes | |
| `OPENTRIPMAP_KEY` | server | no | Without it, "Suggest" says unavailable and AI drafts mark named places as unverified |
| `AIPIPE_TOKEN`, `LLM_MODEL` | server | no | Without them, "Suggest" shows popular places and "Plan it for me" says it is not set up |
| `OSRM_URL`, `NOMINATIM_*`, `WEATHER_*` | server | no | Free public defaults. `WEATHER_ENABLED=false` turns weather off |

The LLM token stays on the server. The client never sees it.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Server and client together |
| `npm test` | Server tests (about 260, no database, no network) |
| `npm run lint` | ESLint |
| `npm run build` | Production client build |
| `npm run seed` | Replace the demo trip and accounts |

## Project structure

```
tavo/
├─ client/   React + Vite + Tailwind
├─ server/   Express + Mongoose (routes, controllers, services, models, views)
├─ docs/     Guides and references (below)
└─ render.yaml
```

The server follows `Route → Middleware → Controller → Service → Model → View`. Controllers stay thin, services hold the business logic, and the hard rules are pure functions in `server/src/utils/` that are fully unit tested. Sockets only announce what changed, and the client refreshes from the REST API.

## Documentation

| File | What is in it |
|---|---|
| [docs/TECHNICAL_REPORT.md](docs/TECHNICAL_REPORT.md) | Architecture, data model, security, realtime, design system, limitations |
| [docs/API.md](docs/API.md) | Every REST endpoint and Socket.io event |
| [docs/ALGORITHMS.md](docs/ALGORITHMS.md) | How optimization, settlement, conflicts, weather, voting and the AI draft work |
| [docs/TESTING.md](docs/TESTING.md) | What the tests cover, and the manual checklist |

## Future work

- Per-category budget limits
- Offline editing with sync
- Flights and hotels as typed bookings
- Push or email reminders