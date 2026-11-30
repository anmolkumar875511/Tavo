import { formatDateRange } from '../../utils/format.js';

const MAX_SHOWN = 4;

export function MarkerPopup({ destination, activities }) {
  const shown = activities.slice(0, MAX_SHOWN);
  const extra = activities.length - shown.length;

  return (
    <div className="min-w-40 text-ink">
      <p className="text-sm font-semibold">{destination.name}</p>
      <p className="mt-0.5 text-xs text-muted">
        {formatDateRange(destination.arrivalDate, destination.departureDate)}
      </p>
      {shown.length > 0 ? (
        <ul className="mt-2 space-y-1 text-xs">
          {shown.map((a) => (
            <li key={a.id}>• {a.title}</li>
          ))}
          {extra > 0 && <li className="text-muted">+{extra} more</li>}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-muted">No activities yet</p>
      )}
    </div>
  );
}
