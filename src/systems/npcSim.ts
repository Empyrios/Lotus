import { SeededRNG } from '../core/rng';
import type {
  Alignment,
  GameState,
  NpcEntity,
  PathId,
  PoiNode,
  RealmId,
  SectRank,
  Substage,
} from '../core/types';
import { FACTIONS } from '../data/factions';
import { ALL_PATH_IDS } from '../data/paths';
import { generateNpcPortrait } from '../data/portraits';
import { getNextRealm, getRealmDef, REALMS } from '../data/realms';
import { TECHNIQUES } from '../data/techniques';

const SURNAMES = [
  'Shen', 'Gu', 'Lin', 'Bai', 'Mo', 'Su', 'Ye', 'Fang', 'Huo', 'Lu',
  'Wen', 'Song', 'Jiang', 'Qi', 'Xue', 'Rong', 'Tang', 'Duan', 'Wei', 'Pei',
  'Ning', 'Zhou', 'Liang', 'Han', 'Luo', 'Yu',
];
const GIVEN_MALE = [
  'Qing', 'Jue', 'Heng', 'Ming', 'Chen', 'Zhi', 'Yue', 'Feng', 'Shan', 'Ran',
  'Bo', 'Xun', 'Jun', 'Teng', 'Yan', 'Kuo', 'Hao', 'Wu', 'Cang', 'Lan',
];
const GIVEN_FEMALE = [
  'Shu', 'Yan', 'Lian', 'Xue', 'Wei', 'Ning', 'Wan', 'Qiu', 'Miao', 'Hua',
  'Ru', 'Jian', 'Ling', 'Yi', 'Zhi', 'Fei', 'Meng', 'Yao', 'Sui', 'Qing',
];
const TITLES: Record<PathId, string[]> = {
  sword: ['Blade-Warden', 'Edge-Seeker', 'Cold-Steel'],
  flame: ['Cinder-Palm', 'Ash-Hearth', 'Red-Kiln'],
  tide: ['Still-Stream', 'Mist-Walker', 'Deep-Tide'],
  thunder: ['Storm-Caller', 'Arc-Bearer', 'Sky-Drum'],
  blood: ['Crimson-Mask', 'Scarlet-Marrow', 'Red-Vein'],
  soul: ['Pale-Lantern', 'Dream-Eater', 'Silent-Bell'],
  venom: ['Reed-Bile', 'Jade-Miasma', 'Bitter-Fang'],
  iron_body: ['Stone-Rib', 'Bronze-Fist', 'Anvil-Back'],
  formation: ['Stake-Layer', 'Gate-Keeper', 'Compass-Hand'],
  alchemy: ['Pill-Hand', 'Smoke-Sage', 'Gourd-Master'],
  refinement: ['Ore-Singer', 'Kiln-Lord', 'Hammer-Eye'],
  shadow: ['Dusk-Step', 'No-Trace', 'Grey-Lantern'],
  beast: ['Hound-Pact', 'Wolf-Kin', 'Pack-Tamer'],
  wisdom: ['Ink-Mirror', 'Chess-Mind', 'Quiet-Eye'],
  time: ['Autumn-Grain', 'Hour-Keeper', 'Late-Dew'],
  space: ['Fold-Step', 'Void-Seam', 'Gap-Walker'],
};

function pickTechniquesForPath(path: PathId, realmIdx: number): string[] {
  const pool = TECHNIQUES.filter(
    (t) =>
      (t.path === path || t.kind === 'defense') &&
      REALMS.findIndex((r) => r.id === t.minRealm) <= realmIdx,
  );
  return pool.slice(0, 4).map((t) => t.id);
}

