import React, { useState } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import { getMaxPullableLayer, type JengaState } from './rules';

export function JengaView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const s = view as JengaState;
  const activePlayer = s.players[s.turnIndex]!;
  const isMyTurn = activePlayer === userId && !s.done && canAct && !movePending;
  const maxLayer = getMaxPullableLayer(s.layers);
  const [selected, setSelected] = useState<{ layer: number; slot: 0 | 1 | 2 } | null>(null);

  const visibleCount = s.layers.length;
  const rowH = 18;
  const svgH = Math.max(360, visibleCount * rowH + 40);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0 }}>
      <div className="banner">
        <span>
          <strong>Jenga</strong> · {s.layers.length} layers · Pulls: {s.pullsCompleted} ·{' '}
          {s.done ? 'Tower Collapsed!' : isMyTurn ? 'Your pull' : `${playerLabel(lobby, activePlayer)}'s pull`}
        </span>
        <span style={{ fontSize: 'var(--text-xs)' }}>{s.lastMessage}</span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg
          viewBox={`0 0 320 ${svgH}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Jenga tower"
          style={{ background: '#0f172a', borderRadius: 12 }}
        >
          {/* Base plinth */}
          <rect x={40} y={svgH - 22} width={240} height={12} rx={3} fill="#475569" />

          {s.layers.map((row, layerIdx) => {
            const y = svgH - 22 - (layerIdx + 1) * rowH;
            const isEven = layerIdx % 2 === 0;
            const pullable = !s.done && layerIdx <= maxLayer;
            return (
              <g key={layerIdx}>
                <text x={18} y={y + 13} fill="#94a3b8" fontSize={10} fontWeight={600}>
                  {layerIdx + 1}
                </text>
                {([0, 1, 2] as const).map((slot) => {
                  const block = row[slot];
                  if (!block) {
                    return (
                      <rect
                        key={slot}
                        x={isEven ? 70 + slot * 62 : 78 + slot * 24}
                        y={y + 2}
                        width={isEven ? 56 : 164}
                        height={rowH - 3}
                        fill="none"
                        stroke="#1e293b"
                        strokeDasharray="3 3"
                        rx={2}
                      />
                    );
                  }
                  const isSel = selected?.layer === layerIdx && selected?.slot === slot;
                  const bx = isEven ? 70 + slot * 62 + block.offset * 18 : 78 + block.offset * 18;
                  const bw = isEven ? 56 : 164;
                  const by = isEven ? y + 2 : y + 2 + (slot - 1) * 2;
                  const fill = isSel
                    ? '#f59e0b'
                    : s.collapsed
                      ? '#dc2626'
                      : isEven
                        ? '#d9a86c'
                        : '#c48d4c';
                  return (
                    <g
                      key={block.id}
                      style={{ cursor: isMyTurn && pullable ? 'pointer' : 'default' }}
                      onClick={() => {
                        if (!isMyTurn || !pullable) return;
                        playGameSfx('tap');
                        vibrateGame(10);
                        setSelected({ layer: layerIdx, slot });
                      }}
                    >
                      <rect
                        x={bx}
                        y={by}
                        width={bw}
                        height={rowH - 4}
                        rx={3}
                        fill={fill}
                        stroke={isSel ? '#ffffff' : '#78350f'}
                        strokeWidth={isSel ? 2 : 1.2}
                      />
                      <line
                        x1={bx + 4}
                        y1={by + 3.5}
                        x2={bx + bw - 4}
                        y2={by + 3.5}
                        stroke={isSel ? '#fef3c7' : '#f5d0a9'}
                        strokeWidth={1}
                        strokeOpacity={0.55}
                        strokeLinecap="round"
                      />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary"
              disabled={!isMyTurn}
              onClick={() => {
                if (selected && s.layers[selected.layer]?.[selected.slot] && selected.layer <= maxLayer) {
                  playGameSfx('move');
                  vibrateGame(16);
                  onSendMove({ type: 'pull', layer: selected.layer, slot: selected.slot });
                  setSelected(null);
                  return;
                }
                // Auto-pick safest available block if tapping quick-pull
                for (let l = maxLayer; l >= 0; l--) {
                  const row = s.layers[l]!;
                  const open = ([1, 0, 2] as const).find((sl) => row[sl] !== null);
                  if (open !== undefined) {
                    playGameSfx('move');
                    vibrateGame(16);
                    onSendMove({ type: 'pull', layer: l, slot: open });
                    return;
                  }
                }
              }}
              style={{ minHeight: 44 }}
            >
              {selected ? `Pull L${selected.layer + 1}-${selected.slot + 1}` : 'Steady Pull'}
            </button>
          </div>
          {s.players.includes(userId) && (
            <button
              type="button"
              className="btn-danger"
              data-action="sdk-forfeit"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'forfeit' })}
              style={{ minHeight: 44 }}
            >
              Tip Tower
            </button>
          )}
        </div>
      ) : (
        <ScorePodium
          players={s.players}
          scores={Object.fromEntries(
            s.players.map((p) => [
              p,
              p === s.collapsedBy ? 0 : p === s.winnerId ? s.pullsCompleted + 10 : s.pullsCompleted,
            ])
          )}
          lobby={lobby}
        />
      )}
    </div>
  );
}
