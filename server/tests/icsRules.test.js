import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCalendar,
  calendarFileName,
  escapeText,
  foldLine,
  formatFloating,
} from '../src/utils/icsRules.js';

const NOW = new Date('2026-11-30T10:00:00Z');
const stay = {
  id: 'd1',
  name: 'Jaipur',
  lat: 26.9,
  lng: 75.8,
  arrivalDate: new Date('2026-12-01T00:00:00Z'),
  departureDate: new Date('2026-12-03T00:00:00Z'),
};
const activity = (overrides = {}) => ({
  id: 'a1',
  destinationId: 'd1',
  title: 'Amber Fort',
  category: 'sightseeing',
  start: new Date('2026-12-02T09:30:00Z'),
  end: new Date('2026-12-02T11:00:00Z'),
  cost: 500,
  notes: 'Bring water, a hat',
  version: 3,
  ...overrides,
});
const build = (options = {}) =>
  buildCalendar({
    title: 'Rajasthan, Round 1',
    currency: 'INR',
    destinations: [stay],
    activities: [activity()],
    now: NOW,
    ...options,
  });

test('escapeText protects commas, semicolons, backslashes and new lines', () => {
  assert.equal(escapeText('a, b; c\\d\nline'), 'a\\, b\\; c\\\\d\\nline');
  assert.equal(escapeText(undefined), '');
});

test('foldLine keeps every line within 75 bytes and loses nothing', () => {
  const long = `SUMMARY:${'नमस्ते '.repeat(30)}end`;
  const folded = foldLine(long);
  const lines = folded.split('\r\n');

  assert.ok(lines.length > 1);
  for (const line of lines) assert.ok(new TextEncoder().encode(line).length <= 75);
  assert.equal(folded.replace(/\r\n /g, ''), long);
  assert.equal(foldLine('SUMMARY:short'), 'SUMMARY:short');
});

test('floating times have no timezone, and the stamp is UTC', () => {
  assert.equal(formatFloating('2026-12-02T09:30:00Z'), '20261202T093000');
  const ics = build();
  assert.ok(ics.includes('DTSTART:20261202T093000\r\n'));
  assert.ok(ics.includes('DTEND:20261202T110000\r\n'));
  assert.ok(ics.includes('DTSTAMP:20261130T100000Z\r\n'));
});

test('a stay is an all-day event that ends the day after the last day', () => {
  const ics = build();
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20261201\r\n'));
  assert.ok(ics.includes('DTEND;VALUE=DATE:20261204\r\n'));
  assert.ok(ics.includes('SUMMARY:Stay in Jaipur'));
  assert.ok(ics.includes('TRANSP:TRANSPARENT'));
});

test('an activity without an end lasts one hour', () => {
  const ics = build({ activities: [activity({ end: null })] });
  assert.ok(ics.includes('DTEND:20261202T103000\r\n'));
});

test('events keep a stable id, and edits raise the sequence', () => {
  const ics = build();
  assert.ok(ics.includes('UID:activity-a1@tavo'));
  assert.ok(ics.includes('UID:stay-d1@tavo'));
  assert.ok(ics.includes('SEQUENCE:2\r\n'));
});

test('full detail adds notes and cost, public detail hides both', () => {
  const full = build({ detail: 'full' }).replace(/\r\n /g, '');
  assert.ok(full.includes('DESCRIPTION:Bring water\\, a hat\\nPlanned cost: 500 INR'));

  const open = build({ detail: 'public' });
  assert.equal(open.includes('DESCRIPTION'), false);
  assert.equal(open.includes('500'), false);
  assert.equal(open.includes('Bring water'), false);
});

test('the file is a valid wrapper with CRLF line endings', () => {
  const ics = build();
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.equal(ics.includes('\n') && !ics.replace(/\r\n/g, '').includes('\n'), true);
  assert.ok(ics.includes('X-WR-CALNAME:Rajasthan\\, Round 1'));
});

test('calendarFileName makes a safe file name', () => {
  assert.equal(
    calendarFileName('Rajasthan Royal Circuit!'),
    'rajasthan-royal-circuit.ics',
  );
  assert.equal(calendarFileName('***'), 'trip.ics');
});
