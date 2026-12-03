import { useState } from 'react';
import {
  useAddExpense,
  useDeleteExpense,
  useExpenses,
  useExpenseSummary,
  useUpdateExpense,
} from '../../hooks/useExpenses.js';
import { useAuthStore } from '../../store/authStore.js';
import { Button } from '../ui/Button.jsx';
import { Card } from '../ui/Card.jsx';
import { ConfirmModal } from '../ui/ConfirmModal.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { ErrorState } from '../ui/ErrorState.jsx';
import { PlusIcon, WalletIcon } from '../ui/Icons.jsx';
import { Modal } from '../ui/Modal.jsx';
import { SkeletonCard, SkeletonList } from '../ui/Skeleton.jsx';
import { BudgetCard } from './BudgetCard.jsx';
import { CategoryBreakdown } from './CategoryBreakdown.jsx';
import { SpendingCharts } from './SpendingCharts.jsx';
import { ExpenseForm } from './ExpenseForm.jsx';
import { ExpenseRow } from './ExpenseRow.jsx';

export function ExpensesPanel({ trip, canEdit }) {
  const [modal, setModal] = useState(null);
  const userId = useAuthStore((s) => s.user?.id);
  const expenses = useExpenses(trip.id);
  const summary = useExpenseSummary(trip.id);
  const add = useAddExpense(trip.id);
  const update = useUpdateExpense(trip.id);
  const remove = useDeleteExpense(trip.id);

  const close = () => {
    setModal(null);
    [add, update, remove].forEach((m) => m.reset());
  };

  const submit = (payload) =>
    modal.expense
      ? update.mutate({ id: modal.expense.id, ...payload }, { onSuccess: close })
      : add.mutate(payload, { onSuccess: close });

  const failed = expenses.error ?? summary.error;
  if (failed) {
    return (
      <ErrorState
        className="mt-6"
        error={failed}
        title="We couldn’t load expenses"
        onRetry={() => {
          expenses.refetch();
          summary.refetch();
        }}
      />
    );
  }

  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">Expenses</h2>
          {canEdit && (
            <Button size="sm" onClick={() => setModal({ type: 'form' })}>
              <PlusIcon /> Add expense
            </Button>
          )}
        </div>

        <div className="mt-4">
          {expenses.isLoading && <SkeletonList rows={4} />}
          {expenses.data?.length === 0 && (
            <EmptyState
              icon={<WalletIcon className="h-5 w-5" />}
              title="No expenses yet"
              action={
                canEdit && (
                  <Button onClick={() => setModal({ type: 'form' })}>
                    <PlusIcon /> Add expense
                  </Button>
                )
              }
            >
              {canEdit
                ? 'Add what you spend and Tavo will keep the totals and budget up to date.'
                : 'Nothing has been recorded yet.'}
            </EmptyState>
          )}
          {expenses.data?.length > 0 && (
            <Card>
              <ul className="divide-y divide-line">
                {expenses.data.map((expense) => (
                  <ExpenseRow
                    key={expense.id}
                    expense={expense}
                    members={trip.members}
                    currency={trip.currency}
                    canEdit={canEdit}
                    onEdit={() => setModal({ type: 'form', expense })}
                    onDelete={() => setModal({ type: 'delete', expense })}
                  />
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>

      <div className="space-y-6">
        {summary.isLoading ? (
          <>
            <SkeletonCard className="h-32" />
            <SkeletonCard className="h-40" />
          </>
        ) : (
          <>
            <BudgetCard summary={summary.data} />
            <CategoryBreakdown summary={summary.data} />
            <SpendingCharts summary={summary.data} members={trip.members} />
          </>
        )}
      </div>

      <Modal
        open={modal?.type === 'form'}
        onClose={close}
        title={modal?.expense ? 'Edit expense' : 'Add expense'}
      >
        {modal?.type === 'form' && (
          <ExpenseForm
            expense={modal.expense}
            members={trip.members}
            defaultPayer={userId}
            currency={trip.currency}
            onSubmit={submit}
            loading={add.isPending || update.isPending}
            error={add.error ?? update.error}
            onCancel={close}
          />
        )}
      </Modal>

      <ConfirmModal
        open={modal?.type === 'delete'}
        title="Remove this expense?"
        message={`“${modal?.expense?.title}” will be removed from the totals.`}
        confirmLabel="Remove"
        onClose={close}
        onConfirm={() => remove.mutate(modal.expense.id, { onSuccess: close })}
        loading={remove.isPending}
        error={remove.error}
      />
    </div>
  );
}
