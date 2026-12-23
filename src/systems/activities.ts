import { SeededRNG } from '../core/rng';
import type { DelveState, GameState, PathId } from '../core/types';
import { ENEMIES } from '../data/enemies';
import { getItemDef } from '../data/items';
import { PATH_MAP } from '../data/paths';
import { getRealmDef } from '../data/realms';
import { addItemToPlayer, buildEnemyCombatant, createCombat } from './combat';
import { syncPlayerDerivedStats } from './cultivation';
import { getTile } from './worldGen';

export interface ActivityOutcome {
  ok: boolean;
  message: string;
  daysSpent: number;
  combatStarted?: boolean;
  delveStarted?: boolean;
}

export function performHuntActivity(
  state: GameState,
  tier: 0 | 1 | 2 | 3,
  rng: SeededRNG,
): ActivityOutcome {
  const targetRealmIdx = Math.min(8, Math.max(0, getRealmDef(state.player.realm).index + tier - 1));
  const candidates = ENEMIES.filter(
    (e) =>
      e.kind !== 'tribulation' &&
      Math.abs(getRealmDef(e.realm).index - targetRealmIdx) <= 1,
  );
  const picked = candidates.length > 0 ? rng.pick(candidates) : ENEMIES[0]!;
  const scale = 0.92 + tier * 0.16;
  state.activeCombat = createCombat(state, buildEnemyCombatant(picked, scale), 'normal');
  return {
    ok: true,
    message: `Tracked down ${picked.name}!`,
    daysSpent: 3,
    combatStarted: true,
  };
}

export function performGatherActivity(state: GameState, rng: SeededRNG): ActivityOutcome {
  const p = state.player;
  const tile = getTile(state.tiles, p.x, p.y, state.mapWidth, state.mapHeight);
  const poi = tile?.poiId ? state.pois.find((x) => x.id === tile.poiId) : undefined;
  const pool =
    poi && poi.resourceItemIds.length > 0
      ? poi.resourceItemIds
      : p.region === 'obsidian_abyss' || p.region === 'celestial_ruin'
        ? ['void_shard', 'soul_lantern_petal', 'starlight_moss']
        : p.region === 'azure_frost'
          ? ['frost_orchid', 'glacier_quartz', 'calming_tea']
          : p.region === 'crimson_ash'
            ? ['cinder_leaf', 'blood_ginseng', 'spirit_ore']
            : p.region === 'shattered_sword'
              ? ['spirit_ore', 'thunder_bark', 'sword_iron_shard']
              : p.region === 'sunken_jade'
                ? ['marsh_lotus', 'venom_sac', 'soul_lamp_oil']
                : ['spirit_grass', 'mist_jade_stone', 'beast_pelt'];

  if (tile && tile.resourceRichness < 15) {
    return {
      ok: false,
      message: 'This area has been stripped bare. Travel elsewhere or wait for regeneration.',
      daysSpent: 0,
    };
  }

  // Chance of hostile guardian/bandit ambushing gatherers!
  if (rng.chance(p.difficulty === 'unforgiving' ? 0.34 : 0.2)) {
    const ambushPool = ENEMIES.filter(
      (e) => e.kind !== 'tribulation' && (!e.regions || e.regions.includes(p.region)),
    );
    const foe = ambushPool.length > 0 ? rng.pick(ambushPool) : ENEMIES[0]!;
    state.activeCombat = createCombat(state, buildEnemyCombatant(foe), 'normal');
    return {
      ok: true,
      message: `While harvesting, ${foe.name} ambushed you!`,
      daysSpent: 4,
      combatStarted: true,
    };
  }

  const itemId = rng.pick(pool);
  const qty = rng.int(1, 3);
  addItemToPlayer(state, itemId, qty, true);
  if (tile) tile.resourceRichness = Math.max(0, tile.resourceRichness - 20);
  const def = getItemDef(itemId);
  return {
    ok: true,
    message: `Harvested ${qty}× ${def?.name ?? itemId} (${poi?.name ?? p.region}).`,
    daysSpent: 4,
  };
}

export function startRuinDelve(state: GameState): ActivityOutcome {
  const p = state.player;
  const tile = getTile(state.tiles, p.x, p.y, state.mapWidth, state.mapHeight);
  const poi = tile?.poiId ? state.pois.find((x) => x.id === tile.poiId) : undefined;
  const name = poi ? poi.name : `Forgotten ${p.region.replace('_', ' ')} Cellar`;
  const danger = poi ? poi.dangerLevel : Math.max(1, getRealmDef(p.realm).index + 1);
  const maxDepth = poi?.isSecretRealm ? 5 : 4;

  const delve: DelveState = {
    active: true,
    poiId: poi?.id ?? `delve_${state.day}`,
    poiName: name,
    depth: 0,
    maxDepth,
    dangerLevel: danger,
    stonesFound: 0,
    lootBag: [],
    log: [`You slip past the weathered seal of ${name}. Push deeper for rarer treasures—or extract alive.`],
  };
  state.activeDelve = delve;
  return {
    ok: true,
    message: `Entered ${name}.`,
    daysSpent: 2,
    delveStarted: true,
  };
}

