import { Sheet, clamp, ease, glide, hash, ramp } from './dots';
import type { Board, Look } from './index';
import { bigIcon } from './icons';
import { FLOURISH, SENDOFF } from '../../sim/data';
import { ears, fill, fits, mono, mug, poster, spring, tone } from './mono';

/* The storybook: bottle green on ink, candlelit cream for what matters now, and old gold kept for rules, haloes and the great moments. Everything is
   a banner, a medal or a curtain, cut like a woodblock: shade is hatching, never dots. Things unfurl, swing and part; nothing slices.
   The grandeur is all stolen, so the ears stay on whatever is chosen, and the moon has a pair too. */
const [INK, DEEP, BOTTLE, SAGE, VERDI, CREAM] = ramp('060d0c 0b1f1b 14382f 2c6a56 79b896 f8e8c0'), [BRASS, GOLD, BRIGHT] = ramp('7a4e1a d6a038 ffdf8a'), RED = ramp('4c0a10 a81c24 ff7a5c'), VIOLET = ramp('2a1450 6a38b4 c09aff');
const B = 24, TAU = 6.28318;
const hatch = (x: number, y: number, v: number, n = 5) => (((x + y * 2) % n) + n) % n < clamp(v) * n;
const star = (s: Sheet, x: number, y: number, r: number, c: number) => s.fill((a, b) => (Math.sqrt(Math.abs(a - x)) + Math.sqrt(Math.abs(b - y)) <= Math.sqrt(r) ? c : 0), x - r, y - r, x + r + 1, y + r + 1);
const disc = (s: Sheet, x: number, y: number, r: number, c: number | ((a: number, b: number, q: number) => number)) => s.fill((a, b) => { const q = Math.hypot(a + 0.5 - x, b + 0.5 - y); return q > r ? 0 : typeof c === 'number' ? c : c(a, b, q); }, x - r - 1, y - r - 1, x + r + 2, y + r + 2);
/** A baroque sun: straight rays and wavy ones by turns. */
const sun = (s: Sheet, x: number, y: number, r0: number, r1: number, n: number, turn: number, c: number, c2 = c) => s.fill((a, b) => {
  const dx = a + 0.5 - x, dy = b + 0.5 - y, r = Math.hypot(dx, dy); if (r < r0 || r > r1) return 0;
  const k = (r - r0) / (r1 - r0), q = ((Math.atan2(dy, dx) + turn) / TAU + 1) * n, i = Math.floor(q), odd = i % 2, long = odd ? 0.74 : 1; if (k > long) return 0;
  return Math.abs(q - i - 0.5 + (odd ? Math.sin(k * 9) * 0.1 : 0)) < 0.4 * (1 - k / long) ? (odd ? c2 : c) : 0;
}, x - r1, y - r1, x + r1 + 1, y + r1 + 1);
/** A stem that curls as it goes, with a tendril or a leaf at every turn. grow: how much of it is there. */
function vine(s: Sheet, x: number, y: number, a: number, len: number, grow: number, c: number, side = 1, fat = 2) {
  const put = (X: number, Y: number, f: number) => { for (let i = 0; i < f; i++) for (let j = 0; j < f; j++) s.set(X + i, Y + j, c); };
  const curl = (X: number, Y: number, A: number, d: number, k: number) => { for (let i = 0; i < 46 * k; i++) { A += d * (0.05 + i * 0.0068); X += Math.cos(A); Y += Math.sin(A); put(X, Y, i < 26 ? fat : 1); } if (k >= 1) disc(s, X, Y, 1.6 + fat * 0.3, c); };
  const leaf = (X: number, Y: number, A: number, k: number) => { for (let i = 0; i < 13 * k; i++) { const r = Math.sin((i / 13) * Math.PI) * 3.4; for (let j = -r; j <= r; j += 0.6) if (Math.abs(j) > 0.5 || i < 3) s.set(X + Math.cos(A) * i - Math.sin(A) * j, Y + Math.sin(A) * i + Math.cos(A) * j, c); } };
  const base = a; let n = 0;
  for (let i = 0; i < len * grow; i++) { a = base + Math.sin(i / 17) * 0.55 * side; x += Math.cos(a); y += Math.sin(a); put(x, y, fat); if (i % 27 === 12) { const d = (n++ % 2 ? -1 : 1) * side, k = clamp((len * grow - i) / 40); curl(x, y, a + d * 0.3, d, k); leaf(x, y, a - d * 1.1, k); } }
}
/** The moon, with ears. dark: something has got in front of it. */
function moon(s: Sheet, x: number, y: number, r: number, dark = false) {
  const face = dark ? INK : CREAM, o = new Sheet(s.w, s.h);
  for (const d of [-1, 1]) { fill(o, d < 0 ? [[x - r * 0.62, y + r * 0.5], [x - r * 1.95, y - r * 0.72], [x - r * 0.5, y - r * 0.86]] : [[x + r * 0.5, y - r * 0.86], [x + r * 1.95, y - r * 0.72], [x + r * 0.62, y + r * 0.5]], face); fill(o, d < 0 ? [[x - r * 0.8, y + r * 0.1], [x - r * 1.55, y - r * 0.52], [x - r * 0.7, y - r * 0.5]] : [[x + r * 0.7, y - r * 0.5], [x + r * 1.55, y - r * 0.52], [x + r * 0.8, y + r * 0.1]], dark ? RED[1] : GOLD); }
  disc(o, x, y, r, (a, b, q) => (dark ? (q > r - 2 ? RED[2] : INK) : Math.hypot(a - x + r * 0.42, b - y + r * 0.2) > r * 0.98 && hatch(a, b, 0.55, 4) ? GOLD : CREAM));
  // two sly eyes, half shut
  for (const d of [-1, 1]) fill(o, d < 0 ? [[x - r * 0.62, y - r * 0.2], [x - r * 0.12, y + r * 0.08], [x - r * 0.44, y + r * 0.16]] : [[x + r * 0.62, y - r * 0.2], [x + r * 0.44, y + r * 0.16], [x + r * 0.12, y + r * 0.08]], dark ? RED[2] : INK);
  o.edge(INK, 2); s.stamp(o);
}
/** A plaque with scooped corners and a fine rule inside its edge. */
function plaque(s: Sheet, x: number, y: number, w: number, h: number, face: number, rule: number, r = 8, arch = 0) {
  const cx = x + w / 2, top = (X: number) => y - arch * Math.sqrt(Math.max(0, 1 - ((X - cx) / (w / 2)) ** 2)), at = (X: number, Y: number, d: number) => X >= x + d && X < x + w - d && Y >= top(X) + d && Y < y + h - d && [[x, y + (arch ? 2 : 0)], [x + w, y + (arch ? 2 : 0)], [x, y + h], [x + w, y + h]].every(([a, b]) => Math.hypot(X + 0.5 - a, Y + 0.5 - b) >= r + d);
  s.fill((X, Y) => (at(X, Y, 0) ? (at(X, Y, 3) && !at(X, Y, 4) ? rule : face) : 0), x, y - arch - 1, x + w + 1, y + h + 1);
}
/** Cloth hung from its top edge, forked at the foot. */
function pennant(s: Sheet, x: number, y: number, w: number, h: number, face: number, rule: number) {
  const foot = (X: number) => y + h - 9 + Math.abs(X - x - w / 2) / (w / 2) * 11;
  s.fill((X, Y) => { const f = foot(X), e = Math.min(X - x, x + w - 1 - X, f - Y); return Y < y || e < 0 ? 0 : Math.floor(e) === 3 ? rule : face; }, x, y, x + w, y + h + 4); s.fill(() => GOLD, x - 3, y - 3, x + w + 3, y + 1);
}

