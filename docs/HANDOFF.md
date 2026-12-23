# Lotus — Agent Handoff

## Current State (v0.4.0)

- **Live Website**: https://empyrios.github.io/Lotus/ (deployed via GitHub Actions on every push to `main`).
- **Branch**: `main` (`https://github.com/Empyrios/Lotus`)
- **Save Version**: `SAVE_VERSION = 3` (automatic migrations v1 → v2 → v3; optional `PortraitConfig.artId` is 100% backward compatible).
- **Major v0.4.0 Additions (Graphical Fidelity Overhaul)**:
  - **Painted Widescreen Scene Backgrounds** (`public/assets/backgrounds/`, `1280×720` JPEG): `bg_title.jpg` (Main Menu & Character Creation), `bg_combat_wild.jpg` (wild/human combat arena), `bg_combat_tribulation.jpg` (boss & Heavenly Tribulation arena), and `bg_encounter.jpg` (Encounter & Ruin Delve banner). Root-relative declarations live in `index.html` `<style>` so URLs resolve cleanly in both Vite dev and GitHub Pages builds.
  - **Actual Full-Body 2D Character Sprites** (`public/assets/sprites/`, chroma-keyed `128×160` transparent PNGs): `char_player_male.png`, `char_player_female.png`, `char_npc_righteous.png`, `char_npc_demonic.png`, and `char_npc_wanderer.png`, composited with grounded soft shadows and Dao aura foot-rings in `src/phaser/textureGen.ts` (zero colored circle dots).
  - **Actual Painted Gongbi Portraits & Gallery** (`public/assets/portraits/`, `256×256` JPEG): 8 cultivator portraits (`m_sword`, `m_jade`, `m_scholar`, `m_noble`, `m_demonic`, `m_elder`, `f_jade`, `f_demonic`) plus 2 enemy backdrops (`enemy_tribulation`, `enemy_wild`). Replaced the old SVG dropdown creator with a clickable **Painted Portrait Gallery** in `src/ui/menuAndCreation.ts` and deterministic `resolvePortraitArtId` fallback for legacy saves & NPCs.
  - **Layered 2.5D Scenery Props & Smoother Terrain** (`src/phaser/textureGen.ts`, `src/phaser/WorldScene.ts`): 8 flipped/shifted tile variants per terrain with soft rim blending, atmospheric fog-of-war, ambient Qi motes, and painterly ink-wash scenery props (`scenery_pine`, `scenery_bamboo`, `scenery_mountain`, `scenery_ruin_pillar`, `scenery_spirit_lotus`) depth-sorted with characters and kept clear of player spawn & POIs.

## Previous Milestones (v0.3.0)

- **Nano Banana 2.5D Sumi-e Ink-Pixel Art**: 14 terrain/POI PNGs in `public/assets/sprites/`.
- **Near-Infinite Streaming Chunk World** (`src/systems/worldChunks.ts`): Deterministic `16×16` chunks, tiled Voronoi 9 regions, infinite rivers, cross-chunk A* pathfinding.
- **Direct In-World Interaction** & **Ruthless *Reverend Insanity* Difficulty & Schemes**: catalyst-gated breakthroughs, true `Dao Fall` death + `substitute_doll` + `Beg & Forfeit`, Poison Tea, Blackmail, Frame Rival, Blood-Core Extraction, and Bounty hunters.

## Known Environment Notes

- On Windows PowerShell 5.1, run `npm.cmd` / `npx.cmd` instead of `npm` / `npx`. Use `;` instead of `&&`.
- Image generation quota (`RESOURCE_EXHAUSTED` 429) hit after 13 new gongbi assets (4 backgrounds, 4 full-body sprites, 5 direct portraits; 3 bust portraits + wanderer + 2 enemy portraits were cleanly derived from those full-res sources). When quota resets (~5h from 2026-12-23T20:13Z), optional future upgrades: dedicated painted `f_sword`, `f_jade`, `m_rogue` portraits, `enemy_beast`, and painted `prop_*` / `terrain_desert` / `terrain_swamp` PNGs.
