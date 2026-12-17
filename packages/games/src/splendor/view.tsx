import { useState } from 'react';
import type { GameViewProps } from '../views';
import { getDisplayName, UiIcon } from '../shared/BoardArt';
import { formatOutcomeWithNames } from '../shared/ScorePodium';
import {
  canAffordSplendorCard,
  GEM_COLORS,
  type GemColor,
  type SplendorCard,
  type SplendorMove,
  type SplendorNoble,
  type SplendorPlayerState,
  type TokenColor,
} from './rules';

const GEM_META: Record<TokenColor, { label: string; bg: string; ink: string; short: string }> = {
  emerald: { label: 'Emerald', bg: '#10b981', ink: '#06281e', short: 'G' },
  sapphire: { label: 'Sapphire', bg: '#3b82f6', ink: '#ffffff', short: 'U' },
  ruby: { label: 'Ruby', bg: '#ef4444', ink: '#ffffff', short: 'R' },
  diamond: { label: 'Diamond', bg: '#f1f5f9', ink: '#0f172a', short: 'W' },
  onyx: { label: 'Onyx', bg: '#334155', ink: '#f8fafc', short: 'B' },
  gold: { label: 'Gold', bg: '#f59e0b', ink: '#1e1b08', short: 'Au' },
};

export function SplendorView({ view, userId, lobby, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    currentPlayer: string;
    bank: Record<TokenColor, number>;
    deckCounts: { 1: number; 2: number; 3: number };
    open: { 1: (SplendorCard | null)[]; 2: (SplendorCard | null)[]; 3: (SplendorCard | null)[] };
    nobles: SplendorNoble[];
    playerStates: Record<
      string,
      Omit<SplendorPlayerState, 'reserved'> & {
        reserved: Array<{ hidden?: boolean; tier?: number; card?: SplendorCard }>;
      }
    >;
    finalRoundTriggered: boolean;
    done: boolean;
    lastAction: string;
  };

  const [selectedGems, setSelectedGems] = useState<Partial<Record<GemColor, number>>>({});
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const myState = v.playerStates[userId];

  const computeAutoReturn = (nextTokens: Record<TokenColor, number>): Partial<Record<TokenColor, number>> | undefined => {
    const total = Object.values(nextTokens).reduce((a, b) => a + b, 0);
    let excess = Math.max(0, total - 10);
    if (excess === 0) return undefined;
    const ret: Partial<Record<TokenColor, number>> = {};
    for (const k of [...GEM_COLORS, 'gold'] as TokenColor[]) {
      if (excess <= 0) break;
      const drop = Math.min(excess, nextTokens[k]);
      if (drop > 0) {
        ret[k] = drop;
        excess -= drop;
      }
    }
    return ret;
  };

  const toggleGem = (color: GemColor) => {
    setSelectedGems((prev) => {
      const curr = prev[color] ?? 0;
      const distinct = Object.values(prev).filter((n) => (n ?? 0) > 0).length;
      const hasDouble = Object.values(prev).some((n) => n === 2);
      if (curr === 0) {
        if (hasDouble || distinct >= 3) return { [color]: 1 };
        return { ...prev, [color]: 1 };
      }
      if (curr === 1 && distinct === 1 && v.bank[color] >= 4) {
        return { [color]: 2 };
      }
      const next = { ...prev };
      delete next[color];
      return next;
    });
  };

  const confirmGems = () => {
    if (!myState) return;
    const nextTokens = { ...myState.tokens };
    for (const c of GEM_COLORS) nextTokens[c] += selectedGems[c] ?? 0;
    const returnGems = computeAutoReturn(nextTokens);
    onSendMove({ type: 'take_gems', gems: selectedGems, returnGems } satisfies SplendorMove);
    setSelectedGems({});
  };

  const handleReserveOpen = (tier: 1 | 2 | 3, slot: number) => {
    if (!myState) return;
    const nextTokens = { ...myState.tokens };
    if (v.bank.gold > 0) nextTokens.gold += 1;
    const returnGems = computeAutoReturn(nextTokens);
    onSendMove({ type: 'reserve_open', tier, slot, returnGems } satisfies SplendorMove);
  };

  const totalSelected = Object.values(selectedGems).reduce((a, b) => a + (b ?? 0), 0);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.45rem',
        overflowY: 'auto',
        padding: '0.2rem',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.4rem', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
        <span>
          {v.done
            ? 'Match Complete!'
            : isMyTurn
              ? 'Your turn — take gems, reserve, or buy a card'
              : `Waiting for ${getDisplayName(lobby, v.currentPlayer)}`}
          {v.finalRoundTriggered && !v.done ? ' · FINAL ROUND!' : ''}
        </span>
        <span style={{ color: 'var(--accent-primary)' }}>{formatOutcomeWithNames(lobby, v.lastAction) ?? v.lastAction}</span>
      </div>

      {/* Nobles + Bank */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
        {v.nobles.map((n) => (
          <span key={n.id} className="badge" title={n.name} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
            <UiIcon name="crown" size={13} /> {n.points}VP ({GEM_COLORS.filter((c) => n.req[c] > 0).map((c) => `${n.req[c]}${GEM_META[c].short}`).join(' ')})
          </span>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
        {GEM_COLORS.map((c) => {
          const sel = selectedGems[c] ?? 0;
          return (
            <button
              key={c}
              type="button"
              data-gem={c}
              disabled={!isMyTurn || v.bank[c] <= 0}
              onClick={() => toggleGem(c)}
              style={{
                background: GEM_META[c].bg,
                color: GEM_META[c].ink,
                border: sel > 0 ? '3px solid #ffffff' : '1px solid rgba(255,255,255,0.2)',
                padding: '0.35rem 0.6rem',
              }}
            >
              {GEM_META[c].short}: {v.bank[c]} {sel > 0 ? `(+${sel})` : ''}
            </button>
          );
        })}
        <span className="badge" style={{ background: GEM_META.gold.bg, color: GEM_META.gold.ink, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
          <UiIcon name="star" size={13} color="#1e1b08" /> {v.bank.gold}
        </span>
        {isMyTurn && totalSelected > 0 && (
          <button type="button" className="btn-primary" onClick={confirmGems}>
            Take Gems
          </button>
        )}
      </div>

      {/* 3 Tiers of Development Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
        {([3, 2, 1] as const).map((tier) => (
          <div key={tier} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'stretch' }}>
            <span className="badge" style={{ alignSelf: 'center' }}>
              T{tier} ({v.deckCounts[tier]})
            </span>
            {v.open[tier].map((card, slot) => {
              if (!card) {
                return (
                  <div key={`empty-${tier}-${slot}`} className="card" style={{ padding: '0.35rem', minWidth: 96, opacity: 0.4 }}>
                    Empty
                  </div>
                );
              }
              const affordable = myState ? canAffordSplendorCard(myState as unknown as SplendorPlayerState, card) : false;
              const canRes = isMyTurn && (myState?.reserved.length ?? 0) < 3;
              return (
                <div
                  key={card.id}
                  className="card"
                  style={{
                    padding: '0.35rem 0.45rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.25rem',
                    borderColor: affordable && isMyTurn ? 'var(--accent-primary)' : 'var(--border-subtle)',
                    minWidth: 112,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 'var(--text-xs)' }}>
                    <strong>{card.points > 0 ? `${card.points} VP` : '0 VP'}</strong>
                    <span
                      style={{
                        background: GEM_META[card.bonus].bg,
                        color: GEM_META[card.bonus].ink,
                        borderRadius: 4,
                        padding: '0 0.35rem',
                        fontWeight: 800,
                      }}
                    >
                      +{GEM_META[card.bonus].short}
                    </span>
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                    {GEM_COLORS.filter((c) => card.cost[c] > 0)
                      .map((c) => `${card.cost[c]}${GEM_META[c].short}`)
                      .join(' · ')}
                  </div>
                  {isMyTurn && (
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      <button
                        type="button"
                        data-buy={`${tier}-${slot}`}
                        className="btn-compact btn-primary"
                        disabled={!affordable}
                        onClick={() => onSendMove({ type: 'buy_open', tier, slot } satisfies SplendorMove)}
                      >
                        Buy
                      </button>
                      <button
                        type="button"
                        data-reserve={`${tier}-${slot}`}
                        className="btn-compact"
                        disabled={!canRes}
                        onClick={() => handleReserveOpen(tier, slot)}
                      >
                        Res
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Player summary & my reserved cards */}
      {myState && (
        <div className="card" style={{ padding: '0.45rem', display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
          <strong style={{ fontSize: 'var(--text-xs)' }}>You ({myState.points} VP):</strong>
          {([...GEM_COLORS, 'gold'] as TokenColor[]).map((k) => (
            <span key={k} className="badge" style={{ fontSize: '11px' }}>
              {GEM_META[k].short}:{myState.tokens[k]}
              {k !== 'gold' ? ` (+${myState.bonuses[k]})` : ''}
            </span>
          ))}
          {myState.reserved.map((r, i) =>
            r.card ? (
              <button
                key={r.card.id}
                type="button"
                className="btn-compact btn-teal"
                disabled={!isMyTurn || !canAffordSplendorCard(myState as unknown as SplendorPlayerState, r.card)}
                onClick={() => onSendMove({ type: 'buy_reserved', cardId: r.card!.id } satisfies SplendorMove)}
              >
                Buy Res#{i + 1} ({r.card.points}VP)
              </button>
            ) : null,
          )}
        </div>
      )}
    </div>
  );
}
