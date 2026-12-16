# Darts (Official 501) — Rules & Adaptations

## Players
- **2–5 players** (standard rotating turn order, **3 darts per turn/visit**).

## Official 501 Board & Layout
- Clockwise standard steel-tip board starting at the top (`20`):
  `[20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]`
- Concentric scoring rings (radii normalized `0..1`, mapped cleanly to `420×420` SVG coordinates):
  - **Inner Bull (`r <= 0.06`):** `50` pts (**counts as a Double** for Checkout).
  - **Outer Bull (`0.06 < r <= 0.14`):** `25` pts.
  - **Inner Single (`0.14 < r <= 0.52`):** `1×` sector value.
  - **Treble / Triple Ring (`0.52 < r <= 0.61`):** `3×` sector value.
  - **Outer Single (`0.61 < r <= 0.84`):** `1×` sector value.
  - **Double Ring (`0.84 < r <= 0.93`):** `2×` sector value (**Checkout ring**).
  - **Miss (`r > 0.93`):** `0` pts.

## Throw Physics & Scatter
- On your turn, choose a target coordinate `(targetX, targetY)` on the board (and optional throw power/steadiness) — either by tapping directly on the SVG dartboard or using quick checkout preset targets.
- The server applies realistic deterministic Gaussian scatter (`sigma` tuned by difficulty: tight on Easy, realistic pro scatter on Medium, challenging on Hard) using the match RNG to compute the actual impact point and ring score.

## Official 501 Double-Out & Bust Rules
- Every player starts at **501** remaining.
- **Bust:** If a dart reduces remaining score below `0`, to exactly `1` (in Double-Out mode), or to `0` on a non-Double/non-Inner-Bull, the visit **Busts**: the player's score reverts to what it was at the start of that 3-dart visit and their turn ends immediately.
- **Straight-Out Option:** When difficulty is `'easy'`, players may check out cleanly on any exact hit reaching `0` (still busting on `< 0`). Medium & Hard enforce official **Double-Out**.
- **20-Round Safety Cap:** If no player checks out within 20 full rounds (60 darts each), lowest remaining score wins (tiebreaks share win).
