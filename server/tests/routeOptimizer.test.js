import { test } from 'node:test';
import assert from 'node:assert/strict';
import { haversineKm, haversineMatrix } from '../src/utils/geo.js';
import {
  nearestNeighbor,
  optimizeRoute,
  routeCost,
  twoOpt,
} from '../src/utils/routeOptimizer.js';

// Cities on a line (distances in km): A=0, B=10, C=20, D=30, E=40
const line = (positions) => positions.map((a) => positions.map((b) => Math.abs(a - b)));

test('haversine: Delhi to Mumbai is about 1150 km', () => {
  const km = haversineKm({ lat: 28.6139, lng: 77.209 }, { lat: 19.076, lng: 72.8777 });
  assert.ok(km > 1100 && km < 1200, `got ${km}`);
  assert.equal(
    haversineMatrix([
      { lat: 0, lng: 0 },
      { lat: 0, lng: 1 },
    ])[0][0],
    0,
  );
});

test('optimizer untangles a zig-zag route and keeps the first stop fixed', () => {
  const matrix = line([0, 40, 10, 30, 20]); // visiting order 0,40,10,30,20 is wasteful
  const { order, oldCost, newCost } = optimizeRoute(matrix);
  assert.equal(order[0], 0);
  assert.equal(oldCost, 40 + 30 + 20 + 10);
  assert.equal(newCost, 40);
  assert.ok(newCost < oldCost);
});

test('optimizer never returns a worse route and leaves a perfect one alone', () => {
  const matrix = line([0, 10, 20, 30]);
  const result = optimizeRoute(matrix);
  assert.deepEqual(result.order, [0, 1, 2, 3]);
  assert.equal(result.newCost, result.oldCost);
});

test('handles tiny inputs', () => {
  assert.deepEqual(optimizeRoute([[0]]).order, [0]);
  assert.deepEqual(optimizeRoute(line([0, 5])).order, [0, 1]);
});

test('nearestNeighbor and twoOpt produce full permutations', () => {
  const matrix = line([0, 7, 3, 9, 1, 5]);
  const nn = nearestNeighbor(matrix);
  assert.deepEqual([...nn].sort(), [0, 1, 2, 3, 4, 5]);
  const improved = twoOpt([0, 3, 1, 5, 2, 4], matrix);
  assert.deepEqual([...improved].sort(), [0, 1, 2, 3, 4, 5]);
  assert.ok(routeCost(improved, matrix) <= routeCost([0, 3, 1, 5, 2, 4], matrix));
});

test('works with asymmetric costs (one-way roads)', () => {
  const matrix = [
    [0, 5, 50],
    [50, 0, 5],
    [5, 50, 0],
  ];
  const { order, newCost } = optimizeRoute(matrix);
  assert.deepEqual(order, [0, 1, 2]);
  assert.equal(newCost, 10);
});
