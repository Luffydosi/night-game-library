# Mini Golf — Official Rules & Physics Adaptation

## Players
- **2–5 players**, taking stroke-by-stroke turns (furthest/rotating order) across a multi-hole course (**3 Holes** on Easy, **6 Holes** on Medium/Hard).

## Course Hazards & Server Physics (`stepPhysicsWorld`)
- Each hole is an `800 × 440` green featuring:
  - Solid wooden bumper walls (`PhysicsWall` segments, including angled bank corners and center dividers).
  - **Sand Traps / Rough:** Higher friction/damping zones that slow the ball rapidly.
  - **Water Hazards:** Resets the ball to its pre-stroke lie with a **+1 Penalty Stroke**.
  - **Hole Cup:** Capture zone (`radius = 18`); rolling across or settling into the cup at reasonable speed sinks the putt!
- **Stroke Limit:** Official Mini Golf **Par + 6 (max 8 strokes)** cap per hole ensures fast group pace; picking up on stroke limit scores `8`.

## Scoring & End Condition
- Standard Golf stroke-play scoring: **lowest total strokes** across all holes wins (`rankOrder: 'asc'`).
