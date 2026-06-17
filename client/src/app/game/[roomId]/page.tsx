"use client";
import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useGameStore } from "@/store/gameStore";
import { connectSocket } from "@/lib/socket";
import ScribbleGame from "@/components/game/ScribbleGame";

export default function GamePage() {
  const { roomId } = useParams() as { roomId: string };
  const router = useRouter();
  const { room } = useGameStore();

  useEffect(() => {
    connectSocket();
    if (!room) router.push(`/room/${roomId}`);
  }, [room]);

  if (!room) return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center">
      <div className="text-gray-400 font-display animate-pulse">Loading game…</div>
    </div>
  );

  if (room.game === "scribble") return <ScribbleGame />;

  return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center">
      <div className="text-center">
        <div className="text-5xl mb-4">🚧</div>
        <p className="text-gray-400 font-display text-lg capitalize">{room.game} — Coming Soon</p>
        <button onClick={() => router.push(`/room/${roomId}`)} className="mt-6 arcade-btn-primary px-6 py-3 font-display font-bold">
          ← Back to Room
        </button>
      </div>
    </div>
  );
}
