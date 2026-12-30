import * as THREE from 'three';
import { Paint, ramp, type RGB } from './paint';

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; let t = s ^ (s >>> 12); t = Math.imul(t, 0x297a2d39); return ((t ^ (t >>> 15)) >>> 0) / 4294967296; };
}

export function tex(src: HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(src);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = repeat ? THREE.NearestMipmapLinearFilter : THREE.NearestFilter;
  t.generateMipmaps = repeat;
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Eight 16px tiles: two grasses, wheat, then red, yellow, violet, blue and white flowers. */
export function plantAtlas() {
  const s = new Paint(128, 16), r = rng(11);
  const g = (v: number): RGB => [v, v, v];
  const blades = (o: number, n: number, lo: number, hi: number, c: (k: number) => RGB) => {
    for (let i = 0; i < n; i++) {
      const x = o + 1 + Math.floor(r() * 13), h = lo + Math.floor(r() * (hi - lo)), tint = 0.82 + r() * 0.18;
      for (let y = 0; y < h; y++) { const k = c(y / h).map((v) => v * tint) as RGB; s.set(x, 15 - y, k); s.set(x + 1, 15 - y, k.map((v) => v * 0.88) as RGB); }
    }
  };
  blades(0, 9, 5, 14, (k) => g(105 + k * 150));
  blades(16, 7, 3, 9, (k) => g(105 + k * 140));
  blades(32, 7, 8, 16, (k) => (k > 0.55 ? [255, 226, 150] : [170, 178, 96]));
  const petals: [RGB, RGB][] = [[[236, 62, 48], [150, 26, 38]], [[255, 216, 62], [220, 142, 24]], [[190, 112, 236], [116, 58, 176]], [[104, 142, 255], [54, 78, 196]], [[255, 250, 236], [206, 196, 206]]];
  petals.forEach(([hi, lo], i) => {
    const o = 48 + i * 16;
    blades(o, 5, 4, 9, (k) => [70 + k * 50, 120 + k * 60, 50]);
    for (let n = 0; n < 5; n++) {
      const x = o + 2 + Math.floor(r() * 10), y = 2 + Math.floor(r() * 7);
      s.set(x + 1, y, hi); s.set(x, y + 1, hi); s.set(x + 1, y + 1, i === 1 ? lo : [255, 236, 150]); s.set(x + 2, y + 1, hi); s.set(x + 1, y + 2, lo); s.set(x, y, lo); s.set(x + 2, y + 2, lo);
    }
  });
  return tex(s.canvas());
}

/** A loose handful of square leaves, white-based so each tree can tint it. */
export function leafCard() {
  const s = new Paint(20, 20), r = rng(5);
  for (let i = 0; i < 26; i++) {
    const q = r() * 6.28, d = Math.sqrt(r()) * 7.6, x = Math.floor(10 + Math.cos(q) * d - 1), y = Math.floor(10 + Math.sin(q) * d - 1);
    const v = 170 + Math.floor(r() * 3) * 40, n = 2 + Math.floor(r() * 2);
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) s.set(x + a, y + b, [v, v, v]);
  }
  return tex(s.canvas());
}

export function noiseTile(hexes: string[], w = 32, h = 32, stretch = 1, seed = 3) {
  const s = new Paint(w, h), r = rng(seed), c = ramp(...hexes);
  for (let y = 0; y < h; y++) for (let x = 0; x < w;) { const n = 1 + Math.floor(r() * 3 * stretch), k = c[Math.floor(r() * c.length)]; for (let i = 0; i < n; i++, x++) s.set(x, y, k); }
  return tex(s.canvas(), true);
}

export function roofTile(hexes: string[]) {
  const s = new Paint(32, 32), r = rng(8), c = ramp(...hexes);
  for (let row = 0; row < 4; row++) for (let i = -1; i < 5; i++) {
    const x0 = i * 8 + (row % 2) * 4, k = Math.floor(r() * (c.length - 2)) + 1;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) s.set((x0 + x + 32) % 32, row * 8 + y, y === 7 || x === 7 ? c[0] : y < 2 ? c[Math.min(c.length - 1, k + 1)] : c[k]);
  }
  return tex(s.canvas(), true);
}

/** Timber-framed plaster wall with a window; `lit` returns only the window, for the night glow. */
export function wall(lit: boolean) {
  const s = new Paint(64, 40), r = rng(9);
  const pl = ramp('c8b490', 'd8c6a0', 'e6d6b0'), wd = ramp('3c2420', '583830', '70483a'), st = ramp('565468', '6e6c7a', '88868c');
  const none: RGB = [0, 0, 0];
  for (let y = 0; y < 40; y++) for (let x = 0; x < 64; x++) {
    const beam = x < 3 || x > 60 || y < 3 || (x > 30 && x < 34) || (y > 15 && y < 18) || Math.abs(x - 3 - (y - 18)) < 1.5 && y > 17 && x < 30;
    const base = y > 32;
    s.set(x, y, lit ? none : base ? st[Math.floor(r() * 3) * +(((x + (y > 36 ? 4 : 0)) % 9) > 0 && y !== 36)] : beam ? wd[Math.floor(r() * 3)] : pl[Math.floor(r() * 3)]);
  }
  for (const wx of [12, 42]) for (let y = 6; y < 16; y++) for (let x = wx; x < wx + 11; x++) {
    const frame = y === 6 || y === 15 || x === wx || x === wx + 10 || x === wx + 5 || y === 10;
    s.set(x, y, frame ? (lit ? none : wd[0]) : lit ? [255, 190, 90] : [255, 214, 130]);
  }
  if (!lit) for (let y = 19; y < 38; y++) for (let x = 40; x < 53; x++) s.set(x, y, y === 19 || x === 40 || x === 52 || x % 4 === 0 ? wd[0] : wd[1]);
  return tex(s.canvas());
}

