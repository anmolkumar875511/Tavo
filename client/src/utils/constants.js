export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'AED'];
export const ROLE_LABELS = { owner: 'Owner', editor: 'Editor', viewer: 'Viewer' };
export const ROLE_TONES = { owner: 'accent', editor: 'neutral', viewer: 'neutral' };

export const ACTIVITY_CATEGORIES = [
  { value: 'sightseeing', label: 'Sightseeing' },
  { value: 'food', label: 'Food' },
  { value: 'stay', label: 'Stay' },
  { value: 'transport', label: 'Transport' },
  { value: 'leisure', label: 'Leisure' },
  { value: 'other', label: 'Other' },
];
export const CATEGORY_LABELS = Object.fromEntries(
  ACTIVITY_CATEGORIES.map(({ value, label }) => [value, label]),
);

export const EXPENSE_CATEGORIES = [
  { value: 'stay', label: 'Stay' },
  { value: 'food', label: 'Food' },
  { value: 'transport', label: 'Transport' },
  { value: 'activities', label: 'Activities' },
  { value: 'other', label: 'Other' },
];
export const EXPENSE_CATEGORY_LABELS = Object.fromEntries(
  EXPENSE_CATEGORIES.map(({ value, label }) => [value, label]),
);
