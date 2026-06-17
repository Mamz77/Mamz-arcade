const { v4: uuidv4 } = require('uuid');

const WORDS = [
  'apple','banana','guitar','ocean','rocket','pizza','castle','dragon',
  'umbrella','volcano','lighthouse','penguin','cactus','rainbow','tornado',
  'submarine','library','dinosaur','astronaut','butterfly','waterfall',
  'skateboard','telescope','jellyfish','parachute','saxophone','treehouse',
  'robot','wizard','pirate','mermaid','phoenix','ninja','spaceship','hamster',
];

const ROUND_TIME = 80; // seconds
const ROUNDS = 3;

function systemMsg(text) {
  return { id: uuidv4(), type: 'system', text, ts: Date.now() };
}

function maskWord(word) {
  return word.replace(/[a-z]/gi, '_');
}

const ScribbleGame = {
  timers: new Map(),

  start(io, roomId, room, roomManager) {
    const players = [...room.players];
    const state = {
      round: 1,
      totalRounds: ROUNDS,
      drawerIndex: 0,
      currentDrawer: players[0].id,
      word: null,
      guessedPlayers: [],
      timeLeft: ROUND_TIME,
      phase: 'choosing', // choosing | drawing | roundEnd | gameEnd
    };
    roomManager.setGameState(roomId, state);
    this.startRound(io, roomId, roomManager);
  },

  startRound(io, roomId, roomManager) {
    const room = roomManager.getRoom(roomId);
    if (!room) return;
    const state = room.gameState;
    if (!state) return;

    const word = WORDS[Math.floor(Math.random() * WORDS.length)];
    state.word = word;
    state.guessedPlayers = [];
    state.phase = 'drawing';
    state.timeLeft = ROUND_TIME;

    const drawer = room.players[state.drawerIndex % room.players.length];
    state.currentDrawer = drawer.id;

    io.to(roomId).emit('scribble:round_start', {
      round: state.round,
      totalRounds: state.totalRounds,
      drawerId: drawer.id,
      drawerName: drawer.name,
      wordLength: word.length,
      maskedWord: maskWord(word),
      timeLeft: ROUND_TIME,
    });

    // Send the real word only to the drawer
    io.to(drawer.id).emit('scribble:your_word', { word });
    io.to(roomId).emit('chat:message', systemMsg(`${drawer.name} is drawing now! 🎨`));

    this.clearTimer(roomId);
    const timer = setInterval(() => {
      const r = roomManager.getRoom(roomId);
      if (!r || !r.gameState) { clearInterval(timer); return; }
      r.gameState.timeLeft--;
      io.to(roomId).emit('scribble:tick', { timeLeft: r.gameState.timeLeft });
      if (r.gameState.timeLeft <= 0) {
        clearInterval(timer);
        this.endRound(io, roomId, roomManager);
      }
    }, 1000);
    this.timers.set(roomId, timer);
  },

  handleGuess(io, roomId, playerId, playerName, guess, roomManager) {
    const room = roomManager.getRoom(roomId);
    if (!room?.gameState) return;
    const state = room.gameState;
    if (state.phase !== 'drawing') return;
    if (playerId === state.currentDrawer) return;
    if (state.guessedPlayers.includes(playerId)) return;

    const correct = guess.toLowerCase().trim() === state.word.toLowerCase();

    if (correct) {
      state.guessedPlayers.push(playerId);
      const pointsEarned = Math.ceil((state.timeLeft / ROUND_TIME) * 100) + 50;
      roomManager.updateScore(roomId, playerId, pointsEarned);
      roomManager.updateScore(roomId, state.currentDrawer, 30);

      const updatedRoom = roomManager.getRoom(roomId);
      io.to(roomId).emit('scribble:correct_guess', {
        playerId,
        playerName,
        players: updatedRoom.players,
      });
      io.to(roomId).emit('chat:message', systemMsg(`${playerName} guessed it! 🎉 (+${pointsEarned} pts)`));

      // All non-drawers guessed → end round early
      const nonDrawers = room.players.filter((p) => p.id !== state.currentDrawer);
      if (state.guessedPlayers.length >= nonDrawers.length) {
        this.clearTimer(roomId);
        setTimeout(() => this.endRound(io, roomId, roomManager), 1500);
      }
    } else {
      // Broadcast guess as chat (don't reveal wrong guesses too obviously)
      io.to(roomId).emit('chat:message', {
        id: uuidv4(), type: 'guess', sender: playerName,
        senderId: playerId, text: guess, ts: Date.now(),
      });
    }
  },

  endRound(io, roomId, roomManager) {
    const room = roomManager.getRoom(roomId);
    if (!room?.gameState) return;
    const state = room.gameState;
    state.phase = 'roundEnd';

    io.to(roomId).emit('scribble:round_end', {
      word: state.word,
      players: room.players,
    });
    io.to(roomId).emit('chat:message', systemMsg(`The word was: "${state.word}" 🔤`));

    state.drawerIndex++;

    // Check if full round done (all players drew once)
    const allDrew = state.drawerIndex % room.players.length === 0;
    if (allDrew) state.round++;

    if (state.round > state.totalRounds) {
      setTimeout(() => this.endGame(io, roomId, roomManager), 3000);
    } else {
      setTimeout(() => this.startRound(io, roomId, roomManager), 4000);
    }
  },

  endGame(io, roomId, roomManager) {
    const room = roomManager.getRoom(roomId);
    if (!room) return;
    this.clearTimer(roomId);
    roomManager.setStatus(roomId, 'ended');
    const sorted = [...room.players].sort((a, b) => b.score - a.score);
    io.to(roomId).emit('scribble:game_end', { players: sorted });
    io.to(roomId).emit('chat:message', systemMsg(`Game over! 🏆 Winner: ${sorted[0]?.name}`));
    roomManager.setGameState(roomId, null);
  },

  clearTimer(roomId) {
    if (this.timers.has(roomId)) {
      clearInterval(this.timers.get(roomId));
      this.timers.delete(roomId);
    }
  },
};

module.exports = ScribbleGame;
