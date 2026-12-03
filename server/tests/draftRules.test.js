import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  allocateStops,
  cleanDayActivities,
  dayKeys,
  draftErrors,
  draftTotals,
  MAX_STOPS,
  parseDayPlan,
  parseJsonText,
  parseRoute,
  stopDayWindows,
  toIso,
} from '../src/utils/draftRules.js';

const d = (day) => new Date(`2026-12-${day}T00:00:00Z`);
const iso = (value) => value.toISOString().slice(0, 10);
const trip = { startDate: d('01'), endDate: d('05') };

// ---------- reading the LLM ----------
test('JSON is read from plain text, code fences, and text around it', () => {
  assert.deepEqual(parseJsonText('{"a":1}'), { a: 1 });
  assert.deepEqual(parseJsonText('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(parseJsonText('Sure! Here you go: {"a":1} Enjoy.'), { a: 1 });
  assert.equal(parseJsonText('no json here'), null);
  assert.equal(parseJsonText('{broken'), null);
  assert.equal(parseJsonText(undefined), null);
});

test('a route keeps the good stops, skips the bad ones, and removes repeats', () => {
  const route = parseRoute(
    JSON.stringify({
      stops: [
        { place: 'Jaipur, Rajasthan, India', nights: 2 },
        { place: 'jaipur, rajasthan, india', nights: 1 }, // repeat
        { place: 'X', nights: 2 }, // name too short
        { place: 'Udaipur', nights: '3' }, // text number is fine
        { place: 'Jodhpur', nights: -1 }, // impossible
        'nonsense',
      ],
    }),
  );
  assert.deepEqual(route, [
    { place: 'Jaipur, Rajasthan, India', nights: 2 },
    { place: 'Udaipur', nights: 3 },
  ]);
});

test('a route is empty when the answer is not usable, and capped at six stops', () => {
  for (const bad of ['', 'oops', '{}', '{"stops":"x"}'])
    assert.deepEqual(parseRoute(bad), []);
  const many = Array.from({ length: 10 }, (_, i) => ({ place: `Place ${i}`, nights: 1 }));
  assert.equal(parseRoute(JSON.stringify({ stops: many })).length, MAX_STOPS);
});

// ---------- fitting stops into the trip ----------
test('stops are placed one after the other, each starting the day the last one ends', () => {
  const stops = allocateStops({
    stops: [
      { place: 'A', nights: 2 },
      { place: 'B', nights: 2 },
    ],
    from: d('01'),
    to: d('05'),
  });
  assert.deepEqual(
    stops.map((s) => [s.place, iso(s.arrivalDate), iso(s.departureDate)]),
    [
      ['A', '2026-12-01', '2026-12-03'],
      ['B', '2026-12-03', '2026-12-05'],
    ],
  );
});

test('too many nights are taken from the longest stop first', () => {
  const stops = allocateStops({
    stops: [
      { place: 'A', nights: 5 },
      { place: 'B', nights: 5 },
    ],
    from: d('01'),
    to: d('05'),
  });
  assert.deepEqual(
    stops.map((s) => s.nights),
    [2, 2],
  );
});

test('when every stop is already one night, the last stop is dropped', () => {
  const stops = allocateStops({
    stops: [
      { place: 'A', nights: 1 },
      { place: 'B', nights: 1 },
      { place: 'C', nights: 1 },
    ],
    from: d('01'),
    to: d('03'),
  });
  assert.deepEqual(
    stops.map((s) => s.place),
    ['A', 'B'],
  );
  assert.equal(iso(stops.at(-1).departureDate), '2026-12-03');
});

test('spare nights are shared out so the whole trip is planned', () => {
  const stops = allocateStops({
    stops: [{ place: 'A', nights: 1 }],
    from: d('01'),
    to: d('05'),
  });
  assert.equal(stops[0].nights, 4);
  assert.equal(iso(stops[0].departureDate), '2026-12-05');

  const two = allocateStops({
    stops: [
      { place: 'A', nights: 1 },
      { place: 'B', nights: 1 },
    ],
    from: d('01'),
    to: d('06'),
  });
  assert.deepEqual(
    two.map((s) => s.nights),
    [3, 2],
  );
});

test('a one-day window gives a single stop with no nights, and no stops gives nothing', () => {
  const [only] = allocateStops({
    stops: [
      { place: 'A', nights: 3 },
      { place: 'B', nights: 2 },
    ],
    from: d('02'),
    to: d('02'),
  });
  assert.equal(only.nights, 0);
  assert.equal(iso(only.arrivalDate), iso(only.departureDate));
  assert.deepEqual(allocateStops({ stops: [], from: d('01'), to: d('05') }), []);
});

// ---------- days and windows ----------
test('dayKeys lists every day including both ends', () => {
  assert.deepEqual(dayKeys(d('01'), d('03')), ['2026-12-01', '2026-12-02', '2026-12-03']);
  assert.deepEqual(dayKeys(d('02'), d('02')), ['2026-12-02']);
});

test('the first day of a trip starts at 10:00, a day you arrive on starts at 16:00', () => {
  const first = stopDayWindows({
    arrivalDate: d('01'),
    departureDate: d('03'),
    isLastStop: false,
    followsStay: false,
  });
  assert.deepEqual(
    first.map((w) => [w.date, w.from]),
    [
      ['2026-12-01', 600],
      ['2026-12-02', 510],
    ],
  ); // 12-03 is the travel day to the next stop, so nothing is planned

  const later = stopDayWindows({
    arrivalDate: d('03'),
    departureDate: d('05'),
    isLastStop: true,
    followsStay: true,
  });
  assert.deepEqual(
    later.map((w) => [w.date, w.from]),
    [
      ['2026-12-03', 960],
      ['2026-12-04', 510],
      ['2026-12-05', 510], // the last stop keeps its last day
    ],
  );
});

test('a stop with no nights is one normal day', () => {
  const [window, ...rest] = stopDayWindows({
    arrivalDate: d('02'),
    departureDate: d('02'),
    isLastStop: false,
    followsStay: false,
  });
  assert.equal(rest.length, 0);
  assert.equal(window.from, 600);
});

// ---------- cleaning activities ----------
const window = { date: '2026-12-02', from: 510, to: 1290 }; // 08:30 to 21:30
const act = (over = {}) => ({
  title: 'Amber Fort',
  category: 'sightseeing',
  start: '09:00',
  durationMin: 120,
  estCost: 500,
  why: 'Iconic hilltop fort',
  ...over,
});
const clean = (
  raw,
  places = ['Amber Fort', 'City Palace', 'Hawa Mahal', 'Jantar Mantar', 'Nahargarh'],
) => cleanDayActivities({ raw, window, places });

test('a good activity becomes minutes, a cost and a verified mark', () => {
  const [a] = clean([act()]);
  assert.deepEqual(a, {
    title: 'Amber Fort',
    category: 'sightseeing',
    startMin: 540,
    endMin: 660,
    cost: 500,
    notes: 'Iconic hilltop fort',
    verified: true,
  });
  assert.equal(toIso('2026-12-02', a.startMin), '2026-12-02T09:00:00.000Z');
});

test('a sightseeing title that is not a real place is dropped, and names are matched loosely', () => {
  const result = clean([
    act({ title: 'Invented Castle' }),
    act({ title: ' amber FORT ', start: '14:00' }),
  ]);
  assert.deepEqual(
    result.map((a) => a.title),
    [' amber FORT '.trim()],
  );
});

test('without a places list, named places are kept but marked unverified, and meals are not marked', () => {
  const result = cleanDayActivities({
    raw: [
      act(),
      act({ title: 'Thali lunch', category: 'food', start: '13:00', durationMin: 60 }),
    ],
    window,
    places: null,
  });
  assert.deepEqual(
    result.map((a) => a.verified),
    [false, null],
  );
});

test('an unknown category becomes "other"', () => {
  const [a] = clean([act({ category: 'skydiving', title: 'Whatever' })]);
  assert.equal(a.category, 'other');
  assert.equal(a.verified, null);
});

test('times are kept inside the day window', () => {
  const [early] = clean([act({ start: '06:00' })]);
  assert.equal(early.startMin, 510); // moved to 08:30
  assert.deepEqual(clean([act({ start: '21:00', durationMin: 120 })]), []); // would end after 21:30
});

test('durations are kept between 30 minutes and 8 hours', () => {
  assert.equal(clean([act({ durationMin: 5 })])[0].endMin - 540, 30);
  assert.equal(clean([act({ durationMin: 2000 })])[0].endMin - 540, 480);
});

test('overlapping activities keep the earlier one, and a day holds at most four', () => {
  const overlap = clean([act(), act({ title: 'City Palace', start: '10:00' })]);
  assert.deepEqual(
    overlap.map((a) => a.title),
    ['Amber Fort'],
  );

  const five = [
    'Amber Fort',
    'City Palace',
    'Hawa Mahal',
    'Jantar Mantar',
    'Nahargarh',
  ].map((title, i) => act({ title, start: `${9 + i * 2}:00`, durationMin: 60 }));
  assert.equal(clean(five).length, 4);
});

test('activities come out in time order, and broken entries are skipped', () => {
  const result = clean([
    act({ title: 'City Palace', start: '15:00' }),
    act(),
    { title: 'No time given' },
    null,
    act({ title: 'Hawa Mahal', start: '25:00' }),
    act({ title: 'Jantar Mantar', start: '12:00', estCost: 'free' }),
  ]);
  assert.deepEqual(
    result.map((a) => a.title),
    ['Amber Fort', 'City Palace'],
  );
});

test('a day plan is read as a map of date to suggestions', () => {
  const plan = parseDayPlan(
    JSON.stringify({
      days: [
        { date: '2026-12-02', activities: [act()] },
        { date: 5 },
        { activities: [] },
      ],
    }),
  );
  assert.deepEqual([...plan.keys()], ['2026-12-02']);
  assert.equal(parseDayPlan('nope').size, 0);
});

test('totals add up stops, activities and cost', () => {
  assert.deepEqual(
    draftTotals([
      { activities: [{ cost: 100 }, { cost: 250 }] },
      { activities: [] },
      { activities: [{ cost: 50 }] },
    ]),
    { stops: 3, activities: 3, cost: 400 },
  );
});

// ---------- checking a saved draft ----------
const stop = (over = {}) => ({
  arrivalDate: d('01'),
  departureDate: d('03'),
  activities: [
    { start: new Date('2026-12-02T09:00:00Z'), end: new Date('2026-12-02T11:00:00Z') },
  ],
  ...over,
});

test('a draft inside the trip has no errors', () => {
  assert.deepEqual(draftErrors([stop()], trip), {});
});

test('errors name the stop and activity they belong to', () => {
  const errors = draftErrors(
    [
      stop(),
      stop({
        arrivalDate: d('04'),
        departureDate: d('09'),
        activities: [
          { start: new Date('2026-12-06T09:00:00Z') },
          {
            start: new Date('2026-12-04T10:00:00Z'),
            end: new Date('2026-12-04T09:00:00Z'),
          },
        ],
      }),
    ],
    trip,
  );
  assert.equal(errors['stops.1.departureDate'], 'Must fall within the trip dates');
  assert.equal(errors['stops.1.activities.0.start'], 'Must fall within the trip dates');
  assert.equal(errors['stops.1.activities.1.end'], 'Must be after the start time');
  assert.equal('stops.0.arrivalDate' in errors, false);
});

test('an activity outside its own stay is an error, even inside the trip dates', () => {
  const errors = draftErrors(
    [stop({ activities: [{ start: new Date('2026-12-04T09:00:00Z') }] })],
    trip,
  );
  assert.equal(errors['stops.0.activities.0.start'], 'Must fall within the stay');
});
