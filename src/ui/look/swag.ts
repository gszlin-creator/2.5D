import { BLEED as B, Sheet, type Pt, clamp, ease, glide, hash, lettering, noise, patch, ramp, shape, tone, wave } from './dots';
import type { Board, Look } from './index';
import { drawIcon } from './icons';
import { letters } from './warpaint';

/* Look 2. Nothing here was made for the job. Shop signs, brass plates, a pew, somebody's curtains: all of it stolen, sawn to
   size and nailed over the lining of his sack. */
const WOOD = ramp('1d110d 38201a 4f2d1e 6b3f26 8a5833'), BRASS = ramp('4a2a10 8a5418 c08426 e8b840 fff0a0'), TIN = ramp('142226 23393e 36565a 527c7c 8ab4aa'), PLUSH = ramp('1f0f24 35193a 4e2450 6e3568 9a5688'), SLATE = ramp('10171c 182229 222f37 30404a'),
  TAG = ramp('6e4e2c a88450 d8b880 f2dcaa'), GREEN = ramp('26400f 47751c 7aa82a c8e060'), IRON = ramp('5a0e12 98201c d03a28 f8805a'), GEM = ramp('2a1450 5628a0 8a50e0 c8a4ff'), SOOT = ramp('0a0709')[0], SACK = ramp('140d10 1b1216 23181a'), ROPE = ramp('5e4020 a07a40 dcb878'), THREAD = ramp('38281a 5c4426');
type R = readonly number[];

const cutout = (w: number, h: number, seed: number, point = 0): Pt[] => { const j = (i: number, n: number) => Math.round((hash(i, 8, seed) - 0.5) * n); const p: Pt[] = [[B + j(0, 6) + 2, B + j(1, 5)], [B + w + j(2, 5) - 2, B + j(3, 5) + 1], [B + w + j(4, 5), B + h + j(5, 5)], [B + j(6, 5), B + h + j(7, 5) - 1]]; if (point) p.splice(1, 2, [B + w - 5, B], [B + w + point * 0.7, B + h / 2], [B + w - 5, B + h]); return p; };
/** Sawn planks. The grain runs along them in long flat streaks. */
function wood(s: Sheet, p: readonly Pt[], h: number, seed: number, r: R = WOOD) {
  const f = shape(p), n = Math.max(1, Math.round(h / 19)); s.fill((x, y) => { const [d, k] = f(x, y); if (d < 0 || (d < 1.4 && hash(x >> 1, y >> 1, seed) > 0.72)) return 0; const q = (y - B) / h * n, i = Math.floor(q), v = (q - i) * h / n; if (v < 1 && i > 0 && i < n) return r[0]; if (d < 1.5) return k === 0 || k === p.length - 1 ? r[4] : r[1]; if (v < 2 && i) return r[4];
    const g = noise((x + i * 57) * 0.028, (y + Math.sin(x * 0.05 + i) * 1.6) * 0.62, seed + i); return g > 0.74 ? r[3] : g < 0.27 ? r[1] : r[2]; });
}
/** Beaten metal with a bevel and a few flat sheens lying across it. */
function metal(s: Sheet, p: readonly Pt[], seed: number, r: R = BRASS, rim = 2) {
  const f = shape(p); s.fill((x, y) => { const [d, k] = f(x, y), up = k === 0 || k === p.length - 1; if (d < 0) return 0; if (d < rim) return up ? r[4] : r[1]; if (d < rim + 1) return up ? r[1] : r[4]; const z = (x + y * 0.8 + seed * 13) / 46 + (patch(x, y, 22, seed)[0] - 0.5) * 0.35, q = z - Math.floor(z); return q < 0.1 ? r[4] : q < 0.36 ? r[3] : q < 0.86 ? r[2] : r[1]; });
}
/** Heavy cloth in folds. */
function cloth(s: Sheet, p: readonly Pt[], seed: number, r: R = PLUSH) { const f = shape(p); s.fill((x, y) => { const [d] = f(x, y); if (d < 0) return 0; const q = Math.sin(x * 0.19 + wave(y * 0.05 + 3, seed) * 3 + wave(x * 0.03, seed) * 8); return q > 0.8 ? r[3] : q > 0.1 ? r[2] : q > -0.75 ? r[1] : r[0]; }); }
export function nail(s: Sheet, x: number, y: number, r: R = TIN) { s.fill((X, Y) => { const d = Math.hypot(X - x, Y - y); return d > 2.7 ? 0 : d > 1.9 ? SOOT : X + Y < x + y ? r[4] : r[2]; }, x - 4, y - 4, x + 5, y + 5); }