export function delvePushDeeper(state: GameState, rng: SeededRNG): { combatStarted: boolean; message: string } {
  const d = state.activeDelve;
  if (!d || !d.active) return { combatStarted: false, message: 'No active delve.' };

  d.depth += 1;
  const roll = rng.next();
  const p = state.player;
  const baseStones = Math.round((25 + d.dangerLevel * 22) * (1 + d.depth * 0.45));

  if (roll < 0.36 + (p.difficulty === 'unforgiving' ? 0.08 : 0)) {
    // Combat chamber!
    const targetRealmIdx = Math.min(8, Math.max(0, Math.floor((d.dangerLevel + d.depth - 1) / 2)));
    const pool = ENEMIES.filter(
      (e) => e.kind !== 'tribulation' && Math.abs(getRealmDef(e.realm).index - targetRealmIdx) <= 1,
    );
    const foe = pool.length > 0 ? rng.pick(pool) : ENEMIES[0]!;
    state.activeCombat = createCombat(state, buildEnemyCombatant(foe, 1 + d.depth * 0.08), 'normal');
    d.log.unshift(`Depth ${d.depth}: ${foe.name} lunges from the shadowed chamber!`);
    return { combatStarted: true, message: `Depth ${d.depth}: Guardian encountered!` };
  }

  if (roll < 0.56) {
    // Trap chamber
    const dmg = Math.max(10, Math.round(p.maxHp * (0.14 + d.depth * 0.04)));
    p.hp = Math.max(1, p.hp - dmg);
    p.stability = Math.max(10, p.stability - 5);
    d.stonesFound += Math.round(baseStones * 0.7);
    const msg = `Depth ${d.depth}: Triggered a dormant dart-array (-${dmg} HP), yet pried ${Math.round(baseStones * 0.7)} stones loose.`;
    d.log.unshift(msg);
    return { combatStarted: false, message: msg };
  }

  // Treasure chamber!
  d.stonesFound += baseStones;
  const treasurePool =
    d.depth >= 4
      ? ['ancient_seal_fragment', 'thousand_year_lotus', 'dao_insight_pill', 'longevity_pill', 'manual_broken_peak']
      : d.depth >= 2
        ? ['unidentified_relic', 'foundation_elixir', 'qi_pill_jade', 'manual_deduce_flaw', 'spirit_stone_note']
        : ['qi_pill_minor', 'spirit_grass', 'jade_slip_rumour', 'talisman_ward'];
  const pickedId = rng.pick(treasurePool);
  d.lootBag.push({ itemId: pickedId, qty: 1, unidentified: getItemDef(pickedId)?.unidentifiedByDefault });
  const msg = `Depth ${d.depth}: Claimed ${baseStones} stones and 1× ${getItemDef(pickedId)?.unidentifiedByDefault ? 'Unidentified Relic' : getItemDef(pickedId)?.name ?? pickedId}!`;
  d.log.unshift(msg);
  if (d.depth >= d.maxDepth) {
    d.log.unshift('You reached the bottom vault. Extract now before the seal collapses!');
  }
  return { combatStarted: false, message: msg };
}

export function extractRuinDelve(state: GameState): string {
  const d = state.activeDelve;
  if (!d) return 'No active delve.';
  state.player.spiritStones += d.stonesFound;
  for (const it of d.lootBag) {
    addItemToPlayer(state, it.itemId, it.qty, !it.unidentified);
  }
  const msg = `Extracted from ${d.poiName} with ${d.stonesFound} spirit stones and ${d.lootBag.length} treasure(s)!`;
  state.player.daoPoints += d.depth * 2;
  state.activeDelve = null;
  return msg;
}

export function performDaoStudy(state: GameState, pathId: PathId, rng: SeededRNG): ActivityOutcome {
  const p = state.player;
  const gain = Number((3.5 + p.attributes.wisdom * 0.25).toFixed(1));
  const epiphany = rng.chance(0.14 + p.attributes.wisdom * 0.004);
  const total = epiphany ? gain * 2.2 : gain;
  p.pathMastery[pathId] = Math.min(100, (p.pathMastery[pathId] ?? 0) + total);
  p.daoPoints += epiphany ? 12 : 4;
  if (pathId !== p.primaryPath && !p.secondaryPath && p.pathMastery[pathId]! >= 20) {
    p.secondaryPath = pathId;
  }
  const pName = PATH_MAP[pathId].name;
  return {
    ok: true,
    message: epiphany
      ? `EPIPHANY in ${pName} Path! (+${total.toFixed(1)} mastery, +12 Dao insight!)`
      : `Studied ${pName} scriptures for 20 days (+${total.toFixed(1)} mastery, +4 Dao).`,
    daysSpent: 20,
  };
}

