import { useState } from 'react';
import { useAddActivity } from '../../hooks/useItinerary.js';
import { useRecommendations } from '../../hooks/useInsights.js';
import { getErrorMessage } from '../../utils/errors.js';
import { formatCurrency } from '../../utils/format.js';
import { formatDay, nextSlot } from '../../utils/itinerary.js';
import { Badge } from '../ui/Badge.jsx';
import { Button } from '../ui/Button.jsx';
import { Modal } from '../ui/Modal.jsx';

function Message({ children }) {
  return <p className="py-8 text-center text-sm text-muted">{children}</p>;
}

function emptyMessage(data) {
  if (data.source === 'unavailable') return 'Suggestions are not available right now. Try again later.';
  if (data.freeHours <= 0) return 'This day is already full.';
  return 'Nothing fits in the time and budget left for this day.';
}

export function RecommendationsModal({ open, onClose, trip, destination, day, dayActivities }) {
  const [added, setAdded] = useState([]);
  const add = useAddActivity(trip.id);
  const { data, isLoading, error } = useRecommendations(trip.id, {
    destinationId: destination?.id,
    day,
    enabled: open && Boolean(destination),
  });

  const handleClose = () => {
    setAdded([]);
    add.reset();
    onClose();
  };

  const addToDay = (item) => {
    const { start, end } = nextSlot(day, dayActivities, item.durationHrs);
    add.mutate(
      { destinationId: destination.id, title: item.name, category: 'sightseeing', start, end, cost: item.estCost, notes: item.why },
      { onSuccess: () => setAdded((names) => [...names, item.name]) },
    );
  };

  return (
    <Modal open={open} onClose={handleClose} title={destination ? `Ideas for ${destination.name}` : 'Ideas'}>
      {day && <p className="text-sm text-muted">{formatDay(day)}</p>}

      {isLoading && (
        <div className="mt-4 space-y-3">
          {[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-card bg-sunken" />)}
        </div>
      )}
      {error && <Message>{getErrorMessage(error)}</Message>}

      {data && (
        <>
          {data.items.length > 0 && (
            <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted">
              <span>
                {data.freeHours} h free
                {data.remainingBudget !== null && ` · ${formatCurrency(data.remainingBudget, data.currency)} left`}
              </span>
              <Badge tone={data.source === 'ai' ? 'accent' : 'neutral'}>
                {data.source === 'ai' ? 'AI picks' : 'Popular nearby'}
              </Badge>
            </div>
          )}
          {data.items.length === 0 ? (
            <Message>{emptyMessage(data)}</Message>
          ) : (
            <ul className="mt-3 max-h-96 space-y-3 overflow-y-auto pr-1">
              {data.items.map((item) => {
                const done = added.includes(item.name);
                return (
                  <li key={item.name} className="rounded-card border border-line p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{item.name}</p>
                        <p className="mt-0.5 text-sm text-muted">{item.why}</p>
                      </div>
                      <Button size="sm" variant={done ? 'ghost' : 'outline'} disabled={done || add.isPending} onClick={() => addToDay(item)}>
                        {done ? 'Added' : 'Add to day'}
                      </Button>
                    </div>
                    <p className="mt-2 text-xs text-muted">
                      {item.durationHrs} h
                      {item.estCost > 0 && ` · about ${formatCurrency(item.estCost, data.currency)}`}
                      {item.bestTime && ` · best ${item.bestTime.toLowerCase()}`}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
      {add.error && <p role="alert" className="mt-3 text-sm text-danger">{getErrorMessage(add.error)}</p>}

      <div className="mt-5 flex justify-end">
        <Button variant="ghost" onClick={handleClose}>Done</Button>
      </div>
    </Modal>
  );
}