function board(s: Sheet, b: Board) {
  const { w, h, seed, role } = b, p = cutout(b.side ? w - b.side + 5 : w, h, seed, b.point);
  if (b.loud) {
    // a gilt frame round the one that matters
    const o = new Sheet(s.w, s.h); metal(o, p, seed, role === 'heavy' ? IRON.concat(IRON[3]) : role === 'channel' ? GEM.concat(GEM[3]) : BRASS, 2); s.stamp(o);
    if (role === 'hot') { const m = b.what === 'tab' ? 3 : 4, f = shape(p); s.fill((x, y) => { const [d] = f(x, y); if (d < m) return 0; if (d < m + 1) return SOOT; const g = noise(x * 0.035, y * 0.5, seed); return d < m + 2 ? GREEN[0] : g > 0.72 ? GREEN[3] : g < 0.3 ? GREEN[1] : GREEN[2]; }); }
  } else if (b.what === 'tab') [() => wood(s, p, h, seed), () => metal(s, p, seed, TIN), () => cloth(s, p, seed)][b.n % 3]();
  else if (role === 'dim') wood(s, p, h, seed, [SLATE[0], SLATE[0], SLATE[1], SLATE[2], SLATE[3]]);
  else [() => wood(s, p, h, seed), () => metal(s, p, seed, [TIN[0], TIN[0], TIN[1], TIN[1], TIN[3]]), () => cloth(s, p, seed, [PLUSH[0], PLUSH[0], PLUSH[1], PLUSH[1], PLUSH[3]]), () => wood(s, p, h, seed + 5, [WOOD[0], WOOD[0], WOOD[1], WOOD[2], WOOD[4]])][b.n % 4]();
  s.edge(SOOT, 1, 1, 2);
  if (b.side) {
    const x = B + w - b.side, o = new Sheet(s.w, s.h), r = b.sideRole === 'hot' ? GREEN : b.sideRole === 'card' || b.sideRole === 'dim' ? SLATE : TAG, y0 = B + 5, y1 = B + h - 6, f = shape([[x + 9, y0], [x + b.side + 2, y0 + 3], [x + b.side, y1], [x + 7, y1 - 2], [x - 1, (y0 + y1) / 2]]);
    o.fill((X, Y) => { const [d] = f(X, Y); if (d < 0) return 0; if (Math.hypot(X - x - 7, Y - (y0 + y1) / 2) < 2.4) return SOOT; const g = patch(X, Y, 13, seed)[0]; return d < 1 ? r[3] : g > 0.7 ? r[3] : g < 0.3 ? r[1] : r[2]; }); o.edge(SOOT, 1, 0, 1); s.stamp(o); s.line(x - 12, (y0 + y1) / 2 - 7, x + 6, (y0 + y1) / 2, ROPE[1], 2); s.line(x - 12, (y0 + y1) / 2 - 7, x + 6, (y0 + y1) / 2 - 1, ROPE[2]); nail(s, x - 12, (y0 + y1) / 2 - 6);
  }
  if (!b.side && (b.loud || b.what === 'tab' || b.what === 'card')) { nail(s, B + 5, B + 5, b.loud ? BRASS : TIN); nail(s, B + w - 7, B + 6, b.loud ? BRASS : TIN); if (h > 34) { nail(s, B + 5, B + h - 7); nail(s, B + w - 7, B + h - 7); } }
  else if (b.side) { nail(s, B + 5, B + 5); nail(s, B + 5, B + h - 7); }
  if (b.what === 'title') { for (const q of [0.2, 0.78]) for (let y = 0; y < B + 2; y += 5) { const x = Math.round(B + w * q); s.line(x, y, x, y + 3, ROPE[2]); s.line(x + 1, y, x + 1, y + 3, ROPE[0]); s.set(x - 1, y + 1, ROPE[1]); s.set(x + 2, y + 1, ROPE[1]); } }
}
const lining = (x: number, y: number) => { const [id, d, a] = patch(x, y * 1.15, 92, 21), r = [SACK, ramp('0d1517 131e20 1a2829'), ramp('190e1b 221326 2c1a30'), ramp('1c120c 281a10 352416')][Math.floor(id * 3.99)]; if (d < 1) return SOOT; if (d > 2 && d < 8 && Math.floor(a / 3) % 5 === 0) return d < 7 ? THREAD[1] : THREAD[0]; const z = Math.sin(x * 0.07 + y * 0.13 + id * 40) + (noise(x * 0.04, y * 0.04, 6) - 0.5) * 2; return z > 0.95 ? r[2] : z > -0.7 ? r[1] : r[0]; };
export const swag: Look = {
  name: 'Stolen goods', css: 'swag', board,
  ground(w, h, top) {
    const s = new Sheet(w, h); s.fill((x, y) => (y < top ? 0 : lining(x, y)));
    // whatever was long enough, along the top
    if (top) { const o = new Sheet(w, h), n = 3; for (let i = 0; i < n; i++) { const x0 = Math.round(w * [0, 0.36, 0.7][i]) - 3, x1 = Math.round(w * [0.4, 0.74, 1][i]) + 4, y = top - [4, 9, 6][i], f: Pt[] = [[x0, y], [x1, y - [2, -2, 3][i]], [x1 - 2, y + 11], [x0 + 1, y + 13]]; const p = new Sheet(w, h), q = shape(f), r = [WOOD, BRASS, WOOD][i]; p.fill((x, z) => { const [d, k] = q(x, z); if (d < 0) return 0; if (d < 1.5) return k === 0 ? r[4] : r[1]; const g = noise(x * 0.03, z * 0.6, i); return g > 0.7 ? r[3] : g < 0.3 ? r[1] : r[2]; }, 0, y - 5, w, y + 18); p.edge(SOOT, 1, 0, 2); nail(p, x0 + 7, y + 6); nail(p, x1 - 9, y + 6); o.stamp(p); } s.stamp(o); }
    return s;
  },
  shard(w, h) { const s = new Sheet(w, h), r = Math.min(w, h * 1.3); s.fill((x, y) => { const px = x - w * 0.5, py = y - h * 1.0, d = Math.hypot(px, py), a = Math.atan2(py, px) + 9; if (d > r * 0.72 + Math.sin(a * 16) * 3 || d < 3) return 0; if (d > r * 0.66) return BRASS[Math.sin(a * 16) > 0 ? 3 : 2]; const q = Math.sin(a * 16); return q > 0.75 ? PLUSH[4] : q > 0 ? PLUSH[3] : q > -0.75 ? PLUSH[2] : PLUSH[1]; }); s.edge(SOOT, 1, 0, 0); return s; },
  disc(s, id, tint, state) {
    const n = s.w, c = n / 2, on = state === 'on' || state === 'answer', off = state === 'cool' || state === 'empty', r = off ? [TIN[0], TIN[0], TIN[1], TIN[2], TIN[3]] : BRASS;
    s.fill((x, y) => { const X = x + 0.5 - c, Y = y + 0.5 - c, d = Math.hypot(X, Y), a = Math.atan2(Y, X), R = c - 2.6 + (Math.cos(a * 14) > 0.2 ? 0.9 : -0.3); if (d > R) return 0; if (d > R - 4) { const l = (-X - Y) / d; return d > R - 1 ? r[l > 0 ? 4 : 1] : r[l > 0.6 ? 4 : l > 0 ? 3 : l > -0.7 ? 2 : 1]; } if (d > R - 5) return SOOT; if (on) return (-X - Y) / c > 0.35 ? tint[3] : (-X - Y) / c > -0.6 ? tint[2] : tint[1]; return (-X - Y) / c > 0.45 ? SLATE[2] : SLATE[off ? 0 : 1]; });
    if (id && state !== 'empty') { const m = Math.round((n - 26) / 2); drawIcon(s, id, m, m, off ? [SLATE[0], SLATE[2], SLATE[3], TIN[2]] : on ? [tint[3], SOOT, SOOT, SOOT] : [SLATE[0], tint[1], tint[2], tint[3]]); }
    s.edge(SOOT, 1, 0, 1);
  },
  // six bottles of something green, on a shelf. They are drunk one at a time.
  health(s, w, h, k) { const n = 6, sw = w / n; for (let i = 0; i < n; i++) { const q = clamp(k * n - i), x = Math.round(B + i * sw + 1), W = Math.floor(sw - 3), H = h - 3 + [0, 3, -1, 2, 1, 3][i] , y = B + h - H; s.fill((X, Y) => { const a = X - x, b = Y - y, neck = b < 4; if (b >= H || (neck && (a < W * 0.3 || a > W * 0.7)) || (b === 4 && (a < 1 || a > W - 2)) || ((b === H - 1) && (a === 0 || a === W - 1))) return 0; if (b < 2) return ROPE[1]; const wet = (b - 4) / (H - 4) >= 1 - q; if (a === 1) return wet ? GREEN[3] : TIN[3]; if (a >= W - 2) return wet ? GREEN[1] : TIN[0]; return wet ? ((b - 4) / (H - 4) < 1 - q + 0.12 ? GREEN[3] : GREEN[2]) : TIN[1]; }, x, y, x + W, y + H); }
    s.fill((X, Y) => (Y === B + h ? WOOD[4] : Y < B + h + 3 ? WOOD[2] : WOOD[1]), B - 3, B + h, B + w + 3, B + h + 4); s.edge(SOOT, 1, 0, 1); },
  // seen from inside: the mouth of the sack is drawn shut, and let go
  wipe(s, u, out) {
    const { w, h } = s, cx = w / 2, cy = h * 0.46, far = Math.hypot(w, h) * 0.62, k = out ? clamp(u) ** 1.8 * 1.15 : 1 - glide(u) * 1.03, R = far * k, turn = (out ? u : -u) * 0.5;
    s.fill((x, y) => { const X = x - cx, Y = y - cy, d = Math.hypot(X, Y), a = Math.atan2(Y, X) + turn, f = Math.sin(a * 13) * 0.6 + Math.sin(a * 21 + 1) * 0.4, lip = R * (1 + f * 0.09) + f * 2; if (d < lip) return 0; const e = d - lip; if (R > 1 && e < 2) return SOOT; if (R > 1 && e > 3 && e < 7) return Math.floor(a * 26 + e * 0.5) % 3 === 0 ? ROPE[0] : e < 5 ? ROPE[2] : ROPE[1]; const z = f + (hash(x >> 1, y >> 1, 4) - 0.5) * 0.2 - d / far * 0.5; const r = WOOD; return e < 3 ? ROPE[0] : z > 0.35 ? r[3] : z > -0.15 ? r[2] : z > -0.8 ? r[1] : r[0]; });
  },
  shout(s, text, t, life, grand, ink) {
    const { w: tw } = lettering(text), { w, h } = s, n = clamp(t / 0.09), left = life - t, o = new Sheet(w, h), pad = grand ? 3 : 6;
    const b = new Sheet(w, h), p: Pt[] = grand ? [[pad - 14, 13], [w + 14, 6], [w + 14, h - 12], [pad - 14, h - 6]] : [[pad, 10], [w - pad - 2, 7], [w - pad, h - 11], [pad + 2, h - 8]];
    if (grand) metal(b, p, tw, BRASS, 3); else wood(b, p, h - B * 2 + 4, tw); if (!grand) { const f = shape(p); b.fill((x, y) => { const [d] = f(x, y); return d > 2 && d < 3.4 ? BRASS[y < h / 2 ? 3 : 2] : 0; }); } b.edge(SOOT, 1, 1, 2);
    const l = new Sheet(w, h); letters(l, text, Math.round((w - tw) / 2), Math.round(h / 2 - 5), 9, 0, grand ? [0xffffffff, 0xffffffff, TAG[3]] : [0xffffffff, ink[3], ink[2]], grand ? 0.03 : 0.012); l.edge(SOOT, 1, 0, 1); b.stamp(l);
    for (const [i, x] of (grand ? [5, w - 7] : [pad + 7, w - pad - 9]).entries()) if (t > 0.1 + i * 0.07) nail(b, x, h / 2 + (grand ? 0 : i ? -1 : 1), i ? TIN : BRASS);
    // thrown up hard, a knock when it lands and at each nail; then the nails give way
    const knock = t > 0.09 && t < 0.13 ? 2 : t > 0.17 && t < 0.2 ? 1 : 0, dy = left < 0.24 ? Math.round((0.24 - left) ** 2 * 900) : Math.round((1 - ease(n)) * -26) + knock, tilt = left < 0.24 ? (0.24 - left) * 1.3 : (1 - n) * -0.25;
    if (t < 0.02) return; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = b.get(x, Math.round(y - dy - (x - w * 0.2) * tilt)); if (c) o.set(x, y, c); } s.stamp(o);
    if (t > 0.09 && t < 0.24) for (let i = 0; i < 16; i++) { const a = hash(i, 1, 3) * 6.28, v = (t - 0.09) * 150; s.set(w / 2 + Math.cos(a) * (w * 0.46 + v * 0.3), h / 2 + Math.sin(a) * (h * 0.36 + v * 0.3), WOOD[4]); }
  },
};
export { tone };
