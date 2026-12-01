import { Segmented } from '../ui/Segmented.jsx';
import { formatCurrency } from '../../utils/format.js';

const MODES = [
  { value: 'equal', label: 'Equally' },
  { value: 'custom', label: 'Custom amounts' },
];

export const toCents = (value) => Math.round(Number(value || 0) * 100);

export function SplitEditor({ members, amount, currency, split, onChange, error }) {
  const total = Number(amount) || 0;
  const set = (patch) => onChange({ ...split, ...patch });

  const togglePerson = (id) =>
    set({ picked: split.picked.includes(id) ? split.picked.filter((p) => p !== id) : [...split.picked, id] });

  const assigned = members.reduce((sum, m) => sum + toCents(split.shares[m.userId]), 0);
  const difference = toCents(total) - assigned;

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">Split</legend>
      <Segmented label="Split type" options={MODES} value={split.mode} onChange={(mode) => set({ mode })} />

      <ul className="mt-3 space-y-2">
        {members.map((member) => (
          <li key={member.userId} className="flex items-center gap-3 text-sm">
            {split.mode === 'equal' ? (
              <label className="flex flex-1 items-center gap-3">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-accent"
                  checked={split.picked.includes(member.userId)}
                  onChange={() => togglePerson(member.userId)}
                />
                <span className="flex-1 truncate">{member.name}</span>
                {split.picked.includes(member.userId) && split.picked.length > 0 && total > 0 && (
                  <span className="text-muted">{formatCurrency(Math.round((total / split.picked.length) * 100) / 100, currency)}</span>
                )}
              </label>
            ) : (
              <>
                <span className="flex-1 truncate">{member.name}</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  aria-label={`Amount for ${member.name}`}
                  placeholder="0"
                  value={split.shares[member.userId] ?? ''}
                  onChange={(e) => set({ shares: { ...split.shares, [member.userId]: e.target.value } })}
                  className="h-9 w-28 rounded-control border border-line bg-surface px-3 text-right text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                />
              </>
            )}
          </li>
        ))}
      </ul>

      {split.mode === 'custom' && (
        <p className={`mt-2 text-xs ${difference === 0 ? 'text-ok' : 'text-warn'}`}>
          {difference === 0
            ? 'Amounts add up.'
            : `${formatCurrency(Math.abs(difference) / 100, currency)} ${difference > 0 ? 'left to assign' : 'too much'}`}
        </p>
      )}
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </fieldset>
  );
}
