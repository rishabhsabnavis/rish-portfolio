/**
 * Simulated music signal. The site has no audio yet, so each disc gets a
 * deterministic "groove" (tempo + cymatic mode) derived from its id, and
 * `spectrum` fakes a kick / snare / hat band energy curve from it. Swap this
 * for an AnalyserNode once real RISH snippets exist.
 */

export const BANDS = 16;

export type Groove = { bpm: number; n: number; m: number; seed: number };

export function hashSeed(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: tiny seeded PRNG. */
export function rand(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function grooveFor(id: string): Groove {
  const seed = hashSeed(id);
  const r = rand(seed);
  const bpm = Math.round(84 + r() * 56);
  const n = 2 + Math.floor(r() * 4);
  const m = n + 1 + Math.floor(r() * 3);
  return { bpm, n, m, seed };
}

/** Fills `out` (length BANDS, index 0 = lowest band) with energies in 0..1. */
export function spectrum(g: Groove, t: number, out: Float32Array) {
  const beat = (t * g.bpm) / 60;
  const kick = Math.exp(-(beat % 1) * 5);
  const bar = beat % 4;
  const snare = (bar >= 1 && bar < 2) || bar >= 3 ? Math.exp(-(bar % 1) * 7) : 0;
  const hat = Math.exp(-((beat * 2) % 1) * 12);
  for (let b = 0; b < BANDS; b++) {
    const f = b / (BANDS - 1);
    const wob = 0.5 + 0.5 * Math.sin(t * (0.6 + f * 1.7) + (g.seed % 97) + b * 1.3);
    let v: number;
    if (f < 0.25) v = 0.25 + 0.75 * kick * (1 - f * 2);
    else if (f < 0.7) v = 0.2 + 0.35 * wob + 0.45 * snare * (1 - Math.abs(f - 0.45) * 2);
    else v = 0.1 + 0.55 * hat * (0.6 + 0.4 * wob) + 0.15 * wob;
    out[b] = Math.min(1, Math.max(0, v));
  }
}

/** Cheap per-cell hash in 0..1, for grain flicker. */
export function cellNoise(c: number, r: number, step: number) {
  const h = (Math.imul(c, 73856093) ^ Math.imul(r, 19349663) ^ Math.imul(step, 83492791)) >>> 0;
  return (Math.imul(h ^ (h >>> 13), 1274126177) >>> 0) / 4294967296;
}
