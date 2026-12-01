import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSummary, budgetStatus } from '../src/utils/budgetRules.js';
import { equalSplit } from '../src/utils/splitRules.js';

const sum = (shares) => Math.round(shares.reduce((t, s) => t + s.share, 0) * 100) / 100;

test('equalSplit shares add up exactly, extra cents go first', () => {
  const shares = equalSplit(100, ['a', 'b', 'c']);
  assert.deepEqual(
    shares.map((s) => s.share),
    [33.34, 33.33, 33.33],
  );
  assert.equal(sum(shares), 100);
  assert.equal(sum(equalSplit(0.07, ['a', 'b', 'c'])), 0.07);
  assert.deepEqual(equalSplit(50, ['a']), [{ userId: 'a', share: 50 }]);
});

test('budgetStatus thresholds', () => {
  assert.equal(budgetStatus(100, 0), 'none');
  assert.equal(budgetStatus(7999, 10000), 'ok');
  assert.equal(budgetStatus(8000, 10000), 'warning');
  assert.equal(budgetStatus(10000, 10000), 'warning');
  assert.equal(budgetStatus(10001, 10000), 'over');
});

test('buildSummary totals per category without float drift', () => {
  const base = { paidBy: 'a', date: '2026-12-01T00:00:00Z' };
  const expenses = [
    { ...base, amount: 0.1, category: 'food' },
    { ...base, amount: 0.2, category: 'food' },
    { ...base, amount: 4500, category: 'stay' },
  ];
  const summary = buildSummary({ expenses, budget: 6000 });
  assert.equal(summary.total, 4500.3);
  assert.equal(summary.remaining, 1499.7);
  assert.equal(summary.usedPercent, 75);
  assert.equal(summary.status, 'ok');
  assert.equal(summary.expenseCount, 3);
  assert.equal(summary.byCategory.find((c) => c.category === 'food').total, 0.3);
  assert.equal(summary.byCategory.length, 5);
});

test('buildSummary with no budget or no expenses', () => {
  const summary = buildSummary({ expenses: [], budget: 0 });
  assert.equal(summary.total, 0);
  assert.equal(summary.usedPercent, null);
  assert.equal(summary.status, 'none');
});

test('summary includes per-day, per-person totals and alerts', () => {
  const expenses = [
    { amount: 100, category: 'food', paidBy: 'a', date: '2026-12-01T00:00:00Z' },
    { amount: 50, category: 'food', paidBy: 'b', date: '2026-12-01T00:00:00Z' },
    { amount: 900, category: 'stay', paidBy: 'a', date: '2026-12-02T00:00:00Z' },
  ];
  const summary = buildSummary({ expenses, budget: 1200 });
  assert.deepEqual(summary.byDay, [
    { date: '2026-12-01', total: 150 },
    { date: '2026-12-02', total: 900 },
  ]);
  assert.deepEqual(summary.byPerson, [
    { userId: 'a', total: 1000 },
    { userId: 'b', total: 50 },
  ]);
  assert.deepEqual(summary.alerts, [{ level: 'warning', threshold: 80 }]);
  assert.equal(buildSummary({ expenses, budget: 1000 }).alerts[0].level, 'danger');
  assert.deepEqual(buildSummary({ expenses, budget: 5000 }).alerts, []);
});
