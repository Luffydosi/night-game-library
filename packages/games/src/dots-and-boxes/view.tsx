import type { GameViewProps } from '../views';
import type { DotsAndBoxesMove } from './rules';

const BOX_COLORS = ['bg-rose-500/40', 'bg-sky-500/40', 'bg-emerald-500/40', 'bg-amber-500/40', 'bg-violet-500/40'];

export function DotsAndBoxesView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    hEdges: (number | null)[];
    vEdges: (number | null)[];
    boxes: (number | null)[];
    scores: Record<string, number>;
    currentPlayer: string;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done;

  return (
    <div className="flex flex-col items-center gap-3 p-3 text-slate-100">
      <div className="flex flex-wrap gap-3 text-xs text-slate-300">
        {v.players.map((p) => (
          <span key={p} className={p === v.currentPlayer && !v.done ? 'font-bold text-amber-300' : ''}>
            {p}: {v.scores[p] ?? 0}
          </span>
        ))}
      </div>
      <div className="flex flex-col gap-0.5 rounded-xl bg-slate-900 p-3">
        {Array.from({ length: 5 }, (_, r) => (
          <div key={`row-${r}`} className="flex flex-col gap-0.5">
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 4 }, (_, c) => {
                const hIdx = r * 4 + c;
                const claimed = v.hEdges[hIdx] !== null;
                return (
                  <div key={`h-${hIdx}`} className="flex items-center gap-0.5">
                    <div className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                    <button
                      type="button"
                      disabled={!isMyTurn || claimed}
                      onClick={() => onSendMove({ type: 'edge', kind: 'h', index: hIdx } satisfies DotsAndBoxesMove)}
                      className={`h-2.5 w-10 rounded ${claimed ? 'bg-amber-400' : 'bg-slate-700 hover:bg-slate-500'}`}
                    />
                  </div>
                );
              })}
              <div className="h-2.5 w-2.5 rounded-full bg-slate-200" />
            </div>
            {r < 4 && (
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }, (_, c) => {
                  const vIdx = r * 5 + c;
                  const claimed = v.vEdges[vIdx] !== null;
                  const bIdx = r * 4 + c;
                  const owner = c < 4 ? v.boxes[bIdx] : null;
                  return (
                    <div key={`v-${vIdx}`} className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={!isMyTurn || claimed}
                        onClick={() => onSendMove({ type: 'edge', kind: 'v', index: vIdx } satisfies DotsAndBoxesMove)}
                        className={`h-10 w-2.5 rounded ${claimed ? 'bg-amber-400' : 'bg-slate-700 hover:bg-slate-500'}`}
                      />
                      {c < 4 && (
                        <div className={`h-10 w-10 rounded ${owner !== null && owner !== undefined ? BOX_COLORS[owner % BOX_COLORS.length] : 'bg-slate-950/50'}`} />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
