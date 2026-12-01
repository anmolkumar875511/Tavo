import { DailyBars } from '../charts/DailyBars.jsx';
import { Card } from '../ui/Card.jsx';
import { formatCurrency } from '../../utils/format.js';

export function SpendingCharts({ summary, members }) {
  if (summary.expenseCount === 0) return null;
  const nameOf = (id) => members.find((m) => m.userId === id)?.name ?? 'Former member';
  const top = Math.max(...summary.byPerson.map((p) => p.total), 1);

  return (
    <>
      <Card className="p-5">
        <h2 className="font-semibold">By day</h2>
        <div className="mt-4">
          <DailyBars data={summary.byDay} currency={summary.currency} />
        </div>
      </Card>
      <Card className="p-5">
        <h2 className="font-semibold">Paid by</h2>
        <ul className="mt-4 space-y-3">
          {summary.byPerson.map((person) => (
            <li key={person.userId}>
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium">{nameOf(person.userId)}</span>
                <span>{formatCurrency(person.total, summary.currency)}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sunken">
                <div className="h-full rounded-full bg-accent" style={{ width: `${(person.total / top) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
