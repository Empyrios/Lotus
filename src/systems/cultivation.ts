import { SeededRNG } from '../core/rng';
import type { GameState, PlayerState, RealmId, Substage } from '../core/types';
import { getItemDef } from '../data/items';
import { getNextRealm, getRealmDef, SUBSTAGE_NAMES } from '../data/realms';
import { getTechniqueDef } from '../data/techniques';
import { CONSTITUTION_MAP, SPIRIT_ROOT_MAP, TITLE_MAP } from '../data/traits';
import { getOrGenerateTile } from './worldChunks';

export interface PlayerDerivedStats {
  maxHp: number;
  maxQi: number;
  maxSoul: number;
  atk: number;
  def: number;
  speed: number;
  crit: number;
  cultivationMult: number;
  breakthroughBonus: number;
  tribulationResist: number;
  escapeBonus: number;
  concealBonus: number;
}

export function computePlayerStats(player: PlayerState): PlayerDerivedStats {
  const realm = getRealmDef(player.realm);
  const root = SPIRIT_ROOT_MAP[player.spiritRootId];
  const cons = CONSTITUTION_MAP[player.constitutionId];
  const title = player.activeTitleId ? TITLE_MAP[player.activeTitleId] : undefined;

  const mult = realm.statMultiplier * (1 + player.substage * 0.14);

  let eqAtk = 0;
  let eqDef = 0;
  let eqHp = 0;
  let eqQi = 0;
  let eqSoul = 0;
  let eqSpeed = 0;
  let eqCrit = 0;
  let eqCult = 0;
  let eqBreak = 0;
  let eqTrib = 0;
  let eqConceal = 0;

  for (const uid of Object.values(player.equipment)) {
    if (!uid) continue;
    const inv = player.inventory.find((i) => i.uid === uid);
    if (!inv || !inv.identified) continue;
    const def = getItemDef(inv.itemId);
    if (!def?.stats) continue;
    const qMult =
      inv.quality === 'perfect'
        ? 1.32
        : inv.quality === 'pure'
          ? 1.15
          : inv.quality === 'impure'
            ? 0.85
            : 1.0;
    const enhMult = 1 + inv.enhancement * 0.12;
    const s = qMult * enhMult;
    eqAtk += (def.stats.atk ?? 0) * s;
    eqDef += (def.stats.def ?? 0) * s;
    eqHp += (def.stats.hp ?? 0) * s;
    eqQi += (def.stats.qi ?? 0) * s;
    eqSoul += (def.stats.soul ?? 0) * s;
    eqSpeed += (def.stats.speed ?? 0) * s;
    eqCrit += def.stats.crit ?? 0;
    eqCult += def.stats.cultivationBonus ?? 0;
    eqBreak += def.stats.breakthroughBonus ?? 0;
    eqTrib += def.stats.tribulationResist ?? 0;
    eqConceal += def.stats.conceal ?? 0;
  }

  let passiveAtkPct = 0;
  let passiveDefPct = 0;
  let passiveHpPct = 0;
  let passiveQiPct = 0;
  let passiveSoulPct = 0;
  let passiveCultPct = 0;
  let passiveTrib = 0;
  let passiveEscape = 0;
  let passiveConceal = 0;

  for (const tid of player.passiveTechniques) {
    const t = getTechniqueDef(tid);
    const b = t?.passiveBonus;
    if (!b) continue;
    passiveAtkPct += b.atkPct ?? 0;
    passiveDefPct += b.defPct ?? 0;
    passiveHpPct += b.hpPct ?? 0;
    passiveQiPct += b.qiPct ?? 0;
    passiveSoulPct += b.soulPct ?? 0;
    passiveCultPct += b.cultivationPct ?? 0;
    passiveTrib += b.tribulationResist ?? 0;
    passiveEscape += b.escapeBonus ?? 0;
    passiveConceal += b.concealBonus ?? 0;
  }

  const injuryPenalty = Math.min(
    0.45,
    player.injuries.reduce((acc, inj) => acc + inj.statPenaltyPct / 100, 0),
  );
  const foundationMult = 0.75 + (player.foundation / 100) * 0.3;

  const baseHp = (90 + player.attributes.endurance * 10 + player.attributes.strength * 3) * mult + eqHp;
  const baseQi = (55 + player.attributes.spirit * 9 + player.attributes.wisdom * 3) * mult + eqQi;
  const baseSoul = (45 + player.attributes.wisdom * 8 + player.attributes.spirit * 5) * mult + eqSoul;
  const baseAtk = (10 + player.attributes.strength * 1.4 + player.attributes.spirit * 0.9) * mult + eqAtk;
  const baseDef = (5 + player.attributes.endurance * 1.2 + player.attributes.agility * 0.4) * mult + eqDef;
  const baseSpeed = 10 + player.attributes.agility * 1.15 * Math.sqrt(mult) + eqSpeed;

  const hp = Math.max(
    25,
    Math.round(baseHp * (cons?.hpMult ?? 1) * (1 + passiveHpPct / 100) * foundationMult * (1 - injuryPenalty * 0.5)),
  );
  const qi = Math.max(
    20,
    Math.round(baseQi * (cons?.qiMult ?? 1) * (1 + passiveQiPct / 100) * foundationMult),
  );
  const soul = Math.max(
    20,
    Math.round(baseSoul * (cons?.soulMult ?? 1) * (1 + passiveSoulPct / 100)),
  );
  const atk = Math.max(
    5,
    Math.round(
      baseAtk *
        (1 + passiveAtkPct / 100) *
        foundationMult *
        (title?.damageMult ?? 1) *
        (1 - injuryPenalty),
    ),
  );
  const def = Math.max(
    2,
    Math.round(baseDef * (1 + passiveDefPct / 100) * foundationMult * (1 - injuryPenalty * 0.7)),
  );
  const speed = Math.max(5, Math.round(baseSpeed * (1 - injuryPenalty * 0.5)));
  const crit = Math.min(0.65, 0.08 + player.attributes.luck * 0.004 + player.attributes.agility * 0.003 + eqCrit);

  const cultMult =
    (root?.cultivationMult ?? 1) *
    (cons?.cultivationMult ?? 1) *
    (title?.cultivationMult ?? 1) *
    (1 + (passiveCultPct + eqCult) / 100);

  return {
    maxHp: hp,
    maxQi: qi,
    maxSoul: soul,
    atk,
    def,
    speed,
    crit,
    cultivationMult: Number(cultMult.toFixed(2)),
    breakthroughBonus: (root?.breakthroughBonus ?? 0) + eqBreak,
    tribulationResist: Math.min(0.65, (eqTrib + passiveTrib) / 100),
    escapeBonus: passiveEscape,
    concealBonus: eqConceal + passiveConceal,
  };
}

