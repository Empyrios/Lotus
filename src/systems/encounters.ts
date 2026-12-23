import { SeededRNG } from '../core/rng';
import type {
  ActiveEncounter,
  EncounterChoice,
  EncounterDef,
  EncounterOutcome,
  GameState,
} from '../core/types';
import { ENCOUNTER_MAP, ENCOUNTERS } from '../data/encounters';
import { getItemDef } from '../data/items';
import { getRealmDef } from '../data/realms';
import { getTechniqueDef } from '../data/techniques';
import { addItemToPlayer, buildEnemyCombatant, buildNpcCombatant, createCombat } from './combat';
import { ENEMY_MAP } from '../data/enemies';
import { syncPlayerDerivedStats } from './cultivation';

export function checkChoiceRequirements(state: GameState, choice: EncounterChoice): { ok: boolean; hint?: string } {
  const req = choice.req;
  if (!req) return { ok: true };
  const p = state.player;
  if (req.minRealm && getRealmDef(p.realm).index < getRealmDef(req.minRealm).index) {
    return { ok: false, hint: `Requires ${getRealmDef(req.minRealm).name}` };
  }
  if (req.minStones && p.spiritStones < req.minStones) {
    return { ok: false, hint: `Needs ${req.minStones} stones` };
  }
  if (req.itemId && !p.inventory.some((i) => i.itemId === req.itemId && i.qty > 0)) {
    const def = getItemDef(req.itemId);
    return { ok: false, hint: `Needs ${def?.name ?? req.itemId}` };
  }
  if (req.minAttr) {
    for (const [k, val] of Object.entries(req.minAttr)) {
      const curr = p.attributes[k as keyof typeof p.attributes];
      if (val !== undefined && curr < val) {
        return { ok: false, hint: `Needs ${k} ${val}` };
      }
    }
  }
  if (req.factionId && req.minReputation !== undefined) {
    const rep = state.factions[req.factionId]?.playerReputation ?? 0;
    if (rep < req.minReputation) {
      return { ok: false, hint: `Needs ${req.minReputation} rep` };
    }
  }
  if (req.flag && !p.flags[req.flag]) {
    return { ok: false, hint: 'Requirement unmet' };
  }
  return { ok: true };
}

export function selectRandomEncounter(state: GameState, rng: SeededRNG): EncounterDef | null {
  const p = state.player;
  const pIdx = getRealmDef(p.realm).index;

  const eligible = ENCOUNTERS.filter((enc) => {
    if (enc.unique && p.completedEncounters.includes(enc.id)) return false;
    if (enc.regions && !enc.regions.includes(p.region)) return false;
    if (enc.minRealm && pIdx < getRealmDef(enc.minRealm).index) return false;
    if (enc.maxRealm && pIdx > getRealmDef(enc.maxRealm).index) return false;
    if (enc.reqFlag && !p.flags[enc.reqFlag]) return false;
    if (enc.forbidFlag && p.flags[enc.forbidFlag]) return false;
    return true;
  });

  if (eligible.length === 0) return null;
  // Blend procedural context encounter (~18% of rolls) using live NPCs/ruins
  const rarityWeight: Record<string, number> = {
    mortal: 32,
    spirit: 24,
    earth: 16,
    heaven: 8,
    immortal: 3,
    primordial: 1,
  };
  return rng.weightedPick(
    eligible.map((enc) => ({ value: enc, weight: rarityWeight[enc.rarity] ?? 10 })),
  );
}

/**
 * Generates a live contextual encounter referencing a persistent NPC or unclaimed POI
 * in the player's current region so exploration stays surprising across hundreds of hours.
 */
export function synthesizeProceduralEncounter(state: GameState, rng: SeededRNG): ActiveEncounter | null {
  const p = state.player;
  const alive = state.npcs.filter((n) => n.alive);
  if (alive.length === 0) return null;
  const local = alive.filter((n) => n.lastKnownRegion === p.region);
  const npc = local.length > 0 ? rng.pick(local) : rng.pick(alive);
  npc.metPlayer = true;
  npc.lastSeenDay = state.day;

  const baseDef = ENCOUNTER_MAP['enc_npc_encounter_generic']!;
  const weather = state.weather[p.region].replace('_', ' ');
  const hooks = [
    `Beneath ${weather} skies, ${npc.name} (${npc.title}) steps onto the ridge ahead, scanning your spirit aura with guarded intent.`,
    `${npc.name} leans quietly against a weathered milestone, wiping ash from their blade. "Strange season for roaming alone, friend."`,
    `You cross paths with ${npc.name} near a dry stream. Both of you pause, weighing the cost of drawing steel versus trading news.`,
  ];
  const active: ActiveEncounter = {
    encounterId: baseDef.id,
    title: `Path Crossing: ${npc.name}`,
    text: rng.pick(hooks),
    involvedNpcId: npc.id,
  };
  state.activeEncounter = active;
  return active;
}

