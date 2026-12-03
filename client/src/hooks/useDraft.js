import { useMutation, useQueryClient } from '@tanstack/react-query';
import { applyDraftRequest, generateDraftRequest } from '../api/draft.api.js';
import { tripKeys } from './useTrip.js';

// No toast on either: the modal shows its own errors next to the form
export const useGenerateDraft = (tripId) =>
  useMutation({ mutationFn: (prompt) => generateDraftRequest({ tripId, prompt }) });

export const useApplyDraft = (tripId) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => applyDraftRequest({ tripId, ...payload }),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: tripKeys.itinerary(tripId) });
      queryClient.invalidateQueries({ queryKey: tripKeys.conflicts(tripId) });
    },
  });
};
