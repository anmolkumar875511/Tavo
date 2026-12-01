import '../helpers/setupEnv.js';
import { after, afterEach, before, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { User } from '../../src/models/User.js';
import { startApi, signInAs } from '../helpers/api.js';
import { fakeUser, query } from '../helpers/fakes.js';

let api;
before(async () => {
  api = await startApi();
});
after(() => api.close());
afterEach(() => mock.restoreAll());

test('register checks every field and says which ones are wrong', async () => {
  const res = await api.request('/auth/register', {
    method: 'POST',
    body: { name: 'A', email: 'not-an-email', password: 'short' },
  });
  assert.equal(res.status, 400);
  assert.deepEqual(Object.keys(res.body.details).sort(), ['email', 'name', 'password']);
});

test('register creates the account and never returns the password hash', async () => {
  mock.method(User, 'exists', async () => null);
  mock.method(User, 'create', async (doc) =>
    fakeUser({ name: doc.name, email: doc.email, passwordHash: doc.passwordHash }),
  );

  const res = await api.request('/auth/register', {
    method: 'POST',
    body: { name: 'Ana', email: 'ANA@Example.com ', password: 'secret-123' },
  });

  assert.equal(res.status, 201);
  assert.equal(res.body.user.email, 'ana@example.com');
  assert.ok(res.body.token);
  assert.equal(JSON.stringify(res.body).includes('passwordHash'), false);
});

test('registering an email twice is a 409', async () => {
  mock.method(User, 'exists', async () => ({ _id: 1 }));
  const res = await api.request('/auth/register', {
    method: 'POST',
    body: { name: 'Ana', email: 'ana@example.com', password: 'secret-123' },
  });
  assert.equal(res.status, 409);
});

test('login works with the right password and gives the same 401 for any failure', async () => {
  const passwordHash = await bcrypt.hash('secret-123', 4);
  mock.method(User, 'findOne', () => query(fakeUser({ passwordHash })));

  const ok = await api.request('/auth/login', {
    method: 'POST',
    body: { email: 'ana@example.com', password: 'secret-123' },
  });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);

  const wrong = await api.request('/auth/login', {
    method: 'POST',
    body: { email: 'ana@example.com', password: 'wrong-wrong' },
  });
  mock.method(User, 'findOne', () => query(null));
  const unknown = await api.request('/auth/login', {
    method: 'POST',
    body: { email: 'who@example.com', password: 'secret-123' },
  });

  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(wrong.body.message, unknown.body.message);
});

test('protected routes need a valid token', async () => {
  assert.equal((await api.request('/trips')).status, 401);
  assert.equal((await api.request('/trips', { token: 'garbage' })).status, 401);
  assert.equal((await api.request('/auth/me')).status, 401);
});

test('me returns the signed-in user', async () => {
  const ana = fakeUser();
  const token = signInAs(ana);
  const res = await api.request('/auth/me', { token });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.id, ana.id);
});
