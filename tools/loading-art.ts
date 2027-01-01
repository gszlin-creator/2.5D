import { Sheet, hash, ramp } from '../src/ui/look/dots';
import { disc, hatch, star, sun, vine } from '../src/ui/look/fable';
import { LEVELS } from '../src/ui/book/art';

/* What is painted on the loading page (src/ui/book/loading.ts). Painted here once and kept in two small files by tools/loading.mjs,
   because the page has to be up before any of the game's own code is. Every strip meets itself end to end. In dots of 2px. */
const [INK, GOLD, BRASS, BRIGHT, CREAM] = ramp('060d0c d6a038 7a4e1a ffdf8a f8e8c0'), [SOIL, CLOD, STONE, BONE, CAP, SPOT] = ramp('1c1309 2e1f10 4a3a22 c8b88a a5452f f2d9a0'), TAU = Math.PI * 2;
type Level = readonly number[];
/** Puts a thing on a strip, and again a whole strip away if it hangs over an end. */
const on = (s: Sheet, t: Sheet, x: number, y: number) => { for (const k of [-1, 0, 1]) if (x + k * s.w < s.w && x + k * s.w + t.w > 0) for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) { const c = t.d[j * t.w + i]; if (c) s.set(x + k * s.w + i, y + j, c); } };

/** A crooked house standing on its own feet, in the middle of a sheet of its own. kind: 0 a pointed roof, 1 a dome, 2 a chimney and a flat top. */
function house(seed: number, [face, shade, rule, light]: Level, tall: number, lit: number, kind = seed % 3) {
  const w = 20 + Math.floor(hash(seed, 1) * 14), s = new Sheet(w + 34, tall + 30), c = s.w / 2, lean = (hash(seed, 2) - 0.5) * 0.24, mid = (y: number) => c + (s.h - y) * lean, body = tall * 0.68, roof = s.h - body;
  s.fill((x, y) => { const q = x - mid(y), up = s.h - y, half = w / 2 + (up > body * 0.55 ? 2 : 0); if (up > body || Math.abs(q) > half) return 0; return Math.abs(up - body * 0.55) < 1 ? rule : q > half * 0.35 && hatch(x, y, 0.55, 4) ? shade : face; });
  const r = w / 2 + 5, high = s.h - body - 8;
  s.fill((x, y) => { const q = x - mid(y), up = roof - y; if (up < 0) return 0; if (up < 2) return Math.abs(q) < r ? light : 0;
    if (kind === 1) { const v = up / (r * 0.95); return v * v + (q / r) ** 2 < 1 ? (q > 0 && hatch(x, y, 0.6, 4) ? face : rule) : Math.abs(q) < 1 && up < r * 1.4 ? light : 0; }
    if (kind === 2) { if (up < 8) return Math.abs(q) < r - up * 0.5 ? rule : 0; return Math.abs(q + w * 0.2) < 3 && up < 20 ? (up > 17 ? light : face) : 0; }
    const bend = Math.sin((up / high) * 2.4) * 5 * Math.sign(lean || 1); return Math.abs(q - bend) < r * (1 - up / high) ** 0.8 ? (Math.floor(up / 3) % 2 && hatch(x, y, 0.35, 5) ? face : rule) : 0; });
  const rows = Math.max(1, Math.floor(body / 17)), cols = w > 25 ? 3 : 2;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const y = s.h - 10 - j * 16, x = Math.round(mid(y) + (i - (cols - 1) / 2) * (w / cols)), glow = hash(seed, i, j) < lit; s.fill((a, b) => { const d = Math.hypot(a + 0.5 - x, Math.min(0, b - (y - 4))); return d < 2.6 && b <= y ? (glow ? (b === y - 2 || a === x ? BRASS : BRIGHT) : shade) : d < 3.8 && b <= y + 1 ? (glow ? GOLD : rule) : 0; }, x - 5, y - 9, x + 6, y + 2); }
  return s.edge(INK, 1);
}
const flip = (t: Sheet) => { const o = new Sheet(t.w, t.h); o.fill((x, y) => t.get(x, t.h - 1 - y)); return o; };

