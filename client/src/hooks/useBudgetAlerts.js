import { useEffect, useRef } from 'react';
import { useToastStore } from '../store/toastStore.js';
import { formatCurrency } from '../utils/format.js';
import { useExpenseSummary } from './useExpenses.js';

// Tells everyone on the trip when spending crosses 80% or 100% of the budget
export const useBudgetAlerts = (tripId) => {
  const { data } = useExpenseSummary(tripId);
  const push = useToastStore((s) => s.push);
  const previous = useRef(null);

  useEffect(() => {
    previous.current = null;
  }, [tripId]);

  useEffect(() => {
    if (!data) return;
    const level = data.alerts[0]?.threshold ?? 0;
    if (previous.current !== null && level > previous.current) {
      push(
        level >= 100
          ? `Over budget by ${formatCurrency(Math.abs(data.remaining), data.currency)}`
          : `Budget alert: ${level}% used`,
      );
    }
    previous.current = level;
  }, [data, push]);
};
