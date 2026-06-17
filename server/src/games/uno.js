// UNO Game — Stub (structure ready for implementation)
// Full implementation would include:
// - Deck generation & shuffling
// - Hand dealing
// - Turn management
// - Card play validation (color/number/action matching)
// - Special cards: Skip, Reverse, Draw2, Wild, Wild+4
// - UNO call mechanic
// - Score calculation

function start(io, roomId, roomManager) {
  const room = roomManager.getRoom(roomId);
  if (!room) return;

  io.to(roomId).emit("game:stubNotice", {
    game: "uno",
    message: "UNO is coming soon! The architecture is ready.",
  });
}

module.exports = { start };
