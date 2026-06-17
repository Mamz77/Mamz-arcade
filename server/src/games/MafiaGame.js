// Mafia Game — Coming Soon
const MafiaGame = {
  start(io, roomId, room, roomManager) {
    io.to(roomId).emit('chat:message', {
      id: Date.now().toString(), type: 'system',
      text: 'Mafia is coming soon! Stay tuned 🚧', ts: Date.now()
    });
  },
};
module.exports = MafiaGame;
