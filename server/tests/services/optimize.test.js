import '../helpers/setupEnv.js';
import { afterEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { previewOptimization } from '../../src/services/optimizeService.js';
import { fakeFetch } from '../helpers/fakes.js';

afterEach(() => mock.restoreAll());

// Delhi, Udaipur, Jaipur, Jodhpur: booked in an inefficient order
const stops = [
  { id: 'delhi', lat: 28.6139, lng: 77.209 },
  { id: 'udaipur', lat: 24.5854, lng: 73.7125 },
  { id: 'jaipur', lat: 26.9124, lng: 75.7873 },
  { id: 'jodhpur', lat: 26.2389, lng: 73.0243 },
];

test('needs at least three destinations', async () => {
  await assert.rejects(previewOptimization(stops.slice(0, 2), 'distance'), {
    statusCode: 400,
  });
});

test('falls back to straight-line estimates when OSRM is down', async () => {
  const { impl } = fakeFetch([{ match: '/table/v1/driving', fail: true }]);
  mock.method(globalThis, 'fetch', impl);

  const result = await previewOptimization(stops, 'distance');

  assert.equal(result.source, 'estimate');
  assert.equal(result.unit, 'km');
  assert.equal(result.proposedIds[0], 'delhi'); // the first stop stays fixed
  assert.deepEqual([...result.proposedIds].sort(), stops.map((s) => s.id).sort());
  assert.ok(result.saving > 0 && result.changed);
  assert.equal(
    Math.round((result.currentTotal - result.proposedTotal) * 10) / 10,
    result.saving,
  );
});

test('uses the OSRM matrix when it answers, converting metres to km', async () => {
  const km = [
    [0, 10, 20],
    [10, 0, 10],
    [20, 10, 0],
  ];
  const { impl, calls } = fakeFetch([
    {
      match: '/table/v1/driving',
      body: { code: 'Ok', distances: km.map((r) => r.map((v) => v * 1000)) },
    },
  ]);
  mock.method(globalThis, 'fetch', impl);

  const result = await previewOptimization(stops.slice(0, 3), 'distance');

  assert.equal(result.source, 'osrm');
  assert.match(calls[0].href, /annotations=distance/);
  assert.equal(result.currentTotal, 20);
  assert.equal(result.changed, false);
  assert.equal(result.saving, 0);
});

test('time mode asks for durations and reports minutes', async () => {
  const minutes = [
    [0, 30, 90],
    [30, 0, 30],
    [90, 30, 0],
  ];
  const { impl, calls } = fakeFetch([
    {
      match: '/table/v1/driving',
      body: { code: 'Ok', durations: minutes.map((r) => r.map((v) => v * 60)) },
    },
  ]);
  mock.method(globalThis, 'fetch', impl);

  const result = await previewOptimization(stops.slice(0, 3), 'time');
  assert.match(calls[0].href, /annotations=duration/);
  assert.equal(result.unit, 'min');
  assert.equal(result.currentTotal, 60);
});
