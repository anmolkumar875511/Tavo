const MAX_SHOWN = 4;

export function PresenceBar({ users, connected, myId }) {
  const shown = users.slice(0, MAX_SHOWN);
  const extra = users.length - shown.length;

  return (
    <div className="flex items-center gap-3">
      <span className="flex items-center gap-1.5 text-xs text-muted">
        <span className={`h-2 w-2 rounded-full ${connected ? 'bg-ok' : 'bg-warn'}`} />
        {connected ? 'Live' : 'Reconnecting…'}
      </span>
      {connected && users.length > 0 && (
        <ul className="flex -space-x-2" aria-label="People viewing this trip">
          {shown.map((user) => (
            <li
              key={user.id}
              title={user.id === myId ? `${user.name} (you)` : user.name}
              className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-canvas bg-accent-soft text-xs font-semibold text-accent-strong"
            >
              {user.name.charAt(0).toUpperCase()}
            </li>
          ))}
          {extra > 0 && (
            <li className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-canvas bg-sunken text-xs font-medium text-muted">
              +{extra}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