/** What hangs from the roof of the world: rock, and the houses that got stuck on the way down. */
function hanging(n: number, L: Level) {
  const s = new Sheet(360, 128), [face, shade, rule] = L, low = (x: number) => 15 + 8 * Math.sin((x / 360) * TAU * 2 + n) + 5 * Math.sin((x / 360) * TAU * 7);
  for (const [i, x] of [20, 118, 196, 292].entries()) { const t = flip(house(41 + i + n * 7, L, 44 + hash(i, n) * 36, 0.75, i === 1 ? 0 : i % 3)); on(s, t, x, 14); }
  for (const [x, y] of [[92, 66], [176, 84], [270, 58], [346, 74]]) { s.fill((a, b) => (b % 4 < 3 && a === x ? BRASS : 0), x, 0, x + 1, y); on(s, lamp(true), x - 6, y); }
  s.fill((x, y) => { const d = low(x) + (hash(x >> 3, 0, n) * 5) - y; return d < 0 ? 0 : d < 1 ? INK : d < 2.5 ? rule : hatch(x, y, d / 26, 5) ? shade : face; }); return s;
}
/** A lamp on a chain: one dark, one lit. */
function lamp(lit: boolean) { const s = new Sheet(13, 19); s.fill((x, y) => { const q = Math.abs(x - 6); if (y < 3) return q < 1 ? GOLD : 0; if (y < 6) return q < y - 1 ? GOLD : 0; if (y < 14) return q > 4 ? 0 : q === 4 ? BRASS : lit ? (Math.hypot(q, (y - 10) * 0.8) < 2.4 ? CREAM : BRIGHT) : 0xff1a130b; return y < 16 ? (q < 5 ? GOLD : 0) : q < 17 - y ? BRASS : 0; }); return s.edge(INK, 1); }

/** The far side: a hill of crooked roofs, or a city going up in steps. */
function far(n: number, L: Level) {
  const s = new Sheet(360, 150), [face, shade, rule] = L, up = (x: number) => 30 + 13 * Math.sin((x / 360) * TAU * 2 + 1) + 6 * Math.sin((x / 360) * TAU * 5);
  const dim: Level = [shade, INK, face, rule], rows = n === 4 ? [[0.9, 15, dim], [0.3, 15, L]] as const : [[0.7, 9, dim], [0.1, 8, L]] as const;
  for (const [lift, many, tone] of rows) for (let i = 0; i < many; i++) { const x = (i + hash(i, n, 3) * 0.5) * (360 / many), tall = (n === 4 ? 44 : 34) + hash(i, n, 4) * (n === 4 ? 46 : 30), t = house(i + n * 11 + Math.round(lift * 10), tone, tall, tone === dim ? 0.3 : 0.6); on(s, t, Math.round(x - t.w / 2), Math.round(150 - up(x) - lift * 24 - t.h + 6)); }
  if (n === 4) for (const x of [70, 250]) s.fill((a, b) => { const q = (a - x) / 46, arch = 62 + q * q * 20; return Math.abs(q) > 1 ? 0 : b > arch && b < arch + 2 ? GOLD : b >= arch + 2 && b < arch + 6 ? rule : 0; }, x - 46, 50, x + 47, 92);
  s.fill((x, y) => { const d = y - (150 - up(x)); return d < 0 ? 0 : d < 1 ? INK : d < 2 ? rule : hatch(x, y, 0.55 - d / 60, 5) ? face : shade; }); return s;
}

