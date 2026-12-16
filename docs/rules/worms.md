# Worms — Official Rules & Ballistic Terrain Physics

## Players
- **2–5 players**, each commanding a squad worm (100 HP) standing on a **destructible 1D heightmap island terrain** (`800 × 440`).

## Turn Mechanics & Controls
- **Wind & Gravity:** Randomized wind shifts each turn (`-40..+40`); constant gravity (`420 px/s²`).
- Each turn, the active player moves left/right along the terrain slope (`moveStep`), selects a weapon (`bazooka` affected by wind, `grenade` bouncing off slopes before exploding, or `shotgun` direct line fire), sets aim angle (`-160°..+20°`) and shot power (`0.25..1.0`), and fires!
- Explosions carve circular **craters** out of the terrain heightmap, deal splash damage (`max 45` by distance) + knockback, and award points for damage dealt.
- Falling into the water below (`y >= 415`) is fatal (`0 HP`).

## End Condition
- Last worm standing wins (or highest remaining HP + damage dealt after 25-round sudden death water rise).
