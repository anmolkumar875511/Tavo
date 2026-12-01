import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PresenceStore } from '../src/sockets/presenceStore.js';
import { assertFresh } from '../src/utils/versioning.js';

const ana = { id: 'u1', name: 'Ana' };
const ben = { id: 'u2', name: 'Ben' };

test('presence lists each person once even with several tabs', () => {
  const store = new PresenceStore();
  store.join('t1', 's1', ben);
  store.join('t1', 's2', ana);
  store.join('t1', 's3', ana);
  assert.deepEqual(
    store.list('t1').map((u) => u.name),
    ['Ana', 'Ben'],
  );
});

test('a person stays online until their last tab closes', () => {
  const store = new PresenceStore();
  store.join('t1', 's2', ana);
  store.join('t1', 's3', ana);
  store.leave('t1', 's2');
  assert.equal(store.list('t1').length, 1);
  store.leave('t1', 's3');
  assert.equal(store.list('t1').length, 0);
});

test('leaveAll reports every trip the socket was in', () => {
  const store = new PresenceStore();
  store.join('t1', 's1', ana);
  store.join('t2', 's1', ana);
  store.join('t2', 's9', ben);
  assert.deepEqual(store.leaveAll('s1').sort(), ['t1', 't2']);
  assert.deepEqual(
    store.list('t2').map((u) => u.name),
    ['Ben'],
  );
  assert.deepEqual(store.leaveAll('s1'), []);
});

test('clear removes a whole trip room', () => {
  const store = new PresenceStore();
  store.join('t1', 's1', ana);
  store.clear('t1');
  assert.deepEqual(store.list('t1'), []);
});

test('assertFresh only rejects a version mismatch', () => {
  assert.doesNotThrow(() => assertFresh(3, 3));
  assert.doesNotThrow(() => assertFresh(3, undefined));
  assert.throws(
    () => assertFresh(4, 3),
    (e) => e.statusCode === 409 && !e.details,
  );
});
