import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchSettlements,
  recordPaymentRequest,
  undoPaymentRequest,
} from '../api/insights.api.js';
import { toast } from '../store/toastStore.js';
import { tripKeys } from './useTrip.js';

export const useSettlements = (tripId) =>
  useQuery({ queryKey: tripKeys.settlements(tripId), queryFn: () => fetchSettlements(tripId) });

const useSettlementMutation = (tripId, mutationFn, { successMessage, ...options } = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    ...options,
    onSuccess: () => toast.success(successMessage),
    onSettled: () => queryClient.invalidateQueries({ queryKey: tripKeys.settlements(tripId) }),
  });
};

export const useRecordPayment = (tripId) =>
  useSettlementMutation(tripId, (payload) => recordPaymentRequest(tripId, payload), {
    successMessage: 'Payment marked as settled',
  });
export const useUndoPayment = (tripId) =>
  useSettlementMutation(tripId, undoPaymentRequest, {
    successMessage: 'Payment undone',
    meta: { toast: true },
  });
