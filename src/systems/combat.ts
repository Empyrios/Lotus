import { SeededRNG } from '../core/rng';
import type {
  ActiveStatus,
  Combatant,
  CombatState,
  EnemyDef,
  GameState,
  NpcEntity,
  StatusEffectId,
  TechniqueDef,
} from '../core/types';
import { ENEMY_MAP } from '../data/enemies';
import { getItemDef } from '../data/items';
import { getPathMultiplier } from '../data/paths';
import { getRealmDef, getRealmRankNumeric } from '../data/realms';
import { getTechniqueDef } from '../data/techniques';
import { computePlayerStats } from './cultivation';

export function buildPlayerCombatant(state: GameState): Combatant {
  const p = state.player;
  const stats = computePlayerStats(p);
  return {
    id: 'player',
    name: p.name,
    isPlayer: true,
    realm: p.realm,
    substage: p.substage,
    path: p.primaryPath,
    hp: Math.max(1, Math.min(stats.maxHp, p.hp)),
    maxHp: stats.maxHp,
    qi: Math.max(0, Math.min(stats.maxQi, p.qi)),
    maxQi: stats.maxQi,
    soul: Math.max(0, Math.min(stats.maxSoul, p.soul)),
    maxSoul: stats.maxSoul,
    atk: stats.atk,
    def: stats.def,
    speed: stats.speed,
    crit: stats.crit,
    techniques: [...p.equippedTechniques],
    cooldowns: {},
    statuses: [],
    defending: false,
    concealed: p.concealedRealm,
    scoutedByPlayer: true,
  };
}

export function buildEnemyCombatant(enemy: EnemyDef, scaleMult = 1): Combatant {
  return {
    id: `enemy_${enemy.id}`,
    name: enemy.name,
    isPlayer: false,
    enemyDefId: enemy.id,
    realm: enemy.realm,
    substage: enemy.substage,
    path: enemy.path,
    hp: Math.round(enemy.hp * scaleMult),
    maxHp: Math.round(enemy.hp * scaleMult),
    qi: Math.round(enemy.qi * scaleMult),
    maxQi: Math.round(enemy.qi * scaleMult),
    soul: Math.round(enemy.soul * scaleMult),
    maxSoul: Math.round(enemy.soul * scaleMult),
    atk: Math.round(enemy.atk * scaleMult),
    def: Math.round(enemy.def * scaleMult),
    speed: Math.round(enemy.speed * (0.95 + scaleMult * 0.05)),
    crit: enemy.isBoss ? 0.19 : 0.11,
    techniques: [...enemy.techniques],
    cooldowns: {},
    statuses: [],
    defending: false,
    concealed: false,
    scoutedByPlayer: !enemy.isBoss,
    aiProfile: enemy.aiProfile,
    isBoss: enemy.isBoss,
  };
}

export function buildNpcCombatant(npc: NpcEntity): Combatant {
  const r = getRealmDef(npc.realm);
  const mult = r.statMultiplier * (1 + npc.substage * 0.14);
  const hp = Math.round(135 * mult);
  const qi = Math.round(95 * mult);
  const soul = Math.round(80 * mult);
  return {
    id: npc.id,
    name: `${npc.name} (${npc.title})`,
    isPlayer: false,
    npcId: npc.id,
    realm: npc.realm,
    substage: npc.substage,
    path: npc.path,
    hp,
    maxHp: hp,
    qi,
    maxQi: qi,
    soul,
    maxSoul: soul,
    atk: Math.round(22 * mult),
    def: Math.round(12 * mult),
    speed: Math.round(15 * Math.sqrt(mult)),
    crit: 0.12,
    techniques: [...npc.techniques],
    cooldowns: {},
    statuses: [],
    defending: false,
    concealed: npc.isConcealed,
    scoutedByPlayer: !npc.isConcealed,
    aiProfile: npc.personality.ruthlessness > 65 ? 'aggressive' : 'cunning',
  };
}

