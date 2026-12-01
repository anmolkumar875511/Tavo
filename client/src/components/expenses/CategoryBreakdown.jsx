import { DonutChart } from '../charts/DonutChart.jsx';
import { CATEGORY_COLORS } from '../charts/palette.js';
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
        <div className="mt-4 flex items-center gap-5">
          <DonutChart
            label="Spending by category"
            segments={rows.map((r) => ({ key: r.category, value: r.total, color: CATEGORY_COLORS[r.category] }))}
          >
            <span className="text-xs text-muted">{summary.expenseCount} expenses</span>
          </DonutChart>
          <ul className="min-w-0 flex-1 space-y-2.5">
            {rows.map(({ category, total }) => (
              <li key={category} className="flex items-center gap-2 text-sm">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: CATEGORY_COLORS[category] }}
                />
                <span className="flex-1 truncate">{EXPENSE_CATEGORY_LABELS[category]}</span>
                <span className="text-muted">{Math.round((total / summary.total) * 100)}%</span>
                <span className="w-20 text-right font-medium">{formatCurrency(total, summary.currency)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
