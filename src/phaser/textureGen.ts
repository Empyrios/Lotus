import Phaser from 'phaser';
import type { PoiKind, TerrainType } from '../core/types';
import { TILE_H, TILE_W } from './isoMath';

interface Palette {
  topA: string;
  topB: string;
  stroke: string;
  left: string;
  right: string;
  detail: string;
  accent: string;
}

const TERRAIN_PALETTES: Record<TerrainType, Palette> = {
  plains: { topA: '#435c49', topB: '#334739', stroke: '#25352b', left: '#27362c', right: '#1e2a22', detail: '#5c7c5e', accent: '#9bb87e' },
  forest: { topA: '#2a473a', topB: '#1f362c', stroke: '#16261f', left: '#1a2b23', right: '#121f19', detail: '#3f6e53', accent: '#62a178' },
  mountain: { topA: '#616a70', topB: '#495057', stroke: '#343a40', left: '#373d42', right: '#262b2e', detail: '#8a98a1', accent: '#d6e1e8' },
  water: { topA: '#245063', topB: '#1a3b4a', stroke: '#152e3a', left: '#132a36', right: '#0e1f29', detail: '#549bb8', accent: '#90d4ed' },
  desert: { topA: '#855a40', topB: '#66432f', stroke: '#4c3122', left: '#523424', right: '#3d2519', detail: '#b37b50', accent: '#deb378' },
  swamp: { topA: '#324d43', topB: '#243832', stroke: '#1a2924', left: '#1d2d27', right: '#14201c', detail: '#578768', accent: '#83c48e' },
  spirit_vein: { topA: '#2b7365', topB: '#1f544a', stroke: '#5ce3b8', left: '#1a473e', right: '#13332d', detail: '#87f7d3', accent: '#d1fff0' },
  ruins: { topA: '#59554d', topB: '#403d37', stroke: '#2e2b27', left: '#33302b', right: '#24221e', detail: '#998e7a', accent: '#c9b897' },
  forbidden_zone: { topA: '#332640', topB: '#231a2e', stroke: '#7a58ab', left: '#1c1424', right: '#130d19', detail: '#9c73d4', accent: '#d2b3ff' },
  snow: { topA: '#839dab', topB: '#68808f', stroke: '#4c6270', left: '#4c606d', right: '#384852', detail: '#c9dfe8', accent: '#eef7fc' },
  volcanic: { topA: '#42302c', topB: '#2e211e', stroke: '#87412b', left: '#261b18', right: '#1a1210', detail: '#d95f36', accent: '#ffaa55' },
};

function drawIsoSlab(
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

  // Left cliff face with subtle strata line
  ctx.beginPath();
  ctx.moveTo(cx - hw, cy);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx, cy + hh + depth);
  ctx.lineTo(cx - hw, cy + depth);
  ctx.closePath();
  ctx.fillStyle = pal.left;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(cx - hw + 2, cy + depth * 0.52);
  ctx.lineTo(cx - 2, cy + hh + depth * 0.52);
  ctx.stroke();

  // Right cliff face
  ctx.beginPath();
  ctx.moveTo(cx + hw, cy);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx, cy + hh + depth);
  ctx.lineTo(cx + hw, cy + depth);
  ctx.closePath();
  ctx.fillStyle = pal.right;
  ctx.fill();

  // Top face gradient for atmospheric ink-wash lighting
  const grad = ctx.createLinearGradient(cx - hw, cy - hh, cx + hw, cy + hh);
  grad.addColorStop(0, pal.topA);
  grad.addColorStop(1, pal.topB);
  ctx.beginPath();
  ctx.moveTo(cx, cy - hh);
  ctx.lineTo(cx + hw, cy);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx - hw, cy);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = pal.stroke;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Crisp top highlight rim
  ctx.strokeStyle = 'rgba(255,248,230,0.08)';
  ctx.beginPath();
  ctx.moveTo(cx - hw + 2, cy);
  ctx.lineTo(cx, cy - hh + 1);
  ctx.lineTo(cx + hw - 2, cy);
  ctx.stroke();
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, baseCol: string, topCol: string): void {
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 2, 5.5, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Trunk
  ctx.fillStyle = '#3b2b20';
  ctx.fillRect(x - 1, y - 3, 2, 5);
  // Two-tier ink pine silhouette
  ctx.fillStyle = baseCol;
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 1);
  ctx.lineTo(x, y - h * 0.72);
  ctx.lineTo(x + 6, y - 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = topCol;
  ctx.beginPath();
  ctx.moveTo(x - 4.5, y - h * 0.42);
  ctx.lineTo(x, y - h);
  ctx.lineTo(x + 4.5, y - h * 0.42);
  ctx.closePath();
  ctx.fill();
}

/**
 * Generates atmospheric ink-and-jade procedural textures with 3 biome variants per terrain
 * and detailed 64×64 Xianxia architecture POIs.
 */
