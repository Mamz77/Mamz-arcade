'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getSocket } from '@/lib/socket';
import { useGameStore } from '@/store/gameStore';

export function useSocketRoom() {
  const router = useRouter();
  const { setRoom, setMyPlayer, addMessage, setScribbleState, updateRoom } = useGameStore();

  useEffect(() => {
    const socket = getSocket();

    socket.on('room:created', ({ room, player }) => {
      setRoom(room);
      setMyPlayer(player);
      router.push(`/room/${room.id}`);
    });

    socket.on('room:joined', ({ room, player }) => {
      setRoom(room);
      setMyPlayer(player);
      router.push(`/room/${room.id}`);
    });

    socket.on('room:data', (room) => { if (room) setRoom(room); });

    socket.on('room:player_joined', ({ room }) => setRoom(room));
    socket.on('room:player_left', ({ room }) => setRoom(room));
    socket.on('room:new_host', ({ playerId }) => {
      const { myPlayer, setMyPlayer } = useGameStore.getState();
      if (myPlayer && myPlayer.id === playerId) setMyPlayer({ ...myPlayer, isHost: true });
    });

    socket.on('chat:message', (msg) => addMessage(msg));

    socket.on('game:switched', ({ gameType }) => {
      updateRoom({ gameType });
      setScribbleState({ phase: 'idle' });
    });

    socket.on('game:started', () => {
      updateRoom({ status: 'playing' });
    });

    // Scribble events
    socket.on('scribble:round_start', ({ round, totalRounds, drawerId, drawerName, maskedWord, timeLeft }) => {
      setScribbleState({ phase: 'drawing', round, totalRounds, drawerId, drawerName, maskedWord, timeLeft, guessedIds: [], myWord: null });
      router.push(`/game`);
    });

    socket.on('scribble:your_word', ({ word }) => {
      setScribbleState({ myWord: word });
    });

    socket.on('scribble:tick', ({ timeLeft }) => setScribbleState({ timeLeft }));

    socket.on('scribble:correct_guess', ({ playerId, players }) => {
      setScribbleState((prev: any) => ({ guessedIds: [...prev.guessedIds, playerId] }));
      const { setRoom, room } = useGameStore.getState();
      if (room) setRoom({ ...room, players });
    });

    socket.on('scribble:round_end', ({ word, players }) => {
      setScribbleState({ phase: 'roundEnd', maskedWord: word, myWord: word });
      const { setRoom, room } = useGameStore.getState();
      if (room) setRoom({ ...room, players });
    });

    socket.on('scribble:game_end', ({ players }) => {
      setScribbleState({ phase: 'gameEnd' });
      const { setRoom, room } = useGameStore.getState();
      if (room) setRoom({ ...room, players, status: 'ended' });
    });

    socket.on('error', ({ message }) => {
      alert(`⚠️ ${message}`);
    });

    return () => {
      socket.off('room:created');
      socket.off('room:joined');
      socket.off('room:data');
      socket.off('room:player_joined');
      socket.off('room:player_left');
      socket.off('room:new_host');
      socket.off('chat:message');
      socket.off('game:switched');
      socket.off('game:started');
      socket.off('scribble:round_start');
      socket.off('scribble:your_word');
      socket.off('scribble:tick');
      socket.off('scribble:correct_guess');
      socket.off('scribble:round_end');
      socket.off('scribble:game_end');
      socket.off('error');
    };
  }, []);

  return getSocket();
}
