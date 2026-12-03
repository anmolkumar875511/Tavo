import { ChevronIcon, GripIcon, PencilIcon, TrashIcon } from '../ui/Icons.jsx';
import { IconButton } from '../ui/IconButton.jsx';
import { formatDateRange } from '../../utils/format.js';
import { DayColumn } from './DayColumn.jsx';
import { SortableRow } from './Sortable.jsx';

export function DestinationItem({
  destination,
  index,
  days,
  trip,
  selected,
  canEdit,
  conflicts,
  voting,
  weather,
  onSelect,
  onEditDates,
  onDelete,
  onAddActivity,
  onSuggest,
  onEditActivity,
  onDeleteActivity,
  onReorderActivities,
}) {
  return (
    <SortableRow
      id={destination.id}
      disabled={!canEdit}
      className={`rounded-card border bg-surface transition-colors ${
        selected ? 'border-accent/60 shadow-soft' : 'border-line'
      }`}
    >
      {({ handleProps }) => (
        <>
          <div className="flex items-center gap-1 p-2.5">
            {canEdit && (
              <button
                type="button"
                aria-label="Drag to reorder"
                className="shrink-0 cursor-grab touch-none rounded-control p-1 text-muted/70 hover:bg-sunken hover:text-ink active:cursor-grabbing"
                {...handleProps}
              >
                <GripIcon />
              </button>
            )}
            <button
              type="button"
              aria-expanded={selected}
              onClick={onSelect}
              className="flex min-w-0 flex-1 items-center gap-3 rounded-control p-1 text-left"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent-strong">
                {index + 1}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">
                  {destination.name}
                </span>
                <span className="block text-xs text-muted">
                  {formatDateRange(destination.arrivalDate, destination.departureDate)}
                </span>
              </span>
            </button>
            {canEdit && (
              <>
                <IconButton label="Edit destination" onClick={onEditDates}>
                  <PencilIcon />
                </IconButton>
                <IconButton label="Remove destination" onClick={onDelete}>
                  <TrashIcon />
                </IconButton>
              </>
            )}
            <ChevronIcon
              className={`mx-1 h-4 w-4 shrink-0 text-muted transition-transform ${
                selected ? 'rotate-180' : ''
              }`}
            />
          </div>

          {selected && (
            <div className="space-y-5 border-t border-line p-3.5">
              {days.map((day) => (
                <DayColumn
                  key={day.date}
                  day={day}
                  tripStart={trip.startDate}
                  currency={trip.currency}
                  canEdit={canEdit}
                  conflicts={conflicts}
                  voting={voting}
                  weather={weather?.[day.date]}
                  onAdd={onAddActivity}
                  onSuggest={onSuggest}
                  onEdit={onEditActivity}
                  onDelete={onDeleteActivity}
                  onReorder={onReorderActivities}
                />
              ))}
            </div>
          )}
        </>
      )}
    </SortableRow>
  );
}
