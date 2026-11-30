import { Badge } from '../ui/Badge.jsx';
import { PencilIcon, TrashIcon } from '../ui/Icons.jsx';
import { IconButton } from '../ui/IconButton.jsx';
import { EXPENSE_CATEGORY_LABELS } from '../../utils/constants.js';
import { formatCurrency, formatDate } from '../../utils/format.js';

export function ExpenseRow({ expense, members, currency, canEdit, onEdit, onDelete }) {
  const payer = members.find((m) => m.userId === expense.paidBy)?.name ?? 'Former member';
  const people = expense.splitAmong.length;

  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium">{expense.title}</p>
          <Badge>{EXPENSE_CATEGORY_LABELS[expense.category]}</Badge>
        </div>
        <p className="mt-0.5 text-xs text-muted">
          {payer} paid · {formatDate(expense.date)}
          {people > 1 && ` · split ${people} ways`}
        </p>
      </div>
      <p className="shrink-0 text-sm font-semibold">{formatCurrency(expense.amount, currency)}</p>
      {canEdit && (
        <div className="flex shrink-0">
          <IconButton label="Edit expense" onClick={onEdit}>
            <PencilIcon />
          </IconButton>
          <IconButton label="Remove expense" onClick={onDelete}>
            <TrashIcon />
          </IconButton>
        </div>
      )}
    </li>
  );
}
