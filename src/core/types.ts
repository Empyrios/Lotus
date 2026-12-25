/**
 * Core domain types for LOTUS.
 * Pure TypeScript — zero Phaser or DOM dependencies.
 */

export type PathId =
  | 'sword'
  | 'flame'
  | 'tide'
  | 'thunder'
  | 'blood'
  | 'soul'
  | 'venom'
  | 'iron_body'
  | 'formation'
  | 'alchemy'
  | 'refinement'
  | 'shadow'
  | 'beast'
  | 'wisdom'
  | 'time'
  | 'space';

export type RealmId =
  | 'mortal'
  | 'qi_awakening'
  | 'meridian_forging'
  | 'spirit_sea'
  | 'core_condensation'
  | 'nascent_sovereign'
  | 'grotto_immortal'
  | 'law_sovereign'
  | 'celestial_monarch'
  | 'eternal_lotus';

export type Substage = 0 | 1 | 2 | 3; // Early, Mid, Late, Peak

export type Rarity =
  | 'mortal'
  | 'spirit'
  | 'earth'
  | 'heaven'
  | 'immortal'
  | 'primordial';

export type ItemCategory =
  | 'manual'
  | 'pill'
  | 'herb'
  | 'material'
  | 'weapon'
  | 'armor'
  | 'artifact'
  | 'talisman'
  | 'intel'
  | 'treasure'
  | 'immortal_material';

export type EquipSlot = 'weapon' | 'armor' | 'artifact' | 'robe' | 'talisman';

export type Alignment = 'righteous' | 'demonic' | 'neutral' | 'independent';

export type TerrainType =
  | 'plains'
  | 'forest'
  | 'mountain'
  | 'water'
  | 'desert'
  | 'swamp'
  | 'spirit_vein'
  | 'ruins'
  | 'forbidden_zone'
  | 'snow'
  | 'volcanic';

export type WeatherType =
  | 'clear'
  | 'mist'
  | 'rain'
  | 'storm'
  | 'ash'
  | 'blizzard'
  | 'qi_bloom'
  | 'crimson_moon';

export type RegionId =
  | 'verdant_mist'
  | 'crimson_ash'
  | 'shattered_sword'
  | 'sunken_jade'
  | 'azure_frost'
  | 'obsidian_abyss'
  | 'golden_steppe'
  | 'bamboo_sea'
  | 'celestial_ruin';

export type DifficultyMode = 'unforgiving' | 'standard';

export interface PortraitConfig {
  artId?: string;
  skinTone: string;
  hairStyle: number; // 0..5
  hairColor: string;
  eyeColor: string;
  robeStyle: number; // 0..4
  robeColor: string;
  accessory: number; // 0..5 (none, hairpin, headband, scar, jade_earring, mask)
}

export interface DelveState {
  active: boolean;
  poiId: string;
  poiName: string;
  depth: number;
  maxDepth: number;
  dangerLevel: number;
  stonesFound: number;
  lootBag: { itemId: string; qty: number; unidentified?: boolean }[];
  log: string[];
  awaitingCombat?: boolean;
}

export type PoiKind =
  | 'village'
  | 'city'
  | 'sect_hq'
  | 'ruins'
  | 'secret_realm'
  | 'spirit_vein'
  | 'auction_house'
  | 'herb_grove'
  | 'mine'
  | 'forbidden_altar'
  | 'temple'
  | 'dock';

export type TechniqueKind =
  | 'attack'
  | 'defense'
  | 'support'
  | 'control'
  | 'escape'
  | 'conceal'
  | 'scout'
  | 'summon'
  | 'passive'
  | 'forbidden';

export type StatusEffectId =
  | 'burn'
  | 'poison'
  | 'stun'
  | 'bleed'
  | 'armor_break'
  | 'soul_shatter'
  | 'conceal'
  | 'barrier'
  | 'qi_surge'
  | 'intent'
  | 'slow'
  | 'regen'
  | 'weaken'
  | 'deviation';

export type CoreAttr =
  | 'strength'
  | 'agility'
  | 'endurance'
  | 'spirit'
  | 'wisdom'
  | 'charisma'
  | 'luck';

