# King's Cup (Without Drinks)

- **Slug:** `kings-cup`
- **Engine:** `cards`
- **Players:** 2–5 (native)
- **Section:** 21

## Official Non-Drink Party Rules
1. Shuffle a standard 52-card deck face-down into a circular ring surrounding the central **Golden King's Cup** (`view()` strips identity of undrawn ring slots).
2. Players take turns drawing any remaining card from the ring (`draw_card`).
3. Each rank triggers its official party prompt from `KINGS_CUP_RULES_PACK`:
   - `2` You, `3` Me, `4` Floor, `5` Guys, `6` Chicks, `7` Heaven, `8` Mate, `9` Rhyme, `10` Categories, `A` Waterfall, `J` NHIE / Thumb Master, `Q` Question Master, `K` King's Cup Rule.
4. Players resolve the prompt (`resolve_turn`, marking who picked up a playful dare/penalty token if applicable — `You`, `Me`, `Floor`, `Heaven`, or custom) and advance clockwise.
5. Drawing the **4th King** fills and spills the Grand King's Cup Dare (+3 Cup tokens) and ends the match; lowest total Cup tokens wins (`rankOrder: 'asc'`).
