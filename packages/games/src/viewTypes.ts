import type { LiveInputFrame, LobbyPublicState } from '@ngl/engines';

export interface GameViewProps {
  readonly game: string;
  readonly matchId: string;
  readonly userId: string;
  readonly view: unknown;
  readonly canAct: boolean;
  readonly movePending: boolean;
  readonly lobby: LobbyPublicState | null;
  readonly onSendMove: (move: unknown) => boolean;
  readonly onLiveInput?: (frame: LiveInputFrame) => boolean;
  readonly onProposeSkip?: () => void;
  readonly onProposeUndo?: () => void;
}