export type Attributes = Record<CoreAttr, number>;

export interface RealmDef {
  id: RealmId;
  index: number; // 0..9
  name: string;
  tierLabel: 'Mortal' | 'Foundation' | 'Core' | 'Sovereign' | 'Immortal' | 'Apex';
  baseLifespan: number; // Years
  isImmortal: boolean;
  qiPerSubstage: number[]; // length 4
  statMultiplier: number;
  baseSuppression: number;
  tribulationOnBreak: boolean;
  tribulationWaves: number;
  daoRequired: number;
  stoneCostToBreak: number;
  catalystItemId?: string;
  canFly: boolean;
  description: string;
}

export interface PathDef {
  id: PathId;
  name: string;
  glyph: string;
  color: string;
  category: 'elemental' | 'martial' | 'esoteric' | 'craft';
  description: string;
  worldApplication: string;
  counters: PathId[];
  synergizesWith: PathId[];
  preferredRegions: RegionId[];
  resourceAffinity: ItemCategory[];
}

export interface SpiritRootDef {
  id: string;
  name: string;
  grade: Rarity;
  cultivationMult: number;
  breakthroughBonus: number;
  maxPaths: number;
  description: string;
  weight: number;
}

export interface ConstitutionDef {
  id: string;
  name: string;
  grade: Rarity;
  description: string;
  attrBonus: Partial<Attributes>;
  cultivationMult?: number;
  hpMult?: number;
  qiMult?: number;
  soulMult?: number;
  lifespanBonus?: number;
  affinityPath?: PathId;
  downside?: string;
  weight: number;
}

export interface BackgroundDef {
  id: string;
  name: string;
  alignment: Alignment;
  description: string;
  startingAge: number;
  startingStones: number;
  startingRegion: RegionId;
  attrBonus: Partial<Attributes>;
  startingItems: { itemId: string; qty: number }[];
  startingTechniques: string[];
  preferredPath: PathId;
  startingFaction?: string;
  karmaBonus: number;
  fameBonus: number;
  hook: string;
}

export interface TitleDef {
  id: string;
  name: string;
  description: string;
  bonusText: string;
  attrBonus?: Partial<Attributes>;
  cultivationMult?: number;
  damageMult?: number;
}

export interface StatusApplication {
  id: StatusEffectId;
  turns: number;
  power: number;
  chance: number;
  target: 'self' | 'enemy';
}

export interface TechniqueDef {
  id: string;
  name: string;
  path: PathId;
  kind: TechniqueKind;
  rarity: Rarity;
  minRealm: RealmId;
  qiCost: number;
  hpCost?: number;
  soulCost?: number;
  cooldown: number;
  power: number; // Scaling factor for attack/defense/heal
  isSoulAttack?: boolean;
  isArmorPiercing?: boolean;
  accuracyBonus?: number;
  critBonus?: number;
  summonName?: string;
  summonPower?: number;
  statuses?: StatusApplication[];
  passiveBonus?: {
    atkPct?: number;
    defPct?: number;
    hpPct?: number;
    qiPct?: number;
    soulPct?: number;
    cultivationPct?: number;
    tribulationResist?: number;
    escapeBonus?: number;
    concealBonus?: number;
  };
  description: string;
  synergyTag?: string;
}

export interface ItemStats {
  atk?: number;
  def?: number;
  hp?: number;
  qi?: number;
  soul?: number;
  speed?: number;
  crit?: number;
  cultivationBonus?: number;
  breakthroughBonus?: number;
  tribulationResist?: number;
  conceal?: number;
}

