import { EventBus } from './events';
import { hashString, SeededRNG } from './rng';
import {
  AUTOSAVE_SLOT,
  loadFromSlot,
  SAVE_VERSION,
  saveToSlot,
} from './save';
import type {
  Attributes,
  DifficultyMode,
  EquipSlot,
  GameEvents,
  GameState,
  PathId,
  PlayerState,
  PortraitConfig,
  RegionId,
  WeatherType,
} from './types';
import { ENEMY_MAP, ENEMIES } from '../data/enemies';
import { getItemDef } from '../data/items';
import { ALL_PATH_IDS } from '../data/paths';
import { defaultPortraitForBackground } from '../data/portraits';
import { getNextRealm, getRealmDef } from '../data/realms';
import { REGIONS } from '../data/regions';
import { getTechniqueDef } from '../data/techniques';
import { BACKGROUND_MAP, CONSTITUTION_MAP } from '../data/traits';
import {
  delvePushDeeper,
  extractRuinDelve,
  performArenaDuel,
  performBodyTempering,
  performDaoStudy,
  performGatherActivity,
  performHuntActivity,
  performInnRest,
  performSchemeActivity,
  startRuinDelve,
} from '../systems/activities';
import {
  addItemToPlayer,
  buildEnemyCombatant,
  buildNpcCombatant,
  createCombat,
  resolveCombatRewards,
  stepCombatTurn,
  type PlayerCombatAction,
} from '../systems/combat';
import {
  applyMajorBreakthroughSuccess,
  computePlayerStats,
  evaluateBreakthrough,
  performMeditation,
  syncPlayerDerivedStats,
} from '../systems/cultivation';
import { craftRecipe, enhanceEquipment } from '../systems/crafting';
import {
  appraiseItem,
  buyMarketItem,
  buyRumour,
  closeCurrentAuctionLot,
  placeAuctionBid,
  sellInventoryItem,
  startRegionalAuction,
} from '../systems/economy';
import { applyEncounterChoice, openEncounter, selectRandomEncounter, synthesizeProceduralEncounter } from '../systems/encounters';
import {
  acceptMission,
  buildInitialFactions,
  foundPlayerSect,
  joinFaction,
  leaveFaction,
  promotePlayerRank,
  redeemFactionStore,
  refreshSectMissions,
  simulateFactionPolitics,
  turnInMission,
} from '../systems/factions';
import { advanceInnerGrotto, setGrottoTimeDilation, upgradeGrottoFeature } from '../systems/grotto';
import { generateInitialNpcs, simulateLivingWorld } from '../systems/npcSim';
import {
  craftSubstituteDoll,
  extractBloodCore,
  schemeBlackmailNpc,
  schemeFrameNpc,
  schemeInvestigateNpc,
  schemePoisonNpc,
} from '../systems/schemes';
import { findPathInfinite, type GridPoint } from '../systems/pathfinding';
import { claimGoalReward, DOCK_TAB_LABELS, getUnlockedDockTabs } from '../systems/goals';
import { generateChunk, getOrGenerateTile, revealInfiniteFog } from '../systems/worldChunks';

export interface NewCharacterConfig {
  name: string;
  gender: 'male' | 'female';
  portrait?: PortraitConfig;
  difficulty?: DifficultyMode;
  skipTutorial?: boolean;
  backgroundId: string;
  spiritRootId: string;
  constitutionId: string;
  primaryPath: PathId;
  seedLabel: string;
}

export class GameEngine {
  state: GameState | null = null;
  readonly events = new EventBus<GameEvents>();
  private rng = new SeededRNG(1337);

  get currentState(): GameState {
    if (!this.state) throw new Error('Game not started yet.');
    return this.state;
  }

  private emitState(): void {
    if (!this.state) return;
    this.state.rngState = this.rng.getState();
    this.events.emit('state:changed', this.state);
  }

  private toast(text: string, tone: 'info' | 'good' | 'warn' | 'danger' = 'info'): void {
    this.events.emit('toast', { text, tone });
  }

  autosave(): void {
    if (!this.state || !this.state.settings.autosave) return;
    this.state.rngState = this.rng.getState();
    const meta = saveToSlot(this.state, AUTOSAVE_SLOT);
    if (meta) this.events.emit('save:completed', meta);
  }

  saveSlot(slot: string): boolean {
    if (!this.state) return false;
    this.state.rngState = this.rng.getState();
    const meta = saveToSlot(this.state, slot);
    if (meta) {
      this.events.emit('save:completed', meta);
      this.toast(`Saved to ${slot}.`, 'good');
      return true;
    }
    return false;
  }

  loadSlot(slot: string): boolean {
    const loaded = loadFromSlot(slot);
    if (!loaded) return false;
    this.state = loaded;
    this.rng.setState(loaded.rngState || loaded.seed);
    this.emitState();
    this.toast(`Loaded ${loaded.player.name}'s journey.`, 'good');
    return true;
  }

  loadStateDirect(state: GameState): void {
    this.state = state;
    this.rng.setState(state.rngState || state.seed);
    this.emitState();
  }

