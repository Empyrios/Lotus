# Lotus — Technical Architecture

## Layer Overview

```text
src/
├── main.ts                 # Bootstraps GameEngine, Phaser WorldScene, and LotusUI
├── core/                   # Pure TS engine foundation (zero DOM/Phaser imports)
│   ├── types.ts            # Complete domain model & state interfaces
│   ├── rng.ts              # Deterministic Mulberry32 PRNG & 2D FBM noise
│   ├── time.ts             # Calendar (Year/Season/Month/Day) & lifespan math
│   ├── events.ts           # Typed EventBus
│   ├── save.ts             # Versioned save files, migrations, export/import
│   └── gameState.ts        # GameEngine facade orchestrating all systems
├── data/                   # Data-driven content definitions (100% original IP)
│   ├── realms.ts           # 10 realms × 4 substages
│   ├── paths.ts            # 16 cultivation paths + counter/synergy matrix
│   ├── regions.ts          # 6 macro-regions with biomes, Qi & market multipliers
│   ├── traits.ts           # 12 backgrounds, 10 roots, 14 constitutions, 8 titles
│   ├── techniques.ts       # 50+ active/passive/forbidden/summon techniques
│   ├── items.ts            # 120+ items across 11 categories & 6 rarities
│   ├── recipes.ts          # 30+ alchemy & refinement recipes
│   ├── factions.ts         # 8 righteous, neutral & demonic factions
│   ├── enemies.ts          # 28+ enemy, boss & tribulation archetypes
│   ├── encounters.ts       # Multi-stage, moral, inheritance, NPC & trap encounters
│   └── validator.ts        # Cross-reference integrity checker
├── systems/                # Decoupled gameplay simulation modules
│   ├── worldGen.ts         # Seeded 84×84 hybrid world generator & fog-of-war
│   ├── pathfinding.ts      # 8-direction A* pathfinding with realm/path unlocks
│   ├── cultivation.ts      # Stats, meditation, Qi deviation, breakthroughs
│   ├── grotto.ts           # Immortal Inner Grotto management & calamities
│   ├── combat.ts           # Turn-based tactical combat, AI, rewards & loot
│   ├── npcSim.ts           # 48 persistent NPCs & hierarchical time simulation
│   ├── encounters.ts       # Weighted conditional selector & outcome resolver
│   ├── economy.ts          # Regional pricing, appraisal, auctions & rumours
│   ├── crafting.ts         # Alchemy, refinement & equipment enhancement
│   └── factions.ts         # Sect membership, ranks, missions & politics
├── phaser/                 # 2D isometric world renderer
│   ├── isoMath.ts          # Grid <-> isometric projection utilities
│   ├── textureGen.ts       # Procedural ink/jade canvas textures
│   ├── WorldScene.ts       # Viewport-culled isometric tile & entity scene
│   └── config.ts           # Phaser.Scale.RESIZE config
└── ui/                     # Mobile-first atmospheric DOM UI
    ├── styles.css          # Ink, jade, parchment & muted gold design system
    ├── helpers.ts          # Safe DOM helpers & progress bars
    ├── menuAndCreation.ts  # Main Menu & Character Creation
    ├── characterPanels.ts  # Cultivation/Grotto, Character & Inventory/Arts
    ├── worldPanels.ts      # Map, NPC Directory, Sect, Market/Craft, History, Save
    ├── actionModals.ts     # Combat, Encounter & Auction overlays
    └── app.ts              # Root UI orchestrator, HUD & toast notifications
```

## Simulation & Data Flow

1. User triggers an action via **Phaser (`WorldScene`)** (tap/click/keyboard move) or **DOM UI** (meditate, explore, combat, market, sect, etc.).
2. Action invokes a method on **`GameEngine`**, which delegates to pure functions in `src/systems/`.
3. Whenever time advances (`moveToTile`, `meditate`, `exploreHere`, `craft`, `fastTravelToPoi`), `GameEngine.advanceTime(days)` updates:
   - Calendar & player aging / injury recovery
   - Regional weather shifts
   - Secret realm open/closed windows
   - Tile resource regeneration
   - **Persistent NPC tick** (`simulateLivingWorld`) — batched by elapsed days so year-long seclusions stay instant
   - **Faction politics** (`simulateFactionPolitics`)
   - **Inner Grotto** production & calamity countdown (`advanceInnerGrotto`)
4. `GameEngine` saves to `localStorage` (`autosave` slot) when enabled and emits `state:changed` over the `EventBus`.
5. Both `WorldScene` and `LotusUI` subscribe and re-render only what changed.

## Rendering Strategy

- Tile grid is `84×84` (`7,056` tiles).
- `WorldScene` dynamically pools and **culls** off-screen tile and POI sprites based on the camera's worldView frustum, keeping mobile DOM/WebGL draw counts minimal.
- Textures are generated procedurally on boot with HTML5 Canvas (`textureGen.ts`), eliminating external asset latency and licence risk.

## Save Format & Versioning

- `SAVE_VERSION = 1` defined in `src/core/save.ts`.
- Saves store `version`, `savedAt`, `meta` (`SaveMeta` summary), and the full serialized `GameState` including PRNG state (`rngState`) for deterministic reloads.
- `MIGRATIONS` registry allows clean forward-only upgrades when schemas change.
- Includes autosave slot, 3 manual slots, JSON file export, and schema-validated JSON import.
