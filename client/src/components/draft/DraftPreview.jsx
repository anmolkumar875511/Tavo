import { CATEGORY_LABELS } from '../../utils/constants.js';
import { groupByDay } from '../../utils/draft.js';
import { getErrorMessage } from '../../utils/errors.js';
import { formatCurrency, formatDateRange } from '../../utils/format.js';
import { formatActivityTime, formatDay } from '../../utils/itinerary.js';
import { Badge } from '../ui/Badge.jsx';
import { Button } from '../ui/Button.jsx';
import { Segmented } from '../ui/Segmented.jsx';

const MODES = [
  { value: 'plan', label: 'Add to plan' },
  { value: 'proposals', label: 'Propose to group' },
];

function Check({ checked, disabled, onChange, label, children }) {
  return (
    <label
      className={`flex items-start gap-3 ${disabled ? 'opacity-50' : 'cursor-pointer'}`}
    >
      <input
        type="checkbox"
        aria-label={label}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="mt-1 h-4 w-4 shrink-0 accent-accent"
      />
      <span className="min-w-0 flex-1">{children}</span>
    </label>
  );
}

function ActivityRow({ activity, checked, disabled, currency, onToggle }) {
  return (
    <Check
      checked={checked}
      disabled={disabled}
      onChange={onToggle}
      label={activity.title}
    >
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-sm font-medium">{activity.title}</span>
        <Badge tone="accent">{CATEGORY_LABELS[activity.category]}</Badge>
        {activity.verified === false && <Badge tone="warn">Unverified</Badge>}
      </span>
      <span className="block text-xs text-muted">
        {formatActivityTime(activity)}
        {activity.cost > 0 && ` · ${formatCurrency(activity.cost, currency)}`}
      </span>
      {activity.notes && (
        <span className="block text-xs text-muted">{activity.notes}</span>
      )}
    </Check>
  );
}

function StopCard({ stop, selected, currency, onToggleStop, onToggleActivity }) {
  const on = selected.has(stop.key);
  return (
    <section className="rounded-control border border-line p-3">
      <Check
        checked={on}
        onChange={() => onToggleStop(stop.key)}
        label={`Add ${stop.name}`}
      >
        <span className="block text-sm font-semibold">{stop.name}</span>
        <span className="block text-xs text-muted">
          {formatDateRange(stop.arrivalDate, stop.departureDate)}
        </span>
      </Check>
      {stop.activities.length === 0 ? (
        <p className="mt-2 pl-7 text-xs text-muted">
          No activities suggested for this stop.
        </p>
      ) : (
        <div className="mt-3 space-y-3 pl-7">
          {groupByDay(stop.activities).map(({ date, items }) => (
            <div key={date} className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                {formatDay(date)}
              </p>
              {items.map((activity) => (
                <ActivityRow
                  key={activity.key}
                  activity={activity}
                  checked={on && selected.has(activity.key)}
                  disabled={!on}
                  currency={currency}
                  onToggle={() => onToggleActivity(activity.key)}
                />
              ))}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// Step 2: review what the AI suggested and keep what you like. UI only
export function DraftPreview({
  draft,
  selected,
  summary,
  mode,
  canPropose,
  applying,
  error,
  onToggleStop,
  onToggleActivity,
  onModeChange,
  onBack,
  onApply,
}) {
  const overBudget = draft.budget > 0 && summary.cost > draft.budget;
  const label = `Add ${summary.stops} ${summary.stops === 1 ? 'stop' : 'stops'}${
    summary.activities
      ? ` and ${summary.activities} ${summary.activities === 1 ? 'activity' : 'activities'}`
      : ''
  }`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-muted">
          {summary.stops} {summary.stops === 1 ? 'stop' : 'stops'} · {summary.activities}{' '}
          {summary.activities === 1 ? 'activity' : 'activities'}
        </span>
        <span className={overBudget ? 'font-medium text-danger' : 'text-muted'}>
          About {formatCurrency(summary.cost, draft.currency)}
          {draft.budget > 0 && ` of ${formatCurrency(draft.budget, draft.currency)}`}
        </span>
      </div>

      {draft.warnings.length > 0 && (
        <ul className="space-y-1 rounded-control border border-warn/40 bg-warn/10 p-3 text-xs">
          {draft.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}

      <div className="max-h-[48dvh] space-y-3 overflow-y-auto pr-1">
        {draft.stops.map((stop) => (
          <StopCard
            key={stop.key}
            stop={stop}
            selected={selected}
            currency={draft.currency}
            onToggleStop={onToggleStop}
            onToggleActivity={onToggleActivity}
          />
        ))}
      </div>

      {canPropose && (
        <div className="space-y-1.5">
          <Segmented
            label="How to add the activities"
            options={MODES}
            value={mode}
            onChange={onModeChange}
          />
          <p className="text-xs text-muted">
            {mode === 'proposals'
              ? 'The stops are added to the plan. Each activity becomes a proposal the group votes on.'
              : 'The stops and activities go straight into the plan.'}
          </p>
        </div>
      )}

      {error && <p className="text-sm text-danger">{getErrorMessage(error)}</p>}
      <div className="flex gap-2">
        <Button variant="ghost" onClick={onBack} disabled={applying}>
          Start over
        </Button>
        <Button
          className="flex-1"
          loading={applying}
          disabled={summary.stops === 0}
          onClick={onApply}
        >
          {summary.stops === 0 ? 'Nothing selected' : label}
        </Button>
      </div>
    </div>
  );
}
