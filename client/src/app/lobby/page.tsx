"use client";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useSocket } from "@/hooks/useSocket";
import { useGameStore } from "@/store/gameStore";
import { connectSocket } from "@/lib/socket";

const GAME_ICONS: Record<string, string> = { scribble: "🎨", uno: "🃏", mafia: "🕵️", snake: "🐍", ludo: "🎲" };
const STATUS_COLORS: Record<string, string> = { waiting: "text-neon-green", playing: "text-neon-yellow", ended: "text-gray-500" };

interface PublicRoom { id: string; game: string; status: string; playerCount: number; maxPlayers: number; }

export default function LobbyPage() {
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [playerName, setPlayerName] = useState("");
  const [joiningRoom, setJoiningRoom] = useState<string | null>(null);
  const { joinRoom } = useSocket();
  const { error, setError, playerName: storedName } = useGameStore();

  useEffect(() => {
    connectSocket();
    if (storedName) setPlayerName(storedName);
    fetchRooms();
    const interval = setInterval(fetchRooms, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchRooms = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:4000"}/rooms`);
      const data = await res.json();
      setRooms(data.rooms || []);
    } catch { /* server might be loading */ }
    finally { setLoading(false); }
  };

  const handleJoin = (roomId: string) => {
    if (!playerName.trim()) return setError("Enter your name first!");
    setJoiningRoom(roomId);
    joinRoom(roomId, playerName.trim());
  };

  return (
    <div className="min-h-screen bg-dark-900 relative">
      <div className="fixed inset-0 bg-grid opacity-20 pointer-events-none" />

      <header className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-dark-600">
        <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
          <span className="text-xl">←</span>
          <span className="font-arcade text-neon-blue text-glow-blue text-xs">MAMZ ARCADE</span>
        </Link>
        <h1 className="font-display font-bold text-xl text-white">Public Lobby</h1>
        <button onClick={fetchRooms} className="text-gray-400 hover:text-neon-blue transition-colors text-sm font-display">↻ Refresh</button>
      </header>

      <main className="relative z-10 max-w-4xl mx-auto px-4 py-8">
        {/* Name input */}
        <div className="card-dark p-4 mb-6 flex gap-3">
          <input className="input-neon flex-1" placeholder="Your name to join rooms…"
            value={playerName} onChange={(e) => setPlayerName(e.target.value)} maxLength={20} />
          <Link href="/" className="arcade-btn-primary px-6 py-3 font-display font-bold whitespace-nowrap">+ Create Room</Link>
        </div>

        {error && <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-2 text-red-400 text-sm mb-4">{error}</div>}

        {loading ? (
          <div className="text-center py-16 text-gray-500 font-display">Loading rooms…</div>
        ) : rooms.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
            <div className="text-5xl mb-4">🎮</div>
            <p className="text-gray-400 font-display text-lg mb-2">No public rooms yet</p>
            <p className="text-gray-600 font-display text-sm mb-6">Be the first to create one!</p>
            <Link href="/" className="arcade-btn-primary px-8 py-3 font-display font-bold">Create Room</Link>
          </motion.div>
        ) : (
          <div className="grid gap-3">
            {rooms.map((room, i) => (
              <motion.div key={room.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="card-dark p-4 flex items-center justify-between hover:border-neon-blue/30 transition-all group">
                <div className="flex items-center gap-4">
                  <span className="text-3xl">{GAME_ICONS[room.game] || "🎮"}</span>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-arcade text-neon-blue text-xs tracking-widest">{room.id}</span>
                      <span className={`text-xs font-display capitalize ${STATUS_COLORS[room.status]}`}>● {room.status}</span>
                    </div>
                    <div className="font-display font-bold text-white capitalize">{room.game}</div>
                    <div className="text-gray-500 text-xs font-display">{room.playerCount}/{room.maxPlayers} players</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {/* Player bar */}
                  <div className="hidden sm:flex gap-1">
                    {Array.from({ length: room.maxPlayers }).map((_, j) => (
                      <div key={j} className={`w-2 h-6 rounded-sm ${j < room.playerCount ? "bg-neon-blue" : "bg-dark-500"}`} />
                    ))}
                  </div>
                  <button
                    onClick={() => handleJoin(room.id)}
                    disabled={room.status === "playing" || joiningRoom === room.id || room.playerCount >= room.maxPlayers}
                    className={`arcade-btn-primary px-5 py-2 font-display font-bold text-sm transition-all ${
                      room.status === "playing" || room.playerCount >= room.maxPlayers
                        ? "opacity-40 cursor-not-allowed" : "group-hover:shadow-[0_0_20px_#00D4FF55]"
                    }`}>
                    {joiningRoom === room.id ? "Joining…" : room.status === "playing" ? "In Progress" : "Join →"}
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
