# ★ Memory Lane

## Setup
- Non-competitive nostalgic prompt game for 2–5 players.
- Resolves group `Veg`/`Non-veg` opt-in (`effectiveMode`) and draws unseen memory prompts via shared question engine (`packages/games/src/memory-lane/rules.ts`).

## Turn Structure
1. **Share (`phase = 'share'`):** Each player submits `{ type: 'share_memory', text }` privately (nobody sees others' answers until everyone finishes submitting). Group Skip (`skip_accepted`) draws a replacement prompt.
2. **Reveal (`phase = 'reveal'`):** All submissions appear together in the shared Memory Album entry; `{ type: 'next_memory' }` draws the next round's prompt.

## Legal & Illegal Moves
- Empty submissions, double submissions in one round, or advancing before everyone submits are rejected.
- Pending `submissions` stay masked from other players' views during `share`!

## Scoring
- Each player earns +1 participation point per completed memory round (`nonCompetitive: true` in `buildScoreResult`). Unanimous album approvals persist via `/api/memory-album`.

## End Condition
- Finishes once `round >= maxRounds` (`phase = 'finished'`, `done = true`).

## Tie-Breakers
- Non-competitive cooperative storytelling (`nonCompetitive: true`).

## Player Counts & Adaptation
- 2–5 native.

## Disconnects, Timeouts & Edge Cases
- `onTimeout` auto-fills missing memory entries if needed and reveals the round cleanly.
- Exhausted bank falls back cleanly to `MEMORY_LANE_FALLBACK` without crash.
