export type GameType = 'scribble' | 'uno' | 'mafia' | 'snake' | 'ludo';
export interface Player { id: string; name: string; score: number; isHost: boolean; avatar: string; }
export interface Room { id: string; host: string; players: Player[]; gameType: GameType; isPrivate: boolean; status: 'waiting' | 'playing' | 'ended'; }
export interface ChatMessage { id: string; type: 'player' | 'system' | 'guess'; sender?: string; senderId?: string; text: string; ts: number; }
