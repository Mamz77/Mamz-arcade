// In-memory room store — swap for Redis in production
const rooms = new Map();

const GAMES = ["scribble", "uno", "mafia", "snake", "ludo"];

function createRoom(roomId, hostPlayer, game = "scribble", isPrivate = false) {
  const room = {
    id: roomId,
    game,
    status: "waiting", // waiting | playing | ended
    isPrivate,
    maxPlayers: 8,
    players: [hostPlayer],
    gameState: null,
    createdAt: Date.now(),
  };
  rooms.set(roomId, room);
  return room;
}

function getRoom(roomId) {
  return rooms.get(roomId) || null;
}

function updateRoom(roomId, updates) {
  const room = rooms.get(roomId);
  if (!room) return null;
  Object.assign(room, updates);
  rooms.set(roomId, room);
  return room;
}

function addPlayer(roomId, player) {
  const room = rooms.get(roomId);
  if (!room) return null;
  const exists = room.players.find((p) => p.id === player.id);
  if (!exists) room.players.push(player);
  else Object.assign(exists, player);
  rooms.set(roomId, room);
  return room;
}

function removePlayer(roomId, playerId) {
  const room = rooms.get(roomId);
  if (!room) return null;
  room.players = room.players.filter((p) => p.id !== playerId);
  rooms.set(roomId, room);
  return room;
}

function setHost(roomId, playerId) {
  const room = rooms.get(roomId);
  if (!room) return null;
  room.players.forEach((p) => { p.isHost = p.id === playerId; });
  rooms.set(roomId, room);
  return room;
}

function updatePlayer(roomId, playerId, updates) {
  const room = rooms.get(roomId);
  if (!room) return null;
  const player = room.players.find((p) => p.id === playerId);
  if (player) Object.assign(player, updates);
  rooms.set(roomId, room);
  return room;
}

function deleteRoom(roomId) {
  rooms.delete(roomId);
}

function getPublicRooms() {
  return Array.from(rooms.values())
    .filter((r) => !r.isPrivate)
    .map((r) => ({
      id: r.id,
      game: r.game,
      status: r.status,
      playerCount: r.players.length,
      maxPlayers: r.maxPlayers,
      createdAt: r.createdAt,
    }));
}

function getAllRooms() {
  return Array.from(rooms.values());
}

// Cleanup stale rooms older than 2h
setInterval(() => {
  const now = Date.now();
  for (const [id, room] of rooms.entries()) {
    if (now - room.createdAt > 2 * 60 * 60 * 1000) {
      rooms.delete(id);
      console.log(`[CLEANUP] Deleted stale room: ${id}`);
    }
  }
}, 30 * 60 * 1000);

module.exports = { createRoom, getRoom, updateRoom, addPlayer, removePlayer, setHost, updatePlayer, deleteRoom, getPublicRooms, getAllRooms, GAMES };