export function createCombat(
  state: GameState,
  enemy: Combatant,
  kind: CombatState['kind'] = 'normal',
  tribulationWave?: number,
  tribulationTotalWaves?: number,
): CombatState {
  state.uidCounter += 1;
  // Unforgiving mode raises enemy lethality noticeably
  if (state.player.difficulty === 'unforgiving' && kind !== 'spar') {
    enemy.hp = Math.round(enemy.hp * 1.26);
    enemy.maxHp = enemy.hp;
    enemy.atk = Math.round(enemy.atk * 1.24);
    enemy.def = Math.round(enemy.def * 1.18);
  }
  const player = buildPlayerCombatant(state);
  const startLogs: CombatState['log'] = [
    {
      turn: 1,
      text:
        kind === 'tribulation'
          ? `Thunder gathers above! Heavenly Tribulation Wave ${tribulationWave ?? 1}/${tribulationTotalWaves ?? 1}: ${enemy.name} descends!`
          : `Hostile pressure erupts! You face ${enemy.name}.`,
      tone: 'warn',
    },
  ];
  if (state.player.ambushBonusNextCombat && kind !== 'tribulation') {
    state.player.ambushBonusNextCombat = false;
    addOrRefreshStatus(player, 'intent', 2, 35);
    addOrRefreshStatus(enemy, 'armor_break', 2, 22);
    startLogs.push({
      turn: 1,
      text: 'Your prepared Formation Ambush catches the foe off-guard! (+Intent, Enemy Armor-Break)',
      tone: 'crit',
    });
  }
  // Apply poison/sabotage scheme effect on targeted NPC!
  if (enemy.npcId && state.player.poisonedNpcIds.includes(enemy.npcId)) {
    state.player.poisonedNpcIds = state.player.poisonedNpcIds.filter((id) => id !== enemy.npcId);
    enemy.hp = Math.max(1, Math.round(enemy.hp * 0.62));
    addOrRefreshStatus(enemy, 'poison', 4, Math.max(12, Math.round(enemy.maxHp * 0.05)));
    addOrRefreshStatus(enemy, 'weaken', 3, 25);
    startLogs.push({
      turn: 1,
      text: `${enemy.name} staggers from your poisoned tea! (Starts at 62% HP, Poisoned & Weakened)`,
      tone: 'crit',
    });
  }
  const combat: CombatState = {
    id: `cbt_${state.uidCounter}`,
    turn: 1,
    kind,
    player,
    enemy,
    log: startLogs,
    result: 'ongoing',
    tribulationWave,
    tribulationTotalWaves,
    surrenderAvailable: kind === 'normal' || kind === 'npc',
  };
  chooseEnemyIntent(combat, new SeededRNG(state.rngState ^ combat.turn));
  return combat;
}

function getStatus(c: Combatant, id: StatusEffectId): ActiveStatus | undefined {
  return c.statuses.find((s) => s.id === id);
}

function addOrRefreshStatus(
  c: Combatant,
  id: StatusEffectId,
  turns: number,
  power: number,
): void {
  const existing = getStatus(c, id);
  if (existing) {
    existing.turns = Math.max(existing.turns, turns);
    existing.power = Math.max(existing.power, power);
  } else {
    c.statuses.push({ id, turns, power });
  }
}

function computeRealmSuppression(attacker: Combatant, defender: Combatant): number {
  const diff = getRealmRankNumeric(attacker.realm, attacker.substage) -
    getRealmRankNumeric(defender.realm, defender.substage);
  if (diff === 0) return 1.0;
  // Harsh realm gap honoring Xianxia hierarchy while still rewardingly breakable via strategy
  return Math.min(2.5, Math.max(0.32, 1 + diff * 0.13));
}

function chooseEnemyIntent(combat: CombatState, rng: SeededRNG): void {
  const e = combat.enemy;
  const available = e.techniques
    .map((id) => getTechniqueDef(id))
    .filter((t): t is TechniqueDef => !!t && t.kind !== 'passive' && e.qi >= t.qiCost && (e.cooldowns[t.id] ?? 0) <= 0);

  if (available.length === 0) {
    e.intent = 'Strike';
    return;
  }
  const pick =
    e.hp < e.maxHp * 0.35
      ? available.find((t) => t.kind === 'defense' || t.kind === 'support') ?? rng.pick(available)
      : rng.pick(available);
  e.intent = pick.name;
}

