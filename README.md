[![MakeFun Bounty](https://make.fun/badge/best-survival-game-20261130-2200)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/rank/Butuamu110/thornbriar-wild)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/reward/Butuamu110/thornbriar-wild)](https://make.fun/bounty/best-survival-game-20261130-2200)

# CORALSHORE — Tide Survival

A hand-drawn canvas 2D top-down survival game on a rocky coral shore: low coral
cliffs, glittering tide pools, and a shipwreck at the far end of the beach.
Blinding bright days, deep-blue nights with white foaming surf.

**Survive 5 tide days.** Gather drift kelp, coral shells, tidepool fish,
coconuts and driftwood. Craft through the chain: Fish Trap (kelp + shell) →
Sun Shade Sail → Shell Hut (shell + driftwood) → Coral Rain Barrel.

Every coconut is a sacrifice choice: eat the flesh now for hunger, or store
its water in the barrel against the midday heat. Active threats share the
screen with you — reef sharks circle the fishing shallows (bolder at night),
storm surges periodically sweep the beach, and the midday sun drains you
through the heat meter. Day and night change the game: noon heat and easy
tidepool fish by day; bold sharks, higher surges and fresh shells on the
reef by night.

Original WebAudio synth soundscape (filtered-noise surf, shell clicks, gull
cries) — no external assets, no network, deterministic seeded world with a
fixed 60 Hz timestep.

## Run it

Open `game/index.html` in a desktop browser, or serve the `game/` folder
statically. Move with WASD / arrow keys, **E** gather, **C** craft menu,
**F** eat a coconut, **G** store coconut water, **Q** drink.

Hand-in: `node main.ts` copies `game/` + `screenshots/` into
`MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json` via the
vendored `vendor/makefun-game.ts` library.
