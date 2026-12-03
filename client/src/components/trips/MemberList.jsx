import { Badge } from '../ui/Badge.jsx';
import { Card } from '../ui/Card.jsx';
import { IconButton } from '../ui/IconButton.jsx';
import { TrashIcon } from '../ui/Icons.jsx';
import { ROLE_LABELS, ROLE_TONES } from '../../utils/constants.js';

const ASSIGNABLE = ['editor', 'viewer'];

function RoleSelect({ member, disabled, onChange }) {
  return (
    <select
      aria-label={`Role for ${member.name}`}
      value={member.role}
      disabled={disabled}
      onChange={(e) => onChange(member, e.target.value)}
      className="h-8 rounded-control border border-line bg-surface px-2 text-base text-ink sm:text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
    >
      {ASSIGNABLE.map((role) => (
        <option key={role} value={role}>
          {ROLE_LABELS[role]}
        </option>
      ))}
    </select>
  );
}

// `manage` is only passed to the owner: { onRoleChange, onRemove, busyId }
export function MemberList({ members, manage }) {
  return (
    <Card className="p-5">
      <h2 className="font-semibold">Travelers</h2>
      <ul className="mt-3 divide-y divide-line">
        {members.map((m) => {
          const canManage = manage && m.role !== 'owner';
          return (
            <li key={m.userId} className="flex items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent-strong">
                  {m.name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{m.name}</p>
                  <p className="truncate text-xs text-muted">{m.email}</p>
                </div>
              </div>
              {canManage ? (
                <div className="flex shrink-0 items-center gap-1">
                  <RoleSelect
                    member={m}
                    disabled={manage.busyId === m.userId}
                    onChange={manage.onRoleChange}
                  />
                  <IconButton
                    label={`Remove ${m.name}`}
                    onClick={() => manage.onRemove(m)}
                  >
                    <TrashIcon />
                  </IconButton>
                </div>
              ) : (
                <Badge tone={ROLE_TONES[m.role]}>{ROLE_LABELS[m.role]}</Badge>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
