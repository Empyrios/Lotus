# Lotus — Roadmap

## Completed (v0.1.0 Foundation — Substantial Playable World)

- [x] Git repository on `main` (`https://github.com/Empyrios/Lotus`) with clean modular layout
- [x] Core engine (`SeededRNG`, calendar/lifespan, `EventBus`, versioned saves + export/import + migrations)
- [x] Validated data-driven content library (10 realms × 4 substages, 16 paths, 6 regions, 12 backgrounds, 10 roots, 14 constitutions, 8 titles, 50+ techniques, 120+ items, 30+ recipes, 8 factions, 28+ enemies/tribulations, 25+ rich encounters)
- [x] Cross-reference integrity validator (`src/data/validator.ts`)
- [x] Seeded `84×84` isometric world generator, fog-of-war, secret realm cycles, weather, A* pathfinding
- [x] Cultivation system (meditation modes, Qi density, foundation purity, stability, Qi deviation, breakthroughs, multi-wave Heavenly Tribulations)
- [x] Turn-based combat (statuses, path counters, summons, scouting, concealment, consumables, fleeing, lasting injuries, utility AI)
- [x] Living world simulation (48 persistent NPCs, breakthroughs, deaths, skirmishes, ruin-claiming, chronological World History)
- [x] Economy & crafting (regional pricing, unidentified appraisal, Grand Auctions with NPC bidding, rumour brokers, Alchemy, Refinement, enhancement)
- [x] Sect politics (8 factions, join/defect, rank ladder, missions, treasury exchange, founding your own sect)
- [x] Immortal Inner Grotto (essence, herb yield, time dilation, facility upgrades, Earthly Calamities)
- [x] Phaser 3 isometric renderer with procedural ink-and-jade textures, viewport culling, drag-pan, wheel zoom, tap/click-to-move, keyboard movement
- [x] Mobile-first responsive UI covering every implemented system
- [x] Unit & simulation test suite (Vitest) + full documentation suite

## Completed (v0.2.0 Major Expansion)

- [x] Custom layered Xianxia SVG portrait engine & live Character Creation portrait studio
- [x] Expansive `144×144` seeded Voronoi 9-region world with winding rivers, roads, 92 POIs, and 72 portrait-equipped NPCs
- [x] Upgraded Phaser 3 graphics (3 variants per biome, 64×64 multi-tier pavilions, live weather particles, bobbing aura, 2-finger pinch zoom)
- [x] Unforgiving difficulty mode (default) with Boss Phase 2 enrage, harsher economy, slower Qi, and Dao Fall / Game Over
- [x] Rich Activities modal (Hunt Board, Gather/Mine, multi-depth Ruin Delve, Arena Pit, Dao Study, Body Tempering, Inn Rest, Schemes)
- [x] 60+ handcrafted encounters (`encounters.ts` + `encounters_extra.ts`) + live procedural encounter synthesizer
- [x] Interactive 7-step opening tutorial banner with starter reward & Save v1→v2 migration

## Next Expansion Priorities

- [ ] Expand handcrafted & procedural encounter library from ~25 to 150+ including multi-stage sect arcs, tournaments, and NPC-specific quests
- [ ] Expand item/technique/enemy pools toward 300+ items and 150+ techniques covering all high-immortal tiers
- [ ] Richer animated combat presentation, status tooltips, sound/ambient synthesis (Web Audio)
- [ ] Deeper NPC AI: goal-oriented planning, alliances, master/disciple chains, revenge hunts targeting the player, and territory captures during sect wars
- [ ] Interactive tile-level pinch-to-zoom polish and path preview highlight on the isometric canvas
- [ ] Automated balance simulation script (headless 500-year world soak tests)
- [ ] Multi-region sect territory ownership visualization on the World Map
- [ ] Deeper Inner Grotto ecology (custom herb/beast plot assignments, variant tribes, cross-grotto trade)
