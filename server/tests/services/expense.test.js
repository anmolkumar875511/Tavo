import '../helpers/setupEnv.js';
import { afterEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { Expense } from '../../src/models/Expense.js';
import {
  addExpense,
  getSummary,
  removeExpense,
  updateExpense,
} from '../../src/services/expenseService.js';
import { fakeTrip, fakeUser, oid, query } from '../helpers/fakes.js';

afterEach(() => mock.restoreAll());

const [ana, ben, cy] = [
  fakeUser({ name: 'Ana' }),
  fakeUser({ name: 'Ben' }),
  fakeUser({ name: 'Cy' }),
];
const trip = fakeTrip({
  members: [
    { user: ana, role: 'owner' },
    { user: ben, role: 'editor' },
    { user: cy, role: 'viewer' },
  ],
});

const record = (overrides = {}) => ({
  amount: 90,
  paidBy: ana._id,
  version: 1,
  splitAmong: [
    { userId: ana._id, share: 30 },
    { userId: ben._id, share: 30 },
    { userId: cy._id, share: 30 },
  ],
  saved: 0,
  save() {
    this.saved += 1;
    return this;
  },
  ...overrides,
});

test('addExpense defaults the payer to the signed-in user and splits equally', async () => {
  let created;
  mock.method(Expense, 'create', async (doc) => (created = doc));

  await addExpense(trip, ana.id, {
    title: 'Dinner',
    amount: 90,
    category: 'food',
    date: new Date(),
  });

  assert.equal(created.paidBy, ana.id);
  assert.equal(created.tripId, trip._id);
  assert.deepEqual(
    created.splitAmong.map((s) => s.share),
    [30, 30, 30],
  );
});

test('addExpense refuses a payer who is not on the trip', async () => {
  await assert.rejects(
    addExpense(trip, ana.id, { title: 'Taxi', amount: 10, paidBy: String(oid()) }),
    { statusCode: 400, details: { paidBy: 'Pick a trip member' } },
  );
});

test('updateExpense rejects a stale edit and changes nothing', async () => {
  const expense = record({ version: 3 });
  await assert.rejects(updateExpense(expense, trip, { version: 2, title: 'x' }), {
    statusCode: 409,
  });
  assert.equal(expense.saved, 0);
});

test('updateExpense re-splits the same people when only the amount changes', async () => {
  const expense = record({
    splitAmong: [
      { userId: ana._id, share: 50 },
      { userId: ben._id, share: 50 },
    ],
    amount: 100,
  });
  await updateExpense(expense, trip, { version: 1, amount: 60 });

  assert.equal(expense.version, 2);
  assert.deepEqual(
    expense.splitAmong.map((s) => s.share),
    [30, 30],
  );
  assert.equal(expense.saved, 1);
});

test('updateExpense accepts a custom split that adds up', async () => {
  const expense = record();
  await updateExpense(expense, trip, {
    splitAmong: [
      { userId: String(ana._id), share: 60 },
      { userId: String(ben._id), share: 30 },
    ],
  });
  assert.deepEqual(
    expense.splitAmong.map((s) => s.share),
    [60, 30],
  );
});

test('removeExpense deletes the document', async () => {
  const deleteOne = mock.fn(async () => {});
  await removeExpense({ deleteOne });
  assert.equal(deleteOne.mock.callCount(), 1);
});

test('getSummary reports spend against the trip budget', async () => {
  mock.method(Expense, 'find', () =>
    query([record({ amount: 8500, category: 'stay', date: new Date('2026-12-02') })]),
  );
  const summary = await getSummary(trip);
  assert.equal(summary.total, 8500);
  assert.equal(summary.remaining, 1500);
  assert.equal(summary.status, 'warning');
});
