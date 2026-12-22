export const TILE_W = 64;
export const TILE_H = 32;

export function gridToIso(gx: number, gy: number): { x: number; y: number } {
  return {
    x: (gx - gy) * (TILE_W / 2),
    y: (gx + gy) * (TILE_H / 2),
  };
}

export function isoToGrid(ix: number, iy: number): { gx: number; gy: number } {
  const halfW = TILE_W / 2;
  const halfH = TILE_H / 2;
  const gx = (ix / halfW + iy / halfH) / 2;
  const gy = (iy / halfH - ix / halfW) / 2;
  return {
    gx: Math.floor(gx + 0.5),
    gy: Math.floor(gy + 0.5),
  };
}
