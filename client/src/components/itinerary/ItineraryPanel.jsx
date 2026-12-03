import { useState } from 'react';
import {
  useAddActivity,
  useAddDestination,
  useApproveActivity,
  useDeleteActivity,
  useDeleteDestination,
  useReorderActivities,
  useReorderDestinations,
  useUpdateActivity,
  useUpdateDestination,
  useVoteActivity,
} from '../../hooks/useItinerary.js';
import { useConflicts } from '../../hooks/useInsights.js';
import { useWeather } from '../../hooks/useWeather.js';
import { useAuthStore } from '../../store/authStore.js';
import { toast } from '../../store/toastStore.js';
import { useUiStore } from '../../store/uiStore.js';
import { buildDays, byOrder, dayKey } from '../../utils/itinerary.js';
import { awaitingVoteCount, isProposal } from '../../utils/votes.js';
import { Badge } from '../ui/Badge.jsx';
import { Button } from '../ui/Button.jsx';
import { ConfirmModal } from '../ui/ConfirmModal.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { PinIcon, PlusIcon, SparklesIcon } from '../ui/Icons.jsx';
import { Modal } from '../ui/Modal.jsx';
import { DraftModal } from '../draft/DraftModal.jsx';
import { ActivityForm } from './ActivityForm.jsx';
import { DestinationForm } from './DestinationForm.jsx';
import { DestinationItem } from './DestinationItem.jsx';
import { OptimizeModal } from './OptimizeModal.jsx';
import { PlaceSearch } from './PlaceSearch.jsx';
import { RecommendationsModal } from './RecommendationsModal.jsx';
import { SortableList } from './Sortable.jsx';