export function generateInitialNpcs(
  seed: number,
  pois: readonly PoiNode[],
  count = 72,
): NpcEntity[] {
  const rng = new SeededRNG(seed ^ 0x99f2c1);
  const npcs: NpcEntity[] = [];

  for (let i = 0; i < count; i++) {
    const gender: 'male' | 'female' = rng.chance(0.55) ? 'male' : 'female';
    const name = `${rng.pick(SURNAMES)} ${rng.pick(gender === 'male' ? GIVEN_MALE : GIVEN_FEMALE)}`;

    // Pick faction for ~72% of NPCs; remaining 28% are independent rogue cultivators
    const factionDef = rng.chance(0.72) ? rng.pick(FACTIONS) : null;
    const path = factionDef ? rng.pick(factionDef.primaryPaths) : rng.pick(ALL_PATH_IDS);
    const alignment: Alignment = factionDef ? factionDef.alignment : rng.pick(['independent', 'neutral', 'demonic']);

    // Diverse power curve: mortals/early up to a few Core/Nascent/Immortal elders
    const realmRoll = rng.next();
    let realmIdx = 1;
    let rank: SectRank = 'outer_disciple';
    if (i < FACTIONS.length) {
      // Ensure each faction starts with a strong Sect Leader
      realmIdx = 5;
      rank = 'sect_master';
    } else if (realmRoll > 0.94) {
      realmIdx = 6;
      rank = factionDef ? 'elder' : 'none';
    } else if (realmRoll > 0.84) {
      realmIdx = 4;
      rank = factionDef ? 'elder' : 'none';
    } else if (realmRoll > 0.65) {
      realmIdx = 3;
      rank = factionDef ? 'core_disciple' : 'none';
    } else if (realmRoll > 0.32) {
      realmIdx = 2;
      rank = factionDef ? 'inner_disciple' : 'none';
    } else {
      realmIdx = 1;
      rank = factionDef ? 'outer_disciple' : 'none';
    }

    const assignedFaction = i < FACTIONS.length ? FACTIONS[i]! : factionDef;
    const realm = REALMS[realmIdx]!.id;
    const realmDef = getRealmDef(realm);
    const homePoi =
      (assignedFaction && pois.find((p) => p.factionId === assignedFaction.id)) ||
      rng.pick(pois);

    const npc: NpcEntity = {
      id: `npc_${i + 1}`,
      name,
      title: rng.pick(TITLES[path]),
      gender,
      alive: true,
      ageDays: rng.int(18, Math.max(25, Math.floor(realmDef.baseLifespan * 0.45))) * 360,
      maxLifespanYears: realmDef.baseLifespan,
      realm,
      substage: rng.int(0, 3) as Substage,
      qiProgress: rng.int(10, 88),
      foundation: rng.int(65, 96),
      path,
      alignment,
      factionId: assignedFaction ? assignedFaction.id : null,
      rank: assignedFaction ? rank : 'none',
      x: homePoi.x,
      y: homePoi.y,
      poiId: homePoi.id,
      spiritStones: Math.round(rng.int(40, 220) * realmDef.statMultiplier),
      personality: {
        ambition: rng.int(25, 98),
        ruthlessness: alignment === 'demonic' ? rng.int(60, 98) : rng.int(15, 78),
        cunning: rng.int(30, 95),
        honor: alignment === 'righteous' ? rng.int(45, 90) : rng.int(10, 60),
        caution: rng.int(25, 90),
      },
      goal: rng.pick(['cultivate', 'seek_treasure', 'trade', 'hunt_beasts', 'sect_duty']),
      knownPlayerRealm: null,
      metPlayer: false,
      lastSeenDay: 0,
      lastKnownRegion: homePoi.region,
      relationships: {
        player: {
          targetId: 'player',
          affinity: 0,
          trust: 30,
          grudge: 0,
          tag: 'stranger',
        },
      },
      inventoryIds: ['qi_pill_minor'],
      techniques: pickTechniquesForPath(path, realmIdx),
      deeds: [`Began residing around ${homePoi.name}.`],
      isConcealed: rng.chance(0.32),
      portrait: generateNpcPortrait(seed + i * 31, gender, path, alignment),
    };
    npcs.push(npc);
  }

  return npcs;
}

