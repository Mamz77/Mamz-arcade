'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSocketRoom } from '@/hooks/useSocket';
import { getSocket } from '@/lib/socket';

const GAMES = [
  { id: 'scribble', name: 'Scribble', icon: '🎨', desc: 'Draw & Guess', color: 'neon', available: true },
  { id: 'uno',      name: 'UNO',      icon: '🃏', desc: 'Card Battle',  color: 'pink', available: false },
  { id: 'mafia',    name: 'Mafia',    icon: '🕵️', desc: 'Social Deduction', color: 'cyan', available: false },
  { id: 'snake',    name: 'Snake Battle', icon: '🐍', desc: 'Arcade Race', color: 'yellow', available: false },
  { id: 'ludo',     name: 'Ludo Mini',icon: '🎲', desc: 'Board Game',   color: 'green', available: false },
];

export default function Home() {
  const socket = useSocketRoom();
  const [tab, setTab] = useState<'home' | 'join' | 'create'>('home');
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [selectedGame, setSelectedGame] = useState('scribble');
  const [publicRooms, setPublicRooms] = useState<any[]>([]);
  const [showAbout, setShowAbout] = useState(false);

  useEffect(() => {
    socket.emit('lobby:get_rooms');
    socket.on('lobby:rooms', setPublicRooms);
    socket.on('lobby:updated', setPublicRooms);
    return () => { socket.off('lobby:rooms'); socket.off('lobby:updated'); };
  }, []);

  const handleCreate = () => {
    if (!name.trim()) return alert('Enter your name!');
    socket.emit('room:create', { playerName: name.trim(), gameType: selectedGame });
  };

  const handleJoin = (id?: string) => {
    if (!name.trim()) return alert('Enter your name!');
    const code = (id || roomCode).trim().toUpperCase();
    if (!code) return alert('Enter room code!');
    socket.emit('room:join', { roomId: code, playerName: name.trim() });
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-arcade-border">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🕹️</span>
          <span className="font-display text-xl font-bold text-neon">MAMZ ARCADE</span>
        </div>
        <button onClick={() => setShowAbout(true)} className="btn-outline text-xs px-4 py-2">
          About
        </button>
      </header>

      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-10"
        >
          <motion.div
            animate={{ rotate: [0, -5, 5, -5, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
            className="text-7xl mb-4 inline-block"
          >
            🕹️
          </motion.div>
          <h1 className="font-display text-5xl md:text-7xl font-black mb-3">
            <span className="text-neon">MAMZ</span>{' '}
            <span className="text-white">ARCADE</span>
          </h1>
          <p className="text-gray-400 text-lg max-w-md mx-auto">
            Real-time multiplayer party games — play instantly with friends, no account needed.
          </p>
        </motion.div>

        {/* Main card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="arcade-card p-6 w-full max-w-md shadow-neon"
        >
          {/* Name input always visible */}
          <div className="mb-4">
            <label className="text-xs font-display text-gray-400 uppercase tracking-widest mb-2 block">
              Your Name
            </label>
            <input
              className="arcade-input"
              placeholder="Enter your name..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
            />
          </div>

          {/* Tab buttons */}
          <div className="flex gap-2 mb-5">
            {(['create', 'join'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 py-2 rounded-lg text-sm font-display font-bold uppercase tracking-wider transition-all ${
                  tab === t
                    ? 'bg-arcade-neon text-white shadow-neon'
                    : 'border border-arcade-border text-gray-400 hover:border-arcade-neon hover:text-white'
                }`}
              >
                {t === 'create' ? '🛠 Create Room' : '🚪 Join Room'}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {tab === 'create' && (
              <motion.div key="create" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}>
                <label className="text-xs font-display text-gray-400 uppercase tracking-widest mb-2 block">Select Game</label>
                <div className="grid grid-cols-2 gap-2 mb-4">
                  {GAMES.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => g.available && setSelectedGame(g.id)}
                      className={`p-3 rounded-lg border text-left transition-all relative ${
                        selectedGame === g.id
                          ? 'border-arcade-neon bg-arcade-neon/10'
                          : 'border-arcade-border hover:border-gray-500'
                      } ${!g.available ? 'opacity-40 cursor-not-allowed' : ''}`}
                    >
                      <span className="text-xl">{g.icon}</span>
                      <p className="text-xs font-bold mt-1">{g.name}</p>
                      <p className="text-xs text-gray-500">{g.desc}</p>
                      {!g.available && (
                        <span className="absolute top-1 right-1 text-xs bg-gray-700 text-gray-400 px-1 rounded">Soon</span>
                      )}
                    </button>
                  ))}
                </div>
                <button onClick={handleCreate} className="btn-neon w-full">
                  Create Room 🚀
                </button>
              </motion.div>
            )}

            {tab === 'join' && (
              <motion.div key="join" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
                <label className="text-xs font-display text-gray-400 uppercase tracking-widest mb-2 block">Room Code</label>
                <input
                  className="arcade-input mb-3"
                  placeholder="Enter 6-letter code..."
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  maxLength={6}
                />
                <button onClick={() => handleJoin()} className="btn-neon w-full mb-4">
                  Join Room 🎮
                </button>

                {/* Public rooms */}
                {publicRooms.length > 0 && (
                  <div>
                    <p className="text-xs font-display text-gray-400 uppercase tracking-widest mb-2">Live Rooms</p>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {publicRooms.map((r) => (
                        <div
                          key={r.id}
                          onClick={() => handleJoin(r.id)}
                          className="flex items-center justify-between p-3 rounded-lg border border-arcade-border hover:border-arcade-neon cursor-pointer transition-all"
                        >
                          <div>
                            <span className="font-bold text-sm">{r.id}</span>
                            <span className="text-gray-500 text-xs ml-2">{r.gameType}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                              r.status === 'waiting' ? 'bg-green-900 text-green-300' : 'bg-yellow-900 text-yellow-300'
                            }`}>{r.status}</span>
                            <span className="text-gray-400 text-sm">👥 {r.playerCount}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </section>

      {/* Games preview strip */}
      <section className="px-6 py-8 border-t border-arcade-border">
        <p className="text-center text-xs font-display text-gray-500 uppercase tracking-widest mb-4">Games</p>
        <div className="flex justify-center gap-6 flex-wrap">
          {GAMES.map((g, i) => (
            <motion.div
              key={g.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className={`text-center ${!g.available ? 'opacity-40' : ''}`}
            >
              <div className="text-3xl mb-1">{g.icon}</div>
              <p className="text-xs font-display font-bold">{g.name}</p>
              {!g.available && <p className="text-xs text-gray-600">Coming Soon</p>}
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-4 border-t border-arcade-border flex items-center justify-between">
        <span className="text-xs text-gray-600 font-display">MAMZ ARCADE v1.0</span>
        <a href="https://t.me/Mamad_shirali" target="_blank" rel="noopener noreferrer"
          className="text-xs text-gray-500 hover:text-arcade-cyan transition-colors">
          @Mamad_shirali ✈️
        </a>
      </footer>

      {/* About Modal */}
      <AnimatePresence>
        {showAbout && (
          <motion.div
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setShowAbout(false)}
          >
            <motion.div
              className="arcade-card p-8 max-w-sm w-full shadow-neon"
              initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center">
                <div className="text-5xl mb-3">🕹️</div>
                <h2 className="font-display text-2xl font-black text-neon mb-2">MAMZ ARCADE</h2>
                <p className="text-gray-400 text-sm mb-4">
                  A real-time multiplayer party game hub.<br/>
                  Play games together instantly in the browser.
                </p>
                <div className="border-t border-arcade-border pt-4">
                  <p className="text-xs text-gray-500 mb-2">Built with ❤️ by</p>
                  <p className="font-display font-bold text-neon-pink text-lg">Mamz</p>
                  <a
                    href="https://t.me/Mamad_shirali"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block mt-2 text-xs text-arcade-cyan hover:underline"
                  >
                    t.me/Mamad_shirali
                  </a>
                </div>
                <button onClick={() => setShowAbout(false)} className="btn-outline mt-6 w-full">Close</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
