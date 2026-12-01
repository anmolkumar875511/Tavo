import { create } from 'zustand';

const TTL_MS = 3500;
const MAX_VISIBLE = 3;
const timers = new Map();

export const useToastStore = create((set) => ({
  toasts: [],
  // Same message twice (e.g. a burst of drag-and-drop reorders) shows once and restarts its timer
  push: (message) => {
    clearTimeout(timers.get(message));
    set((s) => ({
      toasts: [...s.toasts.filter((t) => t.id !== message), { id: message, message }].slice(-MAX_VISIBLE),
    }));
    timers.set(
      message,
      setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== message) })), TTL_MS),
    );
  },
}));