export interface ItemEffect {
  healHp?: number;
  healQi?: number;
  healSoul?: number;
  grantQi?: number;
  repairFoundation?: number;
  stabilizeQi?: number;
  addLifespanYears?: number;
  addDao?: number;
  cureInjury?: boolean;
  cureStatus?: StatusEffectId[];
  teachTechniqueId?: string;
  grantImmortalEssence?: number;
  attrPermanent?: Partial<Attributes>;
  damageBonusTemp?: number;
  escapeBoost?: number;
  rumourRegion?: RegionId;
  stabilityPenalty?: number;
}

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: Rarity;
  value: number; // Base spirit stone value
  path?: PathId;
  slot?: EquipSlot;
  minRealm?: RealmId;
  stats?: ItemStats;
  effect?: ItemEffect;
  regions?: RegionId[];
  stackable: boolean;
  unidentifiedByDefault?: boolean;
  tags?: string[];
  description: string;
}

export interface InventoryItem {
  uid: string;
  itemId: string;
  qty: number;
  quality: 'impure' | 'standard' | 'pure' | 'perfect';
  enhancement: number;
  identified: boolean;
  customName?: string;
}

export interface RecipeDef {
  id: string;
  name: string;
  kind: 'alchemy' | 'refinement';
  outputItemId: string;
  outputQty: number;
  minRealm: RealmId;
  difficulty: number; // 1..100
  stoneCost: number;
  ingredients: { itemId: string; qty: number }[];
  timeDays: number;
  description: string;
}

export type SectRank =
  | 'none'
  | 'outer_disciple'
  | 'inner_disciple'
  | 'core_disciple'
  | 'elder'
  | 'sect_master';

export interface FactionDef {
  id: string;
  name: string;
  alignment: Alignment;
  primaryPaths: PathId[];
  homeRegion: RegionId;
  philosophy: string;
  description: string;
  exclusiveTechniques: string[];
  storeItems: string[];
  color: string;
  initialPower: number; // 0..100
  initialRelations: Record<string, number>; // factionId -> -100..100
}

export interface FactionState {
  id: string;
  name: string;
  isPlayerFounded?: boolean;
  power: number;
  treasury: number;
  morale: number;
  controlledPoiIds: string[];
  relations: Record<string, number>;
  atWarWith: string[];
  leaderNpcId: string | null;
  playerReputation: number; // -100..100
  playerRank: SectRank;
  playerContribution: number;
  memberNpcIds: string[];
  alignment: Alignment;
  primaryPaths: PathId[];
  color: string;
}

export interface RegionDef {
  id: RegionId;
  name: string;
  biome: string;
  qiDensity: number; // multiplier 0.6..2.4
  dangerLevel: number; // 1..10
  dominantFactions: string[];
  commonResources: ItemCategory[];
  priceMultipliers: Partial<Record<ItemCategory, number>>;
  weathers: WeatherType[];
  description: string;
  bounds: { x0: number; y0: number; x1: number; y1: number }; // normalized 0..1
  accentColor: string;
}

export interface WorldTile {
  x: number;
  y: number;
  terrain: TerrainType;
  region: RegionId;
  elevation: number; // 0..1
  qiDensity: number; // 0.3..3.5
  explored: boolean;
  visible: boolean;
  poiId?: string;
  resourceRichness: number; // 0..100 regenerates over time
  anomaly?: 'none' | 'qi_geyser' | 'soul_fog' | 'void_rift' | 'blood_mist' | 'ancient_echo';
}

export interface PoiNode {
  id: string;
  name: string;
  kind: PoiKind;
  x: number;
  y: number;
  region: RegionId;
  factionId?: string;
  description: string;
  dangerLevel: number;
  qiBonus: number;
  discovered: boolean;
  /** Secret realms open cyclically; e.g. every N months for M months. */
  isSecretRealm?: boolean;
  openCycleYears?: number;
  openWindowMonths?: number;
  openState?: 'open' | 'closed' | 'exhausted';
  /** Claimed inheritance ID if someone (player or NPC) looted it. */
  claimedById?: string;
  claimedByName?: string;
  resourceItemIds: string[];
  hasMarket?: boolean;
  hasAuction?: boolean;
  hasAlchemy?: boolean;
  hasRefinery?: boolean;
}

