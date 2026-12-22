# Lotus — Agent Handoff

## Current State

- **Branch**: `main` (`https://github.com/Empyrios/Lotus`)
- **Build status**: Passing (`tsc --noEmit`, `vitest run`, `vite build`).
- **Playability**: Complete end-to-end cultivation RPG loop is live: Main Menu → Character Creation → Isometric World → Exploration & Fast Travel → Encounters & Multi-Stage Chains → Turn-Based Combat & Multi-Wave Tribulations → Cultivation & Inner Grotto → Inventory/Equipment/Techniques → Persistent NPC Directory → Sects & Founding Your Own Sect → Market, Auctions, Appraisal, Alchemy & Refinement → Rumours & World History → Versioned Saves / Export / Import.

## Known Environment Notes

- On Windows PowerShell 5.1, run `npm.cmd` / `npx.cmd` instead of `npm` / `npx` due to execution policy restrictions.
- Use `;` instead of `&&` in PowerShell 5.1.
- `npm audit` reports 3 advisories from transitive dev dependencies installed by Vite/Vitest (esbuild/rollup chain); no runtime vulnerabilities affect client-side browser saves.

## Recommended Next Steps

1. Expand `src/data/encounters.ts` with 50+ more regional, faction-specific, immortal-tier, and persistent-NPC multi-stage encounters.
2. Add path preview line and two-finger touch pinch-to-zoom handling inside `src/phaser/WorldScene.ts`.
3. Add Web Audio procedural guzheng/wind chime ambient SFX with mute toggle in Settings.
4. Deepen `src/systems/npcSim.ts` with explicit revenge-seeking, alliance offers, and sect territory flips rendered directly on the World Map canvas.
5. Add automated headless soak test simulating 100+ years across multiple seeds to balance realm progression speed, economy curves, and NPC mortality rates.
