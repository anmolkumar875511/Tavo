import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  disableShareRequest,
  enableShareRequest,
  fetchCalendar,
  fetchSharedCalendar,
  fetchSharedTrip,
} from '../api/share.api.js';
import { toast } from '../store/toastStore.js';
import { saveBlob, slugify } from '../utils/download.js';
import { tripKeys } from './useTrip.js';

// Both owner actions return the updated trip, so the screen changes at once
const useShareMutation = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    meta: { toast: true },
    onSuccess: (trip) => {
      queryClient.setQueryData(tripKeys.one(trip.id), trip);
      queryClient.invalidateQueries({ queryKey: tripKeys.all, exact: true });
    },
  });
};

export const useEnableShare = () => useShareMutation(enableShareRequest);
export const useDisableShare = () => useShareMutation(disableShareRequest);

export const useSharedTrip = (token) =>
  useQuery({
    queryKey: ['shared', token],
    queryFn: () => fetchSharedTrip(token),
    retry: false,
  });

// Pass tripId for members, or token for a public page
export const useCalendarDownload = ({ tripId, token, title }) =>
  useMutation({
    mutationFn: async () => {
      const blob = await (token ? fetchSharedCalendar(token) : fetchCalendar(tripId));
      saveBlob(blob, `${slugify(title)}.ics`);
    },
    meta: { toast: true },
    onSuccess: () => toast.success('Calendar file downloaded'),
  });
