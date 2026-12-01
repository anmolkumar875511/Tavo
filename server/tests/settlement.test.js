import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeBalances, suggestPayments } from '../src/utils/settlementRules.js';
import { resolveSplit } from '../src/utils/splitRules.js';

const members = ['a', 'b', 'c'];
const equal = (amount, paidBy, ids = members) => ({
  amount,
  paidBy,
  splitAmong: ids.map((userId) => ({ userId, share: amount / ids.length })),
});
const total = (map) => [...map.values()].reduce((t, v) => t + v, 0);

test('balances: payer is owed, others owe, and everything sums to zero', () => {
  const balances = computeBalances({ expenses: [equal(300, 'a')], memberIds: members });
  assert.equal(balances.get('a'), 20000);
  assert.equal(balances.get('b'), -10000);
  assert.equal(balances.get('c'), -10000);
  assert.equal(total(balances), 0);
});

test('suggested payments clear every balance with the fewest payments', () => {
  const expenses = [equal(300, 'a'), equal(150, 'b'), equal(60, 'c')];
  const balances = computeBalances({ expenses, memberIds: members });
  const payments = suggestPayments(balances);
  assert.ok(payments.length <= members.length - 1);

  const after = new Map(balances);
  for (const p of payments) {
    after.set(p.fromUserId, after.get(p.fromUserId) + Math.round(p.amount * 100));
    after.set(p.toUserId, after.get(p.toUserId) - Math.round(p.amount * 100));
  }
  assert.ok([...after.values()].every((v) => v === 0));
});

test('a settled payment reduces what is still owed', () => {
  const expenses = [equal(300, 'a')];
  const settlements = [{ fromUserId: 'b', toUserId: 'a', amount: 100 }];
  const payments = suggestPayments(
    computeBalances({ expenses, settlements, memberIds: members }),
  );
  assert.deepEqual(payments, [{ fromUserId: 'c', toUserId: 'a', amount: 100 }]);
});

test('nobody owes anything when expenses are balanced', () => {
  const expenses = [equal(90, 'a'), equal(90, 'b'), equal(90, 'c')];
  assert.deepEqual(
    suggestPayments(computeBalances({ expenses, memberIds: members })),
    [],
  );
});

test('cents survive awkward amounts', () => {
  const expenses = [
    {
      amount: 100,
      paidBy: 'a',
      splitAmong: [
        { userId: 'a', share: 33.34 },
        { userId: 'b', share: 33.33 },
        { userId: 'c', share: 33.33 },
      ],
    },
  ];
  const balances = computeBalances({ expenses, memberIds: members });
  assert.equal(total(balances), 0);
  const [first, ...rest] = suggestPayments(balances);
  assert.equal(first.amount + rest.reduce((t, p) => t + p.amount, 0), 66.66);
});

test('resolveSplit: equal, subset, and custom', () => {
  assert.deepEqual(
    resolveSplit({ amount: 90, memberIds: members }).map((s) => s.share),
    [30, 30, 30],
  );
  assert.deepEqual(
    resolveSplit({
      amount: 90,
      entries: [{ userId: 'a' }, { userId: 'b' }],
      memberIds: members,
    }),
    [
      { userId: 'a', share: 45 },
      { userId: 'b', share: 45 },
    ],
  );
  const custom = resolveSplit({
    amount: 100,
    entries: [
      { userId: 'a', share: 70 },
      { userId: 'b', share: 30 },
    ],
    memberIds: members,
  });
  assert.deepEqual(custom, [
    { userId: 'a', share: 70 },
    { userId: 'b', share: 30 },
  ]);
});

test('resolveSplit rejects bad splits', () => {
  const bad = (entries) => () =>
    resolveSplit({ amount: 100, entries, memberIds: members });
  assert.throws(
    bad([
      { userId: 'a', share: 60 },
      { userId: 'b', share: 30 },
    ]),
    /add up to 90/,
  );
  assert.throws(bad([{ userId: 'a' }, { userId: 'a' }]), /only once/);
  assert.throws(bad([{ userId: 'zzz' }]), /on this trip/);
  assert.throws(
    bad([{ userId: 'a', share: 100 }, { userId: 'b' }]),
    /everyone an amount/,
  );
});
