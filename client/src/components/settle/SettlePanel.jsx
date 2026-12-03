import { useRecordPayment, useSettlements, useUndoPayment } from '../../hooks/useSettlements.js';
import { useAuthStore } from '../../store/authStore.js';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { Button } from '../ui/Button.jsx';
import { Card } from '../ui/Card.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { ErrorState } from '../ui/ErrorState.jsx';
import { CheckIcon, WalletIcon } from '../ui/Icons.jsx';
import { SkeletonCard, SkeletonList } from '../ui/Skeleton.jsx';
import { getErrorMessage } from '../../utils/errors.js';

export function SettlePanel({ trip, canEdit }) {
  const myId = useAuthStore((s) => s.user?.id);
  const { data, isLoading, error, refetch } = useSettlements(trip.id);
  const record = useRecordPayment(trip.id);
  const undo = useUndoPayment(trip.id);

  const nameOf = (id) => {
    const name = trip.members.find((m) => m.userId === id)?.name ?? 'Former member';
    return id === myId ? `${name} (you)` : name;
  };
  const money = (amount) => formatCurrency(amount, trip.currency);

  if (isLoading) {
    return (
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <SkeletonList rows={3} />
        <SkeletonCard className="h-48" />
      </div>
    );
  }
  if (error) {
    return <ErrorState className="mt-6" error={error} onRetry={refetch} title="We couldn’t load settlements" />;
  }

  const balances = [...data.balances].sort((a, b) => b.amount - a.amount);
  const hasHistory = data.settled.length > 0;
  const nothingYet = data.allSettled && !hasHistory && balances.every((b) => b.amount === 0);

  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-6">
        <section>
          <h2 className="font-semibold">Who pays whom</h2>
          {record.error && (
            <p role="alert" className="mt-3 text-sm text-danger">{getErrorMessage(record.error)}</p>
          )}
          {data.allSettled ? (
            <EmptyState
              className="mt-4"
              icon={nothingYet ? <WalletIcon className="h-5 w-5" /> : <CheckIcon className="h-5 w-5" />}
              title={nothingYet ? 'Nothing to settle yet' : 'Everyone is settled up'}
            >
              {nothingYet
                ? 'Add expenses on the Expenses tab and Tavo will work out who owes whom.'
                : 'No one owes anything right now.'}
            </EmptyState>
          ) : (
            <Card className="mt-4">
              <ul className="divide-y divide-line">
                {data.payments.map((payment) => (
                  <li
                    key={`${payment.fromUserId}-${payment.toUserId}`}
                    className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3"
                  >
                    <p className="min-w-0 basis-full text-sm sm:flex-1 sm:basis-0">
                      <span className="font-medium">{nameOf(payment.fromUserId)}</span>
                      <span className="text-muted"> pays </span>
                      <span className="font-medium">{nameOf(payment.toUserId)}</span>
                    </p>
                    <p className="shrink-0 text-sm font-semibold">{money(payment.amount)}</p>
                    {canEdit && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="ml-auto sm:ml-0"
                        loading={record.isPending}
                        onClick={() => record.mutate(payment)}
                      >
                        Mark as settled
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}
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
