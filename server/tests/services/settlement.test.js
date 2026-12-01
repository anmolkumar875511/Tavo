import '../helpers/setupEnv.js';
import { afterEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { Expense } from '../../src/models/Expense.js';
import { Settlement } from '../../src/models/Settlement.js';
import {
  getSettlementState,
  recordPayment,
  undoPayment,
} from '../../src/services/settlementService.js';
import { fakeTrip, fakeUser, query } from '../helpers/fakes.js';

afterEach(() => mock.restoreAll());

const [ana, ben] = [fakeUser({ name: 'Ana' }), fakeUser({ name: 'Ben' })];
const trip = fakeTrip({
  members: [
    { user: ana, role: 'owner' },
    { user: ben, role: 'editor' },
  ],
});

// Ana paid 100 for both, so Ben owes Ana 50
const expenses = [
  {
    paidBy: ana._id,
    amount: 100,
    splitAmong: [
      { userId: ana._id, share: 50 },
      { userId: ben._id, share: 50 },
    ],
  },
];
const stubDb = (settled = []) => {
  mock.method(Expense, 'find', async () => expenses);
  mock.method(Settlement, 'find', () => query(settled));
};

test('state lists the payments that clear every balance', async () => {
  stubDb();
  const { balances, payments } = await getSettlementState(trip);
  assert.equal(balances.get(String(ana._id)), 5000);
  assert.deepEqual(payments, [
    { fromUserId: String(ben._id), toUserId: String(ana._id), amount: 50 },
  ]);
});

test('a recorded payment removes itself from the to-do list', async () => {
  stubDb([{ fromUserId: ben._id, toUserId: ana._id, amount: 50 }]);
  assert.deepEqual((await getSettlementState(trip)).payments, []);
});

test('recordPayment stores the suggested payment, paid by whoever pressed the button', async () => {
  stubDb();
  let created;
  mock.method(Settlement, 'create', async (doc) => (created = doc));

  await recordPayment(trip, ana, {
    fromUserId: String(ben._id),
    toUserId: String(ana._id),
    amount: 50,
  });

  assert.equal(created.amount, 50);
  assert.equal(created.settledBy, ana.id);
});

test('recordPayment refuses a payment the app does not suggest', async () => {
  stubDb();
  const create = mock.method(Settlement, 'create', async () => {});
  await assert.rejects(
    recordPayment(trip, ana, {
      fromUserId: String(ben._id),
      toUserId: String(ana._id),
      amount: 10,
    }),
    { statusCode: 409 },
  );
  assert.equal(create.mock.callCount(), 0);
});

test('undoPayment deletes the settlement', async () => {
  const deleteOne = mock.fn(async () => {});
  await undoPayment({ deleteOne });
  assert.equal(deleteOne.mock.callCount(), 1);
});