export function syncPlayerDerivedStats(player: PlayerState, refillPartial = false): void {
  const stats = computePlayerStats(player);
  const hpRatio = player.maxHp > 0 ? player.hp / player.maxHp : 1;
  const qiRatio = player.maxQi > 0 ? player.qi / player.maxQi : 1;
  const soulRatio = player.maxSoul > 0 ? player.soul / player.maxSoul : 1;

  player.maxHp = stats.maxHp;
  player.maxQi = stats.maxQi;
  player.maxSoul = stats.maxSoul;

  if (refillPartial) {
    player.hp = Math.min(stats.maxHp, Math.max(1, Math.round(stats.maxHp * Math.max(hpRatio, 0.5))));
    player.qi = Math.min(stats.maxQi, Math.max(0, Math.round(stats.maxQi * Math.max(qiRatio, 0.5))));
    player.soul = Math.min(stats.maxSoul, Math.max(0, Math.round(stats.maxSoul * Math.max(soulRatio, 0.5))));
  } else {
    player.hp = Math.min(stats.maxHp, player.hp);
    player.qi = Math.min(stats.maxQi, player.qi);
    player.soul = Math.min(stats.maxSoul, player.soul);
  }
}

export interface MeditationResult {
  daysSpent: number;
  qiGainedPct: number;
  daoGained: number;
  deviationTriggered: boolean;
  message: string;
}