const seat = (w: number, h: number) => [w * 0.62, h * 0.47, h * 0.41];

function board(s: Sheet, b: Board) {
  const { w, h, role, what } = b;
  if (b.loud) {
    const bad = role === 'heavy' ? RED : role === 'channel' ? VIOLET : null, title = what === 'title', k = title ? 1.15 : what === 'tab' ? 0.7 : 1;
    if (bad) {
      // a war banner that comes to a point, its edges in the wind
      const r = B + w + (b.point || 0) * 1.1, wave = (x: number) => Math.sin((x - B) / 34) * 3;
      s.fill((x, y) => { const v = y - wave(x), k0 = clamp((x - B - w + 26) / (r - B - w + 26)), half = (h / 2 + 3) * (1 - k0), d = half - Math.abs(v - B - h / 2); return d < 0 || x > r ? 0 : Math.floor(d) === 4 ? bad[2] : hatch(x, y, (x - B - w * 0.5) / w * 1.5) ? bad[0] : bad[1]; }, 0, 0, r + 1, B + h + 12);
      s.edge(CREAM, 2); s.edge(INK, 2); return;
    }
    // a ribbon, its ends folded back behind it
    const face = title ? INK : CREAM, back = title ? BOTTLE : BRASS, rule = title ? GOLD : BRASS, t = what === 'tab' ? 9 : 14;
    for (const d of [-1, 1]) { const x = d < 0 ? B + 8 : B + w - 8; s.fill((X, Y) => { const o = (X - x) * d; return o > t + 8 || o < 0 || (o > t && Math.abs(Y - B - 8 - h / 2) < (o - t) * 0.9) ? 0 : Y === B + 11 || Y === Math.floor(B + h + 4) ? rule : back; }, x - t - 9, B + 8, x + t + 9, B + h + 8); }
    s.edge(INK, 2);
    const o = new Sheet(s.w, s.h), e = ears(w, h, k); for (const q of e) fill(o, q, face);
    fill(o, [[e[1][0][0] + 12 * k, e[1][0][1] - 1], [e[1][1][0] - 7 * k, e[1][1][1] + 7 * k], [e[1][2][0] - 5, e[1][2][1] - 9 * k]], title ? GOLD : BRASS); fill(o, [[B + 6, B + h * 0.2], [B - 5 * k, B - 7 * k], [B + 12 * k, B + 3]], title ? GOLD : BRASS);
    const bow = (x: number) => Math.round(Math.sin(clamp((x - B) / w) * Math.PI) * 3);
    o.fill((x, y) => { const v = y + bow(x) - B, e0 = Math.min(v, h - 1 - v); return e0 < 0 ? 0 : e0 === 3 ? rule : (x < B + 9 || x > B + w - 10) && hatch(x, y, 0.4) && e0 > 3 ? (title ? DEEP : GOLD) : face; }, B, B - 4, B + w, B + h + 1);
    o.edge(title ? GOLD : INK, 2); if (title) o.edge(INK, 2); s.stamp(o); return;
  }
  if (what === 'tab') { plaque(s, B, B, w, h, INK, SAGE, 6, 9); s.edge(INK, 2); return; }
  plaque(s, B, B, b.side ? w - b.side + 10 : w, h, what === 'button' ? BOTTLE : INK, SAGE, what === 'button' ? 5 : 8); s.edge(INK, 1);
  if (what === 'card') for (const x of [B, B + (b.side ? w - b.side + 9 : w - 1)]) star(s, x, B + h / 2, 7, GOLD);
  if (b.side) { const o = new Sheet(s.w, s.h), no = b.sideRole === 'dim', on = b.sideRole === 'hot'; pennant(o, B + w - b.side + 8, B - 3, b.side - 8, h + 6, no ? DEEP : on ? CREAM : SAGE, no ? BOTTLE : on ? BRASS : GOLD); o.edge(INK, 2); s.stamp(o); }
}

