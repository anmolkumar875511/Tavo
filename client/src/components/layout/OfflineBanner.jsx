import { useOnlineStatus } from '../../hooks/useOnlineStatus.js';

export function OfflineBanner() {
  const online = useOnlineStatus();
  if (online) return null;
  return (
    <p role="status" className="bg-warn/10 px-4 py-2 text-center text-sm text-warn">
      You are offline. Changes will not save until you reconnect.
    </p>
  );
}
