// Ludo Game — Coming Soon
const LudoGame = {
  start(io, roomId, room, roomManager) {
    io.to(roomId).emit('chat:message', {
      id: Date.now().toString(), type: 'system',
      text: 'Ludo is coming soon! Stay tuned 🚧', ts: Date.now()
    });
  },
};
module.exports = LudoGame;
