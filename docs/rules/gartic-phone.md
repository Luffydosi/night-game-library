# Gartic Phone — Official Rules

- **Players:** 2–5 players (simultaneous play).
- **Overview:** Telephone Pictionary! Each player starts a secret album by writing a prompt, then albums rotate around the table step by step—alternating between drawing the previous prompt and captioning the previous drawing—before everyone reveals the full chains in the Showcase.

## Round Flow
1. **Round 0 — Write a Prompt:**
   - Every player begins their own album (`createTelephoneBook`) by writing a funny sentence or picking a starter suggestion.
   - Prompts stay secret; once every player submits, all albums rotate one seat around the table (`getAssignedChainOwner`).
2. **Odd Rounds (1, 3, …) — Draw:**
   - You receive only the immediately preceding text prompt/caption from the album assigned to you.
   - Draw what it describes using strokes on the canvas (`submit_drawing`).
3. **Even Rounds (2, 4, …) — Caption / Guess:**
   - You receive only the immediately preceding drawing from the album assigned to you.
   - Write a caption guessing what the drawing depicts (`submit_guess`).
4. **Completion of Rounds:**
   - Rounds repeat until `players.length` total rounds finish, so every album contains one entry from every player.
   - During gameplay, players never see other albums or earlier entries in their assigned album.

## Showcase & Scoring
- Once all `players.length` rounds finish, the match enters **`showcase`** mode.
- The group steps frame-by-frame (`next_showcase`) through every album chain from original prompt → drawings → captions → final reveal.
- During `showcase`, each player may optionally cast one vote for their favorite album chain (`vote_favorite`), awarding `+1` point to that album's owner.
- The match finishes cleanly (`finish_showcase`, when the last frame of the final album is advanced via `next_showcase`, or as soon as all players have voted).

## Timeouts
- If the turn timer expires during a playing round (`onTimeout`), any missing prompt, fallback sketch, or caption is auto-submitted and the round advances cleanly.
- If the timer expires during `showcase`, it advances the showcase toward completion.

## Setup
- Supports 2–5 players on the authoritative `draw` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/gartic-phone/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
