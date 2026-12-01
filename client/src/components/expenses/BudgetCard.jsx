import { Card } from '../ui/Card.jsx';
import { formatCurrency } from '../../utils/format.js';

const STATUS = {
  ok: { bar: 'bg-ok', text: 'text-ok', label: 'On track' },
  warning: { bar: 'bg-warn', text: 'text-warn', label: 'Close to your budget' },
  over: { bar: 'bg-danger', text: 'text-danger', label: 'Over budget' },
};

export function BudgetCard({ summary }) {
  const { total, budget, remaining, usedPercent, status, currency } = summary;
  const tone = STATUS[status];

  return (
    <Card className="p-5">
      <p className="text-sm text-muted">Spent so far</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{formatCurrency(total, currency)}</p>

      {tone ? (
        <>
          <div
            className="relative mt-4 h-2 overflow-hidden rounded-full bg-sunken"
            role="progressbar"
            aria-valuenow={Math.min(usedPercent, 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Budget used"
          >
            <div
              className={`h-full rounded-full transition-[width] duration-500 ${tone.bar}`}
              style={{ width: `${Math.min(usedPercent, 100)}%` }}
            />
            <span className="absolute inset-y-0 left-[80%] w-px bg-ink/25" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className={`font-medium ${tone.text}`}>{tone.label}</span>
            <span className="text-muted">of {formatCurrency(budget, currency)}</span>
          </div>
          <p className="mt-3 text-sm text-muted">
            {remaining >= 0
              ? `${formatCurrency(remaining, currency)} left`
              : `${formatCurrency(Math.abs(remaining), currency)} over`}
          </p>
        </>
      ) : (
        <p className="mt-3 text-sm text-muted">No budget set. Add one by editing the trip.</p>
      )}
    </Card>
  );
}
