# A Fake Artist Goes to New York

- **Slug**: `fake-artist`
- **Players**: 3–5 (`native`: 5p uses a rotating Question Master; 3–4p uses App-QM)
- **Engine**: `draw`

## Official Rules
1. **Roles & Secret Word**:
   - **5 Players**: One player acts as the **Question Master (QM)** (rotating each round). The QM picks a **Category** and a **Secret Word** (or deals a curated preset). Of the 4 remaining **Artists**, 3 secretly receive the Secret Word and 1 secretly receives **"X"** as the **Fake Artist**.
   - **3–4 Players (App-QM)**: The app acts as Question Master and automatically deals an unseen **Category** and **Secret Word**. All 3–4 players are **Artists** (1 Fake Artist receiving **"X"**, and 2–3 Real Artists).
2. **Two Rounds of Drawing**:
   - Every Artist is assigned a distinct marker color.
   - Over **2 drawing rounds** (`2 × artists` total turns), each Artist takes a turn adding **exactly 1 continuous stroke** to the shared canvas without lifting the pen.
   - Real Artists want to prove they know the Secret Word without making it too obvious to the Fake Artist. The Fake Artist wants to blend in and deduce the word from the Category and others' strokes.
3. **Accusation Vote**:
   - After all `2 × artists` strokes are drawn, all Artists simultaneously vote (`vote_suspect`) for who they believe is the Fake Artist (you cannot vote for yourself; the QM does not vote).
   - Votes remain hidden until every Artist has voted.
4. **Final Guess & Scoring**:
   - **Fake Artist Escapes**: If the Fake Artist does **not** receive the strict plurality of votes (either someone else receives more votes, or the top vote count is tied), the Fake Artist escapes! The Fake Artist (and the QM, if present) each score **+2 points**.
   - **Fake Artist Caught**: If the Fake Artist receives the strict most votes, they are caught and get **1 final chance** (`guess_word`) to name the Secret Word:
     - **Correct Guess**: The Fake Artist (and the QM, if present) each score **+2 points**.
     - **Wrong Guess**: Every Real Artist scores **+1 point**.
5. **Match End**:
   - Play continues across rounds (rotating QM in 5-player games) until a player reaches **4 points** or **`players.length` rounds** are completed. Highest total score wins.

## Setup
- Supports 3–5 players on the authoritative `draw` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/fake-artist/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
