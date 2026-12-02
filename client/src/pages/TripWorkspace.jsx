import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExpensesPanel } from '../components/expenses/ExpensesPanel.jsx';
import { ItineraryPanel } from '../components/itinerary/ItineraryPanel.jsx';
import { DeleteTripModal } from '../components/trips/DeleteTripModal.jsx';
import { LastEdited } from '../components/trips/LastEdited.jsx';
import { SettlePanel } from '../components/settle/SettlePanel.jsx';
import { InviteCard } from '../components/trips/InviteCard.jsx';
import { MemberList } from '../components/trips/MemberList.jsx';
import { isProposal } from '../utils/votes.js';
import { PresenceBar } from '../components/trips/PresenceBar.jsx';
import { SharePanel } from '../components/share/SharePanel.jsx';
import { TripForm } from '../components/trips/TripForm.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { ShareIcon } from '../components/ui/Icons.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Segmented } from '../components/ui/Segmented.jsx';
import { Skeleton, SkeletonList, WorkspaceSkeleton } from '../components/ui/Skeleton.jsx';
import { Tabs } from '../components/ui/Tabs.jsx';
import { useBudgetAlerts } from '../hooks/useBudgetAlerts.js';
import { useItinerary } from '../hooks/useItinerary.js';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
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

const VIEWS = [
  { value: 'list', label: 'List' },
  { value: 'map', label: 'Map' },
];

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
  const { data, isLoading, error, refetch } = useItinerary(trip.id);
  const selectedId = useUiStore((s) => s.selectedDestinationId);
  const select = useUiStore((s) => s.selectDestination);
  const wide = useMediaQuery('(min-width: 1024px)');
  const [view, setView] = useState('list');

  if (isLoading)
    return (
      <div className="mt-6">
        <SkeletonList rows={3} />
      </div>
    );
  if (error)
    return (
      <ErrorState
        className="mt-6"
        error={error}
        onRetry={refetch}
        title="We couldn’t load the plan"
      />
    );

  const destinations = [...data.destinations].sort((a, b) => a.order - b.order);
  // On phones the list and the map take turns. The map mounts only while visible, so it always gets a real size
  const showList = wide || view === 'list';
  const showMap = wide || view === 'map';

  return (
    <div className="mt-6">
      {!wide && (
        <div className="mb-4 flex justify-center">
          <Segmented label="Plan view" options={VIEWS} value={view} onChange={setView} />
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        {showList && (
          <ItineraryPanel
            trip={trip}
            destinations={destinations}
            activities={data.activities}
            canEdit={canEdit}
          />
        )}
        {showMap && (
          <div className="isolate h-[min(70dvh,34rem)] overflow-hidden rounded-card border border-line lg:sticky lg:top-6 lg:h-[calc(100vh-13rem)]">
            <Suspense fallback={<Skeleton className="h-full rounded-none" />}>
              <TripMap
                destinations={destinations}
                activities={data.activities.filter((a) => !isProposal(a))}
                selectedId={selectedId}
                onSelect={select}
              />
            </Suspense>
          </div>
        )}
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

  if (isLoading) return <WorkspaceSkeleton />;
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

      <div className="mt-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="min-w-0 break-words text-xl font-semibold tracking-tight sm:text-2xl">
              {trip.title}
            </h1>
            <Badge tone={ROLE_TONES[trip.myRole]}>{ROLE_LABELS[trip.myRole]}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted">
            {formatDateRange(trip.startDate, trip.endDate)} · {days}{' '}
            {days === 1 ? 'day' : 'days'}
            {trip.budget > 0 && ` · ${formatCurrency(trip.budget, trip.currency)} budget`}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <PresenceBar
            users={presence.users}
            connected={presence.connected}
            myId={myId}
          />
          <LastEdited lastEdit={trip.lastEdit} />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setModal('share')}>
            <ShareIcon /> Share
          </Button>
          {isOwner && (
            <>
              <Button variant="outline" onClick={() => setModal('edit')}>
                Edit trip
              </Button>
              <Button variant="ghost" onClick={() => setModal('delete')}>
                Delete
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="mt-5 sm:mt-6">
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
          onSubmit={(changes) =>
            update.mutate({ id: trip.id, ...changes }, { onSuccess: close })
          }
          loading={update.isPending}
          error={update.error}
          submitLabel="Save changes"
          onCancel={close}
        />
      </Modal>

      <Modal open={modal === 'share'} onClose={close} title="Share & export">
        <SharePanel trip={trip} />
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
