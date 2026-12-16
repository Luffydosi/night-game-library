# Wavelength

- **Slug**: `wavelength`
- **Players**: 2–5 (`official-expansion`: 4–5 teams, 2–3 co-op mode)
- **Engine**: `secret`

## Official Rules
1. **Spectrum & Target Dial (`0..100`)**:
   - Each round draws a Spectrum Card with two opposing concepts (e.g., `Cold` ↔ `Hot`, `Underrated` ↔ `Overrated`).
   - A hidden **4-point Bullseye** `target` (`8..92`) is placed on the semicircular `0..100` wheel:
     - **±3** (`|target - guess| <= 3`): **4 pts** (Bullseye)
     - **±9** (`|target - guess| <= 9`): **3 pts**
     - **±15** (`|target - guess| <= 15`): **2 pts**
     - **Elsewhere**: **0 pts**
2. **Modes**:
   - **4–5 Players (`teams` mode)**: Players split into **Left Team** and **Right Team** and alternate turns with a rotating **Psychic** on the active team. First team to **10 points** wins (capped at 4 full rounds / 8 alternating turns; highest score wins at cap).
   - **2–3 Players (`coop` mode)**: Players work together across `players.length * 2` turns (4 turns at 2p aiming for **10+ points**; 6 turns at 3p aiming for **14+ points**), rotating the **Psychic** each turn.
3. **Turn Sequence**:
   - **Clue (`clue`)**: Only the active **Psychic** sees the hidden target wedges behind the teal screen and submits a written clue (`give_clue`).
   - **Dial (`guess`)**: Active **Guessers** (teammates of the Psychic in `teams` mode; all non-Psychic players in `coop` mode) discuss and move the red dial needle (`set_dial` / `lock_guess`) along `0..100`, then lock their guess.
   - **Side Bet (`side_bet`, `teams` mode only)**: After the dial locks, the opposing team predicts whether the hidden target center lies `'left'` or `'right'` of the needle (`predict_side`). If they guess correctly **and** the active team did not score a 4-point Bullseye, the opposing team earns **+1 bonus point**.
   - **Reveal (`reveal`)**: The teal screen opens to reveal the target wedges, dial score, and any side-bet bonus. Any seated player advances (`next_round`).
4. **Hidden Information**:
   - Before `reveal` (or `finished`), `target` and round scoring breakdowns are visible **only** to the active `psychicId` (`null` for Guessers, Opponents, and Spectators).

## Setup
- Supports 2–5 players on the authoritative `secret` engine (official-expansion mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/wavelength/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
