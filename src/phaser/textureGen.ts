import Phaser from 'phaser';
import type { PoiKind, TerrainType } from '../core/types';
import { TILE_H, TILE_W } from './isoMath';

interface Palette {
  top: string;
  stroke: string;
  left: string;
  right: string;
  detail?: string;
}

const TERRAIN_PALETTES: Record<TerrainType, Palette> = {
  plains: { top: '#3c5244', stroke: '#2c3d33', left: '#2b3a30', right: '#222e26', detail: '#506d58' },
  forest: { top: '#284237', stroke: '#1b2e26', left: '#1d3027', right: '#15241d', detail: '#3b644e' },
  mountain: { top: '#586066', stroke: '#3c4348', left: '#3c4247', right: '#2a2f33', detail: '#86949c' },
  water: { top: '#224758', stroke: '#193543', left: '#16303d', right: '#10242e', detail: '#4a859e' },
  desert: { top: '#78513c', stroke: '#5c3c2b', left: '#5b3b29', right: '#452b1e', detail: '#a66d4a' },
  swamp: { top: '#2f453e', stroke: '#21332e', left: '#21322c', right: '#17241f', detail: '#527862' },
  spirit_vein: { top: '#2c665c', stroke: '#4ec4a2', left: '#1e4a42', right: '#153630', detail: '#8df0cf' },
  ruins: { top: '#4d4a46', stroke: '#383430', left: '#36332f', right: '#262420', detail: '#8a8272' },
  forbidden_zone: { top: '#2e2438', stroke: '#6c4f96', left: '#1f1727', right: '#150f1c', detail: '#9b74cf' },
  snow: { top: '#778f9c', stroke: '#566d7a', left: '#536875', right: '#3f515c', detail: '#bdd3de' },
  volcanic: { top: '#3c2c29', stroke: '#7a3c28', left: '#2b1e1c', right: '#1e1412', detail: '#cf5a32' },
};

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  depth: number,
  pal: Palette,
): void {
  const hw = w / 2;
  const hh = h / 2;

  // Left slab face
  ctx.beginPath();
  ctx.moveTo(cx - hw, cy);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx, cy + hh + depth);
  ctx.lineTo(cx - hw, cy + depth);
  ctx.closePath();
  ctx.fillStyle = pal.left;
  ctx.fill();

  // Right slab face
  ctx.beginPath();
  ctx.moveTo(cx + hw, cy);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx, cy + hh + depth);
  ctx.lineTo(cx + hw, cy + depth);
  ctx.closePath();
  ctx.fillStyle = pal.right;
  ctx.fill();

  // Top face
  ctx.beginPath();
  ctx.moveTo(cx, cy - hh);
  ctx.lineTo(cx + hw, cy);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx - hw, cy);
  ctx.closePath();
  ctx.fillStyle = pal.top;
  ctx.fill();
  ctx.strokeStyle = pal.stroke;
  ctx.lineWidth = 1;
  ctx.stroke();
}

/**
 * Generates atmospheric ink-and-jade procedural textures at boot.
 * Zero external image dependencies or license risks.
 */