/** What he walks past, and the ground cut open under it. */
function near(n: number, L: Level) {
  const W = 468, s = new Sheet(W, 150), [face, shade, rule, light] = L, G = 92;
  const thing = (x: number, w: number, h: number, f: (q: number, up: number, a: number, b: number) => number) => { const t = new Sheet(w + 2, h + 2); t.fill((a, b) => f(a - w / 2, h - b, a, b)); t.edge(INK, 1); on(s, t, x - (w >> 1), G - h); };
  const post = (x: number) => { thing(x, 16, 74, (q, up) => (up < 4 ? (Math.abs(q) < 5 - up * 0.6 ? BRASS : 0) : up < 56 ? (Math.abs(q) < 1.4 ? (up % 13 < 2 ? GOLD : BRASS) : 0) : 0)); on(s, lamp(true), x - 6, G - 74); };
  const shroom = (x: number, r: number) => thing(x, r * 2 + 2, r * 2 + 4, (q, up, a, b) => { if (up < r + 2) return Math.abs(q) < r * 0.28 + (up < 3 ? 1 : 0) ? (q > 0 ? BONE : CREAM) : 0; const v = (up - r - 1) / (r + 1); return v * v + (q / r) ** 2 > 1 ? 0 : hash(a >> 1, b >> 1, x) > 0.84 ? SPOT : q > r * 0.3 && hatch(a, b, 0.5, 4) ? 0xff18225f : CAP; });
  const sign = (x: number) => thing(x, 34, 38, (q, up) => { for (const [y, way] of [[28, 1], [18, -1]]) { const d = Math.abs(up - y), e = q * way; if (d < 4.5 && e > -7 && e < 15 - d) return d > 3 ? BRASS : e > 0 && e < 9 && d < 1 ? BRASS : GOLD; } return Math.abs(q) < 1.6 && up < 36 ? BRASS : 0; });
  const grave = (x: number) => thing(x, 20, 26, (q, up, a, b) => { const k = q - up * 0.12; if (Math.abs(k) > 7.5 || Math.hypot(k, Math.max(0, up - 15)) > 8) return 0; return (Math.abs(k) < 0.8 && up > 9 && up < 20) || (Math.abs(up - 16) < 0.8 && Math.abs(k) < 3.5) ? shade : k > 3 && hatch(a, b, 0.5, 4) ? face : light; });
  const eyes = (x: number) => thing(x, 44, 24, (q, up, a) => { const top = 11 + 5 * Math.sin(a * 0.55) + 6 * Math.cos(q / 15); if (up > top) return 0; for (const e of [-4, 4]) if (Math.hypot(q - e, (up - 10) * 1.3) < 2.2) return q - e < 0 ? CREAM : BRIGHT; return hatch(a, 30 - up, 0.5 + q / 50, 4) ? shade : rule; });
  const table = (x: number) => thing(x, 40, 26, (q, up) => { if (up > 15 && up < 18) return Math.abs(q) < 11 ? CREAM : 0; if (Math.abs(q) < 1 && up <= 15) return BRASS; for (const e of [-15, 15]) if ((Math.abs(q - e) < 5 && up > 9 && up < 12) || (Math.abs(q - e * 1.3) < 1 && up < 24) || (Math.abs(q - e * 0.75) < 1 && up < 10)) return BRASS; return up >= 18 && up < 23 && Math.abs(q - 3) < 2 ? CAP : 0; });
  const bollard = (x: number) => thing(x, 12, 17, (q, up) => (up > 11 ? (Math.hypot(q, up - 13) < 4.5 ? rule : 0) : Math.abs(q) < 3 + (up < 3 ? 2 : 0) ? (up === 7 ? GOLD : face) : 0));
  if (n === 4) { for (const x of [30, 186, 342]) post(x); table(108); table(408); bollard(70); bollard(226); bollard(262); bollard(378); eyes(300); sign(148); }
  else { post(44); post(278); shroom(92, 9); shroom(108, 6); shroom(330, 11); shroom(350, 7); shroom(208, 6); sign(160); grave(236); grave(404); eyes(440); eyes(130); }
  s.fill((x, y) => {
    const d = y - G; if (d < 0) return 0; if (d < 1 || d === 3) return INK; if (d < 3) return GOLD; if (d < 9) { const k = (x + (d > 6 ? 6 : 0)) % 13; return d === 6 || k === 0 ? INK : k === 1 ? light : rule; } if (d === 9) return INK;
    if (n === 4) { const wave = Math.sin((x / W) * TAU * 26 + d * 0.9) + Math.sin((x / W) * TAU * 9 - d * 0.5); return (d % 6 === 2 && wave > 0.5) ? rule : (d % 6 === 2 && wave > 0.2) ? light : d % 6 === 3 && wave > 0.9 ? GOLD : hatch(x, y, 0.5 - d / 90, 5) ? shade : 0xff160805; }
    return hash(x >> 1, y >> 1, 3) > 0.985 ? STONE : hatch(x, y, 0.75 - d / 60, 5) ? CLOD : SOIL;
  });
  if (n !== 4) { // what lies under the road, for whoever looks
    const coin = (x: number, y: number) => disc(s, x, y, 2.6, (_a, _b, q) => (q > 1.7 ? BRASS : BRIGHT)), bone = (x: number, y: number, l: number, e: number) => { s.line(x, y, x + l, y + e, BONE, 2); for (const [a, b] of [[x, y], [x + l, y + e]]) { disc(s, a, b - 1, 2, BONE); disc(s, a + 1, b + 2, 2, BONE); } };
    bone(40, 120, 17, 6); bone(252, 132, 14, -5); bone(390, 116, 12, 5); for (const [x, y] of [[150, 118], [157, 121], [153, 125], [318, 138], [446, 128]]) coin(x, y);
    disc(s, 92, 128, 7, BONE); s.fill(() => BONE, 89, 133, 96, 138); for (const e of [89, 95]) disc(s, e, 128, 1.9, INK); s.fill((x) => (x % 2 ? INK : 0), 90, 135, 95, 138);
    s.fill((x, y) => { const e = x === 200 || x === 225 || y === 120 || y === 135 || y === 126; return e ? GOLD : Math.hypot(x - 212, y - 127) < 2.4 ? BRIGHT : BRASS; }, 200, 120, 226, 136); for (let i = 0; i < 9; i++) coin(203 + i * 2.6, 118 - (i % 3));
  }
  return s;
}
/** Four drawings of his stolen sun, each a little further round. */
function suns([face, , rule]: Level) { const N = 120, c = N / 2, o = new Sheet(N * 4, N); for (let f = 0; f < 4; f++) { const s = new Sheet(N, N); sun(s, c, c, 40, 58, 24, (f / 4) * (TAU / 12), GOLD, BRASS); disc(s, c, c, 43, (a, b, q) => (q > 42 ? INK : q > 40 ? BRIGHT : q > 37 ? BRASS : hatch(a, b, (b - c) / 80 + 0.35) ? face : rule)); s.edge(INK, 1); o.stamp(s, f * N, 0); } return o; }
const stars = (n: number, [, , rule, light]: Level, part: number) => { const s = new Sheet(180, 170); for (let i = 0; i < 20; i++) star(s, 6 + hash(i, n, part) * 168, 6 + hash(i, n, part + 5) * 158, 1 + hash(i, n, part + 9) ** 3 * 7, i % 3 ? rule : light); return s; };
/** The air, darker towards the top, as woodcut. */
const air = ([face, shade]: Level) => new Sheet(40, 260).fill((x, y) => (hatch(x, y, y / 260 - 0.05, 5) ? face : shade));
/** The gilt edge of the page, cut into nine when it is used: corners of 20. */
function edge() { const n = 44, s = new Sheet(n, n); return s.fill((x, y) => { const a = Math.min(x, n - 1 - x), b = Math.min(y, n - 1 - y), d = Math.min(a, b), q = Math.hypot(a + 0.5, b + 0.5); if (q < 13) return q > 11.5 ? GOLD : q > 10.5 ? INK : 0xff1b1f0b; if (q < 14) return INK; return d < 2 ? INK : d < 4 ? GOLD : d === 4 ? INK : d === 6 ? BRASS : d < 7 ? INK : 0; }); }
function corner([, , rule]: Level) { const s = new Sheet(74, 120); vine(s, 3, 119, -Math.PI / 2, 108, 1, rule, 1, 1); return s; }

const scene = (n: number) => { const L = LEVELS[n - 1]; return { air: air(L), stars: stars(n, L, 1), more: stars(n, L, 2), sun: suns(L), hang: hanging(n, L), far: far(n, L), near: near(n, L), vine: corner(L) }; };
/** everything: what both pages use. road and city: the two scenes. */
export const paint = (): Record<'both' | 'road' | 'city', Record<string, Sheet>> => ({ both: { edge: edge(), lamp: lamp(false), lit: lamp(true) }, road: scene(1), city: scene(4) });
