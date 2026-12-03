import { useState } from 'react';
import { TripCard } from '../components/trips/TripCard.jsx';
import { TripForm } from '../components/trips/TripForm.jsx';
import { JoinTripForm } from '../components/trips/JoinTripForm.jsx';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { SuitcaseIcon } from '../components/ui/Icons.jsx';
import { SkeletonCard } from '../components/ui/Skeleton.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { useCreateTrip, useJoinTrip, useTrips } from '../hooks/useTrip.js';

function TripSkeletons() {
  return (
    <div role="status" aria-label="Loading trips" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export default function Dashboard() {
  const [modal, setModal] = useState(null);
  const { data: trips, isLoading, error, refetch } = useTrips();
  const create = useCreateTrip();
  const join = useJoinTrip();

  const close = () => {
    setModal(null);
    create.reset();
    join.reset();
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Your trips</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setModal('join')}>
            Join with code
          </Button>
          <Button onClick={() => setModal('create')}>New trip</Button>
        </div>
      </div>

      <div className="mt-6 sm:mt-8">
        {isLoading && <TripSkeletons />}
        {error && <ErrorState error={error} onRetry={refetch} title="We couldn’t load your trips" />}
        {trips?.length === 0 && (
          <EmptyState
            icon={<SuitcaseIcon className="h-5 w-5" />}
            title="No trips yet"
            action={
              <>
                <Button onClick={() => setModal('create')}>New trip</Button>
                <Button variant="outline" onClick={() => setModal('join')}>
                  Join with code
                </Button>
              </>
            }
          >
            Start a new trip, or join one with an invite code from a friend.
          </EmptyState>
        )}
        {trips?.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
