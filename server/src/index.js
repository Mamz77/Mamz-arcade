const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const RoomManager = require('./utils/RoomManager');
const ScribbleGame = require('./games/ScribbleGame');

const app = express();
app.use(cors());
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || '*',
    methods: ['GET', 'POST'],
  },
});

const roomManager = new RoomManager();

// REST endpoints
app.get('/health', (req, res) => res.json({ status: 'ok', creator: 'Mamz' }));
app.get('/rooms', (req, res) => res.json(roomManager.getPublicRooms()));

// Socket.IO
io.on('connection', (socket) => {
  console.log(`[+] Connected: ${socket.id}`);

  // ─── LOBBY ───────────────────────────────────────────────
  socket.on('room:create', ({ playerName, gameType = 'scribble', isPrivate = false }) => {
    const roomId = uuidv4().slice(0, 6).toUpperCase();
    const player = { id: socket.id, name: playerName, score: 0, isHost: true, avatar: randomAvatar() };
    const room = roomManager.createRoom(roomId, player, gameType, isPrivate);
    socket.join(roomId);
    socket.emit('room:created', { room, player });
    io.emit('lobby:updated', roomManager.getPublicRooms());
    console.log(`Room ${roomId} created by ${playerName}`);
  });

  socket.on('room:join', ({ roomId, playerName }) => {
    const room = roomManager.getRoom(roomId);
    if (!room) return socket.emit('error', { message: 'Room not found' });
    if (room.status === 'playing') return socket.emit('error', { message: 'Game already started' });
    if (room.players.length >= 8) return socket.emit('error', { message: 'Room is full' });

    const player = { id: socket.id, name: playerName, score: 0, isHost: false, avatar: randomAvatar() };
    roomManager.addPlayer(roomId, player);
    socket.join(roomId);

    socket.emit('room:joined', { room: roomManager.getRoom(roomId), player });
    socket.to(roomId).emit('room:player_joined', { player, room: roomManager.getRoom(roomId) });
    io.to(roomId).emit('chat:message', systemMsg(`${playerName} joined the room 🎮`));
    io.emit('lobby:updated', roomManager.getPublicRooms());
  });

  socket.on('room:leave', () => handleLeave(socket));

  socket.on('room:get', ({ roomId }) => {
    const room = roomManager.getRoom(roomId);
    socket.emit('room:data', room || null);
  });

  socket.on('lobby:get_rooms', () => {
    socket.emit('lobby:rooms', roomManager.getPublicRooms());
  });

  // ─── CHAT ────────────────────────────────────────────────
  socket.on('chat:send', ({ roomId, message, playerName }) => {
    if (!message.trim()) return;
    const msg = {
      id: uuidv4(),
      type: 'player',
      sender: playerName,
      senderId: socket.id,
      text: message.slice(0, 300),
      ts: Date.now(),
    };
    io.to(roomId).emit('chat:message', msg);
  });

  // ─── GAME CONTROLS ───────────────────────────────────────
  socket.on('game:switch', ({ roomId, gameType }) => {
    const room = roomManager.getRoom(roomId);
    if (!room) return;
    const player = room.players.find((p) => p.id === socket.id);
    if (!player?.isHost) return socket.emit('error', { message: 'Only host can switch games' });
    roomManager.setGame(roomId, gameType);
    io.to(roomId).emit('game:switched', { gameType });
    io.to(roomId).emit('chat:message', systemMsg(`Game switched to ${gameType} 🎲`));
  });

  socket.on('game:start', ({ roomId }) => {
    const room = roomManager.getRoom(roomId);
    if (!room) return;
    const player = room.players.find((p) => p.id === socket.id);
    if (!player?.isHost) return socket.emit('error', { message: 'Only host can start the game' });
    if (room.players.length < 2) return socket.emit('error', { message: 'Need at least 2 players' });

    roomManager.setStatus(roomId, 'playing');
    io.to(roomId).emit('game:started', { gameType: room.gameType });
    io.emit('lobby:updated', roomManager.getPublicRooms());

    if (room.gameType === 'scribble') {
      ScribbleGame.start(io, roomId, room, roomManager);
    }
  });

  // ─── SCRIBBLE EVENTS ─────────────────────────────────────
  socket.on('scribble:draw', ({ roomId, drawData }) => {
    socket.to(roomId).emit('scribble:draw', drawData);
  });

  socket.on('scribble:clear', ({ roomId }) => {
    const room = roomManager.getRoom(roomId);
    if (!room?.gameState) return;
    if (room.gameState.currentDrawer === socket.id) {
      io.to(roomId).emit('scribble:clear');
    }
  });

  socket.on('scribble:guess', ({ roomId, guess, playerName }) => {
    ScribbleGame.handleGuess(io, roomId, socket.id, playerName, guess, roomManager);
  });

  // ─── DISCONNECT ──────────────────────────────────────────
  socket.on('disconnect', () => {
    console.log(`[-] Disconnected: ${socket.id}`);
    handleLeave(socket);
  });

  function handleLeave(socket) {
    const roomId = roomManager.findPlayerRoom(socket.id);
    if (!roomId) return;
    const room = roomManager.getRoom(roomId);
    if (!room) return;

    const leaving = room.players.find((p) => p.id === socket.id);
    roomManager.removePlayer(roomId, socket.id);
    socket.leave(roomId);

    const updatedRoom = roomManager.getRoom(roomId);
    if (!updatedRoom) {
      io.emit('lobby:updated', roomManager.getPublicRooms());
      return;
    }

    if (leaving?.isHost && updatedRoom.players.length > 0) {
      updatedRoom.players[0].isHost = true;
      io.to(roomId).emit('room:new_host', { playerId: updatedRoom.players[0].id });
    }

    io.to(roomId).emit('room:player_left', { playerId: socket.id, room: updatedRoom });
    if (leaving) io.to(roomId).emit('chat:message', systemMsg(`${leaving.name} left the room`));
    io.emit('lobby:updated', roomManager.getPublicRooms());
  }
});

function systemMsg(text) {
  return { id: uuidv4(), type: 'system', text, ts: Date.now() };
}

function randomAvatar() {
  const avatars = ['🦊', '🐼', '🦁', '🐸', '🤖', '👾', '🦄', '🐉', '🎭', '🦋'];
  return avatars[Math.floor(Math.random() * avatars.length)];
}

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`🎮 Mamz Arcade Server running on port ${PORT}`);
  console.log(`   Creator: Mamz | t.me/Mamad_shirali`);
});
