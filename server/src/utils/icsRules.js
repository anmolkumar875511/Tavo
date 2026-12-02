import { addDays } from './dates.js';

// Builds an iCalendar (.ics) file. Pure functions: no database, no network.
// Itinerary times are "floating" (stored as UTC, shown as UTC), so events are written
// without a timezone. Calendars then show 9:00 as 9:00 wherever the traveler is.
const CRLF = '\r\n';
const HOUR_MS = 3_600_000;
const MAX_LINE_BYTES = 75;
const encoder = new TextEncoder();

export const escapeText = (value) =>
  String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');

// Lines may not pass 75 bytes. Longer ones continue on the next line, which starts with a space.
export const foldLine = (line) => {
  if (encoder.encode(line).length <= MAX_LINE_BYTES) return line;
  const parts = [];
  let current = '';
  let size = 0;
  let limit = MAX_LINE_BYTES;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > limit) {
      parts.push(current);
      current = '';
      size = 0;
      limit = MAX_LINE_BYTES - 1;
    }
    current += char;
    size += bytes;
  }
  parts.push(current);
  return parts.join(`${CRLF} `);
};

export const formatDateOnly = (value) =>
  new Date(value).toISOString().slice(0, 10).replace(/-/g, '');
export const formatFloating = (value) =>
  new Date(value).toISOString().replace(/[-:]/g, '').slice(0, 15);
export const formatUtc = (value) => `${formatFloating(value)}Z`;

export const calendarFileName = (title) => {
  const slug = String(title ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${slug || 'trip'}.ics`;
};

const titleCase = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : '');

const stayEvent = (destination, stamp) => [
  'BEGIN:VEVENT',
  `UID:stay-${destination.id}@tavo`,
  `DTSTAMP:${stamp}`,
  `DTSTART;VALUE=DATE:${formatDateOnly(destination.arrivalDate)}`,
  // An all-day event ends the day after its last day
  `DTEND;VALUE=DATE:${formatDateOnly(addDays(destination.departureDate, 1))}`,
  `SUMMARY:${escapeText(`Stay in ${destination.name}`)}`,
  `LOCATION:${escapeText(destination.name)}`,
  `GEO:${destination.lat};${destination.lng}`,
  'TRANSP:TRANSPARENT',
  'END:VEVENT',
];

const activityDescription = (activity, currency) => {
  const lines = [];
  if (activity.notes) lines.push(activity.notes);
  if (activity.cost > 0) lines.push(`Planned cost: ${activity.cost} ${currency}`);
  return lines.join('\n');
};

const activityEvent = (activity, { destination, detail, currency, stamp }) => {
  const start = new Date(activity.start);
  const end =
    activity.end && new Date(activity.end) > start
      ? activity.end
      : start.getTime() + HOUR_MS;
  const description = detail === 'full' ? activityDescription(activity, currency) : '';
  return [
    'BEGIN:VEVENT',
    `UID:activity-${activity.id}@tavo`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${formatFloating(start)}`,
    `DTEND:${formatFloating(end)}`,
    // A higher SEQUENCE tells calendar apps this is an update, not a new event
    `SEQUENCE:${Math.max(0, (activity.version ?? 1) - 1)}`,
    `SUMMARY:${escapeText(activity.title)}`,
    ...(destination ? [`LOCATION:${escapeText(destination.name)}`] : []),
    `CATEGORIES:${escapeText(titleCase(activity.category))}`,
    ...(description ? [`DESCRIPTION:${escapeText(description)}`] : []),
    'END:VEVENT',
  ];
};

// detail "full" is for trip members (notes and costs). "public" is for share links (neither).
export const buildCalendar = ({
  title,
  currency = 'INR',
  destinations,
  activities,
  detail = 'full',
  now = new Date(),
}) => {
  const stamp = formatUtc(now);
  const byId = new Map(destinations.map((d) => [d.id, d]));
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tavo//Trip Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(title)}`,
    ...destinations.flatMap((d) => stayEvent(d, stamp)),
    ...activities.flatMap((a) =>
      activityEvent(a, {
        destination: byId.get(a.destinationId),
        detail,
        currency,
        stamp,
      }),
    ),
    'END:VCALENDAR',
  ];
  return `${lines.map(foldLine).join(CRLF)}${CRLF}`;
};