export function performMeditation(
  state: GameState,
  days: number,
  rng: SeededRNG,
  mode: 'balanced' | 'push' | 'purify' = 'balanced',
): MeditationResult {
  const p = state.player;
  const tile = getOrGenerateTile(state, p.x, p.y);
  const localQi = tile?.qiDensity ?? 1.0;
  const weather = state.weather[p.region];
  const weatherMult = weather === 'qi_bloom' ? 1.35 : weather === 'crimson_moon' ? 1.2 : 1.0;
  const stats = computePlayerStats(p);
  const realm = getRealmDef(p.realm);
  const required = realm.qiPerSubstage[p.substage] ?? 100;

  let modeSpeed = 1.0;
  let stabilityDelta = 0;
  let foundationDelta = 0;

  if (mode === 'push') {
    modeSpeed = 1.48;
    stabilityDelta = -Math.max(3, Math.round(days * 0.12));
    foundationDelta = -Math.max(1, Math.round(days * 0.04));
  } else if (mode === 'purify') {
    modeSpeed = 0.65;
    stabilityDelta = Math.max(4, Math.round(days * 0.25));
    foundationDelta = Math.max(2, Math.round(days * 0.08));
  } else {
    stabilityDelta = Math.max(1, Math.round(days * 0.06));
  }

  // Raw Qi per day scaled by realm and difficulty — Unforgiving demands veins, pills, and schemes.
  const diffMult = p.difficulty === 'unforgiving' ? 0.34 : 0.85;
  const basePerDay = (0.58 + p.attributes.spirit * 0.07 + Math.pow(realm.index + 1, 1.25) * 0.82) * localQi * weatherMult * diffMult;
  const rawQi = basePerDay * days * stats.cultivationMult * modeSpeed;
  const pct = Math.max(1, (rawQi / required) * 100);

  p.qiProgress = Math.min(100, p.qiProgress + pct);
  p.stability = Math.min(100, Math.max(0, p.stability + stabilityDelta));
  p.foundation = Math.min(100, Math.max(20, p.foundation + foundationDelta));

  const daoGain = Number(
    ((days / 28) * (0.8 + p.attributes.wisdom * 0.06) * (mode === 'purify' ? 1.35 : 1.0)).toFixed(1),
  );
  p.daoPoints += daoGain;
  p.pathMastery[p.primaryPath] = Math.min(100, (p.pathMastery[p.primaryPath] ?? 0) + daoGain * 0.7);

  // Restore HP/Qi/Soul while meditating
  p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * Math.min(1, days * 0.08)));
  p.qi = Math.min(p.maxQi, p.qi + Math.round(p.maxQi * Math.min(1, days * 0.14)));
  p.soul = Math.min(p.maxSoul, p.soul + Math.round(p.maxSoul * Math.min(1, days * 0.1)));

  // Check Qi deviation if pushing unstable mind
  let deviationTriggered = false;
  if (p.stability < 45 && mode === 'push' && rng.chance((45 - p.stability) / 110)) {
    deviationTriggered = true;
    p.qiProgress = Math.max(0, p.qiProgress - rng.int(10, 22));
    p.foundation = Math.max(25, p.foundation - 8);
    p.hp = Math.max(1, Math.round(p.hp * 0.65));
    p.injuries.push({
      id: `inj_dev_${state.day}`,
      name: 'Qi Deviation Tremor',
      severity: 'moderate',
      effectText: '-12% combat stats until healed',
      daysToHeal: 45,
      statPenaltyPct: 12,
    });
    p.chronicle.push(`Day ${state.day}: Suffered Qi Deviation while rushing seclusion.`);
  }

  const modeLabel = mode === 'push' ? 'forced' : mode === 'purify' ? 'cleansing' : 'calm';
  const msg = deviationTriggered
    ? `Qi Deviation struck during ${days}d of ${modeLabel} seclusion! Progress fractured and meridians injured.`
    : `Meditated ${days}d (${modeLabel}): +${pct.toFixed(1)}% Qi progress, +${daoGain.toFixed(1)} Dao insight (Local Qi ×${localQi.toFixed(2)}).`;

  return {
    daysSpent: days,
    qiGainedPct: Number(pct.toFixed(1)),
    daoGained: daoGain,
    deviationTriggered,
    message: msg,
  };
}

export interface BreakthroughCheck {
  ready: boolean;
  isMajor: boolean;
  nextLabel: string;
  stoneCost: number;
  daoRequired: number;
  catalystItemId?: string;
  catalystName?: string;
  successChance: number;
  requiresTribulation: boolean;
  reasons: string[];
}

