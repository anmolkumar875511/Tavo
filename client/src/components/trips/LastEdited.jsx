import { useEffect, useState } from 'react';
import { formatRelative } from '../../utils/format.js';

export function LastEdited({ lastEdit }) {
  const [, tick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(timer);
  }, []);

  if (!lastEdit) return null;
  return (
    <span className="text-xs text-muted">
      Last edited by {lastEdit.by} · {formatRelative(lastEdit.at)}
    </span>
  );
}
