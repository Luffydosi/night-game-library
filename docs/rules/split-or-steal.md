# Split or Steal

- **Slug:** `split-or-steal`
- **Engine:** `secret`
- **Players:** 2 active players (3–5 supported via Winner Stays rotation in RoomDO)
- **Section:** 8, 14

## Official Rules (*Golden Balls* Format)
1. Two active players compete across **3 escalating jackpot rounds** (`100`, `200`, `400` points; configurable via `targetRounds`). Spectators see round progress and locked statuses but never secret ball choices.
2. Each round opens in the `decide` phase. Players may negotiate in chat or voice call before secretly choosing their Golden Ball: **Split** or **Steal**.
3. Server keeps both choices strictly hidden (`ownChoice` shown only to the chooser; opponents and spectators see only whether each player has locked in).
4. Once both players lock in, both balls open simultaneously (`reveal` phase):
   - **Both Split:** Each player wins `50%` of the round pot.
   - **One Steals, One Splits:** The stealer wins `100%` of the round pot; the splitter wins `0`.
   - **Both Steal:** Both walk away with `0` for that round.
5. After the final round, highest total winnings wins (ties share top placement).