export interface EnemyDef {
  id: string;
  name: string;
  kind: 'beast' | 'human' | 'demonic' | 'guardian' | 'remnant' | 'tribulation';
  realm: RealmId;
  substage: Substage;
  path: PathId;
  hp: number;
  qi: number;
  soul: number;
  atk: number;
  def: number;
  speed: number;
  techniques: string[];
  aiProfile: 'aggressive' | 'defensive' | 'cunning' | 'sustain' | 'boss';
  isBoss?: boolean;
  spiritStones: [number, number];
  loot: { itemId: string; chance: number; qty?: number }[];
  description: string;
  regions?: RegionId[];
  factionId?: string;
}

export interface EncounterRequirement {
  minRealm?: RealmId;
  maxRealm?: RealmId;
  path?: PathId;
  minAttr?: Partial<Attributes>;
  itemId?: string;
  factionId?: string;
  minReputation?: number;
  minStones?: number;
  maxKarma?: number;
  minKarma?: number;
  flag?: string;
}

export interface EncounterOutcome {
  narrative: string;
  hpDelta?: number;
  qiDelta?: number;
  qiProgressDelta?: number;
  soulDelta?: number;
  stonesDelta?: number;
  daoDelta?: number;
  foundationDelta?: number;
  stabilityDelta?: number;
  lifespanDeltaYears?: number;
  karmaDelta?: number;
  fameDelta?: number;
  injury?: string;
  items?: { itemId: string; qty: number; unidentified?: boolean }[];
  removeItemId?: string;
  teachTechniqueId?: string;
  factionRep?: { factionId: string; delta: number };
  setFlag?: string;
  rumour?: string;
  triggerCombatEnemyId?: string;
  triggerNpcCombat?: boolean;
  advanceDays?: number;
  nextStageId?: string;
  titleId?: string;
  npcRelationDelta?: number;
}

export interface EncounterChoice {
  id: string;
  label: string;
  description?: string;
  req?: EncounterRequirement;
  successChance?: number; // 0..1 base chance (modified by attrs/path)
  attrCheck?: CoreAttr;
  outcomes: EncounterOutcome[]; // [0] = success, [1] = optional failure
}

export interface EncounterDef {
  id: string;
  title: string;
  category:
    | 'inheritance'
    | 'npc'
    | 'combat'
    | 'merchant'
    | 'sect'
    | 'celestial'
    | 'moral'
    | 'rumour'
    | 'trap'
    | 'beast'
    | 'auction'
    | 'chain';
  rarity: Rarity;
  unique?: boolean;
  regions?: RegionId[];
  poiKinds?: PoiKind[];
  terrains?: TerrainType[];
  minRealm?: RealmId;
  maxRealm?: RealmId;
  reqFlag?: string;
  forbidFlag?: string;
  text: string;
  choices: EncounterChoice[];
}

export interface ActiveEncounter {
  encounterId: string;
  title: string;
  text: string;
  involvedNpcId?: string;
  poiId?: string;
  resolvedOutcome?: EncounterOutcome;
  rolledSuccess?: boolean;
}

export interface NpcPersonality {
  ambition: number; // 0..100
  ruthlessness: number;
  cunning: number;
  honor: number;
  caution: number;
}

export interface NpcRelationship {
  targetId: string; // 'player' or npcId
  affinity: number; // -100..100
  trust: number; // 0..100
  grudge: number; // 0..100
  tag: 'stranger' | 'acquaintance' | 'friend' | 'ally' | 'rival' | 'enemy' | 'master' | 'disciple';
}

export interface NpcEntity {
  id: string;
  name: string;
  title: string;
  gender: 'male' | 'female';
  alive: boolean;
  ageDays: number;
  maxLifespanYears: number;
  realm: RealmId;
  substage: Substage;
  qiProgress: number; // 0..100
  foundation: number; // 0..100
  path: PathId;
  secondaryPath?: PathId;
  alignment: Alignment;
  factionId: string | null;
  rank: SectRank;
  x: number;
  y: number;
  poiId?: string;
  spiritStones: number;
  personality: NpcPersonality;
  goal:
    | 'cultivate'
    | 'seek_treasure'
    | 'hunt_beasts'
    | 'trade'
    | 'revenge'
    | 'sect_duty'
    | 'breakthrough';
  knownPlayerRealm: RealmId | null;
  metPlayer: boolean;
  lastSeenDay: number;
  lastKnownRegion: RegionId;
  relationships: Record<string, NpcRelationship>;
  inventoryIds: string[];
  techniques: string[];
  deeds: string[];
  isConcealed: boolean;
  portrait: PortraitConfig;
}

