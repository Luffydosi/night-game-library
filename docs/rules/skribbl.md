# skribbl.io

- **Slug**: `skribbl`
- **Players**: 2–5 (`native`)
- **Engine**: `draw`

## Official Rules
1. **Turn Structure**: A match spans **2 full cycles** of turns (`players.length * 2` turns total; Round 1 and Round 2). Each player serves as the active drawer once per cycle.
2. **Choose a Word (`choose_word`)**: At the start of each turn, the active drawer is privately dealt **3 word choices** (`wordChoices`) and selects 1 (`pick_word`). Other players cannot see the choices. If time runs out, choice 0 is selected automatically.
3. **Draw & Hint (`drawing`)**:
   - The drawer sketches the secret word on the shared canvas using strokes (`add_stroke`, `undo_stroke`, `clear_canvas`), without drawing letters, numbers, or written words.
   - Guessers see the word length and a progressive masked hint (e.g., `_ _ a _ _`). The drawer may reveal up to **2 hint letters** (`reveal_hint`) during the turn (capped below the full word length).
4. **Guessing & Closeness**:
   - Non-drawers submit text guesses (`guess`). Matches are evaluated via fuzzy matching (`isFuzzyGuessMatch`) so minor typos still count.
   - Near-miss guesses display a **"Close!"** closeness indicator in the feed without giving away the answer.
   - Correct guesses are masked in the public guess feed so late guessers cannot see the answer. A player who has guessed correctly cannot submit additional guesses that turn.
5. **Scoring**:
   - Faster correct guessers score more points in order: **100** (1st), **80** (2nd), **60** (3rd), **40** (4th+).
   - The drawer earns **+30 points** per correct guesser.
6. **Turn End & Reveal (`reveal`)**:
   - Drawing ends immediately when all guessers have guessed the word, when the drawer passes (`skip_turn`), or when the timer expires (`onTimeout`).
   - Everyone sees the revealed secret word and round points before advancing via `next_turn`.
7. **Victory**: After all `players.length * 2` turns finish, the player with the highest total score wins (ties share victory).

## Setup
- Supports 2–5 players on the authoritative `draw` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/skribbl/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
