import { Link } from 'react-router-dom';
import { Badge } from '../ui/Badge.jsx';
import { Card } from '../ui/Card.jsx';
import { ROLE_LABELS, ROLE_TONES } from '../../utils/constants.js';
import { formatCurrency, formatDateRange, tripDays } from '../../utils/format.js';

export function TripCard({ trip }) {
  const days = tripDays(trip.startDate, trip.endDate);
  const people = trip.members.length;

  return (
    <Link to={`/trips/${trip.id}`} className="group block rounded-card">
      <Card className="h-full p-5 transition-colors group-hover:border-accent/50">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-semibold leading-snug">{trip.title}</h2>
          <Badge tone={ROLE_TONES[trip.myRole]}>{ROLE_LABELS[trip.myRole]}</Badge>
        </div>
        <p className="mt-1 text-sm text-muted">{formatDateRange(trip.startDate, trip.endDate)}</p>
        <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm">
          <div>
            <dt className="text-muted">Length</dt>
            <dd className="font-medium">
              {days} {days === 1 ? 'day' : 'days'}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Travelers</dt>
            <dd className="font-medium">{people}</dd>
          </div>
          <div>
            <dt className="text-muted">Budget</dt>
            <dd className="font-medium">
              {trip.budget ? formatCurrency(trip.budget, trip.currency) : 'Not set'}
            </dd>
          </div>
        </dl>
      </Card>
    </Link>
  );
}
