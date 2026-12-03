import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  describeWeatherCode,
  findBetterStart,
  inForecastWindow,
  parseForecast,
  summarizeDay,
  weatherConflicts,
  weatherIssue,
  windowHours,
} from '../src/utils/weatherRules.js';

// A day of weather. Each hour is dry, except the ones listed in `wet` (hour to rain chance)
const makeDay = ({
  date = '2026-12-02',
  wet = {},
  temp = 25,
  code = 1,
  mm = {},
} = {}) => ({
  date,
  code,
  tempMax: 28,
  tempMin: 16,
  rainChance: Math.max(0, ...Object.values(wet)),
  hours: Array.from({ length: 24 }, (_, hour) => ({
    hour,
    temp,
    rainChance: wet[hour] ?? 0,
    rainMm: mm[hour] ?? 0,
    code: wet[hour] ? 63 : code,
  })),
});
const outdoor = (overrides = {}) => ({
  id: 'a1',
  destinationId: 'd1',
  title: 'Amber Fort',
  category: 'sightseeing',
  start: new Date('2026-12-02T10:00:00Z'),
  end: new Date('2026-12-02T12:00:00Z'),
  ...overrides,
});
const forecasts = (day) => new Map([['d1', [day]]]);

test('weather codes become a small set of kinds', () => {
  assert.deepEqual(describeWeatherCode(0), { kind: 'clear', label: 'Clear' });
  assert.equal(describeWeatherCode(3).kind, 'cloudy');
  assert.equal(describeWeatherCode(45).kind, 'fog');
  assert.equal(describeWeatherCode(53).kind, 'rain');
  assert.equal(describeWeatherCode(81).kind, 'rain');
  assert.equal(describeWeatherCode(73).kind, 'snow');
  assert.equal(describeWeatherCode(96).kind, 'storm');
  assert.equal(describeWeatherCode(null).kind, 'cloudy');
});

test('parseForecast groups hours under their day and rounds temperatures', () => {
  const days = parseForecast({
    daily: {
      time: ['2026-12-02', '2026-12-03'],
      weather_code: [61, 0],
      temperature_2m_max: [27.6, 29],
      temperature_2m_min: [15.2, null],
      precipitation_probability_max: [80, 5],
    },
    hourly: {
      time: ['2026-12-02T09:00', '2026-12-02T10:00', '2026-12-03T09:00'],
      temperature_2m: [20, 22.5, 21],
      precipitation_probability: [10, 70, 0],
      precipitation: [0, 1.2, 0],
      weather_code: [1, 61, 0],
    },
  });

  assert.equal(days.length, 2);
  assert.equal(days[0].tempMax, 28);
  assert.equal(days[0].tempMin, 15);
  assert.equal(days[1].tempMin, null);
  assert.deepEqual(
    days[0].hours.map((h) => [h.hour, h.rainChance]),
    [
      [9, 10],
      [10, 70],
    ],
  );
  assert.equal(days[1].hours.length, 1);
});

test('parseForecast gives an empty list for anything unexpected', () => {
  for (const bad of [null, {}, { daily: {} }, { daily: { time: 'x' } }, 'oops']) {
    assert.deepEqual(parseForecast(bad), []);
  }
});

test('summarizeDay drops the hours and adds the kind and label', () => {
  const summary = summarizeDay(makeDay({ code: 61 }));
  assert.equal(summary.kind, 'rain');
  assert.equal('hours' in summary, false);
});

test('only places whose stay touches the next 16 days get a forecast request', () => {
  const now = new Date('2026-11-30T12:00:00Z');
  const stay = (from, to) => ({
    arrivalDate: new Date(`${from}T00:00:00Z`),
    departureDate: new Date(`${to}T00:00:00Z`),
  });
  assert.ok(inForecastWindow(stay('2026-12-01', '2026-12-03'), now));
  assert.ok(inForecastWindow(stay('2026-12-14', '2026-12-20'), now)); // starts inside the window
  assert.equal(inForecastWindow(stay('2026-12-20', '2026-12-25'), now), false); // too far away
  assert.equal(inForecastWindow(stay('2026-11-20', '2026-11-25'), now), false); // already over
});

test('an activity covers the hours between its start and end, and at least its first hour', () => {
  const day = makeDay();
  assert.deepEqual(
    windowHours(day, outdoor()).map((h) => h.hour),
    [10, 11],
  );
  assert.deepEqual(
    windowHours(
      day,
      outdoor({
        start: new Date('2026-12-02T09:30:00Z'),
        end: new Date('2026-12-02T11:00:00Z'),
      }),
    ).map((h) => h.hour),
    [9, 10],
  );
  assert.deepEqual(
    windowHours(day, outdoor({ end: null })).map((h) => h.hour),
    [10],
  );
});