/** Heavy cloth: deep folds, lit along their crowns, with a gold hem along its free edge. u: how far across it has been drawn. */
function drape(x: number, y: number, h: number, edge: number, side: number) {
  const d = (edge - x) * side; if (d < 0) return 0; if (d < 2) return INK; if (d < 6) return GOLD; if (d < 8) return BRASS; if (d < 10) return INK;
  const f = Math.sin((x + Math.sin(y / h * 3 + x / 60) * 7) / 7.2) + Math.sin(x / 17) * 0.3; return f > 0.72 ? SAGE : f > -0.1 ? BOTTLE : hatch(x, y, clamp(-f), 4) ? INK : DEEP;
}

/** The sun he stole, for him to stand in front of. */
export const halo = (n: number) => { const s = new Sheet(n, n), c = n / 2, r = n * 0.33; sun(s, c, c, r, c - 2, 32, 0.1, GOLD, BRASS); disc(s, c, c, r + 3, (a, b, q) => (q > r + 1 ? INK : q > r - 1 ? GOLD : hatch(a, b, ((b - c) / r) * 0.7 + 0.3) ? BOTTLE : SAGE)); return s.edge(INK, 2); };

export const fable: Look = {
  dot: 1, bleed: B, snug: true, board,
  measure(text, grand, room, tall = 999) { return grand ? { w: room, h: Math.min(room > 230 ? 128 : 104, Math.max(84, tall * 0.42)) } : text === SENDOFF ? { w: Math.min(room, poster(FLOURISH, false).w + 84), h: 96 } : mono.measure(text, grand, room); },
  ground(w, h, top, him) {
    const s = new Sheet(w, h), hill = (x: number) => (top ? top - 4 - 30 * Math.sin((x / w) * 1.75) : -9), cx = w * 0.86, cy = top + Math.min(h * 0.3, 240), R = Math.max(w, 300) * 0.74;
    s.fill((x, y) => { const v = y - hill(x); if (v < 0) return 0; if (top) { if (v < 2) return INK; if (v < 6) return GOLD; if (v < 8) return INK; if (v < 10) return BRASS; }
      // an astronomer's wheel behind everything, just light enough to be there
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy) / R, a = (Math.atan2(dy, dx) / TAU + 1) * 72, line = (q: number, t = 0.0035) => Math.abs(r - q) < t;
      if (line(1, 0.005) || line(0.955) || line(0.8) || line(0.5) || line(0.47) || (r > 0.955 && r < 1 && a % 1 < 0.16) || (r > 0.8 && r < 0.955 && a % 6 < 0.1) || (r > 0.5 && r < 0.8 && Math.abs((a % 12) - 6) < (0.8 - r) * 6)) return BOTTLE;
      return y > h - 170 && hatch(x, y, (y - h + 170) / 220, 6) ? INK : DEEP; });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.3; disc(s, cx + Math.cos(a) * R * 0.877, cy + Math.sin(a) * R * 0.877, R * 0.05, (x, y) => (Math.hypot(x - cx - Math.cos(a) * R * 0.877 + (i - 4) * R * 0.022, y - cy - Math.sin(a) * R * 0.877) < R * 0.05 ? BOTTLE : INK)); }
    for (let i = 0; i < w * h / 9000; i++) { const x = hash(i, 1, 5) * w, y = hash(i, 2, 5) * h; if (y > hill(x) + 20) star(s, x, y, 2 + hash(i, 3, 5) ** 3 * 9, SAGE); }
    if (him) { const k = Math.round(h * 0.6 / him.h), x0 = Math.round(w - him.w * k * 0.72), y0 = Math.round(h - him.h * k * 0.62); s.fill((x, y) => (y > h * 0.4 && him.get(Math.floor((x - x0) / k), Math.floor((y - y0) / k)) ? INK : 0)); }
    vine(s, 5, h, -Math.PI / 2, h * 0.5, 1, SAGE, 1); vine(s, w - 7, h, -Math.PI / 2, h * 0.36, 1, SAGE, -1); return s;
  },
  // he has helped himself to the moon, and sits in it
  shard(w, h) { const s = new Sheet(w, h), [x, y, r] = seat(w, h); sun(s, x, y, r, r * 1.75, 36, 0.1, GOLD, BRASS); disc(s, x, y, r + 4, (a, b, q) => (q > r + 1 ? INK : q > r - 2 ? GOLD : hatch(a, b, (b - y) / r * 0.7 + 0.3) ? BOTTLE : SAGE)); s.edge(INK, 2); return s; },
  rim(w, h) { const s = new Sheet(w, h), [x, y, r] = seat(w, h), in0 = r * 0.95, up = h * 0.6 - in0; disc(s, x, y, r + 1, (a, b, q) => (Math.hypot(a - x, b - up) < in0 ? 0 : q > r - 2 ? BRASS : hatch(a, b, (b - y) / r * 1.5 - 0.85, 4) ? GOLD : CREAM)); for (const [dx, dy, k] of [[-0.3, 0.72, 4], [0.24, 0.8, 5], [0.02, 0.68, 3]]) disc(s, x + dx * r, y + dy * r + 5, k, (_a, _b, q) => (q > k - 1.4 ? BRASS : GOLD)); s.edge(INK, 2); return s; },
  disc(s, id, state) {
    const n = s.w, c = n / 2, on = state === 'on' || state === 'answer', off = state === 'cool' || state === 'empty', r = n * 0.39;
    if (on) sun(s, c, c, r - 2, n * 0.5, 24, 0, BRIGHT, GOLD); const o = new Sheet(n, n);
    disc(o, c, c, r, (x, y, q) => (off ? (q > r - 2 ? SAGE : INK) : q > r - 3 ? (on ? CREAM : GOLD) : q > r - 5 ? INK : on ? GOLD : Math.hypot(x - c + 8, y - c + 5) > r && hatch(x, y, 0.4, 4) ? GOLD : CREAM));
    if (!off) o.edge(INK, 2); s.stamp(o); if (id && state !== 'empty') bigIcon(s, id, Math.round((n - 40) / 2), Math.round((n - 40) / 2), off ? VERDI : INK, off ? INK : on ? GOLD : CREAM); if (on) s.edge(INK, 1);
  },
  health(s, w, h, k) {
    // one long ribbon with a moon at each sixth of it
    const half = h / 2, my = B + half, shape = (x: number) => half * Math.min(1, clamp((x - B + 4) / 14) + 0.25, clamp((B + w + 6 - x) / 26)); const end = B + 4 + (w - 4) * k;
    s.fill((x, y) => { const d = shape(x) - Math.abs(y + 0.5 - my); return d < 0 ? 0 : d < 2 ? GOLD : d < 4 ? INK : x < end - Math.abs(y - my) * 0.5 ? (y > my + half * 0.35 && hatch(x, y, 0.5, 4) ? GOLD : CREAM) : DEEP; }, B, B - 2, B + w + 6, B + h + 2);
    for (let i = 1; i < 6; i++) { const x = B + 4 + (w - 4) * i / 6; s.fill(() => INK, x, B + 4, x + 2, B + h - 4); } s.edge(INK, 3);
  },
  // the curtain falls to, and is swept up and away
  wipe(s, u, out) {
    const { w, h } = s, m = w / 2;
    s.fill((x, y) => { const left = x < m, v = y / h; let e; if (!out) { const t = ease(u); e = m * t * (1 + 0.28 * (1 - t) * Math.sin(v * 3)) + (u >= 1 ? 12 : 0); } else { const t = glide(u); e = (m + 12) * (1 - t) - v ** 1.6 * m * 0.85 * Math.sin(t * Math.PI) - t * 14; }
      const c = left ? drape(x, y, h, e, 1) : drape(x, y, h, w - 1 - e, -1); return c; });
    // a fringe along the top holds the two halves together
    const drop = 15 * (out ? 1 - glide(u) : ease(u * 1.6)); if (drop > 1) s.fill((x, y) => { const d = drop + Math.abs(Math.sin(x / 13)) * drop * 0.6 - y; return d < 0 ? 0 : d < 1.5 ? INK : d < 4 ? GOLD : d < 5.5 ? INK : BOTTLE; }, 0, 0, w, 30);
  },
  shout(s, text, t, life, grand, id) { if (grand) finisher(s, text, t, life); else if (id === 'paid') ticket(s, text, t, life); else call(s, text, t, life, id); },
  card,
};

