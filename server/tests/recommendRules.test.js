import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  budgetBand,
  cacheKey,
  durationBand,
  fallbackFromPlaces,
  filterByConstraints,
  groundInPlaces,
  parseLlmJson,
  parsePlaces,
} from '../src/utils/recommendRules.js';

const places = parsePlaces([
  { name: 'City Palace', rate: '3h', dist: 400, kinds: 'palaces,historic' },
  { name: 'Hawa Mahal', rate: '3', dist: 200, kinds: 'historic' },
  { name: 'hawa mahal', rate: '2', dist: 900, kinds: 'historic' },
  { name: '  ', rate: '3', dist: 10 },
  { name: 'Small Park', rate: '2', dist: 100, kinds: 'urban_environment' },
]);

test('parsePlaces drops unnamed and duplicate places and ranks by rating', () => {
  assert.deepEqual(
    places.map((p) => p.name),
    ['Hawa Mahal', 'City Palace', 'Small Park'],
  );
});

test('parseLlmJson accepts valid output, including code fences', () => {
  const body = {
    recommendations: [
      {
        name: 'Hawa Mahal',
        why: 'Iconic facade',
        durationHrs: 1.5,
        estCost: '200',
        bestTime: 'Morning',
      },
    ],
  };
  assert.equal(parseLlmJson(JSON.stringify(body))[0].estCost, 200);
  assert.equal(parseLlmJson('```json\n' + JSON.stringify(body) + '\n```').length, 1);
});

test('parseLlmJson rejects anything else', () => {
  assert.equal(parseLlmJson('not json'), null);
  assert.equal(parseLlmJson('{"recommendations":[]}'), null);
  assert.equal(
    parseLlmJson(
      '{"recommendations":[{"name":"x","why":"y","durationHrs":-1,"estCost":0}]}',
    ),
    null,
  );
});

test('invented places are removed', () => {
  const items = [{ name: 'hawa mahal' }, { name: 'Imaginary Tower' }];
  assert.deepEqual(
    groundInPlaces(items, places).map((i) => i.name),
    ['hawa mahal'],
  );
});

test('constraints are applied in code', () => {
  const items = [
    { name: 'a', durationHrs: 1, estCost: 100 },
    { name: 'b', durationHrs: 3, estCost: 100 },
    { name: 'c', durationHrs: 1, estCost: 900 },
  ];
  assert.deepEqual(
    filterByConstraints(items, { freeHours: 2, remainingBudget: 500 }).map((i) => i.name),
    ['a'],
  );
  assert.deepEqual(
    filterByConstraints(items, { freeHours: 2, remainingBudget: null }).map(
      (i) => i.name,
    ),
    ['a', 'c'],
  );
});

test('fallback uses popular places and respects free time', () => {
  assert.equal(fallbackFromPlaces(places, { freeHours: 3 }).length, 3);
  assert.deepEqual(fallbackFromPlaces(places, { freeHours: 1 }), []);
});

test('cache key groups similar requests', () => {
  assert.equal(budgetBand(null), 'any');
  assert.equal(budgetBand(0), 'none');
  assert.equal(durationBand(1.5), 'h2');
  const a = cacheKey({ lat: 26.9124, lng: 75.7873, freeHours: 6, remainingBudget: 3000 });
  const b = cacheKey({
    lat: 26.9101,
    lng: 75.7899,
    freeHours: 7.5,
    remainingBudget: 4200,
  });
  assert.equal(a, b);
  assert.notEqual(
    a,
    cacheKey({ lat: 26.9124, lng: 75.7873, freeHours: 2, remainingBudget: 3000 }),
  );
});
