# ★ Compliment Roulette

## Setup
- Question-card social prompt game for 2–5 players.
- Resolves group `Veg`/`Non-veg` consent (`effectiveMode`; `Non-veg` requires 100% opt-in) and avoids repeating previously seen `cards` (`card_seen`, `packages/games/src/compliment-roulette/rules.ts`).
- `maxTurns` defaults to `targetRounds * players.length` (capped at 12).

## Turn Structure
1. **Spin (`phase = 'spin'`):** Active giver calls `{ type: 'spin' }`, spinning `wheelAngle` to select a `targetPlayerId` and drawing a prompt card (`COMPLIMENT_FALLBACK` or D1 card bank).
2. **Deliver (`phase = 'deliver'`):** Active giver shares/submits `{ type: 'deliver', note }` (may request a group-voted Skip via `{ type: 'skip_accepted' }`).
3. **Thank (`phase = 'thank'`):** Target player sends `{ type: 'thank', reaction }`, advancing turn to next giver.

## Legal & Illegal Moves
- Only the current giver may spin or deliver; only the target player may thank; empty notes are rejected.
- Group-approved skips replace the drawn prompt without losing the giver's turn.

## Scoring
- Non-competitive social bonding game (`nonCompetitive: true` in `buildScoreResult`), rewarding friendly participation without eliminating anyone.

## End Condition
- Ends cleanly after `maxTurns` turns complete (`phase = 'finished'`, `done = true`).

## Tie-Breakers
- All players share participation standing (`nonCompetitive: true`).

## Player Counts & Adaptation
- 2–5 native; 2–3 player sessions default to 2 full cycles (`defaultCycles = 2`).

## Disconnects, Timeouts & Edge Cases
- `onTimeout` auto-completes stalled `spin`, `deliver`, or `thank` steps so inactive/disconnected phones never block the group.
- Exhausted question card banks fall back cleanly to `COMPLIMENT_FALLBACK` (deduplicated per account via `card_seen`).
