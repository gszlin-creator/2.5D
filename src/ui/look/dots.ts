/* The interface is drawn in square dots, like the world behind it. Everything here works on a small sheet of dots that the
   page then enlarges without smoothing. Colours come in ramps of a few flat tones, dark to light, never as gradients. */

/** Size of a dot, in CSS pixels, and how far a drawing may hang over the edge of the thing it belongs to, in dots. */
export const DOT = 2, BLEED = 12;
export type Ramp = readonly number[];
const hex = (c: string) => (255 << 24 | parseInt(c.slice(5, 7), 16) << 16 | parseInt(c.slice(3, 5), 16) << 8 | parseInt(c.slice(1, 3), 16)) >>> 0;
export const ramp = (s: string): Ramp => s.split(' ').map((c) => hex('#' + c));
export const tone = (r: Ramp, v: number) => r[v <= 0 ? 0 : v >= 1 ? r.length - 1 : Math.floor(v * r.length)];

export const hash = (x: number, y = 0, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const wave = (x: number, s = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i, 7, s) * (1 - u) + hash(i + 1, 7, s) * u; };
export const noise = (x: number, y: number, s = 0) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
export const seedOf = (t: string) => { let s = 5381; for (let i = 0; i < t.length; i++) s = Math.imul(s, 33) ^ t.charCodeAt(i); return (s >>> 0) % 9973; };
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const ease = (u: number) => 1 - (1 - clamp(u)) ** 3;
/** Slow, quick, slow. */
export const glide = (u: number) => { const v = clamp(u); return v * v * (3 - 2 * v); };
/** Flat patches with straight edges: which patch, and how near its border. */
export function patch(x: number, y: number, size: number, s = 0): [id: number, border: number, ang: number] {
  const X = x / size, Y = y / size, i = Math.floor(X), j = Math.floor(Y); let a = 9, b = 9, id = 0, ax = 0, ay = 0, bx = 0, by = 0;
  for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const cx = i + p + 0.15 + hash(i + p, j + q, s) * 0.7, cy = j + q + 0.15 + hash(i + p, j + q, s + 1) * 0.7, d = (cx - X) ** 2 + (cy - Y) ** 2; if (d < a) { b = a; bx = ax; by = ay; a = d; ax = cx; ay = cy; id = hash(i + p, j + q, s + 2); } else if (d < b) { b = d; bx = cx; by = cy; } }
  const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1; return [id, ((ax + bx) / 2 - X) * dx / l * size + ((ay + by) / 2 - Y) * dy / l * size, (X * -dy + Y * dx) / l * size];
}

export type Pt = readonly [number, number];
/** How deep inside a shape with no dents a dot lies, and which of its sides is nearest. */
export function shape(p: readonly Pt[]) {
  const e = p.map(([x, y], i) => { const [u, v] = p[(i + 1) % p.length], l = Math.hypot(u - x, v - y) || 1; return [x, y, -(v - y) / l, (u - x) / l]; });
  return (x: number, y: number): [number, number] => { let d = 1e9, k = 0; for (let i = 0; i < e.length; i++) { const [a, b, nx, ny] = e[i], q = (x + 0.5 - a) * nx + (y + 0.5 - b) * ny; if (q < d) { d = q; k = i; } } return [d, k]; };
}

export class Sheet {
  d: Uint32Array;
  constructor(public w: number, public h: number) { this.w = w = Math.max(1, Math.ceil(w)); this.h = h = Math.max(1, Math.ceil(h)); this.d = new Uint32Array(w * h); }
  set(x: number, y: number, c: number) { x = Math.round(x); y = Math.round(y); if (c && x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  get(x: number, y: number) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[y * this.w + x]; }
  /** f gives a colour for each dot, or 0 to leave it. */
  fill(f: (x: number, y: number) => number, x0 = 0, y0 = 0, x1 = this.w, y1 = this.h) { x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(this.w, Math.ceil(x1)); y1 = Math.min(this.h, Math.ceil(y1)); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const c = f(x, y); if (c) this.d[y * this.w + x] = c; } return this; }
  /** Everything drawn so far gets an edge n dots wide, thicker below and to the right by dx, dy. */
  edge(c: number, n = 1, dx = 0, dy = 0) {
    const { w, h, d } = this, was = d.slice(); 
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (was[y * w + x]) for (let j = -n; j <= n + dy; j++) for (let i = -n; i <= n + dx; i++) { if (n > 1 && Math.abs(i) + Math.abs(j) > n + 1 + dx + dy) continue; const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < w && Y < h && !d[Y * w + X]) d[Y * w + X] = c; }
    return this;
  }
  stamp(o: Sheet, x = 0, y = 0) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { const c = o.d[j * o.w + i]; if (c) this.set(x + i, y + j, c); } return this; }
  /** A line, one dot wide or fatter. */
  line(x0: number, y0: number, x1: number, y1: number, c: number, fat = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) for (let a = 0; a < fat; a++) for (let b = 0; b < fat; b++) this.set(x0 + (x1 - x0) * i / n + a, y0 + (y1 - y0) * i / n + b, c); return this; }
  to(c: HTMLCanvasElement) { if (c.width !== this.w || c.height !== this.h) { c.width = this.w; c.height = this.h; } c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(this.d.buffer as ArrayBuffer), this.w, this.h), 0, 0); return c; }
}

/** Words in our gothic pixel letters, k dots of the sheet to each of the letters' own. */
const words = new Map<string, { w: number; h: number; on: Uint8Array }>();
export function lettering(t: string, k = 1) {
  const id = `${k}${t}`, had = words.get(id); if (had) return had;
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!, font = `${12.5 * k}px "Underdeep Gothic Pixel"`; g.font = font;
  const w = c.width = Math.ceil(g.measureText(t).width) + 2, h = c.height = 14 * k; g.font = font; g.fillText(t, 0, 10 * k);
  const im = g.getImageData(0, 0, w, h).data, on = new Uint8Array(w * h); for (let i = 0; i < on.length; i++) on[i] = +(im[i * 4 + 3] > 127);
  const out = { w, h, on }; if (document.fonts.check('12px "Underdeep Gothic Pixel"')) words.set(id, out); return out;
}
/** Letters in three flat bands, light at the top, like the numbers. rise: dots gained per dot across, taken in whole steps. */
export function write(s: Sheet, t: string, x: number, y: number, k: number, ink: Ramp, rise = 0, upto = 1) {
  const { w, h, on } = lettering(t, k), o = new Sheet(s.w, s.h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w * upto; i++) if (on[j * w + i]) o.set(x + i, y + j - Math.floor(i / 6 / k) * 6 * k * rise, ink[j < 3 * k ? 0 : j < 7 * k ? 1 : 2]);
  return o;
}
