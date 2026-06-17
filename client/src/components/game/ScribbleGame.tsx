"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useGameStore } from "@/store/gameStore";
import { getSocket } from "@/lib/socket";
import Chat from "./Chat";

const COLORS = ["#000000","#FFFFFF","#FF2D78","#FF6B35","#FFD93D","#00FF87","#00D4FF","#8B5CF6","#FF69B4","#8B4513","#808080","#C0C0C0"];
const SIZES = [2, 4, 8, 14, 20];
const TOOLS = ["pen", "eraser"] as const;
type Tool = typeof TOOLS[number];

interface DrawEvent { type: "start" | "move" | "end"; x: number; y: number; color: string; size: number; tool: Tool; }

export default function ScribbleGame() {
  const { roomId } = useParams() as { roomId: string };
  const router = useRouter();
  const { room, player, messages, scribbleState } = useGameStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState("#000000");
  const [size, setSize] = useState(4);
  const [isDrawing, setIsDrawing] = useState(false);
  const [showWordChoice, setShowWordChoice] = useState(false);

  const isDrawer = scribbleState?.currentDrawer === player?.id;

  // ── Canvas setup ──────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, []);

  // ── Socket drawing events ─────────────────────────────────────────────────
  useEffect(() => {
    const socket = getSocket();

    socket.on("scribble:draw", (data: DrawEvent) => {
      if (isDrawer) return; // We sent it
      applyDraw(data);
    });

    socket.on("scribble:clear", () => clearCanvas());

    socket.on("scribble:wordChoices", ({ words }: { words: string[] }) => {
      useGameStore.getState().setScribbleState({
        ...useGameStore.getState().scribbleState!,
        wordChoices: words,
        phase: "choosing",
      });
      setShowWordChoice(true);
    });

    return () => {
      socket.off("scribble:draw");
      socket.off("scribble:clear");
      socket.off("scribble:wordChoices");
    };
  }, [isDrawer]);

  useEffect(() => {
    if (scribbleState?.phase === "choosing" && isDrawer && scribbleState.wordChoices) {
      setShowWordChoice(true);
    } else {
      setShowWordChoice(false);
    }
  }, [scribbleState?.phase, isDrawer]);

  // ── Drawing helpers ───────────────────────────────────────────────────────
  function applyDraw(data: DrawEvent) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;

    if (data.type === "start") {
      ctx.beginPath();
      ctx.moveTo(data.x, data.y);
    } else if (data.type === "move") {
      ctx.globalCompositeOperation = data.tool === "eraser" ? "destination-out" : "source-over";
      ctx.strokeStyle = data.tool === "eraser" ? "rgba(0,0,0,1)" : data.color;
      ctx.lineWidth = data.tool === "eraser" ? data.size * 3 : data.size;
      ctx.lineTo(data.x, data.y);
      ctx.stroke();
    } else if (data.type === "end") {
      ctx.closePath();
      ctx.globalCompositeOperation = "source-over";
    }
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function getPos(e: React.MouseEvent | React.TouchEvent) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if ("touches" in e) {
      return { x: (e.touches[0].clientX - rect.left) * scaleX, y: (e.touches[0].clientY - rect.top) * scaleY };
    }
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  }

  function emitDraw(data: DrawEvent) {
    applyDraw(data);
    getSocket().emit("scribble:draw", data);
  }

  const onPointerDown = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawer) return;
    e.preventDefault();
    setIsDrawing(true);
    const pos = getPos(e);
    emitDraw({ type: "start", ...pos, color, size, tool });
  }, [isDrawer, color, size, tool]);

  const onPointerMove = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawer || !isDrawing) return;
    e.preventDefault();
    const pos = getPos(e);
    emitDraw({ type: "move", ...pos, color, size, tool });
  }, [isDrawer, isDrawing, color, size, tool]);

  const onPointerUp = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawer || !isDrawing) return;
    setIsDrawing(false);
    const pos = getPos(e);
    emitDraw({ type: "end", ...pos, color, size, tool });
  }, [isDrawer, isDrawing, color, size, tool]);

  const handleClear = () => {
    clearCanvas();
    getSocket().emit("scribble:clear");
  };

  const handleWordChoice = (word: string) => {
    getSocket().emit("scribble:chooseWord", { word });
    setShowWordChoice(false);
  };

  const handleChat = (text: string) => {
    getSocket().emit("chat:send", { text });
  };

  if (!room || !scribbleState) return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center">
      <div className="text-gray-400 font-display animate-pulse">Loading game…</div>
    </div>
  );

  const timePercent = (scribbleState.timeLeft / 80) * 100;
  const timerColor = timePercent > 50 ? "#00FF87" : timePercent > 25 ? "#FFD93D" : "#FF2D78";

  return (
    <div className="min-h-screen bg-dark-900 flex flex-col overflow-hidden">
      {/* Top bar */}
      <header className="flex items-center gap-4 px-4 py-2 bg-dark-800 border-b border-dark-600 z-10">
        <span className="font-arcade text-neon-blue text-glow-blue text-xs hidden sm:block">MAMZ ARCADE</span>

        {/* Round info */}
        <div className="flex items-center gap-2 text-sm font-display text-gray-400">
          <span>Round {scribbleState.round}/{scribbleState.totalRounds}</span>
          <span className="text-dark-500">|</span>
          <span className="text-white font-bold">{scribbleState.drawerName || "..."}</span>
          <span className="text-gray-500">is drawing</span>
        </div>

        {/* Word / masked */}
        <div className="flex-1 text-center">
          {scribbleState.phase === "drawing" && (
            <span className="font-arcade text-lg tracking-[0.4em] text-white">
              {isDrawer ? scribbleState.word : (scribbleState.maskedWord || "")}
            </span>
          )}
          {scribbleState.phase === "roundEnd" && (
            <span className="font-display font-bold text-neon-green">
              Word was: <span className="text-white">{scribbleState.word}</span>
            </span>
          )}
        </div>

        {/* Timer */}
        <div className="flex items-center gap-2">
          <div className="w-32 h-2 bg-dark-600 rounded-full overflow-hidden">
            <motion.div className="h-full rounded-full" style={{ background: timerColor }}
              animate={{ width: `${timePercent}%` }} transition={{ duration: 0.5 }} />
          </div>
          <span className="font-arcade text-sm" style={{ color: timerColor }}>{scribbleState.timeLeft}</span>
        </div>

        <button onClick={() => router.push(`/room/${roomId}`)} className="text-gray-500 hover:text-white transition-colors text-sm font-display">
          Leave
        </button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left: scores */}
        <div className="w-48 border-r border-dark-600 overflow-y-auto p-3">
          <p className="text-gray-600 text-xs font-display uppercase tracking-widest mb-3">Scores</p>
          <div className="space-y-2">
            {[...room.players].sort((a, b) => (b.score || 0) - (a.score || 0)).map((p, i) => (
              <div key={p.id} className={`flex items-center gap-2 p-2 rounded-lg transition-all ${
                p.id === scribbleState.currentDrawer ? "bg-neon-blue/10 border border-neon-blue/30" : "bg-dark-800"
              }`}>
                <span className="text-gray-600 text-xs font-arcade w-4">#{i + 1}</span>
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-dark-900"
                  style={{ background: p.avatar.color }}>{p.avatar.initials}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-display text-white truncate">{p.name}</div>
                  <div className="text-xs font-arcade text-neon-green">{p.score || 0}</div>
                </div>
                {p.id === scribbleState.currentDrawer && <span className="text-xs">✏️</span>}
                {scribbleState.guessedPlayers.includes(p.id) && <span className="text-xs">✅</span>}
              </div>
            ))}
          </div>
        </div>

        {/* Center: canvas + toolbar */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Drawing toolbar */}
          {isDrawer && (
            <div className="flex items-center gap-3 px-4 py-2 bg-dark-800 border-b border-dark-600 flex-wrap">
              {/* Tool */}
              <div className="flex gap-1">
                {TOOLS.map((t) => (
                  <button key={t} onClick={() => setTool(t)}
                    className={`px-3 py-1 rounded text-xs font-display transition-all ${
                      tool === t ? "bg-neon-blue text-dark-900 font-bold" : "bg-dark-700 text-gray-400 hover:bg-dark-600"
                    }`}>
                    {t === "pen" ? "✏️ Pen" : "🧹 Eraser"}
                  </button>
                ))}
              </div>

              <div className="w-px h-6 bg-dark-500" />

              {/* Colors */}
              <div className="flex gap-1 flex-wrap">
                {COLORS.map((c) => (
                  <button key={c} onClick={() => { setColor(c); setTool("pen"); }}
                    className={`w-6 h-6 rounded border-2 transition-all ${color === c && tool === "pen" ? "border-white scale-125" : "border-transparent hover:border-gray-400"}`}
                    style={{ background: c }} />
                ))}
              </div>

              <div className="w-px h-6 bg-dark-500" />

              {/* Sizes */}
              <div className="flex items-center gap-1">
                {SIZES.map((s) => (
                  <button key={s} onClick={() => setSize(s)}
                    className={`flex items-center justify-center w-8 h-8 rounded transition-all ${size === s ? "bg-neon-blue/20 border border-neon-blue" : "hover:bg-dark-700"}`}>
                    <div className="rounded-full bg-current" style={{ width: Math.min(s * 1.5, 20), height: Math.min(s * 1.5, 20) }} />
                  </button>
                ))}
              </div>

              <div className="ml-auto">
                <button onClick={handleClear} className="px-3 py-1 rounded text-xs font-display bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 transition-all">
                  🗑️ Clear
                </button>
              </div>
            </div>
          )}

          {/* Canvas */}
          <div className="flex-1 flex items-center justify-center bg-dark-900 p-4 overflow-hidden relative">
            <canvas
              ref={canvasRef}
              width={800}
              height={540}
              className={`bg-white shadow-2xl max-w-full max-h-full object-contain ${isDrawer ? "drawing-cursor" : "viewing-cursor"}`}
              style={{ aspectRatio: "800/540" }}
              onMouseDown={onPointerDown}
              onMouseMove={onPointerMove}
              onMouseUp={onPointerUp}
              onMouseLeave={onPointerUp}
              onTouchStart={onPointerDown}
              onTouchMove={onPointerMove}
              onTouchEnd={onPointerUp}
            />

            {/* Phase overlays */}
            <AnimatePresence>
              {scribbleState.phase === "roundEnd" && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="absolute inset-0 flex items-center justify-center bg-dark-900/80 backdrop-blur-sm">
                  <div className="text-center">
                    <div className="text-4xl mb-2">🎨</div>
                    <p className="font-display text-gray-400 mb-1">The word was</p>
                    <p className="font-arcade text-neon-green text-2xl text-glow-green">{scribbleState.word}</p>
                    <p className="text-gray-500 font-display text-sm mt-3">Next round starting…</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right: chat */}
        <div className="w-72 border-l border-dark-600">
          <Chat messages={messages} onSend={handleChat}
            placeholder={isDrawer ? "You're drawing! No chatting." : "Guess the word…"}
            disabled={isDrawer} />
        </div>
      </div>

      {/* Word choice modal */}
      <AnimatePresence>
        {showWordChoice && isDrawer && scribbleState.wordChoices && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }}
              className="card-dark border-neon-blue border-glow-blue p-8 max-w-sm w-full text-center">
              <div className="text-3xl mb-3">✏️</div>
              <h2 className="font-display font-bold text-white text-xl mb-1">Choose a word to draw</h2>
              <p className="text-gray-500 font-display text-sm mb-6">Others will try to guess it!</p>
              <div className="space-y-3">
                {scribbleState.wordChoices.map((word) => (
                  <button key={word} onClick={() => handleWordChoice(word)}
                    className="w-full arcade-btn-primary py-4 font-display font-bold text-lg capitalize hover:scale-102 transition-transform">
                    {word}
                  </button>
                ))}
              </div>
              <p className="text-gray-600 text-xs font-display mt-4">Auto-picks in {scribbleState.timeLeft}s</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