function tickStatuses(combat: CombatState, c: Combatant): string[] {
  const notes: string[] = [];
  const next: ActiveStatus[] = [];

  for (const s of c.statuses) {
    if (s.id === 'burn') {
      const dmg = Math.max(3, Math.round(s.power + c.maxHp * 0.03));
      c.hp = Math.max(0, c.hp - dmg);
      notes.push(`${c.name} burns for ${dmg} HP.`);
    } else if (s.id === 'poison') {
      const dmg = Math.max(3, Math.round(s.power + c.maxHp * 0.035));
      c.hp = Math.max(0, c.hp - dmg);
      notes.push(`${c.name} suffers ${dmg} venom damage.`);
    } else if (s.id === 'bleed') {
      const dmg = Math.max(3, Math.round(s.power + c.maxHp * 0.025));
      c.hp = Math.max(0, c.hp - dmg);
      notes.push(`${c.name} bleeds for ${dmg} HP.`);
    } else if (s.id === 'regen') {
      const heal = Math.max(4, Math.round(s.power + c.maxHp * 0.04));
      c.hp = Math.min(c.maxHp, c.hp + heal);
      notes.push(`${c.name} recovers ${heal} HP.`);
    } else if (s.id === 'soul_shatter') {
      const sdmg = Math.max(3, Math.round(s.power));
      c.soul = Math.max(0, c.soul - sdmg);
      notes.push(`${c.name}'s soul aches (-${sdmg} Soul).`);
    }

    s.turns -= 1;
    if (s.turns > 0) next.push(s);
  }
  c.statuses = next;

  // Decrement cooldowns
  for (const k of Object.keys(c.cooldowns)) {
    const v = c.cooldowns[k] ?? 0;
    c.cooldowns[k] = Math.max(0, v - 1);
  }
  // Tick summon
  if (c.summon) {
    c.summon.turns -= 1;
    if (c.summon.turns <= 0) {
      notes.push(`${c.summon.name} dissipates back into Qi.`);
      c.summon = undefined;
    }
  }
  // Clamp combatant alive log handled by caller
  if (combat.turn < 0) notes.push('');
  return notes;
}

