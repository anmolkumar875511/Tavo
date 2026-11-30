import { Card } from '../ui/Card.jsx';
import { EXPENSE_CATEGORY_LABELS } from '../../utils/constants.js';
import { formatCurrency } from '../../utils/format.js';

export function CategoryBreakdown({ summary }) {
  const rows = summary.byCategory.filter((c) => c.total > 0).sort((a, b) => b.total - a.total);

  return (
    <Card className="p-5">
      <h2 className="font-semibold">By category</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Spending will be grouped here.</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {rows.map(({ category, total, count }) => (
            <li key={category}>
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium">{EXPENSE_CATEGORY_LABELS[category]}</span>
                <span>{formatCurrency(total, summary.currency)}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sunken">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${(total / summary.total) * 100}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-muted">
                {count} {count === 1 ? 'expense' : 'expenses'} · {Math.round((total / summary.total) * 100)}%
              </p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
