# Heads Up!

- **Slug**: `heads-up`
- **Players**: 2–5 (`native`)
- **Engine**: `prompts` + `questionBank`

## Official Rules
1. Players take turns as the **Holder** (`2` cycles at 2–3p, `1` cycle at 4–5p).
2. Each Holder plays a sprint of **5 unseen prompt cards** drawn from `heads-up` (group `card_seen`).
3. **Strict Forehead Secrecy**: On the server's player view, `currentCard.text` is **redacted (`null`) for the Holder** and visible **ONLY to the Clue-Givers** (`viewer !== holderId`)!
4. Clue-Givers give verbal clues (on voice/in-room) or short typed hints (without saying words in the answer) while the Holder guesses.
5. Once guessed or skipped by the Holder: **Got It (+1 point)** scores and draws the next card; **Pass (0 points)** draws the next card; group skip (`skip_accepted`) swaps the card without incrementing the sprint counter.
6. Highest score after all Holder rounds wins.
