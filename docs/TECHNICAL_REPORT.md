# Tavo: Technical Report

> **Plan trips together.** A collaborative travel planner for groups.

This report explains how Tavo is built, why it is built that way, and where its limits are. For endpoint details see [`API.md`](./API.md). For deployment steps see [`DEPLOY.md`](./DEPLOY.md).

---

## 1. Overview

A group builds one multi-destination trip together. They arrange days on an itinerary, see the route on a map, track spending, split costs fairly, vote on ideas, and see each other's edits live.

**Main features**

| Area | What it does |
|---|---|
| Trips and roles | Invite by code. Roles: owner, editor, viewer |
| Itinerary | Destinations and day-by-day activities, with drag and drop |
| Map | Numbered markers, route line, popups (Leaflet) |
| Expenses and settle | Equal or custom splits, budget alerts at 80% and 100%, fewest payments to clear balances |
| Group decisions | Propose an activity, vote, approve into the plan |
| Smart features | Route optimization, conflict detection, weather-aware days, place recommendations, AI trip draft |
| Sharing | Calendar export (`.ics`), print page, public read-only link |
| Realtime | Live updates, who is online, who edited last |

---

## 2. Tech stack

| Layer | Technology |
|---|---|
| Client | React 18, Vite 5, React Router 6, TanStack Query 5, Zustand 5, Tailwind CSS 3, Axios, `@dnd-kit`, Leaflet and react-leaflet, socket.io-client |
| Server | Node.js 20 or newer, Express 4, Mongoose 8 (MongoDB), Socket.io 4, Zod, JSON Web Tokens, bcryptjs, Helmet, CORS, express-rate-limit |
| External services | OSRM (road routing), Nominatim (place search and geocoding), Open-Meteo (weather, free, no key), OpenTripMap (real places, optional key), an OpenAI-compatible LLM endpoint through AIPipe (optional token) |
| Tooling | npm workspaces, ESLint 9, Prettier, Node's built-in test runner, GitHub Actions |
| Hosting | MongoDB Atlas (database), Render (API and sockets), Vercel (client) |

---

## 3. Repository layout

```
tavo/
├── client/                  React app (Vite)
│   └── src/
│       ├── api/             One file per resource. Thin Axios calls
│       ├── hooks/           TanStack Query hooks and realtime hook
│       ├── store/           Zustand: auth, toasts, UI selection
│       ├── routes/          Router, route guards
│       ├── pages/           One file per screen
│       ├── components/      ui/, layout/, itinerary/, expenses/, settle/,
│       │                    trips/, draft/, map/, charts/, share/
│       ├── socket/          Socket client and event names
│       ├── utils/           Pure helpers (format, dates, conflicts, votes ...)
│       └── styles/          tokens.css (design tokens), index.css (theme)
├── server/
│   ├── src/
│   │   ├── config/          env, constants, database connection
│   │   ├── routes/          URL to middleware to controller wiring
│   │   ├── validators/      Zod schemas for request bodies and queries
│   │   ├── controllers/     HTTP only: read request, call service, send response
│   │   ├── services/        Business logic and external API clients
│   │   ├── models/          Mongoose schemas
│   │   ├── views/           Response shapes (what the client may see)
│   │   ├── middlewares/     auth, role checks, validation, error handler
│   │   ├── sockets/         Realtime: auth, rooms, presence, publish
│   │   ├── utils/           Pure rules (no database, no network)
│   │   └── seed/            Demo data
│   └── tests/               Rules, services and HTTP tests (api/, services/, helpers/)
├── docs/                    Report, API reference, algorithms, testing, deploy guide, demo script
├── render.yaml              Render blueprint
└── .github/workflows/ci.yml Lint, test, build on every push and pull request
```

---

## 4. Architecture

Two separate apps. They talk only through REST (`/api/v1`) and Socket.io.

```
        ┌────────────────────────────┐
        │   Browser (React + Vite)   │
        │  React Query  ·  Zustand   │
        └──────┬──────────────┬──────┘
          REST │              │ Socket.io (live events)
               ▼              ▼
        ┌────────────────────────────┐
        │     Express server         │
        │ routes → validators →      │
        │ controllers → services     │
        └──────┬──────────────┬──────┘
               │              │
               ▼              ▼
          MongoDB        OSRM · Nominatim · Open-Meteo
                         OpenTripMap · LLM (optional)
```

### 4.1 Server layers

Each request goes through the same path, and each layer has one job.

