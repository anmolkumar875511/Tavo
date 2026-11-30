import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DeleteTripModal } from '../components/trips/DeleteTripModal.jsx';
import { InviteCard } from '../components/trips/InviteCard.jsx';
import { MemberList } from '../components/trips/MemberList.jsx';
import { TripForm } from '../components/trips/TripForm.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { useDeleteTrip, useTrip, useUpdateTrip } from '../hooks/useTrip.js';
import { ROLE_LABELS, ROLE_TONES } from '../utils/constants.js';
import { getErrorMessage } from '../utils/errors.js';
import { formatCurrency, formatDateRange, tripDays } from '../utils/format.js';

function NotFound({ message }) {
  return (
    <Card className="flex flex-col items-center px-6 py-16 text-center">
      <p className="font-medium">We couldn’t open this trip</p>
      <p className="mt-1 text-sm text-muted">{message}</p>
      <Link to="/" className="mt-6 text-sm font-medium text-accent hover:underline">
        Back to your trips
      </Link>
    </Card>
  );
}

export default function TripWorkspace() {
  const { id } = useParams();
  const [modal, setModal] = useState(null);
  const { data: trip, isLoading, error } = useTrip(id);
  const update = useUpdateTrip();
  const remove = useDeleteTrip();

  if (isLoading) return <div className="h-40 animate-pulse rounded-card bg-sunken" />;
  if (error) return <NotFound message={getErrorMessage(error)} />;

  const isOwner = trip.myRole === 'owner';
  const days = tripDays(trip.startDate, trip.endDate);
  const close = () => {
    setModal(null);
    update.reset();
    remove.reset();
  };

  return (
    <>
      <Link to="/" className="text-sm text-muted hover:text-ink">
        ← All trips
      </Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{trip.title}</h1>
            <Badge tone={ROLE_TONES[trip.myRole]}>{ROLE_LABELS[trip.myRole]}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted">
            {formatDateRange(trip.startDate, trip.endDate)} · {days} {days === 1 ? 'day' : 'days'}
            {trip.budget > 0 && ` · ${formatCurrency(trip.budget, trip.currency)} budget`}
          </p>
        </div>
        {isOwner && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setModal('edit')}>
              Edit trip
            </Button>
            <Button variant="ghost" onClick={() => setModal('delete')}>
              Delete
            </Button>
          </div>
        )}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card className="flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center">
          <p className="font-medium">Your plan starts here</p>
          <p className="mt-1 max-w-xs text-sm text-muted">
            Destinations, activities, and the route map will appear in this space.
          </p>
        </Card>
        <div className="space-y-6">
          {trip.inviteCode && <InviteCard code={trip.inviteCode} />}
          <MemberList members={trip.members} />
        </div>
      </div>

      <Modal open={modal === 'edit'} onClose={close} title="Edit trip">
        <TripForm
          trip={trip}
          onSubmit={(changes) =>
            update.mutate({ id: trip.id, ...changes }, { onSuccess: close })
          }
          loading={update.isPending}
          error={update.error}
          submitLabel="Save changes"
          onCancel={close}
        />
      </Modal>

      <DeleteTripModal
        open={modal === 'delete'}
        trip={trip}
        onClose={close}
        onConfirm={() => remove.mutate(trip.id)}
        loading={remove.isPending}
        error={remove.error}
      />
    </>
  );
}
