import { SeededRNG } from '../core/rng';
import type { GameState } from '../core/types';
import { getItemDef } from '../data/items';
import { getRealmDef } from '../data/realms';
import { addItemToPlayer } from './combat';

export interface SchemeResult {
  ok: boolean;
  message: string;
  daysSpent: number;
}

/**
 * Reverend Insanity-style ruthless scheming against persistent NPCs:
 * investigate secrets, poison tea, blackmail elders, frame rivals, and extract blood-cores.
 */
export function schemeInvestigateNpc(
  state: GameState,
  npcId: string,
  rng: SeededRNG,
): SchemeResult {
  const npc = state.npcs.find((n) => n.id === npcId && n.alive);
  if (!npc) return { ok: false, message: 'Target is dead or vanished.', daysSpent: 0 };
  const p = state.player;
  npc.metPlayer = true;
  npc.isConcealed = false;
  npc.lastSeenDay = state.day;

  const chance = Math.min(0.92, 0.42 + p.attributes.wisdom * 0.03 + (p.primaryPath === 'wisdom' || p.primaryPath === 'shadow' ? 0.18 : 0));
  if (rng.chance(chance)) {
    if (!p.blackmailNpcIds.includes(npc.id)) p.blackmailNpcIds.push(npc.id);
    p.daoPoints += 4;
    return {
      ok: true,
      message: `Uncovered ${npc.name}'s secret (${getRealmDef(npc.realm).name}, ${npc.spiritStones} stones)! You now hold BLACKMAIL leverage.`,
      daysSpent: 5,
    };
  }
  const rel = npc.relationships['player'];
  if (rel) {
    rel.affinity = Math.max(-100, rel.affinity - 10);
    rel.grudge = Math.min(100, rel.grudge + 15);
  }
  return {
    ok: true,
    message: `Your probe aroused ${npc.name}'s suspicion! (-10 affinity, +15 grudge)`,
    daysSpent: 5,
  };
}

export function schemePoisonNpc(
  state: GameState,
  npcId: string,
  rng: SeededRNG,
): SchemeResult {
  const npc = state.npcs.find((n) => n.id === npcId && n.alive);
  if (!npc) return { ok: false, message: 'Target no longer breathes.', daysSpent: 0 };
  const p = state.player;

  const poisonIdx = p.inventory.findIndex(
    (i) => (i.itemId === 'venom_sac' || i.itemId === 'blood_vial') && i.qty > 0,
  );
  if (poisonIdx < 0) {
    return { ok: false, message: 'Requires 1× Mire-Viper Venom Sac or Congealed Beast Blood.', daysSpent: 0 };
  }
  const used = p.inventory[poisonIdx]!;
  used.qty -= 1;
  if (used.qty <= 0) p.inventory.splice(poisonIdx, 1);

  p.karma = Math.max(-100, p.karma - 16);
  const chance = Math.min(0.9, 0.45 + p.attributes.wisdom * 0.025 + (p.primaryPath === 'venom' || p.primaryPath === 'alchemy' ? 0.2 : 0));
  if (rng.chance(chance)) {
    if (!p.poisonedNpcIds.includes(npc.id)) p.poisonedNpcIds.push(npc.id);
    return {
      ok: true,
      message: `Laced ${npc.name}'s cup with ${getItemDef(used.itemId)?.name}! Their combat will start weakened (65% HP, Poisoned & Weakened).`,
      daysSpent: 4,
    };
  }
  const rel = npc.relationships['player'];
  if (rel) {
    rel.affinity = -100;
    rel.grudge = 100;
    rel.tag = 'enemy';
  }
  p.bountyLevel = Math.min(10, p.bountyLevel + 1);
  return {
    ok: true,
    message: `${npc.name} smelled the toxin! They swore blood-revenge (+1 Bounty Level).`,
    daysSpent: 4,
  };
}

