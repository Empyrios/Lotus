# Lotus — Game Design Document

> **Note**: This document separates **Confirmed Requirements** (from the project brief) from **Provisional Decisions** (implemented autonomously so development progresses cleanly and can be tuned/redesigned collaboratively).

## Confirmed Project Requirements

- Single-player, open-world Xianxia cultivation RPG.
- Primary inspiration: *Reverend Insanity* (ruthless, systemic, resource-driven world; original IP only).
- Tech stack: Phaser 3, TypeScript, mobile-first web game (Android, iOS, desktop), 2D isometric tile-based world, turn-based combat, persistent local saves, responsive touch/mouse/keyboard controls.
- Free, commercially compatible dependencies and assets.

## Provisional Design Decisions (Implemented)

### 1. Cultivation Hierarchy (10 Realms × 4 Substages)

| # | Realm | Lifespan (y) | Tribulation | Notes |
| --- | --- | --- | --- | --- |
| 0 | Mortal | 75 | No | Dust and survival |
| 1 | Qi Awakening | 110 | No | First spiritual breath |
| 2 | Meridian Forging | 165 | No | True spiritual arts & alchemy |
| 3 | Spirit Sea | 260 | 2 waves | Flight unlocked |
| 4 | Core Condensation | 450 | 3 waves | Can found own sect |
| 5 | Nascent Sovereign | 900 | 4 waves | Regional apex power |
| 6 | Grotto Immortal | 2,400 | 4 waves | **Unlocks Inner Grotto** |
| 7 | Law Sovereign | 6,000 | 5 waves | Alters regional balance |
| 8 | Celestial Monarch | 18,000 | 5 waves | Continental overlord |
| 9 | Eternal Lotus | 99,999 | 6 waves | Peak apex realm |

### 2. Core Cultivation Loop

- **Qi Progress** (`0–100%`): Built via seclusion (`Balanced`, `Force Qi`, or `Purify Foundation`), pills, encounters, and combat.
- **Foundation Purity** (`20–100%`): Scales combat stats and breakthrough chance. Rushing erodes it; purifying or elixirs restore it.
- **Qi / Mind Stability** (`0–100%`): Low stability while forcing Qi risks **Qi Deviation** (lost progress, damaged foundation, lasting injury).
- **Local Qi Density**: Determined by region, spirit vein terrain, POI bonus, and active weather (`qi_bloom`, `crimson_moon`).

### 3. Sixteen Original Paths

`sword`, `flame`, `tide`, `thunder`, `blood`, `soul`, `venom`, `iron_body`, `formation`, `alchemy`, `refinement`, `shadow`, `beast`, `wisdom`, `time`, `space`.
Each path participates in a combat counter/multiplier table (`1.22×` advantage / `0.84×` resisted) and non-combat utility (traversal, alchemy/refinement bonuses, scouting, appraisal, tribulation resistance).

### 4. Living World & Imperfect Information

- 48 persistent named cultivators with alignment, faction, personality (`ambition`, `ruthlessness`, `cunning`, `honor`, `caution`), wealth, realm, relationships, and deeds.
- Concealed cultivators display as `Concealed Aura (?)` unless your Wisdom is high enough or you scout them in combat.
- NPCs cultivate, attempt breakthroughs, die from tribulations/age/skirmishes, and claim unclaimed ruins ahead of the player.

### 5. Economy, Auctions & Crafting

- Each of the 6 regions applies category price multipliers (e.g., herbs cheaper in *Verdant Mist* / *Sunken Jade*, weapons cheaper in *Shattered Sword*, immortal materials in *Obsidian Abyss*).
- Interactive **Grand Auctions** pit the player against persistent wealthy NPCs.
- **Alchemy** and **Refinement** support `Steady` (safer) vs `High Heat` (riskier, higher quality ceiling: `impure`, `standard`, `pure`, `perfect`).

### 6. Inner Grotto (Immortal Late Game)

- Unlocked upon entering `Grotto Immortal`.
- Manage `Spirit Veins`, `Herb Plots`, `Beast Pens`, `Calamity Formation`, and `Time Dilation (1x–8x)`.
- Higher dilation accelerates Immortal Essence & herb yield **and** speeds up incoming **Earthly Calamities**.
