export const DAY_MS = 86_400_000;

export const startOfUtcDay = (value) => {
  const date = new Date(value);
  date.setUTCHours(0, 0, 0, 0);
  return date;
};

export const addDays = (value, days) => new Date(new Date(value).getTime() + days * DAY_MS);

export const isSameUtcDay = (a, b) => startOfUtcDay(a).getTime() === startOfUtcDay(b).getTime();

export const isWithinRange = (value, from, to) => {
  const day = startOfUtcDay(value).getTime();
  return day >= startOfUtcDay(from).getTime() && day <= startOfUtcDay(to).getTime();
};
