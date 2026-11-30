import { useState } from 'react';
import {
  useAddActivity,
  useAddDestination,
  useDeleteActivity,
  useDeleteDestination,
  useReorderActivities,
  useReorderDestinations,
  useUpdateActivity,
  useUpdateDestination,
} from '../../hooks/useItinerary.js';
import { useUiStore } from '../../store/uiStore.js';
import { buildDays, byOrder } from '../../utils/itinerary.js';
import { Button } from '../ui/Button.jsx';
import { Card } from '../ui/Card.jsx';
import { ConfirmModal } from '../ui/ConfirmModal.jsx';
import { PlusIcon } from '../ui/Icons.jsx';
import { Modal } from '../ui/Modal.jsx';
import { ActivityForm } from './ActivityForm.jsx';
import { DestinationForm } from './DestinationForm.jsx';
import { DestinationItem } from './DestinationItem.jsx';
import { PlaceSearch } from './PlaceSearch.jsx';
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

  const sorted = [...destinations].sort(byOrder);
  const close = () => {
    setModal(null);
    [addDestination, updateDestination, deleteDestination, addActivity, updateActivity, deleteActivity]
      .forEach((m) => m.reset());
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
      addActivity.mutate({ ...payload, destinationId: modal.destination.id }, { onSuccess: close });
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
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Destinations</h2>
        {canEdit && (
          <Button size="sm" onClick={() => setModal({ type: 'place' })}>
            <PlusIcon /> Add destination
          </Button>
        )}
      </div>

      {sorted.length === 0 ? (
        <Card className="mt-4 flex flex-col items-center px-6 py-12 text-center">
          <p className="font-medium">Where are you headed?</p>
          <p className="mt-1 max-w-xs text-sm text-muted">
            {canEdit
              ? 'Search for a place to add your first stop. It will appear on the map.'
              : 'No destinations have been added yet.'}
          </p>
        </Card>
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
                onSelect={() => select(selectedId === destination.id ? null : destination.id)}
                onEditDates={() => setModal({ type: 'destination', destination })}
                onDelete={() => setModal({ type: 'deleteDestination', destination })}
                onAddActivity={(day) => setModal({ type: 'activity', destination, day })}
                onEditActivity={(activity) => setModal({ type: 'activity', destination, activity })}
                onDeleteActivity={(activity) => setModal({ type: 'deleteActivity', activity })}
                onReorderActivities={(ids) => reorderActivities.mutate(ids)}
              />
            ))}
          </ul>
        </SortableList>
      )}

      <Modal open={modal?.type === 'place'} onClose={close} title="Add a destination">
        {modal?.type === 'place' && (
          <PlaceSearch
            onPick={pickPlace}
            adding={addDestination.isPending}
            addError={addDestination.error}
          />
        )}
      </Modal>

      <Modal open={modal?.type === 'destination'} onClose={close} title="Edit destination">
        {modal?.type === 'destination' && (
          <DestinationForm
            destination={modal.destination}
            trip={trip}
            onSubmit={(changes) =>
              updateDestination.mutate({ id: modal.destination.id, ...changes }, { onSuccess: close })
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
        title="Remove this activity?"
        message={`“${modal?.activity?.title}” will be removed from the plan.`}
        confirmLabel="Remove"
        onClose={close}
        onConfirm={() => deleteActivity.mutate(modal.activity.id, { onSuccess: close })}
        loading={deleteActivity.isPending}
        error={deleteActivity.error}
      />
    </div>
  );
}