| Layer | Responsibility | Must not |
|---|---|---|
| **Route** | Maps a URL and method to a chain of middleware and a controller. Sets the rate limit and the minimum role | Hold logic |
| **Validator** | A Zod schema checks and cleans the body or query. Failures become a `400` with per-field messages | Touch the database |
| **Controller** | Reads the request, calls a service, picks the status code, sends the response, and records a realtime change | Contain business rules |
| **Service** | Business logic and calls to other systems (database, routing, weather, LLM) | Know about HTTP |
| **Model** | Mongoose schema and indexes | Contain logic |
| **View** | Builds the exact JSON the client may see | Query anything |
| **Utils (pure rules)** | Decisions as plain functions: budget status, vote tally, split math, conflict checks, route ordering, draft limits, calendar text | Use the database or network |

This split is the main design decision. Almost every rule that can be wrong (money, votes, permissions on the plan, conflicts) lives in a pure function that is easy to test.

### 4.2 Client structure

- **Server state** lives in TanStack Query. Each hook (`useTrip`, `useItinerary`, `useExpenses`, `useSettlements`, `useInsights`) owns one query key and refreshes after changes.
- **Client state** is small and lives in Zustand: the auth session, toasts, and which destination is selected.
- **Realtime** is handled by `useTripRealtime`. When another member changes something, it invalidates the right queries, so the screen refetches from the REST API. Sockets never carry the data itself.
- **Code splitting:** the map (`TripMap`) is loaded lazily with `React.lazy`, so Leaflet is not in the first download.
- **Responsive behaviour:** on phones the plan switches between List and Map, and modals become bottom sheets.

---

## 5. Data model

Six MongoDB collections.

| Collection | Key fields | Notes |
|---|---|---|
| `User` | `name`, `email` (unique), `passwordHash` | `passwordHash` is `select: false`, so it is never loaded by accident |
| `Trip` | `title`, `startDate`, `endDate`, `budget`, `currency`, `members[{userId, role}]`, `inviteCode` (unique), `shareToken`, `version`, `lastEditedBy`, `lastEditedAt` | Index on `members.userId`. `shareToken` has a partial unique index, so trips without a link do not collide |
| `Destination` | `tripId`, `name`, `lat`, `lng`, `order`, `arrivalDate`, `departureDate`, `version` | Indexed by `tripId` |
| `Activity` | `tripId`, `destinationId`, `title`, `category`, `start`, `end`, `cost`, `notes`, `order`, `status`, `proposedBy`, `votes[{userId, value}]`, `version` | Index on `tripId, destinationId, start`. Old activities with no status count as confirmed |
| `Expense` | `tripId`, `title`, `amount`, `category`, `paidBy`, `splitAmong[{userId, share}]`, `date`, `version` | Indexed by `tripId` |
| `Settlement` | `tripId`, `fromUserId`, `toUserId`, `amount`, `settledBy`, `settledAt` | Only payments that really happened. Pending payments are calculated, never stored |

Members are embedded in the trip. A trip has a handful of members, so this keeps the most common check (what is my role on this trip) to one read.

---

## 6. Security

### Authentication

