# LOTUS

**Lotus** is a single-player, mobile-first, 2D isometric open-world Xianxia cultivation RPG built with **Phaser 3**, **TypeScript**, and **Vite**.

Inspired primarily by the unforgiving, systemic, resource-driven world of *Reverend Insanity* — while using 100% original lore, terminology, and mechanics — Lotus places you as a mortal walker on the **Nine-Petal Continent**. Wealth, lifespan, foundation purity, Dao comprehension, schemes, sect politics, living NPCs, regional economics, and Heavenly Tribulations all interact inside one interconnected simulation.

## Current Implemented Features

- **10 Cultivation Realms × 4 Substages** — From `Mortal` to `Eternal Lotus`, including lifespan limits, Qi progress, foundation purity, mental stability, Qi deviation risk, Dao insight, and multi-wave **Heavenly Tribulations**.
- **16 Original Cultivation Paths** — `sword`, `flame`, `tide`, `thunder`, `blood`, `soul`, `venom`, `iron_body`, `formation`, `alchemy`, `refinement`, `shadow`, `beast`, `wisdom`, `time`, and `space`, each with counters, synergies, and non-combat world utility.
- **Seeded 84×84 Isometric Open World** — 6 distinct macro-regions (*Verdant Mist Valley*, *Sunken Jade Marsh*, *Shattered Sword Peaks*, *Crimson Ash Wastes*, *Azure Frost Plateau*, *Obsidian Abyss*), procedural terrain + handcrafted POIs, secret realm open/close cycles, dynamic weather, fog of war, A* pathfinding, click/tap-to-move, drag-to-pan, wheel zoom, WASD/Arrow keys, and Fast Travel.
- **Living World Simulation** — 48 persistent named cultivators with personalities, factions, imperfect information, autonomous cultivation/breakthroughs, deaths, skirmishes, treasure-claiming (can claim ruins before you!), and a chronological **World History**.
- **Deep Turn-Based Combat** — Active/passive techniques, Qi/HP/Soul pools, defensive stances, statuses (`burn`, `poison`, `stun`, `bleed`, `armor_break`, `soul_shatter`, `conceal`, `barrier`, `qi_surge`, `intent`, `slow`, `regen`, `weaken`), realm suppression, concealment/scouting, summons, consumables, fleeing, and lasting injuries.
- **Encounters, Economy & Crafting** — Conditional & multi-stage encounters, unidentified relics & appraisal, regional supply/demand pricing, interactive **Grand Auctions** with NPC counter-bidding, rumour brokers, **Alchemy**, and **Artifact Refinement**.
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

All code, lore, terminology, and procedural canvas textures in Lotus are original. Zero external artwork or copyrighted novel assets are used.
