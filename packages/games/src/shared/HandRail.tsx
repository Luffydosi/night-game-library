import React from 'react';

export interface HandRailProps {
  title?: string;
  wrap?: boolean;
  children: React.ReactNode;
}

export function HandRail({ title, wrap = true, children }: HandRailProps): React.ReactElement {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.35rem',
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        padding: '0.45rem 0.5rem',
        borderRadius: '14px',
        background: 'rgba(15,23,42,0.72)',
        border: '1px solid rgba(255,255,255,0.1)',
        boxSizing: 'border-box',
      }}
    >
      {title && (
        <div
          style={{
            fontSize: '0.74rem',
            fontWeight: 700,
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            color: '#94a3b8',
          }}
        >
          {title}
        </div>
      )}
      <div
        style={{
          display: 'flex',
          flexWrap: wrap ? 'wrap' : 'nowrap',
          overflowX: wrap ? 'visible' : 'auto',
          gap: '0.4rem',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {children}
      </div>
    </div>
  );
}
