# Cards Against Humanity

- **Slug:** `cards-against-humanity`
- **Engine:** `cards`
- **Players:** 3–5 (native)
- **Section:** 21

## Official Rules
1. Respects the room's Veg / Non-veg opt-in gate (`70%` non-veg / `30%` veg draw share in Non-veg mode, 100% Veg if any player opts out; no repeated Black Cards per account via `card_seen`).
2. Each player starts with **10 secret White Cards** (`CAH_WHITE_CARDS_PACK`). One **Card Czar** rotates clockwise each round and draws 1 Black Card prompt (`Pick 1` or `Pick 2`).
3. All non-Czar players secretly submit White Card(s) in answer order (`view()` strictly anonymizes submissions — zero author attribution leaks before judging!).
4. Card Czar reads the anonymized combinations and chooses the funniest winner (`+1` Awesome Point to that author, revealing attribution). Hands refill to 10; first to `5` Awesome Points (configurable) wins.
