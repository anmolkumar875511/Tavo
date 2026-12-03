# tavo

> **Plan trips together.**

Tavo is a collaborative travel planner. A group builds one multi-destination trip: they arrange days on an itinerary, see the route on a map, track spending, split costs fairly, and see each other's edits live.

<!-- Add a screenshot or GIF here: docs/screenshot.png -->

**Live demo:** _add your Vercel link_ · **Demo video:** _add your link_

## Features

**Core**
- Trips with dates, currency, budget, and invite links (roles: owner, editor, viewer)
- Role management: the owner can make a member an editor or viewer, or remove them. Members with expenses cannot be removed (make them a viewer instead)
- Destinations found by place search, with arrival and departure dates
- Day-by-day activities, with drag and drop to reorder
- Interactive map with numbered markers, route line, and popups
- Expenses by category, with totals against the budget
- Real-time collaboration: live updates, who is online, who edited last, and a warning when someone else saved first

**Smart features**
- **Route optimization.** Reorders stops to cut driving distance or time, and shows the saving before you apply it.
- **Expense split and settlement.** Equal or custom shares. Shows the fewest payments that clear everyone's balance.
- **Conflict detection.** Flags overlapping activities, unrealistic travel gaps, and overloaded days.
- **Recommendations.** Real nearby places, picked by an LLM to fit the free hours and remaining budget.
- **Budget alerts and charts.** Alerts at 80% and 100%. Charts by category, by day, and by person.

**AI Trip Draft ("Plan it for me")**
- **Describe it, review it, add it.** Type what you want (for example *5 days in Rajasthan with forts and good food*). Tavo builds a draft with stops, days and activities, using the trip's dates and budget. Nothing is saved until you review it: untick what you do not want, then add the rest.
- **Real places.** Every stop is looked up on the map, so it has real coordinates. With an OpenTripMap key, sightseeing and leisure activities must be real places from that list, and invented ones are dropped. Without a key they are kept but marked *Unverified*.
- **Works with your plan.** Stops already in the trip are kept and not repeated, and the draft fills the days after them. Activities can go straight into the plan, or become **proposals** for the group to vote on.
- **Budget aware.** The draft shows its estimated cost against the trip budget, and warns if it is over.

**Weather-aware days**
- **Forecast on every day.** Each day of a stop shows the high, low and chance of rain, from Open-Meteo (free, no key). Forecasts cover the next 16 days, so a trip further away shows them as it gets closer.
- **Weather warnings in the conflict check.** An outdoor activity (sightseeing or leisure) that meets rain, snow, a thunderstorm or heat of 40°C or more gets a warning, for example: *Rain is likely (80%) during “Amber Fort”. A better time is around 12:00*. It uses the hours the activity actually runs, not the whole day.
- **Never in the way.** If the weather service is down or turned off, the plan and the other conflict checks work exactly as before.

**Group decisions**
- **Propose and vote.** An editor can add an activity as a *proposal* instead of putting it straight in the plan. Editors and the owner vote yes or no (press again to take a vote back). The proposer starts with a yes.
- **Approve into the plan.** The owner can approve any time. An editor can approve once more than half of the voters said yes. Approved proposals become normal activities. Rejecting a proposal removes it.
- **Kept out until approved.** Open proposals do not count in conflict checks, the map, free-time suggestions, calendar export, the print page or public share links.

**Share and export**
- **Add to calendar.** Download the plan as an `.ics` file. It opens in Google, Apple and Outlook calendars. Stays are all-day events, activities keep their times, and importing the file again updates events instead of duplicating them.
- **Print or save as PDF.** A clean, paper-style page of the whole itinerary.
- **Public read-only link.** The owner creates a link for family and friends who are not members. They see the plan, and can add it to their calendar or print it. They never see expenses, budget, costs, notes or members. The owner can get a new link (the old one stops working) or stop sharing at any time.

**Polish**
- Loading skeletons, empty states, error states with retry, and toasts for failures
- Mobile-first layout: modals become bottom sheets, the plan switches between list and map
- Offline banner and a friendly crash page

## Architecture

Two separate apps that talk only through REST and Socket.io.

```
tavo/
├─ client/   React + Vite + Tailwind
├─ server/   Express + Mongoose
├─ docs/     DEPLOY.md, DEMO_SCRIPT.md
└─ render.yaml
```

### Server: MVC with a service layer

```
Request → Route → Middleware (auth, role, validate)
        → Controller → Service → Model (MongoDB)
        → View (serializer) → Response
```

| Layer | Job | Rule |
|---|---|---|
| Model | Mongoose schemas | No business logic |
| View | Shape of the JSON | Never send raw documents |
| Controller | Read request, call service, reply | Thin |
| Service | Business logic | No `req` or `res` |
| Middleware | Auth, roles, validation, errors | Reusable |
| `utils/*Rules.js` | Pure algorithms | No database, fully unit tested |

