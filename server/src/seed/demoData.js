import { DAY_MS, startOfUtcDay } from '../utils/dates.js';

export const DEMO_PASSWORD = 'tavo-demo-1';
export const DEMO_INVITE_CODE = 'DEMOTRIP';

export const DEMO_USERS = [
  { key: 'aarav', name: 'Aarav Mehta', email: 'aarav@tavo.demo', role: 'owner' },
  { key: 'meera', name: 'Meera Iyer', email: 'meera@tavo.demo', role: 'editor' },
  { key: 'kabir', name: 'Kabir Singh', email: 'kabir@tavo.demo', role: 'editor' },
  { key: 'isha', name: 'Isha Rao', email: 'isha@tavo.demo', role: 'viewer' },
];

const ALL = DEMO_USERS.map((u) => u.key);
const TRIP_DAYS = 8;
const STARTS_IN_DAYS = 14;

// Stops are booked in flight order on purpose, so "Optimize route" has real savings to show
const STOPS = [
  { key: 'delhi', name: 'Delhi, India', lat: 28.6139, lng: 77.209, from: 0, to: 1 },
  {
    key: 'udaipur',
    name: 'Udaipur, Rajasthan, India',
    lat: 24.5854,
    lng: 73.7125,
    from: 1,
    to: 3,
  },
  {
    key: 'jaipur',
    name: 'Jaipur, Rajasthan, India',
    lat: 26.9124,
    lng: 75.7873,
    from: 3,
    to: 5,
  },
  {
    key: 'jodhpur',
    name: 'Jodhpur, Rajasthan, India',
    lat: 26.2389,
    lng: 73.0243,
    from: 5,
    to: 7,
  },
];

// [stop, day, start, end, category, title, cost]
const PLAN = [
  ['delhi', 0, '10:00', '12:00', 'sightseeing', 'Humayun’s Tomb', 600],
  ['delhi', 0, '13:00', '14:30', 'food', 'Lunch at Karim’s', 1800],
  ['delhi', 0, '17:00', '18:30', 'leisure', 'Evening walk at India Gate', 0],
  ['delhi', 1, '09:00', '12:00', 'food', 'Chandni Chowk food walk', 1500],
  ['udaipur', 2, '10:00', '13:00', 'sightseeing', 'City Palace tour', 1200],
  ['udaipur', 2, '12:00', '14:00', 'food', 'Lunch with a lake view', 2200], // overlaps the palace tour on purpose
  ['udaipur', 2, '16:00', '18:00', 'sightseeing', 'Saheliyon ki Bari', 400],
  ['udaipur', 2, '18:30', '19:30', 'leisure', 'Sunset boat ride on Lake Pichola', 2400],
  ['jaipur', 3, '16:00', '19:00', 'sightseeing', 'Nahargarh Fort at sunset', 800],
  ['jaipur', 4, '09:00', '12:30', 'sightseeing', 'Amber Fort', 2000],
  ['jaipur', 4, '14:00', '16:00', 'sightseeing', 'Hawa Mahal and City Palace', 1400],
  ['jodhpur', 5, '17:00', '19:00', 'leisure', 'Clock Tower market stroll', 0],
  ['jodhpur', 6, '09:00', '12:00', 'sightseeing', 'Mehrangarh Fort', 1600],
  ['jodhpur', 6, '13:00', '14:30', 'food', 'Mirchi vada and kachori lunch', 600],
];

// [day, category, title, amount, paidBy, splitAmong (custom shares or null for everyone)]
const SPENDING = [
  [1, 'transport', 'Flights Delhi to Udaipur', 24800, 'aarav', null],
  [0, 'stay', 'Delhi hotel, 2 nights', 9600, 'meera', null],
  [1, 'stay', 'Lake view hotel, Udaipur', 15200, 'kabir', null],
  [3, 'stay', 'Haveli stay, Jaipur', 11200, 'aarav', null],
  [
    0,
    'food',
    'Dinner at Bukhara',
    3400,
    'isha',
    { aarav: 1200, meera: 1200, isha: 1000 },
  ],
  [2, 'activities', 'Lake Pichola boat ride', 2400, 'meera', null],
  [5, 'transport', 'Taxi Jaipur to Jodhpur', 6500, 'kabir', null],
  [6, 'food', 'Jodhpur street food', 2800, 'aarav', null],
];

// [stop, day, start, end, category, title, cost, proposedBy, yes votes, no votes]
// Open proposals for the demo. Meera's is one vote short of a majority, so Kabir's vote
// (or Aarav's approval) shows the whole flow. Isha is a viewer, so she never votes
const PROPOSALS = [
  [
    'jaipur',
    3,
    '19:30',
    '21:00',
    'food',
    'Rooftop dinner at Peacock Rooftop',
    1800,
    'meera',
    ['meera'],
    [],
  ],
  [
    'jodhpur',
    6,
    '14:30',
    '16:30',
    'leisure',
    'Zipline at Mehrangarh Fort',
    2500,
    'kabir',
    ['kabir', 'aarav'],
    ['meera'],
  ],
];

const isoDay = (start, offset) =>
  new Date(+start + offset * DAY_MS).toISOString().slice(0, 10);

export const BUDGET = 90000;

// Pure: returns plain data. `ids` maps each demo user key to its id.
// Dates are relative to `today`, so the demo trip always looks current.
export const buildDemoTrip = ({ ids, today = new Date() }) => {
  const start = new Date(+startOfUtcDay(today) + STARTS_IN_DAYS * DAY_MS);
  const day = (offset) => isoDay(start, offset);
  const at = (offset, time) => new Date(`${day(offset)}T${time}:00.000Z`);

  return {
    trip: {
      title: 'Rajasthan Royal Circuit',
      startDate: new Date(`${day(0)}T00:00:00.000Z`),
      endDate: new Date(`${day(TRIP_DAYS - 1)}T00:00:00.000Z`),
      budget: BUDGET,
      currency: 'INR',
      inviteCode: DEMO_INVITE_CODE,
      members: DEMO_USERS.map((u) => ({ userId: ids[u.key], role: u.role })),
    },
    destinations: STOPS.map(({ key, name, lat, lng, from, to }, order) => ({
      key,
      name,
      lat,
      lng,
      order,
      arrivalDate: at(from, '00:00'),
      departureDate: at(to, '00:00'),
    })),
    activities: PLAN.map(([stop, offset, from, to, category, title, cost], index) => ({
      stop,
      title,
      category,
      cost,
      start: at(offset, from),
      end: at(offset, to),
      order: index,
    })),
    // Kept apart from `activities`, so the conflict, route and budget demo is unchanged
    proposals: PROPOSALS.map(
      ([stop, offset, from, to, category, title, cost, proposer, yes, no], index) => ({
        stop,
        title,
        category,
        cost,
        start: at(offset, from),
        end: at(offset, to),
        order: 100 + index,
        status: 'proposed',
        proposedBy: ids[proposer],
        votes: [
          ...yes.map((key) => ({ userId: ids[key], value: 1 })),
          ...no.map((key) => ({ userId: ids[key], value: -1 })),
        ],
      }),
    ),
    expenses: SPENDING.map(([offset, category, title, amount, payer, custom]) => {
      const people = custom ? Object.keys(custom) : ALL;
      return {
        title,
        category,
        amount,
        date: at(offset, '00:00'),
        paidBy: ids[payer],
        splitAmong: people.map((key) => ({
          userId: ids[key],
          share: custom ? custom[key] : amount / people.length,
        })),
      };
    }),
  };
};
