import '../helpers/setupEnv.js';
import { afterEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../../src/models/User.js';
import { getUserFromToken, login, register } from '../../src/services/authService.js';
import { fakeUser, query } from '../helpers/fakes.js';

afterEach(() => mock.restoreAll());

test('register stores a hash, never the password, and returns a working token', async () => {
  mock.method(User, 'exists', async () => null);
  let saved;
  mock.method(User, 'create', async (doc) => {
    saved = doc;
    return fakeUser({ name: doc.name, email: doc.email });
  });

  const { user, token } = await register({
    name: 'Ana',
    email: 'ana@example.com',
    password: 'secret-123',
  });

  assert.notEqual(saved.passwordHash, 'secret-123');
  assert.ok(await bcrypt.compare('secret-123', saved.passwordHash));
  assert.equal(jwt.verify(token, process.env.JWT_SECRET).sub, user.id);
});

test('register refuses an email that is already taken', async () => {
  mock.method(User, 'exists', async () => ({ _id: 1 }));
  await assert.rejects(
    register({ name: 'Ana', email: 'ana@example.com', password: 'secret-123' }),
    { statusCode: 409, details: { email: 'Already in use' } },
  );
});

test('login accepts the right password and rejects a wrong one with the same message', async () => {
  const passwordHash = await bcrypt.hash('secret-123', 4);
  const ana = fakeUser({ passwordHash });
  mock.method(User, 'findOne', () => query(ana));

  const ok = await login({ email: 'ana@example.com', password: 'secret-123' });
  assert.equal(ok.user, ana);
  await assert.rejects(login({ email: 'ana@example.com', password: 'nope-nope' }), {
    statusCode: 401,
    message: 'Invalid email or password',
  });

  mock.method(User, 'findOne', () => query(null));
  await assert.rejects(login({ email: 'ghost@example.com', password: 'secret-123' }), {
    statusCode: 401,
    message: 'Invalid email or password',
  });
});

test('getUserFromToken rejects garbage, expired tokens and deleted accounts', async () => {
  await assert.rejects(getUserFromToken('not-a-token'), { statusCode: 401 });

  const expired = jwt.sign({ sub: 'u1' }, process.env.JWT_SECRET, { expiresIn: -10 });
  await assert.rejects(getUserFromToken(expired), { statusCode: 401 });

  mock.method(User, 'findById', async () => null);
  const valid = jwt.sign({ sub: 'u1' }, process.env.JWT_SECRET);
  await assert.rejects(getUserFromToken(valid), { message: 'Account no longer exists' });

  const ana = fakeUser();
  mock.method(User, 'findById', async () => ana);
  assert.equal(await getUserFromToken(valid), ana);
});
