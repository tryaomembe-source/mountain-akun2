# Design notes — When the Mountain Calls (Akun 2)

Judge order: complete game > tactical choice in ordinary encounter > legible map/quest >
gear shapes decisions > changed return journey > credited art > split source files.
Screenshots are the evidence, so every system must be visible on screen in big type.

## Core
- One seeded pass, 3x3 = 9 named regions on one ASCII map (72x27), @ adventurer,
  keyboard turns (WASD/arrows + diagonals QEZC), bump combat.
- Seed picks exactly one quest: recover the Sun Relic / break the Frost Curse /
  drive out the Pass Beast — all in region 9 (Summit Shrine). A true clue on a
  signpost in region 2 names the quest object and the gear that gates it.
- Win: finish quest in region 9, then RETURN to the trailhead (region 1) alive.
  Death ends the run with an outcome screen (seed, region reached, turns, kills).

## Tactical ordinary encounters (first-place measure)
Enemies telegraph intent one turn ahead, shown on the map and in the panel:
- Wolf `w`: marks a lunge line `!` — step sideways or take 3.
- Archer `a`: aims a row/column `:` — break line of sight behind a tree `T`.
- Brute `B`: winds up a charge — bait it into a wall to stun it.
- Shaman `s`: channels a buff — interrupt by hitting it or it heals allies.
Player tools with costs: bump attack, throw stone (F, limited, ranged),
dash (Shift+dir / X then dir, 4-turn cooldown, crosses 2 tiles), wait (.),
potion (H, limited). Terrain: high ground `^` +1 damage dealt, ice `~` slides,
trees `T` block arrows, campfire `*` heals 1/turn but attracts wolves.

## Gear gates danger
- Crampons `[` : cross ice walls `I` without sliding/falling.
- Rope `(` : cross the chasm `=` in region 6.
- Lantern `o` : enter the dark cave region 8 (else FOV radius 2).
- Machete `/` : cut thorn `&` shortcuts, +1 damage.
Gear is placed in earlier regions than its gate; panel lists gear + what it opens.

## Changed return
Quest done => storm: avalanche `%` blocks two old paths, bridge breaks,
fresh wolves spawn on the way back, wind pushes @ east every 5 turns,
storm counter counts down; panel banner: "THE PASS HAS CHANGED".

## Screens / shots (?shot=)
1-start cover: title, full map, seed/region/quest/clue/gear panel, credits.
2-play: mid encounter, telegraphs + intent panel + choice hint.
3-return: storm-changed pass, avalanche, banner.
4-end: outcome screen (victory, stats).
Art: original ASCII only, credited in-game footer. No external assets.
