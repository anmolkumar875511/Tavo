import { useToastStore } from '../../store/toastStore.js';

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex flex-col items-center gap-2 px-4"
    >
      {toasts.map((toast) => (
        <p
          key={toast.id}
          className="animate-toast-in rounded-full bg-ink px-4 py-2 text-sm text-white shadow-soft"
        >
          {toast.message}
        </p>
      ))}
    </div>
  );
}
