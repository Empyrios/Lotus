/**
 * Deterministic seeded PRNG (Mulberry32) with string hashing and collection helpers.
 * Enables reproducible worlds, save-consistent simulation, and deterministic tests.
 */
export function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export interface RngState {
  seed: number;
}

export class SeededRNG {
  private state: number;

  constructor(seed: number | string) {
    this.state = typeof seed === 'string' ? hashString(seed) : (seed >>> 0);
    if (this.state === 0) {
      this.state = 0x6d2b79f5;
    }
  }

  /** Returns the current internal PRNG state for serialization. */
  getState(): number {
    return this.state >>> 0;
  }

  /** Restores the internal PRNG state from a saved snapshot. */
  setState(state: number): void {
    this.state = state >>> 0;
    if (this.state === 0) {
      this.state = 0x6d2b79f5;
    }
  }

  /** Returns a float in [0, 1). */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Returns an integer in [min, max] inclusive. */
  int(min: number, max: number): number {
    if (max <= min) return Math.floor(min);
    return Math.floor(min + this.next() * (max - min + 1));
  }

  /** Returns a float in [min, max). */
  float(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /** Returns true with probability p in [0, 1]. */
  chance(p: number): boolean {
    return this.next() < p;
  }

  /** Picks one item uniformly from a non-empty array. */
  pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new Error('SeededRNG.pick called with empty array');
    }
    const idx = Math.floor(this.next() * items.length);
    return items[idx] as T;
  }

  /** Picks one item using positive weights. */
  weightedPick<T>(items: readonly { value: T; weight: number }[]): T {
    let total = 0;
    for (const item of items) {
      if (item.weight > 0) total += item.weight;
    }
    if (total <= 0) {
      const first = items[0];
      if (!first) {
        throw new Error('SeededRNG.weightedPick called with empty array');
      }
      return first.value;
    }
    let roll = this.next() * total;
    for (const item of items) {
      if (item.weight <= 0) continue;
      roll -= item.weight;
      if (roll <= 0) return item.value;
    }
    return items[items.length - 1]!.value;
  }

  /** Returns a shuffled copy of the input array. */
  shuffle<T>(items: readonly T[]): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      const tmp = copy[i]!;
      copy[i] = copy[j]!;
      copy[j] = tmp;
    }
    return copy;
  }
}

/** Deterministic 2D hash returning float in [0, 1) for procedural terrain noise. */
export function hash2D(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Smooth value noise in [0, 1] using bilinear interpolation. */
export function valueNoise2D(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;

  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const aa = hash2D(xi, yi, seed);
  const ba = hash2D(xi + 1, yi, seed);
  const ab = hash2D(xi, yi + 1, seed);
  const bb = hash2D(xi + 1, yi + 1, seed);

  const x1 = aa + u * (ba - aa);
  const x2 = ab + u * (bb - ab);
  return x1 + v * (x2 - x1);
}

/** Multi-octave fractal Brownian motion noise in [0, 1]. */
export function fbm2D(x: number, y: number, seed: number, octaves = 4): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let maxAmp = 0;
  for (let i = 0; i < octaves; i++) {
    value += valueNoise2D(x * frequency, y * frequency, seed + i * 97) * amplitude;
    maxAmp += amplitude;
    amplitude *= 0.5;
    frequency *= 2;
  }
  return value / maxAmp;
}
