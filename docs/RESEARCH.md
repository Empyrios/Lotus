# Lotus — Research & Design Inspirations

This document records creative and technical research informing Lotus. All lore, characters, terminology, and mechanics implemented in Lotus are 100% original.

## Primary Inspiration: *Reverend Insanity*

Key systemic principles distilled into Lotus:
- **Scarcity drives conflict**: Spirit stones, foundation elixirs, longevity pills, and unclaimed vaults are finite strategic levers rather than endless loot drops.
- **Unforgiving advancement**: Rushing cultivation destabilizes foundation purity and triggers Qi deviation; major realms invoke lethal Heavenly Tribulations.
- **Paths with combat + world roles**: Each of the 16 paths impacts traversal, crafting, scouting, appraisal, or tribulation defense alongside battle counters.
- **Information & concealment**: Cultivators hide their true realms, trade rumours, and read flaws before committing to combat.
- **Inner world progression**: Reaching `Grotto Immortal` shifts gameplay into managing an **Inner Grotto** ecosystem with time dilation vs calamity risk.

## Secondary Inspirations

- ***Tales of Immortal***: Open-world lifespan management, bottleneck item gates, sect progression, and persistent roaming NPCs with evolving affinities and rivalries.
- ***Amazing Cultivation Simulator***: Environmental Qi density modifiers, Qi purity, alchemy/refinement risk-reward, and preparation before tribulations.
- ***Kenshi* / *Caves of Qud* / *Dwarf Fortress***: Non-protagonist-centered world simulation where NPCs advance, fight, die, and claim inheritances independently, recorded in chronological world history.

## Technical Research: Phaser 3 Isometric & Mobile Web

- **Build Tooling**: Vite + strict TypeScript + Vitest provides fast HMR, zero-config TS checking, and clean production chunking (`phaser` split into its own chunk).
- **Scaling**: `Phaser.Scale.RESIZE` fills both mobile portrait (`390×844`) and desktop viewports cleanly without letterbox clipping.
- **Performance**: Off-screen frustum culling and pooled tile/POI sprites keep an `84×84` isometric continent smooth on mobile browsers.
- **Zero-dependency Procedural Art**: Generating angled diamond terrain blocks, pagodas, mountains, spirit veins, and cultivator avatars directly on HTML5 Canvas eliminates load latency and licensing ambiguity.

## Verified Dependencies & Licences

- `phaser` (^3.88.2) — MIT Licence
- `typescript` (^5.7.2) — Apache-2.0 Licence
- `vite` (^6.0.7) — MIT Licence
- `vitest` (^3.0.4) — MIT Licence
