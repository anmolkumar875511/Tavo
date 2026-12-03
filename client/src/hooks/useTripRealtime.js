import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EVENTS } from '../socket/events.js';
import { getSocket } from '../socket/socketClient.js';
import { useAuthStore } from '../store/authStore.js';
import { useToastStore } from '../store/toastStore.js';
import { describeChange } from '../utils/realtime.js';
import { tripKeys } from './useTrip.js';

// Joins the trip's room and keeps the query cache in sync with what teammates do.
// Events say what changed; the cache is refreshed from the same REST endpoints, so there is one source of truth.
export const useTripRealtime = (tripId) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const myId = useAuthStore((s) => s.user?.id);
  const push = useToastStore((s) => s.push);
  const [state, setState] = useState({ users: [], connected: false });

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return undefined;

    const invalidate = (...keys) =>
      keys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));

    const syncMeta = ({ version, by, at }) =>
      queryClient.setQueryData(
        tripKeys.one(tripId),
        (trip) => trip && { ...trip, version, lastEdit: { by: by.name, at } },
      );

    const announce = (event) => {
      if (event.by.id !== myId) push(describeChange(event, myId));
    };

    const join = () =>
      socket.emit(EVENTS.JOIN, { tripId }, (res) => {
        if (res?.ok) setState({ users: res.users, connected: true });
      });

    const handlers = {
      connect: join,
      disconnect: () => setState((s) => ({ ...s, connected: false })),
      [EVENTS.PRESENCE]: (e) =>
        e.tripId === tripId && setState((s) => ({ ...s, users: e.users })),
      [EVENTS.ITINERARY]: (e) => {
        syncMeta(e);
        invalidate(tripKeys.itinerary(tripId), tripKeys.conflicts(tripId));
        announce(e);
      },
      [EVENTS.EXPENSE]: (e) => {
        syncMeta(e);
        invalidate(
          tripKeys.expenses(tripId),
          tripKeys.summary(tripId),
          tripKeys.settlements(tripId),
        );
        announce(e);
      },
      [EVENTS.MEMBER_JOINED]: (e) => {
        syncMeta(e);
        invalidate(tripKeys.one(tripId), tripKeys.all, tripKeys.settlements(tripId));
        announce(e);
      },
      [EVENTS.MEMBER_UPDATED]: (e) => {
        syncMeta(e);
        invalidate(tripKeys.one(tripId), tripKeys.itinerary(tripId), tripKeys.all);
        announce(e);
      },
      [EVENTS.MEMBER_REMOVED]: (e) => {
        if (e.target.id === myId) {
          queryClient.removeQueries({ queryKey: tripKeys.one(tripId) });
          invalidate(tripKeys.all);
          push('You were removed from this trip');
          navigate('/', { replace: true });
          return;
        }
        syncMeta(e);
        invalidate(tripKeys.one(tripId), tripKeys.itinerary(tripId), tripKeys.all);
        announce(e);
      },
      [EVENTS.TRIP]: (e) => {
        if (e.action === 'deleted') {
          queryClient.removeQueries({ queryKey: tripKeys.one(tripId) });
          invalidate(tripKeys.all);
          if (e.by.id !== myId) push('This trip was deleted by its owner');
          navigate('/', { replace: true });
          return;
        }
        syncMeta(e);
        invalidate(tripKeys.one(tripId), tripKeys.summary(tripId), tripKeys.all);
        announce(e);
      },
    };

    Object.entries(handlers).forEach(([event, handler]) => socket.on(event, handler));
    if (socket.connected) join();

    return () => {
      socket.emit(EVENTS.LEAVE, { tripId });
      Object.entries(handlers).forEach(([event, handler]) => socket.off(event, handler));
      setState({ users: [], connected: false });
    };
  }, [tripId, myId, queryClient, navigate, push]);

  return state;
};
