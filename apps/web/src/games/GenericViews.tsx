import { useState } from 'react';
import type { CustomGameSettingsDto, LobbyPublicState } from '@ngl/engines';
import { SvgBoard } from '../components/SvgBoard';

export interface GameViewProps {
  readonly game: string;
  readonly matchId: string;
  readonly userId: string;
  readonly view: unknown;
  readonly canAct: boolean;
  readonly movePending: boolean;
  readonly lobby: LobbyPublicState | null;
  readonly onSendMove: (move: unknown) => boolean;
}

interface CustomCardItem {
  readonly id: string;
  readonly label?: string;
  readonly rank?: string;
  readonly suit?: string;
}

interface CustomGameViewShape {
  readonly name?: string;
  readonly rulesText?: string;
  readonly settings?: CustomGameSettingsDto;
  readonly players?: readonly string[];
  readonly currentPlayerId?: string | null;
  readonly activePlayerId?: string | null;
  readonly hands?: Readonly<
    Record<string, readonly CustomCardItem[] | { readonly count: number }>
  >;
  readonly hand?: readonly CustomCardItem[];
  readonly stockCount?: number;
  readonly discardCount?: number;
  readonly topDiscard?: CustomCardItem | null;
  readonly revealedCards?: readonly {
    readonly playerId: string;
    readonly card: CustomCardItem;
  }[];
  readonly scores?: Readonly<Record<string, number>>;
  readonly finished?: boolean;
  readonly lastAction?: string | null;
}

function formatCardLabel(card: CustomCardItem | null | undefined): string {
  if (!card) return 'Empty';
  return (
    card.label ?? `${card.rank ?? ''}${card.suit ? ` of ${card.suit}` : ''}`
  );
}

