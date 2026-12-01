import { useToastStore } from '../../store/toastStore.js';

const TONES = {
  info: { dot: 'bg-white/60', role: 'status' },
  success: { dot: 'bg-ok', role: 'status' },
  error: { dot: 'bg-danger', role: 'alert' },
};

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
    >
      {toasts.map(({ id, message, tone }) => (
        <button
          key={id}
          type="button"
          role={TONES[tone].role}
          onClick={() => dismiss(id)}
          className="pointer-events-auto flex max-w-full animate-toast-in items-center gap-2.5 rounded-full bg-ink px-4 py-2 text-left text-sm text-white shadow-soft"
        >
          <span className={`h-2 w-2 shrink-0 rounded-full ${TONES[tone].dot}`} />
          <span className="min-w-0">{message}</span>
        </button>
      ))}
    </div>
  );
}