function executeTechnique(
  combat: CombatState,
  actor: Combatant,
  target: Combatant,
  tech: TechniqueDef | null,
  rng: SeededRNG,
  tribulationResist = 0,
): void {
  const tone = actor.isPlayer ? 'player' : 'enemy';

  if (getStatus(actor, 'stun')) {
    combat.log.push({ turn: combat.turn, text: `${actor.name} is stunned and loses the breath!`, tone: 'status' });
    return;
  }

  // Basic attack fallback
  if (!tech) {
    const suppress = computeRealmSuppression(actor, target);
    const pathMult = getPathMultiplier(actor.path, target.path);
    const raw = (actor.atk * 1.0 - target.def * 0.42) * suppress * pathMult;
    const weaken = getStatus(actor, 'weaken') ? 0.78 : 1;
    const armorBreak = getStatus(target, 'armor_break') ? 1.25 : 1;
    const defendMult = target.defending ? 0.55 : 1;
    const barrier = getStatus(target, 'barrier');
    const barrierMult = barrier ? Math.max(0.45, 1 - barrier.power / 100) : 1;
    const crit = rng.chance(actor.crit) ? 1.55 : 1;
    const tribMult = combat.kind === 'tribulation' && target.isPlayer ? 1 - tribulationResist : 1;
    const dmg = Math.max(3, Math.round(raw * weaken * armorBreak * defendMult * barrierMult * crit * tribMult));
    target.hp = Math.max(0, target.hp - dmg);
    combat.log.push({
      turn: combat.turn,
      text: `${actor.name} strikes ${target.name} for ${dmg} damage${crit > 1 ? ' (CRIT!)' : ''}.`,
      tone: crit > 1 ? 'crit' : tone,
    });
    return;
  }

  // Pay costs
  actor.qi = Math.max(0, actor.qi - tech.qiCost);
  if (tech.hpCost) actor.hp = Math.max(1, actor.hp - tech.hpCost);
  if (tech.soulCost) actor.soul = Math.max(0, actor.soul - tech.soulCost);
  if (tech.cooldown > 0) actor.cooldowns[tech.id] = tech.cooldown + 1;

  if (tech.kind === 'scout') {
    target.scoutedByPlayer = true;
    target.concealed = false;
    combat.log.push({
      turn: combat.turn,
      text: `${actor.name} invokes [${tech.name}]! ${target.name}'s true realm and weaknesses are laid bare.`,
      tone: 'status',
    });
  }

  if (tech.kind === 'summon' && tech.summonName) {
    actor.summon = {
      name: tech.summonName,
      hp: Math.round(actor.maxHp * 0.4),
      atk: Math.round(actor.atk * (tech.summonPower ?? 0.45)),
      turns: 4,
    };
    combat.log.push({
      turn: combat.turn,
      text: `${actor.name} casts [${tech.name}] — ${tech.summonName} enters the fray!`,
      tone,
    });
  }

  if (tech.kind === 'defense' || tech.kind === 'support' || tech.kind === 'conceal') {
    if (tech.kind === 'support') {
      const heal = Math.round(actor.maxHp * 0.14 * tech.power);
      actor.hp = Math.min(actor.maxHp, actor.hp + heal);
      combat.log.push({
        turn: combat.turn,
        text: `${actor.name} channels [${tech.name}], restoring ${heal} HP.`,
        tone,
      });
    } else if (tech.kind === 'conceal') {
      actor.concealed = true;
      combat.log.push({
        turn: combat.turn,
        text: `${actor.name} blends into dim Qi with [${tech.name}].`,
        tone,
      });
    } else {
      actor.defending = true;
      combat.log.push({
        turn: combat.turn,
        text: `${actor.name} raises [${tech.name}], fortifying defenses.`,
        tone,
      });
    }
  } else if (tech.kind !== 'summon' && tech.kind !== 'scout') {
    const suppress = computeRealmSuppression(actor, target);
    const pathMult = getPathMultiplier(tech.path, target.path);
    const surge = getStatus(actor, 'qi_surge') ? 1.25 : 1;
    const intent = getStatus(actor, 'intent') ? 1.22 : 1;
    const weaken = getStatus(actor, 'weaken') ? 0.78 : 1;
    const armorBreak = getStatus(target, 'armor_break') ? 1.25 : 1;
    const concealPenalty = target.concealed && !actor.scoutedByPlayer ? 0.8 : 1;
    const defFactor = tech.isArmorPiercing || tech.isSoulAttack ? 0.12 : 0.42;
    const defendMult = target.defending ? 0.55 : 1;
    const barrier = getStatus(target, 'barrier');
    const barrierMult = barrier && !tech.isSoulAttack ? Math.max(0.45, 1 - barrier.power / 100) : 1;
    const crit = rng.chance(actor.crit + (tech.critBonus ?? 0)) ? 1.6 : 1;
    const tribMult = combat.kind === 'tribulation' && target.isPlayer ? 1 - tribulationResist : 1;

    const raw = (actor.atk * tech.power - target.def * defFactor) * suppress * pathMult;
    const dmg = Math.max(
      4,
      Math.round(raw * surge * intent * weaken * armorBreak * concealPenalty * defendMult * barrierMult * crit * tribMult),
    );
    target.hp = Math.max(0, target.hp - dmg);
    if (tech.isSoulAttack) {
      target.soul = Math.max(0, target.soul - Math.round(dmg * 0.45));
    }

    const effNote = pathMult > 1.05 ? ' [Counter!]' : pathMult < 0.95 ? ' [Resisted]' : '';
    combat.log.push({
      turn: combat.turn,
      text: `${actor.name} unleashes [${tech.name}] on ${target.name} for ${dmg}${tech.isSoulAttack ? ' soul' : ''} damage${crit > 1 ? ' (CRIT!)' : ''}${effNote}.`,
      tone: crit > 1 ? 'crit' : tone,
    });
  }

  // Apply statuses
  if (tech.statuses) {
    for (const st of tech.statuses) {
      if (!rng.chance(st.chance)) continue;
      const receiver = st.target === 'self' ? actor : target;
      addOrRefreshStatus(receiver, st.id, st.turns, st.power);
      combat.log.push({
        turn: combat.turn,
        text: `${receiver.name} is afflicted with ${st.id.replace('_', ' ')} (${st.turns}t).`,
        tone: 'status',
      });
    }
  }
}

