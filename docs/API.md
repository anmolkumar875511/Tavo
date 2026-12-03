# Tavo API Reference

REST API of the Tavo server, plus the realtime (Socket.io) events.

- **Base URL:** `http://localhost:5000/api/v1` (set by `API_PREFIX` in `server/src/config/constants.js`)
- **Format:** JSON in, JSON out. Exceptions: calendar files (`text/calendar`) and `204 No Content` responses.
- **Source of truth:** `server/src/routes/`, `server/src/validators/`, `server/src/views/`

---

## 1. Conventions

### Authentication

Send the token from login or register on every protected request:

```
Authorization: Bearer <token>
```

Tokens are JWTs and expire after `JWT_EXPIRES_IN` (default `7d`). A missing, bad or expired token returns `401`.

### Roles

Every trip member has one role. Roles are ranked, and a higher role can do everything a lower one can.

| Role | Rank | Can do |
|---|---|---|
| `viewer` | 1 | Read the trip, itinerary, expenses, settlements, weather and conflicts |
| `editor` | 2 | Everything a viewer can, plus create, edit, delete, vote, optimize, draft and record payments |
| `owner` | 3 | Everything an editor can, plus edit or delete the trip, manage members and manage the public link |

A trip has exactly one owner (its creator). The owner role cannot be handed out. Only `editor` and `viewer` can be assigned.

In the tables below, **Access** is the minimum role needed. **Login** means any logged-in user. **Public** means no login.

### IDs, dates and money

- IDs are 24-character MongoDB ObjectId strings.
- Dates are ISO 8601 strings. Request bodies accept anything `Date` can parse.
- Money is a plain number in the trip's currency. Supported currencies: `INR`, `USD`, `EUR`, `GBP`, `JPY`, `AUD`, `CAD`, `AED`. Default is `INR`.

### Enums

| Name | Values |
|---|---|
| Activity category | `sightseeing`, `food`, `stay`, `transport`, `leisure`, `other` |
| Expense category | `stay`, `food`, `transport`, `activities`, `other` |
| Activity status | `confirmed`, `proposed` |
| Vote value | `1` (yes), `-1` (no), `0` (clear my vote) |

### Errors

Every error uses the same shape:

```json
{
  "message": "Please check the highlighted fields",
  "details": { "email": "Enter a valid email address" }
}
```

`details` appears only on validation errors (and a few conflicts such as a duplicate email). It maps a field name to its message. In development, unexpected `500` errors also include a `stack`.

| Status | Meaning |
|---|---|
| `400` | Validation failed, invalid id, invalid JSON, or a rule was broken (for example end date before start date) |
| `401` | Not logged in, bad or expired token, wrong email or password |
| `403` | Logged in, but your role is too low for this action |
| `404` | Not found. Also returned when you are **not a member** of the trip, so trip ids cannot be probed |
| `409` | Conflict: duplicate value, or someone else saved first (see Versioning below) |
| `429` | Rate limit hit (see Rate limits below) |
| `500` | Unexpected server error |

### Versioning (edit conflicts)

Trips, destinations, activities and expenses carry a `version` number. Update requests (`PATCH`) may include the `version` the form was opened with. If it no longer matches, the server returns `409` and the client asks the user to reopen the item. Sending `version` is optional. Without it, the update is applied.

### Rate limits

Limits are counted **per client IP**, not per user.

| Where | Limit | Window |
|---|---|---|
| All API routes (except `/health`) | 300 requests | 1 minute |
| `POST /auth/register`, `POST /auth/login` | 50 | 15 minutes |
| `GET /places/search` | 30 | 1 minute |
| `POST /trips/:id/optimize`, `GET /trips/:id/recommendations` | 20 | 1 minute |
| `POST /trips/:id/draft` | 8 | 10 minutes |
| `/public/*` | 60 | 1 minute |

Responses include standard `RateLimit-*` headers.

---

## 2. Endpoint summary

