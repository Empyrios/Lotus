import Phaser from 'phaser';
import type { PoiKind, TerrainType } from '../core/types';
import { TILE_H, TILE_W } from './isoMath';

export const TERRAIN_ASSETS: readonly string[] = [
  'plains',
  'forest',
  'mountain',
  'water',
  'snow',
  'spirit_vein',
  'ruins',
  'volcanic',
  'forbidden',
];

export const POI_ASSETS: readonly string[] = [
  'sect',
  'city',
  'village',
  'ruins',
  'realm',
];

/** Preload all Nano Banana 2.5D sumi-e ink-pixel art PNGs. */
export function preloadNanoBananaAssets(scene: Phaser.Scene): void {
  for (const t of TERRAIN_ASSETS) {
    scene.load.image(`nb_terrain_${t}`, `./assets/sprites/terrain_${t}.png`);
  }
  for (const p of POI_ASSETS) {
    scene.load.image(`nb_poi_${p}`, `./assets/sprites/poi_${p}.png`);
  }
}

interface IsoTileStyle {
  sourceKey: string;
  leftCliff: string;
  rightCliff: string;
  rimStroke: string;
  depth: number;
  tintOverlay?: string;
}

const TILE_STYLES: Record<TerrainType, IsoTileStyle> = {
  plains: { sourceKey: 'nb_terrain_plains', leftCliff: '#2d3b2b', rightCliff: '#1e281d', rimStroke: 'rgba(180,200,150,0.22)', depth: 11 },
  forest: { sourceKey: 'nb_terrain_forest', leftCliff: '#1c2b22', rightCliff: '#131d17', rimStroke: 'rgba(120,185,145,0.2)', depth: 12 },
  mountain: { sourceKey: 'nb_terrain_mountain', leftCliff: '#3a4045', rightCliff: '#272b2e', rimStroke: 'rgba(200,215,225,0.26)', depth: 18 },
  water: { sourceKey: 'nb_terrain_water', leftCliff: '#142f3b', rightCliff: '#0e2029', rimStroke: 'rgba(120,210,225,0.22)', depth: 6 },
  desert: { sourceKey: 'nb_terrain_volcanic', leftCliff: '#523424', rightCliff: '#3b2418', rimStroke: 'rgba(220,150,105,0.24)', depth: 11, tintOverlay: 'rgba(186,104,52,0.52)' },
  swamp: { sourceKey: 'nb_terrain_water', leftCliff: '#1b2c25', rightCliff: '#121f19', rimStroke: 'rgba(125,190,130,0.2)', depth: 7, tintOverlay: 'rgba(65,105,58,0.52)' },
  spirit_vein: { sourceKey: 'nb_terrain_spirit_vein', leftCliff: '#17453c', rightCliff: '#103029', rimStroke: 'rgba(110,245,205,0.55)', depth: 12 },
  ruins: { sourceKey: 'nb_terrain_ruins', leftCliff: '#35322d', rightCliff: '#24221f', rimStroke: 'rgba(190,180,155,0.25)', depth: 13 },
  forbidden_zone: { sourceKey: 'nb_terrain_forbidden', leftCliff: '#1d1429', rightCliff: '#120d1a', rimStroke: 'rgba(170,120,235,0.45)', depth: 14 },
  snow: { sourceKey: 'nb_terrain_snow', leftCliff: '#4d606d', rightCliff: '#374650', rimStroke: 'rgba(230,245,255,0.38)', depth: 12 },
  volcanic: { sourceKey: 'nb_terrain_volcanic', leftCliff: '#2b1c19', rightCliff: '#1c1210', rimStroke: 'rgba(235,105,55,0.38)', depth: 14 },
};

/**
 * Slices genuine Nano Banana painted sumi-e textures into crisp 2.5D beveled isometric diamond tiles
 * using 16 smooth macro-patch offsets (4×4 grid) so terrain flows organically like a painted scroll
 * rather than repeating a tight checkerboard pattern!
 */
