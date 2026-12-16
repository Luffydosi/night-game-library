import { useEffect, useRef, useState } from 'react';
import type { ChatMessageDto } from '@ngl/engines';
import { resolvePlayerBadge, ShapeIcon } from './PlayerBadge';

const QUICK_REACTIONS = ['👍', '😂', '😮', '🔥', '❤️', '👏'] as const;

export interface ChatPanelProps {
  readonly messages: readonly ChatMessageDto[];
  readonly onSendChat: (kind: 'text' | 'reaction', body: string) => void;
  readonly onClose?: () => void;
  readonly currentUserId?: string;
}

export function ChatPanel({
  messages,
  onSendChat,
  onClose,
  currentUserId,
}: ChatPanelProps) {
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onSendChat('text', text);
    setDraft('');
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
        minWidth: 0,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.55rem 0.75rem',
          borderBottom: '1px solid var(--border-subtle)',
          flexShrink: 0,
        }}
      >
        <strong style={{ fontSize: 'var(--text-sm)' }}>Room Chat</strong>
        {onClose && (
          <button
            type="button"
            className="btn-ghost btn-compact"
            onClick={onClose}
            aria-label="Close chat"
          >
            ✕
          </button>
        )}
      </div>

      <div
        ref={listRef}
        style={{
          flex: '1 1 auto',
          minHeight: 0,
          overflowY: 'auto',
          padding: '0.6rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.45rem',
        }}
      >
        {messages.length === 0 ? (
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
            No messages yet. Say hi or drop a reaction!
          </div>
        ) : (
          messages.map((m, idx) => {
            const badge = resolvePlayerBadge(m.avatar, idx);
            const isSelf = m.userId === currentUserId;
            return (
              <div
                key={m.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.15rem',
                  padding: '0.4rem 0.55rem',
                  borderRadius: 'var(--radius-sm)',
                  background: isSelf
                    ? 'rgba(224, 159, 62, 0.12)'
                    : 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: 'var(--text-xs)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <ShapeIcon shape={badge.shape} color={badge.color} size={12} />
                  <strong>{m.displayName}</strong>
                </div>
                <div
                  style={{
                    fontSize: m.kind === 'reaction' ? '1.35rem' : 'var(--text-sm)',
                    wordBreak: 'break-word',
                  }}
                >
                  {m.body}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div
        style={{
          padding: '0.4rem 0.6rem',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.3rem',
          flexShrink: 0,
        }}
      >
        {QUICK_REACTIONS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            className="btn-compact"
            style={{ flex: '1 1 44px', padding: '0.25rem' }}
            onClick={() => onSendChat('reaction', emoji)}
            aria-label={`React ${emoji}`}
          >
            {emoji}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        style={{
          display: 'flex',
          gap: '0.4rem',
          padding: '0.5rem 0.6rem',
          paddingBottom: 'calc(0.5rem + var(--kb-offset, 0px))',
          borderTop: '1px solid var(--border-subtle)',
          flexShrink: 0,
        }}
      >
        <input
          className="input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Message group..."
          maxLength={300}
          aria-label="Chat message"
        />
        <button type="submit" className="btn-primary">
          Send
        </button>
      </form>
    </div>
  );
}

export interface ChatDrawerProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly messages: readonly ChatMessageDto[];
  readonly onSendChat: (kind: 'text' | 'reaction', body: string) => void;
  readonly currentUserId?: string;
}

export function ChatDrawer({
  open,
  onClose,
  messages,
  onSendChat,
  currentUserId,
}: ChatDrawerProps) {
  if (!open) return null;
  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Room chat drawer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer-panel">
        <ChatPanel
          messages={messages}
          onSendChat={onSendChat}
          onClose={onClose}
          currentUserId={currentUserId}
        />
      </div>
    </div>
  );
}