| Method | Path | Access |
|---|---|---|
| GET | `/health` | Public |
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public |
| GET | `/auth/me` | Login |
| GET | `/trips` | Login |
| POST | `/trips` | Login |
| POST | `/trips/join` | Login |
| GET | `/trips/:id` | viewer |
| PATCH | `/trips/:id` | owner |
| DELETE | `/trips/:id` | owner |
| PATCH | `/trips/:id/members/:userId` | owner |
| DELETE | `/trips/:id/members/:userId` | owner |
| GET | `/trips/:id/itinerary` | viewer |
| POST | `/trips/:id/destinations` | editor |
| PATCH | `/trips/:id/destinations/reorder` | editor |
| PATCH | `/destinations/:id` | editor |
| DELETE | `/destinations/:id` | editor |
| POST | `/trips/:id/activities` | editor |
| PATCH | `/trips/:id/activities/reorder` | editor |
| PATCH | `/activities/:id` | editor |
| PUT | `/activities/:id/vote` | editor |
| POST | `/activities/:id/approve` | editor |
| DELETE | `/activities/:id` | editor |
| GET | `/trips/:id/expenses` | viewer |
| POST | `/trips/:id/expenses` | editor |
| GET | `/trips/:id/summary` | viewer |
| PATCH | `/expenses/:id` | editor |
| DELETE | `/expenses/:id` | editor |
| GET | `/trips/:id/settlements` | viewer |
| POST | `/trips/:id/settlements` | editor |
| DELETE | `/settlements/:id` | editor |
| POST | `/trips/:id/optimize` | editor |
| GET | `/trips/:id/conflicts` | viewer |
| GET | `/trips/:id/weather` | viewer |
| GET | `/trips/:id/recommendations` | editor |
| POST | `/trips/:id/draft` | editor |
| POST | `/trips/:id/draft/apply` | editor |
| GET | `/trips/:id/calendar.ics` | viewer |
| POST | `/trips/:id/share` | owner |
| DELETE | `/trips/:id/share` | owner |
| GET | `/places/search` | Login |
| GET | `/public/trips/:token` | Public |
| GET | `/public/trips/:token/calendar.ics` | Public |

For `/destinations/:id`, `/activities/:id`, `/expenses/:id` and `/settlements/:id`, the server loads the item, finds its trip, and checks your role on that trip. A missing item or a non-member gets `404`.

---

## 3. Health

### `GET /health`

Liveness check used by the host. Not rate limited.

**200**
```json
{ "status": "ok" }
```

---

## 4. Auth

### `POST /auth/register`

Create an account. Public.

| Field | Rules |
|---|---|
| `name` | string, 2 to 60 characters |
| `email` | valid email (trimmed, lowercased) |
| `password` | string, 8 to 72 characters |

**201** returns a session:
```json
{
  "token": "<jwt>",
  "user": { "id": "...", "name": "Aarav Mehta", "email": "aarav@tavo.demo", "createdAt": "..." }
}
```

**Errors:** `400` validation, `409` an account with this email already exists (`details.email`), `429`.

### `POST /auth/login`

Public.

| Field | Rules |
|---|---|
| `email` | valid email |
| `password` | non-empty string |

**200** returns the same session shape as register.

**Errors:** `400` validation, `401` `Invalid email or password`, `429`.

### `GET /auth/me`

Returns the current user. The client uses it to check a saved session.

**200**
```json
{ "user": { "id": "...", "name": "...", "email": "...", "createdAt": "..." } }
```

**Errors:** `401` (`Session expired. Please log in again`, or `Account no longer exists`).

---

## 5. Trips

### Trip object

Returned by every trip endpoint.

```json
{
  "id": "...",
  "title": "Rajasthan Circuit",
  "startDate": "2026-12-20T00:00:00.000Z",
  "endDate": "2026-12-27T00:00:00.000Z",
  "budget": 120000,
  "currency": "INR",
  "members": [
    { "userId": "...", "name": "Aarav Mehta", "email": "aarav@tavo.demo", "role": "owner" }
  ],
  "myRole": "owner",
  "inviteCode": "DEMOTRIP",
  "shareToken": "...",
  "version": 4,
  "lastEdit": { "by": "Meera Iyer", "at": "..." },
  "updatedAt": "..."
}
```

Role-dependent fields:

