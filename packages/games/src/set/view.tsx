import { useState } from 'react';
import type { GameViewProps } from '../views';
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
    const x = idx * 24 + 6;
    if (card.shape === 'oval') {
      return <rect key={idx} x={x} y={6} width={16} height={32} rx={8} fill={fill} stroke={color} strokeWidth={2.5} />;
    }
    if (card.shape === 'diamond') {
      return (
        <polygon
          key={idx}
          points={`${x + 8},5 ${x + 16},22 ${x + 8},39 ${x},22`}
          fill={fill}
          stroke={color}
          strokeWidth={2.5}
        />
      );
    }
    return (
      <path
        key={idx}
        d={`M${x + 4},7 C${x + 16},12 ${x + 2},28 ${x + 12},37 C${x + 4},35 ${x + 12},18 ${x + 2},9 Z`}
        fill={fill}
        stroke={color}
        strokeWidth={2.5}
      />
    );
  };

  const width = card.count * 24 + 4;
  return (
    <svg viewBox={`0 0 ${width} 44`} className="h-10 w-auto">
      <defs>
        <pattern id={patternId} width="4" height="4" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="4" stroke={color} strokeWidth="2" />
        </pattern>
      </defs>
      {Array.from({ length: card.count }, (_, i) => shapeEl(i))}
    </svg>
  );
}

export function SetView({ view, onSendMove }: GameViewProps) {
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
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [prev[1]!, prev[2]!, id];
      return [...prev, id];
    });
  };

  const submitSet = () => {
    if (selected.length !== 3) return;
    onSendMove({ type: 'claim_set', cardIds: [selected[0]!, selected[1]!, selected[2]!] } satisfies SetMove);
    setSelected([]);
  };

  return (
    <div className="flex flex-col gap-3 p-3 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span>Stock: {v.stockCount}</span>
        <span>{v.lastAction}</span>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        {v.players.map((p) => (
          <span key={p} className="rounded bg-slate-800 px-2 py-1">
            {p}: <strong>{v.scores[p] ?? 0}</strong>
          </span>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {v.table.map((card) => {
          const isSel = selected.includes(card.id);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => toggle(card.id)}
              className={`flex items-center justify-center rounded-lg border p-2 transition ${
                isSel ? 'border-amber-400 bg-slate-800 ring-2 ring-amber-400' : 'border-slate-700 bg-slate-900'
              }`}
            >
              <SetShapeSvg card={card} />
            </button>
          );
        })}
      </div>

      {!v.done && (
        <button
          type="button"
          disabled={selected.length !== 3}
          onClick={submitSet}
          className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-40"
        >
          Claim Set ({selected.length}/3)
        </button>
      )}
    </div>
  );
}
