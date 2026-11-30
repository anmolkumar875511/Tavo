import { create } from 'zustand';

export const useUiStore = create((set) => ({
  selectedDestinationId: null,
  selectDestination: (id) => set({ selectedDestinationId: id }),
}));
