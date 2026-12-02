import { Link, useParams } from 'react-router-dom';
import { ReadOnlyItinerary } from '../components/itinerary/ReadOnlyItinerary.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { PrinterIcon } from '../components/ui/Icons.jsx';
import { SkeletonList } from '../components/ui/Skeleton.jsx';
import { useItinerary } from '../hooks/useItinerary.js';
import { useTrip } from '../hooks/useTrip.js';
import { formatCurrency, formatDateRange, tripDays } from '../utils/format.js';
import { isProposal } from '../utils/votes.js';

// A clean page for printing or "Save as PDF". For trip members, so costs and notes are shown
export default function PrintTrip() {
  const { id } = useParams();
  const trip = useTrip(id);
  const itinerary = useItinerary(id);

  const error = trip.error ?? itinerary.error;
  const loading = trip.isLoading || itinerary.isLoading;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-6 flex items-center justify-between gap-3 print:hidden">
        <Link to={`/trips/${id}`} className="text-sm text-muted hover:text-ink">
          ← Back to trip
        </Link>
        <Button onClick={() => window.print()} disabled={loading || Boolean(error)}>
          <PrinterIcon /> Print or save as PDF
        </Button>
      </div>

      {error && <ErrorState error={error} title="We couldn’t load this trip" />}
      {loading && !error && <SkeletonList rows={4} />}

      {trip.data && itinerary.data && (
        <>
          <header className="mb-8">
            <h1 className="break-words text-2xl font-semibold tracking-tight">
              {trip.data.title}
            </h1>
            <p className="mt-1 text-sm text-muted">
              {formatDateRange(trip.data.startDate, trip.data.endDate)} ·{' '}
              {tripDays(trip.data.startDate, trip.data.endDate)} days
              {trip.data.budget > 0 &&
                ` · ${formatCurrency(trip.data.budget, trip.data.currency)} budget`}
            </p>
          </header>
          <ReadOnlyItinerary
            tripStart={trip.data.startDate}
            destinations={[...itinerary.data.destinations].sort(
              (a, b) => a.order - b.order,
            )}
            activities={itinerary.data.activities.filter((a) => !isProposal(a))}
            currency={trip.data.currency}
            showDetails
          />
          <p className="mt-10 text-center text-xs text-muted">
            Made with Tavo · Plan trips together.
          </p>
        </>
      )}
    </div>
  );
}
