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

export const CHAR_ASSETS: readonly string[] = [
  'player_male',
  'player_female',
  'npc_righteous',
  'npc_demonic',
  'npc_wanderer',
];

/** Preload all painted gongbi / sumi-e terrain, POI, and character PNGs. */
export function preloadNanoBananaAssets(scene: Phaser.Scene): void {
  for (const t of TERRAIN_ASSETS) {
    scene.load.image(`nb_terrain_${t}`, `./assets/sprites/terrain_${t}.png`);
  }
  for (const p of POI_ASSETS) {
    scene.load.image(`nb_poi_${p}`, `./assets/sprites/poi_${p}.png`);
  }
  for (const c of CHAR_ASSETS) {
    scene.load.image(`nb_char_${c}`, `./assets/sprites/char_${c}.png`);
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

function drawSoftShadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, alpha = 0.42): void {
  const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, rx);
  g.addColorStop(0, `rgba(6, 10, 9, ${alpha})`);
  g.addColorStop(1, 'rgba(6, 10, 9, 0)');
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

function buildGroundedCharacter(
  scene: Phaser.Scene,
  srcKey: string,
  outKey: string,
  ringColor: string,
  ringGlow: string,
): void {
  if (scene.textures.exists(outKey)) return;
  const w = 64;
  const h = 84;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;

  drawSoftShadow(ctx, 32, 74, 21, 8, 0.48);

  const glow = ctx.createRadialGradient(32, 74, 2, 32, 74, 22);
  glow.addColorStop(0, ringGlow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(32, 74, 21, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.78;
  ctx.beginPath();
  ctx.ellipse(32, 74, 14, 5.2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const srcImg = scene.textures.get(srcKey)?.getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;
  if (srcImg) {
    ctx.drawImage(srcImg, 2, 2, 60, 75);
  }
  scene.textures.addCanvas(outKey, canvas);
}

function buildSceneryProps(scene: Phaser.Scene): void {
  // Deterministic micro-random helper for painterly ink brushstrokes
  const hash = (n: number) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  };

  // 1) Gnarled Chinese cliff pine (organic ink-stippled foliage tufts, never flat ovals)
  if (!scene.textures.exists('scenery_pine')) {
    const c = document.createElement('canvas');
    c.width = 88; c.height = 96;
    const ctx = c.getContext('2d')!;
    drawSoftShadow(ctx, 44, 83, 22, 8, 0.34);

    // Gnarled textured trunk with bark shadow + warm ochre ridge
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1b1815';
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(43, 83);
    ctx.bezierCurveTo(36, 68, 49, 58, 44, 42);
    ctx.bezierCurveTo(42, 34, 49, 28, 42, 22);
    ctx.stroke();

    ctx.strokeStyle = '#5c4b3b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(42, 82);
    ctx.bezierCurveTo(35, 67, 48, 58, 43, 42);
    ctx.bezierCurveTo(41, 34, 48, 28, 41, 22);
    ctx.stroke();

    // Organic crooked branches
    const branches = [
      [42, 62, 29, 58, 19, 52],
      [45, 50, 58, 46, 68, 42],
      [43, 40, 29, 34, 21, 31],
      [44, 32, 55, 29, 63, 26],
    ] as const;
    ctx.strokeStyle = '#2a221c';
    ctx.lineWidth = 3;
    for (const [x0, y0, cx, cy, x1, y1] of branches) {
      ctx.beginPath();
      ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();
    }

    // Painterly ink-stippled pine foliage clouds
    const drawTuftCluster = (tx: number, ty: number, spreadX: number, spreadY: number, seedBase: number) => {
      for (let i = 0; i < 24; i++) {
        const a = hash(seedBase + i * 1.3) * Math.PI * 2;
        const r = Math.sqrt(hash(seedBase + i * 2.7));
        const px = tx + Math.cos(a) * spreadX * r;
        const py = ty + Math.sin(a) * spreadY * r;
        const rad = 2.6 + hash(seedBase + i * 3.9) * 3.4;
        const isTop = py < ty;
        ctx.fillStyle = isTop
          ? (i % 3 === 0 ? '#558766' : '#3b664b')
          : (i % 2 === 0 ? '#203d2c' : '#162b20');
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      // Delicate pine-needle ink flicks along rim
      ctx.strokeStyle = 'rgba(138, 186, 148, 0.34)';
      ctx.lineWidth = 0.7;
      for (let i = 0; i < 12; i++) {
        const px = tx + (hash(seedBase + 50 + i) - 0.5) * spreadX * 1.8;
        const py = ty - hash(seedBase + 70 + i) * spreadY * 0.9;
        ctx.beginPath();
        ctx.moveTo(px, py + 2);
        ctx.lineTo(px + (hash(seedBase + 90 + i) - 0.5) * 4, py - 2.5);
        ctx.stroke();
      }
    };

    drawTuftCluster(21, 51, 14, 5.5, 11);
    drawTuftCluster(66, 41, 13, 5.5, 23);
    drawTuftCluster(24, 30, 12, 5, 37);
    drawTuftCluster(60, 26, 12, 5, 49);
    drawTuftCluster(42, 19, 17, 6.5, 63);
    scene.textures.addCanvas('scenery_pine', c);
  }

  // 2) Tall jade bamboo cluster
  if (!scene.textures.exists('scenery_bamboo')) {
    const c = document.createElement('canvas');
    c.width = 88; c.height = 96;
    const ctx = c.getContext('2d')!;
    drawSoftShadow(ctx, 44, 84, 20, 7, 0.30);

    const stalks = [
      { bx: 35, tx: 30, h: 62, w: 3.4 },
      { bx: 43, tx: 41, h: 72, w: 4.0 },
      { bx: 50, tx: 54, h: 64, w: 3.6 },
      { bx: 56, tx: 61, h: 48, w: 2.8 },
    ];
    for (const s of stalks) {
      const topY = 84 - s.h;
      const g = ctx.createLinearGradient(s.bx - 3, 0, s.bx + 3, 0);
      g.addColorStop(0, '#1e3c2d');
      g.addColorStop(0.45, '#599672');
      g.addColorStop(1, '#1a3326');
      ctx.strokeStyle = g;
      ctx.lineWidth = s.w;
      ctx.beginPath();
      ctx.moveTo(s.bx, 84);
      ctx.quadraticCurveTo((s.bx + s.tx) / 2, 84 - s.h * 0.55, s.tx, topY);
      ctx.stroke();

      ctx.strokeStyle = '#97c99f';
      ctx.lineWidth = 0.9;
      for (let i = 1; i <= 4; i++) {
        const t = i / 5;
        const jx = s.bx + (s.tx - s.bx) * t;
        const jy = 84 - s.h * t;
        ctx.beginPath();
        ctx.moveTo(jx - s.w * 0.7, jy);
        ctx.lineTo(jx + s.w * 0.7, jy);
        ctx.stroke();
      }
    }

    const leaf = (lx: number, ly: number, ang: number, len: number, color: string) => {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.5, -3.2, len, 0);
      ctx.quadraticCurveTo(len * 0.5, 3.2, 0, 0);
      ctx.fill();
      ctx.restore();
    };
    const anchors = [[30, 26], [41, 16], [43, 32], [54, 24], [60, 38], [35, 42]] as const;
    for (const [ax, ay] of anchors) {
      leaf(ax, ay, -2.5, 12, '#1e4231');
      leaf(ax, ay, -1.9, 14, '#3b7355');
      leaf(ax, ay, -0.5, 14, '#4d8c68');
      leaf(ax, ay, 0.25, 13, '#295740');
    }
    scene.textures.addCanvas('scenery_bamboo', c);
  }

  // 3) Painterly curved shan-shui mountain crag with ink cunfa texture strokes & clinging mist
  if (!scene.textures.exists('scenery_mountain')) {
    const c = document.createElement('canvas');
    c.width = 88; c.height = 96;
    const ctx = c.getContext('2d')!;
    drawSoftShadow(ctx, 44, 83, 30, 10, 0.34);

    // Distant pale ink peak
    const bgPeak = ctx.createLinearGradient(0, 24, 0, 82);
    bgPeak.addColorStop(0, 'rgba(92, 114, 110, 0.72)');
    bgPeak.addColorStop(1, 'rgba(42, 54, 53, 0.45)');
    ctx.fillStyle = bgPeak;
    ctx.beginPath();
    ctx.moveTo(10, 82);
    ctx.bezierCurveTo(18, 62, 26, 40, 34, 30);
    ctx.bezierCurveTo(40, 38, 46, 44, 56, 56);
    ctx.lineTo(66, 82);
    ctx.closePath();
    ctx.fill();

    // Main gnarled rocky crag silhouette (curved ridge, NOT a sharp polygon!)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(8, 84);
    ctx.bezierCurveTo(16, 72, 21, 56, 28, 48);
    ctx.bezierCurveTo(32, 43, 38, 22, 45, 16);
    ctx.bezierCurveTo(50, 20, 52, 34, 57, 37);
    ctx.bezierCurveTo(61, 39, 64, 32, 68, 34);
    ctx.bezierCurveTo(73, 40, 76, 64, 82, 84);
    ctx.closePath();
    ctx.clip();

    // Mineral jade-slate mountain wash
    const mg = ctx.createLinearGradient(16, 16, 76, 82);
    mg.addColorStop(0, '#85968e');
    mg.addColorStop(0.38, '#53615c');
    mg.addColorStop(0.75, '#2b3433');
    mg.addColorStop(1, '#192020');
    ctx.fillStyle = mg;
    ctx.fillRect(0, 0, 88, 96);

    // Shadow side wash
    ctx.fillStyle = 'rgba(14, 20, 20, 0.46)';
    ctx.beginPath();
    ctx.moveTo(45, 16);
    ctx.quadraticCurveTo(41, 46, 46, 84);
    ctx.lineTo(84, 84);
    ctx.lineTo(84, 16);
    ctx.closePath();
    ctx.fill();

    // Traditional cunfa ink brushwork texture streaks
    for (let i = 0; i < 34; i++) {
      const sx = 14 + hash(i * 4.1) * 62;
      const sy = 22 + hash(i * 6.3) * 56;
      const len = 6 + hash(i * 2.9) * 14;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(205, 218, 205, 0.22)' : 'rgba(18, 24, 23, 0.36)';
      ctx.lineWidth = 0.9 + hash(i * 1.7) * 1.6;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx - 3, sy + len * 0.5, sx - 6, sy + len);
      ctx.stroke();
    }

    // Mossy green crown tufts on rock ledges
    ctx.fillStyle = 'rgba(62, 104, 78, 0.52)';
    ctx.beginPath(); ctx.ellipse(29, 49, 8, 3.2, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(67, 36, 6, 2.5, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Organic dark ink contour outline
    ctx.strokeStyle = 'rgba(18, 22, 21, 0.78)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(14, 79);
    ctx.bezierCurveTo(18, 66, 22, 54, 28, 48);
    ctx.bezierCurveTo(32, 43, 38, 22, 45, 16);
    ctx.bezierCurveTo(50, 20, 52, 34, 57, 37);
    ctx.bezierCurveTo(61, 39, 64, 32, 68, 34);
    ctx.bezierCurveTo(72, 40, 75, 60, 78, 78);
    ctx.stroke();

    // Soft rolling mist fading base seamlessly into terrain
    const mist = ctx.createLinearGradient(0, 62, 0, 88);
    mist.addColorStop(0, 'rgba(190, 210, 198, 0)');
    mist.addColorStop(0.55, 'rgba(190, 210, 198, 0.28)');
    mist.addColorStop(1, 'rgba(190, 210, 198, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 62, 88, 26);

    scene.textures.addCanvas('scenery_mountain', c);
  }

  // 4) Ancient mossy Daoist stone stele & glowing paper lantern
  if (!scene.textures.exists('scenery_ruin_pillar')) {
    const c = document.createElement('canvas');
    c.width = 88; c.height = 96;
    const ctx = c.getContext('2d')!;
    drawSoftShadow(ctx, 44, 83, 22, 8.5, 0.42);

    // Stone pedestal
    ctx.fillStyle = '#47433c';
    ctx.strokeStyle = '#1c1b18';
    ctx.lineWidth = 1.3;
    ctx.fillRect(26, 72, 32, 10);
    ctx.strokeRect(26, 72, 32, 10);

    // Weathered broken stele
    const sg = ctx.createLinearGradient(30, 26, 54, 74);
    sg.addColorStop(0, '#787266');
    sg.addColorStop(1, '#3b3832');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(31, 72);
    ctx.lineTo(31, 32);
    ctx.lineTo(42, 24);
    ctx.lineTo(52, 34);
    ctx.lineTo(51, 72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Moss & faint jade glyph etchings
    ctx.fillStyle = 'rgba(72, 130, 92, 0.55)';
    ctx.beginPath(); ctx.ellipse(34, 34, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(47, 71, 8, 3.5, 0, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = 'rgba(130, 225, 190, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(41, 37); ctx.lineTo(41, 61);
    ctx.moveTo(36, 44); ctx.lineTo(46, 44);
    ctx.moveTo(37, 54); ctx.lineTo(45, 54);
    ctx.stroke();

    // Warm stone lantern beside stele
    ctx.fillStyle = '#4e4940';
    ctx.fillRect(58, 56, 6, 22);
    ctx.fillStyle = '#5c554a';
    ctx.beginPath(); ctx.moveTo(52, 50); ctx.lineTo(61, 42); ctx.lineTo(70, 50); ctx.closePath(); ctx.fill();
    const lg = ctx.createRadialGradient(61, 54, 1, 61, 54, 16);
    lg.addColorStop(0, 'rgba(255, 222, 130, 0.92)');
    lg.addColorStop(0.45, 'rgba(235, 165, 68, 0.35)');
    lg.addColorStop(1, 'rgba(235, 165, 68, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.arc(61, 54, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffdf88';
    ctx.fillRect(58, 50, 6, 6);
    scene.textures.addCanvas('scenery_ruin_pillar', c);
  }

  // 5) Glowing jade spirit crystal & carved lotus altar
  if (!scene.textures.exists('scenery_spirit_lotus')) {
    const c = document.createElement('canvas');
    c.width = 88; c.height = 96;
    const ctx = c.getContext('2d')!;
    drawSoftShadow(ctx, 44, 83, 24, 9, 0.38);

    const aura = ctx.createRadialGradient(44, 58, 3, 44, 58, 32);
    aura.addColorStop(0, 'rgba(92, 245, 198, 0.55)');
    aura.addColorStop(0.6, 'rgba(48, 175, 135, 0.16)');
    aura.addColorStop(1, 'rgba(48, 175, 135, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(44, 58, 32, 0, Math.PI * 2); ctx.fill();

    // Carved lotus stone base
    ctx.fillStyle = '#5c6662';
    ctx.strokeStyle = '#182420';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(44, 77, 22, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Crystal shards
    const shard = (bx: number, by: number, tx: number, ty: number, w: number, c1: string, c2: string) => {
      const cg = ctx.createLinearGradient(bx, by, tx, ty);
      cg.addColorStop(0, c1);
      cg.addColorStop(1, c2);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(bx - w, by);
      ctx.lineTo(tx, ty);
      ctx.lineTo(bx + w, by);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(220, 255, 242, 0.65)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    };
    shard(32, 74, 24, 48, 6, '#1f6b56', '#72ffd0');
    shard(56, 74, 65, 50, 5.5, '#1f6b56', '#72ffd0');
    shard(44, 74, 44, 26, 9, '#238266', '#b8ffe6');
    shard(38, 76, 33, 56, 5, '#1d614e', '#88ffe0');
    shard(51, 76, 57, 58, 4.5, '#1d614e', '#88ffe0');

    // Floating gold lotus crest
    ctx.fillStyle = '#f0cc75';
    ctx.beginPath(); ctx.arc(44, 20, 3.2, 0, Math.PI * 2); ctx.fill();
    scene.textures.addCanvas('scenery_spirit_lotus', c);
  }
}

/**
 * Slices genuine Nano Banana painted sumi-e textures into 8 smooth beveled 2.5D isometric diamond
 * variants so adjacent tiles blend like a continuous painted scroll.
 */
export function buildIsoTexturesFromNanoBanana(scene: Phaser.Scene): void {
  const cx = TILE_W / 2;
  const cy = TILE_H / 2 + 12;
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;

  for (const [terrain, style] of Object.entries(TILE_STYLES) as [TerrainType, IsoTileStyle][]) {
    const tex = scene.textures.get(style.sourceKey);
    const srcImg = tex?.getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;

    for (let v = 0; v < 8; v++) {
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
      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx.lineWidth = 0.7;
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

      // Clip exact 2:1 isometric diamond and stamp smooth organic source patch
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh);
      ctx.lineTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx - hw, cy);
      ctx.closePath();
      ctx.clip();

      if (srcImg) {
        const flipX = (v & 1) === 1;
        const flipY = (v & 2) === 2;
        ctx.translate(cx, cy);
        ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
        const sw = 128;
        const sh = 128;
        const ox = ((v * 37) % 128);
        const oy = ((v * 53) % 128);
        ctx.drawImage(srcImg, ox, oy, sw, sh, -hw, -hh, TILE_W, TILE_H);
        ctx.setTransform(1, 0, 0, 1, 0, 0);

        if (style.tintOverlay) {
          ctx.fillStyle = style.tintOverlay;
          ctx.fillRect(cx - hw, cy - hh, TILE_W, TILE_H);
        }
        // Subtle atmospheric harmonization so tiles flow smoothly without harsh grid edges
        ctx.fillStyle = 'rgba(13, 21, 18, 0.16)';
        ctx.fillRect(cx - hw, cy - hh, TILE_W, TILE_H);
        // Delicate painted white-jade wave crests on water tiles
        if (terrain === 'water' && (v % 2 === 0)) {
          ctx.strokeStyle = 'rgba(205, 240, 242, 0.24)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(cx - 12 + (v * 2), cy - 2);
          ctx.quadraticCurveTo(cx - 4 + (v * 2), cy - 6, cx + 6 + (v * 2), cy - 2);
          ctx.stroke();
        }
        // Subtle bevel ambient occlusion on top inner edge
        ctx.strokeStyle = 'rgba(255, 248, 224, 0.11)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - hw + 2, cy);
        ctx.lineTo(cx, cy - hh + 1);
        ctx.lineTo(cx + hw - 2, cy);
        ctx.stroke();
      } else {
        ctx.fillStyle = style.leftCliff;
        ctx.fillRect(cx - hw, cy - hh, TILE_W, TILE_H);
      }
      ctx.restore();

      // Ultra-delicate rim stroke so grid reads organically
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh);
      ctx.lineTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx - hw, cy);
      ctx.closePath();
      ctx.strokeStyle = style.rimStroke;
      ctx.globalAlpha = 0.18;
      ctx.lineWidth = 0.6;
      ctx.stroke();
      ctx.globalAlpha = 1;

      scene.textures.addCanvas(outKey, canvas);
    }
  }

  // Map every PoiKind onto one of the pre-keyed Nano Banana architectural PNGs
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
    canvas.width = 82;
    canvas.height = 82;
    const ctx = canvas.getContext('2d')!;
    drawSoftShadow(ctx, 41, 68, 25, 10, 0.45);
    if (srcImg) {
      ctx.drawImage(srcImg, 3, 0, 76, 76);
      if (m.tint) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = m.tint;
        ctx.fillRect(0, 0, 82, 82);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    scene.textures.addCanvas(outKey, canvas);
  }

  // Painted full-body grounded 2D character sprites (ZERO colored dot placeholders!)
  buildGroundedCharacter(scene, 'nb_char_player_male', 'sprite_player_male', '#75ffd2', 'rgba(92,240,192,0.52)');
  buildGroundedCharacter(scene, 'nb_char_player_female', 'sprite_player_female', '#75ffd2', 'rgba(92,240,192,0.52)');
  buildGroundedCharacter(scene, 'nb_char_npc_righteous', 'sprite_npc_righteous', '#68dfa8', 'rgba(80,215,155,0.42)');
  buildGroundedCharacter(scene, 'nb_char_npc_demonic', 'sprite_npc_demonic', '#eb6a5c', 'rgba(215,72,62,0.46)');
  buildGroundedCharacter(scene, 'nb_char_npc_wanderer', 'sprite_npc_wanderer', '#e3c068', 'rgba(227,192,104,0.38)');

  // Layered 2.5D ink-wash scenery props
  buildSceneryProps(scene);
}
