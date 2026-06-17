// ─── Scribble Game Engine ────────────────────────────────────────────────────
const WORDS = [
  "apple","banana","guitar","house","mountain","ocean","pizza","rocket","snake","tiger",
  "umbrella","violin","whale","xylophone","zebra","airplane","butterfly","castle","dragon",
  "elephant","flower","giraffe","helicopter","igloo","jellyfish","kangaroo","lighthouse",
  "mushroom","notebook","orange","penguin","queen","rainbow","strawberry","telescope",
  "unicorn","vampire","waterfall","yacht","zombie","bridge","camera","diamond","engine",
  "forest","galaxy","hammer","island","jungle","knight","lemon","mirror","noodle",
  "ostrich","parrot","quilt","robot","sandwich","tornado","universe","volcano","window",
];

const ROUND_TIME = 80; // seconds
const ROUNDS = 3;

const timers = new Map();

function getWords() {
  const shuffled = [...WORDS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 3);
}

function getMaskedWord(word) {
  return word.split("").map((c) => (c === " " ? " " : "_")).join("");
}

function start(io, roomId, roomManager) {
  const room = roomManager.getRoom(roomId);
  if (!room) return;

  const gameState = {
    round: 1,
    totalRounds: ROUNDS,
    currentDrawerIndex: 0,
    currentDrawer: room.players[0].id,
    word: null,
    maskedWord: null,
    wordChoices: null,
    timeLeft: ROUND_TIME,
    guessedPlayers: [],
    phase: "choosing", // choosing | drawing | roundEnd | gameEnd
  };

  roomManager.updateRoom(roomId, { gameState });
  io.to(roomId).emit("scribble:state", gameState);

  startWordChoice(io, roomId, roomManager);
}

function startWordChoice(io, roomId, roomManager) {
  const room = roomManager.getRoom(roomId);
  if (!room) return;

  const gs = room.gameState;
  gs.phase = "choosing";
  gs.word = null;
  gs.maskedWord = null;
  gs.guessedPlayers = [];
  gs.wordChoices = getWords();
  gs.timeLeft = 15;

  roomManager.updateRoom(roomId, { gameState: gs });

  // Send choices only to drawer
  io.to(gs.currentDrawer).emit("scribble:wordChoices", { words: gs.wordChoices });

  // Tell everyone else who is drawing
  const drawerName = room.players.find((p) => p.id === gs.currentDrawer)?.name || "Someone";
  io.to(roomId).emit("scribble:phase", { phase: "choosing", drawerName, round: gs.round, totalRounds: gs.totalRounds });
  io.to(roomId).emit("scribble:clear");

  // Auto-pick if no choice in 15s
  const timer = setTimeout(() => {
    const r = roomManager.getRoom(roomId);
    if (r?.gameState?.phase === "choosing") {
      chooseWord(io, roomId, gs.wordChoices[0], roomManager);
    }
  }, 15000);

  clearTimer(roomId);
  timers.set(roomId + ":choice", timer);
}

function chooseWord(io, roomId, word, roomManager) {
  clearTimeout(timers.get(roomId + ":choice"));

  const room = roomManager.getRoom(roomId);
  if (!room) return;

  const gs = room.gameState;
  gs.word = word;
  gs.maskedWord = getMaskedWord(word);
  gs.phase = "drawing";
  gs.timeLeft = ROUND_TIME;

  roomManager.updateRoom(roomId, { gameState: gs });

  // Drawer gets the real word
  io.to(gs.currentDrawer).emit("scribble:drawing", { word, masked: gs.maskedWord, timeLeft: ROUND_TIME });
  // Others get masked
  const otherSockets = Array.from(io.sockets.adapter.rooms.get(roomId) || []).filter((s) => s !== gs.currentDrawer);
  otherSockets.forEach((sid) => io.to(sid).emit("scribble:drawing", { word: null, masked: gs.maskedWord, timeLeft: ROUND_TIME }));

  io.to(roomId).emit("scribble:phase", { phase: "drawing" });

  startCountdown(io, roomId, roomManager);
}

function startCountdown(io, roomId, roomManager) {
  clearTimer(roomId);
  let timeLeft = ROUND_TIME;

  const interval = setInterval(() => {
    const room = roomManager.getRoom(roomId);
    if (!room || room.gameState?.phase !== "drawing") {
      clearInterval(interval);
      return;
    }

    timeLeft--;
    room.gameState.timeLeft = timeLeft;
    io.to(roomId).emit("scribble:timer", { timeLeft });

    // Hint: reveal one letter at 50% and another at 25%
    if (timeLeft === Math.floor(ROUND_TIME * 0.5) || timeLeft === Math.floor(ROUND_TIME * 0.25)) {
      revealHint(io, roomId, roomManager);
    }

    if (timeLeft <= 0) {
      clearInterval(interval);
      endRound(io, roomId, roomManager);
    }
  }, 1000);

  timers.set(roomId, interval);
}

function revealHint(io, roomId, roomManager) {
  const room = roomManager.getRoom(roomId);
  if (!room?.gameState?.word) return;
  const { word, maskedWord } = room.gameState;
  const masked = maskedWord.split("");
  const hiddenIndices = masked.map((c, i) => (c === "_" ? i : -1)).filter((i) => i !== -1);
  if (hiddenIndices.length === 0) return;
  const revealIdx = hiddenIndices[Math.floor(Math.random() * hiddenIndices.length)];
  masked[revealIdx] = word[revealIdx];
  room.gameState.maskedWord = masked.join("");
  roomManager.updateRoom(roomId, { gameState: room.gameState });

  // Send hint to non-guessers who aren't the drawer
  io.to(roomId).emit("scribble:hint", { masked: room.gameState.maskedWord });
}

