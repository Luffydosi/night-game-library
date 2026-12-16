import type { LiveInputFrame } from '../live/index';
import type { CardKind, CardLevel, CardMode } from './questionBank';
import type { GameResult } from './types';
import type { WinnerStaysState } from './winnerStays';

export const SERVER_PROTOCOL_VERSION = '1.0.0';

export type PlayerShape = 'circle' | 'triangle' | 'square' | 'diamond' | 'star';

export interface PlayerBadge {
  readonly color: string;
  readonly shape: PlayerShape;
  readonly token: string;
}

export const PLAYER_BADGE_PALETTE: readonly PlayerBadge[] = [
  { color: '#E85D4A', shape: 'circle', token: 'coral-circle' },
  { color: '#1B9AAA', shape: 'triangle', token: 'teal-triangle' },
  { color: '#E09F3E', shape: 'square', token: 'gold-square' },
  { color: '#5A67D8', shape: 'diamond', token: 'indigo-diamond' },
  { color: '#9B5DE5', shape: 'star', token: 'plum-star' },
] as const;

export interface PlayerIdentity {
  readonly userId: string;
  readonly username: string;
  readonly displayName: string;
  readonly avatar: string;
  readonly color: string;
  readonly shape: PlayerShape;
}

/**
 * Public lobby player record.
 * Individual `nonvegOk` preferences are intentionally omitted so no client can
 * inspect another member's private opt-in choice.
 */
export interface LobbyPlayer {
  readonly userId: string;
  readonly username: string;
  readonly displayName: string;
  readonly avatar: string;
  readonly ready: boolean;
  readonly connected: boolean;
  readonly disconnectedAt: number | null;
  readonly canAct: boolean;
}

export interface PhysicalModeState {
  readonly active: boolean;
  readonly scores: Readonly<Record<string, number>>;
  readonly houseRules: string;
}

export interface LobbyPublicState {
  readonly hostUserId: string | null;
  readonly selectedGame: string | null;
  readonly selectedSettings: Readonly<Record<string, unknown>>;
  readonly effectiveNonvegActive: boolean;
  readonly winnerStaysQueue: WinnerStaysState | null;
  readonly sessionGamesPlayed: number;
  readonly sessionFiveGameLeaderId: string | null;
  readonly physicalMode: PhysicalModeState;
  readonly players: readonly LobbyPlayer[];
}

export interface ChatMessageDto {
  readonly id: string;
  readonly userId: string;
  readonly displayName: string;
  readonly avatar: string;
  readonly kind: 'text' | 'reaction';
  readonly body: string;
  readonly createdAt: number;
}

export type WsClientMessage =
  | {
      readonly type: 'hello';
      readonly clientVersion: string;
      readonly deviceId: string;
      readonly deviceName?: string;
    }
  | { readonly type: 'resync' }
  | {
      readonly type: 'lobby_select_game';
      readonly game: string | null;
      readonly settings?: Readonly<Record<string, unknown>>;
    }
  | { readonly type: 'lobby_set_ready'; readonly ready: boolean }
  | { readonly type: 'lobby_set_nonveg'; readonly nonvegOk: boolean }
  | {
      readonly type: 'lobby_start_match';
      readonly game?: string;
      readonly settings?: Readonly<Record<string, unknown>>;
    }
  | {
      readonly type: 'move';
      readonly moveId: string;
      readonly seq: number;
      readonly move: unknown;
    }
  | { readonly type: 'live_input'; readonly frame: LiveInputFrame }
  | {
      readonly type: 'chat';
      readonly kind: 'text' | 'reaction';
      readonly body: string;
    }
  | { readonly type: 'propose_undo' }
  | { readonly type: 'vote_undo'; readonly accept: boolean }
  | { readonly type: 'propose_skip' }
  | { readonly type: 'vote_skip'; readonly accept: boolean }
  | {
      readonly type: 'physical_score_update';
      readonly active?: boolean;
      readonly deltas?: Readonly<Record<string, number>>;
      readonly houseRules?: string;
      readonly reset?: boolean;
    }
  | { readonly type: 'match_pause'; readonly paused: boolean }
  | { readonly type: 'match_abort' }
  | { readonly type: 'ping' };