/** Round flagstone floor, laid in rings. */
export function flagstones() {
  const n = 192, s = new Paint(n, n), r = rng(21);
  const c = ramp('33333c', '40424a', '4c4e54', '5a5a5c'), gap = ramp('1c1a1e', '2e3420');
  const rings = [0, 12, 28, 46, 64, 82, 96].map((x) => x);
  const cut = rings.map((_, i) => ({ k: i < 1 ? 1 : 5 + i * 3, o: r() * 6.28 }));
  const tone = new Map<string, number>();
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x - n / 2 + 0.5, dy = y - n / 2 + 0.5, wob = Math.sin(dx * 0.21) * 1.2 + Math.sin(dy * 0.17) * 1.2, d = Math.hypot(dx, dy) + wob;
    if (Math.hypot(dx, dy) > 95 + Math.sin(Math.atan2(dy, dx) * 23) * 1.6) continue;
    let i = 0; while (i < 5 && d >= rings[i + 1]) i++;
    const { k, o } = cut[i], a = ((Math.atan2(dy, dx) + o + 12.57) / 6.283) * k, f = a % 1, side = Math.min(f, 1 - f) * (6.283 / k) * d;
    const id = `${i}:${Math.floor(a) % k}`;
    if (!tone.has(id)) tone.set(id, Math.floor(r() * 3));
    const edge = d - rings[i] < 1.3 || (k > 1 && side < 0.8);
    const inlay = Math.abs(d - 55) < 0.7 || Math.abs(d - 60) < 0.7 || (Math.abs(d - 57) < 9 && Math.min(Math.abs(dx), Math.abs(dy)) < 0.8);
    s.set(x, y, inlay && r() > 0.15 ? [150, 104, 52] : edge ? gap[+(r() > 0.7)] : c[Math.min(3, tone.get(id)! + +(r() > 0.84))]);
  }
  return tex(s.canvas());
}

export function crescent() {
  const s = new Paint(48, 48);
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
    const a = Math.hypot(x - 22, y - 24), b = Math.hypot(x - 15, y - 24);
    if (a < 22 && b > 21) s.set(x, y, a < 19.5 ? [255, 255, 255] : [150, 226, 255]);
  }
  return tex(s.canvas());
}

export function ringTex() {
  const s = new Paint(48, 48);
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const a = Math.hypot(x - 23.5, y - 23.5); if (a < 23 && a > 19.5) s.set(x, y, [255, 255, 255]); }
  return tex(s.canvas());
}

export function softGlow() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!, q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,.32)'); q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** Torn red cloth with the scales on it, the one emblem everything here answers to. */
export function banner() {
  const s = new Paint(28, 56), r = rng(8), gold: RGB = [190, 134, 62];
  for (let x = 0; x < 28; x++) { const end = 40 + Math.floor(r() * 14) - (x % 7 === 3 ? 9 : 0); for (let y = 0; y < end; y++) { const k = (x % 6 < 2 ? 0.72 : 1) * (0.85 + r() * 0.25), edge = x < 2 || x > 25 || y < 2; s.set(x, y, edge ? [112 * k, 74 * k, 40 * k] : [98 * k, 34 * k, 28 * k]); } }
  const dot = (x: number, y: number) => s.set(x, y, gold);
  for (let y = 9; y < 28; y++) dot(14, y);
  for (let x = 6; x < 23; x++) dot(x, 12);
  for (const c of [6, 22]) { for (let i = 0; i < 7; i++) { dot(c - Math.floor(i / 2), 13 + i); dot(c + Math.floor(i / 2), 13 + i); } for (let x = -4; x < 5; x++) { dot(c + x, 20); if (Math.abs(x) < 3) dot(c + x, 21); } }
  for (let x = 10; x < 19; x++) dot(x, 28);
  return tex(s.canvas());
}

export function tollSign() {
  const s = new Paint(36, 20), r = rng(3), glyph: Record<string, string> = { T: '111010010010010', O: '111101101101111', L: '100100100100111' };
  for (let y = 0; y < 20; y++) for (let x = 0; x < 36; x++) { const k = (y % 7 === 6 ? 0.5 : 1) * (0.8 + r() * 0.3); s.set(x, y, [92 * k, 66 * k, 46 * k]); }
  [...'TOLL'].forEach((c, n) => { for (let i = 0; i < 15; i++) if (glyph[c][i] === '1') for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) s.set(3 + n * 8 + (i % 3) * 2 + a, 4 + Math.floor(i / 3) * 2 + b, [214, 190, 140]); });
  return tex(s.canvas());
}