/** A skill's name on a ribbon that streams in from the edge, still rippling as it is read, and is whipped out from under its own letters. */
function call(s: Sheet, text: string, t: number, life: number, id: string | null) {
  const { w, h } = s, p = poster(text, false), cy = h * 0.54, half = 19, u = clamp((t - life + 0.3) / 0.3), end = (p.w + 92) * spring(t / 0.24), amp = 9 * (1 - ease(t / 0.42)) + u * 9, from = u * u * (w + 30), slip = Math.round(u * u * 46);
  const mid = (x: number) => cy - x * 0.028 + Math.sin(x * 0.052 - t * 21) * amp * clamp(x / 90 + 0.15);
  const band = (dx: number, dy: number, face: number, rule: number, l: number) => { const o = new Sheet(w, h); o.fill((x, y) => { const X = x - slip, d = Math.abs(y - mid(X) - dy); if (x < from || X > end + dx || d > half || X > end + dx - 13 + d * 0.72) return 0; return d > half - 5 && d <= half - 3 ? rule : l && hatch(x, y, (X - end + 60) / 110) ? BOTTLE : face; }); return o; };
  if (end > 6) { const a = band(17, 6, BRASS, GOLD, 0); a.edge(INK, 2); s.stamp(a); const b = band(0, 0, INK, GOLD, 1); b.edge(INK, 2); b.edge(GOLD, 1); b.edge(INK, 1); s.stamp(b); }
  const l = new Sheet(w, h); p.from.forEach((a, n) => { const v = clamp((t - 0.1 - n * 0.014) / 0.12), z = p.from[n + 1] ?? p.w; if (v <= 0) return; const up = Math.round((1 - spring(v)) * 26); for (let i = a; i < z; i++) { const X = 62 + i, Y = Math.round(mid(X) - 26) + up; if (X + slip >= from) for (let j = 0; j < p.h; j++) if (p.on[j * p.w + i]) l.set(X + slip, Y + j, CREAM); } });
  const back = new Sheet(w, h); back.stamp(tone(l, BRASS), 1, 2); back.stamp(tone(l, BRASS), 1, 1); back.stamp(l); back.edge(INK, 1); s.stamp(back);
  const k = spring(clamp((t - 0.05) / 0.16)); if (id && t > 0.05 && u < 0.45) { const x = 31, y = cy, r = 25 * k; sun(s, x, y, r, r + 11 + 9 * (1 - ease(t / 0.4)), 24, t < 0.5 ? (1 - ease(t / 0.5)) * 2 : 0, GOLD, BRASS); const o = new Sheet(w, h); disc(o, x, y, r, (_a, _b, q) => (q > r - 2 ? GOLD : q > r - 4 ? INK : CREAM)); if (k > 0.8) bigIcon(o, id, x - 20, Math.round(y - 20), INK, CREAM); o.edge(INK, 2); s.stamp(o); }
  // what the ribbon shakes off
  if (u > 0) for (let i = 0; i < 12; i++) { const x = from - 8 - hash(i, 1) * 60, y = cy + (hash(i, 2) - 0.5) * 56; star(s, x, y, 2 + hash(i, 3) * 8 * (1 - u), i % 3 ? BRIGHT : CREAM); }
}
/** Paid in Full is a whole theatre: the curtain parts on him in a blaze of gold, and drops when he has been paid. */
function finisher(s: Sheet, text: string, t: number, life: number) {
  const { w, h } = s, large = h > 110 && fits(text, true, w), { w: tw, h: th, on, from } = poster(text, large), u = clamp((t - life + 0.3) / 0.3), a = spring(t / 0.18), shut = clamp((u - 0.55) / 0.45), cy = h * 0.5, half = (x: number) => (h * 0.46 - Math.abs(x / w - 0.5) * h * 0.14) * Math.min(1.04, a) * (1 - shut * shut), cx = w * 0.68, hy = h * 0.4;
  const o = new Sheet(w, h), stage = (x: number, y: number) => half(x) - Math.abs(y - cy); o.fill((x, y) => (stage(x, y) > 0 ? (hatch(x, y, Math.hypot(x - cx, y - hy) / w * 0.9 - 0.12) ? INK : DEEP) : 0));
  const rays = new Sheet(w, h), r = h * 0.3; sun(rays, cx, hy, r, r + w * 0.62 * ease(t / 0.3), 40, (1 - ease(t / 0.5)) * 1.2, GOLD, BRASS); disc(rays, cx, hy, r + 4, (_x, _y, q) => (q > r + 1 ? INK : q > r - 3 ? BRIGHT : q > r - 5 ? INK : BOTTLE)); o.fill((x, y) => (stage(x, y) > 0 ? rays.get(x, y) : 0));
  if (mug) { const m = mug, k = Math.max(1, Math.round(h * 1.5 / m.h)), lift = Math.round((1 - spring((t - 0.08) / 0.18)) * h * 0.6), mx = cx - m.w * k * 0.5, my = hy - m.h * k * 0.4 + lift; o.fill((x, y) => (stage(x, y) > 0 ? m.get(Math.floor((x - mx) / k), Math.floor((y - my) / k)) : 0)); }
  // the boards he stands on, and room to read
  const low = h * (large ? 0.6 : 0.58); o.fill((x, y) => { const f = low + Math.sin((x / w) * Math.PI) * -7; return stage(x, y) > 0 && y > f ? (y < f + 2 ? GOLD : y < f + 4 ? INK : y < f + 5 ? BRASS : INK) : 0; });
  const e = w * 0.5 * (1 - ease((t - 0.06) / 0.3) * 0.88) + (w * 0.5 + 12 - w * 0.06) * ease(u / 0.5), swag = (y: number) => e + Math.sin(clamp((y - cy + h / 2) / h) * Math.PI) * -w * 0.03 * (1 - u); o.fill((x, y) => (stage(x, y) > 0 ? (x < w / 2 ? drape(x, y, h, swag(y), 1) : drape(x, y, h, w - 1 - swag(y), -1)) : 0));
  o.fill((x, y) => { const d = stage(x, y); return d <= 0 ? 0 : d < 3 ? GOLD : d < 5 ? INK : 0; }); o.edge(INK, 2); s.stamp(o);
  if (u > 0.3) return; const l = new Sheet(w, h), tx = Math.round((w - tw) / 2), ty = Math.round(low - (large ? 12 : 7)); from.forEach((q, n) => { const v = clamp((t - 0.16 - n * 0.018) / 0.12), z = from[n + 1] ?? tw; if (v <= 0) return; const dy = Math.round((1 - spring(v)) * 30 - Math.sin(((q + z) / 2 / tw) * Math.PI) * 5); for (let j = 0; j < th; j++) for (let i = q; i < z; i++) if (on[j * tw + i]) l.set(tx + i, ty + j + dy, CREAM); });
  const back = new Sheet(w, h); for (let k = 3; k > 0; k--) back.stamp(tone(l, k > 1 ? BRASS : GOLD), 0, k); back.stamp(l); back.edge(INK, 3); s.stamp(back);
}
/** What a creep gets instead of the theatre: a paper ticket, wound out of the machine in three clicks, clipped with his teeth, and torn along the holes. */
function ticket(s: Sheet, text: string, t: number, life: number) {
  const { w, h } = s, p = poster(text, false), W = w - 10, H = 74, stub = 53, u = clamp((t - life + 0.3) / 0.3), o = new Sheet(w, h), x0 = 3, y0 = Math.round((h - H) / 2), x1 = x0 + W, y1 = y0 + H, tear = x0 + stub;
  // paper, with a bite out of each end where the next one was
  const notch = (x: number, y: number) => { const v = ((y - y0) % 9) - 4; return x < x0 + 3 - Math.abs(v) * 0.75 || x > x1 - 4 + Math.abs(v) * 0.75; };
  o.fill((x, y) => { if (notch(x, y)) return 0; const e = Math.min(x - x0, x1 - 1 - x, y - y0, y1 - 1 - y); return x < tear ? (e > 6 && x < tear - 5 ? BOTTLE : CREAM) : e === 6 || (e > 6 && x === tear + 5) ? BRASS : hatch(x, y, (y - y1 + 16) / 40, 4) ? GOLD : CREAM; }, x0, y0, x1, y1);
  // his own face is the maker's mark
  const cx = x0 + stub / 2, cy = y0 + H / 2; sun(o, cx, cy, 12, 25, 20, Math.min(t, 0.5) * 0.7, GOLD, BRASS); for (let y = y0; y < y1; y++) for (let x = x0; x < tear; x++) if (Math.min(x - x0, y - y0, y1 - 1 - y) <= 6 && o.get(x, y)) o.set(x, y, CREAM);
  if (mug) { const m = mug, k = Math.max(1, Math.round(H * 1.2 / m.h)), mx = cx - m.w * k * 0.5, my = cy - m.h * k * 0.4; o.fill((x, y) => (x > x0 + 6 && x < tear - 5 && y > y0 + 6 && y < y1 - 7 ? m.get(Math.floor((x - mx) / k), Math.floor((y - my) / k)) : 0)); }
  // the words, printed as it comes
  const tx = Math.round(tear + 7 + (x1 - 7 - tear - 7 - p.w) / 2), ty = Math.round(y0 + H / 2 - 24), ink = new Sheet(w, h); for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) if (p.on[j * p.w + i]) ink.set(tx + i, ty + j, INK);
  o.stamp(tone(ink, GOLD), 1, 2); o.stamp(tone(ink, GOLD), 1, 1); o.stamp(ink);
  // holes to tear along
  for (let y = y0 + 3; y < y1; y += 7) o.fill(() => INK, tear - 1, y, tear + 1, y + 3);
  // clipped: three teeth's worth of the top corner
  const bit = t > 0.26 ? [[x1 - 20, y0 - 2, 8], [x1 - 9, y0 + 5, 8], [x1 + 1, y0 + 15, 7], [x1, y0, 12]] : []; for (const [a, b, r] of bit) for (let y = y0; y < b + r; y++) for (let x = a - r; x < a + r; x++) if (x >= 0 && x < w && Math.hypot(x + 0.5 - a, y + 0.5 - b) < r) o.d[y * w + x] = 0;
  // three clicks out of the machine, a kick when it is clipped, then the stub is torn off and the rest whipped out after it
  const step = [0, 0.4, 0.72, 1], q = t / 0.075, n = Math.min(3, Math.floor(q)), out = n > 2 ? 1 : step[n] + (step[n + 1] - step[n]) * ease((q - n) * 1.7), from = Math.round((out - 1) * (W + 8)), kick = t > 0.26 ? 1 - ease((t - 0.26) / 0.16) : 0, g = u * u;
  if (u < 1) for (const part of [0, 1]) {  const half = new Sheet(w, h), lean = -0.03 - (part ? kick * 0.05 : 0) + (part ? 0.16 * Math.sin(Math.min(1, u * 1.6) * Math.PI) : -u * 0.5), dx = from + Math.round(part ? Math.sin(Math.min(1, u * 2.4) * Math.PI) * 9 - clamp((u - 0.36) / 0.64) ** 2 * (w + 12) : -(clamp(u * 1.7) ** 2) * (stub + 12)), dy = Math.round(part ? 0 : g * 26), pv = part ? (tear + x1) / 2 : cx;
    half.fill((X, Y) => { const x = X - dx, y = Math.round(Y - dy - (x - (u > 0 ? pv : w / 2)) * lean - (u > 0 ? (pv - w / 2) * -0.03 : 0)); return x < 0 || x >= w || (part ? x < tear : x >= tear) ? 0 : o.get(x, y); }); half.edge(INK, 2); s.stamp(half); }
  // crumbs
  if (t > 0.26 && t < 0.5) for (let i = 0; i < 9; i++) { const v = (t - 0.26) / 0.24, a = -2.4 + hash(i, 1) * 2.6, d = (8 + hash(i, 2) * 26) * ease(v), x = x1 - 12 + Math.cos(a) * d, y = y0 + 6 + Math.sin(a) * d + v * v * 30, r = 1 + (i % 2); s.fill(() => (i % 3 ? CREAM : GOLD), x, y, x + r + 1, y + r); }
}
/** The overture: a new place, under a moon with ears, or a boss, with something in front of it. */
function card(s: Sheet, title: string, boss: boolean, t: number, life: number) {
  const { w, h } = s, u = clamp((t - life + 0.45) / 0.45), a = ease(t / 0.45) * (1 - u ** 2), wide = Math.min(w, 760), cx = w / 2, cy = h * 0.52, half = (x: number) => { const q = Math.abs(x - cx) / (w * 0.56); return h * 0.44 * a * Math.sqrt(Math.max(0, 1 - q ** 3)); }, rule = boss ? RED[1] : GOLD;
  s.fill((x, y) => { const d = half(x) - Math.abs(y - cy); return d <= 0 ? 0 : d < 2 ? INK : d < 5 ? rule : d < 7 ? INK : d < 8 ? (boss ? RED[0] : BRASS) : hatch(x, y, Math.abs(x - cx) / w * 1.5 - 0.1, 6) ? DEEP : INK; });
  const o = new Sheet(w, h), my = h * 0.25 + (1 - spring((t - 0.12) / 0.4)) * h * 0.4, r = Math.min(30, h * 0.12); if (t > 0.12) { sun(o, cx, my, r + 5, r + 30 + 60 * ease((t - 0.2) / 0.6), 32, t * 0.16, boss ? RED[1] : GOLD, boss ? RED[0] : BRASS); moon(o, cx, my, r, boss); }
  for (let i = 0; i < 26; i++) { const x = cx + (hash(i, 7) - 0.5) * wide * 0.96, y = cy + (hash(i, 8) - 0.62) * h * 0.72, v = t - 0.3 - hash(i, 9) * 0.6; if (v > 0 && Math.abs(x - cx) > r * 2.4) star(o, x, y, (2 + hash(i, 6) * 9) * (0.75 + 0.25 * Math.sin(t * 5 + i)) * clamp(v * 5), i % 4 ? rule : CREAM); }
  const big = fits(title, true, w), p = poster(title, big), ty = Math.round(h * 0.46 - (big ? 24 : 12)), g = clamp((t - 0.35) / 0.8), vy = ty + (big ? 84 : 58); for (const d of [-1, 1]) vine(o, cx + d * 9, vy, d > 0 ? 0 : Math.PI, wide * 0.36, ease(g), rule, d, 2); if (g > 0) star(o, cx, vy + 1, 13 * ease(g * 2), CREAM);
  const l = new Sheet(w, h), tx = Math.round(cx - p.w / 2); p.from.forEach((q, n) => { const v = clamp((t - 0.3 - n * 0.026) / 0.24), z = p.from[n + 1] ?? p.w; if (v <= 0) return; const dy = Math.round((1 - spring(v)) * 40 - Math.sin(((q + z) / 2 / p.w) * Math.PI) * 6); for (let j = 0; j < p.h; j++) for (let i = q; i < z; i++) if (p.on[j * p.w + i]) l.set(tx + i, ty + j + dy, CREAM); });
  const back = new Sheet(w, h); for (let k = 3; k > 0; k--) back.stamp(tone(l, boss ? RED[1] : k > 1 ? BRASS : GOLD), 0, k); back.stamp(l); back.edge(INK, 3); o.stamp(back);
  s.fill((x, y) => (half(x) - Math.abs(y - cy) > 8 ? o.get(x, y) : 0));
}
