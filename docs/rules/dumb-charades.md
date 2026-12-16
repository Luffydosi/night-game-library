# Dumb Charades

- **Slug**: `dumb-charades`
- **Players**: 3–5 (`native`)
- **Engine**: `word`

## Official Rules
1. **Modes**:
   - **4–5 Players (Team Mode)**: Players split into **Team A** and **Team B** and alternate acting turns. Only the active Actor's teammates may guess.
   - **3 Players (Rotating Actor)**: Players take turns acting (`actorIndex`) while the remaining two players race to guess.
2. **Match Length & Objective**: Matches run up to `players.length * 2` turns or until a team (in 4–5p) or player (in 3p) reaches **6 points**.
3. **Acting Phase (`acting`)**:
   - Only the **Actor** sees the `secretPrompt`; guessers see only the **Category** (`Movie`, `Phrase`, or `Idiom`) and **word-count hint** (e.g., `3 words`). Remaining deck cards are never exposed.
   - The Actor acts out the title silently (no speaking, lip-syncing, or writing) in the room or over voice/video call.
   - **Skip Prompt (`skip_prompt`)**: Once per turn, the Actor may swap to a fresh prompt.
   - **Guessing (`guess`)**: Eligible guessers type guesses evaluated server-side via `isFuzzyGuessMatch`. Wrong guesses are logged publicly.
   - **Voice Callout Award (`award_callout`)**: If a teammate guesses aloud on the call, the Actor can click **Guessed by [Player]** to award the point immediately.
   - **Give Up / Timeout (`give_up` / `onTimeout`)**: Ends the turn and transitions to **Reveal** with no points awarded.
4. **Scoring & Reveal (`reveal`)**:
   - Correct guess or callout awards **+2 points** to the guesser (and **+2 team points** in 4–5p Team Mode) and **+1 point** to the Actor.
   - Advancing (`next_turn` or timeout) checks the win condition and rotates to the next Actor.

## Setup
- Supports 3–5 players on the authoritative `prompts` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/dumb-charades/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
