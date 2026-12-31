import { Sheet, type Pt, clamp, ease, glide, hash, ramp, shape } from './dots';
import type { Board, Look } from './index';
import { bigIcon } from './icons';
import { MINOR } from './words';

/* One colour and no texture: black, one green, and a near white that is only ever for what matters now. Everything
   is a hard cut, in finer dots than the world so that it stays crisp. The goblin is in the shapes: ears on whatever is
   chosen, and four claws through everything else. */
const [INK, DEEP, MOSS, FERN, LEAF, PALE] = ramp('060805 141d0c 2b4014 5d8420 b4dc30 f4fbe0'), RED = ramp('4c0a0c c81e1e ff5a48'), VIOLET = ramp('2a1058 7a34dc b88cff');
const B = 24;
export const inside = (p: readonly Pt[]) => { const f = shape(p); return (x: number, y: number) => f(x, y)[0] >= 0; };
export const fill = (s: Sheet, p: readonly Pt[], c: number | ((x: number, y: number) => number)) => { const f = inside(p), X = p.map((q) => q[0]), Y = p.map((q) => q[1]); s.fill((x, y) => (f(x, y) ? (typeof c === 'number' ? c : c(x, y)) : 0), Math.min(...X), Math.min(...Y), Math.max(...X) + 1, Math.max(...Y) + 1); };
export const move = (p: readonly Pt[], dx: number, dy: number): Pt[] => p.map(([x, y]) => [x + dx, y + dy]);
/** The same shape in one flat colour. */
export const tone = (a: Sheet, c: number) => { const o = new Sheet(a.w, a.h); for (let i = 0; i < a.d.length; i++) if (a.d[i]) o.d[i] = c; return o; };
/** Printer's dots, square ones, that grow with v. */
const dots = (x: number, y: number, v: number, n = 8) => { const X = (x + y) % n, Y = ((x - y) % n + n) % n, r = clamp(v) * n * 0.5; return Math.abs(X - n / 2) < r && Math.abs(Y - n / 2) < r; };
/** Two ears, the far one longer, so that a board is also a head turned a little away. */
export const ears = (w: number, h: number, k: number): Pt[][] => [[[B + 4, B + h * 0.45], [B - 10 * k, B - 13 * k], [B + 20 * k, B + 3]], [[B + w - 26 * k, B + 3], [B + w + 15 * k, B - 17 * k], [B + w - 2, B + h * 0.5]]];
/** Claw marks: long, thin at both ends, and never quite level with each other. */
function claws(s: Sheet, x: number, y: number, l: number, fat: number, c: number, lean = -0.62, n = 4) { for (let i = 0; i < n; i++) { const X = x + i * fat * 3.1, q = l * [0.8, 1, 0.94, 0.66][i % 4], Y = y + [14, 0, 5, 22][i % 4] * l / 120; fill(s, [[X, Y], [X + fat + lean * q * 0.45, Y + q * 0.45], [X + lean * q, Y + q], [X - fat * 0.3 + lean * q * 0.5, Y + q * 0.5]], c); } }

