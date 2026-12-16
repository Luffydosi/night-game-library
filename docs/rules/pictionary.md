# Pictionary — Official Rules

## Overview
- **Players:** 2–5 players.
  - **4–5 Players (Team Mode):** Players split into **Team A** and **Team B**, alternating turns with one Picturist per team and **All Play** rounds open to both teams.
  - **2–3 Players (Rotating Picturist Mode):** Players rotate as the Picturist each round while all other players race to guess.
- **Objective:** Score **5 points** (or hold the highest score when the maximum round limit is reached) by drawing clues that teammates or opponents can identify before time runs out.

## Categories (5 Classic Decks)
Each round draws a secret prompt from one of the five classic Pictionary categories:
1. **Person/Place/Animal** (`P`) — Famous figures, landmarks, locations, and creatures.
2. **Object** (`O`) — Everyday items, tools, food, and vehicles.
3. **Action** (`A`) — Verbs, sports, hobbies, and physical activities.
4. **Difficult** (`D`) — Abstract concepts, idioms, and tricky multi-word clues.
5. **All Play** (`AP`) — Open round where every eligible guesser across all teams may guess simultaneously.

## Setup
- Shuffle each category deck.
- In **4–5 player** games, divide players evenly into **Team A** and **Team B** (3v2 at 5 players). Both teams start at `0` points; target score is `5`.
- In **2–3 player** games, every player starts at `0` points; target score is `5`.

## Round Flow
1. **Secret Prompt:** The active Picturist privately receives the **Category** and **Secret Word/Phrase**. Guessers only see the **Category** and **letter count** (`wordLength`) clue. Remaining cards in the deck are never exposed to any player.
2. **Drawing Phase (60s round timer):**
   - The Picturist sketches on the shared canvas using strokes (color & brush width), Undo, Clear, or Quick Doodle.
   - **No letters, numbers, or verbal hints:** Sketches must convey the clue visually without writing letters, digits, or speaking the answer.
   - **Guessing:**
     - In **4–5 player Team Mode**, only the active Picturist's teammates may submit guesses on standard rounds; on **All Play** rounds, guessers on **both teams** race to guess first.
     - In **2–3 player Mode**, all non-drawing players may submit guesses.
   - **Fuzzy Matching:** Guesses are evaluated server-side with `isFuzzyGuessMatch`, accepting case-insensitive matches, punctuation differences, and minor typos.
   - Incorrect guesses are logged publicly (without leaking the secret word).
   - The Picturist may skip the card (`pass_round`), or the round timer (`onTimeout`) ends the drawing phase.
3. **Scoring & Reveal Phase:**
   - **Correct Guess:**
     - **4–5 Players (Team Mode):** Guessing team earns **+1 team point** (and in All Play, both the guessing team's guesser and the Picturist receive credit on individual tallies).
     - **2–3 Players (Rotating Mode):** Guesser earns **+2 points**; Picturist earns **+1 point**.
   - **Pass / Timeout:** No points are awarded and the secret word is revealed to all players.
4. **Next Round & Win Condition:**
   - From the Reveal phase, advancing (`next_round` or `onTimeout`) checks whether any team (in 4–5p) or player (in 2–3p) has reached **5 points**, or if the round limit (`maxRounds`) has been reached.
   - If reached, the match finishes and winners are declared; otherwise, the next Picturist takes over and the category advances.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/pictionary/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
