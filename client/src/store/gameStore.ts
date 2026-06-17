import { create } from 'zustand';

export interface Player {
  id: string;
  name: string;
  score: number;
  isHost: boolean;
  avatar: string;
}

export interface Room {
  id: string;
  host: string;
  players: Player[];
  gameType: string;
  isPrivate: boolean;
  status: 'waiting' | 'playing' | 'ended';
}

export interface ChatMessage {
  id: string;
  type: 'player' | 'system' | 'guess';
  sender?: string;
  senderId?: string;
  text: string;
  ts: number;
}

interface GameStore {
  // Player
  myPlayer: Player | null;
  setMyPlayer: (p: Player | null) => void;

  // Room
  room: Room | null;
  setRoom: (r: Room | null) => void;
  updateRoom: (r: Partial<Room>) => void;

  // Chat
  messages: ChatMessage[];
  addMessage: (m: ChatMessage) => void;
  clearMessages: () => void;

  // Scribble
  scribbleState: {
    phase: 'idle' | 'drawing' | 'roundEnd' | 'gameEnd';
    drawerId: string | null;
    drawerName: string | null;
    maskedWord: string | null;
    myWord: string | null;
    round: number;
    totalRounds: number;
    timeLeft: number;
    guessedIds: string[];
  };
  setScribbleState: (s: Partial<GameStore['scribbleState']>) => void;
}

export const useGameStore = create<GameStore>((set) => ({
  myPlayer: null,
  setMyPlayer: (p) => set({ myPlayer: p }),

  room: null,
  setRoom: (r) => set({ room: r }),
  updateRoom: (partial) => set((s) => ({ room: s.room ? { ...s.room, ...partial } : null })),

  messages: [],
  addMessage: (m) => set((s) => ({ messages: [...s.messages.slice(-100), m] })),
  clearMessages: () => set({ messages: [] }),

  scribbleState: {
    phase: 'idle',
    drawerId: null,
    drawerName: null,
    maskedWord: null,
    myWord: null,
    round: 1,
    totalRounds: 3,
    timeLeft: 80,
    guessedIds: [],
  },
  setScribbleState: (s) =>
    set((prev) => ({ scribbleState: { ...prev.scribbleState, ...s } })),
}));
