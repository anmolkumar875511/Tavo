import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addActivityRequest,
  addDestinationRequest,
  deleteActivityRequest,
  deleteDestinationRequest,
  fetchItinerary,
  reorderActivitiesRequest,
  reorderDestinationsRequest,
  updateActivityRequest,
  updateDestinationRequest,
} from '../api/itinerary.api.js';
import { tripKeys } from './useTrip.js';

export const useItinerary = (tripId) =>
  useQuery({ queryKey: tripKeys.itinerary(tripId), queryFn: () => fetchItinerary(tripId) });

const useItineraryMutation = (tripId, mutationFn, options = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    ...options,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: tripKeys.itinerary(tripId) });
      queryClient.invalidateQueries({ queryKey: tripKeys.conflicts(tripId) });
    },
  });
};

export const useAddDestination = (tripId) =>
  useItineraryMutation(tripId, (payload) => addDestinationRequest(tripId, payload));
export const useUpdateDestination = (tripId) =>
  useItineraryMutation(tripId, updateDestinationRequest);
export const useDeleteDestination = (tripId) =>
  useItineraryMutation(tripId, deleteDestinationRequest);

export const useAddActivity = (tripId) =>
  useItineraryMutation(tripId, (payload) => addActivityRequest(tripId, payload));
export const useUpdateActivity = (tripId) => useItineraryMutation(tripId, updateActivityRequest);
export const useDeleteActivity = (tripId) => useItineraryMutation(tripId, deleteActivityRequest);

// Reorders update the cache first so the drop feels instant, and roll back on failure
const useOptimisticReorder = (tripId, request, apply) => {
  const queryClient = useQueryClient();
  const key = tripKeys.itinerary(tripId);
  return useItineraryMutation(tripId, (ids) => request(tripId, ids), {
    meta: { toast: true }, // no form to show the error in, so it appears as a toast
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData(key);
      queryClient.setQueryData(key, (old) => old && apply(old, ids));
      return { previous };
    },
    onError: (_error, _ids, context) => queryClient.setQueryData(key, context?.previous),
  });
};

export const useReorderDestinations = (tripId) =>
  useOptimisticReorder(tripId, reorderDestinationsRequest, (old, ids) => ({
    ...old,
    destinations: ids.map((id, order) => ({
      ...old.destinations.find((d) => d.id === id),
      order,
    })),
  }));

export const useReorderActivities = (tripId) =>
  useOptimisticReorder(tripId, reorderActivitiesRequest, (old, ids) => ({
    ...old,
    activities: old.activities.map((a) =>
      ids.includes(a.id) ? { ...a, order: ids.indexOf(a.id) } : a,
    ),
  }));
