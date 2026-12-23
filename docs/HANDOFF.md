# Lotus — Agent Handoff

## Current State (v0.2.0)

- **Branch**: `main` (`https://github.com/Empyrios/Lotus`)
- **Build & Test Status**: Passing (`npx.cmd tsc --noEmit`, `npm.cmd test` — 6 files / 14 tests, `npm.cmd run build`).
- **Save Version**: `SAVE_VERSION = 2` (includes automatic migration from v1 saves).
- **Major v0.2.0 Additions**:
  - Layered procedural Xianxia SVG **Custom Portrait Studio** (`src/data/portraits.ts`, `src/ui/portraitGen.ts`) integrated across Character Creation, HUD, Character Chronicle, Combat Arena, Encounter NPC cards, and NPC Directory.
  - Expansive **`144×144` seeded Voronoi 9-region continent** (`20,736` tiles) with winding rivers, connecting roads, **92 POIs** (28 anchors + 64 procedural), and **72 persistent NPCs**.
  - Upgraded Phaser 3 graphics (`src/phaser/textureGen.ts`, `src/phaser/WorldScene.ts`): 3 ink-wash variants per terrain, strata cliff edges, detailed 2-tier Xianxia pavilions/secret-realm portals, live weather particle overlay, bobbing player aura, and 2-finger pinch-to-zoom.
  - **Unforgiving Difficulty Mode** (default): tougher enemies (+26% HP / +24% ATK), Boss Phase 2 enrage, harsher realm suppression, slower meditation (~56%), tougher breakthroughs, tighter economy (`1.32×` buy / `0.42×` sell), item loss risk on defeat, and **Dao Fall / Game Over**.
  - **Activities System** (`src/systems/activities.ts`, `src/ui/activitiesPanel.ts`): 4-tier Hunt Board, Gather/Mine with ambush risk, multi-depth push-your-luck **Ruin Delve**, Arena Pit, Dao Study across all 16 paths, Body Tempering, Warded Inn Rest, and **Schemes** (Ambush Prep, Scout Rivals, False Rumours, Extort).
  - **60+ Handcrafted Encounters + Procedural Synthesizer** (`src/data/encounters.ts`, `src/data/encounters_extra.ts`, `src/systems/encounters.ts`).
  - **Interactive 7-Step Opening Tutorial** (`src/ui/tutorial.ts`) with auto-advance on actions, Next, Skip, and starter gift.

## Known Environment Notes

- On Windows PowerShell 5.1, run `npm.cmd` / `npx.cmd` instead of `npm` / `npx`. Use `;` instead of `&&`.

## Recommended Next Steps

1. Expand handcrafted encounters past 120+ with multi-stage sect war arcs and NPC revenge quests.
2. Add Web Audio procedural guzheng/wind/thunder SFX and mute toggle in Settings.
3. Add A* path preview dots drawn along the isometric map before movement completes.
4. Render live faction territory overlays and secret realm countdown markers directly on the Continent Map canvas.
