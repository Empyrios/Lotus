import Phaser from 'phaser';
import type { GameEngine } from '../core/gameState';
import type { GameState, WeatherType } from '../core/types';
import { getTile } from '../systems/worldGen';
import { gridToIso, isoToGrid, TILE_H } from './isoMath';
import { generateIsoTextures } from './textureGen';

interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

export class WorldScene extends Phaser.Scene {
  private engine: GameEngine;
  private tilePool = new Map<string, Phaser.GameObjects.Image>();
  private poiPool = new Map<string, { sprite: Phaser.GameObjects.Image; label: Phaser.GameObjects.Text }>();
  private npcMarkers: Phaser.GameObjects.Arc[] = [];
  private playerSprite: Phaser.GameObjects.Image | null = null;
  private hoverDiamond: Phaser.GameObjects.Graphics | null = null;
  private weatherGfx: Phaser.GameObjects.Graphics | null = null;
  private weatherParticles: WeatherParticle[] = [];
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
  private unsubscribeState?: () => void;
  private lastCamCenter = { x: NaN, y: NaN, zoom: NaN };

  constructor(engine: GameEngine) {
    super('WorldScene');
    this.engine = engine;
  }

  create(): void {
    generateIsoTextures(this);
    this.cameras.main.setBackgroundColor('#0f1413');
    this.cameras.main.setZoom(1.0);
    this.input.addPointer(1); // Enable 2-finger pinch zoom on mobile

    this.hoverDiamond = this.add.graphics();
    this.hoverDiamond.setDepth(100000);

    this.weatherGfx = this.add.graphics();
    this.weatherGfx.setScrollFactor(0);
    this.weatherGfx.setDepth(200000);

    for (let i = 0; i < 42; i++) {
      this.weatherParticles.push({
        x: Math.random() * 1400,
        y: Math.random() * 900,
        vx: -25 + Math.random() * 50,
        vy: 30 + Math.random() * 80,
        size: 1.5 + Math.random() * 2,
        alpha: 0.25 + Math.random() * 0.45,
      });
    }

    this.playerSprite = this.add.image(0, 0, 'player_avatar');
    this.playerSprite.setOrigin(0.5, 0.8);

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
          const ratio = d / this.pinchDist;
          this.cameras.main.setZoom(Phaser.Math.Clamp(this.cameras.main.zoom * ratio, 0.5, 1.9));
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
      if (gx >= 0 && gy >= 0 && gx < state.mapWidth && gy < state.mapHeight) {
        const res = this.engine.moveToTile(gx, gy);
        if (res.moved) {
          this.centerOnPlayer(true);
        }
      }
    });

    this.input.on(
      'wheel',
      (_p: Phaser.Input.Pointer, _o: unknown[], _dx: number, dy: number) => {
        const cam = this.cameras.main;
        cam.setZoom(Phaser.Math.Clamp(cam.zoom - dy * 0.001, 0.5, 1.9));
        this.refreshVisibleWorld(true);
      },
    );

    this.unsubscribeState = this.engine.events.on('state:changed', () => {
      this.syncPlayerAndNpcs();
      this.refreshVisibleWorld(true);
    });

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
      this.unsubscribeState?.();
      this.scale.off('resize', onResize);
    });
  }

  centerOnPlayer(smooth = false): void {
    const s = this.engine.state;
    if (!s) return;
    const pos = gridToIso(s.player.x, s.player.y);
    this.cameras.main.setSize(this.scale.width, this.scale.height);
    if (smooth) {
      this.cameras.main.pan(pos.x, pos.y, 240, 'Sine.easeOut', true);
    } else {
      this.cameras.main.centerOn(pos.x, pos.y);
    }
    this.syncPlayerAndNpcs();
    this.refreshVisibleWorld(true);
  }

  private updateHover(pointer: Phaser.Input.Pointer): void {
    const s = this.engine.state;
    if (!s || !this.hoverDiamond) return;
    const wp = pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    const { gx, gy } = isoToGrid(wp.x, wp.y);
    this.hoverDiamond.clear();
    if (gx < 0 || gy < 0 || gx >= s.mapWidth || gy >= s.mapHeight) return;
    const iso = gridToIso(gx, gy);
    this.hoverDiamond.lineStyle(2, 0xe3c478, 0.9);
    this.hoverDiamond.fillStyle(0xc9a45c, 0.14);
    this.hoverDiamond.beginPath();
    this.hoverDiamond.moveTo(iso.x, iso.y - TILE_H / 2);
    this.hoverDiamond.lineTo(iso.x + 32, iso.y);
    this.hoverDiamond.lineTo(iso.x, iso.y + TILE_H / 2);
    this.hoverDiamond.lineTo(iso.x - 32, iso.y);
    this.hoverDiamond.closePath();
    this.hoverDiamond.fillPath();
    this.hoverDiamond.strokePath();
  }

  private updateWeatherParticles(dtSec: number, weather: WeatherType): void {
    if (!this.weatherGfx) return;
    this.weatherGfx.clear();
    if (weather === 'clear' || weather === 'mist') return;

    const w = this.scale.width || 800;
    const h = this.scale.height || 600;
    const color =
      weather === 'qi_bloom'
        ? 0x6cf2c6
        : weather === 'ash'
          ? 0xd97343
          : weather === 'blizzard'
            ? 0xe1f1f7
            : weather === 'crimson_moon'
              ? 0xd9584e
              : 0x8ac4db;

    for (const p of this.weatherParticles) {
      if (weather === 'rain' || weather === 'storm') {
        p.x -= 40 * dtSec;
        p.y += 280 * dtSec;
      } else if (weather === 'qi_bloom') {
        p.x += Math.sin(this.animTime * 1.5 + p.size) * 18 * dtSec;
        p.y -= 28 * dtSec;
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

      this.weatherGfx.fillStyle(color, p.alpha);
      if (weather === 'rain' || weather === 'storm') {
        this.weatherGfx.fillRect(p.x, p.y, 1.3, 10);
      } else {
        this.weatherGfx.fillCircle(p.x, p.y, p.size);
      }
    }
  }

  override update(_time: number, delta: number): void {
    const s = this.engine.state;
    if (!s) return;
    const dtSec = Math.min(0.05, delta / 1000);
    this.animTime += dtSec;

    // Gentle floating breath on player sprite
    if (this.playerSprite) {
      const pIso = gridToIso(s.player.x, s.player.y);
      this.playerSprite.setY(pIso.y + 4 + Math.sin(this.animTime * 2.8) * 1.8);
    }

    this.updateWeatherParticles(dtSec, s.weather[s.player.region]);

    this.keyCooldown = Math.max(0, this.keyCooldown - delta);
    if (this.keyCooldown <= 0 && !s.activeCombat && !s.activeEncounter && !s.activeDelve) {
      let dx = 0;
      let dy = 0;
      if (this.cursors?.up.isDown || this.wasd?.W.isDown) { dx -= 1; dy -= 1; }
      else if (this.cursors?.down.isDown || this.wasd?.S.isDown) { dx += 1; dy += 1; }
      else if (this.cursors?.left.isDown || this.wasd?.A.isDown) { dx -= 1; dy += 1; }
      else if (this.cursors?.right.isDown || this.wasd?.D.isDown) { dx += 1; dy -= 1; }

      if (dx !== 0 || dy !== 0) {
        const res = this.engine.moveToTile(
          Phaser.Math.Clamp(s.player.x + dx, 0, s.mapWidth - 1),
          Phaser.Math.Clamp(s.player.y + dy, 0, s.mapHeight - 1),
        );
        if (res.moved) this.centerOnPlayer(true);
        this.keyCooldown = 175;
      }
    }

    const cam = this.cameras.main;
    if (
      Math.abs(cam.scrollX - this.lastCamCenter.x) > 48 ||
      Math.abs(cam.scrollY - this.lastCamCenter.y) > 48 ||
      cam.zoom !== this.lastCamCenter.zoom
    ) {
      this.refreshVisibleWorld(false);
    }
  }

  private syncPlayerAndNpcs(): void {
    const s = this.engine.state;
    if (!s || !this.playerSprite) return;
    const pIso = gridToIso(s.player.x, s.player.y);
    this.playerSprite.setPosition(pIso.x, pIso.y + 4);
    this.playerSprite.setDepth(pIso.y + 1000);

    for (const m of this.npcMarkers) m.destroy();
    this.npcMarkers = [];

    for (const npc of s.npcs) {
      if (!npc.alive) continue;
      const tile = getTile(s.tiles, npc.x, npc.y, s.mapWidth, s.mapHeight);
      if (!tile || !tile.visible) continue;
      const iso = gridToIso(npc.x, npc.y);
      const color = npc.alignment === 'demonic' ? 0xc94c3c : npc.alignment === 'righteous' ? 0x56c79a : 0xd9b35b;
      const dot = this.add.circle(iso.x + 12, iso.y - 6, 4.8, color, 0.95);
      dot.setStrokeStyle(1.3, 0x121716);
      dot.setDepth(iso.y + 980);
      this.npcMarkers.push(dot);
    }
  }

  private refreshVisibleWorld(force: boolean): void {
    const s: GameState | null = this.engine.state;
    if (!s) return;
    const cam = this.cameras.main;
    this.lastCamCenter = { x: cam.scrollX, y: cam.scrollY, zoom: cam.zoom };

    const view = cam.worldView;
    const pad = 120;
    const minX = view.x - pad;
    const maxX = view.x + view.width + pad;
    const minY = view.y - pad;
    const maxY = view.y + view.height + pad;

    const neededTiles = new Set<string>();
    const neededPois = new Set<string>();

    const center = isoToGrid(view.centerX, view.centerY);
    const radius = Math.min(34, Math.max(16, Math.ceil((Math.max(view.width, view.height) / cam.zoom) / 36)));

    for (let gy = Math.max(0, center.gy - radius); gy <= Math.min(s.mapHeight - 1, center.gy + radius); gy++) {
      for (let gx = Math.max(0, center.gx - radius); gx <= Math.min(s.mapWidth - 1, center.gx + radius); gx++) {
        const iso = gridToIso(gx, gy);
        if (iso.x < minX || iso.x > maxX || iso.y < minY || iso.y > maxY) continue;
        const tile = getTile(s.tiles, gx, gy, s.mapWidth, s.mapHeight);
        if (!tile) continue;

        const key = `${gx},${gy}`;
        neededTiles.add(key);
        const variant = (gx * 7 + gy * 13 + s.seed) & 3;
        const texKey = `tile_${tile.terrain}_${variant % 3}`;

        let img = this.tilePool.get(key);
        if (!img) {
          img = this.add.image(iso.x, iso.y, texKey);
          img.setOrigin(0.5, 0.48);
          this.tilePool.set(key, img);
        } else if (force) {
          img.setTexture(texKey);
        }
        img.setDepth(iso.y);

        if (!tile.explored) {
          img.setTint(0x131817);
          img.setAlpha(0.5);
        } else if (!tile.visible) {
          img.setTint(0x7c807c);
          img.setAlpha(0.86);
        } else {
          img.clearTint();
          img.setAlpha(1);
        }

        if (tile.poiId && tile.explored) {
          const poi = s.pois.find((p) => p.id === tile.poiId);
          if (poi) {
            neededPois.add(poi.id);
            let entry = this.poiPool.get(poi.id);
            if (!entry) {
              const sprite = this.add.image(iso.x, iso.y - 12, `poi_${poi.kind}`);
              sprite.setOrigin(0.5, 0.72);
              sprite.setDepth(iso.y + 50);
              const label = this.add.text(iso.x, iso.y - 44, poi.name, {
                fontFamily: 'Georgia, serif',
                fontSize: '11px',
                color: '#f0e4c8',
                backgroundColor: 'rgba(14, 19, 18, 0.84)',
                padding: { x: 5, y: 2 },
              });
              label.setOrigin(0.5, 1);
              label.setDepth(iso.y + 60);
              entry = { sprite, label };
              this.poiPool.set(poi.id, entry);
            }
            const dim = tile.visible ? 1 : 0.65;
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
    for (const [id, entry] of this.poiPool) {
      if (!neededPois.has(id)) {
        entry.sprite.destroy();
        entry.label.destroy();
        this.poiPool.delete(id);
      }
    }
  }
}
