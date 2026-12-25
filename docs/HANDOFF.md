# Lotus — Agent Handoff

## Current State (v1.0.0)

- **Live Website**: https://empyrios.github.io/Lotus/ (deployed automatically via GitHub Actions on push to `main`).
- **Repository**: https://github.com/Empyrios/Lotus (homepage & description configured in GitHub About sidebar).
- **Save Version**: `SAVE_VERSION = 3` (automatic migrations v1 → v2 → v3; all v0.4.0/v1.0.0 fields optional & backward compatible).
- **Tests**: 7/7 test files, 19/19 Vitest tests passing (`npx.cmd tsc --noEmit`, `npm.cmd run validate-content`, `npm.cmd test`, `npm.cmd run build`).

### Lotus v1.0.0 Highlights
- **Progressive Feature Unlocking & 5-Step Guided Prologue** (`src/systems/goals.ts`, `src/ui/tutorial.ts`, `src/ui/app.ts`): New players start with a focused core dock (`Explore`, `Cultivate`, `Bag & Arts`, `Self`, `Center`, `Save`) and unlock `Activities`, `Map`, `NPCs`, `Market`, `Sect`, and `History` step-by-step with pulsing gold dock highlights and unlock chimes (`Skip & Unlock All` & Settings toggle available anytime).
- **10 Dao Goals Across 3 Chapters** (`src/data/goals.ts`, `src/systems/goals.ts`): *Mortal Dust*, *Walking the Path*, and *Defying Heaven* milestones with real spirit stone, Dao insight, and item rewards, accessible via the live top-right Goal pill (`G` hotkey).
- **Pure Web Audio Xianxia Soundscape** (`src/ui/audio.ts`): Synthesized pentatonic guzheng/qin plucks, singing bowls, sword slashes, crits, thunderclaps, unlock chords, footsteps, and soft mountain wind ambience (mute toggle in top HUD & Settings, zero external audio assets).
- **Phaser 2.5D World Juice** (`src/phaser/WorldScene.ts`, `src/phaser/textureGen.ts`): Smooth tile-by-tile A* walking animation, hover path preview dots, tap ripples, floating world callouts (`+Qi`, `+Harvested!`, `BREAKTHROUGH!`), gentle breeze sway on pines & bamboo, subtle seasonal color wash, ambient fireflies/Qi motes, white-jade water crests, and dry-land NPC spawn safety.
- **Juicy Tactical Combat & Gear Compare** (`src/ui/actionModals.ts`, `src/ui/characterPanels.ts`, `src/ui/styles.css`): Floating animated damage/heal numbers, screen shake & crit flash, color-coded enemy intent badges (`⚔ Attack` / `🛡 Guard`), `[1]..[6]` hotkey badges & glowing `COUNTER!` indicators, color-coded encounter choice tags (`REQ`, `CHECK %`, `⚔ Clash`), and green/red gear stat deltas (`ATK +6 ▲`).
- **Quick Start & Keyboard Shortcuts**: One-click `Quick Start` in Character Creation plus `E`/`Space` (Explore), `C` (Cultivate), `B`/`I` (Bag), `M` (Map), `A` (Activities), `G` (Dao Goals), `Esc` (close modal), and `1`–`6` (combat techniques).

### Prior Foundation (v0.1.0 – v0.4.0)
- **Painted Gongbi 2D Art Suite**: 4 widescreen backdrops (`bg_title`, `bg_combat_wild`, `bg_combat_tribulation`, `bg_encounter`), 5 full-body chroma-keyed character sprites, 8 painted cultivator portraits + 2 combat foe portraits, 14 terrain/POI Nano Banana PNGs, and layered 2.5D scenery props.
- **Near-Infinite Streaming Chunk World** (`src/systems/worldChunks.ts`): Deterministic `16×16` chunks, tiled Voronoi 9 regions, infinite ridge rivers, outward-scaling Danger/Qi, and cross-chunk A* pathfinding.
- **Ruthless *Reverend Insanity* Systems**: Catalyst-gated breakthroughs, lethal `Dao Fall` death + `substitute_doll` + `Beg & Forfeit`, Poison Tea, Blackmail, Frame Rival, Blood-Core Extraction, Bounty hunters, 8 factions, Inner Grotto, Grand Auctions, Alchemy & Refinement.

## Environment Notes
- On Windows PowerShell 5.1, always run `npm.cmd` and `npx.cmd`, and chain with `;` instead of `&&`.
- Image generation hit HTTP 429/503 cooldown on 2026-12-25; optional future art replacements can drop straight into `public/assets/sprites/` & `public/assets/portraits/` when quota resets.
