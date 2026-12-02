import './helpers/setupEnv.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDemoTrip, DEMO_USERS } from '../src/seed/demoData.js';
import { buildSummary } from '../src/utils/budgetRules.js';
import { detectConflicts } from '../src/utils/conflictRules.js';
import { haversineMatrix } from '../src/utils/geo.js';
import { isWithinRange } from '../src/utils/dates.js';
import { computeBalances, suggestPayments } from '../src/utils/settlementRules.js';
import { optimizeRoute } from '../src/utils/routeOptimizer.js';
import { toCents } from '../src/utils/money.js';

const ids = Object.fromEntries(DEMO_USERS.map((u) => [u.key, `id-${u.key}`]));
const today = new Date('2026-11-29T15:30:00Z');
const demo = buildDemoTrip({ ids, today });

const withIds = () => ({
  destinations: demo.destinations.map((d) => ({ ...d, id: d.key })),
  activities: demo.activities.map((a, i) => ({
    ...a,
    id: `a${i}`,
    destinationId: a.stop,
  })),
});

test('the demo trip starts two weeks from today and lasts eight days', () => {
  assert.equal(demo.trip.startDate.toISOString(), '2026-12-13T00:00:00.000Z');
  assert.equal(demo.trip.endDate.toISOString(), '2026-12-20T00:00:00.000Z');
});

test('every member is listed once, with one owner and one viewer', () => {
  const roles = demo.trip.members.map((m) => m.role);
  assert.equal(demo.trip.members.length, DEMO_USERS.length);
  assert.equal(roles.filter((r) => r === 'owner').length, 1);
  assert.equal(roles.filter((r) => r === 'viewer').length, 1);
});

test('all stays and activities fall inside the trip dates', () => {
  const { startDate, endDate } = demo.trip;
  for (const d of demo.destinations) {
    assert.ok(isWithinRange(d.arrivalDate, startDate, endDate), d.name);
    assert.ok(isWithinRange(d.departureDate, startDate, endDate), d.name);
  }
  for (const a of demo.activities) {
    assert.ok(isWithinRange(a.start, startDate, endDate), a.title);
    assert.ok(a.end > a.start, a.title);
  }
});

test('the plan shows exactly one clear conflict to fix', () => {
  const conflicts = detectConflicts(withIds());
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].type, 'overlap');
});

test('the stops are booked in a poor order, so route optimization has savings to show', () => {
  const { oldCost, newCost } = optimizeRoute(haversineMatrix(demo.destinations));
  assert.ok(oldCost - newCost > 100);
});

test('spending is close to the budget, which triggers the amber alert', () => {
  const summary = buildSummary({ expenses: demo.expenses, budget: demo.trip.budget });
  assert.equal(summary.status, 'warning');
  assert.ok(summary.usedPercent >= 80 && summary.usedPercent < 100);
});

test('every split adds up to its expense, and some people still owe money', () => {
  for (const e of demo.expenses) {
    const shares = e.splitAmong.reduce((sum, s) => sum + toCents(s.share), 0);
    assert.equal(shares, toCents(e.amount), e.title);
  }
  const balances = computeBalances({
    expenses: demo.expenses,
    memberIds: Object.values(ids),
  });
  assert.ok(suggestPayments(balances).length > 0);
});

test('the demo has open proposals that voting can act on, and none of them clash with the plan', () => {
  assert.ok(demo.proposals.length >= 2);
  const voters = new Set(
    DEMO_USERS.filter((u) => u.role !== 'viewer').map((u) => ids[u.key]),
  );
  const { startDate, endDate } = demo.trip;

  for (const p of demo.proposals) {
    assert.equal(p.status, 'proposed', p.title);
    assert.ok(isWithinRange(p.start, startDate, endDate), p.title);
    assert.ok(voters.has(p.proposedBy), `${p.title} is proposed by someone who can vote`);
    for (const vote of p.votes)
      assert.ok(voters.has(vote.userId), `${p.title}: a viewer voted`);
  }
  // Proposals live apart from the plan, so the demo conflict count is unchanged
  assert.equal(detectConflicts(withIds()).length, 1);
});
