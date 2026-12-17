import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import type { KingsCupDrawEvent } from './rules';
import { PlayingCardSvg } from '../shared/CardSvg';
import { ActionButton, PromptInput, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface KingsCupViewData {
  players: string[];
  activePlayerId: string | null;
  phase: 'draw' | 'resolve' | 'finished';
  kingsDrawn: number;
  remainingCount: number;
  tokens: Record<string, number>;
  houseRules: string[];
  questionMasterId: string | null;
  thumbMasterId: string | null;
  currentEvent: KingsCupDrawEvent | null;
  drawnMask: boolean[];
  done: boolean;
  winnerIds: string[] | null;
}

export function KingsCupView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as KingsCupViewData;
  const [customRule, setCustomRule] = useState('');
  const [penaltyTarget, setPenaltyTarget] = useState<string>('');
  const isTurn = v.activePlayerId === userId;
  const evt = v.currentEvent;

  const badges: Record<string, string> = {};
  for (const p of v.players) {
    const tags: string[] = [];
    if (v.questionMasterId === p) tags.push('Q-Master');
    if (v.thumbMasterId === p) tags.push('Thumb');
    if (tags.length > 0) badges[p] = tags.join(' · ');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.tokens}
        lobby={lobby}
        activePlayerId={v.activePlayerId}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="King's Cup"
        badge={`Kings ${v.kingsDrawn}/4 · ${v.remainingCount} in Ring`}
        promptText={
          v.done
            ? `4th King drawn! ${
                v.winnerIds?.length === 1
                  ? `${playerLabel(lobby, v.winnerIds[0])} finishes with fewest Cup tokens!`
                  : 'Cup finale complete!'
              }`
            : v.phase === 'resolve' && evt
            ? `${evt.card.rank}: ${evt.ruleTitle}`
            : isTurn
            ? 'Your turn: pull a card from the Ring of Fire!'
            : `${playerLabel(lobby, v.activePlayerId)} is drawing from the Ring...`
        }
        subText={v.phase === 'resolve' && evt ? evt.ruleDesc : 'Fewest Cup penalty tokens wins.'}
        accentColor="#eab308"
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.85rem',
            flexWrap: 'wrap',
          }}
        >
          <svg
            viewBox="0 0 220 220"
            style={{ width: '100%', maxWidth: '175px', height: 'auto', flexShrink: 0 }}
            aria-label="King's Cup Ring of Fire"
          >
            <circle cx="110" cy="110" r="36" fill="#78350f" stroke="#facc15" strokeWidth="3" />
            <text x="110" y="106" textAnchor="middle" fill="#fef08a" fontSize="11" fontWeight="800">
              CUP
            </text>
            <text x="110" y="122" textAnchor="middle" fill="#fde047" fontSize="13" fontWeight="900">
              {v.kingsDrawn}/4 K
            </text>
            {v.drawnMask.map((drawn, index) => {
              if (drawn) return null;
              const angle = (index / 52) * Math.PI * 2 - Math.PI / 2;
              const cx = 110 + Math.cos(angle) * 84;
              const cy = 110 + Math.sin(angle) * 84;
              const deg = (index / 52) * 360;
              return (
                <rect
                  key={index}
                  x={cx - 6}
                  y={cy - 9}
                  width="12"
                  height="18"
                  rx="2"
                  fill="#A61C2B"
                  stroke="#f8fafc"
                  strokeWidth="0.9"
                  transform={`rotate(${deg} ${cx} ${cy})`}
                />
              );
            })}
          </svg>

          {evt && (
            <PlayingCardSvg
              suit={evt.card.suit}
              rank={evt.card.rank}
              width={72}
              height={102}
            />
          )}
        </div>

        {v.houseRules.length > 0 && (
          <div
            style={{
              padding: '0.4rem 0.6rem',
              borderRadius: '10px',
              background: 'rgba(234,179,8,0.12)',
              border: '1px solid rgba(250,204,21,0.35)',
              fontSize: '0.76rem',
              color: '#fef08a',
            }}
          >
            <strong>House Rules:</strong> {v.houseRules.join(' · ')}
          </div>
        )}

        {v.phase === 'draw' && isTurn && !v.done && (
          <ActionButton
            testId="kc-draw"
            disabled={!canAct || movePending}
            onClick={() => onSendMove({ type: 'draw_card' })}
            variant="primary"
            label="Pull Card from Ring"
          />
        )}

        {v.phase === 'resolve' && isTurn && evt && !v.done && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {evt.card.rank === 'K' && (
              <PromptInput
                testId="kc-king-rule"
                value={customRule}
                onChange={setCustomRule}
                placeholder="Optional house rule (e.g. No saying 'drink'!)"
              />
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', justifyContent: 'center' }}>
              {v.players.map((p) => (
                <button
                  key={p}
                  type="button"
                  data-testid={`kc-target-${p}`}
                  onClick={() => setPenaltyTarget((cur) => (cur === p ? '' : p))}
                  style={{
                    minHeight: '44px',
                    minWidth: '44px',
                    padding: '0.35rem 0.7rem',
                    borderRadius: '10px',
                    border: `1.5px solid ${penaltyTarget === p ? '#facc15' : 'rgba(148,163,184,0.35)'}`,
                    background: penaltyTarget === p ? 'rgba(234,179,8,0.22)' : 'rgba(15,23,42,0.7)',
                    color: '#f8fafc',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {penaltyTarget === p ? `Selected: ${playerLabel(lobby, p)}` : `+1 Token: ${playerLabel(lobby, p)}`}
                </button>
              ))}
            </div>
            <ActionButton
              testId="kc-complete"
              disabled={!canAct || movePending}
              onClick={() => {
                onSendMove({
                  type: 'complete_turn',
                  penaltyPlayerId: penaltyTarget || null,
                  customRule: customRule.trim() || undefined,
                });
                setCustomRule('');
                setPenaltyTarget('');
              }}
              variant="success"
              label={v.kingsDrawn >= 4 ? 'Finish King’s Cup Finale' : 'Complete Prompt · Next Turn'}
            />
          </div>
        )}
      </PromptStage>
    </div>
  );
}
