import { asyncHandler } from '../utils/asyncHandler.js';
import * as expenseService from '../services/expenseService.js';
import { recordChange } from '../services/collabService.js';
import { EVENTS } from '../sockets/events.js';
import { expenseView, summaryView } from '../views/expenseView.js';

const notify = (req, action) =>
  recordChange({
    tripId: req.trip._id,
    user: req.user,
    event: EVENTS.EXPENSE,
    entity: 'expense',
    action,
  });

export const list = asyncHandler(async (req, res) => {
  const expenses = await expenseService.listExpenses(req.trip._id);
  res.json(expenses.map(expenseView));
});

export const create = asyncHandler(async (req, res) => {
  const expense = await expenseService.addExpense(req.trip, req.user.id, req.body);
  await notify(req, 'created');
  res.status(201).json(expenseView(expense));
});

export const update = asyncHandler(async (req, res) => {
  const expense = await expenseService.updateExpense(req.resource, req.trip, req.body);
  await notify(req, 'updated');
  res.json(expenseView(expense));
});

export const remove = asyncHandler(async (req, res) => {
  await expenseService.removeExpense(req.resource);
  await notify(req, 'deleted');
  res.status(204).end();
});

export const summary = asyncHandler(async (req, res) => {
  res.json(summaryView(req.trip, await expenseService.getSummary(req.trip)));
});