- `inviteCode` is **omitted for viewers**.
- `shareToken` is sent **only to the owner**. It is `null` when public sharing is off.
- `lastEdit` is `null` if nobody has edited yet.

### `GET /trips`

List the trips you belong to. Access: Login.

**200** array of trip objects.

### `POST /trips`

Create a trip. You become its owner. Access: Login.

| Field | Rules | Default |
|---|---|---|
| `title` | string, 2 to 80 characters | required |
| `startDate` | date | required |
| `endDate` | date, on or after `startDate` | required |
| `budget` | number, 0 to 1,000,000,000 | `0` |
| `currency` | one of the supported currencies | `INR` |

**201** trip object.

**Errors:** `400` (including `End date must be on or after the start date`).

### `POST /trips/join`

Join a trip with an invite code. New members join as `editor`. Joining a trip you are already in is safe and just returns the trip. Access: Login.

| Field | Rules |
|---|---|
| `inviteCode` | exactly 8 characters (trimmed, uppercased) |

**200** trip object.

**Errors:** `404` `No trip matches this invite code`.

### `GET /trips/:id`

Access: viewer. **200** trip object. **404** if the trip does not exist or you are not a member.

### `PATCH /trips/:id`

Edit trip details. Access: owner.

Body: any of `title`, `startDate`, `endDate`, `budget`, `currency` (same rules as create). At least one field is required.

**200** updated trip object.

### `DELETE /trips/:id`

Delete the trip. Access: owner. **204** no body. Everyone in the trip room is told, and the room is closed.

---

## 6. Members

### `PATCH /trips/:id/members/:userId`

Change a member's role. Access: owner.

| Field | Rules |
|---|---|
| `role` | `editor` or `viewer` |

**200** updated trip object.

**Errors:** `404` `This person is not on the trip`, `400` `The owner's role cannot be changed or removed` (also returned if you try to change yourself).

### `DELETE /trips/:id/members/:userId`

Remove a member. Access: owner. Members who have recorded expenses cannot be removed. Make them a `viewer` instead.

**200** updated trip object. The removed person is dropped from the live room straight away.

---

## 7. Itinerary

### Destination object

```json
{
  "id": "...", "tripId": "...",
  "name": "Jaipur, Rajasthan, India",
  "lat": 26.9124, "lng": 75.7873,
  "order": 1,
  "arrivalDate": "...", "departureDate": "...",
  "version": 1
}
```

### Activity object

Confirmed activities have these fields:

```json
{
  "id": "...", "tripId": "...", "destinationId": "...",
  "title": "Amber Fort",
  "category": "sightseeing",
  "start": "...", "end": "...",
  "cost": 1500, "notes": "Go early",
  "order": 0,
  "status": "confirmed",
  "version": 1
}
```

Proposals (`status: "proposed"`) add voting fields:

```json
{
  "proposedBy": "<userId>",
  "votes": [ { "userId": "...", "value": 1 } ],
  "tally": { "yes": 1, "no": 0, "needed": 2, "passing": false },
  "canApprove": true
}
```

`tally` and `canApprove` are computed on the server **for the person asking**. The client never repeats the approval rule. `needed` is more than half of the eligible voters (owner and editors).

### `GET /trips/:id/itinerary`

Access: viewer.

**200**
```json
{ "destinations": [ /* destination objects */ ], "activities": [ /* activity objects */ ] }
```

### `POST /trips/:id/destinations`

Access: editor.

| Field | Rules |
|---|---|
| `name` | string, 1 to 120 characters |
| `lat` | number, -90 to 90 |
| `lng` | number, -180 to 180 |
| `arrivalDate`, `departureDate` | dates, optional |

**201** destination object.

### `PATCH /destinations/:id`

Access: editor. Body: any of `name`, `arrivalDate`, `departureDate`, plus optional `version`. At least one field besides `version`. **200** destination object. **409** if `version` is stale.

### `DELETE /destinations/:id`

Access: editor. **204**.

### `PATCH /trips/:id/destinations/reorder`

Save a new order after drag and drop. Access: editor.

| Field | Rules |
|---|---|
| `ids` | array of 1 to 200 destination ids, in the new order |

**204**.

