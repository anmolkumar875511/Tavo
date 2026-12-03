import { Button } from '../ui/Button.jsx';
import { PlusIcon } from '../ui/Icons.jsx';
import { dayNumber, formatDay } from '../../utils/itinerary.js';
import { ActivityCard } from './ActivityCard.jsx';
import { WeatherChip } from './WeatherChip.jsx';
import { SortableList } from './Sortable.jsx';

export function DayColumn({
  day,
  tripStart,
  currency,
  canEdit,
  conflicts,
  voting,
  weather,
  onAdd,
  onSuggest,
  onEdit,
  onDelete,
  onReorder,
}) {
  const ids = day.activities.map((a) => a.id);

  return (
    <section>
      <div className="flex items-center justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
            Day {dayNumber(day.date, tripStart)} · {formatDay(day.date)}
          </h3>
          {weather && <WeatherChip weather={weather} />}
        </div>
        {canEdit && (
          <div className="flex">
            <Button variant="ghost" size="sm" onClick={() => onSuggest(day.date)}>
              Suggest
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onAdd(day.date)}>
              <PlusIcon /> Add
            </Button>
          </div>
        )}
      </div>
      {(conflicts?.byDay[day.date] ?? []).map((conflict) => (
        <p key={conflict.id} className="mt-1 text-xs text-warn">
          {conflict.message}
        </p>
      ))}

      {day.activities.length === 0 ? (
        <p className="mt-2 rounded-control border border-dashed border-line px-3 py-3 text-center text-sm text-muted">
          Nothing planned for this day yet.
        </p>
      ) : (
        <SortableList ids={ids} onReorder={onReorder}>
          <ul className="mt-2 space-y-2">
            {day.activities.map((activity) => (
              <ActivityCard
                key={activity.id}
                activity={activity}
                currency={currency}
                canEdit={canEdit}
                voting={voting}
                conflicts={conflicts?.byActivity[activity.id]}
                onEdit={() => onEdit(activity)}
                onDelete={() => onDelete(activity)}
              />
            ))}
          </ul>
        </SortableList>
      )}
    </section>
  );
}