export type PlayerCombatAction =
  | { type: 'strike' }
  | { type: 'defend' }
  | { type: 'technique'; techniqueId: string }
  | { type: 'item'; uid: string }
  | { type: 'escape' }
  | { type: 'forfeit' };

export function stepCombatTurn(
  state: GameState,
  action: PlayerCombatAction,
  rng: SeededRNG,
): CombatState {
  const combat = state.activeCombat;
  if (!combat || combat.result !== 'ongoing') return combat!;

  const playerStats = computePlayerStats(state.player);
  const p = combat.player;
  const e = combat.enemy;
  p.defending = false;
  e.defending = false;

  // Player action
  if (action.type === 'defend') {
    p.defending = true;
    const regenQi = Math.max(8, Math.round(p.maxQi * 0.14));
    p.qi = Math.min(p.maxQi, p.qi + regenQi);
    combat.log.push({
      turn: combat.turn,
      text: `${p.name} assumes a guarded stance, recovering ${regenQi} Qi.`,
      tone: 'player',
    });
  } else if (action.type === 'strike') {
    executeTechnique(combat, p, e, null, rng, playerStats.tribulationResist);
  } else if (action.type === 'technique') {
    const tech = getTechniqueDef(action.techniqueId);
    if (!tech || tech.qiCost > p.qi || (p.cooldowns[tech.id] ?? 0) > 0) {
      combat.log.push({ turn: combat.turn, text: 'Technique unavailable or insufficient Qi — using plain strike.', tone: 'warn' });
      executeTechnique(combat, p, e, null, rng, playerStats.tribulationResist);
    } else {
      executeTechnique(combat, p, e, tech, rng, playerStats.tribulationResist);
    }
  } else if (action.type === 'item') {
    const idx = state.player.inventory.findIndex((i) => i.uid === action.uid);
    const inv = idx >= 0 ? state.player.inventory[idx] : undefined;
    const def = inv ? getItemDef(inv.itemId) : undefined;
    if (inv && def?.effect) {
      const qMult =
        inv.quality === 'perfect' ? 1.4 : inv.quality === 'pure' ? 1.2 : inv.quality === 'impure' ? 0.78 : 1;
      if (def.effect.healHp) p.hp = Math.min(p.maxHp, p.hp + Math.round(def.effect.healHp * qMult));
      if (def.effect.healQi) p.qi = Math.min(p.maxQi, p.qi + Math.round(def.effect.healQi * qMult));
      if (def.effect.healSoul) p.soul = Math.min(p.maxSoul, p.soul + Math.round(def.effect.healSoul * qMult));
      if (def.effect.cureStatus) {
        p.statuses = p.statuses.filter((s) => !def.effect!.cureStatus!.includes(s.id));
      }
      if (def.effect.damageBonusTemp) {
        addOrRefreshStatus(p, 'qi_surge', 3, def.effect.damageBonusTemp);
      }
      if (def.effect.escapeBoost) {
        combat.log.push({
          turn: combat.turn,
          text: `You burn [${def.name}] and tear straight out of combat!`,
          tone: 'player',
        });
        inv.qty -= 1;
        if (inv.qty <= 0) state.player.inventory.splice(idx, 1);
        combat.result = 'escaped';
        syncBackPlayerVitals(state, p);
        return combat;
      }
      combat.log.push({ turn: combat.turn, text: `You consume [${def.name}].`, tone: 'player' });
      inv.qty -= 1;
      if (inv.qty <= 0) state.player.inventory.splice(idx, 1);
    }
  } else if (action.type === 'forfeit') {
    const loss = Math.min(state.player.spiritStones, Math.round(state.player.spiritStones * 0.6));
    state.player.spiritStones -= loss;
    state.player.fame = Math.max(0, state.player.fame - 8);
    state.player.stability = Math.max(10, state.player.stability - 12);
    combat.log.push({
      turn: combat.turn,
      text: `You swallow your pride, toss ${loss} spirit stones into the dust, and beg for mercy to live another day.`,
      tone: 'warn',
    });
    combat.result = 'escaped';
    syncBackPlayerVitals(state, p);
    return combat;
  } else if (action.type === 'escape') {
    if (combat.kind === 'tribulation') {
      combat.log.push({
        turn: combat.turn,
        text: 'You cannot flee from Heaven’s gaze!',
        tone: 'warn',
      });
    } else {
      const speedDiff = p.speed - e.speed;
      const concealAdd = p.concealed ? 0.18 : 0;
      const escapeChance = Math.min(
        0.92,
        Math.max(0.18, 0.48 + speedDiff * 0.015 + playerStats.escapeBonus / 100 + concealAdd),
      );
      if (rng.chance(escapeChance)) {
        combat.log.push({
          turn: combat.turn,
          text: `You slip through a gap in ${e.name}'s pressure and escape!`,
          tone: 'player',
        });
        combat.result = 'escaped';
        syncBackPlayerVitals(state, p);
        return combat;
      }
      combat.log.push({ turn: combat.turn, text: 'Your retreat is cut off!', tone: 'warn' });
    }
  }

  // Player summon attacks automatically
  if (p.summon && e.hp > 0) {
    const sdmg = Math.max(4, Math.round(p.summon.atk - e.def * 0.25));
    e.hp = Math.max(0, e.hp - sdmg);
    combat.log.push({
      turn: combat.turn,
      text: `${p.summon.name} lunges at ${e.name} for ${sdmg} damage!`,
      tone: 'player',
    });
  }

  // Check enemy defeat
  if (e.hp <= 0) {
    combat.result = 'victory';
    combat.log.push({ turn: combat.turn, text: `${e.name} collapses!`, tone: 'crit' });
    syncBackPlayerVitals(state, p);
    return combat;
  }

  // Enemy AI turn — smarter targeting & Boss Phase 2 enrage
  const enemyTechs = e.techniques
    .map((id) => getTechniqueDef(id))
    .filter((t): t is TechniqueDef => !!t && t.kind !== 'passive' && e.qi >= t.qiCost && (e.cooldowns[t.id] ?? 0) <= 0);
  if (e.isBoss && e.hp < e.maxHp * 0.45 && !getStatus(e, 'qi_surge')) {
    addOrRefreshStatus(e, 'qi_surge', 3, 28);
    combat.log.push({ turn: combat.turn, text: `${e.name} erupts with desperate blood-intent! (Phase 2 Enrage)`, tone: 'warn' });
  }
  let chosenEnemyTech: TechniqueDef | null = null;
  if (enemyTechs.length > 0) {
    if (e.hp < e.maxHp * 0.36) {
      chosenEnemyTech = enemyTechs.find((t) => t.kind === 'defense' || t.kind === 'support') ?? null;
    }
    if (!chosenEnemyTech) {
      chosenEnemyTech = [...enemyTechs].sort((a, b) => b.power - a.power)[0] ?? rng.pick(enemyTechs);
    }
  }
  executeTechnique(combat, e, p, chosenEnemyTech, rng, playerStats.tribulationResist);

  // Tick statuses on both sides
  for (const note of tickStatuses(combat, p)) {
    if (note) combat.log.push({ turn: combat.turn, text: note, tone: 'status' });
  }
  for (const note of tickStatuses(combat, e)) {
    if (note) combat.log.push({ turn: combat.turn, text: note, tone: 'status' });
  }

  // Gentle Qi trickle per turn
  p.qi = Math.min(p.maxQi, p.qi + Math.round(p.maxQi * 0.04));
  e.qi = Math.min(e.maxQi, e.qi + Math.round(e.maxQi * 0.04));

  if (p.hp <= 0) {
    combat.result = 'defeat';
    combat.log.push({ turn: combat.turn, text: 'Your vision darkens beneath overwhelming force!', tone: 'warn' });
  } else if (e.hp <= 0) {
    combat.result = 'victory';
    combat.log.push({ turn: combat.turn, text: `${e.name} succumbs to lingering wounds!`, tone: 'crit' });
  } else {
    combat.turn += 1;
    chooseEnemyIntent(combat, rng);
  }

  // Trim log cleanly for mobile performance
  if (combat.log.length > 80) {
    combat.log = combat.log.slice(-80);
  }
  syncBackPlayerVitals(state, p);
  return combat;
}

