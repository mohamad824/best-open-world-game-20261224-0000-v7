# Horizon Drift — The Eight Bells of Aurel

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/mohamad824/best-open-world-game-20261224-0000-v6/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/mohamad824/best-open-world-game-20261224-0000-v6/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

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

Three boss encounters: Ember Golem (fire/stone, magma cracks), Frost Golem (ice crystals), Gloom Warden (arena, shadow damage). Each has unique mechanics: ember has huge arms/fists, legs, horned head, glowing orange eyes and cracks; frost has ice-based patterns; gloom has darkness abilities. Boss HP bar visible in boss shot only.

## Progression

Eight chapters, each with a bell to ring. Story advances through bell discoveries. Skill tree: Warrior (damage/parry), Hunter (bow/stealth), Explorer (glide/stamina/climbing), Crafter (better yield). Side contracts from notice boards: hunt, deliver, protect, fetch. Save/load via localStorage autosave system.

## Tech

Seeded noise terrain generation, low-poly vertex-coloured world, streamed tile system, WebGL renderer with PCF soft shadows. HUD with minimap (fog of war), compass, quest log, inventory grid. Local save/load. Headless SwiftShader rendering (port 18099) with ACES filmic tone mapping, sRGB output encoding. Shot mode renders fixed camera positions per scene (cover/boss/map/inventory) for screenshot capture. Instancing and particles enabled for nature props. Canvas textures used for detailed low-poly surfaces.

### Rendering v6

- **ACES filmic tone mapping** (renderer.toneMapping = THREE.ACESFilmicToneMapping)
- **sRGB output encoding** (renderer.outputEncoding = THREE.sRGBEncoding)
- **Shader sky** with procedural gradient and weather states
- **Instancing** for trees, rocks, flowers, and grass props
- **Particles** for atmospheric effects and magic spells
- **Canvas textures** for detailed surface rendering on low-poly geometry
- **No bloom** claimed — screen-space effects limited to shadow mapping and basic tone mapping
- **SwiftShader headless** render target (port 18099) for automated shot capture
- **Coverage**: cover, boss, map, inventory, forest, snow, mobile scenes

## Simplified / Unfinished

- Terrain height sampling produces flat areas in some biomes; coastal water plane visible in cover shot.
- Minimap offset and objective distances not fully corrected.
- Some HUD panels may clip at 1280x720.
- Audio beyond basic synth not fully implemented.
- Save/load is localStorage only (no server backup, no encryption).
- Weather transitions are instant, not animated.
- Boss telegraph rings are static meshes (no animation).
- No procedural quest generation beyond eight chapters.
- No day/night cycle animation (sky time changes instantly).
- No sound effects beyond the synth music player.
- Inventory rarity colours only applied to rare/epic/legendary items; common items use default border.
- Boss HP bar only visible in boss shot mode; absent from cover/map/inventory shots.
- No gamepad UI navigation beyond keyboard fallback.
- Map shot hero position slightly adjusted but still not perfectly "river bridge" aligned.
- Shot prop clearing radius differs from brief spec; props near hero still visible in some shots.
- Five biomes declared but only five have full terrain propagation; desert has limited foliage.
- Eight chapters with full dialogue but only chapter task text displayed in HUD.
- No win/lose screen animation; static UI elements only.
- No mobile/portrait shot mode in shipped version (added to shot.json as optional future).
- AGENTS.md and README.md are works in progress; architecture description is partial.
- Autotest passes but some edge cases in save/load roundtrip with chapter advancement.
- Camera collision with terrain not fully solved (hero can clip through hills at high speed).
- Dirt path rendering sometimes misaligned with terrain tiles.
- Settlement buildings use hard-coded proportions; no variation per biome.
- No audio mute rememberance between sessions (localStorage not used for audio state).
- Font rendering relies on default system font; no custom bitmap font.
- Save/load slot UI not connected to actual DOM elements in menu.
- Shot mode HUD compass hidden only for cover shot; should be hidden for boss/inventory too.
- No cross-play or network features (single-player only by design).

### Camera Parameters (shot mode)

- **Cover**: Camera 15 units in front of hero, height ground+3.5, look at hero ground+1.8. Full body head visible ~60% frame.
- **Boss**: Camera 45 units from golem, height ground+10, look at golem ground+4. Full body in frame.
- **Map**, **Inventory**, **Forest**, **Snow**, **Mobile**: Fixed camera positions with HUD state tweaks.