export type WsServerMessage =
  | { readonly type: 'version_mismatch'; readonly serverVersion: string }
  | {
      readonly type: 'session_superseded';
      readonly activeDeviceName: string;
      readonly canAct: false;
    }
  | { readonly type: 'quota_exceeded'; readonly message: string }
  | {
      readonly type: 'sync';
      readonly lobby: LobbyPublicState;
      readonly chatHistory: readonly ChatMessageDto[];
      readonly matchId: string | null;
      readonly game: string | null;
      readonly view: unknown;
      readonly seq: number;
      readonly turnDeadline: number | null;
      readonly serverNow: number;
      readonly role: string | null;
      readonly canAct: boolean;
      readonly selfNonvegOk: boolean;
      readonly pausedBy?: string | null;
    }
  | { readonly type: 'lobby_update'; readonly lobby: LobbyPublicState }
  | {
      readonly type: 'state_update';
      readonly matchId: string;
      readonly game: string;
      readonly view: unknown;
      readonly seq: number;
      readonly turnDeadline: number | null;
      readonly serverNow: number;
      readonly pausedBy?: string | null;
    }
  | {
      readonly type: 'match_paused';
      readonly matchId: string;
      readonly pausedBy: string | null;
      readonly paused: boolean;
      readonly turnDeadline: number | null;
      readonly serverNow: number;
    }
  | {
      readonly type: 'move_rejected';
      readonly moveId: string;
      readonly reason: string;
      readonly seq?: number;
    }
  | { readonly type: 'chat_message'; readonly message: ChatMessageDto }
  | {
      readonly type: 'undo_proposed';
      readonly proposalId: string;
      readonly proposedBy: string;
      readonly targetSeq: number;
      readonly votes: Readonly<Record<string, boolean>>;
      readonly status: 'pending' | 'accepted' | 'declined';
    }
  | {
      readonly type: 'skip_proposed';
      readonly requesterId: string;
      readonly votes: Readonly<Record<string, boolean>>;
      readonly status: 'pending' | 'accepted' | 'declined';
    }
  | {
      readonly type: 'match_ended';
      readonly matchId: string;
      readonly game: string;
      readonly result: GameResult;
      readonly nightPoints: Readonly<Record<string, number>>;
      readonly sessionGamesPlayed: number;
      readonly sessionFiveGameLeaderId: string | null;
    }
  | { readonly type: 'error'; readonly code: string; readonly message: string };

export interface AuthUserDto {
  readonly id: string;
  readonly username: string;
  readonly displayName: string;
  readonly avatar: string;
  readonly createdAt: number;
}

export interface CardDto {
  readonly id: string;
  readonly game: string;
  readonly level: CardLevel;
  readonly mode: CardMode;
  readonly kind: CardKind;
  readonly text: string;
  readonly normText: string;
  readonly authorId: string | null;
  readonly isReserve: boolean;
  readonly createdAt: number;
}

export interface CustomGameSettingsDto {
  readonly deckType: 'standard-52' | 'double-52' | 'custom-text';
  readonly handSize: number;
  readonly visibility: 'hidden' | 'open';
  readonly turnOrder: 'clockwise' | 'free';
  readonly customCards?: readonly string[];
}

export interface CustomGameDto {
  readonly id: string;
  readonly name: string;
  readonly rulesText: string;
  readonly settings: CustomGameSettingsDto;
  readonly authorId: string;
  readonly createdAt: number;
  readonly updatedAt: number;
}

export interface LeaderboardEntryDto {
  readonly userId: string;
  readonly username: string;
  readonly displayName: string;
  readonly avatar: string;
  readonly gamesPlayed: number;
  readonly totalNightPoints: number;
  readonly avgNightPoints: number;
  readonly wins: number;
}

export interface CapsuleEntryDto {
  readonly id: string;
  readonly capsuleId: string;
  readonly authorId: string;
  readonly kind: 'letter' | 'prediction';
  readonly content: unknown | null;
  readonly createdAt: number;
  readonly locked?: boolean;
}

export interface TimeCapsuleDto {
  readonly id: string;
  readonly title: string;
  readonly unlockAt: number;
  readonly status: 'locked' | 'opened' | 'deleted';
  readonly deleteVotes: readonly string[];
  readonly createdBy: string;
  readonly createdAt: number;
  readonly entries?: readonly CapsuleEntryDto[];
}

export interface MemoryAlbumEntryDto {
  readonly id: string;
  readonly question: string;
  readonly entries: readonly {
    readonly authorId: string;
    readonly displayName: string;
    readonly answer: string;
    readonly anonymous?: boolean;
  }[];
  readonly approvedBy: readonly string[];
  readonly createdAt: number;
}

export interface ProblemReportRequest {
  readonly game: string;
  readonly matchId?: string | null;
  readonly note: string;
  readonly viewport?: {
    readonly width: number;
    readonly height: number;
  };
  readonly clientVersion?: string;
  readonly extraLog?: unknown;
}
