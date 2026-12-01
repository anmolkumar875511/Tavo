import '../helpers/setupEnv.js';
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { startApi } from '../helpers/api.js';

let api;
before(async () => {
  api = await startApi();
});
after(() => api.close());

test('health check answers without a login', async () => {
  const res = await api.request('/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { status: 'ok' });
});

test('security headers are on', async () => {
  const res = await api.request('/health');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-powered-by'), null);
});

test('unknown routes return a JSON 404', async () => {
  const res = await api.request('/nope');
  assert.equal(res.status, 404);
  assert.match(res.body.message, /Route not found/);
});

test('broken JSON is a 400, not a crash', async () => {
  const res = await api.request('/auth/login', { method: 'POST', raw: '{"email": ' });
  assert.equal(res.status, 400);
});

test('CORS allows the configured client origin and nobody else', async () => {
  const allowed = await api.request('/health', {
    headers: { Origin: 'http://localhost:5173' },
  });
  assert.equal(
    allowed.headers.get('access-control-allow-origin'),
    'http://localhost:5173',
  );

  const stranger = await api.request('/health', {
    headers: { Origin: 'https://evil.example' },
  });
  assert.equal(stranger.headers.get('access-control-allow-origin'), null);
});
