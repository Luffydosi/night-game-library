import React from 'react';

export interface ScorePodiumProps {
  players: string[];
  scores: Record<string, number>;
  activePlayerId?: string | null;
  highlightMap?: Record<string, string>;
  winnerId?: string | null;
}

export function ScorePodium({
  players,
  scores,
  activePlayerId,
  highlightMap,
  winnerId,
}: ScorePodiumProps): React.ReactElement {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.4rem',
        justifyContent: 'center',
        width: '100%',
        minWidth: 0,
      }}
    >
      {players.map((p) => {
        const isActive = activePlayerId === p;
        const isWinner = winnerId === p;
        const badge = highlightMap?.[p];
        return (
          <div
            key={p}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.35rem 0.65rem',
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
              fontSize: '0.82rem',
              fontWeight: 700,
              color: '#f8fafc',
              minWidth: 0,
            }}
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '110px' }}>
              {p}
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