export function buildIsoTexturesFromNanoBanana(scene: Phaser.Scene): void {
  const cx = TILE_W / 2;
  const cy = TILE_H / 2 + 12;
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;

  for (const [terrain, style] of Object.entries(TILE_STYLES) as [TerrainType, IsoTileStyle][]) {
    const tex = scene.textures.get(style.sourceKey);
    const srcImg = tex?.getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;

    for (let v = 0; v < 4; v++) {
      const outKey = `tile_${terrain}_${v}`;
      if (scene.textures.exists(outKey)) continue;
      const canvas = document.createElement('canvas');
      canvas.width = TILE_W;
      canvas.height = TILE_H + 28;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = true;

      // Left beveled 2.5D ink cliff face
      ctx.beginPath();
      ctx.moveTo(cx - hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx, cy + hh + style.depth);
      ctx.lineTo(cx - hw, cy + style.depth);
      ctx.closePath();
      ctx.fillStyle = style.leftCliff;
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.34)';
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // Right beveled cliff face
      ctx.beginPath();
      ctx.moveTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx, cy + hh + style.depth);
      ctx.lineTo(cx + hw, cy + style.depth);
      ctx.closePath();
      ctx.fillStyle = style.rightCliff;
      ctx.fill();
      ctx.stroke();

      // Clip exact 2:1 isometric diamond and stamp FULL rotated/shifted Nano Banana painted patch
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh);
      ctx.lineTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx - hw, cy);
      ctx.closePath();
      ctx.clip();

      if (srcImg) {
        // Flip & offset quadrants cleanly for natural non-repeating foliage/stone/water flow
        if (v === 1 || v === 3) {
          ctx.translate(TILE_W, 0);
          ctx.scale(-1, 1);
        }
        const ox = (v % 2) * 96;
        const oy = Math.floor(v / 2) * 96;
        ctx.drawImage(srcImg, ox, oy, 160, 160, cx - hw, cy - hh, TILE_W, TILE_H);
        if (style.tintOverlay) {
          ctx.fillStyle = style.tintOverlay;
          ctx.fillRect(cx - hw, cy - hh, TILE_W, TILE_H);
        }
        // Soft atmospheric sumi-e tint so tiles harmonize seamlessly without harsh edges
        ctx.fillStyle = 'rgba(14,22,19,0.14)';
        ctx.fillRect(cx - hw, cy - hh, TILE_W, TILE_H);
      } else {
        ctx.fillStyle = style.leftCliff;
        ctx.fillRect(cx - hw, cy - hh, TILE_W, TILE_H);
      }
      ctx.restore();

      // Very delicate rim blending neighbors together
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh);
      ctx.lineTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx - hw, cy);
      ctx.closePath();
      ctx.strokeStyle = style.rimStroke;
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = 0.7;
      ctx.stroke();
      ctx.globalAlpha = 1;

      scene.textures.addCanvas(outKey, canvas);
    }
  }

  // Map every PoiKind onto one of the pre-keyed Nano Banana architectural PNGs (plus subtle tint for variants)
  const poiMapping: Record<PoiKind, { src: string; tint?: string }> = {
    sect_hq: { src: 'nb_poi_sect' },
    temple: { src: 'nb_poi_sect', tint: 'rgba(180,155,115,0.22)' },
    city: { src: 'nb_poi_city' },
    auction_house: { src: 'nb_poi_city', tint: 'rgba(235,190,85,0.28)' },
    dock: { src: 'nb_poi_village', tint: 'rgba(90,155,180,0.25)' },
    village: { src: 'nb_poi_village' },
    herb_grove: { src: 'nb_poi_village', tint: 'rgba(85,190,115,0.25)' },
    mine: { src: 'nb_poi_ruins', tint: 'rgba(120,140,160,0.25)' },
    ruins: { src: 'nb_poi_ruins' },
    forbidden_altar: { src: 'nb_poi_ruins', tint: 'rgba(215,55,48,0.42)' },
    secret_realm: { src: 'nb_poi_realm' },
    spirit_vein: { src: 'nb_poi_realm', tint: 'rgba(80,245,190,0.36)' },
  };

  for (const [kind, m] of Object.entries(poiMapping) as [PoiKind, { src: string; tint?: string }][]) {
    const outKey = `poi_${kind}`;
    if (scene.textures.exists(outKey)) continue;
    const srcImg = scene.textures.get(m.src)?.getSourceImage() as HTMLImageElement | undefined;
    const canvas = document.createElement('canvas');
    canvas.width = 78;
    canvas.height = 78;
    const ctx = canvas.getContext('2d')!;
    // Ground contact shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(39, 64, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    if (srcImg) {
      ctx.drawImage(srcImg, 3, 0, 72, 72);
      if (m.tint) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = m.tint;
        ctx.fillRect(0, 0, 78, 78);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    scene.textures.addCanvas(outKey, canvas);
  }

  // Player & NPC high-contrast crisp pixel-art ink markers (used until portrait sprites slot in)
  if (!scene.textures.exists('player_avatar')) {
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 68;
    const ctx = c.getContext('2d')!;
    // Glowing jade-gold Dao ring
    const g = ctx.createRadialGradient(24, 54, 2, 24, 54, 18);
    g.addColorStop(0, 'rgba(92,240,192,0.6)');
    g.addColorStop(1, 'rgba(92,240,192,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(24, 55, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#75ffd2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(24, 55, 11, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Sword strapped diagonally across back
    ctx.strokeStyle = '#d9e8f0';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(11, 14);
    ctx.lineTo(35, 42);
    ctx.stroke();
    ctx.strokeStyle = '#c9a45c';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(14, 20);
    ctx.lineTo(19, 15);
    ctx.stroke();
    // Ink-trimmed Daoist robes
    ctx.fillStyle = '#e8dec6';
    ctx.beginPath();
    ctx.moveTo(24, 22);
    ctx.lineTo(35, 52);
    ctx.lineTo(13, 52);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1c2422';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#2d6e5c';
    ctx.beginPath();
    ctx.moveTo(24, 22);
    ctx.lineTo(32, 52);
    ctx.lineTo(25, 52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c9a45c';
    ctx.fillRect(18, 37, 12, 3.5);
    // Head + flowing ink hair
    ctx.fillStyle = '#1b1d20';
    ctx.beginPath();
    ctx.moveTo(17, 18);
    ctx.lineTo(15, 34);
    ctx.lineTo(33, 34);
    ctx.lineTo(31, 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2dfc8';
    ctx.beginPath();
    ctx.arc(24, 17, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b1d20';
    ctx.beginPath();
    ctx.arc(24, 12.5, 5.2, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8c468';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(16, 11.5);
    ctx.lineTo(32, 11.5);
    ctx.stroke();
    scene.textures.addCanvas('player_avatar', c);
  }
}