export function openEncounter(state: GameState, def: EncounterDef, rng: SeededRNG, poiId?: string): ActiveEncounter {
  let involvedNpcId: string | undefined;
  if (def.category === 'npc') {
    const alive = state.npcs.filter((n) => n.alive);
    if (alive.length > 0) {
      const local = alive.filter((n) => n.lastKnownRegion === state.player.region);
      const picked = local.length > 0 ? rng.pick(local) : rng.pick(alive);
      involvedNpcId = picked.id;
      picked.metPlayer = true;
      picked.lastSeenDay = state.day;
    }
  }
  const active: ActiveEncounter = {
    encounterId: def.id,
    title: def.title,
    text: def.text,
    involvedNpcId,
    poiId,
  };
  state.activeEncounter = active;
  return active;
}

export function applyEncounterChoice(
  state: GameState,
  choiceId: string,
  rng: SeededRNG,
): { outcome: EncounterOutcome; notes: string[]; nextEncounter: ActiveEncounter | null; combatStarted: boolean } {
  const active = state.activeEncounter;
  if (!active) {
    throw new Error('No active encounter');
  }
  const def = ENCOUNTER_MAP[active.encounterId];
  if (!def) {
    throw new Error(`Encounter definition missing: ${active.encounterId}`);
  }
  const choice = def.choices.find((c) => c.id === choiceId);
  if (!choice) {
    throw new Error(`Choice missing: ${choiceId}`);
  }

  let success = true;
  if (choice.outcomes.length > 1 && choice.successChance !== undefined) {
    let prob = choice.successChance;
    if (choice.attrCheck) {
      const stat = state.player.attributes[choice.attrCheck];
      prob += (stat - 8) * 0.028;
    }
    prob += (state.player.attributes.luck - 8) * 0.01;
    success = rng.chance(Math.min(0.96, Math.max(0.12, prob)));
  }

  const outcome = (success ? choice.outcomes[0] : choice.outcomes[1] ?? choice.outcomes[0])!;
  const p = state.player;
  const notes: string[] = [];

  if (outcome.hpDelta) {
    p.hp = Math.max(1, Math.min(p.maxHp, p.hp + outcome.hpDelta));
    notes.push(`HP ${outcome.hpDelta > 0 ? '+' : ''}${outcome.hpDelta}`);
  }
  if (outcome.qiDelta) {
    p.qi = Math.max(0, Math.min(p.maxQi, p.qi + outcome.qiDelta));
  }
  if (outcome.soulDelta) {
    p.soul = Math.max(0, Math.min(p.maxSoul, p.soul + outcome.soulDelta));
    notes.push(`Soul ${outcome.soulDelta > 0 ? '+' : ''}${outcome.soulDelta}`);
  }
  if (outcome.qiProgressDelta) {
    p.qiProgress = Math.min(100, Math.max(0, p.qiProgress + outcome.qiProgressDelta));
    notes.push(`Qi Progress ${outcome.qiProgressDelta > 0 ? '+' : ''}${outcome.qiProgressDelta}%`);
  }
  if (outcome.stonesDelta) {
    p.spiritStones = Math.max(0, p.spiritStones + outcome.stonesDelta);
    notes.push(`Spirit Stones ${outcome.stonesDelta > 0 ? '+' : ''}${outcome.stonesDelta}`);
  }
  if (outcome.daoDelta) {
    p.daoPoints += outcome.daoDelta;
    notes.push(`Dao +${outcome.daoDelta}`);
  }
  if (outcome.foundationDelta) {
    p.foundation = Math.min(100, Math.max(20, p.foundation + outcome.foundationDelta));
    notes.push(`Foundation ${outcome.foundationDelta > 0 ? '+' : ''}${outcome.foundationDelta}`);
  }
  if (outcome.stabilityDelta) {
    p.stability = Math.min(100, Math.max(0, p.stability + outcome.stabilityDelta));
    notes.push(`Stability ${outcome.stabilityDelta > 0 ? '+' : ''}${outcome.stabilityDelta}`);
  }
  if (outcome.lifespanDeltaYears) {
    p.maxLifespanYears += outcome.lifespanDeltaYears;
    notes.push(`Lifespan +${outcome.lifespanDeltaYears}y`);
  }
  if (outcome.karmaDelta) {
    p.karma = Math.max(-100, Math.min(100, p.karma + outcome.karmaDelta));
    notes.push(`Karma ${outcome.karmaDelta > 0 ? '+' : ''}${outcome.karmaDelta}`);
  }
  if (outcome.fameDelta) {
    p.fame = Math.max(0, p.fame + outcome.fameDelta);
    notes.push(`Fame +${outcome.fameDelta}`);
  }
  if (outcome.injury) {
    p.injuries.push({
      id: `inj_${state.day}_${rng.int(10, 999)}`,
      name: outcome.injury,
      severity: 'minor',
      effectText: '-8% combat stats until healed',
      daysToHeal: 30,
      statPenaltyPct: 8,
    });
    notes.push(`Injured: ${outcome.injury}`);
  }
  if (outcome.removeItemId) {
    const idx = p.inventory.findIndex((i) => i.itemId === outcome.removeItemId && i.qty > 0);
    if (idx >= 0) {
      p.inventory[idx]!.qty -= 1;
      if (p.inventory[idx]!.qty <= 0) p.inventory.splice(idx, 1);
    }
  }
  if (outcome.items) {
    for (const it of outcome.items) {
      const iDef = getItemDef(it.itemId);
      addItemToPlayer(state, it.itemId, it.qty, !it.unidentified && !iDef?.unidentifiedByDefault);
      notes.push(`Received ${it.qty}× ${it.unidentified || iDef?.unidentifiedByDefault ? 'Unidentified Relic' : iDef?.name ?? it.itemId}`);
    }
  }
  if (outcome.teachTechniqueId) {
    const tDef = getTechniqueDef(outcome.teachTechniqueId);
    if (tDef && !p.knownTechniques.includes(tDef.id)) {
      p.knownTechniques.push(tDef.id);
      if (tDef.kind === 'passive' && p.passiveTechniques.length < 4) p.passiveTechniques.push(tDef.id);
      else if (tDef.kind !== 'passive' && p.equippedTechniques.length < 6) p.equippedTechniques.push(tDef.id);
      notes.push(`Learned [${tDef.name}]!`);
    }
  }
  if (outcome.factionRep && state.factions[outcome.factionRep.factionId]) {
    const fac = state.factions[outcome.factionRep.factionId]!;
    fac.playerReputation = Math.max(-100, Math.min(100, fac.playerReputation + outcome.factionRep.delta));
    notes.push(`${fac.name} Rep ${outcome.factionRep.delta > 0 ? '+' : ''}${outcome.factionRep.delta}`);
  }
  if (outcome.setFlag) {
    p.flags[outcome.setFlag] = true;
  }
  if (outcome.titleId && !p.titles.includes(outcome.titleId)) {
    p.titles.push(outcome.titleId);
  }
  if (outcome.rumour) {
    state.rumours.unshift({
      id: `rum_${state.day}_${rng.int(10, 999)}`,
      day: state.day,
      title: def.title,
      text: outcome.rumour,
      region: p.region,
      accuracy: rng.chance(0.75) ? 'true' : 'half_true',
      verified: false,
    });
    notes.push('New rumour recorded in Journal.');
  }
  if (outcome.npcRelationDelta && active.involvedNpcId) {
    const npc = state.npcs.find((n) => n.id === active.involvedNpcId);
    if (npc) {
      const rel = npc.relationships['player'] ?? {
        targetId: 'player',
        affinity: 0,
        trust: 30,
        grudge: 0,
        tag: 'stranger',
      };
      rel.affinity = Math.max(-100, Math.min(100, rel.affinity + outcome.npcRelationDelta));
      if (rel.affinity >= 30) rel.tag = 'friend';
      else if (rel.affinity <= -25) rel.tag = 'rival';
      else if (rel.affinity > 0) rel.tag = 'acquaintance';
      npc.relationships['player'] = rel;
      notes.push(`${npc.name} Affinity ${outcome.npcRelationDelta > 0 ? '+' : ''}${outcome.npcRelationDelta}`);
    }
  }

  if (def.unique && !p.completedEncounters.includes(def.id)) {
    p.completedEncounters.push(def.id);
  }
  syncPlayerDerivedStats(p, false);
  active.resolvedOutcome = outcome;
  active.rolledSuccess = success;

  let combatStarted = false;
  if (outcome.triggerCombatEnemyId) {
    const eDef = ENEMY_MAP[outcome.triggerCombatEnemyId];
    if (eDef) {
      state.activeCombat = createCombat(state, buildEnemyCombatant(eDef), 'normal');
      combatStarted = true;
    }
  } else if (outcome.triggerNpcCombat && active.involvedNpcId) {
    const npc = state.npcs.find((n) => n.id === active.involvedNpcId && n.alive);
    if (npc) {
      state.activeCombat = createCombat(state, buildNpcCombatant(npc), 'npc');
      combatStarted = true;
    }
  }

  let nextEncounter: ActiveEncounter | null = null;
  if (outcome.nextStageId && ENCOUNTER_MAP[outcome.nextStageId]) {
    nextEncounter = openEncounter(state, ENCOUNTER_MAP[outcome.nextStageId]!, rng, active.poiId);
  }

  return { outcome, notes, nextEncounter, combatStarted };
}