- Passwords are hashed with **bcrypt** (10 rounds). Passwords must be 8 to 72 characters (72 is bcrypt's input limit).
- A successful login returns a **JWT** (default expiry 7 days). The server reads it from the `Authorization: Bearer` header.
- On each request the token is turned back into a user. If the account no longer exists, the request gets `401`.
- The same token authenticates the socket handshake.

### Authorization

- A role is checked in middleware **before** any controller runs: `requireRole(minimum)` for `/trips/:id/...` routes, and `requireResourceRole(Model, minimum)` for `/destinations/:id`, `/activities/:id`, `/expenses/:id` and `/settlements/:id` (it loads the item, finds its trip, then checks the role on that trip).
- Someone who is **not a member** gets `404`, not `403`, so trip ids cannot be guessed to find out what exists.
- Rules that decide who may approve a proposal live only on the server. The client receives a `canApprove` flag and never repeats the rule.

### Input and transport

- Every body and query goes through a Zod schema. Unknown fields on the AI draft are dropped, so only known fields can be saved.
- `helmet()` sets safe HTTP headers. CORS only allows the origins listed in `CLIENT_URL`.
- The JSON body limit is 1 MB.
- `trust proxy` is set to `1`, because the server runs behind one proxy on Render. Without it every visitor would share one IP for rate limits.

### Rate limiting

Counted per client IP. See the table in [`API.md`](./API.md#rate-limits). Expensive routes have tighter limits: the AI draft allows 8 per 10 minutes, route optimization and recommendations 20 per minute, login and register 50 per 15 minutes.

### Public share link

The public view is built **field by field** in `shareView.js`. Members, emails, invite code, budget, expenses, costs and notes are never part of it, so a future change to a model cannot leak them. It is sent with `Cache-Control: no-store`. A wrong token and a switched-off link give the same `404`.

### Errors

A central handler turns known errors into clean messages. Unknown errors become a generic `500` with no details. Stack traces are included only outside production.

---

## 7. Realtime collaboration

- **Rooms.** Each trip has a room named `trip:<id>`. Only members can join, with any role.
- **Publish after the fact.** A controller finishes its change and then calls `recordChange`. That bumps the trip `version`, stamps "last edited by", and emits an event to the room. If publishing fails it is logged and the request still succeeds.
- **Events carry no data.** They say what changed and who did it. Clients refetch over REST. This keeps one source of truth and avoids stale or conflicting copies.
- **Presence.** An in-memory store tracks who is in each room and sends the list when someone joins or leaves.
- **Removed members** are dropped from the room straight away. When a trip is deleted everyone is told and the room is closed.
- **Edit conflicts.** Editable records carry a `version`. A form sends the version it opened with. If it changed, the server returns `409` and the user is asked to reopen the item, so nobody silently overwrites someone else's edit.

---

## 8. Smart features

### Route optimization

Reorders stops to shorten the total route, by `distance` or by `time`. It first asks OSRM for road distances. If OSRM is down, it falls back to a straight-line estimate, so the feature never breaks (`source` is `osrm` or `estimate`). The result is a **preview** (current total, proposed total, saving). The user applies it with the normal reorder endpoint.

### Conflict detection

Pure rules check the plan for overlapping activities, unrealistic travel gaps and overloaded days. Weather warnings are added for outdoor activities (sightseeing and leisure) that meet rain, snow, a thunderstorm or heat of 40 °C and above, using the hours the activity actually runs. Open proposals are ignored. If the weather service fails, all other checks run as before.

### Weather

Daily forecasts from Open-Meteo for the next 16 days, cached on the server, and fetched in parallel. A destination that fails is simply left out. It can be turned off with `WEATHER_ENABLED=false`.

### Recommendations

For one day and one destination, the server finds the free hours and remaining budget, gets real nearby places from OpenTripMap, and asks the LLM to pick the best fit. It falls back in steps: `ai`, then `popular`, then `unavailable`. Results are cached.

### AI trip draft ("Plan it for me")

1. The user describes the trip in a sentence.
2. The server asks the LLM for a plan, then **checks everything it says**: at most 6 stops, at most 4 activities per day, realistic start and end times, valid dates, costs capped, every stop geocoded to real coordinates.
3. Sightseeing and leisure activities must be real places when an OpenTripMap key is set. Without a key they are kept and marked unverified.
4. The draft comes back for review. **Nothing is saved.**
5. On apply, the whole draft is validated before the first write, so a bad draft saves nothing. Activities can go into the plan or become proposals for a group vote.

The LLM only suggests. The rules in `draftRules.js` decide what is allowed.

### Expense split and settlement

Money is handled in cents to avoid floating point errors. Splits can be equal or custom. Settlement works out each person's balance, then produces the smallest set of payments that clears everyone. Only payments that really happened are stored.

### Voting

An editor can propose an activity. Editors and the owner vote (viewers only watch). The proposer starts with a yes. The owner can approve any time. An editor can approve once more than half of the voters said yes. If a proposal's title, cost or times change, old votes are cleared. Open proposals are kept out of conflict checks, the map, free-time suggestions, calendar export, the print page and public links.

---

## 9. UI and design system

The interface uses a dark, celestial theme with a mythological feel: deep night-blue backgrounds, gold accents, a serif display font for headings (Cormorant Garamond) and a clean sans-serif for text (Inter).

- **Design tokens** are CSS variables in `client/src/styles/tokens.css` (canvas, surface, ink, accent, status colors, chart colors). Tailwind reads them through `tailwind.config.js`, so utility classes such as `bg-surface` and `text-accent` follow the theme.
- **Theme layer.** `client/src/styles/index.css` adds the background glow and dotted star pattern, glass-like cards, gold gradient buttons, dark form controls, tab styling, Leaflet map styling, and a clean print style.
- **Components.** Shared building blocks live in `components/ui/` (Button, Card, Modal, Input, Select, Tabs, Badge, Toaster, skeletons, empty and error states). Feature components use them, so the look stays consistent.
- **Accessibility.** Visible gold focus outlines, labelled controls, `role="tab"` and `aria-selected` on tabs, and reduced-motion support (animations are shortened when the user asks for less motion).
- **States.** Every data screen has loading skeletons, an empty state, an error state with retry, and toasts for failures. There is an offline banner and a friendly crash page.

---

## 10. Testing and quality

| Check | Command | Result at time of writing |
|---|---|---|
| Lint | `npm run lint` | Clean |
| Server tests | `npm test` | 267 tests, all passing |
| Client build | `npm run build` | Passes |

The server tests use Node's built-in runner and have three groups. None of them needs a real database, so they run in seconds.

- **Pure rules** (`tests/*.test.js`): voting, expense splits and budget, settlement, itinerary and conflicts, route optimization, calendar output, draft rules, recommendation rules, member rules, seed data, environment checks.
- **Services** (`tests/services/`): business logic with fake models and fake external clients (auth, trips, expenses, settlement, votes, sharing, weather, draft, recommendations, route optimization).
- **HTTP** (`tests/api/`): starts the real Express app on a free port and calls it with `fetch` (health, auth, trips, votes, share links, weather, draft), with the data layer faked.

**UI check.** The redesigned UI was also opened in a real browser with a mocked API, on desktop (1280 px) and mobile (390 px), across every route: login, register, dashboard, modals, all four workspace tabs, map, activity form, print page, shared trip and the 404 page. No JavaScript errors were found. Two layout bugs were found and fixed:

1. On phones, workspace grids grew wider than the screen (a grid with no explicit single column lets wide content stretch it). Fixed by adding `grid-cols-1`. Page overflow is now 0 px.
2. Action buttons wrapped their labels onto two lines. Fixed with `whitespace-nowrap` on `Button` and `flex-wrap` on the button row.

**CI.** GitHub Actions runs lint, tests and the client build on every push to `main` and every pull request (Node 20).

---

## 11. Configuration

Server variables (see `server/.env.example`):

| Variable | Needed | Purpose |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Secret that signs tokens. Use a long random value |
| `CLIENT_URL` | In production | Allowed browser origins, comma separated |
| `PORT` | No | Default `5000` |
| `JWT_EXPIRES_IN` | No | Default `7d` |
| `OSRM_URL` | No | Routing service. Defaults to the public OSRM server |
| `NOMINATIM_URL`, `NOMINATIM_USER_AGENT` | No | Place search. Set a real user agent with contact info |
| `OPENTRIPMAP_KEY` | No | Real places for recommendations and draft checks |
| `AIPIPE_TOKEN`, `AIPIPE_BASE_URL`, `LLM_MODEL` | No | LLM for recommendations and drafts |
| `WEATHER_ENABLED`, `WEATHER_URL` | No | Open-Meteo weather. On by default |

The server **refuses to start** if a required variable is missing.

Client variables (`client/.env.example`): `VITE_API_URL` and `VITE_SOCKET_URL`.

Without the optional keys the app still works: recommendations show "unavailable" and drafts are marked unverified.

---

## 12. Deployment

Three free services, deployed in this order (full steps in [`DEPLOY.md`](./DEPLOY.md)):

1. **MongoDB Atlas.** Free M0 cluster.
2. **Render.** The `render.yaml` blueprint creates the API. It runs `npm ci --workspace server`, starts with `npm start --workspace server`, and uses `/api/v1/health` as the health check.
3. **Vercel.** Root directory `client`, with `VITE_API_URL` and `VITE_SOCKET_URL` pointing at Render.

Note: Render's free plan sleeps after 15 minutes without traffic, and the first request after a sleep can take about 30 seconds.

---

## 13. Known limitations and next steps

These are honest trade-offs, not bugs. They are listed so they can be planned.

| Area | Limitation | Possible next step |
|---|---|---|
| Scaling realtime | Presence is stored in server memory, and Socket.io rooms are per process. This works for one server instance, not several | Add the Socket.io Redis adapter and keep presence in Redis |
| Rate limits | Counted per IP, in memory. People on one network share a counter, and counters reset when the server restarts | Per-user limits on logged-in routes (`keyGenerator: req.user.id`), and a shared store such as Redis |
| Token storage | The JWT is saved in browser `localStorage` (through Zustand persist). There is no refresh token or revoke list | Short-lived access tokens with a refresh cookie (`httpOnly`) |
| Caches | Weather and recommendation caches are in memory and reset on restart | Move to Redis if traffic grows |
| Theme CSS | `index.css` styles many things with broad selectors (for example `header`, `button[class*="bg-accent"]`) and `!important` on form controls. This works, but it can surprise when new components are added | Move these rules into component classes or Tailwind plugin layers over time |
| Tailwind config | `boxShadow.soft` in `tailwind.config.js` still uses the old light-theme color. It is overridden in CSS, so nothing looks wrong today | Update the value to match the dark theme |
| Bundle size | The main JavaScript file is about 500 kB (about 160 kB gzipped) | Split routes with `React.lazy` |
| Realtime coverage | The UI shows "Reconnecting…" when the socket is down. REST keeps working, but changes from others will not appear until reconnect | Refetch on reconnect |
| Third-party limits | Public OSRM and Nominatim servers have usage policies and no guarantee | Self-host or use a paid plan for production |
| Tests | Rules, services and main HTTP flows are covered with a faked data layer. Nothing runs against a real MongoDB, and there are no React component or end-to-end tests | Add integration tests with an in-memory MongoDB, plus a few component and end-to-end tests |
