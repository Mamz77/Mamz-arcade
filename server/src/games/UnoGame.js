// Uno Game — Coming Soon
const UnoGame = {
  start(io, roomId, room, roomManager) {
    io.to(roomId).emit('chat:message', {
      id: Date.now().toString(), type: 'system',
      text: 'Uno is coming soon! Stay tuned 🚧', ts: Date.now()
    });
  },
};
module.exports = UnoGame;
