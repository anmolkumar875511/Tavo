import '../helpers/setupEnv.js';
import '../helpers/setupRecommendEnv.js';
import { afterEach, beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { Activity } from '../../src/models/Activity.js';
import { Destination } from '../../src/models/Destination.js';
import { Expense } from '../../src/models/Expense.js';
import { recommendForDay } from '../../src/services/recommendService.js';
import { fakeFetch, fakeTrip, oid, query } from '../helpers/fakes.js';

const trip = fakeTrip({ budget: 10000 });
const places = [
  { name: 'City Palace', rate: 3, dist: 200, kinds: 'palaces,interesting_places' },
  { name: 'Lake Pichola', rate: 3, dist: 400, kinds: 'water' },
  { name: 'Bagore Ki Haveli', rate: 2, dist: 900, kinds: 'museums' },
];
const llmReply = (items) => ({
  choices: [{ message: { content: JSON.stringify({ recommendations: items }) } }],
});
const pick = (name, estCost = 300, durationHrs = 2) => ({
  name,
  why: 'A classic',
  durationHrs,
  estCost,
  bestTime: 'morning',
});

let spent = 0;
let lat = 20;

// Each test uses its own coordinates, because results are cached per place
beforeEach(() => {
  lat += 5;
  mock.method(Destination, 'findOne', async () => ({
    _id: oid(),
    name: 'Udaipur',
    lat,
    lng: 73.7,
  }));
  mock.method(Activity, 'find', async () => []);
  mock.method(Expense, 'find', () =>
    query(
      spent ? [{ amount: spent, category: 'food', date: new Date(), paidBy: 'a' }] : [],
    ),
  );
});
afterEach(() => {
  spent = 0;
  mock.restoreAll();
});

const ask = () =>
  recommendForDay({ trip, destinationId: String(oid()), day: '2026-12-02' });

test('returns AI picks, keeping only real places that fit the budget and the day', async () => {
  const { impl } = fakeFetch([
    { match: 'opentripmap', body: places },
    {
      match: '/chat/completions',
      body: llmReply([
        pick('City Palace', 300),
        pick('Invented Museum'),
        pick('Lake Pichola', 99999),
      ]),
    },
  ]);
  mock.method(globalThis, 'fetch', impl);

  const result = await ask();

  assert.equal(result.source, 'ai');
  assert.deepEqual(
    result.items.map((i) => i.name),
    ['City Palace'],
  );
  assert.equal(result.freeHours, 14);
  assert.equal(result.remainingBudget, 10000);
  assert.equal(result.cached, false);
});

test('falls back to popular places when the LLM fails', async () => {
  const { impl } = fakeFetch([
    { match: 'opentripmap', body: places },
    { match: '/chat/completions', status: 500, body: {} },
  ]);
  mock.method(globalThis, 'fetch', impl);

  const result = await ask();
  assert.equal(result.source, 'popular');
  assert.equal(result.items[0].name, 'City Palace');
});

test('falls back when the LLM answers with something that is not the JSON we asked for', async () => {
  const { impl } = fakeFetch([
    { match: 'opentripmap', body: places },
    {
      match: '/chat/completions',
      body: { choices: [{ message: { content: 'Sure! Visit the palace.' } }] },
    },
  ]);
  mock.method(globalThis, 'fetch', impl);
  assert.equal((await ask()).source, 'popular');
});

test('skips the LLM entirely when the budget is used up', async () => {
  spent = 10000;
  const { impl, calls } = fakeFetch([{ match: 'opentripmap', body: places }]);
  mock.method(globalThis, 'fetch', impl);

  const result = await ask();
  assert.equal(result.source, 'popular');
  assert.equal(result.remainingBudget, 0);
  assert.ok(calls.every((c) => !c.href.includes('/chat/completions')));
});

test('the second identical request is served from cache with no outside calls', async () => {
  const { impl, calls } = fakeFetch([
    { match: 'opentripmap', body: places },
    { match: '/chat/completions', body: llmReply([pick('City Palace')]) },
  ]);
  mock.method(globalThis, 'fetch', impl);

  await ask();
  const callsAfterFirst = calls.length;
  const again = await ask();

  assert.equal(again.cached, true);
  assert.equal(calls.length, callsAfterFirst);
});

test('reports "unavailable" instead of failing when places cannot be fetched', async () => {
  mock.method(
    globalThis,
    'fetch',
    fakeFetch([{ match: 'opentripmap', fail: true }]).impl,
  );
  const result = await ask();
  assert.equal(result.source, 'unavailable');
  assert.deepEqual(result.items, []);
});

test('unknown destination is a 404', async () => {
  mock.method(Destination, 'findOne', async () => null);
  await assert.rejects(ask(), { statusCode: 404 });
});
