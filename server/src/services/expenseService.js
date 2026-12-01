import { Expense } from '../models/Expense.js';
import { AppError } from '../utils/AppError.js';
import { buildSummary } from '../utils/budgetRules.js';
import { assertFresh } from '../utils/versioning.js';
import { resolveSplit } from '../utils/splitRules.js';

const memberIds = (trip) =>
  trip.members.filter((m) => m.userId).map((m) => String(m.userId._id ?? m.userId));

const assertMember = (trip, userId) => {
  if (!memberIds(trip).includes(String(userId))) {
    throw new AppError('The payer must be a member of this trip', 400, { paidBy: 'Pick a trip member' });
  }
};

export const listExpenses = (tripId) => Expense.find({ tripId }).sort('-date -createdAt');

export const addExpense = async (trip, userId, data) => {
  const paidBy = data.paidBy ?? userId;
  assertMember(trip, paidBy);
  return Expense.create({
    ...data,
    paidBy,
    tripId: trip._id,
    splitAmong: resolveSplit({
      amount: data.amount,
      entries: data.splitAmong,
      memberIds: memberIds(trip),
    }),
  });
};

export const updateExpense = async (expense, trip, { version, splitAmong, ...changes }) => {
  assertFresh(expense.version, version);
  if (changes.paidBy) assertMember(trip, changes.paidBy);
  Object.assign(expense, changes);
  expense.version += 1;
  if (splitAmong || changes.amount !== undefined) {
    // New amount without a new split: keep the same people, split equally
    const same = expense.splitAmong.map((s) => ({ userId: String(s.userId) }));
    expense.splitAmong = resolveSplit({
      amount: expense.amount,
      entries: splitAmong ?? (same.length ? same : undefined),
      memberIds: memberIds(trip),
    });
  }
  return expense.save();
};

export const removeExpense = (expense) => expense.deleteOne();

export const getSummary = async (trip) =>
  buildSummary({ expenses: await listExpenses(trip._id), budget: trip.budget });
