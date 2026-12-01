import '../helpers/setupEnv.js';
import '../helpers/setupRecommendEnv.js';
import { afterEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { chat, isLlmConfigured } from '../../src/services/llm/llmClient.js';
import { fetchNearbyPlaces } from '../../src/services/places/openTripMapClient.js';
import { fetchOsrmMatrix } from '../../src/services/routing/osrmClient.js';
import { searchPlaces } from '../../src/services/geocodeService.js';
import { fakeFetch } from '../helpers/fakes.js';

afterEach(() => mock.restoreAll());

test('llm: sends the token and model, asks for JSON, returns the text', async () => {
  const { impl, calls } = fakeFetch([
    {
      match: '/chat/completions',
      body: { choices: [{ message: { content: '{"ok":true}' } }] },
    },
  ]);
  mock.method(globalThis, 'fetch', impl);

  const text = await chat({
    messages: [{ role: 'user', content: 'hi' }],
    json: true,
    maxTokens: 50,
  });
  const body = JSON.parse(calls[0].options.body);

  assert.ok(isLlmConfigured());
  assert.equal(text, '{"ok":true}');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer llm-token');
  assert.equal(body.model, 'cheap-model');
  assert.equal(body.max_tokens, 50);
  assert.deepEqual(body.response_format, { type: 'json_object' });
});

test('llm: a failed request becomes a 502 and an empty reply becomes empty text', async () => {
  mock.method(
    globalThis,
    'fetch',
    fakeFetch([{ match: '/chat/completions', status: 429, body: {} }]).impl,
  );
  await assert.rejects(chat({ messages: [] }), { statusCode: 502 });

  mock.method(
    globalThis,
    'fetch',
    fakeFetch([{ match: '/chat/completions', body: {} }]).impl,
  );
  assert.equal(await chat({ messages: [] }), '');
});

test('osrm: converts to km and minutes, and rejects matrices with holes', async () => {
  const distances = [
    [0, 2500],
    [2500, 0],
  ];
  mock.method(
    globalThis,
    'fetch',
    fakeFetch([{ match: '/table/', body: { code: 'Ok', distances } }]).impl,
  );
  assert.deepEqual(
    await fetchOsrmMatrix(
      [
        { lat: 1, lng: 2 },
        { lat: 3, lng: 4 },
      ],
      'distance',
    ),
    [
      [0, 2.5],
      [2.5, 0],
    ],
  );

  const holes = [
    [0, null],
    [null, 0],
  ];
  mock.method(
    globalThis,
    'fetch',
    fakeFetch([{ match: '/table/', body: { code: 'Ok', durations: holes } }]).impl,
  );
  await assert.rejects(
    fetchOsrmMatrix(
      [
        { lat: 1, lng: 2 },
        { lat: 3, lng: 4 },
      ],
      'time',
    ),
  );
});

test('osrm: puts longitude before latitude in the URL', async () => {
  const { impl, calls } = fakeFetch([
    { match: '/table/', body: { code: 'Ok', distances: [[0]] } },
  ]);
  mock.method(globalThis, 'fetch', impl);
  await fetchOsrmMatrix([{ lat: 10, lng: 20 }], 'distance');
  assert.match(calls[0].href, /\/driving\/20,10\?/);
});

test('opentripmap: returns tidy places and throws on errors', async () => {
  const rows = [
    { name: 'Fort', rate: '3h', dist: 120.4, kinds: 'fortifications,historic' },
    { name: '  ', rate: 3 },
  ];
  const { impl, calls } = fakeFetch([{ match: 'opentripmap', body: rows }]);
  mock.method(globalThis, 'fetch', impl);

  const places = await fetchNearbyPlaces({ lat: 24.5, lng: 73.7 });
  assert.deepEqual(places, [
    { name: 'Fort', rate: 3, distanceM: 120, kinds: ['fortifications', 'historic'] },
  ]);
  assert.match(calls[0].href, /apikey=places-key/);

  mock.method(
    globalThis,
    'fetch',
    fakeFetch([{ match: 'opentripmap', status: 401, body: {} }]).impl,
  );
  await assert.rejects(fetchNearbyPlaces({ lat: 1, lng: 1 }));
});

test('geocoding: identifies the app, caches repeats, and hides upstream errors', async () => {
  const rows = [
    { place_id: 7, lat: '15.29', lon: '74.12', display_name: 'Goa, India', name: 'Goa' },
  ];
  const { impl, calls } = fakeFetch([{ match: '/search', body: rows }]);
  mock.method(globalThis, 'fetch', impl);

  const first = await searchPlaces('Goa India');
  const second = await searchPlaces('goa india');

  assert.equal(first[0].name, 'Goa');
  assert.equal(second, first);
  assert.equal(calls.length, 1);
  assert.match(calls[0].options.headers['User-Agent'], /Tavo/);

  mock.method(
    globalThis,
    'fetch',
    fakeFetch([{ match: '/search', status: 503, body: {} }]).impl,
  );
  await assert.rejects(searchPlaces('somewhere else'), { statusCode: 502 });
});