### `POST /trips/:id/activities`

Access: editor.

| Field | Rules | Default |
|---|---|---|
| `destinationId` | destination id | required |
| `title` | string, 1 to 120 characters | required |
| `start` | date | required |
| `category` | activity category | `sightseeing` |
| `end` | date or `null` | none |
| `cost` | number, 0 to 1,000,000,000 | `0` |
| `notes` | string, up to 500 characters | `""` |
| `status` | `confirmed` or `proposed` | `confirmed` |

A `proposed` activity starts a group vote. The proposer counts as a yes from the start.

**201** activity object.

### `PATCH /activities/:id`

Access: editor. Body: any of `title`, `category`, `start`, `end`, `cost`, `notes`, plus optional `version`. At least one field besides `version`. **200** activity object. **409** if `version` is stale.

If you change what people voted on (title, cost, start or end) on a proposal, the old votes no longer apply.

### `PUT /activities/:id/vote`

Vote on a proposal. Access: editor (editors and the owner vote, viewers only watch).

| Field | Rules |
|---|---|
| `value` | `1` (yes), `-1` (no) or `0` (take my vote back) |

**200** activity object, with the new `tally`.

### `POST /activities/:id/approve`

Move a proposal into the plan. Access: editor.

The owner can approve any time. An editor can approve only once more than half of the voters said yes. **200** activity object (now `confirmed`).

### `DELETE /activities/:id`

Access: editor. Deleting a proposal rejects it. **204**.

### `PATCH /trips/:id/activities/reorder`

Access: editor. Body `{ "ids": [ ... ] }` as for destinations. **204**.

---

## 8. Expenses

### Expense object

```json
{
  "id": "...", "tripId": "...",
  "title": "Train tickets",
  "amount": 9000,
  "category": "transport",
  "paidBy": "<userId>",
  "splitAmong": [ { "userId": "...", "share": 3000 } ],
  "date": "...",
  "version": 1,
  "createdAt": "..."
}
```

### `GET /trips/:id/expenses`

Access: viewer. **200** array of expense objects.

### `POST /trips/:id/expenses`

Access: editor.

| Field | Rules | Default |
|---|---|---|
| `title` | string, 1 to 120 characters | required |
| `amount` | number, 0.01 to 1,000,000,000 | required |
| `date` | date | required |
| `category` | expense category | `other` |
| `paidBy` | trip member id | you |
| `splitAmong` | array of `{ userId, share? }`, 1 to 50 items | split equally among the group |

**201** expense object.

### `PATCH /expenses/:id`

Access: editor. Body: any of `title`, `amount`, `category`, `paidBy`, `date`, `splitAmong`, plus optional `version`. **200** expense object. **409** if `version` is stale.

### `DELETE /expenses/:id`

Access: editor. **204**.

### `GET /trips/:id/summary`

Totals and budget status. Access: viewer.

**200**
```json
{
  "tripId": "...",
  "currency": "INR",
  "total": 18400,
  "budget": 120000,
  "remaining": 101600,
  "usedPercent": 15.3,
  "status": "ok",
  "alerts": [],
  "expenseCount": 3,
  "byDay":      [ { "date": "2026-12-20", "total": 9000 } ],
  "byPerson":   [ { "userId": "...", "total": 12000 } ],
  "byCategory": [ { "category": "food", "total": 6400, "count": 1 } ]
}
```

- `status` is `none` (no budget), `ok`, `warning` (80% or more used) or `over` (more than 100%).
- `alerts` is empty, or one item: `{ "level": "warning", "threshold": 80 }` or `{ "level": "danger", "threshold": 100 }`.
- `usedPercent` is `null` when there is no budget.
- `byCategory` always lists every category, including those with a total of `0`.

---

## 9. Settlements (who owes whom)

Pending payments are **never stored**. They are calculated from expenses and recorded payments. Only payments that really happened are saved.

### `GET /trips/:id/settlements`

Access: viewer.

**200**
```json
{
  "balances": [ { "userId": "...", "amount": 6000 } ],
  "payments": [ { "fromUserId": "...", "toUserId": "...", "amount": 3000 } ],
  "settled":  [ { "id": "...", "fromUserId": "...", "toUserId": "...", "amount": 3000, "settledBy": "...", "settledAt": "..." } ],
  "allSettled": false
}
```