export function ItineraryPanel({ trip, destinations, activities, canEdit }) {
  const [modal, setModal] = useState(null);
  const selectedId = useUiStore((s) => s.selectedDestinationId);
  const select = useUiStore((s) => s.selectDestination);

  const addDestination = useAddDestination(trip.id);
  const updateDestination = useUpdateDestination(trip.id);
  const deleteDestination = useDeleteDestination(trip.id);
  const reorderDestinations = useReorderDestinations(trip.id);
  const addActivity = useAddActivity(trip.id);
  const updateActivity = useUpdateActivity(trip.id);
  const deleteActivity = useDeleteActivity(trip.id);
  const reorderActivities = useReorderActivities(trip.id);
  const voteActivity = useVoteActivity(trip.id);
  const approveActivity = useApproveActivity(trip.id);
  const myId = useAuthStore((s) => s.user?.id);

  const conflicts = useConflicts(trip.id).data;
  // Everything the vote buttons need, in one object, so it can travel down the list as a single prop
  const voting = {
    members: trip.members,
    myId,
    canVote: canEdit,
    approving: approveActivity.isPending,
    pendingId: voteActivity.isPending
      ? voteActivity.variables.id
      : approveActivity.isPending
        ? approveActivity.variables
        : null,
    onVote: (id, value) => voteActivity.mutate({ id, value }),
    onApprove: (id) =>
      approveActivity.mutate(id, { onSuccess: () => toast.success('Added to the plan') }),
  };
  const awaiting = canEdit ? awaitingVoteCount(activities, myId) : 0;
  const sorted = [...destinations].sort(byOrder);
  const weather = useWeather(trip.id, destinations).data;
  const close = () => {
    setModal(null);
    [
      addDestination,
      updateDestination,
      deleteDestination,
      addActivity,
      updateActivity,
      deleteActivity,
    ].forEach((m) => m.reset());
  };

  const pickPlace = (place) =>
    addDestination.mutate(
      { name: place.name, lat: place.lat, lng: place.lng },
      {
        onSuccess: (destination) => {
          select(destination.id);
          close();
        },
      },
    );

  const submitActivity = (payload) => {
    if (modal.activity) {
      updateActivity.mutate({ id: modal.activity.id, ...payload }, { onSuccess: close });
    } else {
      addActivity.mutate(
        { ...payload, destinationId: modal.destination.id },
        { onSuccess: close },
      );
    }
  };

  const confirmDeleteDestination = () =>
    deleteDestination.mutate(modal.destination.id, {
      onSuccess: () => {
        if (selectedId === modal.destination.id) select(null);
        close();
      },
    });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="font-semibold">Destinations</h2>
          {conflicts && conflicts.errorCount + conflicts.warningCount > 0 && (
            <Badge tone={conflicts.errorCount ? 'danger' : 'warn'}>
              {conflicts.errorCount + conflicts.warningCount}{' '}
              {conflicts.errorCount + conflicts.warningCount === 1
                ? 'conflict'
                : 'conflicts'}
            </Badge>
          )}
          {conflicts?.conflicts.length === 0 && activities.length > 0 && (
            <Badge tone="ok">No conflicts</Badge>
          )}
          {awaiting > 0 && <Badge tone="accent">{awaiting} to vote on</Badge>}
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            {sorted.length >= 3 && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setModal({ type: 'optimize' })}
              >
                Optimize route
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setModal({ type: 'draft' })}
            >
              <SparklesIcon /> Plan it for me
            </Button>
            <Button size="sm" onClick={() => setModal({ type: 'place' })}>
              <PlusIcon /> Add destination
            </Button>
          </div>
        )}
      </div>

      {sorted.length === 0 ? (
        <EmptyState
          className="mt-4"
          icon={<PinIcon className="h-5 w-5" />}
          title="Where are you headed?"
          action={
            canEdit && (
              <>
                <Button onClick={() => setModal({ type: 'draft' })}>
                  <SparklesIcon /> Plan it for me
                </Button>
                <Button variant="outline" onClick={() => setModal({ type: 'place' })}>
                  <PlusIcon /> Add destination
                </Button>
              </>
            )
          }
        >
          {canEdit
            ? 'Search for a place to add your first stop. It will appear on the map.'
            : 'No destinations have been added yet.'}
        </EmptyState>
      ) : (
        <SortableList
          ids={sorted.map((d) => d.id)}
          onReorder={(ids) => reorderDestinations.mutate(ids)}
        >
          <ul className="mt-4 space-y-3">
            {sorted.map((destination, index) => (
              <DestinationItem
                key={destination.id}
                destination={destination}
                index={index}
                trip={trip}
                days={buildDays(destination, activities)}
                selected={selectedId === destination.id}
                canEdit={canEdit}
                conflicts={conflicts}
                voting={voting}
                weather={weather?.byDestination[destination.id]}
                onSelect={() =>
                  select(selectedId === destination.id ? null : destination.id)
                }
                onEditDates={() => setModal({ type: 'destination', destination })}
                onDelete={() => setModal({ type: 'deleteDestination', destination })}
                onAddActivity={(day) => setModal({ type: 'activity', destination, day })}
                onSuggest={(day) => setModal({ type: 'suggest', destination, day })}
                onEditActivity={(activity) =>
                  setModal({ type: 'activity', destination, activity })
                }
                onDeleteActivity={(activity) =>
                  setModal({ type: 'deleteActivity', activity })
                }
                onReorderActivities={(ids) => reorderActivities.mutate(ids)}
              />
            ))}
          </ul>
        </SortableList>
      )}

      {weather?.enabled && sorted.length > 0 && (
        <p className="mt-4 text-center text-xs text-muted">
          Forecasts cover the next 16 days. Weather by{' '}
          <a
            href="https://open-meteo.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-ink"
          >
            Open-Meteo
          </a>
          .
        </p>
      )}

      <OptimizeModal
        open={modal?.type === 'optimize'}
        onClose={close}
        tripId={trip.id}
        destinations={sorted}
        onApply={(ids) => {
          reorderDestinations.mutate(ids, {
            onSuccess: () => toast.success('Route updated'),
          });
          close();
        }}
      />

      <RecommendationsModal
        open={modal?.type === 'suggest'}
        onClose={close}
        trip={trip}
        destination={modal?.destination}
        day={modal?.day}
        dayActivities={
          modal?.type === 'suggest'
            ? activities.filter((a) => !isProposal(a) && dayKey(a.start) === modal.day)
            : []
        }
      />

      <Modal open={modal?.type === 'place'} onClose={close} title="Add a destination">
        {modal?.type === 'place' && (
          <PlaceSearch
            onPick={pickPlace}
            adding={addDestination.isPending}
            addError={addDestination.error}
          />
        )}
      </Modal>

      <Modal
        open={modal?.type === 'destination'}
        onClose={close}
        title="Edit destination"
      >
        {modal?.type === 'destination' && (
          <DestinationForm
            destination={modal.destination}
            trip={trip}
            onSubmit={(changes) =>
              updateDestination.mutate(
                { id: modal.destination.id, ...changes },
                { onSuccess: close },
              )
            }
            loading={updateDestination.isPending}
            error={updateDestination.error}
            onCancel={close}
          />
        )}
      </Modal>

      <Modal
        open={modal?.type === 'activity'}
        onClose={close}
        title={modal?.activity ? 'Edit activity' : 'Add activity'}
      >
        {modal?.type === 'activity' && (
          <ActivityForm
            activity={modal.activity}
            day={modal.day}
            trip={trip}
            onSubmit={submitActivity}
            loading={addActivity.isPending || updateActivity.isPending}
            error={addActivity.error ?? updateActivity.error}
            onCancel={close}
          />
        )}
      </Modal>

      <DraftModal
        open={modal?.type === 'draft'}
        onClose={close}
        trip={trip}
        onApplied={(id) => id && select(id)}
      />

      <ConfirmModal
        open={modal?.type === 'deleteDestination'}
        title="Remove this destination?"
        message={`“${modal?.destination?.name}” and all its activities will be removed for everyone on this trip.`}
        confirmLabel="Remove"
        onClose={close}
        onConfirm={confirmDeleteDestination}
        loading={deleteDestination.isPending}
        error={deleteDestination.error}
      />

      <ConfirmModal
        open={modal?.type === 'deleteActivity'}
        title={
          isProposal(modal?.activity ?? {})
            ? 'Reject this proposal?'
            : 'Remove this activity?'
        }
        message={
          isProposal(modal?.activity ?? {})
            ? `“${modal?.activity?.title}” will be rejected and removed for everyone.`
            : `“${modal?.activity?.title}” will be removed from the plan.`
        }
        confirmLabel={isProposal(modal?.activity ?? {}) ? 'Reject' : 'Remove'}
        onClose={close}
        onConfirm={() => deleteActivity.mutate(modal.activity.id, { onSuccess: close })}
        loading={deleteActivity.isPending}
        error={deleteActivity.error}
      />
    </div>
  );
}
