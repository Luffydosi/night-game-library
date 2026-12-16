# Cluedo — Official Rules

- **Players:** 3–5 players.
- **Components:**
  - 6 Suspects (`Miss Scarlett`, `Colonel Mustard`, `Mrs. White`, `Reverend Green`, `Mrs. Peacock`, `Professor Plum`).
  - 6 Weapons (`Candlestick`, `Dagger`, `Lead Pipe`, `Revolver`, `Rope`, `Wrench`).
  - 9 Rooms (`Kitchen`, `Ballroom`, `Conservatory`, `Dining Room`, `Billiard Room`, `Library`, `Lounge`, `Hall`, `Study`) with secret corner passages (`Kitchen ↔ Study`, `Lounge ↔ Conservatory`).
- **Setup:** 1 Suspect, 1 Weapon, and 1 Room are sealed secretly in the **Case File** (never visible to any client). The remaining 18 cards are shuffled and dealt to players.
- **Turn Flow:**
  1. **Move:** Roll `2d6` to enter an adjacent/reachable room, use a Secret Passage if starting in a corner room, or stay if pulled in by another player's suggestion.
  2. **Suggest (when inside a room):** Name the current Room + any Suspect + any Weapon. That Suspect token moves into the room. Clockwise, the first rival holding at least one named card must secretly choose **1 matching card** to reveal **only** to the suggester.
  3. **Accuse (optional):** Name any Suspect, Weapon, and Room against the Case File. If exact match, you **win immediately**! If wrong, you are **eliminated** from moving/winning (you continue refuting clockwise). If only 1 active player remains, they win.
- **Hidden Information:** `caseFile`, rival `hands`, pending refutation card choices, and `lastRefutation` details are strictly stripped from non-authorized player views.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/cluedo/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