export function CustomCardGameView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps) {
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [giveTargetId, setGiveTargetId] = useState<string>('');

  const v = (view && typeof view === 'object' ? view : {}) as CustomGameViewShape;
  const rawSelfHand = v.hands?.[userId];
  const hand: readonly CustomCardItem[] = Array.isArray(rawSelfHand)
    ? rawSelfHand
    : Array.isArray(v.hand)
      ? v.hand
      : [];

  const turnOrder = v.settings?.turnOrder ?? 'clockwise';
  const currentPlayerId = v.currentPlayerId ?? v.activePlayerId ?? null;
  const isTurnAllowed =
    turnOrder === 'free' || !currentPlayerId || currentPlayerId === userId;
  const canTakeTurnMove = canAct && !movePending && isTurnAllowed && !v.finished;

  const otherPlayers = (v.players ?? []).filter((id) => id !== userId);
  const effectiveGiveTarget =
    giveTargetId && otherPlayers.includes(giveTargetId)
      ? giveTargetId
      : (otherPlayers[0] ?? '');

  const topLabel = formatCardLabel(v.topDiscard);
  const selectedCard = hand.find((c) => c.id === selectedCardId) ?? null;

  const getPlayerName = (id: string) =>
    lobby?.players.find((p) => p.userId === id)?.displayName ?? id;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.65rem',
        minHeight: 0,
        minWidth: 0,
        overflowY: 'auto',
      }}
    >
      {v.rulesText && (
        <div
          className="card"
          style={{ background: 'var(--bg-elevated)', fontSize: 'var(--text-xs)' }}
        >
          <strong>House Rules:</strong> {v.rulesText}
          {v.lastAction ? (
            <span style={{ marginLeft: '0.6rem', color: 'var(--accent-primary)' }}>
              · {v.lastAction}
            </span>
          ) : null}
        </div>
      )}

      <SvgBoard viewBox="0 0 400 180" ariaLabel="Custom card table">
        <rect
          x="8"
          y="8"
          width="384"
          height="164"
          rx="16"
          fill="#132238"
          stroke="#2f486d"
          strokeWidth="2"
        />
        <rect
          x="65"
          y="34"
          width="105"
          height="112"
          rx="10"
          fill="#243b5e"
          stroke="#e09f3e"
          strokeWidth="2"
        />
        <text
          x="117"
          y="82"
          textAnchor="middle"
          fill="#f6f7fb"
          fontSize="14"
          fontWeight="700"
        >
          STOCK
        </text>
        <text
          x="117"
          y="108"
          textAnchor="middle"
          fill="#e09f3e"
          fontSize="16"
          fontWeight="700"
        >
          {v.stockCount ?? 0}
        </text>
        <rect
          x="220"
          y="34"
          width="115"
          height="112"
          rx="10"
          fill="#1e2542"
          stroke="#1b9aaa"
          strokeWidth="2"
        />
        <text x="277" y="72" textAnchor="middle" fill="#b9c1dc" fontSize="12">
          DISCARD ({v.discardCount ?? (v.topDiscard ? 1 : 0)})
        </text>
        <text
          x="277"
          y="102"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="12"
          fontWeight="700"
        >
          {topLabel.slice(0, 16)}
        </text>
      </SvgBoard>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
        <button
          type="button"
          className="btn-primary"
          disabled={!canTakeTurnMove}
          onClick={() => onSendMove({ action: 'draw', count: 1 })}
        >
          Draw Card
        </button>
        <button
          type="button"
          disabled={!canTakeTurnMove}
          onClick={() => onSendMove({ action: 'pass' })}
        >
          Pass Turn
        </button>
        <button
          type="button"
          disabled={!canTakeTurnMove}
          onClick={() => onSendMove({ action: 'shuffle' })}
        >
          Shuffle Stock
        </button>
        <button
          type="button"
          className="btn-teal btn-compact"
          disabled={!canAct || movePending || Boolean(v.finished)}
          onClick={() => onSendMove({ action: 'score', delta: 1 })}
        >
          +1 Score
        </button>
        <button
          type="button"
          className="btn-danger btn-compact"
          disabled={!canAct || movePending || Boolean(v.finished)}
          onClick={() => onSendMove({ action: 'finish' })}
        >
          End Match
        </button>
      </div>

      {selectedCard && (
        <div
          className="banner"
          style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}
        >
          <span>
            Selected: <strong>{formatCardLabel(selectedCard)}</strong>
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
            <button
              type="button"
              className="btn-primary btn-compact"
              disabled={!canTakeTurnMove}
              onClick={() => {
                onSendMove({ action: 'play', cardId: selectedCard.id });
                setSelectedCardId(null);
              }}
            >
              Play to Discard
            </button>
            <button
              type="button"
              className="btn-teal btn-compact"
              disabled={!canTakeTurnMove}
              onClick={() => {
                onSendMove({ action: 'reveal', cardId: selectedCard.id });
                setSelectedCardId(null);
              }}
            >
              Reveal
            </button>
            {otherPlayers.length > 0 && (
              <>
                <select
                  className="select"
                  style={{ width: 'auto', minHeight: '44px' }}
                  aria-label="Give card to player"
                  value={effectiveGiveTarget}
                  onChange={(e) => setGiveTargetId(e.target.value)}
                >
                  {otherPlayers.map((pid) => (
                    <option key={pid} value={pid}>
                      {getPlayerName(pid)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn-compact"
                  disabled={!canTakeTurnMove || !effectiveGiveTarget}
                  onClick={() => {
                    onSendMove({
                      action: 'give',
                      cardId: selectedCard.id,
                      targetPlayerId: effectiveGiveTarget,
                    });
                    setSelectedCardId(null);
                  }}
                >
                  Give
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
        {hand.map((card) => {
          const isSelected = selectedCard?.id === card.id;
          return (
            <button
              key={card.id}
              type="button"
              className={isSelected ? 'btn-primary' : ''}
              disabled={!canTakeTurnMove}
              onClick={() =>
                setSelectedCardId(isSelected ? null : card.id)
              }
            >
              {formatCardLabel(card)}
            </button>
          );
        })}
      </div>

      {Array.isArray(v.revealedCards) && v.revealedCards.length > 0 && (
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
          <strong>Revealed:</strong>{' '}
          {v.revealedCards
            .map((r) => `${getPlayerName(r.playerId)}: ${formatCardLabel(r.card)}`)
            .join(' · ')}
        </div>
      )}
    </div>
  );
}

export function GenericMatchView({
  game,
  view,
  canAct,
  movePending,
  onSendMove,
}: GameViewProps) {
  const viewObj =
    view && typeof view === 'object' ? (view as Record<string, unknown>) : null;
  const promptText =
    viewObj &&
    viewObj.currentCard &&
    typeof viewObj.currentCard === 'object' &&
    typeof (viewObj.currentCard as { text?: unknown }).text === 'string'
      ? (viewObj.currentCard as { text: string }).text
      : null;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
        justifyContent: 'space-between',
        overflowY: 'auto',
      }}
    >
      <SvgBoard viewBox="0 0 420 200" ariaLabel={`${game} table`}>
        <rect
          x="10"
          y="10"
          width="400"
          height="180"
          rx="16"
          fill="#141a33"
          stroke="#2d3866"
          strokeWidth="2"
        />
        <text
          x="210"
          y="56"
          textAnchor="middle"
          fill="#e09f3e"
          fontSize="18"
          fontWeight="700"
        >
          {game}
        </text>
        <text x="210" y="102" textAnchor="middle" fill="#f6f7fb" fontSize="14">
          {promptText ? promptText.slice(0, 56) : 'Match active — waiting on move'}
        </text>
      </SvgBoard>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
        <button
          type="button"
          className="btn-primary"
          disabled={!canAct || movePending}
          onClick={() => onSendMove({ type: 'next' })}
        >
          Confirm / Next
        </button>
        <button
          type="button"
          disabled={!canAct || movePending}
          onClick={() => onSendMove({ type: 'pass' })}
        >
          Pass
        </button>
      </div>
    </div>
  );
}
