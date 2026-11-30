import { Badge } from '../ui/Badge.jsx';
import { Card } from '../ui/Card.jsx';
import { ROLE_LABELS, ROLE_TONES } from '../../utils/constants.js';

export function MemberList({ members }) {
  return (
    <Card className="p-5">
      <h2 className="font-semibold">Travelers</h2>
      <ul className="mt-3 divide-y divide-line">
        {members.map((m) => (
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
            <Badge tone={ROLE_TONES[m.role]}>{ROLE_LABELS[m.role]}</Badge>
          </li>
        ))}
      </ul>
    </Card>
  );
}
