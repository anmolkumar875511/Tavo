import { useState } from 'react';
import {
  useAddExpense,
  useDeleteExpense,
  useExpenses,
  useExpenseSummary,
  useUpdateExpense,
} from '../../hooks/useExpenses.js';
import { useAuthStore } from '../../store/authStore.js';
import { getErrorMessage } from '../../utils/errors.js';
import { Button } from '../ui/Button.jsx';
import { Card } from '../ui/Card.jsx';
import { ConfirmModal } from '../ui/ConfirmModal.jsx';
import { PlusIcon } from '../ui/Icons.jsx';
import { Modal } from '../ui/Modal.jsx';
import { BudgetCard } from './BudgetCard.jsx';
import { CategoryBreakdown } from './CategoryBreakdown.jsx';
import { SpendingCharts } from './SpendingCharts.jsx';
import { ExpenseForm } from './ExpenseForm.jsx';
import { ExpenseRow } from './ExpenseRow.jsx';

const Skeleton = ({ className }) => <div className={`animate-pulse rounded-card bg-sunken ${className}`} />;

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

  const error = expenses.error ?? summary.error;
  if (error) {
    return (
      <p role="alert" className="mt-6 text-sm text-danger">
        {getErrorMessage(error)}
      </p>
    );
  }

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Expenses</h2>
          {canEdit && (
            <Button size="sm" onClick={() => setModal({ type: 'form' })}>
              <PlusIcon /> Add expense
            </Button>
          )}
        </div>

        <div className="mt-4">
          {expenses.isLoading && <Skeleton className="h-48" />}
          {expenses.data?.length === 0 && (
            <Card className="flex flex-col items-center px-6 py-12 text-center">
              <p className="font-medium">No expenses yet</p>
              <p className="mt-1 max-w-xs text-sm text-muted">
                {canEdit
                  ? 'Add what you spend and Tavo will keep the totals and budget up to date.'
                  : 'Nothing has been recorded yet.'}
              </p>
            </Card>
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
          <Skeleton className="h-40" />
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
