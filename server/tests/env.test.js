process.env.CLIENT_URL = 'https://tavo.vercel.app/, https://tavo-git-main.vercel.app';
await import('./helpers/setupEnv.js');
const { test } = await import('node:test');
const assert = (await import('node:assert/strict')).default;
const { env } = await import('../src/config/env.js');

test('CLIENT_URL can list several origins, trimmed and without trailing slashes', () => {
  assert.deepEqual(env.clientUrls, [
    'https://tavo.vercel.app',
    'https://tavo-git-main.vercel.app',
  ]);
});
