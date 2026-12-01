import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { getUserFromToken } from '../services/authService.js';
import { setIo } from './realtime.js';
import { registerTripHandlers } from './tripHandlers.js';

export const initSockets = (httpServer) => {
  const io = new Server(httpServer, { cors: { origin: env.clientUrls } });
  setIo(io);

  io.use(async (socket, next) => {
    try {
      const user = await getUserFromToken(socket.handshake.auth?.token ?? '');
      socket.data.user = { id: user.id, name: user.name };
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', registerTripHandlers);
  return io;
};