export interface ActiveStatus {
  id: StatusEffectId;
  turns: number;
  power: number;
}

export interface Combatant {
  id: string;
  name: string;
  isPlayer: boolean;
  npcId?: string;
  enemyDefId?: string;
  realm: RealmId;
  substage: Substage;
  path: PathId;
  hp: number;
  maxHp: number;
  qi: number;
  maxQi: number;
  soul: number;
  maxSoul: number;
  atk: number;
  def: number;
  speed: number;
  crit: number;
  techniques: string[];
  cooldowns: Record<string, number>;
  statuses: ActiveStatus[];
  defending: boolean;
  concealed: boolean;
  scoutedByPlayer: boolean;
  summon?: { name: string; hp: number; atk: number; turns: number };
  aiProfile?: 'aggressive' | 'defensive' | 'cunning' | 'sustain' | 'boss';
  isBoss?: boolean;
  intent?: string;
}

export interface CombatLogEntry {
  turn: number;
  text: string;
  tone: 'info' | 'player' | 'enemy' | 'crit' | 'status' | 'warn';
}

export interface WorldChunk {
  cx: number;
  cy: number;
  tiles: WorldTile[];
}

export interface CombatState {
  id: string;
  turn: number;
  kind: 'normal' | 'spar' | 'tribulation' | 'npc';
  player: Combatant;
  enemy: Combatant;
  log: CombatLogEntry[];
  result: 'ongoing' | 'victory' | 'defeat' | 'escaped';
  tribulationWave?: number;
  tribulationTotalWaves?: number;
  rewardsSummary?: string[];
  environmentPathBonus?: PathId;
  surrenderAvailable?: boolean;
}

export interface InnerGrottoState {
  unlocked: boolean;
  name: string;
  grade: number; // 1..5
  immortalEssence: number;
  qiDensity: number;
  timeDilation: number; // 1..8x speed (higher = faster calamities)
  spiritVeins: number;
  herbPlots: number;
  beastPens: number;
  formationLevel: number;
  daysUntilCalamity: number;
  calamityCount: number;
  stability: number; // 0..100
  productionLog: string[];
}

export interface WorldHistoryEntry {
  id: string;
  day: number;
  category:
    | 'player'
    | 'npc'
    | 'faction'
    | 'realm'
    | 'disaster'
    | 'treasure'
    | 'war'
    | 'death';
  region?: RegionId;
  text: string;
}

export interface RumourEntry {
  id: string;
  day: number;
  title: string;
  text: string;
  region?: RegionId;
  poiId?: string;
  npcId?: string;
  accuracy: 'true' | 'half_true' | 'misleading';
  verified: boolean;
}

export interface AuctionLot {
  id: string;
  itemId: string;
  quality: InventoryItem['quality'];
  currentBid: number;
  highestBidderId: string; // 'player' or npcId or 'none'
  highestBidderName: string;
  sold: boolean;
}

export interface AuctionState {
  active: boolean;
  poiId: string;
  poiName: string;
  dayHeld: number;
  lotIndex: number;
  lots: AuctionLot[];
  log: string[];
}

export interface SectMission {
  id: string;
  title: string;
  kind: 'hunt' | 'gather' | 'deliver' | 'cultivate';
  description: string;
  targetItemId?: string;
  targetQty?: number;
  targetRegion?: RegionId;
  rewardContribution: number;
  rewardStones: number;
  completed: boolean;
  accepted: boolean;
}

export interface Injury {
  id: string;
  name: string;
  severity: 'minor' | 'moderate' | 'severe';
  effectText: string;
  daysToHeal: number;
  statPenaltyPct: number;
}

export interface EquipmentState {
  weapon: string | null; // InventoryItem.uid
  armor: string | null;
  artifact: string | null;
  robe: string | null;
  talisman: string | null;
}