- `balances`: positive means the person is owed money, negative means they owe.
- `payments`: the smallest set of payments that clears everyone's balance.
- `settled`: payments already recorded.
- `allSettled` is `true` when no payments are left.

### `POST /trips/:id/settlements`

Record that a payment was made. Access: editor.

| Field | Rules |
|---|---|
| `fromUserId` | member id |
| `toUserId` | member id, different from `fromUserId` |
| `amount` | number, 0.01 to 1,000,000,000 |

**201** a settlement object (`id`, `fromUserId`, `toUserId`, `amount`, `settledBy`, `settledAt`).

### `DELETE /settlements/:id`

Undo a recorded payment. Access: editor. **204**.

---

## 10. Smart features

### `POST /trips/:id/optimize`

Preview a better order of stops. Nothing is saved. To apply it, send `proposedIds` to `PATCH /trips/:id/destinations/reorder`. Access: editor. Rate limited.

| Field | Rules | Default |
|---|---|---|
| `mode` | `distance` or `time` | `distance` |

**200**
```json
{
  "mode": "distance",
  "source": "...",
  "unit": "km",
  "currentTotal": 1250.4,
  "proposedTotal": 980.2,
  "saving": 270.2,
  "changed": true,
  "currentIds": ["..."],
  "proposedIds": ["..."]
}
```

`unit` is `km` for `distance` and `min` for `time`. `source` is `osrm` (real road routing) or `estimate` (straight-line fallback, used so the feature never breaks when the routing service is down).

### `GET /trips/:id/conflicts`

Check the plan for problems. Access: viewer. Open proposals are ignored.

**200** an object with `conflicts` (a list, sorted by day, each with a `severity` of `error` or `warning`), `errorCount` and `warningCount`. Checks include overlapping activities, unrealistic travel gaps, overloaded days, and weather warnings for outdoor activities (rain, snow, thunderstorm, or heat of 40 °C and above).

### `GET /trips/:id/weather`

Daily forecast for each destination (high, low, chance of rain). Access: viewer.

- Forecasts cover the next 16 days.
- A destination whose forecast fails is left out of the result.
- When `WEATHER_ENABLED=false`, the result is empty and the rest of the app works as normal.

### `GET /trips/:id/recommendations`

Suggest places for the free hours of one day. Access: editor. Rate limited.

| Query | Rules |
|---|---|
| `destinationId` | destination id |
| `day` | date as `YYYY-MM-DD` |

**200** an object with `items` and a `source`, plus `cached` (true when served from cache):

| `source` | Meaning |
|---|---|
| `ai` | Real nearby places picked by the LLM to fit the free hours and remaining budget |
| `popular` | Plain list of popular places (LLM unavailable) |
| `unavailable` | No place data or key available. `items` is empty |

### `POST /trips/:id/draft`

"Plan it for me". The AI builds a draft plan. **Nothing is saved.** Access: editor. Limited to 8 per 10 minutes because each draft makes several LLM calls.

| Field | Rules |
|---|---|
| `prompt` | string, 10 to 500 characters, for example `5 days in Rajasthan with forts and good food` |

**200**
```json
{
  "prompt": "...",
  "currency": "INR",
  "budget": 120000,
  "stops": [
    {
      "name": "Jaipur", "lat": 26.91, "lng": 75.78,
      "arrivalDate": "...", "departureDate": "...",
      "activities": [ { "title": "...", "category": "sightseeing", "start": "...", "end": "...", "cost": 0, "notes": "" } ]
    }
  ],
  "totals": { },
  "warnings": [ ]
}
```

Rules enforced on the server: at most 6 stops, at most 4 activities per day, stops are geocoded to real coordinates, and activities that must be real places can be marked unverified when no place data is configured. Stops already in the trip are kept and not repeated.

### `POST /trips/:id/draft/apply`

Save a reviewed draft. Access: editor. The whole draft is checked **before the first write**, so a bad draft saves nothing.

