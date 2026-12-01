import http from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { initSockets } from './sockets/index.js';
import { logger } from './utils/logger.js';

const start = async () => {
  await connectDB();
  const server = http.createServer(app);
  const io = initSockets(server);

  server.listen(env.port, () => logger.info(`Tavo API on http://localhost:${env.port}`));

  const shutdown = (signal) => {
    logger.info(`${signal} received, shutting down`);
    io.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

start().catch((err) => {
  logger.error('Failed to start server', err);
  process.exit(1);
});
