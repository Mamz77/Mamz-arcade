'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/store/gameStore';
import { getSocket } from '@/lib/socket';
import { useSocketRoom } from '@/hooks/useSocket';

const COLORS = ['#ffffff', '#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#7c3aed', '#ec4899', '#000000'];
const SIZES = [3, 6, 12, 20];

export default function GamePage() {
  const router = useRouter();
  const socket = useSocketRoom();
  const { room, myPlayer, messages, scribbleState, setScribbleState } = useGameStore();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);
  const [color, setColor] = useState('#ffffff');
  const [brushSize, setBrushSize] = useState(6);
  const [chatInput, setChatInput] = useState('');
  const lastPos = useRef<{ x: number; y: number } | null>(null);

  const isDrawer = myPlayer?.id === scribbleState.drawerId;

  useEffect(() => {
    if (!myPlayer || !room) { router.push('/'); return; }

    // Listen for remote draw events
    socket.on('scribble:draw', (data: any) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d')!;
      ctx.beginPath();
      ctx.moveTo(data.x0 * canvas.width, data.y0 * canvas.height);
      ctx.lineTo(data.x1 * canvas.width, data.y1 * canvas.height);
      ctx.strokeStyle = data.color;
      ctx.lineWidth = data.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    });

    socket.on('scribble:clear', () => {
      const canvas = canvasRef.current;
      if (canvas) canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);
    });

    return () => { socket.off('scribble:draw'); socket.off('scribble:clear'); };
  }, [myPlayer, room]);

  // Clear canvas on new round
  useEffect(() => {
    if (scribbleState.phase === 'drawing') {
      const canvas = canvasRef.current;
      if (canvas) canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [scribbleState.drawerId, scribbleState.round]);

  const getPos = (e: React.MouseEvent | React.TouchEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    return { x: (clientX - rect.left) / rect.width, y: (clientY - rect.top) / rect.height };
  };

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawer) return;
    setDrawing(true);
    const canvas = canvasRef.current!;
    lastPos.current = getPos(e, canvas);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!drawing || !isDrawer) return;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const pos = getPos(e, canvas);
    const prev = lastPos.current!;

    ctx.beginPath();
    ctx.moveTo(prev.x * canvas.width, prev.y * canvas.height);
    ctx.lineTo(pos.x * canvas.width, pos.y * canvas.height);
    ctx.strokeStyle = color;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    socket.emit('scribble:draw', {
      roomId: room!.id,
      drawData: { x0: prev.x, y0: prev.y, x1: pos.x, y1: pos.y, color, size: brushSize },
    });
    lastPos.current = pos;
  };

  const endDraw = () => setDrawing(false);

  const clearCanvas = () => {
    if (!isDrawer || !room) return;
    const canvas = canvasRef.current!;
    canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);
    socket.emit('scribble:clear', { roomId: room.id });
  };

  const sendGuess = () => {
    if (!chatInput.trim() || !room || isDrawer) return;
    socket.emit('scribble:guess', { roomId: room.id, guess: chatInput, playerName: myPlayer?.name });
    setChatInput('');
  };

  const sendChat = () => {
    if (!chatInput.trim() || !room) return;
    socket.emit('chat:send', { roomId: room.id, message: chatInput, playerName: myPlayer?.name });
    setChatInput('');
  };

  const timePercent = (scribbleState.timeLeft / 80) * 100;
  const timerColor = scribbleState.timeLeft > 30 ? '#10b981' : scribbleState.timeLeft > 10 ? '#fbbf24' : '#ef4444';

  return (
    <div className="min-h-screen flex flex-col bg-arcade-bg">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-arcade-border">
        <span className="font-display text-lg font-bold text-neon">MAMZ ARCADE</span>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-400 font-display">
            Round <span className="text-white">{scribbleState.round}</span>/{scribbleState.totalRounds}
          </span>
          {/* Timer */}
          <div className="flex items-center gap-2">
            <div className="w-32 h-2 bg-arcade-border rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full transition-all duration-1000"
                style={{ width: `${timePercent}%`, background: timerColor }}
              />
            </div>
            <span className="font-display font-bold text-sm" style={{ color: timerColor }}>
              {scribbleState.timeLeft}s
            </span>
          </div>
        </div>
        <button onClick={() => router.push(`/room/${room?.id}`)} className="text-xs text-gray-500 hover:text-white transition-colors">
          ← Room
        </button>
      </header>

      {/* Word/role banner */}
      <div className="text-center py-2 px-4 bg-arcade-surface border-b border-arcade-border">
        {isDrawer ? (
          <p className="text-sm">
            <span className="text-gray-400">Draw: </span>
            <span className="font-display font-black text-arcade-yellow text-lg uppercase tracking-widest">
              {scribbleState.myWord}
            </span>
          </p>
        ) : (
          <div className="flex items-center justify-center gap-2">
            <span className="text-gray-400 text-sm">{scribbleState.drawerName} is drawing</span>
            <span className="font-display text-lg tracking-[0.3em] text-neon-cyan">
              {scribbleState.maskedWord?.replace(/_/g, '_ ')}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Scoreboard */}
        <div className="w-48 border-r border-arcade-border p-3 flex flex-col gap-2 overflow-y-auto">
          <p className="text-xs font-display text-gray-500 uppercase tracking-widest mb-1">Scores</p>
          {room?.players.map((p) => (
            <div
              key={p.id}
              className={`p-2 rounded-lg flex items-center gap-2 ${
                p.id === scribbleState.drawerId ? 'bg-arcade-yellow/10 border border-arcade-yellow/30' :
                scribbleState.guessedIds.includes(p.id) ? 'bg-green-900/20 border border-green-500/30' :
                'bg-arcade-surface'
              }`}
            >
              <span>{p.avatar}</span>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold truncate">{p.name}</p>
                <p className="text-xs text-arcade-yellow">{p.score}</p>
              </div>
              {p.id === scribbleState.drawerId && <span className="text-xs">🎨</span>}
              {scribbleState.guessedIds.includes(p.id) && <span className="text-xs">✅</span>}
            </div>
          ))}
        </div>

        {/* Canvas */}
        <div className="flex-1 flex flex-col">
          <canvas
            ref={canvasRef}
            width={800}
            height={500}
            className={`flex-1 w-full h-full bg-white ${isDrawer ? 'cursor-crosshair' : 'cursor-default'}`}
            style={{ touchAction: 'none' }}
            onMouseDown={startDraw}
            onMouseMove={draw}
            onMouseUp={endDraw}
            onMouseLeave={endDraw}
            onTouchStart={startDraw}
            onTouchMove={draw}
            onTouchEnd={endDraw}
          />

          {/* Drawing toolbar */}
          {isDrawer && (
            <div className="flex items-center gap-3 px-4 py-2 bg-arcade-surface border-t border-arcade-border flex-wrap">
              <div className="flex gap-1">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className="w-7 h-7 rounded-full border-2 transition-transform hover:scale-110"
                    style={{ background: c, borderColor: color === c ? '#7c3aed' : 'transparent' }}
                  />
                ))}
              </div>
              <div className="w-px h-6 bg-arcade-border" />
              <div className="flex gap-2 items-center">
                {SIZES.map((s) => (
                  <button
                    key={s}
                    onClick={() => setBrushSize(s)}
                    className={`rounded-full bg-white transition-all ${brushSize === s ? 'ring-2 ring-arcade-neon' : ''}`}
                    style={{ width: s * 2 + 4, height: s * 2 + 4 }}
                  />
                ))}
              </div>
              <div className="w-px h-6 bg-arcade-border" />
              <button onClick={clearCanvas} className="btn-outline text-xs px-3 py-1.5">
                🗑 Clear
              </button>
            </div>
          )}
        </div>

        {/* Chat */}
        <div className="w-64 border-l border-arcade-border flex flex-col">
          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            {messages.map((m) => (
              <div key={m.id}>
                {m.type === 'system' ? (
                  <p className="text-xs text-gray-500 italic text-center py-0.5">{m.text}</p>
                ) : (
                  <div>
                    <span className={`text-xs font-bold ${m.type === 'guess' ? 'text-arcade-yellow' : 'text-arcade-cyan'}`}>
                      {m.sender}:
                    </span>{' '}
                    <span className={`text-xs ${m.type === 'guess' ? 'text-yellow-200' : 'text-gray-300'}`}>
                      {m.text}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="p-2 border-t border-arcade-border flex gap-1">
            <input
              className="arcade-input flex-1 text-xs py-2 px-2"
              placeholder={isDrawer ? 'Chat...' : 'Guess or chat...'}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (isDrawer ? sendChat() : sendGuess())}
            />
            <button
              onClick={isDrawer ? sendChat : sendGuess}
              className="btn-neon px-2 py-1.5 text-xs"
            >
              ↑
            </button>
          </div>
        </div>
      </div>

      {/* Game End Overlay */}
      <AnimatePresence>
        {scribbleState.phase === 'gameEnd' && (
          <motion.div
            className="fixed inset-0 bg-black/90 flex items-center justify-center z-50"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          >
            <motion.div
              className="arcade-card p-8 max-w-sm w-full text-center shadow-neon"
              initial={{ scale: 0.8 }} animate={{ scale: 1 }}
            >
              <div className="text-5xl mb-3">🏆</div>
              <h2 className="font-display text-2xl font-black text-arcade-yellow mb-4">Game Over!</h2>
              <div className="space-y-2 mb-6">
                {[...room?.players || []].sort((a, b) => b.score - a.score).map((p, i) => (
                  <div key={p.id} className={`flex items-center gap-3 p-3 rounded-lg ${i === 0 ? 'bg-arcade-yellow/10 border border-arcade-yellow/30' : 'bg-arcade-surface'}`}>
                    <span className="font-display font-bold text-lg">{i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}</span>
                    <span className="text-sm font-bold flex-1 text-left">{p.avatar} {p.name}</span>
                    <span className="font-display text-arcade-yellow font-bold">{p.score}</span>
                  </div>
                ))}
              </div>
              <button onClick={() => router.push(`/room/${room?.id}`)} className="btn-neon w-full">
                Back to Lobby
              </button>
            </motion.div>
          </motion.div>
        )}

        {/* Round End overlay */}
        {scribbleState.phase === 'roundEnd' && (
          <motion.div
            className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-arcade-card border border-arcade-neon px-6 py-3 rounded-xl shadow-neon z-40"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
          >
            <p className="font-display text-sm text-center">
              The word was: <span className="text-arcade-yellow font-black uppercase tracking-wider">{scribbleState.maskedWord}</span>
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="px-4 py-2 border-t border-arcade-border flex items-center justify-between">
        <span className="text-xs text-gray-700 font-display">MAMZ ARCADE</span>
        <a href="https://t.me/Mamad_shirali" target="_blank" rel="noopener noreferrer" className="text-xs text-gray-700 hover:text-arcade-cyan">@Mamad_shirali</a>
      </footer>
    </div>
  );
}
