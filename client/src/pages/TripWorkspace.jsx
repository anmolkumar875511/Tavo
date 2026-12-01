import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExpensesPanel } from '../components/expenses/ExpensesPanel.jsx';
import { ItineraryPanel } from '../components/itinerary/ItineraryPanel.jsx';
import { DeleteTripModal } from '../components/trips/DeleteTripModal.jsx';
import { LastEdited } from '../components/trips/LastEdited.jsx';
import { SettlePanel } from '../components/settle/SettlePanel.jsx';
import { InviteCard } from '../components/trips/InviteCard.jsx';
import { MemberList } from '../components/trips/MemberList.jsx';
import { PresenceBar } from '../components/trips/PresenceBar.jsx';
import { TripForm } from '../components/trips/TripForm.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Tabs } from '../components/ui/Tabs.jsx';
import { useBudgetAlerts } from '../hooks/useBudgetAlerts.js';
import { useItinerary } from '../hooks/useItinerary.js';
import { useDeleteTrip, useTrip, useUpdateTrip } from '../hooks/useTrip.js';
import { useTripRealtime } from '../hooks/useTripRealtime.js';
import { useAuthStore } from '../store/authStore.js';
import { useUiStore } from '../store/uiStore.js';
import { ROLE_LABELS, ROLE_TONES } from '../utils/constants.js';
import { getErrorMessage } from '../utils/errors.js';
import { formatCurrency, formatDateRange, tripDays } from '../utils/format.js';

const TripMap = lazy(() => import('../components/map/TripMap.jsx'));

const TABS = [
  { id: 'plan', label: 'Plan' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'settle', label: 'Settle' },
  { id: 'members', label: 'Members' },
];

function Skeleton({ className = 'h-40' }) {
  return <div className={`animate-pulse rounded-card bg-sunken ${className}`} />;
}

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

function PlanTab({ trip, canEdit }) {
  const { data, isLoading, error } = useItinerary(trip.id);
  const selectedId = useUiStore((s) => s.selectedDestinationId);
  const select = useUiStore((s) => s.selectDestination);

  if (isLoading) return <Skeleton className="mt-6 h-72" />;
  if (error) {
    return (
      <p role="alert" className="mt-6 text-sm text-danger">
        {getErrorMessage(error)}
      </p>
    );
  }

  const destinations = [...data.destinations].sort((a, b) => a.order - b.order);

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <ItineraryPanel
        trip={trip}
        destinations={destinations}
        activities={data.activities}
        canEdit={canEdit}
      />
      <div className="isolate h-[22rem] overflow-hidden rounded-card border border-line lg:sticky lg:top-6 lg:h-[calc(100vh-13rem)]">
        <Suspense fallback={<Skeleton className="h-full rounded-none" />}>
          <TripMap
            destinations={destinations}
            activities={data.activities}
            selectedId={selectedId}
            onSelect={select}
          />
        </Suspense>
      </div>
    </div>
  );
}

export default function TripWorkspace() {
  const { id } = useParams();
  const [tab, setTab] = useState('plan');
  const [modal, setModal] = useState(null);
  const { data: trip, isLoading, error } = useTrip(id);
  const update = useUpdateTrip();
  const remove = useDeleteTrip();
  const select = useUiStore((s) => s.selectDestination);
  const myId = useAuthStore((s) => s.user?.id);
  const presence = useTripRealtime(id);
  useBudgetAlerts(id);

  useEffect(() => {
    select(null);
    return () => select(null);
  }, [id, select]);

  if (isLoading) return <Skeleton />;
  if (error) return <NotFound message={getErrorMessage(error)} />;

  const isOwner = trip.myRole === 'owner';
  const canEdit = trip.myRole !== 'viewer';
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
        <div className="flex flex-col items-end gap-2">
          <PresenceBar users={presence.users} connected={presence.connected} myId={myId} />
          <LastEdited lastEdit={trip.lastEdit} />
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

      <div className="mt-6">
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
      </div>

      {tab === 'plan' && <PlanTab trip={trip} canEdit={canEdit} />}

      {tab === 'expenses' && <ExpensesPanel trip={trip} canEdit={canEdit} />}

      {tab === 'settle' && <SettlePanel trip={trip} canEdit={canEdit} />}

      {tab === 'members' && (
        <div className="mt-6 grid max-w-3xl gap-6 md:grid-cols-[minmax(0,1fr)_18rem]">
          <MemberList members={trip.members} />
          {trip.inviteCode && <InviteCard code={trip.inviteCode} />}
        </div>
      )}

      <Modal open={modal === 'edit'} onClose={close} title="Edit trip">
        <TripForm
          trip={trip}
          onSubmit={(changes) => update.mutate({ id: trip.id, ...changes }, { onSuccess: close })}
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
