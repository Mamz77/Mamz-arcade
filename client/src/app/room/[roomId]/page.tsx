'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useSocketRoom } from '@/hooks/useSocket';
import { useGameStore } from '@/store/gameStore';
import { getSocket } from '@/lib/socket';

const GAMES = [
  { id: 'scribble', name: 'Scribble', icon: '🎨', available: true },
  { id: 'uno',      name: 'UNO',      icon: '🃏', available: false },
  { id: 'mafia',    name: 'Mafia',    icon: '🕵️', available: false },
  { id: 'snake',    name: 'Snake',    icon: '🐍', available: false },
  { id: 'ludo',     name: 'Ludo',     icon: '🎲', available: false },
];

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomId = params.roomId as string;
  const socket = useSocketRoom();
  const { room, myPlayer, messages, addMessage } = useGameStore();
  const [chatInput, setChatInput] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!myPlayer) {
      // Try to reconnect / redirect to home
      router.push('/');
      return;
    }
    socket.emit('room:get', { roomId });
  }, []);

  const sendChat = () => {
    if (!chatInput.trim() || !room) return;
    socket.emit('chat:send', { roomId: room.id, message: chatInput, playerName: myPlayer?.name });
    setChatInput('');
  };

  const switchGame = (gameType: string) => {
    if (!room) return;
    socket.emit('game:switch', { roomId: room.id, gameType });
  };

  const startGame = () => {
    if (!room) return;
    socket.emit('game:start', { roomId: room.id });
  };

  const copyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/room/${roomId}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!room || !myPlayer) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-4 animate-spin">⚙️</div>
          <p className="font-display text-gray-400">Loading room...</p>
        </div>
      </div>
    );
  }

  const isHost = myPlayer.isHost;
  const currentGame = GAMES.find((g) => g.id === room.gameType);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-arcade-border">
        <div className="flex items-center gap-3">
          <span className="font-display text-xl font-bold text-neon">MAMZ ARCADE</span>
          <span className="text-gray-500">/</span>
          <span className="font-display text-sm text-gray-300">Room <span className="text-neon-cyan">{room.id}</span></span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={copyLink} className="btn-outline text-xs px-4 py-2">
            {copied ? '✅ Copied!' : '🔗 Invite'}
          </button>
          <button onClick={() => { socket.emit('room:leave'); router.push('/'); }} className="text-xs text-gray-500 hover:text-red-400 px-3 py-2 transition-colors">
            Leave
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left: Players + Game Select */}
        <div className="w-64 border-r border-arcade-border flex flex-col p-4 gap-4">
          {/* Players */}
          <div>
            <p className="text-xs font-display text-gray-500 uppercase tracking-widest mb-2">
              Players ({room.players.length}/8)
            </p>
            <div className="space-y-2">
              {room.players.map((p, i) => (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className={`flex items-center gap-2 p-2 rounded-lg ${p.id === myPlayer.id ? 'bg-arcade-neon/10 border border-arcade-neon/30' : ''}`}
                >
                  <span className="text-xl">{p.avatar}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate">{p.name} {p.isHost && '👑'}</p>
                    <p className="text-xs text-arcade-yellow">{p.score} pts</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Game Select (host only) */}
          {isHost && (
            <div>
              <p className="text-xs font-display text-gray-500 uppercase tracking-widest mb-2">Game</p>
              <div className="space-y-1">
                {GAMES.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => g.available && switchGame(g.id)}
                    className={`w-full flex items-center gap-2 p-2 rounded-lg text-left transition-all text-sm ${
                      room.gameType === g.id ? 'bg-arcade-neon/10 border border-arcade-neon/30 text-white' : 'text-gray-400 hover:bg-white/5'
                    } ${!g.available ? 'opacity-40 cursor-not-allowed' : ''}`}
                  >
                    <span>{g.icon}</span>
                    <span className="font-bold">{g.name}</span>
                    {!g.available && <span className="ml-auto text-xs text-gray-600">Soon</span>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Start button */}
          {isHost && room.status === 'waiting' && (
            <button
              onClick={startGame}
              disabled={room.players.length < 2}
              className={`btn-neon w-full mt-auto ${room.players.length < 2 ? 'opacity-40 cursor-not-allowed' : 'animate-pulse-neon'}`}
            >
              {room.players.length < 2 ? 'Need 2+ players' : `Start ${currentGame?.icon} Game`}
            </button>
          )}
        </div>

        {/* Center: Game area or waiting screen */}
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          {room.status === 'waiting' ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <motion.div animate={{ rotate: [0, 10, -10, 0] }} transition={{ duration: 2, repeat: Infinity }}>
                <span className="text-8xl">{currentGame?.icon}</span>
              </motion.div>
              <h2 className="font-display text-3xl font-black text-white mt-4 mb-2">{currentGame?.name}</h2>
              <p className="text-gray-400 mb-6">
                {isHost ? 'Set up the game and hit Start when ready!' : 'Waiting for the host to start…'}
              </p>
              <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
                <span>Room Code:</span>
                <span className="font-display font-bold text-neon-cyan text-lg">{room.id}</span>
              </div>
              <p className="text-xs text-gray-600 mt-2">Share this code with friends to join</p>
            </motion.div>
          ) : (
            <div className="text-center">
              <p className="font-display text-gray-300">Game in progress…</p>
              <p className="text-gray-500 text-sm mt-1">Head to the game view</p>
              <button onClick={() => router.push('/game')} className="btn-neon mt-4">Open Game</button>
            </div>
          )}
        </div>

        {/* Right: Chat */}
        <div className="w-72 border-l border-arcade-border flex flex-col">
          <div className="p-3 border-b border-arcade-border">
            <p className="text-xs font-display text-gray-500 uppercase tracking-widest">Chat</p>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {messages.map((m) => (
              <div key={m.id} className={m.type === 'system' ? 'text-center' : ''}>
                {m.type === 'system' ? (
                  <p className="text-xs text-gray-500 italic">{m.text}</p>
                ) : (
                  <div className={m.senderId === myPlayer.id ? 'text-right' : ''}>
                    <p className="text-xs text-gray-500 mb-0.5">{m.sender}</p>
                    <span className={`inline-block px-3 py-1.5 rounded-lg text-sm max-w-[90%] break-words ${
                      m.type === 'guess' ? 'bg-yellow-900/30 text-yellow-200' :
                      m.senderId === myPlayer.id ? 'bg-arcade-neon/20 text-white' : 'bg-arcade-card text-gray-200'
                    }`}>
                      {m.text}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="p-3 border-t border-arcade-border flex gap-2">
            <input
              className="arcade-input flex-1 text-sm py-2"
              placeholder="Message..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendChat()}
            />
            <button onClick={sendChat} className="btn-neon px-3 py-2 text-sm">↑</button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="px-6 py-2 border-t border-arcade-border flex items-center justify-between">
        <span className="text-xs text-gray-700 font-display">MAMZ ARCADE</span>
        <a href="https://t.me/Mamad_shirali" target="_blank" rel="noopener noreferrer" className="text-xs text-gray-700 hover:text-arcade-cyan">@Mamad_shirali</a>
      </footer>
    </div>
  );
}
