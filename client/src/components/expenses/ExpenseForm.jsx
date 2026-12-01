import { useState } from 'react';
import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';
import { Select } from '../ui/Select.jsx';
import { EXPENSE_CATEGORIES } from '../../utils/constants.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { toDateInput } from '../../utils/format.js';
import { SplitEditor, toCents } from './SplitEditor.jsx';

// Existing expenses open in "equal" mode when their shares are (almost) the same
const initialSplit = (expense, members) => {
  const everyone = members.map((m) => m.userId);
  if (!expense) return { mode: 'equal', picked: everyone, shares: {} };
  const shares = Object.fromEntries(expense.splitAmong.map((s) => [s.userId, String(s.share)]));
  const values = expense.splitAmong.map((s) => s.share);
  const isEqual = values.length > 0 && Math.max(...values) - Math.min(...values) <= 0.011;
  return { mode: isEqual ? 'equal' : 'custom', picked: expense.splitAmong.map((s) => s.userId), shares };
};

const buildSplitPayload = (split, amount) => {
  if (split.mode === 'equal') {
    return split.picked.length
      ? { splitAmong: split.picked.map((userId) => ({ userId })) }
      : { error: 'Pick at least one person' };
  }
  const entries = Object.entries(split.shares)
    .filter(([, value]) => toCents(value) > 0)
    .map(([userId, value]) => ({ userId, share: Number(value) }));
  const assigned = entries.reduce((sum, e) => sum + toCents(e.share), 0);
  if (!entries.length) return { error: 'Assign the amount to at least one person' };
  if (assigned !== toCents(amount)) return { error: 'The amounts must add up to the expense total' };
  return { splitAmong: entries };
};

export function ExpenseForm({ expense, members, defaultPayer, currency, onSubmit, loading, error, onCancel }) {
  const fields = getFieldErrors(error);
  const payers = members.map((m) => ({ value: m.userId, label: m.name }));
  const [amount, setAmount] = useState(expense?.amount ?? '');
  const [split, setSplit] = useState(() => initialSplit(expense, members));
  const [splitError, setSplitError] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const { splitAmong, error: problem } = buildSplitPayload(split, amount);
    if (problem) return setSplitError(problem);
    setSplitError(null);
    return onSubmit({
      title: f.title,
      amount: amount === '' ? undefined : Number(amount),
      category: f.category,
      paidBy: f.paidBy,
      date: f.date,
      splitAmong,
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
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={fields.amount}
          required
        />
        <Select label="Category" name="category" options={EXPENSE_CATEGORIES} defaultValue={expense?.category ?? 'food'} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Select label="Paid by" name="paidBy" options={payers} defaultValue={expense?.paidBy ?? defaultPayer} />
        <Input
          label="Date"
          name="date"
          type="date"
          defaultValue={expense ? toDateInput(expense.date) : new Date().toISOString().slice(0, 10)}
          error={fields.date}
          required
        />
      </div>
      <SplitEditor
        members={members}
        amount={amount}
        currency={currency}
        split={split}
        onChange={setSplit}
        error={splitError ?? fields.splitAmong}
      />
      {error && !Object.keys(fields).length && (
        <p role="alert" className="text-sm text-danger">{getErrorMessage(error)}</p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" loading={loading}>{expense ? 'Save changes' : 'Add expense'}</Button>
      </div>
    </form>
  );
}
