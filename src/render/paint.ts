/** A tiny pixel painter: shaded shapes on a grid, then a dark outline. All game sprites come from it. */
export type RGB = [number, number, number];
/** Dark to light. */
export type Ramp = RGB[];
export const ramp = (...hex: string[]): Ramp =>
  hex.map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB);

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export class Paint {
  readonly d: (RGB | null)[];
  constructor(readonly w: number, readonly h: number) { this.d = new Array(w * h).fill(null); }

  set(x: number, y: number, c: RGB | null) {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
    return this;
  }
  get(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : null; }

  /** light runs 0..1; a little ordered dither keeps bands from looking vector-smooth. */
  tone(r: Ramp, light: number, x: number, y: number): RGB {
    const b = BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5;
    return r[Math.max(0, Math.min(r.length - 1, Math.floor(light * r.length + b * 0.35)))];
  }

  ell(cx: number, cy: number, rx: number, ry: number, r: Ramp, keep?: (x: number, y: number) => boolean) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const nx = (x - cx) / (rx + 0.01), ny = (y - cy) / (ry + 0.01), q = nx * nx + ny * ny;
      if (q > 1 || (keep && !keep(x, y))) continue;
      const nz = Math.sqrt(1 - q);
      this.set(x, y, this.tone(r, 0.42 - nx * 0.28 - ny * 0.42 + nz * 0.2, x, y));
    }
    return this;
  }

  poly(pts: number[], r: Ramp, from = 0.85, to = 0.2) {
    const n = pts.length / 2;
    const ys = pts.filter((_, i) => i % 2), xs = pts.filter((_, i) => !(i % 2));
    const [y0, y1, x0, x1] = [Math.min(...ys), Math.max(...ys), Math.min(...xs), Math.max(...xs)];
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      let inside = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const xi = pts[i * 2], yi = pts[i * 2 + 1], xj = pts[j * 2], yj = pts[j * 2 + 1];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (!inside) continue;
      const k = ((x - x0) / (x1 - x0 + 1)) * 0.5 + ((y - y0) / (y1 - y0 + 1)) * 0.5;
      this.set(x, y, this.tone(r, from + (to - from) * k, x, y));
    }
    return this;
  }

  line(x0: number, y0: number, x1: number, y1: number, t: number, r: Ramp, light = 0.6) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1;
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
      for (let a = 0; a < t; a++) for (let b = 0; b < t; b++) {
        this.set(x + a - (t - 1) / 2, y + b - (t - 1) / 2, this.tone(r, light - (a + b) * 0.12, Math.round(x + a), Math.round(y + b)));
      }
    }
    return this;
  }

  /** Dots given as rows of text; '.' is empty and digits pick a tone. */
  stamp(x: number, y: number, rows: string[], r: Ramp) {
    rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') this.set(x + i, y + j, r[+c]); }));
    return this;
  }

  outline(dark = 0.26) {
    const add: [number, number, RGB][] = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.get(x, y)) continue;
      const n = this.get(x, y - 1) ?? this.get(x, y + 1) ?? this.get(x - 1, y) ?? this.get(x + 1, y);
      if (n) add.push([x, y, [n[0] * dark + 6, n[1] * dark + 4, n[2] * dark + 14]]);
    }
    for (const [x, y, c] of add) this.set(x, y, c);
    return this;
  }

  canvas(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = this.w; c.height = this.h;
    const g = c.getContext('2d')!;
    const im = g.createImageData(this.w, this.h);
    this.d.forEach((p, i) => { if (p) im.data.set([p[0], p[1], p[2], 255], i * 4); });
    g.putImageData(im, 0, 0);
    return c;
  }
}