Sockets call the same services as REST, so there is one source of truth. Events say *what changed*, and the client refreshes from the REST endpoints.

### Client: MVC in React

| MVC | Folders | Job |
|---|---|---|
| Model | `api/`, `store/` | Data and API calls |
| View | `components/`, `pages/` | UI only, never calls the API |
| Controller | `hooks/` | Connects data to the UI (TanStack Query) |

## Algorithms in simple words

- **Route optimization.** Get a distance (or time) table between all stops from OSRM. If OSRM is down, use straight-line distance. Start at the first stop and always go to the nearest unvisited stop. Then improve with **2-opt**: reverse any piece of the route that makes it shorter, until nothing improves.
- **Settlement.** Add what each person paid and subtract their share. Positive means they should receive money, negative means they should pay. Then repeatedly make the biggest debtor pay the biggest creditor. This gives the fewest payments. All money is counted in whole cents, so nothing drifts.
- **Conflicts.** For each day, sort by start time. Overlap if one ends after the next starts. Travel gap if the estimated travel is longer than the free time. Overload if the day has more than 14 planned hours.
- **Recommendations.** Fetch real places from OpenTripMap. Ask the LLM to choose only from that list and answer as JSON. Validate the JSON, drop invented places, then filter by free hours and budget **in code**. Results are cached. If the LLM fails, show popular places instead.
- **Budget alerts.** Warn at 80% of the budget, and again when it is passed.
- **AI draft.** Four steps, and the code decides every fact: (1) the LLM suggests a route of stops and nights; (2) each stop is looked up with the geocoder, and stops that cannot be found, or are within 15 km of an existing stop, are dropped; (3) nights are fitted to the free days in code (extra nights are taken from the longest stop, spare nights are shared out); (4) one LLM call per stop, in parallel, plans each day, and the answer is cleaned in code: times kept inside the day, durations between 30 min and 8 h, overlaps removed, at most 4 activities a day, and named places checked against real places when available. A day you move between stops is a travel day: nothing is planned in the stop you leave, and the new stop starts at 16:00, so a draft never puts two cities in one day. The traveller's text is sent as a data field, never mixed into the instructions, and the answer is validated, so a tricked model can only produce a plan that still passes every check. When the draft is saved it is checked again from scratch before the first write, so a bad draft saves nothing. There is no database transaction, so a crash in the middle of saving could leave part of a draft.
- **Weather.** The forecast is per hour and in the place's own clock (`timezone=auto`), which is the same clock the itinerary uses, so an activity at 15:00 is matched to the 15:00 forecast hour. An outdoor activity is flagged if any of its hours has a 60%+ rain chance, the hours add up to 2 mm or more, there is a storm or snow code, or it is 40°C or hotter. The suggested time is the closest start hour where the same activity has none of these (on a tie, the later hour, because waiting out rain beats starting at 7). It does not check other activities, so the message says \"around\". Forecasts are cached for 3 hours per area (about 1 km), and two requests at the same moment share one call.
- **Voting.** Proposals are normal activities with `status: proposed` and a list of votes. A majority is more than half of the people who can vote (viewers cannot). Each person only changes their own vote, so two people voting at once never clash, and a vote does not change the activity version (open edit forms stay valid). If the title, time or cost of a proposal changes, the votes reset (except the proposer's yes), so nobody is voting on something that was swapped under them. The server decides who can approve and sends that as `canApprove`, so the client never repeats the rule. Activities saved before voting existed have no status, so queries use "not proposed" instead of "confirmed".
- **Calendar export.** Itinerary times are "floating" (stored and shown as UTC), so events are written without a timezone. 9:00 stays 9:00 wherever the traveler is. Each event has a stable id, and edits raise a `SEQUENCE` number, so calendar apps treat a re-import as an update.
- **Share links.** The token is 24 random bytes (192 bits), so it cannot be guessed. A malformed token is rejected before any database lookup. A wrong, malformed or turned-off token all give the same 404. Public responses are `no-store`, so turning a link off works at once. The public view is built field by field from an allow list.

## Setup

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

### Environment variables

| Variable | Where | Needed | Notes |
|---|---|---|---|
| `MONGO_URI`, `JWT_SECRET` | server | yes | |
| `CLIENT_URL` | server | in production | Comma separated for several origins |
| `OPENTRIPMAP_KEY` | server | no | Without it, "Suggest" says unavailable, and AI drafts mark named places as unverified |
| `AIPIPE_TOKEN`, `LLM_MODEL` | server | no | Without them, "Suggest" shows popular places, and "Plan it for me" says it is not set up |
| `OSRM_URL`, `NOMINATIM_*` | server | no | Free public defaults |
| `WEATHER_ENABLED`, `WEATHER_URL` | server | no | Open-Meteo, on by default. `WEATHER_ENABLED=false` turns weather off |
| `VITE_API_URL`, `VITE_SOCKET_URL` | client | yes | |

The LLM token stays on the server. The client never sees it.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Server and client together |
| `npm test` | Server tests (Node's built-in runner) |
| `npm run lint` | ESLint |
| `npm run build` | Production client build |
| `npm run seed` | Replace the demo trip and accounts |

## Testing

`npm test` runs about 260 tests with no database and no network:

- **Rules** (pure functions): optimizer, settlement, split, conflicts, budget, itinerary, recommendations, calendar file, voting rules, weather rules, draft rules
- **Services**: auth, trips, itinerary, expenses, settlements, optimize, conflicts, recommendations, collaboration, and the OSRM, OpenTripMap, Nominatim and LLM clients. Models and `fetch` are replaced with fakes.
- **API** (real Express app over HTTP): health, headers, CORS, validation, login, role checks (a viewer cannot add expenses), hidden trips (a stranger gets 404), and share links (only the owner manages them, public data has no private fields)
- **Seed data**: the demo trip really contains a conflict, a poor route, and an 84% budget alert

Not covered by automated tests: the React UI and live Socket.io between two browsers. Check those by hand:

- [ ] Two browsers on one trip: an edit in one shows in the other
- [ ] A viewer sees no edit buttons
- [ ] Roles: as owner, make an editor a viewer in the Members tab. In their window the edit buttons disappear at once. Remove them and check they are sent to the home page with a message
- [ ] Phone width: bottom-sheet modals, list/map switch, no sideways scrolling
- [ ] AI draft: on an empty trip press *Plan it for me*, describe a trip, and check the review screen shows stops with real map places. Untick one activity and one stop, add the rest, and check the map and plan match
- [ ] AI draft: with 2 or more editors choose *Propose to group*, and check the activities appear as proposals with a first yes vote
- [ ] AI draft: on a trip that already has stops, make a draft and check it starts after the last stop and does not repeat it
- [ ] Weather: open a stop whose days are in the next 16 days and check the temperature and rain chance show on each day. Open a trip further away and check the note about forecasts appears
- [ ] Weather: plan an outdoor activity on a rainy hour (or lower the rain limit in `weatherRules.js`) and check the warning and the better time show on the card
- [ ] Voting: as Meera, vote on a proposal. In Aarav's window the count changes live. Isha (viewer) sees the votes but has no buttons
- [ ] Voting: approve a proposal, and check it leaves the dashed style, appears on the map, and counts in conflict checks
- [ ] Share: create a link, open it in a private window (no login) and see the plan. Stop sharing, reload, and see "not available"
- [ ] Calendar: import the `.ics` into Google Calendar and check the times match the app
- [ ] Print: open "Print or save as PDF", and check the preview has no menus and no day split across pages

## API overview

Base path `/api/v1`. All routes except `auth/*` and `health` need `Authorization: Bearer <token>`.

| Area | Routes |
|---|---|
| Auth | `POST /auth/register` · `POST /auth/login` · `GET /auth/me` |
| Trips | `GET/POST /trips` · `POST /trips/join` · `GET/PATCH/DELETE /trips/:id` |
| Members | `PATCH /trips/:id/members/:userId` (`{ "role": "editor" or "viewer" }`, owner) · `DELETE /trips/:id/members/:userId` (owner) |
| Itinerary | `GET /trips/:id/itinerary` · `POST /trips/:id/destinations` · `PATCH /trips/:id/destinations/reorder` · `PATCH/DELETE /destinations/:id` · `POST /trips/:id/activities` · `PATCH /trips/:id/activities/reorder` · `PATCH/DELETE /activities/:id` |
| Voting | `PUT /activities/:id/vote` (`{ "value": 1, -1 or 0 }`) · `POST /activities/:id/approve` |
| Expenses | `GET/POST /trips/:id/expenses` · `GET /trips/:id/summary` · `PATCH/DELETE /expenses/:id` |
| Insights | `POST /trips/:id/optimize` · `GET /trips/:id/conflicts` · `GET /trips/:id/recommendations` |
| Settle | `GET/POST /trips/:id/settlements` · `DELETE /settlements/:id` |
| AI draft | `POST /trips/:id/draft` (editor, makes the draft, saves nothing) · `POST /trips/:id/draft/apply` (editor, saves a reviewed draft) |
| Weather | `GET /trips/:id/weather` (any member) |
| Share and export | `GET /trips/:id/calendar.ics` (any member) · `POST/DELETE /trips/:id/share` (owner) |
| Public (no login) | `GET /public/trips/:token` · `GET /public/trips/:token/calendar.ics` |
| Places | `GET /places/search?q=` |

Socket events: `itinerary:updated`, `expense:updated`, `trip:updated`, `member:joined`, `member:updated`, `member:removed`, `presence:update`.

## Deployment

Vercel (client), Render (server), MongoDB Atlas (database). Step by step in [docs/DEPLOY.md](docs/DEPLOY.md).

## Future work

- Per-category budget limits
- Offline editing with sync
- Share a read-only public link
- Flights and hotels as typed bookings
- Push or email reminders
