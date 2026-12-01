import { useEffect, useState } from 'react';
import { useOptimizeRoute } from '../../hooks/useInsights.js';
import { getErrorMessage } from '../../utils/errors.js';
import { formatDuration } from '../../utils/format.js';
import { Button } from '../ui/Button.jsx';
import { Modal } from '../ui/Modal.jsx';
import { Segmented } from '../ui/Segmented.jsx';

const MODES = [
  { value: 'distance', label: 'Shortest distance' },
  { value: 'time', label: 'Fastest time' },
];

const formatTotal = (value, unit) =>
  unit === 'km' ? `${Math.round(value).toLocaleString('en-IN')} km` : formatDuration(value);

function StopList({ title, ids, compareTo, nameOf }) {
  return (
    <div className="min-w-0 flex-1">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</h3>
      <ol className="mt-2 space-y-1.5 text-sm">
        {ids.map((id, index) => (
          <li key={id} className="flex gap-2">
            <span className="w-4 shrink-0 text-muted">{index + 1}</span>
            <span className={`truncate ${compareTo && compareTo[index] !== id ? 'font-medium text-accent' : ''}`}>
              {nameOf(id)}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function OptimizeModal({ open, onClose, tripId, destinations, onApply }) {
  const [mode, setMode] = useState('distance');
  const { mutate, reset, data, error, isPending } = useOptimizeRoute(tripId);

  useEffect(() => {
    if (open) mutate(mode);
    else reset();
  }, [open, mode, mutate, reset]);

  const nameOf = (id) => destinations.find((d) => d.id === id)?.name ?? '';

  return (
    <Modal open={open} onClose={onClose} title="Optimize route">
      <p className="text-sm text-muted">Your first stop stays where it is. Tavo reorders the rest to cut travel.</p>
      <div className="mt-4">
        <Segmented label="Optimize for" options={MODES} value={mode} onChange={setMode} />
      </div>

      <div className="mt-5 min-h-32">
        {isPending && <div className="h-32 animate-pulse rounded-card bg-sunken" />}
        {error && <p role="alert" className="text-sm text-danger">{getErrorMessage(error)}</p>}
        {data && !isPending && (
          <>
            <div className="flex gap-6">
              <StopList title="Current" ids={data.currentIds} nameOf={nameOf} />
              <StopList title="Proposed" ids={data.proposedIds} compareTo={data.currentIds} nameOf={nameOf} />
            </div>
            <p className="mt-5 text-sm">
              {data.changed ? (
                <>
                  <span className="font-medium text-ok">Saves {formatTotal(data.saving, data.unit)}</span>
                  <span className="text-muted">
                    {' '}
                    · {formatTotal(data.currentTotal, data.unit)} to {formatTotal(data.proposedTotal, data.unit)}
                  </span>
                </>
              ) : (
                <span className="text-muted">Your route is already the best order.</span>
              )}
            </p>
            {data.source === 'estimate' && (
              <p className="mt-2 text-xs text-muted">
                Based on straight-line distances, so real roads may differ.
              </p>
            )}
          </>
        )}
      </div>

      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Close</Button>
        <Button disabled={!data?.changed || isPending} onClick={() => onApply(data.proposedIds)}>
          Apply route
        </Button>
      </div>
    </Modal>
  );
}
