# Testing

How to run the automated tests, and what to check by hand.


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
