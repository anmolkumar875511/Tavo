import { useRecordPayment, useSettlements, useUndoPayment } from '../../hooks/useSettlements.js';
import { useAuthStore } from '../../store/authStore.js';
import { getErrorMessage } from '../../utils/errors.js';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { Button } from '../ui/Button.jsx';
import { Card } from '../ui/Card.jsx';

const Skeleton = () => <div className="h-48 animate-pulse rounded-card bg-sunken" />;

export function SettlePanel({ trip, canEdit }) {
  const myId = useAuthStore((s) => s.user?.id);
  const { data, isLoading, error } = useSettlements(trip.id);
  const record = useRecordPayment(trip.id);
  const undo = useUndoPayment(trip.id);

  const nameOf = (id) => {
    const name = trip.members.find((m) => m.userId === id)?.name ?? 'Former member';
    return id === myId ? `${name} (you)` : name;
  };
  const money = (amount) => formatCurrency(amount, trip.currency);

  if (isLoading) return <div className="mt-6"><Skeleton /></div>;
  if (error) {
    return <p role="alert" className="mt-6 text-sm text-danger">{getErrorMessage(error)}</p>;
  }

  const balances = [...data.balances].sort((a, b) => b.amount - a.amount);
  const hasHistory = data.settled.length > 0;
  const nothingYet = data.allSettled && !hasHistory && balances.every((b) => b.amount === 0);

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-6">
        <section>
          <h2 className="font-semibold">Who pays whom</h2>
          {record.error && (
            <p role="alert" className="mt-3 text-sm text-danger">{getErrorMessage(record.error)}</p>
          )}
          <Card className="mt-4">
            {data.allSettled ? (
              <p className="px-5 py-10 text-center text-sm text-muted">
                {nothingYet ? 'Add expenses to see who owes whom.' : 'Everyone is settled up.'}
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {data.payments.map((payment) => (
                  <li
                    key={`${payment.fromUserId}-${payment.toUserId}`}
                    className="flex items-center gap-3 px-4 py-3"
                  >
                    <p className="min-w-0 flex-1 text-sm">
                      <span className="font-medium">{nameOf(payment.fromUserId)}</span>
                      <span className="text-muted"> pays </span>
                      <span className="font-medium">{nameOf(payment.toUserId)}</span>
                    </p>
                    <p className="shrink-0 text-sm font-semibold">{money(payment.amount)}</p>
                    {canEdit && (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={record.isPending}
                        onClick={() => record.mutate(payment)}
                      >
                        Mark as settled
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        {hasHistory && (
          <section>
            <h2 className="font-semibold">Settled</h2>
            <Card className="mt-4">
              <ul className="divide-y divide-line">
                {data.settled.map((payment) => (
                  <li key={payment.id} className="flex items-center gap-3 px-4 py-3">
                    <p className="min-w-0 flex-1 text-sm text-muted">
                      <span className="text-ink">{nameOf(payment.fromUserId)}</span> paid{' '}
                      <span className="text-ink">{nameOf(payment.toUserId)}</span> · {formatDate(payment.settledAt)}
                    </p>
                    <p className="shrink-0 text-sm font-medium">{money(payment.amount)}</p>
                    {canEdit && (
                      <Button size="sm" variant="ghost" loading={undo.isPending} onClick={() => undo.mutate(payment.id)}>
                        Undo
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          </section>
        )}
      </div>

      <Card className="h-fit p-5">
        <h2 className="font-semibold">Balances</h2>
        <ul className="mt-3 divide-y divide-line">
          {balances.map(({ userId, amount }) => (
            <li key={userId} className="flex items-center justify-between gap-3 py-3 text-sm">
              <span className="min-w-0 truncate font-medium">{nameOf(userId)}</span>
              {amount === 0 ? (
                <span className="text-muted">Settled up</span>
              ) : (
                <span className={amount > 0 ? 'text-ok' : 'text-danger'}>
                  {amount > 0 ? 'Gets back' : 'Owes'} {money(Math.abs(amount))}
                </span>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
