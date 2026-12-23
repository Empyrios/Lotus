# Lotus — Agent Handoff

## Current State (v0.3.0)

- **Live Website**: https://empyrios.github.io/Lotus/ (deployed via GitHub Actions on every push to `main`).
- **Branch**: `main` (`https://github.com/Empyrios/Lotus`)
- **Save Version**: `SAVE_VERSION = 3` (automatic migrations v1 → v2 → v3).
- **Major v0.3.0 Additions**:
  - **Nano Banana 2.5D Sumi-e Ink-Pixel Art** (`public/assets/sprites/`): 14 generated high-res painted textures & pre-keyed transparent architectural POIs (`terrain_plains`, `forest`, `mountain`, `water`, `snow`, `spirit_vein`, `ruins`, `volcanic`, `forbidden`, `poi_sect`, `city`, `village`, `ruins`, `realm`), sliced into 4 non-repeating flipped isometric variants per terrain (`src/phaser/textureGen.ts`).
  - **Near-Infinite Streaming Chunk World** (`src/systems/worldChunks.ts`): Deterministic `16×16` chunks with tiled Voronoi 9-region biomes, infinite ridge-noise rivers, outward-scaling Danger/Qi, dynamic POI & NPC spawning, and cross-chunk A* pathfinding (`findPathInfinite`).
  - **Direct In-World Interaction** (`src/phaser/WorldScene.ts`, `src/ui/app.ts`): Click visible POIs or NPCs directly on the map, hover tile inspector (desktop), and always-visible **In-World Context Bar** with instant actions (`Market`, `Auction`, `Delve Ruin`, `Inn Rest`, `Harvest`, `NPC`).
  - **Ruthless *Reverend Insanity* Difficulty & Schemes** (`src/systems/schemes.ts`, `src/systems/cultivation.ts`, `src/systems/combat.ts`):
    - Major breakthroughs require **scarce catalyst items** (`qi_pill_minor` → `dawn_lotus_pill`).
    - Defeat in life-and-death combat on `Unforgiving` causes **true Dao Fall death** unless protected by a **Soul-Substitute Straw Puppet** (`substitute_doll`) or escaping via **Beg & Forfeit (60% Stones)**.
    - Failed unstable breakthroughs risk **Aperture Shatter death**.
    - Full schemes: **Investigate**, **Poison Tea** (starts foe at 62% HP, poisoned & weakened), **Blackmail**, **Frame Rival**, **Forbidden Blood-Core Extraction**, and **Bounty Level** ambush hunters.

## Known Environment Notes

- On Windows PowerShell 5.1, run `npm.cmd` / `npx.cmd` instead of `npm` / `npx`. Use `;` instead of `&&`.
- Image generation quota hit 429 after 14/19 sprites; remaining `terrain_desert`, `terrain_swamp`, `poi_altar`, `player_sprite`, and `npc_sprite` currently use tinted Nano Banana variants / layered procedural character sprite. When quota resets, regenerate those 5 straight into `public/assets/sprites/`!
