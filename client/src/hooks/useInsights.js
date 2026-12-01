import { useMutation, useQuery } from '@tanstack/react-query';
import { fetchConflicts, fetchRecommendations, optimizeRequest } from '../api/insights.api.js';
import { indexConflicts } from '../utils/conflicts.js';
import { tripKeys } from './useTrip.js';

export const useOptimizeRoute = (tripId) =>
  useMutation({ mutationFn: (mode) => optimizeRequest(tripId, mode) });

export const useConflicts = (tripId) =>
  useQuery({
    queryKey: tripKeys.conflicts(tripId),
    queryFn: () => fetchConflicts(tripId),
    select: indexConflicts,
  });

// Server caches by destination and budget/time band; the client keeps results for a while too
export const useRecommendations = (tripId, { destinationId, day, enabled }) =>
  useQuery({
    queryKey: tripKeys.recommendations(tripId, destinationId, day),
    queryFn: () => fetchRecommendations(tripId, { destinationId, day }),
    enabled,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
