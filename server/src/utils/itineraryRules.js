import { addDays, isWithinRange, startOfUtcDay } from './dates.js';

export const DEFAULT_STAY_DAYS = 2;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

// Next destination starts where the last one ended and stays two days (within the trip)
export const defaultStayDates = ({ lastDeparture, tripStart, tripEnd }) => {
  const start = +startOfUtcDay(tripStart);
  const end = +startOfUtcDay(tripEnd);
  const arrival = clamp(+startOfUtcDay(lastDeparture ?? tripStart), start, end);
  const departure = Math.min(+addDays(arrival, DEFAULT_STAY_DAYS), end);
  return { arrivalDate: new Date(arrival), departureDate: new Date(departure) };
};

export const stayErrors = ({ arrivalDate, departureDate }, { startDate, endDate }) => {
  const errors = {};
  if (!isWithinRange(arrivalDate, startDate, endDate)) {
    errors.arrivalDate = 'Must fall within the trip dates';
  }
  if (!isWithinRange(departureDate, startDate, endDate)) {
    errors.departureDate = 'Must fall within the trip dates';
  } else if (startOfUtcDay(departureDate) < startOfUtcDay(arrivalDate)) {
    errors.departureDate = 'Must be on or after arrival';
  }
  return errors;
};

export const activityErrors = ({ start, end }, { startDate, endDate }) => {
  const errors = {};
  if (!isWithinRange(start, startDate, endDate)) errors.start = 'Must fall within the trip dates';
  if (end && new Date(end) <= new Date(start)) errors.end = 'Must be after the start time';
  return errors;
};

// A reorder request must name every item exactly once
export const sameIdSet = (given, expected) => {
  const set = new Set(given.map(String));
  return (
    set.size === given.length &&
    given.length === expected.length &&
    expected.every((id) => set.has(String(id)))
  );
};
