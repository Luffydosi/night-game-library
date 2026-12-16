# 8-Ball Pool — Official Rules & Physics Adaptation

## Players & Seat Rotation
- **Native:** 2 players (Winner-Stays for 3–5p rooms).

## Official Table & Setup
- `800 × 420` Slate Pool Table with **6 Pockets** (4 corners + 2 side center pockets, `radius = 22`).
- **16 Balls:** 1 White Cue Ball, Solids `1–7`, Black `8`-Ball (center of 5-row triangle rack), Stripes `9–15`, racked behind the foot spot with opposing corners having one Solid and one Stripe.
- Break starts from behind the Head String (`x <= 220`).

## Official 8-Ball Rules (`stepPhysicsWorld`)
- **Open Table After Break:** Pocketing any legal ball (without scratching) on an open table after the break assigns your group (**Solids** `1–7` or **Stripes** `9–15`); the opponent gets the opposite group.
- **Continuing Turn:** Sink >=1 ball of your assigned group cleanly (hitting your group cleanly without pocketing the Cue ball) to shoot again.
- **Ball-in-Hand Foul:** Pocketing the Cue ball (scratch) or hitting an opponent ball directly awards **Ball-in-Hand** to the incoming player (may place Cue anywhere clear on the table before aiming).
- **8-Ball Loss / Win:**
  - Sinking the **8-Ball** *before* clearing all 7 balls of your group **loses immediately**.
  - Scratching on the same shot as sinking the **8-Ball** **loses immediately**.
  - Legally clearing your group and then sinking the **8-Ball** wins the rack!
