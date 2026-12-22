import { SeededRNG } from '../core/rng';
import type { FactionState, GameState, PoiNode, SectMission, SectRank } from '../core/types';
import { FACTIONS } from '../data/factions';
import { getRealmDef } from '../data/realms';
import { addItemToPlayer } from './combat';

export function buildInitialFactions(pois: readonly PoiNode[]): Record<string, FactionState> {
  const map: Record<string, FactionState> = {};
  for (const def of FACTIONS) {
    map[def.id] = {
      id: def.id,
      name: def.name,
      power: def.initialPower,
      treasury: def.initialPower * 80,
      morale: 75,
      controlledPoiIds: pois.filter((p) => p.factionId === def.id).map((p) => p.id),
      relations: { ...def.initialRelations },
      atWarWith: [],
      leaderNpcId: null,
      playerReputation: 0,
      playerRank: 'none',
      playerContribution: 0,
      memberNpcIds: [],
      alignment: def.alignment,
      primaryPaths: [...def.primaryPaths],
      color: def.color,
    };
  }
  return map;
}

export const RANK_ORDER: readonly SectRank[] = [
  'none',
  'outer_disciple',
  'inner_disciple',
  'core_disciple',
  'elder',
  'sect_master',
];

export const RANK_LABELS: Record<SectRank, string> = {
  none: 'Unaffiliated',
  outer_disciple: 'Outer Disciple',
  inner_disciple: 'Inner Disciple',
  core_disciple: 'Core Disciple',
  elder: 'Elder',
  sect_master: 'Sect Master',
};

export function joinFaction(state: GameState, factionId: string): { ok: boolean; message: string } {
  const fac = state.factions[factionId];
  if (!fac) return { ok: false, message: 'Faction not found.' };
  if (state.player.factionId) {
    return { ok: false, message: 'Leave or betray your current sect before joining another.' };
  }
  if (fac.playerReputation < -20) {
    return { ok: false, message: `${fac.name} despises your name (-20 rep minimum required).` };
  }
  state.player.factionId = factionId;
  fac.playerRank = 'outer_disciple';
  fac.playerContribution = Math.max(fac.playerContribution, 20);
  state.player.chronicle.push(`Day ${state.day}: Joined ${fac.name} as Outer Disciple.`);
  refreshSectMissions(state, new SeededRNG(state.rngState ^ state.day));
  return { ok: true, message: `Joined ${fac.name} as an Outer Disciple.` };
}

export function leaveFaction(state: GameState): { ok: boolean; message: string } {
  const fid = state.player.factionId;
  if (!fid || !state.factions[fid]) return { ok: false, message: 'You belong to no sect.' };
  const fac = state.factions[fid]!;
  fac.playerRank = 'none';
  fac.playerReputation = Math.max(-100, fac.playerReputation - 28);
  state.player.factionId = null;
  state.player.activeMission = null;
  state.player.chronicle.push(`Day ${state.day}: Defected from ${fac.name}.`);
  return { ok: true, message: `Severed ties with ${fac.name} (-28 reputation). They will remember.` };
}

export function promotePlayerRank(state: GameState): { ok: boolean; message: string } {
  const fid = state.player.factionId;
  if (!fid || !state.factions[fid]) return { ok: false, message: 'Join a sect first.' };
  const fac = state.factions[fid]!;
  const currIdx = RANK_ORDER.indexOf(fac.playerRank);
  if (currIdx >= RANK_ORDER.length - 1) return { ok: false, message: 'Already Sect Master!' };
  const nextRank = RANK_ORDER[currIdx + 1]!;
  const reqs: Record<SectRank, { contrib: number; realmIdx: number }> = {
    none: { contrib: 0, realmIdx: 0 },
    outer_disciple: { contrib: 0, realmIdx: 0 },
    inner_disciple: { contrib: 80, realmIdx: 1 },
    core_disciple: { contrib: 220, realmIdx: 2 },
    elder: { contrib: 500, realmIdx: 4 },
    sect_master: { contrib: 1000, realmIdx: 5 },
  };
  const r = reqs[nextRank];
  if (fac.playerContribution < r.contrib) {
    return { ok: false, message: `Requires ${r.contrib} contribution (have ${fac.playerContribution}).` };
  }
  if (getRealmDef(state.player.realm).index < r.realmIdx) {
    return { ok: false, message: `Requires higher cultivation realm to hold ${RANK_LABELS[nextRank]}.` };
  }
  fac.playerContribution -= r.contrib;
  fac.playerRank = nextRank;
  if (nextRank === 'elder' && !state.player.titles.includes('sect_elder_title')) {
    state.player.titles.push('sect_elder_title');
  }
  state.history.unshift({
    id: `hist_${state.day}_rank_${nextRank}`,
    day: state.day,
    category: 'faction',
    text: `${state.player.name} rose to ${RANK_LABELS[nextRank]} of ${fac.name}.`,
  });
  return { ok: true, message: `Promoted to ${RANK_LABELS[nextRank]} of ${fac.name}!` };
}

export function refreshSectMissions(state: GameState, rng: SeededRNG): void {
  const fid = state.player.factionId;
  if (!fid) return;
  const missions: SectMission[] = [
    {
      id: `mis_gather_${state.day}`,
      title: 'Tribute Spirit Grass Harvest',
      kind: 'gather',
      description: 'Deliver 3× Morning-Dew Spirit Grass to replenish sect alchemy stores.',
      targetItemId: 'spirit_grass',
      targetQty: 3,
      rewardContribution: 55,
      rewardStones: 45,
      completed: false,
      accepted: false,
    },
    {
      id: `mis_hunt_${state.day}`,
      title: 'Border Patrol Suppression',
      kind: 'hunt',
      description: 'Defeat any hostile beast or rogue cultivator in open exploration.',
      rewardContribution: 70,
      rewardStones: 65,
      completed: false,
      accepted: false,
    },
    {
      id: `mis_cult_${state.day}`,
      title: 'Seclusion Audit',
      kind: 'cultivate',
      description: 'Demonstrate diligent Qi accumulation (+10 Dao or cultivate 10+ days).',
      rewardContribution: 45,
      rewardStones: 35,
      completed: rng.chance(0),
      accepted: false,
    },
  ];
  state.availableMissions = missions;
}

