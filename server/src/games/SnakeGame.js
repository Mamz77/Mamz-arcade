// Snake Game — Coming Soon
const SnakeGame = {
  start(io, roomId, room, roomManager) {
    io.to(roomId).emit('chat:message', {
      id: Date.now().toString(), type: 'system',
      text: 'Snake is coming soon! Stay tuned 🚧', ts: Date.now()
    });
  },
};
module.exports = SnakeGame;
