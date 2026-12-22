import { ALL_PATH_IDS } from './paths';
import { REALM_MAP } from './realms';
import { BACKGROUNDS, CONSTITUTIONS, SPIRIT_ROOTS, TITLES } from './traits';
import { TECHNIQUE_MAP, TECHNIQUES } from './techniques';
import { ITEM_MAP, ITEMS } from './items';
import { RECIPES } from './recipes';
import { FACTION_MAP, FACTIONS } from './factions';
import { ENEMY_MAP, ENEMIES } from './enemies';
import { ENCOUNTER_MAP, ENCOUNTERS } from './encounters';
import { REGION_MAP } from './regions';

export interface ValidationIssue {
  severity: 'error' | 'warning';
  source: string;
  message: string;
}

export interface ValidationReport {
  ok: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  counts: {
    paths: number;
    realms: number;
    backgrounds: number;
    spiritRoots: number;
    constitutions: number;
    titles: number;
    techniques: number;
    items: number;
    recipes: number;
    factions: number;
    enemies: number;
    encounters: number;
  };
}

/**
 * Validates cross-references across all data-driven content libraries.
 * Catches broken item/technique/faction/enemy/recipe/encounter IDs early.
 */
export function validateAllContent(): ValidationReport {
  const issues: ValidationIssue[] = [];
  const err = (source: string, message: string) =>
    issues.push({ severity: 'error', source, message });
  const warn = (source: string, message: string) =>
    issues.push({ severity: 'warning', source, message });

  const pathSet = new Set(ALL_PATH_IDS);
  const titleSet = new Set(TITLES.map((t) => t.id));

  // Check duplicate IDs helper
  const checkUnique = (list: readonly { id: string }[], label: string) => {
    const seen = new Set<string>();
    for (const entry of list) {
      if (seen.has(entry.id)) err(label, `Duplicate id "${entry.id}"`);
      seen.add(entry.id);
    }
  };

  checkUnique(BACKGROUNDS, 'backgrounds');
  checkUnique(SPIRIT_ROOTS, 'spiritRoots');
  checkUnique(CONSTITUTIONS, 'constitutions');
  checkUnique(TITLES, 'titles');
  checkUnique(TECHNIQUES, 'techniques');
  checkUnique(ITEMS, 'items');
  checkUnique(RECIPES, 'recipes');
  checkUnique(FACTIONS, 'factions');
  checkUnique(ENEMIES, 'enemies');
  checkUnique(ENCOUNTERS, 'encounters');

  // Backgrounds
  for (const bg of BACKGROUNDS) {
    if (!REGION_MAP[bg.startingRegion]) err(`bg:${bg.id}`, `Unknown region ${bg.startingRegion}`);
    if (!pathSet.has(bg.preferredPath)) err(`bg:${bg.id}`, `Unknown path ${bg.preferredPath}`);
    if (bg.startingFaction && !FACTION_MAP[bg.startingFaction]) {
      err(`bg:${bg.id}`, `Unknown faction ${bg.startingFaction}`);
    }
    for (const si of bg.startingItems) {
      if (!ITEM_MAP[si.itemId]) err(`bg:${bg.id}`, `Unknown item ${si.itemId}`);
    }
    for (const tid of bg.startingTechniques) {
      if (!TECHNIQUE_MAP[tid]) err(`bg:${bg.id}`, `Unknown technique ${tid}`);
    }
  }

  // Techniques
  for (const tech of TECHNIQUES) {
    if (!pathSet.has(tech.path)) err(`tech:${tech.id}`, `Unknown path ${tech.path}`);
    if (!REALM_MAP[tech.minRealm]) err(`tech:${tech.id}`, `Unknown minRealm ${tech.minRealm}`);
  }

  // Items
  for (const item of ITEMS) {
    if (item.path && !pathSet.has(item.path)) err(`item:${item.id}`, `Unknown path ${item.path}`);
    if (item.minRealm && !REALM_MAP[item.minRealm]) {
      err(`item:${item.id}`, `Unknown minRealm ${item.minRealm}`);
    }
    if (item.effect?.teachTechniqueId && !TECHNIQUE_MAP[item.effect.teachTechniqueId]) {
      err(`item:${item.id}`, `Unknown teachTechniqueId ${item.effect.teachTechniqueId}`);
    }
    if (item.regions) {
      for (const r of item.regions) {
        if (!REGION_MAP[r]) err(`item:${item.id}`, `Unknown region ${r}`);
      }
    }
  }

  // Recipes
  for (const rec of RECIPES) {
    if (!ITEM_MAP[rec.outputItemId]) err(`recipe:${rec.id}`, `Unknown outputItemId ${rec.outputItemId}`);
    if (!REALM_MAP[rec.minRealm]) err(`recipe:${rec.id}`, `Unknown minRealm ${rec.minRealm}`);
    for (const ing of rec.ingredients) {
      if (!ITEM_MAP[ing.itemId]) err(`recipe:${rec.id}`, `Unknown ingredient ${ing.itemId}`);
    }
  }

  // Factions
  for (const fac of FACTIONS) {
    if (!REGION_MAP[fac.homeRegion]) err(`faction:${fac.id}`, `Unknown homeRegion ${fac.homeRegion}`);
    for (const p of fac.primaryPaths) {
      if (!pathSet.has(p)) err(`faction:${fac.id}`, `Unknown path ${p}`);
    }
    for (const t of fac.exclusiveTechniques) {
      if (!TECHNIQUE_MAP[t]) err(`faction:${fac.id}`, `Unknown technique ${t}`);
    }
    for (const item of fac.storeItems) {
      if (!ITEM_MAP[item]) err(`faction:${fac.id}`, `Unknown store item ${item}`);
    }
  }

  // Enemies
  for (const enemy of ENEMIES) {
    if (!REALM_MAP[enemy.realm]) err(`enemy:${enemy.id}`, `Unknown realm ${enemy.realm}`);
    if (!pathSet.has(enemy.path)) err(`enemy:${enemy.id}`, `Unknown path ${enemy.path}`);
    if (enemy.factionId && !FACTION_MAP[enemy.factionId]) {
      err(`enemy:${enemy.id}`, `Unknown faction ${enemy.factionId}`);
    }
    for (const t of enemy.techniques) {
      if (!TECHNIQUE_MAP[t]) err(`enemy:${enemy.id}`, `Unknown technique ${t}`);
    }
    for (const loot of enemy.loot) {
      if (!ITEM_MAP[loot.itemId]) err(`enemy:${enemy.id}`, `Unknown loot item ${loot.itemId}`);
    }
  }

  // Encounters
  for (const enc of ENCOUNTERS) {
    if (enc.choices.length === 0) err(`encounter:${enc.id}`, 'Encounter has zero choices');
    if (enc.regions) {
      for (const r of enc.regions) {
        if (!REGION_MAP[r]) err(`encounter:${enc.id}`, `Unknown region ${r}`);
      }
    }
    for (const ch of enc.choices) {
      if (ch.outcomes.length === 0) err(`encounter:${enc.id}:${ch.id}`, 'Choice has zero outcomes');
      if (ch.req?.itemId && !ITEM_MAP[ch.req.itemId]) {
        err(`encounter:${enc.id}:${ch.id}`, `Unknown req item ${ch.req.itemId}`);
      }
      if (ch.req?.factionId && !FACTION_MAP[ch.req.factionId]) {
        err(`encounter:${enc.id}:${ch.id}`, `Unknown req faction ${ch.req.factionId}`);
      }
      for (const out of ch.outcomes) {
        if (out.items) {
          for (const it of out.items) {
            if (!ITEM_MAP[it.itemId]) err(`encounter:${enc.id}:${ch.id}`, `Unknown outcome item ${it.itemId}`);
          }
        }
        if (out.removeItemId && !ITEM_MAP[out.removeItemId]) {
          err(`encounter:${enc.id}:${ch.id}`, `Unknown removeItemId ${out.removeItemId}`);
        }
        if (out.teachTechniqueId && !TECHNIQUE_MAP[out.teachTechniqueId]) {
          err(`encounter:${enc.id}:${ch.id}`, `Unknown teachTechniqueId ${out.teachTechniqueId}`);
        }
        if (out.factionRep && !FACTION_MAP[out.factionRep.factionId]) {
          err(`encounter:${enc.id}:${ch.id}`, `Unknown factionRep ${out.factionRep.factionId}`);
        }
        if (out.triggerCombatEnemyId && !ENEMY_MAP[out.triggerCombatEnemyId]) {
          err(`encounter:${enc.id}:${ch.id}`, `Unknown enemy ${out.triggerCombatEnemyId}`);
        }
        if (out.nextStageId && !ENCOUNTER_MAP[out.nextStageId]) {
          err(`encounter:${enc.id}:${ch.id}`, `Unknown nextStageId ${out.nextStageId}`);
        }
        if (out.titleId && !titleSet.has(out.titleId)) {
          warn(`encounter:${enc.id}:${ch.id}`, `Unknown titleId ${out.titleId}`);
        }
      }
    }
  }

  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    counts: {
      paths: ALL_PATH_IDS.length,
      realms: Object.keys(REALM_MAP).length,
      backgrounds: BACKGROUNDS.length,
      spiritRoots: SPIRIT_ROOTS.length,
      constitutions: CONSTITUTIONS.length,
      titles: TITLES.length,
      techniques: TECHNIQUES.length,
      items: ITEMS.length,
      recipes: RECIPES.length,
      factions: FACTIONS.length,
      enemies: ENEMIES.length,
      encounters: ENCOUNTERS.length,
    },
  };
}
