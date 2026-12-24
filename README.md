# Horizon Drift — The Eight Bells of Aurel

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/mohamad824/best-open-world-game-20261224-0000-v4/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/mohamad824/best-open-world-game-20261224-0000-v4/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

## Run

```
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

## Controls

WASD move, Space jump, Shift sprint, E interact/mount, Tab inventory, M map, Q dodge, LMB attack, RMB block, R bow, I skills, J journal, K open menus, Esc pause, F3 debug toggle, T fast travel; touch joystick (left half) / tap attack (right half) and gamepad axes+buttons supported; tutorial toasts at 2s/8s/16s/26s.

## World / Biomes

Five biomes: Emerald Pine Forest, Golden Meadow, Amber Desert, Snow Mountains, Turquoise Coast. Golden route connects settlements. River flows from snow peaks to sea. Dirt paths connect near settlements. Five landmarks with shrine lights. Procedural terrain seeded for deterministic world.

## Combat

Melee combo with parry timing, bow aim with leading target, dodge-roll with i-frames, block-stamina tradeoff. Damage numbers, hit sparks, lock-on targeting. Five enemy types: runners, archers, tanks, leaders, and three boss types (Ember Golem, Frost Golem, Gloom Warden). Combat music transitions based on state.

## Bosses

Three boss encounters: Ember Golem (fire/stone, magma cracks), Frost Golem (ice crystals), Gloom Warden (arena, shadow damage). Each has unique mechanics: ember has huge arms/fists, legs, horned head, glowing orange eyes and cracks; frost has ice-based patterns; gloom has darkness abilities. Boss HP bar only visible in boss shot.

## Progression

Eight chapters, each with a bell to ring. Story advances through bell discoveries. Skill tree: Warrior (damage/parry), Hunter (bow/stealth), Explorer (glide/stamina/climbing), Crafter (better yield). Side contracts from notice boards: hunt, deliver, protect, fetch. Save/load via localStorage autosave system.

## Tech

Seeded noise terrain generation, low-poly vertex-coloured world, streamed tile system, WebGL renderer with PCF soft shadows. HUD with minimap (fog of war), compass, quest log, inventory grid. Local save/load. Headless Chromium screenshot capture. Node dossier generator. Static server via serve.ts.

## Simplified / Unfinished

- Terrain height sampling produces flat areas in some biomes; coastal water plane in cover shot.
- Hero and boss models are simplified primitives; full rigged meshes not implemented.
- Minimap offset and objective distances not fully corrected.
- Some HUD panels may clip at 1280x720.
- Audio beyond basic synth not fully implemented.
- Save/load is localStorage only.
- Weather transitions are instant, not animated.
- Boss telegraph rings are static meshes.
- No procedural quest generation beyond eight chapters.