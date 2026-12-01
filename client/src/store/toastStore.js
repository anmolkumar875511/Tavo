import { create } from 'zustand';

const TTL_MS = { info: 3500, success: 3000, error: 6000 };
const MAX_VISIBLE = 3;
const timers = new Map();

export const useToastStore = create((set) => ({
  toasts: [],
  // Same message twice (e.g. a burst of drag-and-drop reorders) shows once and restarts its timer
  push: (message, tone = 'info') => {
    clearTimeout(timers.get(message));
    set((s) => ({
      toasts: [
        ...s.toasts.filter((t) => t.id !== message),
        { id: message, message, tone },
      ].slice(-MAX_VISIBLE),
    }));
    timers.set(
      message,
      setTimeout(() => useToastStore.getState().dismiss(message), TTL_MS[tone]),
    );
  },
  dismiss: (id) => {
    clearTimeout(timers.get(id));
    timers.delete(id);
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },
}));

// For code outside React (hooks, query cache handlers)
const show = (tone) => (message) => useToastStore.getState().push(message, tone);
export const toast = {
  info: show('info'),
  success: show('success'),
  error: show('error'),
};
