import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  activityErrors,
  defaultStayDates,
  sameIdSet,
  stayErrors,
} from '../src/utils/itineraryRules.js';
import { parseNominatim } from '../src/utils/nominatim.js';

const trip = { startDate: new Date('2026-12-01'), endDate: new Date('2026-12-05') };
const day = (d) => d.toISOString().slice(0, 10);

test('first destination starts on trip start and stays two days', () => {
  const { arrivalDate, departureDate } = defaultStayDates({
    tripStart: trip.startDate,
    tripEnd: trip.endDate,
  });
  assert.equal(day(arrivalDate), '2026-12-01');
  assert.equal(day(departureDate), '2026-12-03');
});

test('next destination continues from the last departure and clamps to trip end', () => {
  const { arrivalDate, departureDate } = defaultStayDates({
    lastDeparture: new Date('2026-12-04'),
    tripStart: trip.startDate,
    tripEnd: trip.endDate,
  });
  assert.equal(day(arrivalDate), '2026-12-04');
  assert.equal(day(departureDate), '2026-12-05');
});

test('stayErrors flags dates outside the trip and reversed stays', () => {
  assert.deepEqual(
    stayErrors(
      { arrivalDate: new Date('2026-12-02'), departureDate: new Date('2026-12-04') },
      trip,
    ),
    {},
  );
  const outside = stayErrors(
    { arrivalDate: new Date('2026-11-30'), departureDate: new Date('2026-12-06') },
    trip,
  );
  assert.ok(outside.arrivalDate && outside.departureDate);
  const reversed = stayErrors(
    { arrivalDate: new Date('2026-12-04'), departureDate: new Date('2026-12-02') },
    trip,
  );
  assert.equal(reversed.departureDate, 'Must be on or after arrival');
});

test('activityErrors checks trip range and end after start', () => {
  const ok = {
    start: new Date('2026-12-02T09:00:00Z'),
    end: new Date('2026-12-02T11:00:00Z'),
  };
  assert.deepEqual(activityErrors(ok, trip), {});
  assert.ok(activityErrors({ ...ok, end: new Date('2026-12-02T08:00:00Z') }, trip).end);
  assert.ok(
    activityErrors({ start: new Date('2026-12-09T09:00:00Z'), end: null }, trip).start,
  );
  assert.deepEqual(
    activityErrors({ start: new Date('2026-12-05T23:00:00Z'), end: null }, trip),
    {},
  );
});

test('sameIdSet requires every id exactly once', () => {
  assert.ok(sameIdSet(['b', 'a'], ['a', 'b']));
  assert.ok(!sameIdSet(['a'], ['a', 'b']));
  assert.ok(!sameIdSet(['a', 'a'], ['a', 'b']));
  assert.ok(!sameIdSet(['a', 'c'], ['a', 'b']));
});

test('parseNominatim normalises, dedupes, and drops bad coordinates', () => {
  const rows = [
    {
      place_id: 1,
      name: 'Goa',
      display_name: 'Goa, India',
      lat: '15.3',
      lon: '74.1',
      address: { country: 'India' },
    },
    { place_id: 2, name: 'Goa', display_name: 'Goa, India', lat: '15.3', lon: '74.1' },
    {
      place_id: 3,
      name: '',
      display_name: 'Panaji, Goa, India',
      lat: '15.49',
      lon: '73.82',
    },
    { place_id: 4, name: 'Nowhere', display_name: 'Nowhere', lat: 'x', lon: 'y' },
  ];
  const places = parseNominatim(rows);
  assert.equal(places.length, 2);
  assert.deepEqual(places[0], {
    id: '1',
    name: 'Goa',
    label: 'Goa, India',
    country: 'India',
    lat: 15.3,
    lng: 74.1,
  });
  assert.equal(places[1].name, 'Panaji');
});
