import Phaser from 'phaser';
import type { GameEngine } from '../core/gameState';
import type { GameState, NpcEntity, PoiNode, WeatherType } from '../core/types';
import { getRealmDef } from '../data/realms';
import { REGION_MAP } from '../data/regions';
import { findPathInfinite } from '../systems/pathfinding';
import { getOrGenerateTile } from '../systems/worldChunks';
import { gridToIso, isoToGrid, TILE_H } from './isoMath';
import { buildIsoTexturesFromNanoBanana, preloadNanoBananaAssets } from './textureGen';

interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

export interface WorldCallbacks {
  onSelectNpc?: (npcId: string) => void;
  onSelectPoi?: (poiId: string) => void;
  onHoverInfo?: (text: string | null) => void;
}

export class WorldScene extends Phaser.Scene {
  private engine: GameEngine;
  private callbacks: WorldCallbacks;
  private tilePool = new Map<string, Phaser.GameObjects.Image>();
  private propPool = new Map<string, { img: Phaser.GameObjects.Image; baseRot: number; phase: number; sway: boolean }>();
  private poiPool = new Map<string, { sprite: Phaser.GameObjects.Image; label: Phaser.GameObjects.Text; baseY: number }>();
  private npcPool = new Map<string, { marker: Phaser.GameObjects.Container; npc: NpcEntity }>();
  private playerSprite: Phaser.GameObjects.Image | null = null;
  private lastPlayerX = 0;
  private hoverDiamond: Phaser.GameObjects.Graphics | null = null;
  private seasonOverlay: Phaser.GameObjects.Graphics | null = null;
  private weatherGfx: Phaser.GameObjects.Graphics | null = null;
  private weatherParticles: WeatherParticle[] = [];
  private isWalking = false;
  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;
  private pinchDist: number | null = null;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };
  private keyCooldown = 0;
  private animTime = 0;
  private unsubscribers: (() => void)[] = [];
  private lastCamCenter = { x: NaN, y: NaN, zoom: NaN };

  constructor(engine: GameEngine, callbacks: WorldCallbacks = {}) {
    super('WorldScene');
    this.engine = engine;
    this.callbacks = callbacks;
  }

  preload(): void {
    preloadNanoBananaAssets(this);
  }

  create(): void {
    buildIsoTexturesFromNanoBanana(this);
    this.cameras.main.setBackgroundColor('#0d1312');
    this.cameras.main.setZoom(1.12);
    this.input.addPointer(1);

    this.hoverDiamond = this.add.graphics();
    this.hoverDiamond.setDepth(100000);

    this.seasonOverlay = this.add.graphics();
    this.seasonOverlay.setScrollFactor(0);
    this.seasonOverlay.setDepth(199000);

    this.weatherGfx = this.add.graphics();
    this.weatherGfx.setScrollFactor(0);
    this.weatherGfx.setDepth(200000);

    for (let i = 0; i < 42; i++) {
      this.weatherParticles.push({
        x: Math.random() * 1400,
        y: Math.random() * 900,
        vx: -25 + Math.random() * 50,
        vy: 30 + Math.random() * 80,
        size: 1.5 + Math.random() * 2.1,
        alpha: 0.25 + Math.random() * 0.42,
      });
    }

    const initTex = this.engine.state?.player.gender === 'female' ? 'sprite_player_female' : 'sprite_player_male';
    this.playerSprite = this.add.image(0, 0, initTex);
    this.playerSprite.setOrigin(0.5, 0.88);
    this.lastPlayerX = this.engine.state?.player.x ?? 0;

    this.cursors = this.input.keyboard?.createCursorKeys();
    if (this.input.keyboard) {
      this.wasd = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };
    }

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.input.pointer1.isDown && this.input.pointer2.isDown) {
        this.pinchDist = Phaser.Math.Distance.Between(
          this.input.pointer1.x,
          this.input.pointer1.y,
          this.input.pointer2.x,
          this.input.pointer2.y,
        );
        this.dragMoved = true;
        return;
      }
      this.isDragging = true;
      this.dragStartX = pointer.x;
      this.dragStartY = pointer.y;
      this.dragMoved = false;
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.input.pointer1.isDown && this.input.pointer2.isDown) {
        const d = Phaser.Math.Distance.Between(
          this.input.pointer1.x,
          this.input.pointer1.y,
          this.input.pointer2.x,
          this.input.pointer2.y,
        );
        if (this.pinchDist && this.pinchDist > 10) {
          this.cameras.main.setZoom(Phaser.Math.Clamp(this.cameras.main.zoom * (d / this.pinchDist), 0.55, 2.1));
        }
        this.pinchDist = d;
        return;
      }
      if (this.isDragging && pointer.isDown) {
        const dx = pointer.x - this.dragStartX;
        const dy = pointer.y - this.dragStartY;
        if (Math.hypot(dx, dy) > 8) this.dragMoved = true;
        if (this.dragMoved) {
          this.cameras.main.scrollX -= (pointer.x - pointer.prevPosition.x) / this.cameras.main.zoom;
          this.cameras.main.scrollY -= (pointer.y - pointer.prevPosition.y) / this.cameras.main.zoom;
        }
      }
      this.updateHover(pointer);
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      this.pinchDist = null;
      const wasDrag = this.dragMoved;
      this.isDragging = false;
      if (wasDrag) return;
      const state = this.engine.state;
      if (!state || state.activeCombat || state.activeEncounter || state.activeDelve) return;
      const wp = pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
      const { gx, gy } = isoToGrid(wp.x, wp.y);

      // Direct click-to-interact with nearby visible NPC!
      const clickedNpc = state.npcs.find((n) => n.alive && n.x === gx && n.y === gy);
      if (clickedNpc && this.callbacks.onSelectNpc) {
        this.spawnTapRipple(gx, gy, 0xf2cf72);
        this.callbacks.onSelectNpc(clickedNpc.id);
        return;
      }

      // Direct click-to-interact with visible POI!
      const clickedPoi = state.pois.find((p) => p.discovered && p.x === gx && p.y === gy);
      if (clickedPoi) {
        this.spawnTapRipple(gx, gy, 0xffe082);
        if (state.player.x !== gx || state.player.y !== gy) {
          this.engine.moveToTile(gx, gy);
          this.centerOnPlayer(true);
        }
        this.callbacks.onSelectPoi?.(clickedPoi.id);
        return;
      }

      const res = this.engine.moveToTile(gx, gy);
      if (res.moved) {
        this.spawnTapRipple(gx, gy, 0x6cf2c6);
        this.centerOnPlayer(true);
      }
    });

    this.input.on(
      'wheel',
      (_p: Phaser.Input.Pointer, _o: unknown[], _dx: number, dy: number) => {
        const cam = this.cameras.main;
        cam.setZoom(Phaser.Math.Clamp(cam.zoom - dy * 0.001, 0.55, 2.1));
        this.refreshVisibleWorld(true);
      },
    );

    this.unsubscribers.push(
      this.engine.events.on('state:changed', () => {
        this.syncPlayerAndNpcs();
        this.refreshVisibleWorld(true);
      }),
      this.engine.events.on('player:moved', ({ path }) => {
        this.playWalkPath(path);
      }),
      this.engine.events.on('world:callout', ({ x, y, text, color }) => {
        this.spawnWorldCallout(x, y, text, color ?? '#ffe082');
      }),
    );

    const onResize = () => {
      this.cameras.main.setSize(this.scale.width, this.scale.height);
      this.centerOnPlayer(false);
    };
    this.scale.on('resize', onResize);

    if (this.engine.state) {
      this.centerOnPlayer(false);
      this.syncPlayerAndNpcs();
      this.refreshVisibleWorld(true);
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const unsub of this.unsubscribers) unsub();
      this.unsubscribers = [];
      this.scale.off('resize', onResize);
    });
  }

  setCallbacks(cb: WorldCallbacks): void {
    this.callbacks = cb;
  }

  centerOnPlayer(smooth = false): void {
    const s = this.engine.state;
    if (!s) return;
    const pos = gridToIso(s.player.x, s.player.y);
    this.cameras.main.setSize(this.scale.width, this.scale.height);
    if (smooth) {
      this.cameras.main.pan(pos.x, pos.y, 260, 'Sine.easeOut', true);
    } else {
      this.cameras.main.centerOn(pos.x, pos.y);
    }
    this.syncPlayerAndNpcs();
    this.refreshVisibleWorld(true);
  }

  private spawnTapRipple(gx: number, gy: number, color: number): void {
    const iso = gridToIso(gx, gy);
    const gfx = this.add.graphics();
    gfx.setDepth(iso.y + 18);
    gfx.lineStyle(2, color, 0.9);
    gfx.strokeEllipse(iso.x, iso.y, 28, 14);
    this.tweens.add({
      targets: gfx,
      alpha: 0,
      scaleX: 1.45,
      scaleY: 1.45,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => gfx.destroy(),
    });
  }

  private spawnWorldCallout(gx: number, gy: number, text: string, color: string): void {
    const iso = gridToIso(gx, gy);
    const label = this.add.text(iso.x, iso.y - 68, text, {
      fontFamily: 'Georgia, serif',
      fontSize: '14px',
      fontStyle: 'bold',
      color,
      stroke: '#0c1210',
      strokeThickness: 3,
    }).setOrigin(0.5, 1);
    label.setDepth(150000);
    this.tweens.add({
      targets: label,
      y: iso.y - 118,
      alpha: 0,
      duration: 1350,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private playWalkPath(path: { x: number; y: number }[]): void {
    if (!this.playerSprite || path.length <= 1) return;
    const animsOn = this.engine.state?.settings.animations ?? true;
    if (!animsOn) return;
    const steps = path.slice(-8);
    this.tweens.killTweensOf(this.playerSprite);
    this.isWalking = true;

    const firstIso = gridToIso(steps[0]!.x, steps[0]!.y);
    this.playerSprite.setPosition(firstIso.x, firstIso.y + 8);
    const stepMs = Math.max(55, Math.min(95, Math.floor(420 / steps.length)));

    const runStep = (idx: number) => {
      if (!this.playerSprite || idx >= steps.length) {
        this.isWalking = false;
        return;
      }
      const prev = steps[idx - 1]!;
      const curr = steps[idx]!;
      const pIso = gridToIso(prev.x, prev.y);
      const cIso = gridToIso(curr.x, curr.y);
      if (cIso.x !== pIso.x) this.playerSprite.setFlipX(cIso.x < pIso.x);

      this.tweens.add({
        targets: this.playerSprite,
        x: cIso.x,
        y: cIso.y + 8,
        duration: stepMs,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          this.playerSprite?.setDepth(cIso.y + 32);
          runStep(idx + 1);
        },
      });
    };
    runStep(1);
  }

  private updateHover(pointer: Phaser.Input.Pointer): void {
    const s = this.engine.state;
    if (!s || !this.hoverDiamond) return;
    const wp = pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    const { gx, gy } = isoToGrid(wp.x, wp.y);
    this.hoverDiamond.clear();
    const iso = gridToIso(gx, gy);
    this.hoverDiamond.lineStyle(2, 0xe8c468, 0.92);
    this.hoverDiamond.fillStyle(0xc9a45c, 0.14);
    this.hoverDiamond.beginPath();
    this.hoverDiamond.moveTo(iso.x, iso.y - TILE_H / 2);
    this.hoverDiamond.lineTo(iso.x + 32, iso.y);
    this.hoverDiamond.lineTo(iso.x, iso.y + TILE_H / 2);
    this.hoverDiamond.lineTo(iso.x - 32, iso.y);
    this.hoverDiamond.closePath();
    this.hoverDiamond.fillPath();
    this.hoverDiamond.strokePath();

    const t = getOrGenerateTile(s, gx, gy);
    if (!t.explored) {
      this.callbacks.onHoverInfo?.(`Unexplored Mist (${gx}, ${gy})`);
      return;
    }

    // Draw subtle path preview trail dots toward hovered tile
    if (Math.abs(gx - s.player.x) + Math.abs(gy - s.player.y) <= 10 && (gx !== s.player.x || gy !== s.player.y)) {
      const realm = getRealmDef(s.player.realm);
      const preview = findPathInfinite(s, { x: s.player.x, y: s.player.y }, { x: gx, y: gy }, {
        canFly: realm.canFly,
        primaryPath: s.player.primaryPath,
        secondaryPath: s.player.secondaryPath,
      });
      this.hoverDiamond.fillStyle(0x75ffd2, 0.65);
      for (const pt of preview.slice(0, 9)) {
        const pi = gridToIso(pt.x, pt.y);
        this.hoverDiamond.fillCircle(pi.x, pi.y, 2.8);
      }
    }

    const npc = s.npcs.find((n) => n.alive && n.x === gx && n.y === gy);
    const poi = t.poiId ? s.pois.find((p) => p.id === t.poiId) : undefined;
    const parts = [
      poi ? `${poi.name} [${poi.kind.replace('_', ' ')}]` : `${t.terrain.replace('_', ' ')}`,
      REGION_MAP[t.region].name,
      `Qi ×${t.qiDensity}`,
      `(${gx},${gy})`,
    ];
    if (npc) parts.unshift(`Click NPC: ${npc.name}`);
    this.callbacks.onHoverInfo?.(parts.join(' · '));
  }

  private updateSeasonWash(day: number): void {
    if (!this.seasonOverlay) return;
    this.seasonOverlay.clear();
    const seasonIdx = Math.floor((day % 360) / 90);
    // Subtle translucent wash so passing seasons feel alive without dimming painted art
    const colors = [0x3d8c6e, 0xd4a64a, 0xb8643b, 0x7cb2cc];
    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;
    this.seasonOverlay.fillStyle(colors[seasonIdx] ?? 0x3d8c6e, 0.045);
    this.seasonOverlay.fillRect(0, 0, w, h);
  }

  private updateWeatherParticles(dtSec: number, weather: WeatherType, region: string): void {
    if (!this.weatherGfx) return;
    this.weatherGfx.clear();

    const w = this.scale.width || 800;
    const h = this.scale.height || 600;
    const isCalm = weather === 'clear' || weather === 'mist';
    const isWarmForest = region === 'verdant_mist' || region === 'bamboo_sea';
    const color =
      weather === 'qi_bloom'
        ? 0x6cf2c6
        : weather === 'ash'
          ? 0xd97343
          : weather === 'blizzard'
            ? 0xe1f1f7
            : weather === 'crimson_moon'
              ? 0xd9584e
              : isCalm
                ? (isWarmForest ? 0xf2d179 : 0x7fd9b8)
                : 0x8ac4db;

    const count = isCalm ? 20 : this.weatherParticles.length;
    for (let i = 0; i < count; i++) {
      const p = this.weatherParticles[i]!;
      if (weather === 'rain' || weather === 'storm') {
        p.x -= 40 * dtSec;
        p.y += 280 * dtSec;
      } else if (weather === 'qi_bloom' || isCalm) {
        p.x += Math.sin(this.animTime * 0.9 + p.size * 3.1) * 14 * dtSec;
        p.y -= (isCalm ? 12 : 28) * dtSec;
      } else if (weather === 'ash') {
        p.x += 22 * dtSec;
        p.y -= 18 * dtSec;
      } else {
        p.x += 28 * dtSec;
        p.y += 58 * dtSec;
      }
      if (p.y > h) p.y = 0;
      if (p.y < 0) p.y = h;
      if (p.x > w) p.x = 0;
      if (p.x < 0) p.x = w;

      const pulse = isCalm ? 0.55 + Math.sin(this.animTime * 2.2 + i) * 0.35 : 1;
      this.weatherGfx.fillStyle(color, (isCalm ? p.alpha * 0.44 : p.alpha) * pulse);
      if (weather === 'rain' || weather === 'storm') {
        this.weatherGfx.fillRect(p.x, p.y, 1.3, 10);
      } else {
        this.weatherGfx.fillCircle(p.x, p.y, isCalm ? p.size * 0.95 : p.size);
      }
    }
  }

  override update(_time: number, delta: number): void {
    const s = this.engine.state;
    if (!s) return;
    const dtSec = Math.min(0.05, delta / 1000);
    this.animTime += dtSec;

    if (this.playerSprite && !this.isWalking) {
      const pIso = gridToIso(s.player.x, s.player.y);
      this.playerSprite.setY(pIso.y + 8 + Math.sin(this.animTime * 2.6) * 1.4);
    }

    // Gentle living breeze sway on pines & bamboo
    if (s.settings.animations) {
      for (const p of this.propPool.values()) {
        if (p.sway) {
          p.img.setRotation(p.baseRot + Math.sin(this.animTime * 1.35 + p.phase) * 0.024);
        }
      }
      for (const poi of this.poiPool.values()) {
        poi.label.setY(poi.baseY + Math.sin(this.animTime * 1.8 + poi.baseY * 0.05) * 1.2);
      }
    }

    this.updateSeasonWash(s.day);
    this.updateWeatherParticles(dtSec, s.weather[s.player.region], s.player.region);

    this.keyCooldown = Math.max(0, this.keyCooldown - delta);
    if (this.keyCooldown <= 0 && !s.activeCombat && !s.activeEncounter && !s.activeDelve) {
      let dx = 0;
      let dy = 0;
      if (this.cursors?.up.isDown || this.wasd?.W.isDown) { dx -= 1; dy -= 1; }
      else if (this.cursors?.down.isDown || this.wasd?.S.isDown) { dx += 1; dy += 1; }
      else if (this.cursors?.left.isDown || this.wasd?.A.isDown) { dx -= 1; dy += 1; }
      else if (this.cursors?.right.isDown || this.wasd?.D.isDown) { dx += 1; dy -= 1; }

      if (dx !== 0 || dy !== 0) {
        const res = this.engine.moveToTile(s.player.x + dx, s.player.y + dy);
        if (res.moved) this.centerOnPlayer(true);
        this.keyCooldown = 170;
      }
    }

    const cam = this.cameras.main;
    if (
      Math.abs(cam.scrollX - this.lastCamCenter.x) > 44 ||
      Math.abs(cam.scrollY - this.lastCamCenter.y) > 44 ||
      cam.zoom !== this.lastCamCenter.zoom
    ) {
      this.refreshVisibleWorld(false);
    }
  }

  private syncPlayerAndNpcs(): void {
    const s = this.engine.state;
    if (!s || !this.playerSprite) return;

    const pTex = s.player.gender === 'female' ? 'sprite_player_female' : 'sprite_player_male';
    if (this.playerSprite.texture.key !== pTex) {
      this.playerSprite.setTexture(pTex);
    }
    const pIso = gridToIso(s.player.x, s.player.y);
    const prevIso = gridToIso(this.lastPlayerX, 0);
    if (s.player.x !== this.lastPlayerX) {
      this.playerSprite.setFlipX(pIso.x < prevIso.x);
      this.lastPlayerX = s.player.x;
    }
    if (!this.isWalking) {
      this.playerSprite.setPosition(pIso.x, pIso.y + 8);
    }
    this.playerSprite.setDepth(pIso.y + 32);

    for (const entry of this.npcPool.values()) {
      entry.marker.destroy();
    }
    this.npcPool.clear();

    for (const npc of s.npcs) {
      if (!npc.alive) continue;
      if (Math.hypot(npc.x - s.player.x, npc.y - s.player.y) > 10) continue;
      const tile = getOrGenerateTile(s, npc.x, npc.y);
      if (!tile.visible) continue;
      const iso = gridToIso(npc.x, npc.y);

      const npcTexKey =
        npc.alignment === 'demonic'
          ? 'sprite_npc_demonic'
          : npc.alignment === 'righteous'
            ? 'sprite_npc_righteous'
            : 'sprite_npc_wanderer';

      const sprite = this.add.image(0, 0, npcTexKey);
      sprite.setOrigin(0.5, 0.88);
      sprite.setScale(0.92);
      if ((npc.x + npc.y) % 2 === 0) sprite.setFlipX(true);

      const nameColor = npc.alignment === 'demonic' ? '#f0948a' : npc.alignment === 'righteous' ? '#85ebd0' : '#f7ead0';
      const tag = this.add.text(0, -68, npc.name.split(' ')[0] ?? npc.name, {
        fontFamily: 'Georgia, serif',
        fontSize: '10px',
        color: nameColor,
        backgroundColor: 'rgba(12,17,16,0.88)',
        padding: { x: 4, y: 1 },
      }).setOrigin(0.5, 1);

      const container = this.add.container(iso.x, iso.y + 8, [sprite, tag]);
      container.setDepth(iso.y + 30);
      this.npcPool.set(npc.id, { marker: container, npc });
    }
  }

  private pickPropForTile(gx: number, gy: number, seed: number, terrain: string, region: string): {
    key: string;
    ox: number;
    oy: number;
    scale: number;
    flip: boolean;
    sway: boolean;
  } | null {
    const h = Math.abs((gx * 73856093) ^ (gy * 19349663) ^ (seed * 83492791));
    const roll = h % 100;
    let key: string | null = null;

    if (terrain === 'forest') {
      if (roll < 62) key = region === 'bamboo_sea' || (h % 4 === 0) ? 'scenery_bamboo' : 'scenery_pine';
    } else if (terrain === 'mountain') {
      if (roll < 68) key = 'scenery_mountain';
    } else if (terrain === 'plains') {
      if (roll < 14) key = (h % 3 === 0) ? 'scenery_bamboo' : 'scenery_pine';
    } else if (terrain === 'ruins' || terrain === 'forbidden_zone') {
      if (roll < 42) key = 'scenery_ruin_pillar';
    } else if (terrain === 'spirit_vein') {
      if (roll < 85) key = 'scenery_spirit_lotus';
    }

    if (!key) return null;
    const ox = ((h >> 5) % 13) - 6;
    const oy = ((h >> 9) % 7) - 3;
    const scale = 0.68 + (((h >> 12) % 20) / 100);
    const flip = ((h >> 4) & 1) === 1;
    const sway = key === 'scenery_pine' || key === 'scenery_bamboo';
    return { key, ox, oy, scale, flip, sway };
  }

  private refreshVisibleWorld(force: boolean): void {
    const s: GameState | null = this.engine.state;
    if (!s) return;
    const cam = this.cameras.main;
    this.lastCamCenter = { x: cam.scrollX, y: cam.scrollY, zoom: cam.zoom };

    const view = cam.worldView;
    const pad = 128;
    const minX = view.x - pad;
    const maxX = view.x + view.width + pad;
    const minY = view.y - pad;
    const maxY = view.y + view.height + pad;

    const neededTiles = new Set<string>();
    const neededProps = new Set<string>();
    const neededPois = new Set<string>();
    const center = isoToGrid(view.centerX, view.centerY);
    const radius = Math.min(28, Math.max(15, Math.ceil((Math.max(view.width, view.height) / cam.zoom) / 36)));

    for (let gy = center.gy - radius; gy <= center.gy + radius; gy++) {
      for (let gx = center.gx - radius; gx <= center.gx + radius; gx++) {
        const iso = gridToIso(gx, gy);
        if (iso.x < minX || iso.x > maxX || iso.y < minY || iso.y > maxY) continue;
        const tile = getOrGenerateTile(s, gx, gy);

        const key = `${gx},${gy}`;
        neededTiles.add(key);
        const variant = (Math.abs(gx * 7 + gy * 13 + s.seed)) % 8;
        const texKey = `tile_${tile.terrain}_${variant}`;

        let img = this.tilePool.get(key);
        if (!img) {
          img = this.add.image(iso.x, iso.y, texKey);
          img.setOrigin(0.5, 0.44);
          this.tilePool.set(key, img);
        } else if (force) {
          img.setTexture(texKey);
        }
        img.setDepth(iso.y - 10);

        if (!tile.explored) {
          img.setTint(0x16201e);
          img.setAlpha(0.34);
        } else if (!tile.visible) {
          img.setTint(0x888e8a);
          img.setAlpha(0.86);
        } else {
          img.clearTint();
          img.setAlpha(1);
        }

        // Layered 2.5D Scenery Props on explored non-POI tiles (clear around player & POIs)
        const nearPlayer = Math.abs(gx - s.player.x) + Math.abs(gy - s.player.y) <= 1;
        const nearPoi = s.pois.some((p) => p.discovered && Math.abs(p.x - gx) <= 1 && Math.abs(p.y - gy) <= 1);
        if (tile.explored && !tile.poiId && !nearPlayer && !nearPoi) {
          const propSpec = this.pickPropForTile(gx, gy, s.seed, tile.terrain, tile.region);
          if (propSpec) {
            neededProps.add(key);
            let pEntry = this.propPool.get(key);
            if (!pEntry) {
              const pImg = this.add.image(iso.x + propSpec.ox, iso.y + 4 + propSpec.oy, propSpec.key);
              pImg.setOrigin(0.5, 0.86);
              pImg.setScale(propSpec.scale);
              pImg.setFlipX(propSpec.flip);
              pEntry = { img: pImg, baseRot: 0, phase: (gx * 0.7 + gy * 1.1), sway: propSpec.sway };
              this.propPool.set(key, pEntry);
            }
            pEntry.img.setDepth(iso.y + 22);
            if (tile.visible) {
              pEntry.img.clearTint();
              pEntry.img.setAlpha(1);
            } else {
              pEntry.img.setTint(0x888e8a);
              pEntry.img.setAlpha(0.65);
            }
          }
        }

        if (tile.poiId && tile.explored) {
          const poi: PoiNode | undefined = s.pois.find((p) => p.id === tile.poiId);
          if (poi) {
            neededPois.add(poi.id);
            let entry = this.poiPool.get(poi.id);
            if (!entry) {
              const sprite = this.add.image(iso.x, iso.y - 6, `poi_${poi.kind}`);
              sprite.setOrigin(0.5, 0.8);
              sprite.setDepth(iso.y + 44);
              const label = this.add.text(iso.x, iso.y - 54, poi.name, {
                fontFamily: 'Georgia, serif',
                fontSize: '11px',
                color: '#f5e8ca',
                backgroundColor: 'rgba(12, 17, 16, 0.88)',
                padding: { x: 5, y: 2 },
              });
              label.setOrigin(0.5, 1);
              label.setDepth(iso.y + 60);
              entry = { sprite, label, baseY: iso.y - 54 };
              this.poiPool.set(poi.id, entry);
            }
            const dim = tile.visible ? 1 : 0.72;
            entry.sprite.setAlpha(dim);
            entry.label.setAlpha(dim);
          }
        }
      }
    }

    for (const [k, img] of this.tilePool) {
      if (!neededTiles.has(k)) {
        img.destroy();
        this.tilePool.delete(k);
      }
    }
    for (const [k, pEntry] of this.propPool) {
      if (!neededProps.has(k)) {
        pEntry.img.destroy();
        this.propPool.delete(k);
      }
    }
    for (const [id, entry] of this.poiPool) {
      if (!neededPois.has(id)) {
        entry.sprite.destroy();
        entry.label.destroy();
        this.poiPool.delete(id);
      }
    }
  }
}