export interface PlayerState {
  name: string;
  gender: 'male' | 'female';
  portrait: PortraitConfig;
  difficulty: DifficultyMode;
  tutorialStep: number;
  tutorialDone: boolean;
  dead?: boolean;
  deathReason?: string;
  ambushBonusNextCombat?: boolean;
  backgroundId: string;
  spiritRootId: string;
  constitutionId: string;
  alignment: Alignment;
  realm: RealmId;
  substage: Substage;
  qiProgress: number; // 0..100 toward next substage/breakthrough
  foundation: number; // 0..100 purity
  stability: number; // 0..100 mental/qi stability
  daoPoints: number;
  pathMastery: Record<PathId, number>; // 0..100+ comprehension
  primaryPath: PathId;
  secondaryPath: PathId | null;
  ageDays: number;
  maxLifespanYears: number;
  hp: number;
  maxHp: number;
  qi: number;
  maxQi: number;
  soul: number;
  maxSoul: number;
  attributes: Attributes;
  spiritStones: number;
  immortalStones: number;
  karma: number; // -100..100
  fame: number; // 0..100+
  concealedRealm: boolean;
  x: number;
  y: number;
  region: RegionId;
  factionId: string | null;
  inventory: InventoryItem[];
  equipment: EquipmentState;
  knownTechniques: string[];
  equippedTechniques: string[]; // up to 6 active slots
  passiveTechniques: string[]; // up to 4 passive slots
  injuries: Injury[];
  titles: string[];
  activeTitleId: string | null;
  flags: Record<string, boolean>;
  completedEncounters: string[];
  kills: number;
  bountyLevel: number; // 0..10 righteous/demonic kill orders
  poisonedNpcIds: string[];
  blackmailNpcIds: string[];
  claimedGoalIds?: string[];
  allTabsUnlocked?: boolean;
  chronicle: string[];
  activeMission: SectMission | null;
  grotto: InnerGrottoState;
}

export interface SettingsState {
  textSize: 'normal' | 'large';
  animations: boolean;
  autosave: boolean;
  soundMuted?: boolean;
}

export interface GameState {
  version: number;
  seed: number;
  seedLabel: string;
  day: number;
  weather: Record<RegionId, WeatherType>;
  mapWidth: number;
  mapHeight: number;
  tiles: WorldTile[]; // Legacy compat array (kept empty in v3 chunked worlds)
  chunks: Record<string, WorldChunk>;
  pois: PoiNode[];
  player: PlayerState;
  npcs: NpcEntity[];
  factions: Record<string, FactionState>;
  history: WorldHistoryEntry[];
  rumours: RumourEntry[];
  activeEncounter: ActiveEncounter | null;
  activeCombat: CombatState | null;
  activeAuction: AuctionState | null;
  activeDelve: DelveState | null;
  availableMissions: SectMission[];
  nextAuctionDay: number;
  lastSimDay: number;
  rngState: number;
  uidCounter: number;
  settings: SettingsState;
}

export interface SaveMeta {
  slot: string;
  name: string;
  realm: RealmId;
  substage: Substage;
  day: number;
  region: RegionId;
  savedAt: string;
  version: number;
}

export interface SaveFile {
  version: number;
  savedAt: string;
  meta: SaveMeta;
  state: GameState;
}

export interface GameEvents {
  [key: string]: unknown;
  'state:changed': GameState;
  'player:moved': { x: number; y: number; path: { x: number; y: number }[] };
  'toast': { text: string; tone: 'info' | 'good' | 'warn' | 'danger' };
  'encounter:opened': ActiveEncounter;
  'combat:opened': CombatState;
  'combat:updated': CombatState;
  'combat:closed': CombatState;
  'auction:opened': AuctionState;
  'save:completed': SaveMeta;
  'world:callout': { x: number; y: number; text: string; color?: string };
  'breakthrough:done': { realm: RealmId; substage: Substage; isMajor: boolean };
  'tab:unlocked': { tabId: string; label: string };
}
