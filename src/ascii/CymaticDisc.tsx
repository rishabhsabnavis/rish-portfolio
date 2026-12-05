import { useMemo, useRef } from "react";
import { BANDS, cellNoise, grooveFor, spectrum } from "./signal";
import { glow, useAsciiCanvas } from "./useAsciiCanvas";

/**
 * ASCII "sand" laid over the disc while it plays. Grains collect on the nodal
 * lines of a Chladni pattern whose mode (n, m) is unique per disc; the
 * simulated kick shakes them loose and they resettle, and stray grains flash
 * lime on the hats. On insert the sand starts scattered and settles. When
 * paused the layer fades out and the real disc art shows through.
 */

const RAMP = " .·:-+xX08@";
const SETTLE_S = 1.8;
const MIST = [223, 233, 208];
const LIME = [184, 224, 75];
const LEAF = [47, 122, 68];
const FOREST = [22, 52, 31];

function chladni(x: number, y: number, n: number, m: number) {
  const p = Math.PI;
  return (
    Math.cos(n * p * x) * Math.cos(m * p * y) -
    Math.cos(m * p * x) * Math.cos(n * p * y)
  );
}

export default function CymaticDisc({
  id,
  playing,
  still = false,
  overlay = false,
}: {
  id: string;
  playing: boolean;
  /** Draw one settled frame and stay visible (the rack's thumbnails). */
  still?: boolean;
  /** No dark backing: dark green glyphs laid over a real disc image. */
  overlay?: boolean;
}) {
  const groove = useMemo(() => grooveFor(id), [id]);
  const bands = useRef(new Float32Array(BANDS));
  const smooth = useRef(new Float32Array(BANDS));

  const ref = useAsciiCanvas((ctx, w, h, clock) => {
    const t = still ? 6 : clock;
    const size = Math.min(w, h);
    const cell = Math.max(6, size / 44);
    const cols = Math.floor(size / cell);
    const ox = (w - cols * cell) / 2;
    const oy = (h - cols * cell) / 2;

    spectrum(groove, t, bands.current);
    const e = smooth.current;
    for (let b = 0; b < BANDS; b++) {
      const v = bands.current[b];
      e[b] += (v - e[b]) * (v > e[b] ? 0.6 : 0.15);
    }
    const low = (e[0] + e[1] + e[2]) / 3;
    const high = (e[12] + e[13] + e[14] + e[15]) / 4;

    const settle = Math.min(1, t / SETTLE_S);
    const ease = 1 - (1 - settle) ** 3;
    const n = groove.n + (1 - ease) * 2.7 + 0.12 * Math.sin(t * 0.37);
    const m = groove.m - (1 - ease) * 1.9 + 0.12 * Math.cos(t * 0.29);
    const width = 0.03 + 0.1 * low + (1 - ease) * 0.6;

    ctx.clearRect(0, 0, w, h);
    if (!overlay) {
      const bg = ctx.createRadialGradient(
        w / 2,
        h / 2,
        0,
        w / 2,
        h / 2,
        size / 2,
      );
      bg.addColorStop(0, "#1d4429");
      bg.addColorStop(1, "#16341f");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, size / 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = `${cell * 1.2}px "Space Mono", ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const step = Math.floor(t * 12);

    for (let r = 0; r < cols; r++) {
      for (let c = 0; c < cols; c++) {
        const u = ((c + 0.5) / cols) * 2 - 1;
        const v = ((r + 0.5) / cols) * 2 - 1;
        const rad = Math.hypot(u, v);
        if (rad > 0.97 || (overlay && rad < 0.3)) continue;
        const sand = Math.exp(-((chladni(u, v, n, m) / width) ** 2));
        const grain = cellNoise(c, r, step) * 0.25 * high * (1 - sand);
        const val = Math.min(1, sand * (0.6 + 0.4 * low) + grain);
        if (val < 0.07) continue;
        const ch = RAMP[Math.round(val * (RAMP.length - 1))];
        if (ch === " ") continue;
        // Settled sand is mist; loose grains (mostly noise) are lime.
        const k = grain > sand * 0.5 ? 1 : 0;
        const col = overlay ? (k ? FOREST : LEAF) : k ? LIME : MIST;
        ctx.globalAlpha = 0.3 + 0.7 * val;
        ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
        ctx.fillText(ch, ox + (c + 0.5) * cell, oy + (r + 0.5) * cell);
      }
    }
    ctx.globalAlpha = 1;
    if (!overlay) glow(ctx, still ? 3 : 5, 0.7);
  }, playing && !still);

  return (
    <canvas
      ref={ref}
      className={`ascii-disc${playing || still ? " is-on" : ""}${overlay ? " is-overlay" : ""}`}
      aria-hidden="true"
    />
  );
}
