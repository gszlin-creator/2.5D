import { BLEED as B, Sheet, clamp, ease, hash, lettering, noise, patch, ramp, tone, wave, write } from './dots';
import type { Board, Look } from './index';
import { drawIcon } from './icons';

/* Look 1. Everything is daubed on a cave wall by hand: fat strokes that run dry at the end, a second colour showing from
   underneath, and drips. */
const ROCK = ramp('0b1417 111e21 18292b 203436'), CHALK = ramp('8d7f64 c9b98f e8dcb8 fbf4dc'), BILE = ramp('3c5a14 74981c a4c828 dcf060'), RUST = ramp('5a2412 9a4416 d0701c f4a83c'), TEAL = ramp('0e2c30 17484a 22686a 3c9890'),
  BLOOD = ramp('5a0e12 a01c1c d83424 ff7a50'), PLUM = ramp('2c1448 5a2c92 8a50d4 c49cff'), SOOT = ramp('070b0d')[0], DARK = ramp('152124 1d2e30 263b3c 34504e'), BROWN = ramp('231a18 34241d 463022 5e432c');
const ROLE = { card: DARK, dim: BROWN, hot: BILE, heavy: BLOOD, channel: PLUM, bone: CHALK, work: RUST, coin: RUST };

/** One pull of a hand full of paint, from x0 to x1. rise: dots gained on the way. dry: how much of its end breaks up. */
function daub(s: Sheet, x0: number, x1: number, y0: number, y1: number, r: readonly number[], seed: number, rise = 0, dry = 0.2, drips = 0, upto = 1) {
  const W = x1 - x0, H = y1 - y0;
  s.fill((x, y) => {
    const u = (x - x0) / W, v = (y - y0 + rise * u) / H; if (v < -0.2 || v > 1.2) return 0;
    const hair = Math.floor((y + rise * u) / 1.6), tuft = wave(hair * 0.5, seed), a = (tuft - 0.5) * 7 + (hash(hair, 1, seed) - 0.5) * 3, b = (wave(hair * 0.42, seed + 5) - 0.45) * 12 + (hash(hair, 2, seed) - 0.5) * 5;
    if (x < x0 + a || x > x0 + (W + b) * upto) return 0; const lip = (wave(x * 0.09, seed + 3) - 0.5) * 0.12, low = (wave(x * 0.07, seed + 4) - 0.5) * 0.16; if (v < lip || v > 1 + low) return 0;
    const end = clamp((u - (1 - dry)) / dry), gap = noise(x * 0.055, hair * 0.9, seed + 9); if (end > 0 && gap < end * 0.62) return 0;
    if (v < lip + 1.6 / H) return r[3]; if (v > 1 + low - 2.2 / H) return r[0];
    const g = noise(x * 0.03, hair * 0.55, seed + 11); return g > 0.8 ? r[3] : g < 0.3 ? r[1] : r[2];
  });
  for (let i = 0; i < drips; i++) { const x = Math.round(x0 + W * (0.08 + 0.8 * hash(i, 3, seed))), l = 4 + hash(i, 4, seed) * 9, y = y1 - rise * ((x - x0) / W) - 2, f = hash(i, 5, seed) > 0.5 ? 3 : 2; if (x > x0 + W * upto) continue; s.fill((X, Y) => (Y - y < l - (X === x || X === x + f - 1 ? 1 : 0) ? (X === x ? r[3] : X === x + f - 1 ? r[1] : r[2]) : 0), x, y, x + f, y + l); }
}
function board(s: Sheet, b: Board) {
  const { w, h, seed } = b, rise = b.loud ? Math.round(w * 0.035) : 0, r = ROLE[b.role];
  if (b.loud) { daub(s, B + 2, B + w + b.point * 0.4 + 5, B + 5, B + h + 5, b.role === 'hot' ? RUST : CHALK, seed + 40, rise, 0.3); }
  daub(s, B, B + w - b.side + (b.point ? b.point * 0.4 : 0), B + rise / 2, B + h - rise / 2 + (b.loud ? 2 : 0), r, seed, rise, b.role === 'card' && !b.loud ? 0.06 : 0.16, b.loud && b.what !== 'row' ? 3 : 0);
  if (b.side) daub(s, B + w - b.side + 3, B + w, B + 5, B + h - 5, ROLE[b.sideRole], seed + 77, 3, 0.12, b.sideRole === 'hot' ? 2 : 0);
  s.edge(SOOT, b.loud ? 2 : 1, b.loud ? 1 : 0, 1);
}
/** Broken rock: big flat faces, some split again, with a cold edge where the light catches. */
const facet = (x: number, y: number) => { const X = x + y * 0.5, Y = y * 1.25 - x * 0.2, [id, d] = patch(X * 0.62, Y, 58, 3), [k] = patch(X, Y, 24, 9); return d < 0.8 ? ROCK[0] : d < 1.8 && id > 0.5 ? ROCK[3] : tone(ROCK, id * 0.7 + (id > 0.55 ? k * 0.3 : 0)); };
/** One of his relations, drawn by another: ears, sack, something sharp. */
function kin(s: Sheet, x: number, y: number, c: number) { s.fill((X, Y) => ((X - x - 14) ** 2 / 26 + (Y - y - 9) ** 2 / 18 < 1 || (X - x - 3) ** 2 / 64 + (Y - y - 15) ** 2 / 60 < 1 ? c : 0)); s.line(x + 11, y + 7, x + 3, y - 1, c, 2); s.line(x + 16, y + 6, x + 22, y - 2, c, 2); s.line(x + 12, y + 13, x + 11, y + 22, c, 3); s.line(x + 11, y + 22, x + 4, y + 30, c, 2); s.line(x + 12, y + 22, x + 19, y + 29, c, 2); s.line(x + 13, y + 16, x + 23, y + 14, c, 2); s.line(x + 23, y + 14, x + 27, y + 4, c, 3); }
export const warpaint: Look = {
  name: 'Warpaint', css: 'warpaint', board,
  ground(w, h, top) {
    const s = new Sheet(w, h);
    s.fill((x, y) => { const e = top ? top - 8 - (x / w) * 10 + (wave(x * 0.05, 5) - 0.5) * 12 + (wave(x * 0.4, 6) - 0.5) * 5 : -9; return y < e ? 0 : y < e + 2 && top ? RUST[2] : y < e + 5 && top ? RUST[1] : facet(x, y); });
    // what earlier owners of the wall had to say
    const c = TEAL[1], t = (x: number, y: number) => { for (let i = 0; i < 4; i++) s.line(x + i * 5, y + (i % 2), x + i * 5 + 1, y + 15, c, 2); s.line(x - 3, y + 12, x + 20, y + 3, c, 2); };
    for (let y = top + 70, i = 0; y < h - 30; y += 64, i++) { const x = i % 2 ? w - 46 : w * 0.58; if (i % 3 === 0) kin(s, x, y, i % 2 ? c : RUST[0]); else if (i % 3 === 1) hand(s, x, y, c); else t(x, y); }
    return s;
  },
  shard(w, h) { const s = new Sheet(w, h); daub(s, 14, w + 14, h * 0.36, h * 0.94, TEAL, 8, 26, 0.1); daub(s, 4, w + 10, h * 0.2, h * 0.62, RUST, 3, 30, 0.12); daub(s, 26, w + 14, h * 0.62, h * 0.98, BILE, 12, 18, 0.1, 0); return s; },
  disc(s, id, tint, state) {
    const n = s.w, c = n / 2, q = seedAt(id); const on = state === 'on' || state === 'answer';
    s.fill((x, y) => { const a = Math.atan2(y + 0.5 - c, x + 0.5 - c), d = Math.hypot(x + 0.5 - c, y + 0.5 - c), R = c - 3.4 + (wave(a * 2.4 + 9, q) - 0.5) * 3.2; if (d > R) return 0; const g = noise((x + y) * 0.1, (x - y) * 0.45, q);
      if (state === 'cool' || state === 'empty') return d > R - 1.6 ? DARK[2] : g > 0.6 ? DARK[1] : DARK[0]; if (on) return d > R - 1.3 && y < c ? CHALK[3] : g > 0.72 ? tint[3] : g < 0.3 ? tint[1] : tint[2]; return d > R - 2.6 ? (y < c ? tint[3] : tint[1]) : g > 0.6 ? DARK[1] : DARK[0]; });
    if (id && state !== 'empty') { const m = Math.round((n - 26) / 2); drawIcon(s, id, m, m, state === 'cool' ? [DARK[0], DARK[2], DARK[3], DARK[3]] : on ? [tint[3], SOOT, SOOT, SOOT] : [DARK[0], tint[1], tint[2], tint[3]]); }
    s.edge(SOOT, 1, 0, 1);
  },
  health(s, w, h, k) { const n = 6, sw = w / n; for (let i = 0; i < n; i++) { const q = clamp(k * n - i), x = B + i * sw, up = [0, 3, -2, 2, -1, 1][i]; for (const [r, z] of [[DARK, 1], [BILE, q]] as const) if (z > 0.06) s.fill((X, Y) => { const v = (Y - B - up) / h, lean = (1 - v) * 5, e = (wave(Y * 0.5, i) - 0.5) * 3; if (v < 0 || v >= 1 || X < x + lean + e || X > x + lean + sw - 3 + e) return 0; if (v < 1 - z) return 0; if (z < 1 && v < 1 - z + 0.12) return r[3]; const g = noise(X * 0.3, Y * 0.2, i); return X < x + lean + e + 1.5 ? r[3] : g > 0.7 ? r[3] : g < 0.35 ? r[1] : r[2]; }); } s.edge(SOOT, 1, 0, 1); },
  wipe(s, u, out) {
    const { w, h } = s;
    const wall = (x: number, y: number) => { const l = (y + x * 0.28) / (h + w * 0.28) * 6, i = Math.floor(l + (wave(x * 0.05, 2) - 0.5) * 0.35), r = [TEAL, BILE, RUST, DARK, BILE, TEAL][((i % 6) + 6) % 6], g = noise(x * 0.02, (y + x * 0.28) * 0.5, i); return g > 0.75 ? r[3] : g < 0.35 ? r[1] : r[2]; };
    if (!out) s.fill((x, y) => { const l = (y + x * 0.28) / (h + w * 0.28) * 6 + (wave(x * 0.05, 2) - 0.5) * 0.35, i = Math.floor(l), front = ease(u * 1.9 - ((i * 5) % 6) * 0.15) * 1.25, hair = Math.floor((y + x * 0.28) / 2), p = (i % 2 ? x / w : 1 - x / w) + hash(hair, i, 4) * 0.12 + noise(x * 0.03, hair, 5) * 0.1; return p < front ? wall(x, y) : 0; });
    else for (let x = 0; x < w; x++) { const lag = wave(x * 0.13, 3) * 0.45 + hash(x >> 1, 1, 9) * 0.1, f = Math.max(0, u * 1.55 - lag), y0 = Math.floor(f * f * h * 1.3); for (let y = y0; y < h; y++) s.d[y * w + x] = y < y0 + 2 && y0 ? CHALK[3] : wall(x, y - y0); }
  },
  shout(s, text, t, life, grand, ink) {
    const { w: tw } = lettering(text), { w, h } = s, inn = ease(t / 0.13), pad = grand ? 0 : 5, y0 = 11, y1 = h - 13, rise = grand ? 12 : 7;
    daub(s, pad + 4, w - pad, y0 + 4, y1 + 5, RUST, 21, rise, 0.24, 0, ease(t / 0.18)); daub(s, pad - (grand ? 12 : 0), w - pad - 4 + (grand ? 18 : 0), y0, y1, grand ? BILE : TEAL, tw, rise, 0.2, 4, inn); s.edge(SOOT, 1, 0, 1);
    const x = Math.round((w - tw) / 2), y = Math.round(h / 2 - 5), o = new Sheet(w, h);
    letters(o, text, x, y, t, 0.05, grand ? [CHALK[3], CHALK[3], CHALK[2]] : [CHALK[3], ink[2], ink[1]], rise / (w - pad * 2)); o.edge(SOOT, 1, 0, 1); s.stamp(o);
    const left = life - t; if (left < 0.22) { const u = 1 - left / 0.22, was = s.d.slice(); s.d.fill(0); for (let X = 0; X < w; X++) { const f = Math.floor(Math.max(0, u * 1.5 - hash(X >> 1, 2, 3) * 0.5) ** 2 * h * 1.4); for (let Y = f; Y < h; Y++) s.d[Y * w + X] = was[(Y - f) * w + X]; } }
  },
};
const seedAt = (id: string | null) => (id ? id.charCodeAt(0) * 7 + id.length : 3);
/** Letters that arrive one after another, each a size too high and then down on the line. */
export function letters(o: Sheet, text: string, x: number, y: number, t: number, from: number, ink: readonly number[], rise = 0) {
  const whole = lettering(text); let at = 0;
  for (let i = 0; i < text.length; i++) { const to = i === text.length - 1 ? whole.w : lettering(text.slice(0, i + 1)).w - 2, u = clamp((t - from - i * 0.012) / 0.07); if (u > 0) for (let c = at; c < to; c++) for (let j = 0; j < whole.h; j++) if (whole.on[j * whole.w + c]) o.set(x + c, y + j - Math.round((at + 3) * rise) - Math.round((1 - u) * 9), u < 0.9 ? 0xffffffff : ink[j < 3 ? 0 : j < 7 ? 1 : 2]); at = to; }
}
/** A hand, pressed on the wall. */
export function hand(s: Sheet, x: number, y: number, c: number) {
  s.fill((X, Y) => ((X - x - 9) ** 2 / 60 + (Y - y - 20) ** 2 / 54 < 1 && hash(X, Y, 3) > 0.12 ? c : 0));
  for (const [dx, dy, l] of [[-8, -4, 9], [-3, -11, 12], [3, -12, 13], [8, -8, 11]]) s.line(x + 8 + dx * 0.6, y + 17, x + 8 + dx, y + 17 + dy - l * 0.4, c, 3); s.line(x + 14, y + 22, x + 21, y + 15, c, 3);
}
export { write };
