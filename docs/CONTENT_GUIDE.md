# Lotus — Content Authoring Guide

All game content lives under `src/data/` as strongly typed TypeScript arrays. After adding or modifying any entry, always run:

```bash
npm.cmd run validate-content
```

## Adding an Item (`src/data/items.ts`)

Add an entry to `ITEMS`:

- Required: `id` (unique snake_case), `name`, `category`, `rarity`, `value`, `stackable`, `description`.
- Optional: `path`, `slot` (`weapon` | `armor` | `artifact` | `robe` | `talisman`), `minRealm`, `stats`, `effect` (e.g., `healHp`, `grantQi`, `teachTechniqueId`, `repairFoundation`, `addLifespanYears`, `addDao`), `regions`, `unidentifiedByDefault`.

## Adding a Technique (`src/data/techniques.ts`)

Add an entry to `TECHNIQUES`:

- Required: `id`, `name`, `path`, `kind`, `rarity`, `minRealm`, `qiCost`, `cooldown`, `power`, `description`.
- Optional: `hpCost`, `soulCost`, `isSoulAttack`, `isArmorPiercing`, `critBonus`, `summonName`, `summonPower`, `statuses`, `passiveBonus`.
- To make it learnable as a loot drop/shop item, add a matching manual item in `src/data/items.ts` with `effect: { teachTechniqueId: '<tech_id>' }`.

## Adding a Recipe (`src/data/recipes.ts`)

Add an entry to `RECIPES` with `kind: 'alchemy' | 'refinement'`, valid `outputItemId`, `ingredients`, `minRealm`, `difficulty` (1–100), `stoneCost`, and `timeDays`.

## Adding an Enemy (`src/data/enemies.ts`)

Add an entry to `ENEMIES` with `id`, `name`, `kind`, `realm`, `substage`, `path`, stats, valid `techniques`, `aiProfile`, `spiritStones: [min, max]`, and valid `loot` items.

## Adding an Encounter (`src/data/encounters.ts`)

Add an entry to `ENCOUNTERS` with `id`, `title`, `category`, `rarity`, `text`, and `choices`.
- Choices can specify `req` (`minRealm`, `itemId`, `minAttr`, `minStones`, `factionId`, `flag`), `attrCheck`, `successChance`, and 1–2 `outcomes` (`[0]` success, `[1]` failure).
- Chain multi-stage stories via `setFlag` + `reqFlag`/`forbidFlag` + `nextStageId`.

## Adding a Faction (`src/data/factions.ts`)

Add an entry to `FACTIONS` with `alignment`, `primaryPaths`, `homeRegion`, `exclusiveTechniques`, `storeItems`, and `initialRelations`.
Optionally add a matching `sect_hq` POI in `src/systems/worldGen.ts`.

## Validation Rules (`src/data/validator.ts`)

The validator automatically verifies:
- Unique IDs across every table
- Every referenced `region`, `path`, `realm`, `itemId`, `techniqueId`, `factionId`, `enemyId`, and `nextStageId` exists
- Zero encounters with zero choices and zero choices with zero outcomes
