import { Badge } from '../ui/Badge.jsx';
import { CATEGORY_LABELS } from '../../utils/constants.js';
import { formatCurrency, formatDateRange } from '../../utils/format.js';
import {
  buildDays,
  dayNumber,
  formatActivityTime,
  formatDay,
} from '../../utils/itinerary.js';

function Day({ day, tripStart, currency, showDetails }) {
  return (
    <section className="break-inside-avoid">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
        Day {dayNumber(day.date, tripStart)} · {formatDay(day.date)}
      </h3>
      {day.activities.length === 0 ? (
        <p className="mt-1.5 text-sm text-muted">Nothing planned.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line rounded-control border border-line">
          {day.activities.map((activity) => (
            <li key={activity.id} className="px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium">{activity.title}</p>
                <Badge tone="accent">{CATEGORY_LABELS[activity.category]}</Badge>
              </div>
              <p className="mt-0.5 text-xs text-muted">
                {formatActivityTime(activity)}
                {showDetails &&
                  activity.cost > 0 &&
                  ` · ${formatCurrency(activity.cost, currency)}`}
              </p>
              {showDetails && activity.notes && (
                <p className="mt-1 text-xs text-muted">{activity.notes}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// The whole plan as plain, read-only text. Used by the print page and the public share page.
// showDetails adds costs and notes, so only pass it for trip members.
export function ReadOnlyItinerary({
  tripStart,
  destinations,
  activities,
  currency,
  showDetails,
}) {
  if (destinations.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted">
        No destinations have been added yet.
      </p>
    );
  }
  return (
    <div className="space-y-8">
      {destinations.map((destination, index) => (
        <article key={destination.id} className="space-y-4">
          <header className="flex items-baseline gap-3 border-b border-line pb-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-accent text-sm font-semibold text-accent">
              {index + 1}
            </span>
            <div className="min-w-0">
              <h2 className="break-words text-lg font-semibold">{destination.name}</h2>
              <p className="text-xs text-muted">
                {formatDateRange(destination.arrivalDate, destination.departureDate)}
              </p>
            </div>
          </header>
          <div className="space-y-4">
            {buildDays(destination, activities).map((day) => (
              <Day
                key={day.date}
                day={day}
                tripStart={tripStart}
                currency={currency}
                showDetails={showDetails}
              />
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
