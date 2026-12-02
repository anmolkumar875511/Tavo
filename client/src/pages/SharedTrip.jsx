import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Logo } from '../components/layout/Logo.jsx';
import { ReadOnlyItinerary } from '../components/itinerary/ReadOnlyItinerary.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { CalendarIcon, PrinterIcon } from '../components/ui/Icons.jsx';
import { SkeletonList } from '../components/ui/Skeleton.jsx';
import { useCalendarDownload, useSharedTrip } from '../hooks/useShare.js';
import { getErrorMessage } from '../utils/errors.js';
import { formatDateRange, tripDays } from '../utils/format.js';

// Keeps the link out of search results, and stops it leaking through the Referer header
const usePrivateLinkMeta = () => {
  useEffect(() => {
    const tags = [
      ['robots', 'noindex, nofollow'],
      ['referrer', 'no-referrer'],
    ].map(([name, content]) => {
      const tag = document.createElement('meta');
      tag.name = name;
      tag.content = content;
      document.head.append(tag);
      return tag;
    });
    return () => tags.forEach((tag) => tag.remove());
  }, []);
};

function Unavailable({ error }) {
  return (
    <Card className="mt-10 flex flex-col items-center px-6 py-16 text-center">
      <p className="font-medium">This trip is not available</p>
      <p className="mt-1 max-w-sm text-sm text-muted">{getErrorMessage(error)}</p>
      <Link to="/" className="mt-6 text-sm font-medium text-accent hover:underline">
        Go to Tavo
      </Link>
    </Card>
  );
}

// Public and read-only. No login, no app shell
export default function SharedTrip() {
  const { token } = useParams();
  usePrivateLinkMeta();
  const { data: trip, isLoading, error } = useSharedTrip(token);
  const calendar = useCalendarDownload({ token, title: trip?.title });

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-8 flex items-center justify-between print:hidden">
        <Link to="/" aria-label="Go to Tavo">
          <Logo className="text-xl" />
        </Link>
        <Badge>View only</Badge>
      </div>

      {isLoading && <SkeletonList rows={4} />}
      {error && <Unavailable error={error} />}

      {trip && (
        <>
          <header className="mb-8">
            <h1 className="break-words text-2xl font-semibold tracking-tight">
              {trip.title}
            </h1>
            <p className="mt-1 text-sm text-muted">
              {formatDateRange(trip.startDate, trip.endDate)} ·{' '}
              {tripDays(trip.startDate, trip.endDate)} days
            </p>
            <div className="mt-4 flex flex-wrap gap-2 print:hidden">
              <Button
                variant="outline"
                loading={calendar.isPending}
                onClick={() => calendar.mutate()}
              >
                <CalendarIcon /> Add to calendar
              </Button>
              <Button variant="outline" onClick={() => window.print()}>
                <PrinterIcon /> Print or save as PDF
              </Button>
            </div>
          </header>

          <ReadOnlyItinerary
            tripStart={trip.startDate}
            destinations={[...trip.destinations].sort((a, b) => a.order - b.order)}
            activities={trip.activities}
          />

          <p className="mt-10 text-center text-sm text-muted print:text-xs">
            Planned with Tavo · Plan trips together.{' '}
            <Link
              to="/register"
              className="font-medium text-accent hover:underline print:hidden"
            >
              Plan your own
            </Link>
          </p>
        </>
      )}
    </div>
  );
}
