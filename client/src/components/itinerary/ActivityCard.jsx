import { Badge } from '../ui/Badge.jsx';
import { GripIcon, PencilIcon, TrashIcon } from '../ui/Icons.jsx';
import { IconButton } from '../ui/IconButton.jsx';
import { CATEGORY_LABELS } from '../../utils/constants.js';
import { formatCurrency } from '../../utils/format.js';
import { formatActivityTime } from '../../utils/itinerary.js';
import { isProposal } from '../../utils/votes.js';
import { SortableRow } from './Sortable.jsx';
import { VoteBar } from './VoteBar.jsx';

export function ActivityCard({
  activity,
  currency,
  canEdit,
  voting,
  conflicts = [],
  onEdit,
  onDelete,
}) {
  const proposal = isProposal(activity);
  const hasError = conflicts.some((c) => c.severity === 'error');
  return (
    <SortableRow
      id={activity.id}
      disabled={!canEdit}
      className={`rounded-control border ${
        proposal
          ? 'border-dashed border-accent/50 bg-accent-soft/30'
          : `bg-surface ${
              hasError
                ? 'border-danger/50'
                : conflicts.length
                  ? 'border-warn/50'
                  : 'border-line'
            }`
      }`}
    >
      {({ handleProps }) => (
        <div className="flex items-start gap-1 p-2.5">
          {canEdit && (
            <button
              type="button"
              aria-label="Drag to reorder"
              className="mt-0.5 shrink-0 cursor-grab touch-none rounded-control p-1 text-muted/70 hover:bg-sunken hover:text-ink active:cursor-grabbing"
              {...handleProps}
            >
              <GripIcon />
            </button>
          )}
          <div className="min-w-0 flex-1 pl-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-medium">{activity.title}</p>
              <Badge tone="accent">{CATEGORY_LABELS[activity.category]}</Badge>
              {proposal && <Badge>Proposal</Badge>}
            </div>
            <p className="mt-0.5 text-xs text-muted">
              {formatActivityTime(activity)}
              {activity.cost > 0 && ` · ${formatCurrency(activity.cost, currency)}`}
            </p>
            {activity.notes && (
              <p className="mt-1 line-clamp-2 text-xs text-muted">{activity.notes}</p>
            )}
            {proposal && activity.tally && (
              <VoteBar activity={activity} voting={voting} />
            )}
            {conflicts.map((conflict) => (
              <p
                key={conflict.id}
                className={`mt-1.5 text-xs ${conflict.severity === 'error' ? 'text-danger' : 'text-warn'}`}
              >
                {conflict.message}
              </p>
            ))}
          </div>
          {canEdit && (
            <div className="flex shrink-0">
              <IconButton label="Edit activity" onClick={onEdit}>
                <PencilIcon />
              </IconButton>
              <IconButton
                label={proposal ? 'Reject proposal' : 'Remove activity'}
                onClick={onDelete}
              >
                <TrashIcon />
              </IconButton>
            </div>
          )}
        </div>
      )}
    </SortableRow>
  );
}
