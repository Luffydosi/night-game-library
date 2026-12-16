import React from 'react';

export interface PromptStageProps {
  title: string;
  badge?: string;
  level?: string;
  mode?: string;
  roundText?: string;
  promptText: string;
  subText?: string;
  hiddenSecret?: boolean;
  hiddenLabel?: string;
  accentColor?: string;
  children?: React.ReactNode;
}

export function PromptStage({
  title,
  badge,
  level,
  mode,
  roundText,
  promptText,
  subText,
  hiddenSecret,
  hiddenLabel,
  accentColor = '#f59e0b',
  children,
}: PromptStageProps): React.ReactElement {
  return (
    <div
      data-testid="prompt-stage"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'clamp(0.5rem, 1.5vh, 0.9rem)',
        width: '100%',
        maxWidth: '640px',
        minWidth: 0,
        margin: '0 auto',
        padding: 'clamp(0.65rem, 2vw, 1.15rem)',
        borderRadius: '18px',
        background: 'linear-gradient(155deg, rgba(30,41,59,0.94), rgba(15,23,42,0.98))',
        border: `1.5px solid ${accentColor}55`,
        boxShadow: `0 12px 32px rgba(0,0,0,0.38)`,
        boxSizing: 'border-box',
        color: '#f8fafc',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.4rem',
          minWidth: 0,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.35rem', minWidth: 0 }}>
          <span
            style={{
              fontSize: 'clamp(0.72rem, 1.8vw, 0.85rem)',
              fontWeight: 800,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: accentColor,
            }}
          >
            {title}
          </span>
          {badge && (
            <span
              style={{
                padding: '0.15rem 0.5rem',
                borderRadius: '999px',
                fontSize: '0.72rem',
                fontWeight: 700,
                background: `${accentColor}26`,
                color: accentColor,
                border: `1px solid ${accentColor}55`,
              }}
            >
              {badge}
            </span>
          )}
          {level && (
            <span
              style={{
                padding: '0.15rem 0.5rem',
                borderRadius: '999px',
                fontSize: '0.7rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                background: 'rgba(148,163,184,0.16)',
                color: '#e2e8f0',
              }}
            >
              {level}
            </span>
          )}
          {mode && (
            <span
              style={{
                padding: '0.15rem 0.5rem',
                borderRadius: '999px',
                fontSize: '0.7rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                background: mode === 'nonveg' ? 'rgba(244,63,94,0.2)' : 'rgba(16,185,129,0.2)',
                color: mode === 'nonveg' ? '#fda4af' : '#6ee7b7',
              }}
            >
              {mode === 'nonveg' ? 'Non-Veg' : 'Veg'}
            </span>
          )}
        </div>
        {roundText && (
          <span
            style={{
              fontSize: '0.76rem',
              fontWeight: 700,
              color: '#94a3b8',
              whiteSpace: 'nowrap',
            }}
          >
            {roundText}
          </span>
        )}
      </div>

      <div
        style={{
          padding: 'clamp(0.75rem, 2.2vh, 1.35rem) clamp(0.7rem, 2vw, 1.2rem)',
          borderRadius: '14px',
          background: hiddenSecret
            ? 'repeating-linear-gradient(45deg, rgba(30,41,59,0.85), rgba(30,41,59,0.85) 10px, rgba(15,23,42,0.85) 10px, rgba(15,23,42,0.85) 20px)'
            : 'rgba(15, 23, 42, 0.72)',
          border: '1px solid rgba(255,255,255,0.1)',
          textAlign: 'center',
          minWidth: 0,
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: 'clamp(0.95rem, 2.4vw, 1.28rem)',
            fontWeight: 700,
            lineHeight: 1.4,
            wordBreak: 'break-word',
            color: hiddenSecret ? '#cbd5e1' : '#ffffff',
          }}
        >
          {hiddenSecret ? hiddenLabel ?? 'Hidden from this viewer' : promptText}
        </p>
        {subText && !hiddenSecret && (
          <p
            style={{
              margin: '0.45rem 0 0',
              fontSize: 'clamp(0.78rem, 1.9vw, 0.92rem)',
              color: '#94a3b8',
              lineHeight: 1.35,
              wordBreak: 'break-word',
            }}
          >
            {subText}
          </p>
        )}
      </div>

      {children && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
            width: '100%',
            minWidth: 0,
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export interface ActionButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'success';
  testId?: string;
}

export function ActionButton({
  label,
  onClick,
  disabled,
  variant = 'primary',
  testId,
}: ActionButtonProps): React.ReactElement {
  const palette: Record<NonNullable<ActionButtonProps['variant']>, { bg: string; fg: string; border: string }> = {
    primary: { bg: '#f59e0b', fg: '#0f172a', border: '#fbbf24' },
    secondary: { bg: 'rgba(51,65,85,0.85)', fg: '#f8fafc', border: 'rgba(148,163,184,0.4)' },
    danger: { bg: 'rgba(225,29,72,0.9)', fg: '#ffffff', border: '#fb7185' },
    success: { bg: '#10b981', fg: '#062e24', border: '#34d399' },
  };
  const colors = palette[variant];
  return (
    <button
      type="button"
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
      style={{
        minHeight: '44px',
        minWidth: '44px',
        padding: '0.55rem 0.95rem',
        borderRadius: '12px',
        border: `1.5px solid ${colors.border}`,
        background: disabled ? 'rgba(51,65,85,0.45)' : colors.bg,
        color: disabled ? '#94a3b8' : colors.fg,
        fontWeight: 700,
        fontSize: 'clamp(0.84rem, 2vw, 0.96rem)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.65 : 1,
        lineHeight: 1.2,
        textAlign: 'center',
        flex: '1 1 auto',
      }}
    >
      {label}
    </button>
  );
}

export interface PromptInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  testId?: string;
}

export function PromptInput({
  value,
  onChange,
  placeholder,
  disabled,
  testId,
}: PromptInputProps): React.ReactElement {
  return (
    <input
      type="text"
      data-testid={testId}
      value={value}
      disabled={disabled}
      placeholder={placeholder}
      onChange={(e) => {
        const tgt = e.target as unknown as { value?: string };
        onChange(tgt.value ?? '');
      }}
      style={{
        flex: '1 1 180px',
        minHeight: '44px',
        fontSize: '16px',
        padding: '0.45rem 0.7rem',
        borderRadius: '10px',
        border: '1px solid rgba(148,163,184,0.4)',
        background: '#0f172a',
        color: '#f8fafc',
        width: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
      }}
    />
  );
}
