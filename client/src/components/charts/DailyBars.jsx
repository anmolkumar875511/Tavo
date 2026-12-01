import { formatCurrency } from '../../utils/format.js';

const dayLabel = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short' });

export function DailyBars({ data, currency }) {
  const max = Math.max(...data.map((d) => d.total), 1);

  return (
    <div className="overflow-x-auto">
      <ul className="flex h-32 items-end gap-2" style={{ minWidth: `${data.length * 2.5}rem` }}>
        {data.map((day) => (
          <li
            key={day.date}
            className="flex h-full min-w-8 flex-1 flex-col items-center justify-end gap-1.5"
            title={`${dayLabel.format(new Date(day.date))}: ${formatCurrency(day.total, currency)}`}
          >
            <div
              className="w-full rounded-t-[4px] bg-accent/80"
              style={{ height: `${Math.max((day.total / max) * 100, 4)}%` }}
            />
            <span className="whitespace-nowrap text-[10px] text-muted">
              {dayLabel.format(new Date(day.date))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