  newGame(cfg: NewCharacterConfig): GameState {
    const seedLabel = cfg.seedLabel.trim() || `LOTUS-${Math.floor(Math.random() * 99999)}`;
    const seed = hashString(seedLabel);
    this.rng = new SeededRNG(seed);

    const bg = BACKGROUND_MAP[cfg.backgroundId] ?? BACKGROUND_MAP['village_orphan']!;
    const cons = CONSTITUTION_MAP[cfg.constitutionId] ?? CONSTITUTION_MAP['ordinary_vessel']!;
    const factions = buildInitialFactions([]);
    const difficulty: DifficultyMode = cfg.difficulty ?? 'unforgiving';
    const portrait: PortraitConfig =
      cfg.portrait ?? defaultPortraitForBackground(bg.id, cfg.gender, cfg.primaryPath);

    const pathMastery = Object.fromEntries(ALL_PATH_IDS.map((p) => [p, 0])) as Record<PathId, number>;
    pathMastery[cfg.primaryPath] = 10;

    const baseAttrs: Attributes = {
      strength: 8 + (bg.attrBonus.strength ?? 0) + (cons.attrBonus.strength ?? 0),
      agility: 8 + (bg.attrBonus.agility ?? 0) + (cons.attrBonus.agility ?? 0),
      endurance: 8 + (bg.attrBonus.endurance ?? 0) + (cons.attrBonus.endurance ?? 0),
      spirit: 8 + (bg.attrBonus.spirit ?? 0) + (cons.attrBonus.spirit ?? 0),
      wisdom: 8 + (bg.attrBonus.wisdom ?? 0) + (cons.attrBonus.wisdom ?? 0),
      charisma: 8 + (bg.attrBonus.charisma ?? 0) + (cons.attrBonus.charisma ?? 0),
      luck: 8 + (bg.attrBonus.luck ?? 0) + (cons.attrBonus.luck ?? 0),
    };

    const player: PlayerState = {
      name: cfg.name.trim() || 'Lin Fan',
      gender: cfg.gender,
      portrait,
      difficulty,
      tutorialStep: cfg.skipTutorial ? 5 : 0,
      tutorialDone: !!cfg.skipTutorial,
      claimedGoalIds: [],
      allTabsUnlocked: !!cfg.skipTutorial,
      dead: false,
      backgroundId: bg.id,
      spiritRootId: cfg.spiritRootId,
      constitutionId: cons.id,
      alignment: bg.alignment,
      realm: 'mortal',
      substage: 0,
      qiProgress: 12,
      foundation: 84,
      stability: 86,
      daoPoints: 4,
      pathMastery,
      primaryPath: cfg.primaryPath,
      secondaryPath: null,
      ageDays: bg.startingAge * 360,
      maxLifespanYears: Math.max(45, 75 + (cons.lifespanBonus ?? 0)),
      hp: 160,
      maxHp: 160,
      qi: 100,
      maxQi: 100,
      soul: 90,
      maxSoul: 90,
      attributes: baseAttrs,
      spiritStones: difficulty === 'unforgiving' ? Math.max(15, Math.round(bg.startingStones * 0.65)) : bg.startingStones,
      immortalStones: 0,
      karma: bg.karmaBonus,
      fame: bg.fameBonus,
      concealedRealm: false,
      x: 0,
      y: 1,
      region: 'verdant_mist',
      factionId: bg.startingFaction ?? null,
      inventory: [],
      equipment: { weapon: null, armor: null, artifact: null, robe: null, talisman: null },
      knownTechniques: [...bg.startingTechniques],
      equippedTechniques: bg.startingTechniques.filter((t) => getTechniqueDef(t)?.kind !== 'passive').slice(0, 6),
      passiveTechniques: bg.startingTechniques.filter((t) => getTechniqueDef(t)?.kind === 'passive').slice(0, 4),
      injuries: [],
      titles: ['untested_mortal'],
      activeTitleId: 'untested_mortal',
      flags: {},
      completedEncounters: [],
      kills: 0,
      bountyLevel: 0,
      poisonedNpcIds: [],
      blackmailNpcIds: [],
      chronicle: [`Year 1: ${cfg.name.trim() || 'Lin Fan'} stepped onto the Nine-Petal Continent at Pine-Mist Village. ${bg.hook}`],
      activeMission: null,
      grotto: {
        unlocked: false,
        name: 'Dormant Aperture',
        grade: 1,
        immortalEssence: 0,
        qiDensity: 2.0,
        timeDilation: 2,
        spiritVeins: 1,
        herbPlots: 1,
        beastPens: 1,
        formationLevel: 1,
        daysUntilCalamity: 1800,
        calamityCount: 0,
        stability: 90,
        productionLog: [],
      },
    };

    const weather = Object.fromEntries(
      REGIONS.map((r) => [r.id, this.rng.pick(r.weathers)]),
    ) as Record<RegionId, WeatherType>;

    this.state = {
      version: SAVE_VERSION,
      seed,
      seedLabel,
      day: 0,
      weather,
      mapWidth: 0,
      mapHeight: 0,
      tiles: [],
      chunks: {},
      pois: [],
      player,
      npcs: [],
      factions,
      history: [
        {
          id: 'hist_0_start',
          day: 0,
          category: 'player',
          region: 'verdant_mist',
          text: `The Nine-Petal Continent stretches infinitely beyond the mist. ${player.name} begins at Pine-Mist Village.`,
        },
      ],
      rumours: [
        {
          id: 'rum_init_1',
          day: 0,
          title: 'Infinite World & Realm Catalysts',
          text: 'Every major breakthrough demands scarce catalyst pills. Explore outward—danger and Qi density rise endlessly with distance.',
          accuracy: 'true',
          verified: true,
        },
      ],
      activeEncounter: null,
      activeCombat: null,
      activeAuction: null,
      activeDelve: null,
      availableMissions: [],
      nextAuctionDay: 90,
      lastSimDay: 0,
      rngState: this.rng.getState(),
      uidCounter: 1,
      settings: { textSize: 'normal', animations: true, autosave: true },
    };

    // Pre-generate starting 3×3 chunks around (0, 0) for instant lush vistas & starter POIs
    for (let cy = -1; cy <= 1; cy++) {
      for (let cx = -1; cx <= 1; cx++) {
        generateChunk(this.state, cx, cy);
      }
    }

    const npcs = generateInitialNpcs(seed, this.state.pois, 72);
    this.state.npcs = npcs;
    for (const npc of npcs) {
      if (npc.factionId && factions[npc.factionId]) {
        const fac = factions[npc.factionId]!;
        fac.memberNpcIds.push(npc.id);
        if (npc.rank === 'sect_master') fac.leaderNpcId = npc.id;
      }
    }
    // Keep 3 visible starter NPCs on guaranteed dry tiles near Pine-Mist Village
    const findDryTile = (ox: number, oy: number): { x: number; y: number } => {
      for (let r = 0; r <= 5; r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            const t = getOrGenerateTile(this.state!, ox + dx, oy + dy);
            if (t.terrain !== 'water') return { x: ox + dx, y: oy + dy };
          }
        }
      }
      return { x: ox, y: oy };
    };
    for (const npc of npcs) {
      const tile = getOrGenerateTile(this.state, npc.x, npc.y);
      if (tile.terrain === 'water') {
        const dry = findDryTile(npc.x, npc.y);
        npc.x = dry.x;
        npc.y = dry.y;
      }
    }
    if (npcs[0]) { const d = findDryTile(2, 1); npcs[0].x = d.x; npcs[0].y = d.y; npcs[0].metPlayer = true; }
    if (npcs[1]) { const d = findDryTile(-2, 2); npcs[1].x = d.x; npcs[1].y = d.y; npcs[1].metPlayer = true; }
    if (npcs[2]) { const d = findDryTile(3, -2); npcs[2].x = d.x; npcs[2].y = d.y; npcs[2].metPlayer = true; }

    // Add starting items & auto-equip gear
    for (const si of bg.startingItems) {
      const def = getItemDef(si.itemId);
      addItemToPlayer(this.state, si.itemId, si.qty, !def?.unidentifiedByDefault);
      if (def?.slot && !player.equipment[def.slot]) {
        const added = player.inventory[player.inventory.length - 1];
        if (added && added.identified) player.equipment[def.slot] = added.uid;
      }
    }

    if (player.factionId && factions[player.factionId]) {
      factions[player.factionId]!.playerRank = 'outer_disciple';
      factions[player.factionId]!.playerContribution = 30;
      refreshSectMissions(this.state, this.rng);
    }

    syncPlayerDerivedStats(player, false);
    player.hp = player.maxHp;
    player.qi = player.maxQi;
    player.soul = player.maxSoul;

    revealInfiniteFog(this.state, 0, 0, 8);
    this.autosave();
    this.emitState();
    return this.state;
  }

  /** Advances world time, updates aging/injuries/weather, grotto, NPCs, and faction politics. */
  advanceTime(days: number): void {
    const s = this.currentState;
    const safeDays = Math.max(0, Math.floor(days));
    if (safeDays <= 0) return;

    s.day += safeDays;
    s.player.ageDays += safeDays;

    // Heal injuries over time
    s.player.injuries = s.player.injuries
      .map((inj) => ({ ...inj, daysToHeal: inj.daysToHeal - safeDays }))
      .filter((inj) => inj.daysToHeal > 0);

    // Shift weather periodically
    if (Math.floor(s.day / 15) !== Math.floor(s.lastSimDay / 15)) {
      for (const r of REGIONS) {
        if (this.rng.chance(0.45)) {
          s.weather[r.id] = this.rng.pick(r.weathers);
        }
      }
    }

    simulateLivingWorld(s, safeDays, this.rng);
    simulateFactionPolitics(s, safeDays, this.rng);
    const gSummary = advanceInnerGrotto(s, safeDays);
    if (gSummary.calamityReady) {
      this.toast('Earthly Calamity imminent inside your Inner Grotto!', 'danger');
    }

    // Complete cultivation mission if active
    if (s.player.activeMission?.kind === 'cultivate' && safeDays >= 10) {
      s.player.activeMission.completed = true;
    }

    // Check lifespan exhaustion (Dao Fall!)
    if (s.player.ageDays / 360 >= s.player.maxLifespanYears && !s.player.dead) {
      s.player.dead = true;
      s.player.deathReason = 'Your lifespan ran dry before you could seize another breakthrough.';
      this.toast(`DAO FALL: ${s.player.deathReason}`, 'danger');
    }

    s.lastSimDay = s.day;
    syncPlayerDerivedStats(s.player, false);
  }

  moveToTile(gx: number, gy: number): { moved: boolean; path: GridPoint[] } {
    const s = this.currentState;
    if (s.activeCombat || s.activeEncounter) return { moved: false, path: [] };
    const realm = getRealmDef(s.player.realm);
    const path = findPathInfinite(
      s,
      { x: s.player.x, y: s.player.y },
      { x: gx, y: gy },
      {
        canFly: realm.canFly,
        primaryPath: s.player.primaryPath,
        secondaryPath: s.player.secondaryPath,
      },
    );
    if (path.length === 0) return { moved: false, path: [] };

    const dest = path[path.length - 1]!;
    const travelDays = Math.max(1, Math.ceil(path.length * (realm.canFly ? 0.5 : 1)));
    const prevX = s.player.x;
    const prevY = s.player.y;
    s.player.x = dest.x;
    s.player.y = dest.y;
    const tile = getOrGenerateTile(s, dest.x, dest.y);
    s.player.region = tile.region;
    const vision = realm.canFly ? 10 : 8;
    revealInfiniteFog(s, dest.x, dest.y, vision, prevX, prevY);
    this.advanceTime(travelDays);

    if (!s.player.tutorialDone && s.player.tutorialStep === 0) {
      this.setTutorialStep(1);
    }

    this.events.emit('player:moved', { x: dest.x, y: dest.y, path });

    // Hostile grudge/bounty ambush chance!
    if (path.length >= 2 && s.player.bountyLevel >= 2 && this.rng.chance(0.18 + s.player.bountyLevel * 0.04)) {
      const hunter = ENEMIES.find((e) => e.kind === 'human' && getRealmDef(e.realm).index >= getRealmDef(s.player.realm).index) ?? ENEMIES[1]!;
      s.activeCombat = createCombat(s, buildEnemyCombatant(hunter, 1.08), 'normal');
      this.toast(`Bounty Hunter (${hunter.name}) ambushes you for your crimson deeds!`, 'danger');
      this.events.emit('combat:opened', s.activeCombat);
    } else if (path.length >= 3 && this.rng.chance(s.player.difficulty === 'unforgiving' ? 0.36 : 0.28)) {
      if (this.rng.chance(0.24)) {
        const proc = synthesizeProceduralEncounter(s, this.rng);
        if (proc) this.events.emit('encounter:opened', proc);
      } else {
        const enc = selectRandomEncounter(s, this.rng);
        if (enc) {
          const active = openEncounter(s, enc, this.rng, tile.poiId);
          this.events.emit('encounter:opened', active);
        }
      }
    }

    this.autosave();
    this.emitState();
    return { moved: true, path };
  }

  fastTravelToPoi(poiId: string): boolean {
    const s = this.currentState;
    const poi = s.pois.find((p) => p.id === poiId);
    if (!poi || !poi.discovered) return false;
    const dist = Math.hypot(poi.x - s.player.x, poi.y - s.player.y);
    const travelDays = Math.max(1, Math.round(dist * (getRealmDef(s.player.realm).canFly ? 0.45 : 0.9)));
    s.player.x = poi.x;
    s.player.y = poi.y;
    s.player.region = poi.region;
    revealInfiniteFog(s, poi.x, poi.y, 9);
    this.advanceTime(travelDays);
    this.events.emit('player:moved', { x: poi.x, y: poi.y, path: [{ x: poi.x, y: poi.y }] });
    this.toast(`Traveled to ${poi.name} (${travelDays}d).`, 'info');
    this.autosave();
    this.emitState();
    return true;
  }

  exploreHere(): void {
    const s = this.currentState;
    if (s.activeCombat || s.activeEncounter || s.activeDelve) return;
    if (!s.player.tutorialDone && s.player.tutorialStep === 1) {
      this.setTutorialStep(2);
    }
    const tile = getOrGenerateTile(s, s.player.x, s.player.y);
    const poi = tile.poiId ? s.pois.find((p) => p.id === tile.poiId) : undefined;
    this.advanceTime(2);

    // Harvest resources occasionally
    if (poi && poi.resourceItemIds.length > 0 && this.rng.chance(0.32)) {
      const itemId = this.rng.pick(poi.resourceItemIds);
      const qty = this.rng.int(1, 2);
      addItemToPlayer(s, itemId, qty, true);
      const def = getItemDef(itemId);
      this.toast(`Gathered ${qty}× ${def?.name ?? itemId} around ${poi.name}.`, 'good');
      if (tile) tile.resourceRichness = Math.max(0, tile.resourceRichness - 15);
      this.emitState();
      return;
    }

    // 22% chance to synthesize a live NPC encounter
    if (this.rng.chance(0.22)) {
      const proc = synthesizeProceduralEncounter(s, this.rng);
      if (proc) {
        this.events.emit('encounter:opened', proc);
        this.emitState();
        return;
      }
    }

    const enc = selectRandomEncounter(s, this.rng);
    if (enc) {
      const active = openEncounter(s, enc, this.rng, poi?.id);
      this.events.emit('encounter:opened', active);
      this.emitState();
      return;
    }

    // Fallback region combat
    const pool = ENEMIES.filter(
      (e) => e.kind !== 'tribulation' && (!e.regions || e.regions.includes(s.player.region)),
    );
    const enemy = pool.length > 0 ? this.rng.pick(pool) : ENEMIES[0]!;
    s.activeCombat = createCombat(s, buildEnemyCombatant(enemy), 'normal');
    this.events.emit('combat:opened', s.activeCombat);
    this.emitState();
  }

  meditate(days: number, mode: 'balanced' | 'push' | 'purify' = 'balanced'): string {
    const s = this.currentState;
    const res = performMeditation(s, days, this.rng, mode);
    if (!s.player.tutorialDone && s.player.tutorialStep === 2) {
      this.setTutorialStep(3);
    }
    this.advanceTime(days);
    this.events.emit('world:callout', {
      x: s.player.x,
      y: s.player.y,
      text: res.deviationTriggered ? 'Qi Deviation!' : `+${Math.round(res.qiGainedPct)}% Qi`,
      color: res.deviationTriggered ? '#ef7367' : '#73f5cb',
    });
    this.toast(res.message, res.deviationTriggered ? 'danger' : 'good');
    this.autosave();
    this.emitState();
    return res.message;
  }

  attemptBreakthrough(): string {
    const s = this.currentState;
    const p = s.player;
    const check = evaluateBreakthrough(p);
    if (!check.ready) {
      const msg = check.reasons[0] ?? 'Not ready to break through.';
      this.toast(msg, 'warn');
      return msg;
    }

    // Minor substage breakthrough
    if (!check.isMajor) {
      if (this.rng.chance(check.successChance)) {
        p.substage = (p.substage + 1) as 0 | 1 | 2 | 3;
        p.qiProgress = 0;
        syncPlayerDerivedStats(p, true);
        p.hp = p.maxHp;
        p.qi = p.maxQi;
        const msg = `Advanced to ${check.nextLabel}!`;
        this.events.emit('breakthrough:done', { realm: p.realm, substage: p.substage, isMajor: false });
        this.events.emit('world:callout', { x: p.x, y: p.y, text: `✦ ${check.nextLabel}`, color: '#f2cf72' });
        this.toast(msg, 'good');
        this.autosave();
        this.emitState();
        return msg;
      } else {
        p.qiProgress = Math.max(40, p.qiProgress - 22);
        p.stability = Math.max(20, p.stability - 12);
        const msg = 'Substage breakthrough faltered — Qi rebounded! Stabilize and try again.';
        this.toast(msg, 'danger');
        this.emitState();
        return msg;
      }
    }

    // Major realm breakthrough — consumes scarce catalyst item on Unforgiving!
    const nextRealm = getNextRealm(p.realm);
    if (!nextRealm) return 'Already at peak realm.';
    p.spiritStones -= check.stoneCost;
    if (check.catalystItemId && p.difficulty === 'unforgiving') {
      const cIdx = p.inventory.findIndex((i) => i.itemId === check.catalystItemId && i.qty > 0);
      if (cIdx >= 0) {
        p.inventory[cIdx]!.qty -= 1;
        if (p.inventory[cIdx]!.qty <= 0) p.inventory.splice(cIdx, 1);
      }
    }

    if (check.requiresTribulation) {
      const tribEnemyId =
        nextRealm.index <= 3
          ? 'tribulation_spark'
          : nextRealm.index === 4
            ? 'tribulation_fire'
            : nextRealm.index === 5
              ? 'tribulation_heart'
              : 'tribulation_immortal';
      const eDef = ENEMY_MAP[tribEnemyId]!;
      const scale = Math.max(0.75, 0.78 + (nextRealm.index - 3) * 0.14);
      s.activeCombat = createCombat(
        s,
        buildEnemyCombatant(eDef, scale),
        'tribulation',
        1,
        nextRealm.tribulationWaves,
      );
      this.events.emit('combat:opened', s.activeCombat);
      this.emitState();
      return `Heavenly Tribulation descends! Survive ${nextRealm.tribulationWaves} waves to enter ${nextRealm.name}.`;
    }

    if (this.rng.chance(check.successChance)) {
      const msg = applyMajorBreakthroughSuccess(s, nextRealm.id);
      this.events.emit('breakthrough:done', { realm: p.realm, substage: p.substage, isMajor: true });
      this.events.emit('world:callout', { x: p.x, y: p.y, text: `★ ${nextRealm.name}!`, color: '#ffe082' });
      this.toast(msg, 'good');
      this.autosave();
      this.emitState();
      return msg;
    } else {
      p.qiProgress = 40;
      p.foundation = Math.max(20, p.foundation - 14);
      p.stability = Math.max(15, p.stability - 18);
      if (p.difficulty === 'unforgiving' && p.stability < 35 && this.rng.chance(0.45)) {
        p.dead = true;
        p.deathReason = `Aperture shattered catastrophically while forcing ${nextRealm.name}!`;
        this.toast(`DAO FALL: ${p.deathReason}`, 'danger');
        this.emitState();
        return p.deathReason;
      }
      const msg = `Breakthrough to ${nextRealm.name} failed! Foundation cracked (-14) and Stability plummeted (-18).`;
      this.toast(msg, 'danger');
      this.emitState();
      return msg;
    }
  }

  triggerGrottoCalamity(): void {
    const s = this.currentState;
    if (!s.player.grotto.unlocked) return;
    const eDef = ENEMY_MAP['tribulation_calamity_earth']!;
    const scale = 0.8 + s.player.grotto.calamityCount * 0.12;
    s.activeCombat = createCombat(s, buildEnemyCombatant(eDef, scale), 'tribulation', 1, 1);
    s.player.grotto.daysUntilCalamity = 1800;
    s.player.grotto.calamityCount += 1;
    this.events.emit('combat:opened', s.activeCombat);
    this.emitState();
  }

  chooseEncounterOption(choiceId: string): void {
    const s = this.currentState;
    if (!s.activeEncounter) return;
    const result = applyEncounterChoice(s, choiceId, this.rng);
    if (result.outcome.advanceDays) this.advanceTime(result.outcome.advanceDays);
    if (result.combatStarted && s.activeCombat) {
      s.activeEncounter = null;
      this.events.emit('combat:opened', s.activeCombat);
    }
    this.autosave();
    this.emitState();
  }

  closeEncounter(): void {
    if (!this.state) return;
    this.state.activeEncounter = null;
    this.emitState();
  }

  combatAction(action: PlayerCombatAction): void {
    const s = this.currentState;
    if (!s.activeCombat) return;
    stepCombatTurn(s, action, this.rng);
    if (s.activeCombat.result !== 'ongoing') {
      // Handle multi-wave Heavenly Tribulation progression
      if (s.activeCombat.kind === 'tribulation' && s.activeCombat.result === 'victory') {
        const wave = s.activeCombat.tribulationWave ?? 1;
        const total = s.activeCombat.tribulationTotalWaves ?? 1;
        if (wave < total) {
          const nextWaveEnemy = buildEnemyCombatant(
            ENEMY_MAP[s.activeCombat.enemy.enemyDefId ?? 'tribulation_spark']!,
            1 + wave * 0.12,
          );
          s.activeCombat = createCombat(s, nextWaveEnemy, 'tribulation', wave + 1, total);
          this.toast(`Wave ${wave} weathered! Wave ${wave + 1}/${total} descends!`, 'warn');
          this.events.emit('combat:updated', s.activeCombat);
          this.emitState();
          return;
        }
        const nextRealm = getNextRealm(s.player.realm);
        if (nextRealm) {
          const msg = applyMajorBreakthroughSuccess(s, nextRealm.id);
          s.activeCombat.rewardsSummary = [msg];
        } else {
          s.activeCombat.rewardsSummary = ['You crushed the Earthly Calamity and stabilized your Inner Grotto!'];
          s.player.grotto.stability = Math.min(100, s.player.grotto.stability + 20);
        }
      } else {
        resolveCombatRewards(s, s.activeCombat, this.rng);
      }
      this.events.emit('combat:updated', s.activeCombat);
      this.autosave();
      this.emitState();
      return;
    }
    this.events.emit('combat:updated', s.activeCombat);
    this.emitState();
  }

  closeCombat(): void {
    if (!this.state || !this.state.activeCombat) return;
    const finished = this.state.activeCombat;
    this.state.activeCombat = null;
    this.events.emit('combat:closed', finished);
    this.emitState();
  }

  useItem(uid: string): { ok: boolean; message: string } {
    const s = this.currentState;
    const idx = s.player.inventory.findIndex((i) => i.uid === uid);
    if (idx < 0) return { ok: false, message: 'Item not found.' };
    const inv = s.player.inventory[idx]!;
    const def = getItemDef(inv.itemId);
    if (!def) return { ok: false, message: 'Unknown item.' };
    if (!inv.identified) return { ok: false, message: 'Appraise this item first.' };

    // Equip gear
    if (def.slot) {
      const slot: EquipSlot = def.slot;
      s.player.equipment[slot] = s.player.equipment[slot] === uid ? null : uid;
      syncPlayerDerivedStats(s.player, false);
      const equipped = s.player.equipment[slot] === uid;
      const msg = equipped ? `Equipped ${def.name}.` : `Unequipped ${def.name}.`;
      this.toast(msg, 'info');
      this.emitState();
      return { ok: true, message: msg };
    }

    const eff = def.effect;
    if (!eff) return { ok: false, message: 'Cannot use this item directly.' };

    const qMult =
      inv.quality === 'perfect' ? 1.45 : inv.quality === 'pure' ? 1.2 : inv.quality === 'impure' ? 0.78 : 1;

    if (eff.teachTechniqueId) {
      const t = getTechniqueDef(eff.teachTechniqueId);
      if (!t) return { ok: false, message: 'Corrupted manual.' };
      if (s.player.knownTechniques.includes(t.id)) {
        return { ok: false, message: `You already know [${t.name}].` };
      }
      s.player.knownTechniques.push(t.id);
      if (t.kind === 'passive' && s.player.passiveTechniques.length < 4) {
        s.player.passiveTechniques.push(t.id);
      } else if (t.kind !== 'passive' && s.player.equippedTechniques.length < 6) {
        s.player.equippedTechniques.push(t.id);
      }
      s.player.pathMastery[t.path] = Math.min(100, (s.player.pathMastery[t.path] ?? 0) + 4);
      s.player.inventory.splice(idx, 1);
      syncPlayerDerivedStats(s.player, false);
      const msg = `Comprehended [${t.name}] (${t.path.toUpperCase()} path)!`;
      this.toast(msg, 'good');
      this.emitState();
      return { ok: true, message: msg };
    }

    if (eff.healHp) s.player.hp = Math.min(s.player.maxHp, s.player.hp + Math.round(eff.healHp * qMult));
    if (eff.healQi) s.player.qi = Math.min(s.player.maxQi, s.player.qi + Math.round(eff.healQi * qMult));
    if (eff.healSoul) s.player.soul = Math.min(s.player.maxSoul, s.player.soul + Math.round(eff.healSoul * qMult));
    if (eff.grantQi) s.player.qiProgress = Math.min(100, s.player.qiProgress + eff.grantQi * qMult);
    if (eff.repairFoundation) s.player.foundation = Math.min(100, s.player.foundation + Math.round(eff.repairFoundation * qMult));
    if (eff.stabilizeQi) s.player.stability = Math.min(100, s.player.stability + Math.round(eff.stabilizeQi * qMult));
    if (eff.stabilityPenalty) s.player.stability = Math.max(0, s.player.stability - eff.stabilityPenalty);
    if (eff.addLifespanYears) s.player.maxLifespanYears += Math.round(eff.addLifespanYears * qMult);
    if (eff.addDao) s.player.daoPoints += eff.addDao * qMult;
    if (eff.cureInjury) s.player.injuries = [];
    if (eff.grantImmortalEssence) s.player.grotto.immortalEssence += eff.grantImmortalEssence;
    if (eff.attrPermanent) {
      for (const [k, v] of Object.entries(eff.attrPermanent)) {
        if (v) s.player.attributes[k as keyof Attributes] += v;
      }
    }
    if (eff.rumourRegion) {
      const r = buyRumour(s, this.rng);
      if (!r.ok) {
        s.rumours.unshift({
          id: `rum_slip_${s.day}`,
          day: s.day,
          title: 'Decoded Slip',
          text: `Ancient veins whisper inside ${eff.rumourRegion}. Keep watch for shifting secret realms.`,
          region: eff.rumourRegion,
          accuracy: 'half_true',
          verified: false,
        });
      }
    }

    inv.qty -= 1;
    if (inv.qty <= 0) s.player.inventory.splice(idx, 1);
    syncPlayerDerivedStats(s.player, false);
    const msg = `Used ${def.name}.`;
    this.toast(msg, 'good');
    this.emitState();
    return { ok: true, message: msg };
  }

  toggleTechniqueSlot(techId: string): void {
    const p = this.currentState.player;
    const def = getTechniqueDef(techId);
    if (!def || !p.knownTechniques.includes(techId)) return;
    if (def.kind === 'passive') {
      if (p.passiveTechniques.includes(techId)) {
        p.passiveTechniques = p.passiveTechniques.filter((t) => t !== techId);
      } else if (p.passiveTechniques.length < 4) {
        p.passiveTechniques.push(techId);
      }
    } else {
      if (p.equippedTechniques.includes(techId)) {
        p.equippedTechniques = p.equippedTechniques.filter((t) => t !== techId);
      } else if (p.equippedTechniques.length < 6) {
        p.equippedTechniques.push(techId);
      }
    }
    syncPlayerDerivedStats(p, false);
    this.emitState();
  }

  interactNpc(
    npcId: string,
    action: 'talk' | 'gift' | 'spar' | 'ambush' | 'rumour',
  ): string {
    const s = this.currentState;
    const npc = s.npcs.find((n) => n.id === npcId && n.alive);
    if (!npc) return 'Cultivator is no longer among the living.';
    npc.metPlayer = true;
    npc.lastSeenDay = s.day;
    const rel = npc.relationships['player'] ?? {
      targetId: 'player',
      affinity: 0,
      trust: 30,
      grudge: 0,
      tag: 'stranger',
    };
    npc.relationships['player'] = rel;

    if (action === 'talk') {
      rel.affinity = Math.min(100, rel.affinity + 4);
      if (rel.affinity >= 35) rel.tag = 'friend';
      else if (rel.affinity > 0 && rel.tag === 'stranger') rel.tag = 'acquaintance';
      const msg = `${npc.name} nods coolly: "Strength decides courtesy in this continent." (Affinity +4)`;
      this.toast(msg, 'info');
      this.emitState();
      return msg;
    }
    if (action === 'gift') {
      if (s.player.spiritStones < 30) {
        const msg = 'Need 30 spirit stones to offer a respectable gift.';
        this.toast(msg, 'warn');
        return msg;
      }
      s.player.spiritStones -= 30;
      npc.spiritStones += 30;
      rel.affinity = Math.min(100, rel.affinity + 14);
      if (rel.affinity >= 35) rel.tag = 'friend';
      const msg = `Gifted 30 spirit stones to ${npc.name}. (+14 affinity)`;
      this.toast(msg, 'good');
      this.emitState();
      return msg;
    }
    if (action === 'rumour') {
      if (rel.affinity < 10 && s.player.spiritStones < 20) {
        const msg = 'They refuse to speak freely without goodwill or 20 spirit stones.';
        this.toast(msg, 'warn');
        return msg;
      }
      if (rel.affinity < 10) s.player.spiritStones -= 20;
      const r = `${npc.name} mentions pursuing goals in ${npc.lastKnownRegion} and warns about competing elders.`;
      s.rumours.unshift({
        id: `rum_npc_${s.day}_${npc.id}`,
        day: s.day,
        title: `Word from ${npc.name}`,
        text: r,
        region: npc.lastKnownRegion,
        npcId: npc.id,
        accuracy: 'true',
        verified: false,
      });
      this.toast('Recorded new rumour from ' + npc.name, 'good');
      this.emitState();
      return r;
    }
    if (action === 'spar') {
      s.activeCombat = createCombat(s, buildNpcCombatant(npc), 'spar');
      this.events.emit('combat:opened', s.activeCombat);
      this.emitState();
      return `Started friendly spar with ${npc.name}.`;
    }
    // ambush
    rel.affinity = Math.max(-100, rel.affinity - 45);
    rel.grudge = Math.min(100, rel.grudge + 60);
    rel.tag = 'enemy';
    s.activeCombat = createCombat(s, buildNpcCombatant(npc), 'npc');
    this.events.emit('combat:opened', s.activeCombat);
    this.emitState();
    return `Ambushed ${npc.name}!`;
  }

  // Convenience wrappers so UI stays cleanly decoupled
  buyItem = (itemId: string, qty = 1) => {
    const r = buyMarketItem(this.currentState, itemId, qty);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };
  sellItem = (uid: string, qty = 1) => {
    const r = sellInventoryItem(this.currentState, uid, qty);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };
  appraise = (uid: string) => {
    const r = appraiseItem(this.currentState, uid);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };
  buyLead = () => {
    const r = buyRumour(this.currentState, this.rng);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };
  openAuction = () => {
    const s = this.currentState;
    const poi = s.pois.find((p) => p.hasAuction) ?? s.pois[0]!;
    const a = startRegionalAuction(s, poi, this.rng);
    this.events.emit('auction:opened', a);
    this.emitState();
    return a;
  };
  bidAuction = (amount: number) => {
    const r = placeAuctionBid(this.currentState, amount, this.rng);
    this.toast(r.message, r.ok ? 'info' : 'warn');
    this.emitState();
    return r;
  };
  nextAuctionLot = () => {
    const msg = closeCurrentAuctionLot(this.currentState);
    this.toast(msg, 'good');
    this.emitState();
    return msg;
  };
  craft = (recipeId: string, heatMode: 'steady' | 'high' = 'steady') => {
    const r = craftRecipe(this.currentState, recipeId, this.rng, heatMode);
    if (r.ok) this.advanceTime(4);
    this.toast(r.message, r.success ? 'good' : 'warn');
    this.emitState();
    return r;
  };
  enhance = (uid: string) => {
    const r = enhanceEquipment(this.currentState, uid, this.rng);
    syncPlayerDerivedStats(this.currentState.player, false);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };
  joinSect = (factionId: string) => {
    const r = joinFaction(this.currentState, factionId);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };
  leaveSect = () => {
    const r = leaveFaction(this.currentState);
    this.toast(r.message, r.ok ? 'warn' : 'info');
    this.emitState();
    return r;
  };
  promoteSect = () => {
    const r = promotePlayerRank(this.currentState);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };
  acceptSectMission = (missionId: string) => {
    const r = acceptMission(this.currentState, missionId);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };
  turnInSectMission = () => {
    const r = turnInMission(this.currentState);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };
  redeemSectItem = (itemId: string, contribCost: number) => {
    const r = redeemFactionStore(this.currentState, itemId, contribCost);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };
  createPlayerSect = (name: string) => {
    const r = foundPlayerSect(this.currentState, name);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };
  upgradeGrotto = (feature: 'spiritVeins' | 'herbPlots' | 'beastPens' | 'formationLevel') => {
    const r = upgradeGrottoFeature(this.currentState, feature);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };
  setGrottoDilation = (rate: number) => {
    setGrottoTimeDilation(this.currentState, rate);
    this.emitState();
  };
  toggleConcealment = () => {
    const p = this.currentState.player;
    p.concealedRealm = !p.concealedRealm;
    this.toast(p.concealedRealm ? 'Spiritual aura concealed.' : 'Aura unveiled.', 'info');
    this.emitState();
  };

  // Activities API
  activityHunt = (tier: 0 | 1 | 2 | 3) => {
    const s = this.currentState;
    const r = performHuntActivity(s, tier, this.rng);
    if (r.daysSpent > 0) this.advanceTime(r.daysSpent);
    this.toast(r.message, r.ok ? 'warn' : 'info');
    if (r.combatStarted && s.activeCombat) this.events.emit('combat:opened', s.activeCombat);
    this.emitState();
    return r;
  };
  activityGather = () => {
    const s = this.currentState;
    const r = performGatherActivity(s, this.rng);
    if (r.daysSpent > 0) this.advanceTime(r.daysSpent);
    if (r.ok && !r.combatStarted) {
      this.events.emit('world:callout', { x: s.player.x, y: s.player.y, text: '+Harvested!', color: '#80f5c4' });
    }
    this.toast(r.message, r.combatStarted ? 'danger' : r.ok ? 'good' : 'warn');
    if (r.combatStarted && s.activeCombat) this.events.emit('combat:opened', s.activeCombat);
    this.emitState();
    return r;
  };
  activityStartDelve = () => {
    const s = this.currentState;
    const r = startRuinDelve(s);
    if (r.daysSpent > 0) this.advanceTime(r.daysSpent);
    this.toast(r.message, 'info');
    this.emitState();
    return r;
  };
  activityDelvePush = () => {
    const s = this.currentState;
    const r = delvePushDeeper(s, this.rng);
    this.advanceTime(3);
    this.toast(r.message, r.combatStarted ? 'danger' : 'good');
    if (r.combatStarted && s.activeCombat) this.events.emit('combat:opened', s.activeCombat);
    this.emitState();
    return r;
  };
  activityDelveExtract = () => {
    const s = this.currentState;
    const msg = extractRuinDelve(s);
    this.toast(msg, 'good');
    this.autosave();
    this.emitState();
    return msg;
  };
  activityStudyPath = (pathId: PathId) => {
    const s = this.currentState;
    const r = performDaoStudy(s, pathId, this.rng);
    if (r.daysSpent > 0) this.advanceTime(r.daysSpent);
    this.toast(r.message, 'good');
    this.emitState();
    return r;
  };
  activityArena = (wager: number) => {
    const s = this.currentState;
    const r = performArenaDuel(s, wager, this.rng);
    if (r.daysSpent > 0) this.advanceTime(r.daysSpent);
    this.toast(r.message, r.ok ? 'warn' : 'info');
    if (r.combatStarted && s.activeCombat) this.events.emit('combat:opened', s.activeCombat);
    this.emitState();
    return r;
  };
  activityScheme = (scheme: 'ambush_prep' | 'false_rumour' | 'scout_rivals' | 'extort') => {
    const s = this.currentState;
    const r = performSchemeActivity(s, scheme, this.rng);
    if (r.daysSpent > 0) this.advanceTime(r.daysSpent);
    this.toast(r.message, r.combatStarted ? 'danger' : r.ok ? 'good' : 'warn');
    if (r.combatStarted && s.activeCombat) this.events.emit('combat:opened', s.activeCombat);
    this.emitState();
    return r;
  };
  activityInnRest = () => {
    const s = this.currentState;
    const r = performInnRest(s);
    if (r.daysSpent > 0) this.advanceTime(r.daysSpent);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };
  activityBodyTemper = () => {
    const s = this.currentState;
    const r = performBodyTempering(s, this.rng);
    if (r.daysSpent > 0) this.advanceTime(r.daysSpent);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };

  // Deep Reverend-Insanity-style Schemes
  schemeInvestigate = (npcId: string) => {
    const s = this.currentState;
    const r = schemeInvestigateNpc(s, npcId, this.rng);
    if (r.daysSpent > 0) this.advanceTime(r.daysSpent);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };
  schemePoison = (npcId: string) => {
    const s = this.currentState;
    const r = schemePoisonNpc(s, npcId, this.rng);
    if (r.daysSpent > 0) this.advanceTime(r.daysSpent);
    this.toast(r.message, r.ok ? 'warn' : 'info');
    this.emitState();
    return r;
  };
  schemeBlackmail = (npcId: string) => {
    const s = this.currentState;
    const r = schemeBlackmailNpc(s, npcId);
    if (r.daysSpent > 0) this.advanceTime(r.daysSpent);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };
  schemeFrame = (npcId: string) => {
    const s = this.currentState;
    const r = schemeFrameNpc(s, npcId, this.rng);
    if (r.daysSpent > 0) this.advanceTime(r.daysSpent);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };
  schemeExtractBloodCore = () => {
    const s = this.currentState;
    const r = extractBloodCore(s);
    if (r.daysSpent > 0) this.advanceTime(r.daysSpent);
    this.toast(r.message, r.ok ? 'warn' : 'info');
    this.emitState();
    return r;
  };
  schemeCraftDoll = () => {
    const s = this.currentState;
    const r = craftSubstituteDoll(s);
    if (r.daysSpent > 0) this.advanceTime(r.daysSpent);
    this.toast(r.message, r.ok ? 'good' : 'warn');
    this.emitState();
    return r;
  };

  // Tutorial progression (5 crisp steps, progressively unlocking dock tabs)
  private setTutorialStep(nextStep: number): void {
    const s = this.currentState;
    const before = getUnlockedDockTabs(s);
    s.player.tutorialStep = nextStep;
    const after = getUnlockedDockTabs(s);
    for (const tabId of after) {
      if (!before.has(tabId)) {
        const label = DOCK_TAB_LABELS[tabId] ?? tabId;
        this.events.emit('tab:unlocked', { tabId, label });
        this.toast(`Unlocked: ${label}!`, 'good');
      }
    }
  }
  advanceTutorial = () => {
    const p = this.currentState.player;
    if (p.tutorialDone) return;
    const next = p.tutorialStep + 1;
    if (next >= 5) {
      p.tutorialStep = 5;
      p.tutorialDone = true;
      p.allTabsUnlocked = true;
      p.spiritStones += 40;
      addItemToPlayer(this.currentState, 'qi_pill_minor', 2, true);
      addItemToPlayer(this.currentState, 'healing_salve', 2, true);
      this.toast('Prologue complete! Gift: +40 stones, 2× Dew-Drop Qi Pill, 2× Healing Salve. All panels unlocked!', 'good');
      this.events.emit('world:callout', { x: p.x, y: p.y, text: 'All Panels Unlocked!', color: '#ffe082' });
      this.autosave();
    } else {
      this.setTutorialStep(next);
    }
    this.emitState();
  };
  skipTutorial = () => {
    const p = this.currentState.player;
    p.tutorialDone = true;
    p.allTabsUnlocked = true;
    p.tutorialStep = 5;
    this.toast('Guide skipped — all panels unlocked!', 'info');
    this.emitState();
  };
  unlockAllTabs = () => {
    const p = this.currentState.player;
    p.allTabsUnlocked = true;
    this.toast('All interface panels unlocked.', 'info');
    this.emitState();
  };
  notifyUiOpened = (modalId: string) => {
    const p = this.currentState.player;
    if (p.tutorialDone) return;
    if (modalId === 'inventory' && p.tutorialStep === 3) {
      this.setTutorialStep(4);
      this.emitState();
    } else if ((modalId === 'npcs' || modalId === 'market' || modalId === 'sect') && p.tutorialStep === 4) {
      this.advanceTutorial();
    }
  };
  claimGoal = (goalId: string) => {
    const s = this.currentState;
    const res = claimGoalReward(s, goalId);
    this.toast(res.message, res.ok ? 'good' : 'warn');
    if (res.ok) {
      this.events.emit('world:callout', { x: s.player.x, y: s.player.y, text: 'Goal Fulfilled!', color: '#ffe082' });
      this.autosave();
    }
    this.emitState();
    return res;
  };
  notifyTutorialAction = (expectedStep: number) => {
    const p = this.currentState.player;
    if (!p.tutorialDone && p.tutorialStep === expectedStep) {
      this.advanceTutorial();
    }
  };
  getStats = () => computePlayerStats(this.currentState.player);
}
