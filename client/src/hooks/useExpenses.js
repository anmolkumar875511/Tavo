import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addExpenseRequest,
  deleteExpenseRequest,
  fetchExpenses,
  fetchSummary,
  updateExpenseRequest,
} from '../api/expense.api.js';
import { tripKeys } from './useTrip.js';

export const useExpenses = (tripId) =>
  useQuery({ queryKey: tripKeys.expenses(tripId), queryFn: () => fetchExpenses(tripId) });

export const useExpenseSummary = (tripId) =>
  useQuery({ queryKey: tripKeys.summary(tripId), queryFn: () => fetchSummary(tripId) });

// Any expense change affects both the list and the totals
const useExpenseMutation = (tripId, mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: tripKeys.expenses(tripId) });
      queryClient.invalidateQueries({ queryKey: tripKeys.summary(tripId) });
      queryClient.invalidateQueries({ queryKey: tripKeys.settlements(tripId) });
    },
  });
};

export const useAddExpense = (tripId) =>
  useExpenseMutation(tripId, (payload) => addExpenseRequest(tripId, payload));
export const useUpdateExpense = (tripId) => useExpenseMutation(tripId, updateExpenseRequest);
export const useDeleteExpense = (tripId) => useExpenseMutation(tripId, deleteExpenseRequest);
