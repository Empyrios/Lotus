import { SeededRNG } from '../core/rng';
import type { GameState, InventoryItem, RecipeDef } from '../core/types';
import { getItemDef } from '../data/items';
import { getRealmDef } from '../data/realms';
import { RECIPE_MAP } from '../data/recipes';
import { addItemToPlayer } from './combat';

export function canCraftRecipe(state: GameState, recipe: RecipeDef): { ok: boolean; reason?: string } {
  const p = state.player;
  if (getRealmDef(p.realm).index < getRealmDef(recipe.minRealm).index) {
    return { ok: false, reason: `Requires ${getRealmDef(recipe.minRealm).name}` };
  }
  if (p.spiritStones < recipe.stoneCost) {
    return { ok: false, reason: `Needs ${recipe.stoneCost} spirit stones` };
  }
  for (const ing of recipe.ingredients) {
    const owned = p.inventory
      .filter((i) => i.itemId === ing.itemId && i.identified)
      .reduce((sum, i) => sum + i.qty, 0);
    if (owned < ing.qty) {
      return { ok: false, reason: `Missing ${getItemDef(ing.itemId)?.name ?? ing.itemId}` };
    }
  }
  return { ok: true };
}

export interface CraftResult {
  ok: boolean;
  success: boolean;
  quality?: InventoryItem['quality'];
  message: string;
}

export function craftRecipe(
  state: GameState,
  recipeId: string,
  rng: SeededRNG,
  heatMode: 'steady' | 'high' = 'steady',
): CraftResult {
  const rec = RECIPE_MAP[recipeId];
  if (!rec) return { ok: false, success: false, message: 'Unknown recipe.' };
  const check = canCraftRecipe(state, rec);
  if (!check.ok) return { ok: false, success: false, message: check.reason ?? 'Cannot craft.' };

  const p = state.player;
  p.spiritStones -= rec.stoneCost;
  for (const ing of rec.ingredients) {
    let remaining = ing.qty;
    for (let i = p.inventory.length - 1; i >= 0 && remaining > 0; i--) {
      const slot = p.inventory[i]!;
      if (slot.itemId === ing.itemId && slot.identified) {
        const take = Math.min(remaining, slot.qty);
        slot.qty -= take;
        remaining -= take;
        if (slot.qty <= 0) p.inventory.splice(i, 1);
      }
    }
  }

  const craftPath = rec.kind === 'alchemy' ? 'alchemy' : 'refinement';
  const mastery = p.pathMastery[craftPath] ?? 0;
  const pathMatchBonus = p.primaryPath === craftPath || p.secondaryPath === craftPath ? 14 : 0;
  const heatMod = heatMode === 'high' ? -10 : 8;
  const successProb = Math.min(
    0.97,
    Math.max(0.28, (105 - rec.difficulty + mastery * 0.45 + p.attributes.wisdom * 1.1 + pathMatchBonus + heatMod) / 100),
  );

  if (!rng.chance(successProb)) {
    p.pathMastery[craftPath] = Math.min(100, mastery + 1.5);
    return {
      ok: true,
      success: false,
      message: `The ${rec.kind === 'alchemy' ? 'cauldron sputters black smoke' : 'furnace cracks the blank'}! Materials lost, but +1.5 ${craftPath} mastery.`,
    };
  }

  const qRoll = rng.next() + mastery * 0.004 + (heatMode === 'high' ? 0.14 : 0);
  const quality: InventoryItem['quality'] =
    qRoll > 1.02 ? 'perfect' : qRoll > 0.72 ? 'pure' : qRoll < 0.16 ? 'impure' : 'standard';

  addItemToPlayer(state, rec.outputItemId, rec.outputQty, true, quality);
  p.pathMastery[craftPath] = Math.min(100, mastery + 3.2);
  p.daoPoints += 2.5;
  if (quality === 'perfect' && !p.titles.includes('alchemy_savant')) {
    p.titles.push('alchemy_savant');
  }
  const outDef = getItemDef(rec.outputItemId);
  return {
    ok: true,
    success: true,
    quality,
    message: `Success! Crafted ${rec.outputQty}× [${quality.toUpperCase()}] ${outDef?.name ?? rec.outputItemId}. (+3.2 ${craftPath} mastery)`,
  };
}

export function enhanceEquipment(
  state: GameState,
  uid: string,
  rng: SeededRNG,
): { ok: boolean; message: string } {
  const inv = state.player.inventory.find((i) => i.uid === uid);
  if (!inv) return { ok: false, message: 'Equipment not found.' };
  const def = getItemDef(inv.itemId);
  if (!def || !def.slot) return { ok: false, message: 'Only equippable gear can be enhanced.' };
  if (inv.enhancement >= 9) return { ok: false, message: 'Already tempered to maximum (+9).' };
  const stoneCost = 35 + inv.enhancement * 45;
  const ore = state.player.inventory.find((i) => i.itemId === 'spirit_ore' && i.qty > 0);
  if (state.player.spiritStones < stoneCost || !ore) {
    return { ok: false, message: `Requires ${stoneCost} spirit stones and 1× Cold-Iron Spirit Ore.` };
  }
  state.player.spiritStones -= stoneCost;
  ore.qty -= 1;
  if (ore.qty <= 0) state.player.inventory = state.player.inventory.filter((i) => i.qty > 0);

  const chance = Math.min(0.95, 0.85 - inv.enhancement * 0.06 + (state.player.pathMastery.refinement ?? 0) * 0.004);
  if (rng.chance(chance)) {
    inv.enhancement += 1;
    return { ok: true, message: `Refinement succeeded! ${def.name} is now +${inv.enhancement}.` };
  }
  return { ok: true, message: `The heat fluctuated — ${def.name} remained at +${inv.enhancement}, consuming ore and stones.` };
}
