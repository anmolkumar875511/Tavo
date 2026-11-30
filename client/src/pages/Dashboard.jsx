import { useState } from 'react';
import { TripCard } from '../components/trips/TripCard.jsx';
import { TripForm } from '../components/trips/TripForm.jsx';
import { JoinTripForm } from '../components/trips/JoinTripForm.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { useCreateTrip, useJoinTrip, useTrips } from '../hooks/useTrip.js';
import { getErrorMessage } from '../utils/errors.js';

function TripSkeletons() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-36 animate-pulse rounded-card bg-sunken" />
      ))}
    </div>
  );
}

function EmptyState({ onCreate, onJoin }) {
  return (
    <Card className="flex flex-col items-center px-6 py-16 text-center">
      <p className="font-medium">No trips yet</p>
      <p className="mt-1 max-w-xs text-sm text-muted">
        Start a new trip, or join one with an invite code from a friend.
      </p>
      <div className="mt-6 flex gap-2">
        <Button onClick={onCreate}>New trip</Button>
        <Button variant="outline" onClick={onJoin}>
          Join with code
        </Button>
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const [modal, setModal] = useState(null);
  const { data: trips, isLoading, error } = useTrips();
  const create = useCreateTrip();
  const join = useJoinTrip();

  const close = () => {
    setModal(null);
    create.reset();
    join.reset();
  };

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Your trips</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setModal('join')}>
            Join with code
          </Button>
          <Button onClick={() => setModal('create')}>New trip</Button>
        </div>
      </div>

      <div className="mt-8">
        {isLoading && <TripSkeletons />}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {getErrorMessage(error)}
          </p>
        )}
        {trips?.length === 0 && (
          <EmptyState onCreate={() => setModal('create')} onJoin={() => setModal('join')} />
        )}
        {trips?.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {trips.map((trip) => (
              <TripCard key={trip.id} trip={trip} />
            ))}
          </div>
        )}
      </div>

      <Modal open={modal === 'create'} onClose={close} title="New trip">
        <TripForm
          onSubmit={create.mutate}
          loading={create.isPending}
          error={create.error}
          submitLabel="Create trip"
          onCancel={close}
        />
      </Modal>

      <Modal open={modal === 'join'} onClose={close} title="Join a trip">
        <JoinTripForm
          onSubmit={join.mutate}
          loading={join.isPending}
          error={join.error}
          onCancel={close}
        />
      </Modal>
    </>
  );
}
