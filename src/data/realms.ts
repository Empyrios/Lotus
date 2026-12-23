import type { RealmDef, RealmId, Substage } from '../core/types';

export const SUBSTAGE_NAMES: Record<Substage, string> = {
  0: 'Early',
  1: 'Mid',
  2: 'Late',
  3: 'Peak',
};

export const REALMS: readonly RealmDef[] = [
  {
    id: 'mortal',
    index: 0,
    name: 'Mortal',
    tierLabel: 'Mortal',
    baseLifespan: 75,
    isImmortal: false,
    qiPerSubstage: [100, 120, 140, 160],
    statMultiplier: 1.0,
    baseSuppression: 0,
    tribulationOnBreak: false,
    tribulationWaves: 0,
    daoRequired: 0,
    stoneCostToBreak: 10,
    canFly: false,
    description:
      'Bound to dust and hunger. Without sensing Qi, a mortal burns through decades like dry straw.',
  },
  {
    id: 'qi_awakening',
    index: 1,
    name: 'Qi Awakening',
    tierLabel: 'Mortal',
    baseLifespan: 110,
    isImmortal: false,
    qiPerSubstage: [180, 230, 290, 360],
    statMultiplier: 1.65,
    baseSuppression: 15,
    tribulationOnBreak: false,
    tribulationWaves: 0,
    daoRequired: 10,
    stoneCostToBreak: 60,
    catalystItemId: 'qi_pill_minor',
    canFly: false,
    description:
      'The first breath of heaven enters the dantian. Mortals become ants beneath a Qi Awakened cultivator.',
  },
  {
    id: 'meridian_forging',
    index: 2,
    name: 'Meridian Forging',
    tierLabel: 'Foundation',
    baseLifespan: 165,
    isImmortal: false,
    qiPerSubstage: [420, 520, 640, 780],
    statMultiplier: 2.6,
    baseSuppression: 30,
    tribulationOnBreak: false,
    tribulationWaves: 0,
    daoRequired: 24,
    stoneCostToBreak: 180,
    catalystItemId: 'qi_pill_jade',
    canFly: false,
    description:
      'Twelve primary vessels are tempered like river-stone canals, enabling true spiritual arts and alchemy.',
  },
  {
    id: 'spirit_sea',
    index: 3,
    name: 'Spirit Sea',
    tierLabel: 'Foundation',
    baseLifespan: 260,
    isImmortal: false,
    qiPerSubstage: [950, 1200, 1500, 1850],
    statMultiplier: 4.2,
    baseSuppression: 50,
    tribulationOnBreak: true,
    tribulationWaves: 2,
    daoRequired: 48,
    stoneCostToBreak: 480,
    catalystItemId: 'foundation_elixir',
    canFly: true,
    description:
      'Mist condenses into an inner tide. Cultivators ride artifacts across mountains and command mortal kingdoms.',
  },
  {
    id: 'core_condensation',
    index: 4,
    name: 'Core Condensation',
    tierLabel: 'Core',
    baseLifespan: 450,
    isImmortal: false,
    qiPerSubstage: [2200, 2750, 3400, 4200],
    statMultiplier: 7.0,
    baseSuppression: 75,
    tribulationOnBreak: true,
    tribulationWaves: 3,
    daoRequired: 85,
    stoneCostToBreak: 1250,
    catalystItemId: 'spirit_sovereign_pill',
    canFly: true,
    description:
      'Liquid spirit compresses into a burning jade core. One elder of this rank secures a minor sect for centuries.',
  },
  {
    id: 'nascent_sovereign',
    index: 5,
    name: 'Nascent Sovereign',
    tierLabel: 'Sovereign',
    baseLifespan: 900,
    isImmortal: false,
    qiPerSubstage: [5000, 6200, 7600, 9200],
    statMultiplier: 12.0,
    baseSuppression: 110,
    tribulationOnBreak: true,
    tribulationWaves: 4,
    daoRequired: 140,
    stoneCostToBreak: 3400,
    catalystItemId: 'dao_insight_pill',
    canFly: true,
    description:
      'The core cracks and births a sovereign spirit-image. Even death of flesh does not guarantee destruction.',
  },
  {
    id: 'grotto_immortal',
    index: 6,
    name: 'Grotto Immortal',
    tierLabel: 'Immortal',
    baseLifespan: 2400,
    isImmortal: true,
    qiPerSubstage: [11000, 14000, 17500, 22000],
    statMultiplier: 22.0,
    baseSuppression: 165,
    tribulationOnBreak: true,
    tribulationWaves: 4,
    daoRequired: 220,
    stoneCostToBreak: 9500,
    catalystItemId: 'immortal_essence_stone',
    canFly: true,
    description:
      'An inner pocket-world opens within the body. Heaven now sends periodic calamities to reap your harvest.',
  },
  {
    id: 'law_sovereign',
    index: 7,
    name: 'Law Sovereign',
    tierLabel: 'Immortal',
    baseLifespan: 6000,
    isImmortal: true,
    qiPerSubstage: [26000, 32000, 40000, 48000],
    statMultiplier: 38.0,
    baseSuppression: 230,
    tribulationOnBreak: true,
    tribulationWaves: 5,
    daoRequired: 340,
    stoneCostToBreak: 24000,
    catalystItemId: 'grotto_source_crystal',
    canFly: true,
    description:
      'Marks of heaven and earth obey your intent. A single decree alters regional weather and extinguishes bloodlines.',
  },
  {
    id: 'celestial_monarch',
    index: 8,
    name: 'Celestial Monarch',
    tierLabel: 'Apex',
    baseLifespan: 18000,
    isImmortal: true,
    qiPerSubstage: [58000, 72000, 88000, 108000],
    statMultiplier: 65.0,
    baseSuppression: 310,
    tribulationOnBreak: true,
    tribulationWaves: 5,
    daoRequired: 500,
    stoneCostToBreak: 60000,
    catalystItemId: 'time_sand_vial',
    canFly: true,
    description:
      'Overlord of an era. Great sects bow across continents; forbidden zones part before your gaze.',
  },
  {
    id: 'eternal_lotus',
    index: 9,
    name: 'Eternal Lotus',
    tierLabel: 'Apex',
    baseLifespan: 99999,
    isImmortal: true,
    qiPerSubstage: [130000, 165000, 210000, 280000],
    statMultiplier: 110.0,
    baseSuppression: 420,
    tribulationOnBreak: false,
    tribulationWaves: 6,
    daoRequired: 720,
    stoneCostToBreak: 0,
    catalystItemId: 'dawn_lotus_pill',
    canFly: true,
    description:
      'Rooted outside karmic decay. Nine petals unfurl above heaven and earth—immortality seized by will alone.',
  },
];

export const REALM_MAP: Record<RealmId, RealmDef> = Object.fromEntries(
  REALMS.map((r) => [r.id, r]),
) as Record<RealmId, RealmDef>;

export function getRealmDef(id: RealmId): RealmDef {
  return REALM_MAP[id];
}

export function getNextRealm(id: RealmId): RealmDef | null {
  const idx = REALM_MAP[id].index;
  return REALMS[idx + 1] ?? null;
}

export function formatRealmLabel(id: RealmId, substage: Substage): string {
  return `${REALM_MAP[id].name} (${SUBSTAGE_NAMES[substage]})`;
}

export function getRealmRankNumeric(id: RealmId, substage: Substage): number {
  return REALM_MAP[id].index * 4 + substage;
}

export function compareRealms(a: RealmId, b: RealmId): number {
  return REALM_MAP[a].index - REALM_MAP[b].index;
}
