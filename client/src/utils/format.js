// Trip dates are stored as UTC midnight, so format in UTC to avoid off-by-one days
const dateFormat = (options) => new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', ...options });

export const formatDate = (value) =>
  dateFormat({ day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value));

export const formatDateRange = (start, end) => {
  const sameYear = new Date(start).getUTCFullYear() === new Date(end).getUTCFullYear();
  const short = dateFormat({ day: 'numeric', month: 'short' });
  const from = sameYear ? short.format(new Date(start)) : formatDate(start);
  return `${from} – ${formatDate(end)}`;
};

export const toDateInput = (value) => new Date(value).toISOString().slice(0, 10);

export const tripDays = (start, end) =>
  Math.round((new Date(end) - new Date(start)) / 86_400_000) + 1;

export const formatCurrency = (amount, currency = 'INR') => {
  const digits = Number.isInteger(amount) ? 0 : 2;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(amount);
};

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

export const formatRelative = (value, now = Date.now()) => {
  const seconds = Math.round((new Date(value).getTime() - now) / 1000);
  if (Math.abs(seconds) < 45) return 'just now';
  const steps = [
    ['minute', 60],
    ['hour', 3600],
    ['day', 86400],
  ];
  let unit = 'minute';
  let size = 60;
  for (const [name, span] of steps) {
    if (Math.abs(seconds) >= span) [unit, size] = [name, span];
  }
  return relative.format(Math.round(seconds / size), unit);
};

export const formatDuration = (minutes) => {
  const rounded = Math.round(minutes);
  const hours = Math.floor(rounded / 60);
  const rest = rounded % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
};
