# LOTUS

**Play Online:** [https://empyrios.github.io/Lotus/](https://empyrios.github.io/Lotus/)

**Lotus** is a single-player, mobile-first, 2D isometric open-world Xianxia cultivation RPG built with **Phaser 3**, **TypeScript**, and **Vite** (`v1.0.0`).

Inspired primarily by the unforgiving, systemic, resource-driven world of *Reverend Insanity* — while using 100% original lore, terminology, and mechanics — Lotus places you as a mortal walker on the **Nine-Petal Continent**. Wealth, lifespan, foundation purity, Dao comprehension, schemes, sect politics, living NPCs, regional economics, and Heavenly Tribulations all interact inside one interconnected simulation.

## Current Implemented Features

- **10 Cultivation Realms × 4 Substages** — From `Mortal` to `Eternal Lotus`, including lifespan limits, scarce **catalyst-gated breakthroughs**, Qi progress, foundation purity, mental stability, Qi deviation risk, Dao insight, and multi-wave **Heavenly Tribulations**.
- **16 Original Cultivation Paths** — `sword`, `flame`, `tide`, `thunder`, `blood`, `soul`, `venom`, `iron_body`, `formation`, `alchemy`, `refinement`, `shadow`, `beast`, `wisdom`, `time`, and `space`, each with counters, synergies, and non-combat world utility.
- **Near-Infinite Streaming Chunk World** — Deterministic `16×16` chunks with tiled Voronoi 9-region biomes (*Verdant Mist Valley*, *Whispering Bamboo Sea*, *Shattered Sword Peaks*, *Sunken Jade Marsh*, *Golden Grass Steppe*, *Crimson Ash Wastes*, *Azure Frost Plateau*, *Fallen-Star Ruins*, *Obsidian Abyss*), infinite ridge rivers, outward-scaling Danger/Qi, dynamic POI & NPC spawning, live weather particles, fog of war, cross-chunk A* pathfinding, pinch-zoom & wheel zoom, and Fast Travel.
- **Painted 2D Gongbi Art & Living World** — Full-body painted 2D player & NPC character sprites with grounded shadows and alignment rings, 8 painted cultivator portraits + clickable Character Creation **Portrait Gallery**, widescreen painted backdrops (`bg_title`, `bg_combat_wild`, `bg_combat_tribulation`, `bg_encounter`), layered 2.5D ink-wash scenery props, autonomous breakthroughs/deaths/skirmishes, and chronological **World History**.
- **Direct In-World Interaction & Ruthless Schemes** — Click POIs or NPCs directly on the map, use the **In-World Context Bar** (`Market`, `Auction`, `Delve Ruin`, `Inn Rest`, `Harvest`, `NPC`), and scheme with **Investigate**, **Poison Tea**, **Blackmail**, **Frame Rival**, **Forbidden Blood-Core Extraction**, and **Soul-Substitute Straw Puppets**.
- **Unforgiving Difficulty & Activities** — True **Dao Fall** death on `Unforgiving` mode (with `substitute_doll` and `Beg & Forfeit`), Boss Phase 2 enrage, bounty hunters, plus a full **Activities** panel (Hunt board, Gather/Mine, multi-depth push-your-luck **Ruin Delve**, Arena Pit, Dao Study across 16 paths, Body Tempering, Inn Rest, and Schemes).
- **60+ Handcrafted Encounters + Live Procedural Synthesizer** — Conditional & multi-stage encounters spanning all 9 regions plus dynamically woven NPC encounters.
- **Interactive 7-Step Opening Tutorial** — Non-blocking parchment guide walking players through movement, exploration, cultivation, gear, NPCs, markets, and survival with a starter reward upon completion.
- **Sects & Immortal Late Game** — Join/leave/betray 8 factions, climb ranks (`Outer` → `Sect Master`), run missions, redeem treasury items, found your own sect (Core realm+), and unlock an **Inner Grotto** at `Grotto Immortal` with time dilation, facilities, production, and **Earthly Calamities**.
- **Persistent Versioned Saves** — Autosave, 3 manual slots, JSON export/import, and schema migration support in `localStorage`.

## Quick Start

```bash
npm install
npm run dev
```

> **Windows PowerShell Note**: If PowerShell blocks `.ps1` scripts, use `npm.cmd` and `npx.cmd`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite dev server on `http://localhost:5173` |
| `npm run build` | Strict TypeScript check + production bundle into `dist/` |
| `npm test` | Run Vitest unit, simulation, and content integrity tests |
| `npm run validate-content` | Validate all data cross-references (`src/data/validator.ts`) |
| `npm run preview` | Preview the production bundle locally |

## Controls

- **Desktop**: Click tile to pathfind/move, drag to pan camera, mouse wheel to zoom, `WASD`/Arrow keys to step.
- **Mobile**: Tap tile to move, drag to pan, thumb-friendly bottom dock for all panels.

## Documentation

- [AGENTS.md](AGENTS.md) — Rules & workflow for AI coding agents
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Technical architecture & layers
- [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) — Confirmed requirements vs provisional systems
- [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md) — How to add items, techniques, encounters & more
- [docs/RESEARCH.md](docs/RESEARCH.md) — Creative/technical inspirations & references
- [docs/ROADMAP.md](docs/ROADMAP.md) — Completed milestones & expansion backlog
- [docs/HANDOFF.md](docs/HANDOFF.md) — Current state, verification & next steps

## Licence & Assets

All code, lore, terminology, and artwork in Lotus are original. Zero copyrighted novel assets are used.