export function generateIsoTextures(scene: Phaser.Scene): void {
  const cx = TILE_W / 2;
  const cy = TILE_H / 2 + 16;

  for (const [terrain, pal] of Object.entries(TERRAIN_PALETTES) as [TerrainType, Palette][]) {
    for (let v = 0; v < 3; v++) {
      const key = `tile_${terrain}_${v}`;
      if (scene.textures.exists(key)) continue;
      const canvas = document.createElement('canvas');
      canvas.width = TILE_W;
      canvas.height = TILE_H + 34;
      const ctx = canvas.getContext('2d')!;
      const depth = terrain === 'water' ? 6 : terrain === 'mountain' ? 15 : 10;
      drawIsoSlab(ctx, cx, cy, TILE_W - 1, TILE_H - 1, depth, pal);

      if (terrain === 'forest') {
        if (v === 0) {
          drawTree(ctx, cx - 5, cy + 2, 16, pal.detail, pal.accent);
          drawTree(ctx, cx + 8, cy + 4, 13, '#2d5742', pal.detail);
        } else if (v === 1) {
          drawTree(ctx, cx + 1, cy + 1, 18, pal.detail, pal.accent);
          drawTree(ctx, cx - 10, cy + 5, 11, '#264a38', pal.detail);
        } else {
          drawTree(ctx, cx - 7, cy, 14, pal.detail, pal.accent);
          drawTree(ctx, cx + 6, cy - 2, 16, '#2d5742', pal.accent);
          drawTree(ctx, cx + 1, cy + 7, 12, pal.detail, pal.accent);
        }
      } else if (terrain === 'mountain') {
        const peakH = v === 1 ? 24 : v === 2 ? 20 : 18;
        ctx.fillStyle = pal.detail;
        ctx.beginPath();
        ctx.moveTo(cx - 15, cy + 3);
        ctx.lineTo(cx, cy - peakH);
        ctx.lineTo(cx + 15, cy + 3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath();
        ctx.moveTo(cx, cy - peakH);
        ctx.lineTo(cx + 15, cy + 3);
        ctx.lineTo(cx + 2, cy + 5);
        ctx.closePath();
        ctx.fill();
        // Snow cap highlight
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.moveTo(cx - 5.5, cy - peakH + 8);
        ctx.lineTo(cx, cy - peakH);
        ctx.lineTo(cx + 6, cy - peakH + 8);
        ctx.lineTo(cx + 1, cy - peakH + 5);
        ctx.closePath();
        ctx.fill();
      } else if (terrain === 'spirit_vein') {
        // Luminous jade pool + floating crystals
        const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 15);
        g.addColorStop(0, pal.accent);
        g.addColorStop(0.55, pal.detail);
        g.addColorStop(1, 'rgba(43,115,101,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 15, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Crystal spires
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.moveTo(cx - 3 + v * 2, cy + 1);
        ctx.lineTo(cx - 1 + v * 2, cy - 11);
        ctx.lineTo(cx + 2 + v * 2, cy + 1);
        ctx.closePath();
        ctx.fill();
      } else if (terrain === 'water') {
        ctx.strokeStyle = pal.detail;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - 12 + v * 2, cy - 2);
        ctx.quadraticCurveTo(cx - 4, cy - 4, cx + 4, cy - 2);
        ctx.moveTo(cx - 4, cy + 4);
        ctx.quadraticCurveTo(cx + 4, cy + 2, cx + 12, cy + 4);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (terrain === 'ruins') {
        ctx.fillStyle = pal.detail;
        ctx.fillRect(cx - 10 + v * 2, cy - 10, 4, 12);
        ctx.fillRect(cx + 4, cy - 6 - v, 4, 8 + v);
        ctx.fillStyle = pal.accent;
        ctx.fillRect(cx - 10 + v * 2, cy - 10, 4, 2);
      } else if (terrain === 'volcanic') {
        ctx.strokeStyle = pal.detail;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy - 2 + v);
        ctx.lineTo(cx - 1, cy + 3);
        ctx.lineTo(cx + 10, cy - 4 + v);
        ctx.stroke();
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.arc(cx - 1, cy + 3, v === 1 ? 2.2 : 1.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (terrain === 'forbidden_zone') {
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 8 + v, 4, 0.25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = pal.detail;
        ctx.globalAlpha = 0.35;
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (terrain === 'plains') {
        ctx.fillStyle = pal.detail;
        ctx.fillRect(cx - 9 + v * 3, cy - 2, 2, 3);
        ctx.fillRect(cx + 4 - v * 2, cy + 2, 2, 3);
        if (v === 2) {
          ctx.fillStyle = pal.accent;
          ctx.beginPath();
          ctx.arc(cx + 1, cy - 1, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (terrain === 'snow') {
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.ellipse(cx - 4 + v * 4, cy + 1, 6, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (terrain === 'desert') {
        ctx.strokeStyle = pal.accent;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cx - 11, cy - 1 + v);
        ctx.quadraticCurveTo(cx, cy - 4 + v, cx + 11, cy + 1 + v);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (terrain === 'swamp') {
        ctx.fillStyle = pal.accent;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.ellipse(cx - 3 + v * 3, cy + 1, 4.5, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      scene.textures.addCanvas(key, canvas);
    }
  }

  // Player cultivator avatar with crisp robes, flowing sash, and aura glow
  if (!scene.textures.exists('player_avatar')) {
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    // Soft outer halo
    const g = ctx.createRadialGradient(24, 48, 3, 24, 48, 17);
    g.addColorStop(0, 'rgba(92,227,184,0.45)');
    g.addColorStop(1, 'rgba(92,227,184,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(24, 49, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Jade rune ring
    ctx.strokeStyle = '#6cf2c6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(24, 49, 12, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Flowing ink/ivory cloak
    ctx.fillStyle = '#ece2cc';
    ctx.beginPath();
    ctx.moveTo(24, 21);
    ctx.lineTo(35, 48);
    ctx.lineTo(13, 48);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c9a45c';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Sash
    ctx.fillStyle = '#3b8c72';
    ctx.fillRect(19, 34, 10, 4);
    // Head
    ctx.fillStyle = '#f2dfc8';
    ctx.beginPath();
    ctx.arc(24, 16, 6.5, 0, Math.PI * 2);
    ctx.fill();
    // Topknot + gold pin
    ctx.fillStyle = '#1b1d20';
    ctx.beginPath();
    ctx.arc(24, 12, 5.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e3c478';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(15, 11);
    ctx.lineTo(33, 11);
    ctx.stroke();
    scene.textures.addCanvas('player_avatar', c);
  }

  // Detailed 64×64 POI Xianxia architectural markers
  const poiColors: Record<PoiKind, { wall: string; roof: string; glow: string }> = {
    village: { wall: '#d9c8a3', roof: '#8f5936', glow: '#f0b865' },
    city: { wall: '#e3d6b8', roof: '#b3893b', glow: '#ffdf85' },
    sect_hq: { wall: '#dcece6', roof: '#2d826b', glow: '#6cf2c6' },
    ruins: { wall: '#8f8678', roof: '#524d45', glow: '#b8a88d' },
    secret_realm: { wall: '#b8a0eb', roof: '#6c49b0', glow: '#d7b8ff' },
    spirit_vein: { wall: '#95f5d7', roof: '#2a9c7a', glow: '#b3ffe8' },
    auction_house: { wall: '#f2dc96', roof: '#b88b2a', glow: '#ffe794' },
    herb_grove: { wall: '#8cd481', roof: '#377333', glow: '#b1f0a5' },
    mine: { wall: '#a2aeb5', roof: '#4a5459', glow: '#d3dee6' },
    forbidden_altar: { wall: '#de6f64', roof: '#7d261e', glow: '#ff8a7a' },
    temple: { wall: '#d4c8ad', roof: '#5c4e3a', glow: '#f2cfa0' },
    dock: { wall: '#8fb5c9', roof: '#35596b', glow: '#a9dcf5' },
  };

  for (const [kind, col] of Object.entries(poiColors) as [PoiKind, { wall: string; roof: string; glow: string }][]) {
    const key = `poi_${kind}`;
    if (scene.textures.exists(key)) continue;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;

    // Ambient ground glow
    const g = ctx.createRadialGradient(32, 46, 3, 32, 46, 24);
    g.addColorStop(0, `${col.glow}55`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(32, 46, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    if (kind === 'secret_realm') {
      // Swirling spatial portal
      ctx.strokeStyle = col.glow;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(32, 34, 14, 18, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `${col.roof}aa`;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(32, 34, 8, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Base platform
      ctx.fillStyle = '#2d312e';
      ctx.fillRect(14, 46, 36, 6);
      // Lower pavilion
      ctx.fillStyle = col.wall;
      ctx.fillRect(18, 30, 28, 16);
      ctx.strokeStyle = '#1b1d1e';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(18, 30, 28, 16);
      // Glowing doorway
      ctx.fillStyle = col.glow;
      ctx.fillRect(28, 36, 8, 10);
      // First upturned roof
      ctx.fillStyle = col.roof;
      ctx.beginPath();
      ctx.moveTo(8, 32);
      ctx.quadraticCurveTo(32, 20, 56, 32);
      ctx.lineTo(48, 25);
      ctx.lineTo(32, 16);
      ctx.lineTo(16, 25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Upper tier for Sect HQ, City, Auction House, Temple
      if (kind === 'sect_hq' || kind === 'city' || kind === 'auction_house' || kind === 'temple') {
        ctx.fillStyle = col.wall;
        ctx.fillRect(23, 14, 18, 10);
        ctx.strokeRect(23, 14, 18, 10);
        ctx.fillStyle = col.roof;
        ctx.beginPath();
        ctx.moveTo(14, 16);
        ctx.quadraticCurveTo(32, 6, 50, 16);
        ctx.lineTo(32, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f2cf72';
        ctx.fillRect(31, 1, 2, 6);
      }
    }

    scene.textures.addCanvas(key, c);
  }
}
