import { EXPENSE_CATEGORIES } from '../config/constants.js';
import { fromCents, toCents } from './money.js';

export const WARN_AT = 0.8;

export const budgetStatus = (totalCents, budgetCents) => {
  if (budgetCents <= 0) return 'none';
  if (totalCents > budgetCents) return 'over';
  return totalCents >= budgetCents * WARN_AT ? 'warning' : 'ok';
};

export const buildSummary = ({ expenses, budget }) => {
  const byCategory = Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c, { cents: 0, count: 0 }]));
  let totalCents = 0;

  for (const expense of expenses) {
    const cents = toCents(expense.amount);
    const bucket = byCategory[expense.category] ?? byCategory.other;
    bucket.cents += cents;
    bucket.count += 1;
    totalCents += cents;
  }

  const budgetCents = toCents(budget);
  return {
    total: fromCents(totalCents),
    budget,
    remaining: fromCents(budgetCents - totalCents),
    usedPercent: budgetCents > 0 ? Math.round((totalCents / budgetCents) * 1000) / 10 : null,
    status: budgetStatus(totalCents, budgetCents),
    expenseCount: expenses.length,
    byCategory: EXPENSE_CATEGORIES.map((category) => ({
      category,
      total: fromCents(byCategory[category].cents),
      count: byCategory[category].count,
    })),
  };
};
