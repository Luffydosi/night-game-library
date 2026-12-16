# ★ Lifeboat Story

## Setup
- Supported players: 2–5.
- Levels: `easy` (practical survival items), `medium` (improvised household items), `hard` (absurd comedy items).
- Server draws an unused scenario from `DISASTERS` and deals one unique survival item per seated player (`packages/games/src/lifeboat-story/rules.ts`).

## Turn Structure
1. **Pitch (`phase = 'pitch'`):** Players view the disaster and their item, then submit `{ type: 'submit_pitch', pitch }` arguing why they belong on the lifeboat.
2. **Vote (`phase = 'vote'`):** Once all pitches are submitted, players vote `{ type: 'vote_save', targetId }` for who gets saved.
3. **Reveal (`phase = 'reveal'`):** Top voted survivor(s) gain survival points (`resolveVotes`); advance via `{ type: 'next_disaster' }`.

## Legal & Illegal Moves
- Empty pitches, duplicate submissions in the same phase, invalid `targetId`, or moves outside active phase are rejected.

## Scoring
- Players voted onto the lifeboat earn +1 survival point per round (`scores`), mapped to Night Points on match end (`buildScoreResult`).

## End Condition
- Completes after `maxRounds` disasters resolve (`done = true`).

## Tie-Breakers
- Tied survival votes save all tied front-runners in `roundSurvivors`; tied final scores share top Night Points placement.

## Player Counts & Adaptation
- 2–5 native; no player elimination across rounds so everyone stays engaged.

## Disconnects, Timeouts & Edge Cases
- `onTimeout` auto-fills missing pitches/votes with deterministic fallbacks and resolves the round without hanging.
- Reconnecting restores items, pitches, and votes seamlessly within 2 minutes. `match_abort` exits cleanly.
