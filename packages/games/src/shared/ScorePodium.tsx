import React from 'react';
import type { LobbyPublicState } from '@ngl/engines';

export function buildNameMap(lobby: LobbyPublicState | null | undefined): Record<string, string> {
  const map: Record<string, string> = {};
  if (!lobby) return map;
  for (const p of lobby.players) {
    map[p.userId] = p.displayName || p.username || p.userId;
  }
  return map;
}

export function playerLabel(
  namesOrLobby: Record<string, string> | LobbyPublicState | null | undefined,
  userId: string | null | undefined
): string {
  if (!userId) return 'Player';
  if (!namesOrLobby) return userId;
  if ('players' in namesOrLobby && Array.isArray(namesOrLobby.players)) {
    const found = namesOrLobby.players.find((p) => p.userId === userId);
    return found?.displayName || found?.username || userId;
  }
  return (namesOrLobby as Record<string, string>)[userId] || userId;
}

export function formatOutcomeWithNames(
  lobby: LobbyPublicState | null | undefined,
  text: string | null | undefined
): string | undefined {
  if (!text) return undefined;
  if (!lobby) return text;
  let out = text;
  for (const p of lobby.players) {
    if (p.userId && out.includes(p.userId)) {
      out = out.split(p.userId).join(p.displayName || p.username || p.userId);
    }
  }
  return out;
}

export interface ScorePodiumProps {
  players: string[];
  scores: Record<string, number>;
  lobby?: LobbyPublicState | null;
  activePlayerId?: string | null;
  highlightMap?: Record<string, string>;
  winnerId?: string | null;
}

export function ScorePodium({
  players,
  scores,
  lobby,
  activePlayerId,
  highlightMap,
  winnerId,
}: ScorePodiumProps): React.ReactElement {
  const names = buildNameMap(lobby);
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.28rem',
        justifyContent: 'center',
        width: '100%',
        minWidth: 0,
        flexShrink: 0,
      }}
    >
      {players.map((p) => {
        const isActive = activePlayerId === p;
        const isWinner = winnerId === p;
        const badge = highlightMap?.[p];
        const label = names[p] ?? p;
        return (
          <div
            key={p}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.3rem',
              padding: '0.18rem 0.48rem',
              borderRadius: '999px',
              background: isWinner
                ? 'rgba(16,185,129,0.22)'
                : isActive
                ? 'rgba(245,158,11,0.2)'
                : 'rgba(30,41,59,0.85)',
              border: isWinner
                ? '1.5px solid #34d399'
                : isActive
                ? '1.5px solid #fbbf24'
                : '1px solid rgba(148,163,184,0.28)',
              fontSize: '0.74rem',
              fontWeight: 700,
              color: '#f8fafc',
              minWidth: 0,
            }}
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '110px' }}>
              {label}
            </span>
            <span style={{ color: isWinner ? '#6ee7b7' : '#fbbf24' }}>{scores[p] ?? 0}</span>
            {badge && (
              <span
                style={{
                  fontSize: '0.68rem',
                  padding: '0.1rem 0.35rem',
                  borderRadius: '999px',
                  background: 'rgba(148,163,184,0.2)',
                  color: '#cbd5e1',
                }}
              >
                {badge}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
