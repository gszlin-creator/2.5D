/* The interface is drawn in square dots, like the world behind it. Everything here works on a small sheet of dots that the
   page then enlarges without smoothing. Colours come in ramps of a few flat tones, dark to light, never as gradients. */

export type Ramp = readonly number[];
const hex = (c: string) => (255 << 24 | parseInt(c.slice(5, 7), 16) << 16 | parseInt(c.slice(3, 5), 16) << 8 | parseInt(c.slice(1, 3), 16)) >>> 0;
export const ramp = (s: string): Ramp => s.split(' ').map((c) => hex('#' + c));

export const hash = (x: number, y = 0, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const seedOf = (t: string) => { let s = 5381; for (let i = 0; i < t.length; i++) s = Math.imul(s, 33) ^ t.charCodeAt(i); return (s >>> 0) % 9973; };
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const ease = (u: number) => 1 - (1 - clamp(u)) ** 3;
/** Slow, quick, slow. */
export const glide = (u: number) => { const v = clamp(u); return v * v * (3 - 2 * v); };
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
    const { w, h, d } = this, MAX = 250, left = new Uint8Array(w * h), right = new Uint8Array(w * h);
    // how far along its row the nearest drawn dot is, either way
    for (let y = 0, o = 0; y < h; y++, o += w) { for (let x = 0, k = MAX; x < w; x++) left[o + x] = k = d[o + x] ? 0 : Math.min(MAX, k + 1); for (let x = w - 1, k = MAX; x >= 0; x--) right[o + x] = k = d[o + x] ? 0 : Math.min(MAX, k + 1); }
    // and how far off one may be to edge this dot, in each row near it
    const rows: [number, number, number][] = []; for (let j = -n; j <= n + dy; j++) { const room = n > 1 ? n + 1 + dx + dy - Math.abs(j) : MAX; if (room >= 0) rows.push([j, Math.min(n + dx, room), Math.min(n, room)]); }
    for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o++) if (left[o]) for (const [j, before, after] of rows) { const Y = y - j; if (Y < 0 || Y >= h) continue; const q = Y * w + x; if (left[q] <= before || right[q] <= after) { d[o] = c; break; } }
    return this;
  }
  stamp(o: Sheet, x = 0, y = 0) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { const c = o.d[j * o.w + i]; if (c) this.set(x + i, y + j, c); } return this; }
  /** A line, one dot wide or fatter. */
  line(x0: number, y0: number, x1: number, y1: number, c: number, fat = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) for (let a = 0; a < fat; a++) for (let b = 0; b < fat; b++) this.set(x0 + (x1 - x0) * i / n + a, y0 + (y1 - y0) * i / n + b, c); return this; }
  to(c: HTMLCanvasElement) { if (c.width !== this.w || c.height !== this.h) { c.width = this.w; c.height = this.h; } c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(this.d.buffer as ArrayBuffer), this.w, this.h), 0, 0); return c; }
}
