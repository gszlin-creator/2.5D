import { Sheet, hash, ramp } from '../look/dots';
import { disc, hatch, star, sun, vine } from '../look/fable';
import { LEVELS } from './art';

/* The storybook's scenery, in the colours of each level: the picture at the head of a page, the sun that turns in it, and the wheel and vines
   behind a page that lies deeper. Painted once, a little after the game is up, and handed to book.css as pictures like everything in art.ts. */
const [INK, GOLD, BRASS, BRIGHT, CREAM] = ramp('060d0c d6a038 7a4e1a ffdf8a f8e8c0'), TAU = Math.PI * 2;
/** The size of the picture at the head of a page, in its own dots of 2px, and where the ground lies in it. It is laid from the right, so a narrow page sees the end with the sun. */
const W = 700, H = 64, ground = (x: number) => H - 8 - 5 * Math.sin((x - W) / 74) * ((W - x) / 260 + 0.25 > 1 ? 1 : (W - x) / 260 + 0.25);
/** What stands on the horizon: crooked roofs above ground, toadstools in the cabinet, a curtain in the velvet, clouds at night. */
function horizon(s: Sheet, n: number, face: number, rule: number, light: number) {
  for (let i = 0; i < 46; i++) {
    const x = W - 12 - i * 16 - hash(i, n) * 9, g = ground(x) + 2, t = 7 + hash(i, n, 2) * 17;
    if (n === 1) { const w = 5 + hash(i, 3) * 6, lean = (hash(i, 4) - 0.5) * 0.5; s.fill((a, b) => { const q = a - x - (g - b) * lean, up = g - b; return up < 0 || up > t ? 0 : up < t * 0.6 ? (Math.abs(q) < w ? (Math.abs(q - 2) < 1.5 && up > 3 && up < 7 ? GOLD : face) : 0) : Math.abs(q) < (w + 3) * (1 - (up - t * 0.6) / (t * 0.4)) ? rule : 0; }, x - 24, g - t - 1, x + 25, g + 1); }
    else if (n === 2) { const r = 4 + hash(i, 3) * 6; s.fill((a, b) => (Math.abs(a - x) < 1.6 + (b > g - 3 ? 1 : 0) ? face : 0), x - 4, g - t, x + 5, g + 1); s.fill((a, b) => { const v = (g - t + 2 - b) / (r * 0.8), q = (a - x) / r; return v < 0 || v * v + q * q > 1 ? 0 : hash(a >> 1, b >> 1, i) > 0.86 ? light : rule; }, x - r - 1, g - t - r, x + r + 2, g - t + 3); }
    else if (n === 4 && i % 2) { const y = 12 + hash(i, 6) * 34, l = 12 + hash(i, 7) * 20; for (let k = 0; k < 4; k++) disc(s, x + (k - 1.5) * l * 0.34, y - (k % 3 ? 2 : 0), 3 + (k % 3) * 2, (a, b) => (b > y ? 0 : hatch(a, b, (y - b) / 9, 4) ? rule : face)); }
  }
  if (n === 3) s.fill((x, y) => { const q = ((W - x) % 92) / 92, low = 6 + Math.sin(q * Math.PI) * 15, d = low - y; return d < 0 ? 0 : d < 1.2 ? GOLD : d < 2.4 ? BRASS : Math.sin(q * 20 + y * 0.16) > 0.2 ? rule : face; });
}
/** The head of a page: sky, stars, what stands on the horizon, and a gold-edged hill for him to stand behind. */
function picture(n: number, [face, shade, rule, light]: readonly number[]) {
  const s = new Sheet(W, H).fill((x, y) => (y > ground(x) ? 0 : hatch(x, y, y / H * 0.9 - 0.1, 5) ? face : shade));
  for (let i = 0; i < 90; i++) { const x = hash(i, n, 7) * W, y = hash(i, n, 8) * (H - 22); star(s, x, y, 1 + hash(i, n, 9) ** 3 * 6, i % 5 ? rule : light); }
  horizon(s, n, face, rule, light);
  return s.fill((x, y) => { const d = y - ground(x); return d < -1 ? 0 : d < 0 ? INK : d < 2 ? GOLD : d < 3 ? INK : d < 4 ? BRASS : d < 5 ? INK : 0; });
}
/** Four drawings of one sun, each a little further round, so that it turns when they are shown by turns. */
function suns([face, , rule]: readonly number[]) {
  const N = 66, c = N / 2, out = new Sheet(N * 4, N); for (let f = 0; f < 4; f++) { const s = new Sheet(N, N); sun(s, c, c, 19, 32, 20, (f / 4) * (TAU / 10), GOLD, BRASS); disc(s, c, c, 22, (a, b, q) => (q > 21 ? INK : q > 19 ? BRIGHT : hatch(a, b, (b - c) / 40 + 0.3) ? face : rule)); s.edge(INK, 1); out.stamp(s, f * N, 0); } return out;
}
/** The moon he has helped himself to. It lies in front of his feet, so that he sits in it. */
function moon() {
  const N = 66, c = N / 2, r = 25, s = new Sheet(N, N); disc(s, c, c, r, (a, b, q) => (Math.hypot(a - c - 2, b - c + 11) < r ? 0 : q > r - 1.3 ? BRASS : hatch(a, b, (b - c) / r * 1.5 - 0.85, 4) ? GOLD : CREAM));
  for (const [x, y, k] of [[-8, 18, 2.4], [5, 20, 2.8], [14, 13, 2]]) disc(s, c + x, c + y, k, (_a, _b, q) => (q > k - 1 ? BRASS : GOLD)); return s.edge(INK, 1);
}
/** An astronomer's wheel, for the wall of a page that lies deeper. Only its left half is ever seen. */
function wheel([face, shade, rule]: readonly number[]) {
  const N = 190, R = N - 4, s = new Sheet(N, N * 2).fill((x, y) => {
    const dx = x - N + 20, dy = y - N, r = Math.hypot(dx, dy) / R, a = (Math.atan2(dy, dx) / TAU + 1) * 72, line = (q: number, t = 0.004) => Math.abs(r - q) < t;
    return line(0.99, 0.006) || line(0.945) || line(0.79) || line(0.5) || line(0.47) || (r > 0.945 && r < 0.99 && a % 1 < 0.2) || (r > 0.79 && r < 0.945 && a % 6 < 0.13) || (r > 0.5 && r < 0.79 && Math.abs((a % 12) - 6) < (0.79 - r) * 6) ? face : 0;
  });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.3, x = N - 20 + Math.cos(a) * R * 0.867, y = N + Math.sin(a) * R * 0.867; disc(s, x, y, 9, (p, q) => (Math.hypot(p - x + (i - 4) * 4, q - y) < 9 ? face : shade)); }
  for (let i = 0; i < 22; i++) star(s, hash(i, 1, 5) * N, hash(i, 2, 5) * N * 2, 1 + hash(i, 3, 5) ** 3 * 6, rule); return s;
}
const climber = ([, , rule]: readonly number[], side: number) => { const s = new Sheet(74, 190); vine(s, side > 0 ? 3 : 70, 190, -Math.PI / 2, 176, 1, rule, side, 1); return s; };

const url = (s: Sheet) => { const c = document.createElement('canvas'); s.to(c); return `url(${c.toDataURL()})`; };
/** Paints all of it, a level at a time so that the game never stops for it. */
export function scenery() {
  const e = document.createElement('style'); document.head.append(e);
  const one = (i: number) => { const L = LEVELS[i], n = i + 1, l = [`--scene${n}:${url(picture(n, L))}`, `--sun${n}:${url(suns(L))}`]; if (i) l.push(`--wheel${n}:${url(wheel(L))}`, `--vine${n}:${url(climber(L, 1))}`, `--ivy${n}:${url(climber(L, -1))}`); e.append(`:root{${l.join(';')}}`); if (i < 3) setTimeout(() => one(i + 1), 60); };
  e.append(`:root{--moon:${url(moon())}}`); one(0);
}