| Field | Rules |
|---|---|
| `mode` | `plan` (activities go straight into the plan) or `proposals` (the group votes first) |
| `stops` | array of 1 to 6 stops, each with `name`, `lat`, `lng`, `arrivalDate`, `departureDate` and `activities` |

A draft can add at most 60 activities in total. Unknown fields are dropped.

**201**
```json
{ "destinations": [ /* created destinations */ ], "activityCount": 12, "mode": "plan" }
```

---

## 11. Sharing and export

### `GET /trips/:id/calendar.ics`

Download the plan as a calendar file. Access: viewer.

**200** `text/calendar`, sent as an attachment. Stays are all-day events, activities keep their times. Importing the file again updates events instead of duplicating them. Open proposals are not included.

### `POST /trips/:id/share`

Turn on the public read-only link. Access: owner.

| Field | Rules | Default |
|---|---|---|
| `regenerate` | boolean. `true` makes a new link and the old one stops working | `false` |

**200** trip object with the `shareToken`.

### `DELETE /trips/:id/share`

Turn the public link off. Access: owner. **200** trip object (`shareToken` is `null`).

### `GET /public/trips/:token`

Read-only view for anyone with the link. **Public**, rate limited, sent with `Cache-Control: no-store` so turning a link off takes effect at once.

**200**
```json
{
  "title": "...",
  "startDate": "...", "endDate": "...",
  "destinations": [ { "id": "...", "name": "...", "lat": 0, "lng": 0, "order": 0, "arrivalDate": "...", "departureDate": "..." } ],
  "activities":   [ { "id": "...", "destinationId": "...", "title": "...", "category": "...", "start": "...", "end": "...", "order": 0 } ]
}
```

The view is built field by field. It **never** contains members, emails, invite code, budget, expenses, costs or notes, and it leaves out open proposals.

**404** when the token is wrong or sharing is off (the same message in both cases).

### `GET /public/trips/:token/calendar.ics`

Calendar file for the shared trip. **Public**. Same rules as above.

---

## 12. Places

### `GET /places/search`

Search places by name, for adding a destination. Access: Login. Rate limited (30 per minute).

| Query | Rules |
|---|---|
| `q` | string, 3 to 100 characters |

**200**
```json
{ "results": [ { "id": "...", "name": "Jaipur", "label": "Jaipur, Rajasthan, India", "lat": 26.91, "lng": 75.78 } ] }
```

---

## 13. Realtime (Socket.io)

Realtime runs next to the REST API on the same server and port. REST is the source of truth. Sockets only tell other people that something changed, so their screens refresh.

**Connect** with the token in the handshake:

```js
io(SOCKET_URL, { auth: { token } })
```

A bad token is rejected with `Unauthorized`.

### Events from the client

| Event | Payload | Notes |
|---|---|---|
| `trip:join` | `{ tripId }` | Join a trip room. Members only, any role. Acknowledgement: `{ ok: true, users }` or `{ ok: false, message: "Trip not found" }` |
| `trip:leave` | `{ tripId }` | Leave the room |

Disconnecting removes you from every room and from the online list.

### Events from the server

All change events share this payload:

```json
{
  "tripId": "...",
  "entity": "itinerary | expense | trip | member | settlement",
  "action": "created | updated | deleted | proposed | drafted | joined | role | removed ...",
  "version": 12,
  "by": { "id": "...", "name": "Meera Iyer" },
  "at": "2026-12-03T10:00:00.000Z"
}
```

| Event | Sent when |
|---|---|
| `itinerary:updated` | A destination or activity was created, changed, voted, approved, deleted, reordered, or a draft was applied |
| `expense:updated` | An expense or a settlement payment changed |
| `trip:updated` | Trip details changed, or the trip was deleted (`action: "deleted"`, after which the room is closed) |
| `member:joined` | Someone joined with the invite code |
| `member:updated` | A member's role changed (adds `target` and `role`) |
| `member:removed` | A member was removed (adds `target`) |
| `presence:update` | Someone joined or left the room. Payload `{ tripId, users }` |

Every change event bumps the trip `version` and sets "last edited by". If sending the event fails, the request that caused it still succeeds.
