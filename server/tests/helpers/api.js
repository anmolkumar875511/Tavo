import { mock } from 'node:test';
import jwt from 'jsonwebtoken';
import { User } from '../../src/models/User.js';

// Starts the real Express app on a free port. Call close() when the file is done.
export const startApi = async () => {
  const { default: app } = await import('../../src/app.js');
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}/api/v1`;

  const request = async (
    path,
    { method = 'GET', token, body, raw, headers = {} } = {},
  ) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...headers,
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
    });
    const text = await res.text();
    // JSON bodies are parsed. Anything else (for example a calendar file) comes back as text
    const isJson = res.headers.get('content-type')?.includes('json');
    return {
      status: res.status,
      headers: res.headers,
      body: text && isJson ? JSON.parse(text) : text || null,
    };
  };

  return { request, close: () => new Promise((resolve) => server.close(resolve)) };
};

// Makes the auth middleware accept this user, and returns a token for them
export const signInAs = (user) => {
  mock.method(User, 'findById', async (id) => (String(id) === user.id ? user : null));
  return jwt.sign({ sub: user.id }, process.env.JWT_SECRET);
};