export function performArenaDuel(state: GameState, wager: number, rng: SeededRNG): ActivityOutcome {
  const p = state.player;
  if (p.spiritStones < wager) {
    return { ok: false, message: `Need ${wager} spirit stones to enter the ring.`, daysSpent: 0 };
  }
  p.spiritStones -= wager;
  const rIdx = getRealmDef(p.realm).index;
  const pool = ENEMIES.filter(
    (e) => e.kind === 'human' || e.kind === 'demonic',
  );
  const near = pool.filter((e) => Math.abs(getRealmDef(e.realm).index - rIdx) <= 1);
  const foe = near.length > 0 ? rng.pick(near) : ENEMIES[1]!;
  const combatant = buildEnemyCombatant(foe, 1.05);
  combatant.name = `Arena Challenger: ${foe.name}`;
  state.activeCombat = createCombat(state, combatant, 'normal');
  // Double payout baked as immediate bounty notice
  p.spiritStones += Math.round(wager * 0.25);
  return {
    ok: true,
    message: `Entered the underground arena! Wagered ${wager} stones against ${foe.name}.`,
    daysSpent: 2,
    combatStarted: true,
  };
}

export function performSchemeActivity(
  state: GameState,
  scheme: 'ambush_prep' | 'false_rumour' | 'scout_rivals' | 'extort',
  rng: SeededRNG,
): ActivityOutcome {
  const p = state.player;
  if (scheme === 'ambush_prep') {
    if (p.spiritStones < 35) return { ok: false, message: 'Needs 35 stones for array stakes.', daysSpent: 0 };
    p.spiritStones -= 35;
    p.ambushBonusNextCombat = true;
    return {
      ok: true,
      message: 'Formation stakes concealed! Your next non-tribulation combat grants +Intent & Enemy Armor-Break.',
      daysSpent: 5,
    };
  }
  if (scheme === 'false_rumour') {
    if (p.spiritStones < 20) return { ok: false, message: 'Needs 20 stones to bribe teahouse whispers.', daysSpent: 0 };
    p.spiritStones -= 20;
    p.karma = Math.max(-100, p.karma - 6);
    p.fame += 4;
    const targetFac = Object.values(state.factions)[rng.int(0, Object.keys(state.factions).length - 1)];
    if (targetFac) targetFac.morale = Math.max(20, targetFac.morale - 6);
    return {
      ok: true,
      message: `Planted venomous gossip damaging ${targetFac?.name ?? 'rival'} morale (+4 fame, -6 karma).`,
      daysSpent: 7,
    };
  }
  if (scheme === 'scout_rivals') {
    const local = state.npcs.filter((n) => n.alive && n.lastKnownRegion === p.region);
    for (const n of local) {
      n.metPlayer = true;
      n.isConcealed = false;
      n.lastSeenDay = state.day;
    }
    return {
      ok: true,
      message: `Unmasked ${local.length} cultivator(s) operating in ${p.region.replace('_', ' ')}.`,
      daysSpent: 6,
    };
  }
  // Extort
  p.karma = Math.max(-100, p.karma - 12);
  if (rng.chance(0.45 + p.attributes.charisma * 0.02)) {
    const loot = rng.int(35, 95) + getRealmDef(p.realm).index * 55;
    p.spiritStones += loot;
    return { ok: true, message: `Shook down terrified smugglers for ${loot} spirit stones.`, daysSpent: 4 };
  }
  const guard = ENEMIES.find((e) => e.id === 'mountain_bandit') ?? ENEMIES[0]!;
  state.activeCombat = createCombat(state, buildEnemyCombatant(guard, 1.15), 'normal');
  return { ok: true, message: 'Extortion backfired — armed guards draw steel!', daysSpent: 2, combatStarted: true };
}

export function performInnRest(state: GameState): ActivityOutcome {
  const p = state.player;
  const fee = 25 + getRealmDef(p.realm).index * 20;
  if (p.spiritStones < fee) {
    return { ok: false, message: `An inn warded room costs ${fee} spirit stones.`, daysSpent: 0 };
  }
  p.spiritStones -= fee;
  p.hp = p.maxHp;
  p.qi = p.maxQi;
  p.soul = p.maxSoul;
  p.stability = Math.min(100, p.stability + 22);
  if (p.injuries.length > 0) {
    p.injuries.pop();
  }
  syncPlayerDerivedStats(p, false);
  return {
    ok: true,
    message: `Rested safely for 10 days (-${fee} stones). Vitals restored, stability +22, 1 injury mended.`,
    daysSpent: 10,
  };
}

export function performBodyTempering(state: GameState, rng: SeededRNG): ActivityOutcome {
  const p = state.player;
  if (p.hp < p.maxHp * 0.4) {
    return { ok: false, message: 'Too wounded for brutal body tempering.', daysSpent: 0 };
  }
  p.hp = Math.max(1, Math.round(p.hp - p.maxHp * 0.25));
  p.pathMastery['iron_body'] = Math.min(100, (p.pathMastery['iron_body'] ?? 0) + 4);
  if (rng.chance(0.55)) {
    p.attributes.endurance += 1;
    syncPlayerDerivedStats(p, false);
    return { ok: true, message: 'Bones screamed under cold weights! Permanently gained +1 Endurance.', daysSpent: 14 };
  }
  p.attributes.strength += 1;
  syncPlayerDerivedStats(p, false);
  return { ok: true, message: 'Tendons forged like coiled cable! Permanently gained +1 Strength.', daysSpent: 14 };
}
