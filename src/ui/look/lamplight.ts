import { BLEED as B, Sheet, type Pt, clamp, ease, glide, hash, lettering, noise, ramp, shape, wave } from './dots';
import type { Board, Look } from './index';
import { drawIcon, icon } from './icons';
import { letters } from './warpaint';

/* Look 3. A shadow show. There is one lamp, his, and the interface is what stands in front of it: black shapes with ears and
   elbows, rimmed with fire, and light where you are meant to look. */
const NIGHT = ramp('08090f 0d1018 121622 191a2c'), GLOW = ramp('35141f 6a2420 a8441c e07c1c ffb834 ffe890'), PLUM = ramp('170f22 241531 351c40'), TEAL = ramp('0a1a22 10303a 1c5058 38807c'), BLOOD = ramp('48060e 74101a a81820 d42c28 ff8a78'), VIOLET = ramp('200c44 4c209a 8444dc b884ff e4ccff'), GREEN = ramp('2c4a14 5c8c1c a0cc2c e4f878'), SOOT = ramp('050509')[0];

/** A black shape with a pointed ear at its end, and another cut into its near side. */
const eared = (w: number, h: number, seed: number, point: number): Pt[] => { const j = (i: number, n: number) => Math.round((hash(i, 6, seed) - 0.5) * n), t = 3 + (seed % 3); return point ? [[B - 2, B + h + j(0, 3)], [B + 4, B + 1 + j(1, 2)], [B + w + 2, B - 4], [B + w - 7, B + h + 2]] : [[B + j(2, 5), B + h], [B + t, B + j(3, 4)], [B + w - 1, B + j(4, 4)], [B + w - t, B + h + j(5, 4)]]; };
/** The ear on a lit shape: it leans off the end and up. */
const ear = (w: number, h: number, point: number): Pt[] => [[B + w - 12, B + h * 0.8], [B + w - 10 - point * 0.6, B - 1], [B + w + point * 0.6 + 6, B - 10]];
function lit(s: Sheet, p: readonly Pt[], r: readonly number[], lx: number, ly: number, far: number, seed: number) {
  const f = shape(p); s.fill((x, y) => { const [d, k] = f(x, y); if (d < 0) return 0; if (d < 1.2) return r[r.length - 1]; const a = Math.atan2(y - ly, x - lx), v = 1 - Math.hypot(x - lx, (y - ly) * 1.5) / far + (Math.sin(a * 24 + seed) > 0.4 ? 0.07 : 0); return r[Math.round(clamp(v, 0, 1) * (r.length - 3)) + 2 - (k > 9 ? 1 : 0)]; });
}
function board(s: Sheet, b: Board) {
  const { w, h, seed, role } = b;
  if (b.loud) { const p = eared(w, h, seed, b.point || (b.what === 'title' ? 14 : 7)); lit(s, p, role === 'heavy' ? BLOOD : role === 'channel' ? VIOLET : GLOW, B + w * (b.what === 'title' ? 0.7 : 0.16), B + h * 0.3, w * 0.95, seed); const e = shape(ear(w, h, b.what === 'tab' ? 2 : b.point || 10)), r = role === 'heavy' ? BLOOD : role === 'channel' ? VIOLET : GLOW; s.fill((x, y) => { const [d] = e(x, y); return d < 0 ? 0 : d < 1.3 ? r[r.length - 1] : d < 4 ? r[3] : r[1]; }); s.edge(SOOT, 2, 1, 2); return; }
  const p = eared(b.side ? w - b.side + 4 : w, h, seed, 0), f = shape(p), hot = b.role === 'work';
  s.fill((x, y) => { const [d, k] = f(x, y); if (d < 0) return 0; const near = clamp((x - B) / w); if (d < 1.3) return k === 1 ? GLOW[near > 0.66 ? 4 : near > 0.33 ? 3 : 2] : k === 2 ? GLOW[3] : PLUM[2]; if (d < 2.4 && k === 1 && near > 0.5) return GLOW[1]; if (hot) return GLOW[1]; return b.what === 'tab' ? (y < B + h * 0.4 ? PLUM[1] : PLUM[0]) : near > 0.8 ? NIGHT[3] : near > 0.45 ? NIGHT[2] : NIGHT[1]; });
  s.edge(SOOT, 1, 0, 1);
  if (b.side) { const x = B + w - b.side, o = new Sheet(s.w, s.h), q: Pt[] = [[x + 5, B + h - 3], [x + 10, B + 3], [B + w + 3, B - 3], [B + w - 2, B + h - 1]]; if (b.sideRole === 'dim') { const g = shape(q); o.fill((X, Y) => { const [d] = g(X, Y); return d < 0 ? 0 : d < 1.2 ? PLUM[2] : PLUM[0]; }); } else lit(o, q, GLOW, B + w - 6, B + h * 0.4, b.side * 1.3, seed); o.edge(SOOT, 1, 0, 1); s.stamp(o); }
}
export const lamplight: Look = {
  name: 'Lamplight', css: 'lamplight', board,
  // rings of light round the lamp, broken by whatever hangs in front of it
  ground(w, h, top, him) {
    const s = new Sheet(w, h), lx = w * 0.82, ly = top ? top * 0.75 : 46, far = Math.max(h * 0.75, 300), R = [GLOW[2], GLOW[1], GLOW[0], PLUM[2], PLUM[2], PLUM[1], PLUM[1], NIGHT[3], NIGHT[1], NIGHT[0]];
    s.fill((x, y) => { const e = top ? top - 6 + (x / w) * 4 - (wave(x * 0.06, 9) > 0.6 ? 3 : 0) : -1; if (y < e) return 0; if (top && y < e + 1.5) return GLOW[3]; const a = Math.atan2(y - ly, x - lx), d = Math.hypot(x - lx, y - ly) / far, ray = Math.sin(a * 9 + 1) + Math.sin(a * 23) * 0.5 > 0.7 ? 0.09 : 0, v = Math.sqrt(d) * 1.12 - ray + (noise(x * 0.02, y * 0.02, 2) - 0.5) * 0.06; return R[Math.round(clamp(v * v * 1.15 + 0.12) * 7)]; });
    // his shadow, thrown big on the far wall
    if (him) { const k = Math.max(3, Math.round(h * 0.62 / him.h)), x0 = -Math.round(him.w * k * 0.22), y0 = h - Math.round(him.h * k * 0.8); s.fill((x, y) => { const i = Math.floor((x - x0) / k), j = Math.floor((y - y0) / k); if (y < top + 6 || !him.get(i, j)) return 0; const c = s.d[y * w + x], n = R.indexOf(c); return n < 0 ? 0 : R[n < 2 ? 3 : n < 5 ? 8 : 9]; }); }
    return s;
  },
  shard(w, h) { const s = new Sheet(w, h), lx = w * 0.56, ly = h * 0.62, r = Math.min(w, h) * 0.66; s.fill((x, y) => { const a = Math.atan2(y - ly, x - lx), d = Math.hypot(x - lx, y - ly) / (r * (1 + (Math.sin(a * 11) > 0.3 ? 0.28 : 0))); return d > 1 ? 0 : GLOW[5 - Math.floor(d * 4.6)]; }); return s; },
  disc(s, id, tint, state) {
    const n = s.w, c = n / 2, on = state === 'on' || state === 'answer', off = state === 'cool' || state === 'empty', q = (id?.length ?? 1) % 2, p: Pt[] = q ? [[c, 2], [n - 4, c * 0.6], [n - 4, c * 1.45], [c, n - 3], [4, c * 1.45], [4, c * 0.6]] : [[c * 0.6, 3], [c * 1.45, 3], [n - 3, c], [c * 1.45, n - 4], [c * 0.6, n - 4], [3, c]], f = shape(p);
    s.fill((x, y) => { const [d] = f(x, y); if (d < 0) return 0; if (d < 2.2) return off ? NIGHT[3] : d < 1 ? SOOT : GLOW[y < c ? 5 : 3]; if (off) return d < 3.2 ? NIGHT[0] : NIGHT[1]; const v = Math.hypot(x - c, (y - c * 1.15)) / c; return on ? (v < 0.62 ? 0xffffffff : tint[3]) : v < 0.42 ? tint[3] : v < 0.78 ? tint[2] : tint[1]; });
    if (id && state !== 'empty' && icon(id)) { const m = Math.round((n - 26) / 2); drawIcon(s, id, m, m, off ? [NIGHT[1], NIGHT[3], NIGHT[3], PLUM[2]] : [tint[3], SOOT, SOOT, SOOT]); }
    s.edge(SOOT, 1, 0, 1);
  },
  // six candles. The last one lit is always the shortest.
  health(s, w, h, k) { const n = 6, sw = w / n; for (let i = 0; i < n; i++) { const q = clamp(k * n - i), x = Math.round(B + i * sw + 3), W = 6, H = Math.round(4 + (h - 8) * (q > 0 ? 0.35 + 0.65 * q : 0.2)), y = B + h - H; s.fill((X, Y) => (X === x ? GREEN[3] : X >= x + W - 2 ? GREEN[0] : Y === y ? GREEN[3] : q > 0 ? GREEN[2] : GREEN[1]), x, y, x + W, B + h); s.set(x + 2, y - 1, SOOT); if (q > 0) { s.fill((X, Y) => { const a = Math.abs(X - x - 2.5), b = y - 1 - Y; return b < 0 || a > (b < 3 ? 2.6 : 5.5 - b) ? 0 : a < 1.2 && b < 4 ? GLOW[5] : GLOW[b < 3 ? 3 : 4]; }, x - 2, y - 8, x + 8, y); } } s.fill((X, Y) => (Y === B + h ? GLOW[4] : GLOW[1]), B - 2, B + h, B + w + 2, B + h + 3); s.edge(SOOT, 1, 0, 1); },
  // the lamp swings. What the beam has passed is dark; when it comes back, everything has changed
  wipe(s, u, out) {
    const { w, h } = s, lx = w * 0.86, ly = -h * 0.06, a0 = Math.PI * 0.42, a1 = Math.PI * 1.06, g = out ? a1 - (a1 - a0) * glide(u) * 1.12 : a0 + (a1 - a0) * glide(u) * 1.35, wide = 0.2, far = Math.hypot(w, h);
    s.fill((x, y) => { const a = Math.atan2(y - ly, x - lx), A = a < 0 ? a + 6.2832 : a, e = g - A, d = Math.hypot(x - lx, y - ly) / far; if (out ? e < -wide : e < 0 && e > -9) { if (!out) return 0; } if (out) { if (e < 0) return GLOW[clamp(Math.floor((1 - d) * 3 + 2.6 + (Math.abs(e + wide / 2) < wide * 0.22 ? 1 : 0)), 1, 5)]; return e < 0.03 ? GLOW[1] : (Math.sin(A * 40) > 0.75 ? NIGHT[1] : NIGHT[0]); } if (e < wide) return GLOW[clamp(Math.floor((1 - d) * 3 + 2.6 + (Math.abs(e - wide / 2) < wide * 0.22 ? 1 : 0)), 1, 5)]; return e < wide + 0.03 ? GLOW[1] : (Math.sin(A * 40) > 0.75 ? NIGHT[1] : NIGHT[0]); });
    if (out) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = Math.atan2(y - ly, x - lx), A = a < 0 ? a + 6.2832 : a; if (g - A < -wide) s.d[y * w + x] = 0; }
  },
  shout(s, text, t, life, grand, ink) {
    const { w: tw } = lettering(text), { w, h } = s, left = life - t, open = left < 0.16 ? clamp(left / 0.16) : ease(t / 0.15), cy = h / 2 + 1, near = grand ? h * 0.3 : 11, wide = (grand ? h * 0.44 : 17) * open + 1, r = grand ? GLOW : [PLUM[0], PLUM[1], PLUM[2], GLOW[0], GLOW[1], GLOW[2]], dir = 1;
    // a wedge of light out of the lamp, with the name standing in it
    s.fill((x, y) => { const u = x / w, half = near * open + (wide - near * open) * u, d = Math.abs(y - cy + (u - 0.5) * (grand ? 8 : 5)) / half; if (d > 1 || u > ease(t / 0.12) * 1.05) return 0; if (!grand && u > 0.94 - 0.2 * Math.abs(y - cy) / half * hash(y >> 1, 1, tw)) return 0; if (d > 1 - 1.6 / half) return GLOW[4]; const v = (1 - u) * 0.62 + (1 - d) * 0.42; return r[Math.round(clamp(v, grand ? 0.42 : 0) * 5)]; });
    s.edge(SOOT, 1, 0, 1); if (left > 0.12) { const o = new Sheet(w, h); letters(o, text, Math.round((w - tw) / 2) + dir * 2, Math.round(cy - 6), t, 0.06, grand ? [SOOT, SOOT, SOOT] : [0xffffffff, ink[3], ink[2]], grand ? 0.03 : 0.02); if (!grand) o.edge(SOOT, 1, 0, 1); s.stamp(o); }
  },
};
export { TEAL };
