import { useState, type CSSProperties } from 'react';
import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { UnoCardSvg } from '../shared/CardSvg';
import { formatOutcomeWithNames } from '../shared/ScorePodium';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import type { UnoCard, UnoColor, UnoMove } from './rules';

const UNO_COLORS: UnoColor[] = ['red', 'yellow', 'green', 'blue'];

const BG_CLASS: Record<UnoColor | 'wild', string> = {
  red: 'bg-red-600',
  yellow: 'bg-amber-500 text-slate-950',
  green: 'bg-emerald-600',
  blue: 'bg-sky-600',
  wild: 'bg-slate-800 border-amber-400',
};

const UNO_STYLE: Record<UnoColor | 'wild', CSSProperties> = {
  red: { background: '#d72600', color: '#ffffff', borderColor: '#fca5a5' },
  yellow: { background: '#ecd407', color: '#0f172a', borderColor: '#fef08a' },
  green: { background: '#379711', color: '#ffffff', borderColor: '#86efac' },
  blue: { background: '#0956bf', color: '#ffffff', borderColor: '#7dd3fc' },
  wild: { background: '#18181b', color: '#ffffff', borderColor: '#fbbf24' },
};

function toSvgValue(val: string): '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'skip' | 'reverse' | 'draw2' | 'wild' | 'wild4' {
  if (val === 'skip' || val === 'reverse' || val === 'draw2' || val === 'wild' || val === 'wild4') return val;
  if (val >= '0' && val <= '9') return val as '0';
  return '0';
}

export function UnoView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    currentPlayer: string;
    hands: Record<string, UnoCard[] | number>;
    stockCount: number;
    topDiscard: UnoCard;
    activeColor: UnoColor;
    drawnPlayableId: string | null;
    pendingWild4: { playedBy: string; targetPlayer: string } | null;
    unoVulnerable: string | null;
    scores: Record<string, number>;
    round: number;
    lastAction: string;
    done: boolean;
  };
  const [wildColor, setWildColor] = useState<UnoColor>('red');
  const myHand = Array.isArray(v.hands[userId]) ? (v.hands[userId] as UnoCard[]) : [];
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;

  return (
    <div className="game-stage-col" style={{ justifyContent: 'center' }}>
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>UNO</strong> · Rd {v.round} · Turn: <strong>{getDisplayName(lobby, v.currentPlayer)}</strong>
        </span>
        <span>
          Active: <strong style={{ textTransform: 'uppercase', color: '#fde047' }}>{v.activeColor}</strong> · Stock: {v.stockCount}
        </span>
      </div>
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--accent-primary)', textAlign: 'center' }}>
        {formatOutcomeWithNames(lobby, v.lastAction)}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '0.75rem' }}>
        <div
          className={`rounded-lg border ${BG_CLASS[v.topDiscard.color]}`}
          style={{
            ...UNO_STYLE[v.topDiscard.color],
            borderWidth: 2,
            borderStyle: 'solid',
            borderRadius: 12,
            padding: '0.45rem 0.6rem',
            display: 'inline-flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.2rem',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <UnoCardSvg
            color={v.topDiscard.color}
            value={toSvgValue(v.topDiscard.value)}
            chosenColor={v.topDiscard.color === 'wild' ? v.activeColor : undefined}
            width={58}
            height={84}
          />
          <span style={{ fontSize: '0.7rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {v.topDiscard.value}
          </span>
        </div>

        {isMyTurn && !v.pendingWild4 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                playGameSfx('card');
                onSendMove({ type: 'draw_card' } satisfies UnoMove);
              }}
            >
              Draw
            </button>
            {v.drawnPlayableId && (
              <button
                type="button"
                onClick={() => {
                  playGameSfx('tap');
                  onSendMove({ type: 'pass_drawn' } satisfies UnoMove);
                }}
              >
                Pass
              </button>
            )}
          </div>
        )}
      </div>

      {v.pendingWild4 && v.pendingWild4.targetPlayer === userId && (
        <div className="wrap-controls" style={{ padding: '0.45rem', background: 'rgba(239,68,68,0.16)', borderRadius: 10, border: '1px solid #ef4444' }}>
          <button
            type="button"
            className="btn-danger"
            onClick={() => {
              playGameSfx('alert');
              onSendMove({ type: 'accept_wild4' } satisfies UnoMove);
            }}
          >
            Accept +4
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              playGameSfx('tap');
              onSendMove({ type: 'challenge_wild4' } satisfies UnoMove);
            }}
          >
            Challenge Bluff
          </button>
        </div>
      )}

      <div className="wrap-controls">
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>Wild color:</span>
        {UNO_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              playGameSfx('tap');
              setWildColor(c);
            }}
            className={BG_CLASS[c]}
            style={{
              ...UNO_STYLE[c],
              textTransform: 'uppercase',
              fontWeight: 800,
              fontSize: 'var(--text-xs)',
              outline: wildColor === c ? '3px solid #ffffff' : undefined,
              opacity: wildColor === c ? 1 : 0.72,
            }}
          >
            {c}
          </button>
        ))}
        {myHand.length <= 2 && (
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              playGameSfx('alert');
              vibrateGame(25);
              onSendMove({ type: 'call_uno' } satisfies UnoMove);
            }}
          >
            UNO!
          </button>
        )}
        {v.unoVulnerable && v.unoVulnerable !== userId && (
          <button
            type="button"
            className="btn-danger"
            onClick={() => {
              playGameSfx('alert');
              onSendMove({ type: 'catch_uno', targetId: v.unoVulnerable! } satisfies UnoMove);
            }}
          >
            Catch {getDisplayName(lobby, v.unoVulnerable)}!
          </button>
        )}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.4rem', width: '100%' }}>
        {myHand.map((c) => (
          <button
            key={c.id}
            type="button"
            disabled={!isMyTurn}
            onClick={() => {
              playGameSfx('card');
              vibrateGame(14);
              onSendMove({
                type: 'play_card',
                cardId: c.id,
                chosenColor: c.color === 'wild' ? wildColor : undefined,
              } satisfies UnoMove);
            }}
            className={`playing-card-btn ${BG_CLASS[c.color]}`}
            style={{
              ...UNO_STYLE[c.color],
              borderWidth: 2,
              borderStyle: 'solid',
              gap: '0.15rem',
            }}
          >
            <UnoCardSvg
              color={c.color}
              value={toSvgValue(c.value)}
              width={46}
              height={66}
            />
            <span style={{ fontSize: '0.68rem', fontWeight: 900, textTransform: 'uppercase' }}>{c.value}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