export function generateIsoTextures(scene: Phaser.Scene): void {
  const cx = TILE_W / 2;
  const cy = TILE_H / 2 + 12;

  for (const [terrain, pal] of Object.entries(TERRAIN_PALETTES) as [TerrainType, Palette][]) {
    const key = `tile_${terrain}`;
    if (scene.textures.exists(key)) continue;
    const canvas = document.createElement('canvas');
    canvas.width = TILE_W;
    canvas.height = TILE_H + 28;
    const ctx = canvas.getContext('2d')!;
    const depth = terrain === 'water' ? 5 : terrain === 'mountain' ? 14 : 9;
    drawDiamond(ctx, cx, cy, TILE_W - 1, TILE_H - 1, depth, pal);

    // Subtle organic ink brushwork detail
    if (terrain === 'forest') {
      ctx.fillStyle = pal.detail!;
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy + 2);
      ctx.lineTo(cx, cy - 13);
      ctx.lineTo(cx + 6, cy + 2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + 8, cy + 5);
      ctx.lineTo(cx + 13, cy - 7);
      ctx.lineTo(cx + 18, cy + 5);
      ctx.closePath();
      ctx.fill();
    } else if (terrain === 'mountain') {
      ctx.fillStyle = pal.detail!;
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy + 2);
      ctx.lineTo(cx, cy - 20);
      ctx.lineTo(cx + 14, cy + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c8d6dd';
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy - 13);
      ctx.lineTo(cx, cy - 20);
      ctx.lineTo(cx + 5, cy - 13);
      ctx.closePath();
      ctx.fill();
    } else if (terrain === 'spirit_vein') {
      ctx.fillStyle = '#7bf5cf';
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (terrain === 'water') {
      ctx.strokeStyle = pal.detail!;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 2);
      ctx.lineTo(cx - 2, cy - 2);
      ctx.moveTo(cx + 2, cy + 3);
      ctx.lineTo(cx + 12, cy + 3);
      ctx.stroke();
    } else if (terrain === 'ruins') {
      ctx.fillStyle = pal.detail!;
      ctx.fillRect(cx - 9, cy - 7, 4, 9);
      ctx.fillRect(cx + 4, cy - 5, 4, 7);
    } else if (terrain === 'forbidden_zone' || terrain === 'volcanic') {
      ctx.strokeStyle = pal.detail!;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy - 2);
      ctx.lineTo(cx + 1, cy + 3);
      ctx.lineTo(cx + 9, cy - 4);
      ctx.stroke();
    } else if (terrain === 'plains' || terrain === 'snow') {
      ctx.fillStyle = pal.detail!;
      ctx.fillRect(cx - 8, cy - 1, 2, 2);
      ctx.fillRect(cx + 5, cy + 2, 2, 2);
    }

    scene.textures.addCanvas(key, canvas);
  }

  // Player cultivator marker (ink robes + jade halo)
  if (!scene.textures.exists('player_avatar')) {
    const c = document.createElement('canvas');
    c.width = 40;
    c.height = 56;
    const ctx = c.getContext('2d')!;
    // Jade ground ring
    ctx.strokeStyle = '#57d6a8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(20, 44, 12, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Cloak
    ctx.fillStyle = '#e8dec8';
    ctx.beginPath();
    ctx.moveTo(20, 18);
    ctx.lineTo(31, 43);
    ctx.lineTo(9, 43);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c7a45a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Head
    ctx.fillStyle = '#f2e6d0';
    ctx.beginPath();
    ctx.arc(20, 14, 6, 0, Math.PI * 2);
    ctx.fill();
    // Topknot / Hairpin
    ctx.fillStyle = '#1b1d1e';
    ctx.beginPath();
    ctx.arc(20, 11, 5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c7a45a';
    ctx.beginPath();
    ctx.moveTo(13, 10);
    ctx.lineTo(27, 10);
    ctx.stroke();
    scene.textures.addCanvas('player_avatar', c);
  }

  // POI icon markers
  const poiColors: Record<PoiKind, { fill: string; roof: string }> = {
    village: { fill: '#d6c49e', roof: '#8f5a38' },
    city: { fill: '#e0d3b6', roof: '#b3893b' },
    sect_hq: { fill: '#dcece6', roof: '#378f76' },
    ruins: { fill: '#8a8275', roof: '#575249' },
    secret_realm: { fill: '#b399e6', roof: '#6f4eb3' },
    spirit_vein: { fill: '#8cf0d2', roof: '#2e9e7c' },
    auction_house: { fill: '#f0d88b', roof: '#b88c2c' },
    herb_grove: { fill: '#83c979', roof: '#3c7a38' },
    mine: { fill: '#9ca8b0', roof: '#4e585e' },
    forbidden_altar: { fill: '#db6e63', roof: '#7d2820' },
    temple: { fill: '#cfc3a7', roof: '#61533f' },
    dock: { fill: '#8ab1c4', roof: '#395d6e' },
  };

  for (const [kind, col] of Object.entries(poiColors)) {
    const key = `poi_${kind}`;
    if (scene.textures.exists(key)) continue;
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 48;
    const ctx = c.getContext('2d')!;
    // Base glow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(24, 38, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Pavilion body
    ctx.fillStyle = col.fill;
    ctx.fillRect(14, 24, 20, 14);
    ctx.strokeStyle = '#1b1d1e';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(14, 24, 20, 14);
    // Upturned Xianxia roof
    ctx.fillStyle = col.roof;
    ctx.beginPath();
    ctx.moveTo(6, 25);
    ctx.quadraticCurveTo(24, 14, 42, 25);
    ctx.lineTo(35, 19);
    ctx.lineTo(24, 10);
    ctx.lineTo(13, 19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Spire
    ctx.fillStyle = '#e5c878';
    ctx.fillRect(23, 6, 2, 6);
    scene.textures.addCanvas(key, c);
  }
}
