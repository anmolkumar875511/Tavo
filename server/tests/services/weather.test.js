import '../helpers/setupEnv.js';
import { afterEach, beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { Activity } from '../../src/models/Activity.js';
import { Destination } from '../../src/models/Destination.js';
import { getConflicts } from '../../src/services/conflictService.js';
import { fetchForecast } from '../../src/services/weather/openMeteoClient.js';
import {
  clearWeatherCache,
  getForecasts,
  getWeatherView,
} from '../../src/services/weatherService.js';
import { logger } from '../../src/utils/logger.js';
import { fakeFetch, oid, query } from '../helpers/fakes.js';

beforeEach(() => {
  clearWeatherCache();
  mock.method(logger, 'warn', () => {});
});
afterEach(() => mock.restoreAll());

const NOW = new Date('2026-12-01T09:00:00Z');
const place = (overrides = {}) => ({
  id: 'd1',
  name: 'Jaipur',
  lat: 26.9124,
  lng: 75.7873,
  arrivalDate: new Date('2026-12-02T00:00:00Z'),
  departureDate: new Date('2026-12-04T00:00:00Z'),
  ...overrides,
});

// A small Open-Meteo answer: Dec 2 is rainy between 10 and 12
const apiBody = {
  daily: {
    time: ['2026-12-02'],
    weather_code: [61],
    temperature_2m_max: [27.4],
    temperature_2m_min: [14.6],
    precipitation_probability_max: [85],
  },
  hourly: {
    time: ['2026-12-02T10:00', '2026-12-02T11:00'],
    temperature_2m: [21, 22],
    precipitation_probability: [85, 80],
    precipitation: [1.4, 0.8],
    weather_code: [61, 61],
  },
};
const stubApi = (route = {}) => {
  const fake = fakeFetch([{ match: '/v1/forecast', body: apiBody, ...route }]);
  mock.method(globalThis, 'fetch', fake.impl);
  return fake;
};

test('open-meteo: asks for the place’s own clock and 16 days, and reads the answer', async () => {
  const { calls } = stubApi();

  const days = await fetchForecast({ lat: 26.9124, lng: 75.7873 });
  const url = new URL(calls[0].href);

  assert.equal(url.origin, 'https://api.open-meteo.com');
  assert.equal(url.searchParams.get('latitude'), '26.9124');
  assert.equal(url.searchParams.get('longitude'), '75.7873');
  assert.equal(url.searchParams.get('timezone'), 'auto');
  assert.equal(url.searchParams.get('forecast_days'), '16');
  assert.match(url.searchParams.get('hourly'), /precipitation_probability/);
  assert.equal(days[0].date, '2026-12-02');
  assert.equal(days[0].hours.length, 2);
});

test('open-meteo: a failed request throws', async () => {
  stubApi({ status: 500, body: {} });
  await assert.rejects(fetchForecast({ lat: 1, lng: 2 }), /Open-Meteo 500/);
});

test('forecasts are cached, so a second look does not call the API again', async () => {
  const { calls } = stubApi();
  const first = await getForecasts([place()], { now: NOW, enabled: true });
  const second = await getForecasts([place()], { now: NOW, enabled: true });

  assert.equal(calls.length, 1);
  assert.equal(first.get('d1')[0].date, '2026-12-02');
  assert.equal(second.get('d1')[0].date, '2026-12-02');
});

test('two requests at the same moment share one API call', async () => {
  const { calls } = stubApi();
  await Promise.all([
    getForecasts([place()], { now: NOW, enabled: true }),
    getForecasts([place()], { now: NOW, enabled: true }),
  ]);
  assert.equal(calls.length, 1);
});

test('two stays in the same area share one forecast', async () => {
  const { calls } = stubApi();
  const result = await getForecasts([place(), place({ id: 'd2', lat: 26.9101 })], {
    now: NOW,
    enabled: true,
  });
  assert.equal(calls.length, 1);
  assert.equal(result.size, 2);
});

test('a failed lookup is skipped, and it is tried again next time', async () => {
  stubApi({ fail: true });
  const failed = await getForecasts([place()], { now: NOW, enabled: true });
  assert.equal(failed.size, 0);

  mock.restoreAll();
  mock.method(logger, 'warn', () => {});
  const { calls } = stubApi();
  const retried = await getForecasts([place()], { now: NOW, enabled: true });
  assert.equal(retried.size, 1);
  assert.equal(calls.length, 1);
});

test('one place failing does not stop the others', async () => {
  const fake = fakeFetch([
    { match: 'latitude=10', fail: true },
    { match: 'latitude=26', body: apiBody },
  ]);
  mock.method(globalThis, 'fetch', fake.impl);

  const result = await getForecasts([place({ id: 'bad', lat: 10, lng: 20 }), place()], {
    now: NOW,
    enabled: true,
  });
  assert.deepEqual([...result.keys()], ['d1']);
});

test('nothing is requested when weather is off, or when the stay is out of range', async () => {
  const { calls } = stubApi();

  assert.equal((await getForecasts([place()], { now: NOW, enabled: false })).size, 0);
  const far = place({
    arrivalDate: new Date('2027-03-01T00:00:00Z'),
    departureDate: new Date('2027-03-05T00:00:00Z'),
  });
  assert.equal((await getForecasts([far], { now: NOW, enabled: true })).size, 0);
  assert.equal(calls.length, 0);
});

test('the plan view has a short summary per day and no hourly detail', async () => {
  stubApi();
  const view = await getWeatherView([place()], { now: NOW, enabled: true });

  assert.equal(view.enabled, true);
  assert.deepEqual(view.days.d1, [
    {
      date: '2026-12-02',
      kind: 'rain',
      label: 'Rain',
      tempMax: 27,
      tempMin: 15,
      rainChance: 85,
    },
  ]);

  const off = await getWeatherView([place()], { now: NOW, enabled: false });
  assert.deepEqual(off, { enabled: false, days: {} });
});

// ---------- conflict check ----------
const tripId = oid();
const destination = {
  _id: oid(),
  tripId,
  name: 'Jaipur',
  lat: 26.9124,
  lng: 75.7873,
  order: 0,
  arrivalDate: new Date('2026-12-02T00:00:00Z'),
  departureDate: new Date('2026-12-04T00:00:00Z'),
  version: 1,
};
const activity = (title, category, from, to) => ({
  _id: oid(),
  tripId,
  destinationId: destination._id,
  title,
  category,
  start: new Date(`2026-12-02T${from}:00Z`),
  end: new Date(`2026-12-02T${to}:00Z`),
  cost: 0,
  notes: '',
  order: 0,
  version: 1,
});
const stubPlan = (activities) => {
  mock.method(Destination, 'find', () => query([destination]));
  mock.method(Activity, 'find', () => query(activities));
};

test('rain on an outdoor activity shows up as a conflict warning, with the others', async () => {
  const fort = activity('Amber Fort', 'sightseeing', '10:00', '12:00');
  const lunch = activity('Lunch', 'food', '11:00', '12:30'); // indoors, so no weather warning
  stubPlan([fort, lunch]);
  const days = [
    {
      date: '2026-12-02',
      hours: Array.from({ length: 24 }, (_, hour) => ({
        hour,
        temp: 24,
        rainChance: hour === 10 || hour === 11 ? 90 : 0,
        rainMm: 0,
        code: 61,
      })),
    },
  ];

  const result = await getConflicts(tripId, {
    loadForecasts: async () => new Map([[String(destination._id), days]]),
  });

  assert.deepEqual(result.conflicts.map((c) => c.type).sort(), ['overlap', 'weather']);
  assert.equal(result.errorCount, 1);
  assert.equal(result.warningCount, 1);
  assert.match(
    result.conflicts.find((c) => c.type === 'weather').message,
    /Rain is likely \(90%\)/,
  );
});

test('with no forecast, the conflict check is exactly what it was before', async () => {
  stubPlan([activity('Amber Fort', 'sightseeing', '10:00', '12:00')]);
  const result = await getConflicts(tripId, { loadForecasts: async () => new Map() });
  assert.deepEqual(result, { conflicts: [], errorCount: 0, warningCount: 0 });
});
