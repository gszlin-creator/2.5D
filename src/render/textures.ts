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

/** Eight 32px tiles: two grasses, reeds gone to seed, fern, broad leaf, glowing bells, dry twigs, pale flowers.
    Mostly grey, so that each region can dye them. */
export function plantAtlas() {
  const s = new Paint(256, 32), r = rng(11), g = (v: number, w = 0): RGB => [v + w, v, v - w * 1.5];
  /** One stroke from the ground up, bending over, light on its upper side. */
  const blade = (o: number, x: number, h: number, bend: number, w: number, lo: number, hi: number, tip?: RGB) => {
    for (let y = 0; y < h; y++) { const k = y / h, cx = x + bend * k * k, t = Math.max(1, Math.round(w * (1 - k * 0.8))); for (let i = 0; i < t; i++) { const px = Math.round(cx + i); if (px > 0 && px < 31) s.set(o + px, 31 - y, tip && k > 0.72 ? tip : g(lo + (hi - lo) * k - (i ? 34 : 0) * +(bend >= 0) + (i ? 0 : -34) * +(bend < 0), 6)); } }
  };
  const leaf = (o: number, x: number, y: number, dx: number, dy: number, n: number, w: number, v: number) => { for (let i = 0; i < n; i++) { const k = i / n, q = Math.sin(k * 3.14) * w; for (let j = -Math.floor(q); j <= q; j++) { const px = Math.round(x + dx * i - dy * j), py = Math.round(y + dy * i + dx * j); if (px > 0 && px < 31 && py >= 0) s.set(o + px, py, g(j === 0 ? v - 45 : j < 0 ? v + 22 : v - 14, 5)); } } };
  for (let i = 0; i < 15; i++) blade(0, 4 + r() * 24, 14 + r() * 17, (r() - 0.5) * 16, 2.4, 74, 235);
  for (let i = 0; i < 17; i++) blade(32, 3 + r() * 26, 6 + r() * 11, (r() - 0.5) * 13, 2.4, 80, 225);
  for (let i = 0; i < 9; i++) { const x = 5 + r() * 22, h = 20 + r() * 11, b = (r() - 0.5) * 8; blade(64, x, h, b, 1.4, 90, 190); for (let k = 0; k < 9; k++) s.set(64 + Math.round(x + b * (1 - k * 0.05) + (k % 2)), Math.max(0, Math.round(32 - h + k)), g(k % 3 ? 235 : 180, 14)); }
  for (const [x, b, h] of [[9, -9, 22], [16, 1, 29], [22, 9, 23], [13, -5, 27]]) for (let y = 0; y < h; y++) { const k = y / h, cx = x + b * k * k, w = Math.sin(Math.min(1, k * 1.15 + 0.12) * 3.0) * 6; s.set(96 + Math.round(cx), 31 - y, g(100)); if (y % 2) for (let q = 1; q < w; q++) for (const d of [-1, 1]) { const px = Math.round(cx + d * q); if (px > 0 && px < 31) s.set(96 + px, Math.min(31, 31 - y + Math.round(q * 0.4)), g(110 + k * 90 + (d > 0 ? 28 : -8) - q * 6)); } }
  for (const [x, y, dx, dy, n, w, v] of [[15, 31, -0.75, -0.65, 17, 4, 150], [16, 31, 0.8, -0.6, 17, 4, 175], [16, 31, -0.25, -0.95, 24, 4.4, 190], [15, 31, 0.4, -0.9, 22, 4, 205], [16, 31, 0.95, -0.25, 14, 3.2, 130]]) leaf(128, x, y, dx, dy, n, w, v);
  for (let i = 0; i < 6; i++) { const x = 5 + r() * 21, h = 11 + r() * 15, b = (r() - 0.5) * 10; blade(160, x, h, b, 1.2, 70, 150); const X = 160 + Math.round(x + b), Y = Math.round(31 - h); for (let a = -2; a <= 2; a++) for (let c = 0; c < 4; c++) if (Math.abs(a) <= 1 + +(c > 0) - +(c > 2) * 0) s.set(X + a, Math.min(31, Y + c), c === 3 ? [200, 235, 220] : a < 0 ? [255, 255, 245] : [225, 245, 235]); }
  for (let i = 0; i < 7; i++) { let x = 6 + r() * 20, y = 31, a = -1.57 + (r() - 0.5) * 1.2; for (let k = 0; k < 22; k++) { s.set(192 + Math.round(x), Math.round(y), g(90 + k * 4, 14)); x += Math.cos(a) * 0.9; y += Math.sin(a) * 0.9; if (r() < 0.2) a += (r() - 0.5) * 1.5; if (x < 1 || x > 30 || y < 0) break; } }
  for (let i = 0; i < 5; i++) blade(224, 5 + r() * 22, 8 + r() * 12, (r() - 0.5) * 10, 2, 80, 170);
  for (let i = 0; i < 7; i++) { const x = 226 + Math.floor(r() * 25), y = 2 + Math.floor(r() * 15); for (const [a, b] of [[1, 0], [0, 1], [2, 1], [1, 2]]) { s.set(x + a, y + b, [250, 246, 232]); s.set(x + a + (a > 1 ? 1 : a < 1 ? -1 : 0), y + b + (b > 1 ? 1 : b < 1 ? -1 : 0), [214, 210, 206]); } s.set(x + 1, y + 1, [236, 190, 96]); for (let k = y + 4; k < 32; k++) if (!s.get(x + 1, k)) s.set(x + 1, k, g(105)); }
  return tex(s.canvas());
}

/** A spray of real leaves with a rib down each, white-based so that each bush can dye it. */
export function leafCard() {
  const s = new Paint(40, 40), r = rng(5);
  for (let i = 0; i < 19; i++) {
    const q = r() * 6.28, d = Math.sqrt(r()) * 13, x = 20 + Math.cos(q) * d, y = 20 + Math.sin(q) * d, a = q + (r() - 0.5) * 1.6, n = 8 + r() * 5, v = 165 + r() * 60, c = Math.cos(a), e = Math.sin(a);
    for (let k = 0; k < n; k += 0.5) { const w = Math.sin((k / n) * 3.0 + 0.1) * 3; for (let j = -w; j <= w; j += 0.5) { const t = Math.abs(j) < 0.4 ? v - 50 : j > 0 ? v + 25 : v - 12; s.set(x + c * (k - n / 2) - e * j, y + e * (k - n / 2) + c * j, [t, t, t - 8]); } }
  }
  return tex(s.canvas());
}

export function noiseTile(hexes: string[], w = 32, h = 32, stretch = 1, seed = 3) {
  const s = new Paint(w, h), r = rng(seed), c = ramp(...hexes);
  for (let y = 0; y < h; y++) for (let x = 0; x < w;) { const n = 1 + Math.floor(r() * 3 * stretch), k = c[Math.floor(r() * c.length)]; for (let i = 0; i < n; i++, x++) s.set(x, y, k); }
  return tex(s.canvas(), true);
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