function checkGuess(io, roomId, socket, player, text, roomManager) {
  const room = roomManager.getRoom(roomId);
  if (!room?.gameState) return;

  const gs = room.gameState;

  // Drawer can't guess
  if (player.id === gs.currentDrawer) {
    io.to(roomId).emit("chat:message", { type: "player", playerId: player.id, playerName: player.name, avatar: player.avatar, text, ts: Date.now() });
    return;
  }

  // Already guessed
  if (gs.guessedPlayers.includes(player.id)) {
    socket.emit("chat:message", { type: "player", playerId: player.id, playerName: player.name, avatar: player.avatar, text, ts: Date.now() });
    return;
  }

  const isCorrect = gs.word && text.toLowerCase().trim() === gs.word.toLowerCase();

  if (isCorrect) {
    gs.guessedPlayers.push(player.id);

    // Score based on time remaining
    const timeBonus = Math.floor((gs.timeLeft / ROUND_TIME) * 500);
    const baseScore = 100;
    const totalScore = baseScore + timeBonus;

    roomManager.updatePlayer(roomId, player.id, { score: (player.score || 0) + totalScore });
    // Drawer gets points too
    const drawerBonus = Math.floor(totalScore * 0.3);
    const drawer = room.players.find((p) => p.id === gs.currentDrawer);
    if (drawer) roomManager.updatePlayer(roomId, drawer.id, { score: (drawer.score || 0) + drawerBonus });

    const updatedRoom = roomManager.getRoom(roomId);
    io.to(roomId).emit("scribble:correctGuess", { playerId: player.id, playerName: player.name, score: totalScore });
    io.to(roomId).emit("room:updated", { room: updatedRoom });
    io.to(roomId).emit("chat:message", { type: "system", text: `✅ ${player.name} guessed the word!`, ts: Date.now() });

    // All non-drawers guessed?
    const nonDrawers = updatedRoom.players.filter((p) => p.id !== gs.currentDrawer);
    if (gs.guessedPlayers.length >= nonDrawers.length) {
      clearTimer(roomId);
      setTimeout(() => endRound(io, roomId, roomManager), 1500);
    }
  } else {
    // Close guess hint
    const similarity = getSimilarity(text.toLowerCase(), gs.word?.toLowerCase() || "");
    if (similarity > 0.6) socket.emit("chat:message", { type: "system", text: `🔥 So close, ${player.name}!`, ts: Date.now() });

    io.to(roomId).emit("chat:message", { type: "player", playerId: player.id, playerName: player.name, avatar: player.avatar, text, ts: Date.now() });
  }
}

function endRound(io, roomId, roomManager) {
  const room = roomManager.getRoom(roomId);
  if (!room?.gameState) return;

  const gs = room.gameState;
  gs.phase = "roundEnd";

  io.to(roomId).emit("scribble:roundEnd", {
    word: gs.word,
    players: room.players.map((p) => ({ id: p.id, name: p.name, score: p.score, avatar: p.avatar })),
    round: gs.round,
    totalRounds: gs.totalRounds,
  });

  // Next drawer
  gs.currentDrawerIndex = (gs.currentDrawerIndex + 1) % room.players.length;
  gs.currentDrawer = room.players[gs.currentDrawerIndex]?.id;

  // Next round?
  if (gs.currentDrawerIndex === 0) gs.round++;

  if (gs.round > gs.totalRounds) {
    setTimeout(() => endGame(io, roomId, roomManager), 5000);
  } else {
    roomManager.updateRoom(roomId, { gameState: gs });
    setTimeout(() => {
      io.to(roomId).emit("scribble:clear");
      startWordChoice(io, roomId, roomManager);
    }, 5000);
  }
}

function endGame(io, roomId, roomManager) {
  const room = roomManager.getRoom(roomId);
  if (!room) return;

  clearTimer(roomId);
  roomManager.updateRoom(roomId, { status: "waiting", gameState: null });

  const sorted = [...room.players].sort((a, b) => (b.score || 0) - (a.score || 0));
  io.to(roomId).emit("game:ended", { players: sorted });
  io.to(roomId).emit("room:updated", { room: roomManager.getRoom(roomId) });
}

// Socket event: word chosen by drawer
function onWordChosen(io, roomId, word, roomManager) {
  const room = roomManager.getRoom(roomId);
  if (!room?.gameState?.wordChoices?.includes(word)) return;
  chooseWord(io, roomId, word, roomManager);
}

function clearTimer(roomId) {
  const t = timers.get(roomId);
  if (t) { clearInterval(t); clearTimeout(t); timers.delete(roomId); }
}

function getSimilarity(a, b) {
  if (!a || !b) return 0;
  const longer = a.length > b.length ? a : b;
  const shorter = a.length > b.length ? b : a;
  if (longer.length === 0) return 1;
  const editDist = editDistance(longer, shorter);
  return (longer.length - editDist) / longer.length;
}

function editDistance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
  return dp[a.length][b.length];
}

module.exports = { start, checkGuess, onWordChosen };
