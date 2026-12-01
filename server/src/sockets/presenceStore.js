// Who is online, per trip. One person can have several tabs, so we track sockets and dedupe by user
export class PresenceStore {
  #rooms = new Map(); // tripId -> Map(socketId -> { id, name })

  join(tripId, socketId, user) {
    if (!this.#rooms.has(tripId)) this.#rooms.set(tripId, new Map());
    this.#rooms.get(tripId).set(socketId, { id: user.id, name: user.name });
  }

  leave(tripId, socketId) {
    const room = this.#rooms.get(tripId);
    if (!room?.delete(socketId)) return false;
    if (room.size === 0) this.#rooms.delete(tripId);
    return true;
  }

  // Returns the trips the socket was in, so each can be re-broadcast
  leaveAll(socketId) {
    return [...this.#rooms.keys()].filter((tripId) => this.leave(tripId, socketId));
  }

  clear(tripId) {
    this.#rooms.delete(tripId);
  }

  list(tripId) {
    const unique = new Map();
    for (const user of this.#rooms.get(tripId)?.values() ?? []) unique.set(user.id, user);
    return [...unique.values()].sort((a, b) => a.name.localeCompare(b.name));
  }
}

export const presence = new PresenceStore();
