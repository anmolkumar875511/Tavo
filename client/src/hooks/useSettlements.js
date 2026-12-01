import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchSettlements,
  recordPaymentRequest,
  undoPaymentRequest,
} from '../api/insights.api.js';
import { tripKeys } from './useTrip.js';

export const useSettlements = (tripId) =>
  useQuery({ queryKey: tripKeys.settlements(tripId), queryFn: () => fetchSettlements(tripId) });

const useSettlementMutation = (tripId, mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: tripKeys.settlements(tripId) }),
  });
};

export const useRecordPayment = (tripId) =>
  useSettlementMutation(tripId, (payload) => recordPaymentRequest(tripId, payload));
export const useUndoPayment = (tripId) => useSettlementMutation(tripId, undoPaymentRequest);
