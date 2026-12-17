import { useState } from 'react';
import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { formatOutcomeWithNames } from '../shared/ScorePodium';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import type { SetCard, SetMove } from './rules';

const COLOR_HEX: Record<SetCard['color'], string> = {
  red: '#ef4444',
  green: '#22c55e',
  purple: '#a855f7',
};

function SetShapeSvg({ card }: { card: SetCard }) {
  const color = COLOR_HEX[card.color];
  const patternId = `stripe-${card.color}`;
  const fill =
    card.shading === 'solid'
      ? color
      : card.shading === 'striped'
        ? `url(#${patternId})`
        : 'transparent';

  const shapeEl = (idx: number) => {
    const x = idx * 26 + 6;
    if (card.shape === 'oval') {
      return <rect key={idx} x={x} y={6} width={18} height={34} rx={9} fill={fill} stroke={color} strokeWidth={2.6} />;
    }
    if (card.shape === 'diamond') {
      return (
        <polygon
          key={idx}
          points={`${x + 9},5 ${x + 18},23 ${x + 9},41 ${x},23`}
          fill={fill}
          stroke={color}
          strokeWidth={2.6}
          strokeLinejoin="round"
        />
      );
    }
    return (
      <path
        key={idx}
        d={`M${x + 4},7 C${x + 17},12 ${x + 2},29 ${x + 13},39 C${x + 4},37 ${x + 13},18 ${x + 2},9 Z`}
        fill={fill}
        stroke={color}
        strokeWidth={2.6}
        strokeLinejoin="round"
      />
    );
  };

  const width = card.count * 26 + 4;
  return (
    <svg viewBox={`0 0 ${width} 46`} style={{ height: 42, width: 'auto', maxWidth: '100%' }} aria-hidden="true">
      <defs>
        <pattern id={patternId} width="4" height="4" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="4" stroke={color} strokeWidth="2" />
        </pattern>
      </defs>
      {Array.from({ length: card.count }, (_, i) => shapeEl(i))}
    </svg>
  );
}

export function SetView({ view, lobby, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    table: SetCard[];
    stockCount: number;
    scores: Record<string, number>;
    lastAction: string;
    done: boolean;
  };
  const [selected, setSelected] = useState<string[]>([]);

  const toggle = (id: string) => {
    if (v.done) return;
    playGameSfx('tap');
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [prev[1]!, prev[2]!, id];
      return [...prev, id];
    });
  };

  const submitSet = () => {
    if (selected.length !== 3) return;
    playGameSfx('card');
    vibrateGame(16);
    onSendMove({ type: 'claim_set', cardIds: [selected[0]!, selected[1]!, selected[2]!] } satisfies SetMove);
    setSelected([]);
  };

  return (
    <div className="game-stage-col" style={{ justifyContent: 'center' }}>
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>SET</strong> · Stock: {v.stockCount} · {formatOutcomeWithNames(lobby, v.lastAction)}
        </span>
        <span style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
          {v.players.map((p) => (
            <span key={p} className="badge">
              {getDisplayName(lobby, p)}: {v.scores[p] ?? 0}
            </span>
          ))}
        </span>
      </div>

      <div className="set-grid grid grid-cols-3">
        {v.table.map((card) => {
          const isSel = selected.includes(card.id);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => toggle(card.id)}
              aria-pressed={isSel}
              aria-label={`${card.count} ${card.shading} ${card.color} ${card.shape}`}
              style={{
                minHeight: 58,
                padding: '0.4rem 0.25rem',
                borderRadius: 12,
                background: isSel ? '#fefce8' : '#ffffff',
                border: isSel ? '3px solid #f59e0b' : '2px solid #cbd5e1',
                boxShadow: isSel ? '0 0 0 2px rgba(245,158,11,0.45), 0 6px 14px rgba(0,0,0,0.35)' : '0 4px 10px rgba(0,0,0,0.28)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <SetShapeSvg card={card} />
            </button>
          );
        })}
      </div>

      {!v.done && (
        <div className="wrap-controls">
          <button
            type="button"
            className="btn-primary"
            disabled={selected.length !== 3}
            onClick={submitSet}
          >
            Claim Set ({selected.length}/3)
          </button>
        </div>
      )}
    </div>
  );
}
