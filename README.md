# When the Mountain Calls — The ASCII Roguelike

[![make.fun bounty](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/tryaomembe-source/mountain-akun2/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/tryaomembe-source/mountain-akun2/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop-browser ASCII roguelike. One `@` adventurer crosses a seeded
mountain pass of **nine connected regions**, one keyboard turn at a time. Each seed
sets exactly one quest — recover the Sun Relic, break the Frost Curse, or drive out
the Pass Beast — a true clue on the Region 2 signpost points the way, the gear you
find gates the danger, and the pass is **changed by storm and avalanche** on the way
back. Death ends the run and reports its outcome.

![Cover](screenshots/1-start.jpg)

## The tactical core: telegraphed intents

Ordinary encounters are decisions, not dice. Every enemy shows its next move on the
map and in the panel, and each intent has a different answer:

- **Wolf `w`** marks a lunge line `!` — step sideways, or dash out of it.
- **Archer `a`** aims a line `:` — break line of sight behind a pine `T`.
- **Brute `B`** winds up a charge — bait it into a wall `#` and it stuns itself.
- **Shaman `s`** channels a pack heal `+` — interrupt it by hitting it now.

Your tools have costs: bump attacks, limited throwing stones, a dash on cooldown,
limited potions, and terrain — high ground `^` hits harder, ice `~` slides, pines
`T` are arrow cover, campfires `*` heal but draw wolves.

## Gear gates the danger

Crampons `[` cross ice walls, the Rope `(` crosses the Region 6 chasm, the Lantern
`o` lights the dark Region 8 cave, the Machete `/` cuts thorn shortcuts. Every gate
has a longer, enemy-held detour — gear is the safe way, never a hard lock.

## How to play

Open `game/index.html` in a desktop browser (offline, no network), or serve the
repo with `node serve.ts` and open http://localhost:8080.

- Move: `WASD` / arrows, diagonals `QEZC`, or click a neighbouring tile
- Bump an enemy to attack · `F` then a direction: throw a stone
- `X` then a direction: dash 2 tiles · `H`: potion · `.`: wait · `R`: new seed
- `?seed=N` picks the pass; `?shot=start|play|return|end` stages the screenshots

Win by finishing the quest in Region 9 **and returning alive** to Region 1 through
the storm-changed pass. The panel always names the seed, region (1–9), quest, clue
and gear, so the map and the goal read at a glance.

## The nine regions

1 Trailhead Pines (home) · 2 Signpost Hollow (the true clue) · 3 Wolf Flats ·
4 Thorn Switchbacks · 5 Frozen Lake (ice, crampons) · 6 Chasm Bridge (rope) ·
7 Archer Roosts (high ground) · 8 Lantern Cave (dark without a lantern) ·
9 Summit Shrine (the quest). Enemies grow denser and smarter with depth, and the
return storm spawns fresh wolves on the road home.

## Screenshots

| Start: seed, quest, clue, gear | Encounter: three telegraphed intents |
|---|---|
| ![start](screenshots/1-start.jpg) | ![play](screenshots/2-play.jpg) |
| **Return: the pass has changed** | **Outcome screen** |
| ![return](screenshots/3-return.jpg) | ![end](screenshots/4-end.jpg) |

## Layout

- `game/index.html` + `game/src/` — the game (`rng`, `world`, `game`, `render`, `main`)
- `main.ts` — hands in `game/`, `screenshots/` and `dossier.json` (make.fun library)
- `screenshots/` — four real renders: start, encounter, changed return, outcome

Art: original ASCII by Akun 2, credited in-game. No external assets or libraries.
MIT licensed (see `LICENSE`).
