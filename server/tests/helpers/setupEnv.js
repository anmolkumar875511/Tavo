// Import this first in every test file: config/env.js reads process.env once, when it loads.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ??= 'test-secret';
process.env.MONGO_URI ??= 'mongodb://localhost:27017/tavo-test';
process.env.CLIENT_URL ??= 'http://localhost:5173';
// No real weather calls in tests. Weather tests pass `enabled: true` themselves
process.env.WEATHER_ENABLED ??= 'false';
