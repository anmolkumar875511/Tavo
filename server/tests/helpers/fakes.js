import mongoose from 'mongoose';

export const oid = () => new mongoose.Types.ObjectId();

// Stands in for a Mongoose query: chainable helpers, and awaiting it gives the value
export const query = (value) => {
  const q = {
    populate: () => q,
    sort: () => q,
    select: () => q,
    then: (resolve, reject) => Promise.resolve(value).then(resolve, reject),
  };
  return q;
};

export const fakeUser = (overrides = {}) => {
  const _id = oid();
  return { _id, id: String(_id), name: 'Ana', email: 'ana@example.com', ...overrides };
};

// A trip shaped like a populated Mongoose document
export const fakeTrip = ({ members, ...overrides } = {}) => {
  const _id = oid();
  const list = members ?? [{ user: fakeUser(), role: 'owner' }];
  const trip = {
    _id,
    id: String(_id),
    title: 'Goa',
    startDate: new Date('2026-12-01T00:00:00Z'),
    endDate: new Date('2026-12-05T00:00:00Z'),
    budget: 10000,
    currency: 'INR',
    inviteCode: 'ABCD2345',
    version: 1,
    members: list.map(({ user, role }) => ({ userId: user, role })),
    lastEditedBy: null,
    saved: 0,
    deleted: false,
    async save() {
      trip.saved += 1;
      return trip;
    },
    async deleteOne() {
      trip.deleted = true;
    },
    ...overrides,
  };
  return trip;
};

// fetch replacement that answers by URL and records every call
export const fakeFetch = (routes) => {
  const calls = [];
  const impl = async (url, options) => {
    const href = String(url);
    calls.push({ href, options });
    const route = routes.find((r) => href.includes(r.match));
    if (!route) throw new Error(`Unexpected request: ${href}`);
    if (route.fail) throw new Error('network down');
    const status = route.status ?? 200;
    return { ok: status < 400, status, json: async () => route.body };
  };
  return { impl, calls };
};