export function evaluateBreakthrough(player: PlayerState): BreakthroughCheck {
  const realm = getRealmDef(player.realm);
  const nextRealm = getNextRealm(player.realm);
  const stats = computePlayerStats(player);
  const reasons: string[] = [];

  if (player.qiProgress < 100) {
    reasons.push(`Qi progress must reach 100% (currently ${player.qiProgress.toFixed(1)}%).`);
  }

  if (player.substage < 3) {
    const nextSub = (player.substage + 1) as Substage;
    const chance = Math.min(
      0.98,
      Math.max(
        0.35,
        0.78 +
          (player.foundation - 70) * 0.004 +
          (player.stability - 60) * 0.003 +
          stats.breakthroughBonus,
      ),
    );
    return {
      ready: reasons.length === 0,
      isMajor: false,
      nextLabel: `${realm.name} (${SUBSTAGE_NAMES[nextSub]})`,
      stoneCost: 0,
      daoRequired: 0,
      successChance: chance,
      requiresTribulation: false,
      reasons,
    };
  }

  if (!nextRealm) {
    reasons.push('You already stand at the peak of the Eternal Lotus realm.');
    return {
      ready: false,
      isMajor: true,
      nextLabel: 'Peak Eternal Lotus',
      stoneCost: 0,
      daoRequired: 0,
      successChance: 0,
      requiresTribulation: false,
      reasons,
    };
  }

  if (player.daoPoints < nextRealm.daoRequired) {
    reasons.push(`Requires ${nextRealm.daoRequired} Dao insight (have ${Math.floor(player.daoPoints)}).`);
  }
  if (player.spiritStones < nextRealm.stoneCostToBreak) {
    reasons.push(`Requires ${nextRealm.stoneCostToBreak} spirit stones (have ${player.spiritStones}).`);
  }
  const catId = nextRealm.catalystItemId;
  const catName = catId ? getItemDef(catId)?.name ?? catId : undefined;
  if (catId && player.difficulty === 'unforgiving' && !player.inventory.some((i) => i.itemId === catId && i.qty > 0)) {
    reasons.push(`Requires Breakthrough Catalyst: ${catName}.`);
  }

  const baseMajor = player.difficulty === 'unforgiving' ? 0.42 : 0.6;
  const chance = Math.min(
    0.92,
    Math.max(
      0.14,
      baseMajor -
        realm.index * 0.036 +
        (player.foundation - 75) * 0.0055 +
        (player.stability - 70) * 0.0045 +
        (player.daoPoints - nextRealm.daoRequired) * 0.003 +
        stats.breakthroughBonus,
    ),
  );

  return {
    ready: reasons.length === 0,
    isMajor: true,
    nextLabel: `${nextRealm.name} (Early)`,
    stoneCost: nextRealm.stoneCostToBreak,
    daoRequired: nextRealm.daoRequired,
    catalystItemId: catId,
    catalystName: catName,
    successChance: chance,
    requiresTribulation: nextRealm.tribulationOnBreak,
    reasons,
  };
}

export function applyMajorBreakthroughSuccess(state: GameState, targetRealm: RealmId): string {
  const p = state.player;
  const realmDef = getRealmDef(targetRealm);
  const cons = CONSTITUTION_MAP[p.constitutionId];

  p.realm = targetRealm;
  p.substage = 0;
  p.qiProgress = 0;
  p.stability = Math.min(100, p.stability + 18);
  p.maxLifespanYears = Math.max(p.maxLifespanYears, realmDef.baseLifespan + (cons?.lifespanBonus ?? 0));

  // Unlock Inner Grotto upon entering Grotto Immortal realm!
  if (targetRealm === 'grotto_immortal' && !p.grotto.unlocked) {
    p.grotto.unlocked = true;
    p.grotto.name = `${p.name}'s Nine-Leaf Grotto`;
    p.grotto.immortalEssence = 120;
    p.grotto.daysUntilCalamity = 1800; // 5 years
    if (!p.titles.includes('grotto_lord')) {
      p.titles.push('grotto_lord');
    }
    p.grotto.productionLog.push('An Inner Grotto unfolded within your dantian—Heaven now watches closely.');
  }

  if (realmDef.tribulationOnBreak && !p.titles.includes('tribulation_survivor')) {
    p.titles.push('tribulation_survivor');
  }

  syncPlayerDerivedStats(p, false);
  p.hp = p.maxHp;
  p.qi = p.maxQi;
  p.soul = p.maxSoul;

  const msg = `Breakthrough achieved! You ascended to ${realmDef.name} (Early). Max lifespan expanded to ${p.maxLifespanYears} years.`;
  p.chronicle.push(`Day ${state.day}: ${msg}`);
  state.history.unshift({
    id: `hist_${state.day}_pb_${p.realm}`,
    day: state.day,
    category: 'realm',
    region: p.region,
    text: `${p.name} broke through into the ${realmDef.name} realm!`,
  });
  return msg;
}
