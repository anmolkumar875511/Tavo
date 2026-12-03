import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  createTripRequest,
  deleteTripRequest,
  fetchTrip,
  fetchTrips,
  joinTripRequest,
  removeMemberRequest,
  updateMemberRoleRequest,
  updateTripRequest,
} from '../api/trip.api.js';
import { toast } from '../store/toastStore.js';

export const tripKeys = {
  all: ['trips'],
  one: (id) => ['trips', id],
  itinerary: (id) => ['trips', id, 'itinerary'],
  expenses: (id) => ['trips', id, 'expenses'],
  summary: (id) => ['trips', id, 'summary'],
  conflicts: (id) => ['trips', id, 'conflicts'],
  weather: (id) => ['trips', id, 'weather'],
  settlements: (id) => ['trips', id, 'settlements'],
  recommendations: (id, destinationId, day) => [
    'trips',
    id,
    'recommendations',
    destinationId,
    day,
  ],
};

export const useTrips = () => useQuery({ queryKey: tripKeys.all, queryFn: fetchTrips });

export const useTrip = (id) =>
  useQuery({ queryKey: tripKeys.one(id), queryFn: () => fetchTrip(id), retry: false });

export const useCreateTrip = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: createTripRequest,
    onSuccess: (trip) => {
      queryClient.setQueryData(tripKeys.one(trip.id), trip);
      queryClient.invalidateQueries({ queryKey: tripKeys.all, exact: true });
      navigate(`/trips/${trip.id}`);
    },
  });
};

export const useUpdateTrip = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateTripRequest,
    onSuccess: (trip) => {
      queryClient.setQueryData(tripKeys.one(trip.id), trip);
      queryClient.invalidateQueries({ queryKey: tripKeys.all, exact: true });
      queryClient.invalidateQueries({ queryKey: tripKeys.summary(trip.id) });
    },
  });
};

export const useDeleteTrip = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: deleteTripRequest,
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: tripKeys.one(id) });
      queryClient.invalidateQueries({ queryKey: tripKeys.all, exact: true });
      toast.success('Trip deleted');
      navigate('/', { replace: true });
    },
  });
};

export const useJoinTrip = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: joinTripRequest,
    onSuccess: (trip) => {
      queryClient.setQueryData(tripKeys.one(trip.id), trip);
      queryClient.invalidateQueries({ queryKey: tripKeys.all, exact: true });
      toast.success(`You joined ${trip.title}`);
      navigate(`/trips/${trip.id}`, { replace: true });
    },
  });
};

// Changing a role changes what the person may do, so the plan and the trip lists are refreshed too
const useMemberMutation = (mutationFn, message) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (trip) => {
      queryClient.setQueryData(tripKeys.one(trip.id), trip);
      queryClient.invalidateQueries({ queryKey: tripKeys.itinerary(trip.id) });
      queryClient.invalidateQueries({ queryKey: tripKeys.all, exact: true });
      toast.success(message);
    },
  });
};

export const useUpdateMemberRole = () =>
  useMemberMutation(updateMemberRoleRequest, 'Role updated');

export const useRemoveMember = () =>
  useMemberMutation(removeMemberRequest, 'Member removed');
