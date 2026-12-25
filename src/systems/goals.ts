import type { GameState } from '../core/types';
import { DAO_GOALS, type DaoGoalDef } from '../data/goals';
import { getItemDef } from '../data/items';
import { getRealmDef } from '../data/realms';
import { addItemToPlayer } from './combat';

export const ALL_DOCK_TABS = [
  'explore',
  'activities',
  'cultivation',
  'inventory',
  'character',
  'map',
  'npcs',
  'sect',
  'market',
  'journal',
  'center',
  'save',
] as const;

export const DOCK_TAB_LABELS: Record<string, string> = {
  explore: 'Explore',
  activities: 'Activities',
  cultivation: 'Cultivate',
  inventory: 'Bag & Arts',
  character: 'Self',
  map: 'Map',
  npcs: 'NPCs',
  sect: 'Sect',
  market: 'Market',
  journal: 'History',
  center: 'Center',
  save: 'Save',
};

/**
 * Progressive feature unlocking so brand-new players start with only the 4 core actions
 * instead of getting dumped with 12 buttons on turn 1.
 */
export function getUnlockedDockTabs(state: GameState): Set<string> {
  const p = state.player;
  const set = new Set<string>(['explore', 'cultivation', 'inventory', 'character', 'center', 'save']);

  if (p.allTabsUnlocked || p.tutorialDone || getRealmDef(p.realm).index >= 1) {
    for (const id of ALL_DOCK_TABS) set.add(id);
    return set;
  }

  if (p.tutorialStep >= 1) set.add('activities');
  if (p.tutorialStep >= 2) set.add('map');
  if (p.tutorialStep >= 3) set.add('npcs');
  if (p.tutorialStep >= 4) {
    set.add('market');
    set.add('sect');
  }
  if (p.tutorialStep >= 5) set.add('journal');
  return set;
}

export function getGoalStatusList(state: GameState): {
  def: DaoGoalDef;
  completed: boolean;
  claimed: boolean;
}[] {
  const claimedSet = new Set(state.player.claimedGoalIds ?? []);
  return DAO_GOALS.map((def) => ({
    def,
    completed: claimedSet.has(def.id) || def.check(state),
    claimed: claimedSet.has(def.id),
  }));
}

/** Returns the first claimable goal, or the next incomplete goal. */
export function getActiveGoal(state: GameState): {
  def: DaoGoalDef;
  completed: boolean;
  claimed: boolean;
  claimableCount: number;
} | null {
  const list = getGoalStatusList(state);
  const claimable = list.filter((g) => g.completed && !g.claimed);
  if (claimable.length > 0) {
    return { ...claimable[0]!, claimableCount: claimable.length };
  }
  const next = list.find((g) => !g.claimed);
  return next ? { ...next, claimableCount: 0 } : null;
}

export function claimGoalReward(
  state: GameState,
  goalId: string,
): { ok: boolean; message: string } {
  const def = DAO_GOALS.find((g) => g.id === goalId);
  if (!def) return { ok: false, message: 'Unknown objective.' };
  const p = state.player;
  if (!p.claimedGoalIds) p.claimedGoalIds = [];
  if (p.claimedGoalIds.includes(goalId)) {
    return { ok: false, message: 'Reward already claimed.' };
  }
  if (!def.check(state)) {
    return { ok: false, message: 'Objective not yet completed.' };
  }
  p.claimedGoalIds.push(goalId);
  p.spiritStones += def.rewardStones;
  p.daoPoints += def.rewardDao;
  let extra = '';
  if (def.rewardItemId) {
    addItemToPlayer(state, def.rewardItemId, 1, true);
    extra = `, +1× ${getItemDef(def.rewardItemId)?.name ?? def.rewardItemId}`;
  }
  p.chronicle.push(`Dao Milestone [${def.title}] fulfilled (+${def.rewardStones} stones, +${def.rewardDao} Dao${extra}).`);
  return {
    ok: true,
    message: `Claimed [${def.title}]: +${def.rewardStones} stones, +${def.rewardDao} Dao${extra}!`,
  };
}
