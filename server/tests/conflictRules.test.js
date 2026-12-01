import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectConflicts, plannedHours } from '../src/utils/conflictRules.js';

const jaipur = { id: 'd1', name: 'Jaipur', lat: 26.9124, lng: 75.7873 };
const delhi = { id: 'd2', name: 'Delhi', lat: 28.6139, lng: 77.209 }; // ~240 km away
const act = (id, destinationId, start, end, title = id) => ({
  id,
  destinationId,
  title,
  start: `2026-12-02T${start}:00Z`,
  end: end ? `2026-12-02T${end}:00Z` : null,
});
const run = (activities) =>
  detectConflicts({ activities, destinations: [jaipur, delhi] });

test('no conflicts for a relaxed day', () => {
  assert.deepEqual(
    run([act('a', 'd1', '09:00', '11:00'), act('b', 'd1', '12:00', '14:00')]),
    [],
  );
});

test('overlap is an error', () => {
  const [conflict] = run([
    act('a', 'd1', '09:00', '11:00'),
    act('b', 'd1', '10:30', '12:00'),
  ]);
  assert.equal(conflict.type, 'overlap');
  assert.equal(conflict.severity, 'error');
  assert.deepEqual(conflict.activityIds, ['a', 'b']);
});

test('back-to-back activities do not overlap', () => {
  assert.deepEqual(
    run([act('a', 'd1', '09:00', '11:00'), act('b', 'd1', '11:00', '12:00')]),
    [],
  );
});

test('travel between cities needs more time than the gap allows', () => {
  const conflicts = run([
    act('a', 'd1', '09:00', '11:00'),
    act('b', 'd2', '11:30', '13:00'),
  ]);
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].type, 'travel');
  assert.equal(conflicts[0].severity, 'warning');
  assert.deepEqual(
    run([act('a', 'd1', '09:00', '10:00'), act('b', 'd2', '18:00', '19:00')]),
    [],
  );
});

test('an overloaded day is flagged once', () => {
  const conflicts = run([
    act('a', 'd1', '06:00', '13:00'),
    act('b', 'd1', '13:00', '22:00'),
  ]);
  const overload = conflicts.filter((c) => c.type === 'overload');
  assert.equal(overload.length, 1);
  assert.match(overload[0].message, /16 hours/);
});

test('activities without an end count as one hour', () => {
  assert.equal(plannedHours([act('a', 'd1', '09:00', null)]), 1);
});

test('days are checked separately and sorted by start time', () => {
  const nextDay = {
    id: 'c',
    destinationId: 'd1',
    title: 'c',
    start: '2026-12-03T09:00:00Z',
    end: '2026-12-03T10:00:00Z',
  };
  const conflicts = run([
    act('b', 'd1', '10:30', '12:00'),
    act('a', 'd1', '09:00', '11:00'),
    nextDay,
  ]);
  assert.equal(conflicts.length, 1);
  assert.deepEqual(conflicts[0].activityIds, ['a', 'b']);
});