export function schemeBlackmailNpc(
  state: GameState,
  npcId: string,
): SchemeResult {
  const npc = state.npcs.find((n) => n.id === npcId && n.alive);
  if (!npc) return { ok: false, message: 'Target is gone.', daysSpent: 0 };
  const p = state.player;
  if (!p.blackmailNpcIds.includes(npc.id)) {
    return { ok: false, message: 'Investigate this cultivator first to gather blackmail leverage!', daysSpent: 0 };
  }
  const squeeze = Math.max(40, Math.round(npc.spiritStones * 0.45));
  npc.spiritStones = Math.max(0, npc.spiritStones - squeeze);
  p.spiritStones += squeeze;
  p.karma = Math.max(-100, p.karma - 14);
  p.blackmailNpcIds = p.blackmailNpcIds.filter((id) => id !== npc.id);
  const rel = npc.relationships['player'];
  if (rel) {
    rel.affinity = Math.max(-100, rel.affinity - 35);
    rel.grudge = Math.min(100, rel.grudge + 45);
    rel.tag = 'rival';
  }
  return {
    ok: true,
    message: `Blackmailed ${npc.name} for ${squeeze} spirit stones! Leverage spent — watch your back.`,
    daysSpent: 3,
  };
}

export function schemeFrameNpc(
  state: GameState,
  npcId: string,
  rng: SeededRNG,
): SchemeResult {
  const npc = state.npcs.find((n) => n.id === npcId && n.alive);
  if (!npc) return { ok: false, message: 'Target is gone.', daysSpent: 0 };
  const p = state.player;
  if (p.spiritStones < 30) return { ok: false, message: 'Needs 30 stones for forged sect tokens.', daysSpent: 0 };
  const rival = state.npcs.find((n) => n.alive && n.id !== npc.id && n.factionId !== npc.factionId);
  if (!rival) return { ok: false, message: 'No suitable rival nearby to provoke.', daysSpent: 0 };

  p.spiritStones -= 30;
  p.karma = Math.max(-100, p.karma - 18);
  const nRank = getRealmDef(npc.realm).index;
  const rRank = getRealmDef(rival.realm).index;
  if (rng.chance(0.55 + (rRank - nRank) * 0.08)) {
    npc.alive = false;
    state.history.unshift({
      id: `hist_${state.day}_frame_${npc.id}`,
      day: state.day,
      category: 'death',
      region: npc.lastKnownRegion,
      text: `After mysterious forged evidence surfaced, ${rival.name} slew ${npc.name}!`,
    });
    const loot = Math.round(npc.spiritStones * 0.35);
    p.spiritStones += loot;
    return {
      ok: true,
      message: `Your forged tokens sparked a duel! ${rival.name} killed ${npc.name}; you scavenged ${loot} stones from the aftermath.`,
      daysSpent: 8,
    };
  }
  if (!p.poisonedNpcIds.includes(npc.id)) p.poisonedNpcIds.push(npc.id);
  return {
    ok: true,
    message: `${npc.name} survived ${rival.name}'s ambush heavily wounded! They are ripe to finish off.`,
    daysSpent: 8,
  };
}

export function extractBloodCore(state: GameState): SchemeResult {
  const p = state.player;
  const idx = p.inventory.findIndex((i) => i.itemId === 'blood_core_shard' && i.qty > 0);
  if (idx < 0) return { ok: false, message: 'No Forbidden Blood-Core Shard in satchel.', daysSpent: 0 };
  const slot = p.inventory[idx]!;
  slot.qty -= 1;
  if (slot.qty <= 0) p.inventory.splice(idx, 1);

  p.qiProgress = Math.min(100, p.qiProgress + 36);
  p.stability = Math.max(0, p.stability - 12);
  p.foundation = Math.max(20, p.foundation - 5);
  p.karma = Math.max(-100, p.karma - 20);
  p.bountyLevel = Math.min(10, p.bountyLevel + 1);
  for (const fac of Object.values(state.factions)) {
    if (fac.alignment === 'righteous') fac.playerReputation = Math.max(-100, fac.playerReputation - 8);
  }
  return {
    ok: true,
    message: 'Absorbed Forbidden Blood-Core! +36% Qi progress, -12 Stability, -5 Foundation, +1 Bounty Level.',
    daysSpent: 5,
  };
}

export function craftSubstituteDoll(state: GameState): SchemeResult {
  const p = state.player;
  if (p.spiritStones < 450) {
    return { ok: false, message: 'Binding a Soul-Substitute Puppet costs 450 spirit stones.', daysSpent: 0 };
  }
  p.spiritStones -= 450;
  addItemToPlayer(state, 'substitute_doll', 1, true);
  return {
    ok: true,
    message: 'Wove a Soul-Substitute Straw Puppet! It will shatter to save your life once upon fatal defeat.',
    daysSpent: 12,
  };
}