export interface WorldTickSummary {
  eventsRecorded: number;
  breakthroughs: number;
  deaths: number;
  inheritancesClaimed: number;
}

/**
 * Hierarchical living-world tick.
 * Advances NPCs in clean time-batched steps so even year-long seclusions simulate smoothly.
 */
export function simulateLivingWorld(
  state: GameState,
  elapsedDays: number,
  rng: SeededRNG,
): WorldTickSummary {
  const summary: WorldTickSummary = {
    eventsRecorded: 0,
    breakthroughs: 0,
    deaths: 0,
    inheritancesClaimed: 0,
  };
  if (elapsedDays <= 0) return summary;

  // Update secret realm open/closed windows based on calendar
  const yearFloat = state.day / 360;
  for (const poi of state.pois) {
    if (!poi.isSecretRealm || !poi.openCycleYears || !poi.openWindowMonths) continue;
    const cyclePos = yearFloat % poi.openCycleYears;
    const windowYears = poi.openWindowMonths / 12;
    const newState = poi.claimedById && poi.kind !== 'secret_realm'
      ? 'exhausted'
      : cyclePos <= windowYears
        ? 'open'
        : 'closed';
    if (poi.openState !== newState) {
      poi.openState = newState;
      if (newState === 'open') {
        state.history.unshift({
          id: `hist_${state.day}_realm_${poi.id}`,
          day: state.day,
          category: 'treasure',
          region: poi.region,
          text: `${poi.name} shimmered open for ${poi.openWindowMonths} months!`,
        });
        summary.eventsRecorded += 1;
      }
    }
  }

  // Regenerate tile richness slightly
  const regen = Math.min(20, elapsedDays * 0.08);
  for (let i = 0; i < state.tiles.length; i += 4) {
    const t = state.tiles[i];
    if (t && t.resourceRichness < 100) {
      t.resourceRichness = Math.min(100, t.resourceRichness + regen);
    }
  }

  // Simulate each alive NPC
  const stepFactor = Math.min(360, elapsedDays) / 30; // months equivalent
  const aliveNpcs = state.npcs.filter((n) => n.alive);

  for (const npc of aliveNpcs) {
    npc.ageDays += elapsedDays;
    if (npc.ageDays / 360 >= npc.maxLifespanYears) {
      npc.alive = false;
      summary.deaths += 1;
      npc.deeds.push(`Day ${state.day}: Exhausted lifespan at ${getRealmDef(npc.realm).name}.`);
      state.history.unshift({
        id: `hist_${state.day}_age_${npc.id}`,
        day: state.day,
        category: 'death',
        region: npc.lastKnownRegion,
        text: `${npc.name} (${npc.title}) withered away at the end of their lifespan.`,
      });
      continue;
    }

    // Cultivation progression (aggressive living-world competition!)
    const cultGain = stepFactor * (3.2 + (npc.personality.ambition / 100) * 4.4);
    npc.qiProgress += cultGain;
    npc.spiritStones += Math.round(stepFactor * (12 + getRealmDef(npc.realm).index * 22));

    // Attempt breakthroughs
    if (npc.qiProgress >= 100) {
      npc.qiProgress = 0;
      if (npc.substage < 3) {
        npc.substage = (npc.substage + 1) as Substage;
      } else {
        const next: { id: RealmId; baseLifespan: number; name: string } | null = getNextRealm(npc.realm);
        if (next) {
          const breakChance = 0.58 + (npc.foundation - 70) * 0.005;
          if (rng.chance(breakChance)) {
            npc.realm = next.id;
            npc.substage = 0;
            npc.maxLifespanYears = next.baseLifespan;
            npc.techniques = pickTechniquesForPath(npc.path, getRealmDef(next.id).index);
            summary.breakthroughs += 1;
            const deed = `Ascended to ${next.name}!`;
            npc.deeds.push(`Day ${state.day}: ${deed}`);
            if (getRealmDef(next.id).index >= 3) {
              state.history.unshift({
                id: `hist_${state.day}_npcb_${npc.id}_${next.id}`,
                day: state.day,
                category: 'realm',
                region: npc.lastKnownRegion,
                text: `${npc.name} (${npc.title}) broke through into ${next.name}.`,
              });
              summary.eventsRecorded += 1;
            }
          } else {
            npc.foundation = Math.max(30, npc.foundation - 12);
            if (rng.chance(0.18)) {
              npc.alive = false;
              summary.deaths += 1;
              state.history.unshift({
                id: `hist_${state.day}_npcd_${npc.id}`,
                day: state.day,
                category: 'death',
                region: npc.lastKnownRegion,
                text: `${npc.name} perished attempting to reach ${next.name}!`,
              });
              continue;
            }
          }
        }
      }
    }

    // Travel & opportunistic treasure-claiming (rarely happens during big jumps)
    if (elapsedDays >= 10 && rng.chance(0.22)) {
      const dest = rng.pick(state.pois);
      npc.x = dest.x;
      npc.y = dest.y;
      npc.poiId = dest.id;
      npc.lastKnownRegion = dest.region;

      // Claim unclaimed minor ruins ahead of the player!
      if (
        (dest.kind === 'ruins' || dest.kind === 'temple') &&
        !dest.claimedById &&
        rng.chance(0.08)
      ) {
        dest.claimedById = npc.id;
        dest.claimedByName = npc.name;
        npc.spiritStones += 120;
        npc.foundation = Math.min(100, npc.foundation + 6);
        summary.inheritancesClaimed += 1;
        npc.deeds.push(`Day ${state.day}: Seized inheritance at ${dest.name}.`);
        state.history.unshift({
          id: `hist_${state.day}_loot_${dest.id}`,
          day: state.day,
          category: 'treasure',
          region: dest.region,
          text: `${npc.name} seized the forgotten relics at ${dest.name} ahead of rivals.`,
        });
        summary.eventsRecorded += 1;
      }
    }
  }

  // Occasional NPC vs NPC skirmishes
  if (elapsedDays >= 30 && aliveNpcs.length >= 2 && rng.chance(0.45)) {
    const a = rng.pick(aliveNpcs);
    const b = rng.pick(aliveNpcs);
    if (a.id !== b.id && a.factionId !== b.factionId && (a.personality.ruthlessness > 62 || b.personality.ruthlessness > 62)) {
      const scoreA = getRealmDef(a.realm).index * 10 + a.substage * 2 + rng.int(0, 8);
      const scoreB = getRealmDef(b.realm).index * 10 + b.substage * 2 + rng.int(0, 8);
      const winner = scoreA >= scoreB ? a : b;
      const loser = winner === a ? b : a;
      if (rng.chance(0.28)) {
        loser.alive = false;
        winner.spiritStones += Math.round(loser.spiritStones * 0.5);
        summary.deaths += 1;
        state.history.unshift({
          id: `hist_${state.day}_duel_${winner.id}_${loser.id}`,
          day: state.day,
          category: 'war',
          region: winner.lastKnownRegion,
          text: `${winner.name} slew ${loser.name} during a dispute over spirit resources.`,
        });
        summary.eventsRecorded += 1;
      } else {
        winner.spiritStones += 35;
        winner.deeds.push(`Day ${state.day}: Bested ${loser.name} in a skirmish.`);
      }
    }
  }

  // Cap history cleanly
  if (state.history.length > 180) {
    state.history = state.history.slice(0, 180);
  }

  return summary;
}

export function getEstimatedNpcRealm(npc: NpcEntity, playerWisdom: number): string {
  if (!npc.isConcealed || playerWisdom >= 18) {
    return `${getRealmDef(npc.realm).name}`;
  }
  return 'Concealed Aura (?)';
}