export function acceptMission(state: GameState, missionId: string): { ok: boolean; message: string } {
  const m = state.availableMissions.find((x) => x.id === missionId);
  if (!m) return { ok: false, message: 'Mission unavailable.' };
  m.accepted = true;
  state.player.activeMission = m;
  return { ok: true, message: `Accepted mission: ${m.title}.` };
}

export function turnInMission(state: GameState): { ok: boolean; message: string } {
  const fid = state.player.factionId;
  const m = state.player.activeMission;
  if (!fid || !m || !state.factions[fid]) return { ok: false, message: 'No active sect mission.' };
  const fac = state.factions[fid]!;

  if (m.kind === 'gather' && m.targetItemId && m.targetQty) {
    const owned = state.player.inventory
      .filter((i) => i.itemId === m.targetItemId)
      .reduce((s, i) => s + i.qty, 0);
    if (owned < m.targetQty) {
      return { ok: false, message: `Need ${m.targetQty}× required herbs (have ${owned}).` };
    }
    let rem = m.targetQty;
    for (let i = state.player.inventory.length - 1; i >= 0 && rem > 0; i--) {
      const slot = state.player.inventory[i]!;
      if (slot.itemId === m.targetItemId) {
        const take = Math.min(rem, slot.qty);
        slot.qty -= take;
        rem -= take;
        if (slot.qty <= 0) state.player.inventory.splice(i, 1);
      }
    }
  } else if (m.kind === 'hunt' && !m.completed) {
    return { ok: false, message: 'Defeat a foe in combat first to complete this patrol.' };
  }

  fac.playerContribution += m.rewardContribution;
  fac.playerReputation = Math.min(100, fac.playerReputation + 8);
  state.player.spiritStones += m.rewardStones;
  state.player.activeMission = null;
  state.availableMissions = state.availableMissions.filter((x) => x.id !== m.id);
  return {
    ok: true,
    message: `Mission completed! +${m.rewardContribution} contribution, +${m.rewardStones} spirit stones.`,
  };
}

export function redeemFactionStore(
  state: GameState,
  itemId: string,
  contribCost: number,
): { ok: boolean; message: string } {
  const fid = state.player.factionId;
  if (!fid || !state.factions[fid]) return { ok: false, message: 'Join a sect first.' };
  const fac = state.factions[fid]!;
  if (fac.playerContribution < contribCost) {
    return { ok: false, message: `Requires ${contribCost} contribution.` };
  }
  fac.playerContribution -= contribCost;
  addItemToPlayer(state, itemId, 1, true);
  return { ok: true, message: `Exchanged ${contribCost} contribution for sect supply.` };
}

export function foundPlayerSect(state: GameState, name: string): { ok: boolean; message: string } {
  if (getRealmDef(state.player.realm).index < 4) {
    return { ok: false, message: 'Reach Core Condensation to command the respect required to found a sect.' };
  }
  if (state.player.spiritStones < 800) {
    return { ok: false, message: 'Founding a sect requires 800 spirit stones to anchor spirit veins.' };
  }
  const cleanName = name.trim() || `${state.player.name}'s Lotus Hall`;
  const id = `player_sect_${state.seed}`;
  if (state.factions[id]) return { ok: false, message: 'You have already founded a sect.' };

  state.player.spiritStones -= 800;
  state.factions[id] = {
    id,
    name: cleanName,
    isPlayerFounded: true,
    power: 32,
    treasury: 800,
    morale: 90,
    controlledPoiIds: [],
    relations: {},
    atWarWith: [],
    leaderNpcId: null,
    playerReputation: 100,
    playerRank: 'sect_master',
    playerContribution: 500,
    memberNpcIds: [],
    alignment: state.player.alignment,
    primaryPaths: [state.player.primaryPath],
    color: '#c7a45a',
  };
  state.player.factionId = id;
  state.history.unshift({
    id: `hist_${state.day}_found_sect`,
    day: state.day,
    category: 'faction',
    region: state.player.region,
    text: `${state.player.name} established ${cleanName}, reshaping regional politics!`,
  });
  return { ok: true, message: `Founded [${cleanName}]! You now stand as Sect Master.` };
}

export function simulateFactionPolitics(state: GameState, elapsedDays: number, rng: SeededRNG): void {
  if (elapsedDays < 30) return;
  const list = Object.values(state.factions).filter((f) => !f.isPlayerFounded);
  if (list.length < 2) return;
  if (!rng.chance(0.35)) return;

  const a = rng.pick(list);
  const b = rng.pick(list);
  if (a.id === b.id) return;
  const rel = a.relations[b.id] ?? 0;
  if (rel < -40) {
    a.power = Math.max(20, a.power + rng.int(-4, 5));
    b.power = Math.max(20, b.power + rng.int(-4, 5));
    state.history.unshift({
      id: `hist_${state.day}_war_${a.id}_${b.id}`,
      day: state.day,
      category: 'war',
      text: `Border clashes erupted between ${a.name} and ${b.name} over mineral veins.`,
    });
  }
}
