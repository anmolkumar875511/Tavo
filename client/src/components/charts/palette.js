import { EXPENSE_CATEGORIES } from '../../utils/constants.js';

export const chartColor = (index) => `rgb(var(--chart-${(index % 5) + 1}))`;

export const CATEGORY_COLORS = Object.fromEntries(
  EXPENSE_CATEGORIES.map(({ value }, index) => [value, chartColor(index)]),
);