function syncBackPlayerVitals(state: GameState, p: Combatant): void {
  state.player.hp = Math.max(1, Math.min(state.player.maxHp, p.hp));
  state.player.qi = Math.max(0, Math.min(state.player.maxQi, p.qi));
  state.player.soul = Math.max(0, Math.min(state.player.maxSoul, p.soul));
}

export function resolveCombatRewards(
  state: GameState,
  combat: CombatState,
  rng: SeededRNG,
): string[] {
  const summaries: string[] = [];
  const p = state.player;

  if (combat.result === 'defeat') {
    const isHard = p.difficulty === 'unforgiving';
    // Substitute Straw Puppet saves life once!
    const dollIdx = p.inventory.findIndex((i) => i.itemId === 'substitute_doll' && i.qty > 0);
    if (dollIdx >= 0) {
      const doll = p.inventory[dollIdx]!;
      doll.qty -= 1;
      if (doll.qty <= 0) p.inventory.splice(dollIdx, 1);
      p.hp = Math.max(1, Math.round(p.maxHp * 0.35));
      p.stability = Math.max(15, p.stability - 12);
      summaries.push('Your Soul-Substitute Straw Puppet shattered in a flash of pale ash, teleporting you clear of death!');
      combat.rewardsSummary = summaries;
      return summaries;
    }

    if (isHard && combat.kind !== 'spar') {
      p.dead = true;
      p.deathReason =
        combat.kind === 'tribulation'
          ? `Turned to ash beneath ${combat.enemy.name} during Heavenly Tribulation.`
          : `Slain mercilessly by ${combat.enemy.name}. In this world, the weak feed the strong.`;
      summaries.push(`DAO FALL: ${p.deathReason}`);
      combat.rewardsSummary = summaries;
      return summaries;
    }
    const stoneLoss = Math.min(p.spiritStones, Math.max(12, Math.round(p.spiritStones * 0.25)));
    p.spiritStones -= stoneLoss;
    p.hp = Math.max(1, Math.round(p.maxHp * 0.22));
    p.stability = Math.max(10, p.stability - 12);
    p.injuries.push({
      id: `inj_def_${state.day}`,
      name: combat.kind === 'tribulation' ? 'Tribulation Scorch' : 'Crushed Meridians',
      severity: 'severe',
      effectText: '-18% combat stats until healed',
      daysToHeal: 60,
      statPenaltyPct: 18,
    });
    summaries.push(`Defeated! Lost ${stoneLoss} spirit stones and suffered severe injuries.`);
    p.chronicle.push(`Day ${state.day}: Narrowly survived defeat against ${combat.enemy.name}.`);
    combat.rewardsSummary = summaries;
    return summaries;
  }

  if (combat.result === 'escaped') {
    summaries.push('Escaped intact. Caution keeps cultivators alive.');
    combat.rewardsSummary = summaries;
    return summaries;
  }

  // Victory rewards
  if (combat.kind === 'normal' && combat.enemy.enemyDefId) {
    const def = ENEMY_MAP[combat.enemy.enemyDefId];
    if (def) {
      const stones = rng.int(def.spiritStones[0], def.spiritStones[1]);
      p.spiritStones += stones;
      p.kills += 1;
      p.daoPoints += def.isBoss ? 12 : 2 + getRealmDef(def.realm).index;
      p.qiProgress = Math.min(100, p.qiProgress + (def.isBoss ? 14 : 6));
      summaries.push(`+${stones} spirit stones, +${def.isBoss ? 12 : 2 + getRealmDef(def.realm).index} Dao insight.`);

      for (const drop of def.loot) {
        if (rng.chance(drop.chance)) {
          const itemDef = getItemDef(drop.itemId);
          if (!itemDef) continue;
          const qty = drop.qty ?? 1;
          addItemToPlayer(state, drop.itemId, qty, itemDef.unidentifiedByDefault ? false : true);
          summaries.push(`Looted ${qty}× ${itemDef.unidentifiedByDefault ? 'Unidentified Relic' : itemDef.name}.`);
        }
      }

      if (def.factionId && state.factions[def.factionId]) {
        state.factions[def.factionId]!.playerReputation = Math.max(
          -100,
          state.factions[def.factionId]!.playerReputation - 12,
        );
        summaries.push(`${state.factions[def.factionId]!.name} reputation -12.`);
      }

      if (!p.titles.includes('first_blood')) {
        p.titles.push('first_blood');
      }
      p.chronicle.push(`Day ${state.day}: Slayed ${def.name}.`);
      // Progress active hunt mission if any
      if (p.activeMission && p.activeMission.kind === 'hunt' && p.activeMission.accepted) {
        p.activeMission.completed = true;
        summaries.push('Sect mission ready to turn in!');
      }
    }
  } else if (combat.kind === 'npc' && combat.enemy.npcId) {
    const npc = state.npcs.find((n) => n.id === combat.enemy.npcId);
    if (npc) {
      npc.alive = false;
      const lootStones = Math.max(30, Math.round(npc.spiritStones * 0.75));
      npc.spiritStones = 0;
      p.spiritStones += lootStones;
      p.kills += 1;
      p.fame += 6;
      p.karma = Math.max(-100, p.karma - 12);
      p.daoPoints += 8;
      if (rng.chance(0.55)) {
        addItemToPlayer(state, 'blood_core_shard', 1, true);
        summaries.push('Harvested 1× Forbidden Blood-Core Shard from the corpse.');
      }
      summaries.push(`Slew ${npc.name}! Claimed ${lootStones} spirit stones and +8 Dao insight.`);
      if (npc.factionId && state.factions[npc.factionId]) {
        state.factions[npc.factionId]!.playerReputation = Math.max(
          -100,
          state.factions[npc.factionId]!.playerReputation - 22,
        );
        summaries.push(`${state.factions[npc.factionId]!.name} marks you as hostile (-22 rep).`);
      }
      state.history.unshift({
        id: `hist_${state.day}_kill_${npc.id}`,
        day: state.day,
        category: 'death',
        region: p.region,
        text: `${p.name} killed ${npc.name} (${getRealmDef(npc.realm).name}).`,
      });
    }
  } else if (combat.kind === 'spar' && combat.enemy.npcId) {
    const npc = state.npcs.find((n) => n.id === combat.enemy.npcId);
    if (npc) {
      p.daoPoints += 5;
      const rel = npc.relationships['player'];
      if (rel) {
        rel.affinity = Math.min(100, rel.affinity + 8);
        if (rel.tag === 'stranger') rel.tag = 'acquaintance';
      }
      summaries.push(`Won friendly spar against ${npc.name}: +5 Dao insight, +8 affinity.`);
    }
  }

  combat.rewardsSummary = summaries;
  return summaries;
}

export function addItemToPlayer(
  state: GameState,
  itemId: string,
  qty = 1,
  identified = true,
  quality: 'impure' | 'standard' | 'pure' | 'perfect' = 'standard',
): void {
  const def = getItemDef(itemId);
  if (!def) return;
  if (def.stackable && identified) {
    const existing = state.player.inventory.find(
      (i) => i.itemId === itemId && i.quality === quality && i.identified,
    );
    if (existing) {
      existing.qty += qty;
      return;
    }
  }
  state.uidCounter += 1;
  state.player.inventory.push({
    uid: `item_${state.uidCounter}`,
    itemId,
    qty,
    quality,
    enhancement: 0,
    identified,
  });
}