function board(s: Sheet, b: Board) {
  const { w, h, seed, role, what } = b, j = (i: number, n: number) => (hash(i, 4, seed) - 0.5) * n;
  if (b.loud) {
    const bad = role === 'heavy' ? RED : role === 'channel' ? VIOLET : null, k = what === 'title' ? 1.15 : what === 'tab' ? 0.7 : 1, t = b.point ? b.point * 1.2 : 0;
    const p: Pt[] = t && bad ? [[B - 10, B + 5], [B + w - 8, B - 3], [B + w + t, B + h * 0.45], [B + w - 16, B + h + 1], [B - 10, B + h - 4]] : [[B + 5, B + 3], [B + w + 5, B - 4], [B + w - 9, B + h - 1], [B - 5, B + h + 3]];
    const face = what === 'title' ? INK : bad ? bad[1] : PALE, back = what === 'title' ? LEAF : bad ? PALE : LEAF, all = [p, ...(bad ? [] : ears(w, h, k))];
    for (const q of all) fill(s, move(q, 6, 7), back); s.edge(INK, 3); const o = new Sheet(s.w, s.h); for (const q of all) fill(o, q, face); if (!bad) { const e = ears(w, h, k); fill(o, [[e[1][0][0] + 12 * k, e[1][0][1] - 1], [e[1][1][0] - 7 * k, e[1][1][1] + 7 * k], [e[1][2][0] - 5, e[1][2][1] - 9 * k]], what === 'title' ? LEAF : INK); }
    if (bad) fill(o, p, (x, y) => (dots(x, y, (x - B - w * 0.55) / w * 1.6) ? bad[0] : 0)); o.edge(what === 'title' ? PALE : INK, what === 'title' ? 2 : 3); s.stamp(o); return;
  }
  const p: Pt[] = [[B + 4 + j(1, 6), B + j(2, 5)], [B + w - (b.side ? b.side - 14 : 0) + j(3, 5), B + 2 + j(4, 6)], [B + w - (b.side ? b.side + 2 : 5) + j(5, 4), B + h + j(6, 4)], [B + j(7, 6), B + h - 2 + j(8, 5)]];
  fill(s, move(p, 4, 5), what === 'tab' ? FERN : what === 'card' ? FERN : MOSS); fill(s, p, INK);
  // one nick from the cleaver, always on the top edge
  if (what !== 'button') { const x = B + w * (0.3 + hash(3, 3, seed) * 0.3); for (let i = 0; i < 7; i++) for (let y = 0; y < B + 9 - i * 1.4; y++) if (y > B - 8) { const at = Math.round(x + i - y * 0.3) + y * s.w; if (s.d[at] === INK) s.d[at] = 0; } }
  if (b.side) { const x = B + w - b.side, q: Pt[] = [[x + 20, B - 5], [B + w + 5, B + 1], [B + w - 5, B + h - 3], [x + 5, B + h + 6]], no = b.sideRole === 'dim', on = b.sideRole === 'hot'; if (!no) fill(s, move(q, 5, 5), on ? LEAF : MOSS); const o = new Sheet(s.w, s.h); fill(o, q, no ? DEEP : on ? PALE : LEAF); o.edge(INK, 3); s.stamp(o); }
}
export let mug: Sheet | undefined;
/** Lettering set like a playbill: a great first letter hanging below the line, and the little words small and raised. */
const set = new Map<string, { w: number; h: number; on: Uint8Array; from: number[] }>();
export function poster(text: string, big: boolean) {
  const id = `${+big}${text}`, had = set.get(id); if (had) return had;
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!, f = (n: string, px = 40) => `${px}px "Underdeep Poster ${n}"`, base = big ? 54 : 34, h = big ? 78 : 50;
  let from: number[] = []; const lay = (draw: boolean) => { let x = 2; from = []; for (const w of text.split(' ')) { const put = (t: string, font: string, dy: number) => { g.font = font; for (let i = 0; i < t.length; i++) from.push(x + Math.round(g.measureText(t.slice(0, i)).width)); if (draw) g.fillText(t, x, base + dy); x += Math.round(g.measureText(t).width); }; if (MINOR.test(w)) put(w, big ? f('Middle') : f('Small', 20), big ? -8 : -5); else { put(w[0], f(big ? 'Huge' : 'Large'), big ? 12 : 8); if (w.length > 1) put(w.slice(1), f(big ? 'Large' : 'Middle'), 0); } x += big ? 9 : 6; } return x; };
  const w = c.width = lay(false) + 2; c.height = h; lay(true); const im = g.getImageData(0, 0, w, h).data, on = new Uint8Array(w * h); for (let i = 0; i < on.length; i++) on[i] = +(im[i * 4 + 3] > 127);
  const out = { w, h, on, from }; if (document.fonts.check(f('Large'))) set.set(id, out); return out;
}
export const fits = (text: string, grand: boolean, room: number) => grand && room > 230 && poster(text, true).w < room * 0.96;
export const mono: Look = {
  dot: 1, bleed: B, board,
  measure(text, grand, room) { const p = poster(text, fits(text, grand, room)); return { w: grand ? room : p.w + 118, h: grand ? (room > 230 ? 116 : 84) : 74 }; },
  ground(w, h, top, him) {
    const s = new Sheet(w, h), far = w * 0.9;
    s.fill((x, y) => { const e = top ? top - 6 - (x / w) * 30 : -1; if (y < e) return 0; if (top && y < e + 9) return x > w * 0.4 ? LEAF : INK; if (top && y < e + 12) return INK; const q = (x - w) * 0.8 + (y - top) * 0.55; if (q > -w * 0.5 && q < -w * 0.06) return dots(x, y, (q + w * 0.5) / (w * 0.44) * 0.9, 10) ? MOSS : DEEP; return q >= -w * 0.06 && q < w * 0.1 && y < h ? MOSS : DEEP; });
    fill(s, [[0, h * 0.52], [w * 0.55, h * 0.46], [w, h * 0.62], [w, h], [0, h]], INK);
    if (him) { const k = Math.round(h * 0.6 / him.h), x0 = Math.round(w - him.w * k * 0.72), y0 = Math.round(h - him.h * k * 0.62); s.fill((x, y) => (y > h * 0.4 && him.get(Math.floor((x - x0) / k), Math.floor((y - y0) / k)) ? (s.d[y * w + x] === INK ? DEEP : INK) : 0)); }
    claws(s, w * 0.2, top + 96, far * 0.5, 9, INK); return s;
  },
  shard(w, h) { const s = new Sheet(w, h); fill(s, [[w * 0.3, 0], [w, 0], [w, h], [0, h]], LEAF); fill(s, [[w * 0.3, 0], [w, 0], [w, h], [0, h]], (x, y) => (dots(x, y, 1 - x / w * 1.3, 10) ? INK : 0)); claws(s, w * 0.74, h * 0.04, h * 0.95, 8, INK); fill(s, [[w * 0.24, h * 0.12], [w * 0.32, h * 0.1], [w * 0.2, h * 0.62], [w * 0.13, h * 0.64]], PALE); return s; },
  disc(s, id, state) {
    const n = s.w, on = state === 'on' || state === 'answer', off = state === 'cool' || state === 'empty', q = (id ?? '').length % 2, p: Pt[] = q ? [[9, 12], [n - 14, 7], [n - 8, n - 16], [16, n - 9]] : [[13, 8], [n - 8, 12], [n - 14, n - 9], [8, n - 14]];
    if (!off) fill(s, move(p, 4, 5), on ? PALE : LEAF); const e: Pt[][] = on ? [[[14, 24], [2, 1], [30, 10]], [[n - 32, 10], [n - 2, 0], [n - 10, 26]]] : []; const o = new Sheet(n, n); for (const a of [p, ...e]) fill(o, a, off ? INK : on ? LEAF : PALE); o.edge(off ? MOSS : INK, off ? 2 : 3); s.stamp(o);
    if (id && state !== 'empty') bigIcon(s, id, Math.round((n - 40) / 2), Math.round((n - 40) / 2), off ? FERN : INK, off ? INK : on ? LEAF : PALE); s.edge(INK, 2);
  },
  health(s, w, h, k) { const n = 6, sw = w / n; for (let i = 0; i < n; i++) { const x = B + i * sw, u = [0, 5, -3, 3, -2, 4][i], q = clamp(k * n - i), full: Pt[] = [[x + 10, B + u], [x + sw + 7, B + u - 2], [x + sw - 4, B + h + u], [x, B + h + u - 1]]; fill(s, full, DEEP); if (q > 0.05) { const f = inside(full), cutAt = x + (sw + 4) * q; s.fill((X, Y) => (f(X, Y) && (q >= 1 || X < cutAt + (B + h + u - Y) * 0.35 - Math.abs((Y % 12) - 6)) ? PALE : 0), x - 2, B - 6, x + sw + 10, B + h + 8); } } s.edge(INK, 4); },
  // four claws rake the screen from corner to corner and open until nothing is left; then what they tore falls away
  wipe(s, u, out) {
    const { w, h } = s, L = w + h * 0.5, n = 5;
    s.fill((x, y) => { const a = (x + y * 0.5) / L * n, i = Math.floor(a), f = a - i, along = (y - x * 0.35 + w * 0.35) / (h + w * 0.35); if (i < 0) return 0; const lag = [0.12, 0, 0.05, 0.16, 0.08][i % 5];
      if (!out) { const t = clamp((glide(u) * 1.35 - lag) / 1.05), reach = t * 2.4 - along * 1.05, half = clamp(reach) * 0.56, d = Math.abs(f - 0.5); return d < half - 0.07 ? INK : d < half ? (i % 2 ? LEAF : PALE) : 0; }
      const t = clamp((u * 1.3 - lag) / 1.1), half = 0.56 - ease(t) * 0.75 * (0.5 + (i % 2 ? along : 1 - along)) - t * 0.2, d = Math.abs(f - 0.5); return d < half - 0.07 ? INK : d < half ? (i % 2 ? PALE : LEAF) : 0; });
  },
  shout(s, text, t, life, grand, id) {
    // it goes the way it came: a claw opens it from end to end, and the halves fly apart
    const gone = clamp((t - life + 0.24) / 0.24); if (gone > 0) t = life - 0.25;
    if (grand) finisher(s, text, t); else call(s, text, t, id === 'paid' ? null : id);
    if (gone > 0) slash(s, gone);
  },
};
/** Cuts what is on the sheet along a slant and sends the two halves off to either side. */
function slash(s: Sheet, u: number) {
  const { w, h } = s, was = s.d.slice(), far = Math.round(clamp((u - 0.22) / 0.78) ** 2 * w * 1.15), part = u > 0.08 ? 3 : 0, line = (x: number) => h * 0.66 - (x / w) * h * 0.36; s.d.fill(0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = was[y * w + x]; if (c) { const up = y < line(x); s.set(x + (up ? far : -far), y + (up ? -part : part), c); } }
  const a = clamp(u / 0.2) * w * 1.1, b = clamp((u - 0.3) / 0.35) * w * 1.1; if (b < a) fill(s, [[b, line(b) - 1], [(a + b) / 2, line((a + b) / 2) - 3], [a, line(a)], [(a + b) / 2, line((a + b) / 2) + 3]], PALE);
}
/** Overshoots, then settles. */
export const spring = (u: number) => { const v = clamp(u) - 1; return 1 + 2.4 * v * v * v + 1.4 * v * v; };
/** A skill's name: three blades shoot in from the edge of the view one after another, its picture is thrown down on them, and the letters land. */
function call(s: Sheet, text: string, t: number, id: string | null) {
  const { w, h } = s, p = poster(text, false), cy = h * 0.56, end = p.w + 84, blade = (from: number, fat: number, dx: number, dy: number, c: number) => { const x = (end + dx + 14) * spring((t - from) / 0.13) - 14; if (t <= from || x < 0) return; fill(s, [[-9, cy + 5 - fat + dy], [x, cy - 5 - fat * 0.8 + dy], [x + 22, cy - 9 + dy], [x - 8, cy - 4 + fat * 0.8 + dy], [-9, cy + 5 + fat + dy]], c); };
  if (t < 0.12) { const x = ease(t / 0.07) * w; fill(s, [[0, cy + 4], [x, cy - 9], [x, cy - 7], [0, cy + 8]], PALE); }
  blade(0.03, 17, 24, 7, PALE); blade(0.06, 18, 12, 5, LEAF); s.edge(INK, 2); blade(0.09, 19, 0, 0, INK);
  const k = clamp((t - 0.12) / 0.09); if (id && k > 0) { const y = Math.round((1 - spring(k)) * -34) + cy - 27, o = new Sheet(w, h), q: Pt[] = [[8, y + 4], [54, y - 1], [51, y + 47], [12, y + 50]]; fill(o, move(q, 3, 4), LEAF); fill(o, q, PALE); bigIcon(o, id, 11, y + 4, INK, PALE); o.edge(INK, 2); s.stamp(o); }
  const l = new Sheet(w, h), tx = 60, ty = Math.round(cy - 27); p.from.forEach((a, n) => { const v = clamp((t - 0.14 - n * 0.011) / 0.09), b = p.from[n + 1] ?? p.w; if (v <= 0) return; const dy = Math.round((1 - spring(v)) * (n % 2 ? 30 : -30)); for (let j = 0; j < p.h; j++) for (let i = a; i < b; i++) if (p.on[j * p.w + i]) l.set(tx + i, ty + j + dy - Math.floor(i / 26) * 2, PALE); });
  const back = new Sheet(w, h); for (let n = 2; n > 0; n--) back.stamp(tone(l, FERN), n, n); back.stamp(l); back.edge(INK, 2); s.stamp(back);
}
/** The finisher's: the whole width of the view, with him looking out of it. */
function finisher(s: Sheet, text: string, t: number) {
  const { w, h } = s, large = fits(text, true, w), { w: tw, h: th, on } = poster(text, large), a = spring(t / 0.16), cy = h / 2, lean = 16, thick = h * 0.48, x1 = (w + 60) * a - 10, x0 = -40;
  if (x1 < 4) return;
  const slab = (d: number, e: number, k: number): Pt[] => [[x0 + d, cy + lean - thick * k + e], [x1 + d, cy - lean - thick * k * 1.12 + e], [x1 + d, cy - lean + thick * k + e], [x0 + d, cy + lean + thick * k * 0.9 + e]];
  fill(s, slab(6, 9, 1), LEAF); s.edge(INK, 3); const o = new Sheet(w, h); fill(o, slab(0, 0, 1), (x, y) => (dots(x, y, (x / w - 0.35) * 1.5, 12) ? LEAF : INK)); s.stamp(o);
  // for the finisher he looks out of the cut himself
  let drop = 0; if (mug) { const m = mug, k = Math.max(2, Math.round(h / 38)), slip = Math.round((1 - ease((t - 0.05) / 0.16)) * w * 0.4), mx = w - m.w * k * 0.98 + slip, tight = tw + w * 0.06 > mx + m.w * k * 0.38, my = cy - m.h * k * 0.39 - (tight ? thick * 0.5 : 0), f = inside(slab(0, 0, 0.98)); s.fill((x, y) => (f(x, y) ? m.get(Math.floor((x - mx) / k), Math.floor((y - my) / k)) : 0)); if (tight) { const low = cy + (large ? -8 : 0), o2 = new Sheet(w, h); fill(o2, [[-9, low + lean], [w + 9, low - lean], [w + 9, cy + thick - lean], [-9, cy + thick + lean]], INK); s.stamp(o2); drop = large ? 26 : 19; } }
  const tx = Math.round(w * 0.06), ty = Math.round(cy - (large ? 38 : 24)) + drop, l = new Sheet(w, h), show = clamp((t - 0.05) / 0.12) * (tw + 20), jump = Math.round((1 - ease((t - 0.05) / 0.12)) * -26);
  for (let j = 0; j < th; j++) for (let i = 0; i < tw && i < show; i++) if (on[j * tw + i]) l.set(tx + i + jump, ty + j - Math.round(Math.floor(i / 26) * 52 * lean / w) + lean * 0.5, PALE); const back = new Sheet(w, h); for (let k = 3; k > 0; k--) back.stamp(tone(l, FERN), k, k); back.stamp(l); back.edge(INK, 3); s.stamp(back);
}
/** His face, cut from a pose, for the finisher. */
export const setMug = (c: Sheet) => { mug = c; };
