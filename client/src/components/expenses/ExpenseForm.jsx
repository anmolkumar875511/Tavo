import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';
import { Select } from '../ui/Select.jsx';
import { EXPENSE_CATEGORIES } from '../../utils/constants.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { toDateInput } from '../../utils/format.js';

export function ExpenseForm({ expense, members, defaultPayer, currency, onSubmit, loading, error, onCancel }) {
  const fields = getFieldErrors(error);
  const payers = members.map((m) => ({ value: m.userId, label: m.name }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    onSubmit({
      title: f.title,
      amount: f.amount === '' ? undefined : Number(f.amount),
      category: f.category,
      paidBy: f.paidBy,
      date: f.date,
      version: expense?.version,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Input
        label="What was it for?"
        name="title"
        placeholder="Dinner at the beach shack"
        defaultValue={expense?.title}
        error={fields.title}
        autoFocus
        required
      />
      <div className="grid grid-cols-2 gap-4">
        <Input
          label={`Amount (${currency})`}
          name="amount"
          type="number"
          min="0"
          step="any"
          placeholder="0"
          defaultValue={expense?.amount}
          error={fields.amount}
          required
        />
        <Select
          label="Category"
          name="category"
          options={EXPENSE_CATEGORIES}
          defaultValue={expense?.category ?? 'food'}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Select
          label="Paid by"
          name="paidBy"
          options={payers}
          defaultValue={expense?.paidBy ?? defaultPayer}
        />
        <Input
          label="Date"
          name="date"
          type="date"
          defaultValue={expense ? toDateInput(expense.date) : new Date().toISOString().slice(0, 10)}
          error={fields.date}
          required
        />
      </div>
      <p className="text-xs text-muted">The cost is split equally between everyone on the trip.</p>
      {error && !Object.keys(fields).length && (
        <p role="alert" className="text-sm text-danger">
          {getErrorMessage(error)}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={loading}>
          {expense ? 'Save changes' : 'Add expense'}
        </Button>
      </div>
    </form>
  );
}
