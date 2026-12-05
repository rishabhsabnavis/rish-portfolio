import { useMemo, useRef } from 'react';
import { BANDS, cellNoise, grooveFor, rand, spectrum } from './signal';
import { glow, useAsciiCanvas } from './useAsciiCanvas';

/**
 * A spectrum analyzer drawn as ASCII roots growing down from the player. Each
 * band is one root: low bands are the central taproots and reach deepest,
 * high bands are short surface roots at the edges. Band energy sets how far
 * each root has grown; side roots sprout once a root passes their depth.
 * Growing tips are lime `+`.
 */

const CW = 7; // cell width, px
const CH = 10; // cell height, px
const TOP = [223, 233, 208]; // surface: mist
const DEEP = [120, 170, 110]; // depth: soft leaf
const LIME = 'rgb(184,224,75)';

type Strand = { x0: number; drift: number; p1: number; p2: number; sides: number[]; maxD: number };

export default function RootSpectrum({ id, playing }: { id: string; playing: boolean }) {
  const groove = useMemo(() => grooveFor(id), [id]);
  const bands = useRef(new Float32Array(BANDS));
  const smooth = useRef(new Float32Array(BANDS).fill(0.3));
  const grid = useRef({ cols: 0, rows: 0, val: new Float32Array(0), dir: new Int8Array(0), tip: new Uint8Array(0) });
  const strands = useRef<Strand[]>([]);

  const ref = useAsciiCanvas((ctx, w, h, t) => {
    const cols = Math.floor(w / CW);
    const rows = Math.floor(h / CH);
    const g = grid.current;
    if (g.cols !== cols || g.rows !== rows) {
      g.cols = cols;
      g.rows = rows;
      g.val = new Float32Array(cols * rows);
      g.dir = new Int8Array(cols * rows);
      g.tip = new Uint8Array(cols * rows);
      // Slots across the width, most central first; band 0 takes the center.
      const r = rand(groove.seed);
      const slots = Array.from({ length: BANDS }, (_, i) => ((i + 1) * cols) / (BANDS + 1)).sort(
        (a, b) => Math.abs(a - cols / 2) - Math.abs(b - cols / 2),
      );
      strands.current = slots.map((x0, b) => ({
        x0,
        drift: ((x0 - cols / 2) / cols) * 0.7,
        p1: r() * 6.28,
        p2: r() * 6.28,
        sides: [r() > 0.5 ? 1 : -1, r() > 0.5 ? 1 : -1, r() > 0.5 ? 1 : -1],
        maxD: (rows - 2) * (1 - (0.7 * b) / (BANDS - 1)),
      }));
    }
    g.val.fill(0);
    g.dir.fill(0);
    g.tip.fill(0);

    spectrum(groove, t, bands.current);
    const e = smooth.current;
    for (let b = 0; b < BANDS; b++) {
      const v = bands.current[b];
      e[b] += (v - e[b]) * (v > e[b] ? 0.45 : 0.08);
    }

    const stamp = (x: number, y: number, v: number, slope: number, tip = false) => {
      const row = Math.round(y) + 1; // row 0 is the soil line
      const col = Math.round(x);
      if (row < 1 || row >= rows || col < 0 || col >= cols) return;
      const i = row * cols + col;
      if (tip) g.tip[i] = 1;
      if (v > g.val[i]) {
        g.val[i] = v;
        g.dir[i] = Math.abs(slope) < 0.45 ? 0 : slope > 0 ? 1 : -1;
      }
      for (const side of [-1, 1]) {
        const j = col + side;
        if (j >= 0 && j < cols && g.val[row * cols + j] < v * 0.3) g.val[row * cols + j] = v * 0.3;
      }
    };

    strands.current.forEach((s, b) => {
      const path = (y: number) =>
        s.x0 + s.drift * y + 1.4 * Math.sin(y * 0.21 + s.p1) + 0.7 * Math.sin(y * 0.53 + s.p2);
      const len = s.maxD * (0.45 + 0.55 * e[b]);
      for (let y = 0; y <= len; y += 0.5) {
        const core = 1 - (0.55 * y) / s.maxD;
        stamp(path(y), y, core, (path(y + 0.5) - path(y)) / 0.5);
      }
      stamp(path(len), len, 1, 0, true);

      [0.3, 0.55, 0.75].forEach((k, j) => {
        const by = s.maxD * k;
        if (len < by + 1) return;
        const side = s.sides[j];
        const blen = (2 + 7 * e[b]) * (1 - k * 0.5);
        const bx = path(by);
        for (let q = 0; q <= blen; q += 0.5) {
          stamp(bx + side * q * 1.1, by + q * 0.6 + 0.4 * Math.sin(q + s.p1), 0.65 * (1 - k * 0.4), side * 2.5);
        }
        stamp(bx + side * blen * 1.1, by + blen * 0.6, 0.8, 0, true);
      });
    });

    ctx.clearRect(0, 0, w, h);
    ctx.font = `${CH * 1.05}px "Space Mono", ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const ox = (w - cols * CW) / 2;
    const step = Math.floor(t * 6);

    for (let r = 0; r < rows; r++) {
      const d = r / rows;
      const rowColor = `rgb(${(TOP[0] + (DEEP[0] - TOP[0]) * d) | 0},${(TOP[1] + (DEEP[1] - TOP[1]) * d) | 0},${(TOP[2] + (DEEP[2] - TOP[2]) * d) | 0})`;
      for (let c = 0; c < cols; c++) {
        const x = ox + (c + 0.5) * CW;
        const y = (r + 0.5) * CH;
        ctx.fillStyle = rowColor;
        if (r === 0) {
          ctx.globalAlpha = 0.45;
          ctx.fillText(cellNoise(c, 0, 0) > 0.8 ? '-' : '_', x, y - 3);
          continue;
        }
        const i = r * cols + c;
        const v = g.val[i];
        let ch = '';
        if (g.tip[i]) {
          ch = '+';
          ctx.fillStyle = LIME;
        } else if (v > 0.55) ch = g.dir[i] === 0 ? '|' : g.dir[i] > 0 ? '\\' : '/';
        else if (v > 0.3) ch = cellNoise(c, r, step) > 0.5 ? ':' : ';';
        else if (v > 0.12) ch = '.';
        else if (cellNoise(c, r, 7) > 0.97) {
          ctx.globalAlpha = 0.14; // static soil specks
          ctx.fillText('.', x, y);
          continue;
        }
        if (!ch) continue;
        ctx.globalAlpha = g.tip[i] ? 1 : 0.25 + 0.75 * v;
        ctx.fillText(ch, x, y);
      }
    }
    ctx.globalAlpha = 1;
    glow(ctx, 4, 0.6);
  }, playing);

  return (
    <div className="roots" aria-hidden="true">
      <canvas ref={ref} />
      <span className="roots-label">SPECTRUM</span>
    </div>
  );
}