test('rain is flagged by chance or by amount, and a dry window is fine', () => {
  const hours = (day, from, to) => day.hours.filter((h) => h.hour >= from && h.hour < to);
  assert.equal(weatherIssue(hours(makeDay(), 10, 12)), null);
  assert.deepEqual(weatherIssue(hours(makeDay({ wet: { 11: 75 } }), 10, 12)), {
    kind: 'rain',
    chance: 75,
    mm: 0,
  });
  assert.equal(weatherIssue(hours(makeDay({ wet: { 11: 59 } }), 10, 12)), null);
  assert.equal(
    weatherIssue(hours(makeDay({ mm: { 10: 1.5, 11: 1 } }), 10, 12)).kind,
    'rain',
  );
  assert.equal(weatherIssue([]), null);
});

test('storms beat snow, snow beats rain, and rain beats heat', () => {
  const hour = (code, extra = {}) => ({
    hour: 10,
    temp: 41,
    rainChance: 90,
    rainMm: 0,
    code,
    ...extra,
  });
  assert.equal(weatherIssue([hour(95), hour(73)]).kind, 'storm');
  assert.equal(weatherIssue([hour(73), hour(61)]).kind, 'snow');
  assert.equal(weatherIssue([hour(61)]).kind, 'rain');
  assert.deepEqual(weatherIssue([hour(0, { rainChance: 0 })]), {
    kind: 'heat',
    temp: 41,
  });
});

test('findBetterStart picks the closest slot with no problem', () => {
  // Rain from 09:00 to 13:00. A 2-hour activity planned at 10:00 fits at 07:00 or 13:00,
  // both 3 hours away. The later one wins a tie
  const day = makeDay({ wet: { 9: 80, 10: 80, 11: 80, 12: 80 } });
  assert.equal(findBetterStart(day, outdoor()), 13);

  // Rain only from 10:00 to 12:00: 08:00 and 12:00 are 2 hours away, so 12:00 wins
  assert.equal(findBetterStart(makeDay({ wet: { 10: 80, 11: 80 } }), outdoor()), 12);
});

test('findBetterStart gives nothing when the whole day is bad', () => {
  const wet = Object.fromEntries(Array.from({ length: 24 }, (_, h) => [h, 90]));
  assert.equal(findBetterStart(makeDay({ wet }), outdoor()), null);
});

test('an outdoor activity in the rain gets one warning with a better time', () => {
  const day = makeDay({ wet: { 10: 80, 11: 80 } });
  const [conflict] = weatherConflicts({
    activities: [outdoor()],
    forecasts: forecasts(day),
  });

  assert.equal(conflict.id, 'weather:a1');
  assert.equal(conflict.type, 'weather');
  assert.equal(conflict.severity, 'warning');
  assert.equal(conflict.day, '2026-12-02');
  assert.deepEqual(conflict.activityIds, ['a1']);
  assert.equal(
    conflict.message,
    'Rain is likely (80%) during “Amber Fort”. A better time is around 12:00',
  );
});

test('a dry day, an indoor activity, or a missing forecast gives no warning', () => {
  const wet = makeDay({ wet: { 10: 80, 11: 80 } });
  assert.deepEqual(
    weatherConflicts({ activities: [outdoor()], forecasts: forecasts(makeDay()) }),
    [],
  );
  assert.deepEqual(
    weatherConflicts({
      activities: [outdoor({ category: 'food' })],
      forecasts: forecasts(wet),
    }),
    [],
  );
  assert.deepEqual(
    weatherConflicts({
      activities: [outdoor({ start: new Date('2026-12-09T10:00:00Z') })],
      forecasts: forecasts(wet),
    }),
    [],
  );
  assert.deepEqual(
    weatherConflicts({ activities: [outdoor()], forecasts: new Map() }),
    [],
  );
});

test('each place uses its own forecast', () => {
  const rainy = makeDay({ wet: { 10: 90, 11: 90 } });
  const byPlace = new Map([
    ['d1', [rainy]],
    ['d2', [makeDay()]],
  ]);
  const result = weatherConflicts({
    activities: [outdoor(), outdoor({ id: 'a2', destinationId: 'd2' })],
    forecasts: byPlace,
  });
  assert.deepEqual(
    result.map((c) => c.id),
    ['weather:a1'],
  );
});

test('heat and storms read clearly', () => {
  const hot = makeDay({ temp: 42 });
  assert.match(
    weatherConflicts({ activities: [outdoor()], forecasts: forecasts(hot) })[0].message,
    /very hot \(42°C\) during “Amber Fort”/,
  );
  const storm = makeDay({ code: 95 });
  assert.match(
    weatherConflicts({ activities: [outdoor()], forecasts: forecasts(storm) })[0].message,
    /Thunderstorms are forecast during “Amber Fort”/,
  );
});
