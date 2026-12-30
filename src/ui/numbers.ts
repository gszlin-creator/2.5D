import type { Combo, Status } from '../sim/engine';
import { FOES, type FoeId, SKILLS, type SkillId } from '../sim/data';
import { BOLD, type Bits, THIN, double, set } from './glyphs';

/* Everything a fight says in numbers and words, drawn in whole pixels on the same grid as the picture.
   What it is can be told three ways at once, so nobody has to rely on colour: how big, how it moves, what it says.
   What he deals flies up and away, what he takes drops, fire climbs, a drain is pulled towards the foe that drinks it.
   Only crits and finishers slam. To add a kind, add a row to KINDS; a status gets a row in SAYS. */

export type Kind = 'hit' | 'blow' | 'throw' | 'fire' | 'trap' | 'sea' | 'dull' | 'spike' | 'burn' | 'hotburn' | 'core' | 'ouch' | 'slam' | 'drain' | 'heal' | 'gold' | 'block' | 'word' | 'call' | 'callcore'
  | 'good' | 'bad' | 'hot' | 'held';
type Way = 'fly' | 'slam' | 'climb' | 'drop' | 'pull' | 'lift' | 'stamp' | 'slide';
interface Look {
  /** 0 small change, 1 an ordinary blow, 2 a skill, 3 a crit. Words are set in 1, or in 3 where there is room. */
  size: 0 | 1 | 2 | 3;
  /** Colours from the top of a letter to its foot, in flat bands. */
  ink: readonly string[];
  way: Way; life: number;
  /** A flat board behind it, instead of an outline. */
  board?: string;
  /** Colour of the jagged flash behind it and of the sparks it throws. */
  flash?: string;
  /** Rolls up to its value before it slams. */
  roll?: boolean;
}
const SOOT = '#16130f', BONE = ['#fffaf0', '#f1e6cc', '#cdb98c'] as const, FIRE = ['#fff0a0', '#ffb43c', '#f0701c'] as const;
export const KINDS: Record<Kind, Look> = {
  hit: { size: 1, ink: BONE, way: 'fly', life: 0.7 },
  dull: { size: 0, ink: ['#b0a68e', '#8d8168'], way: 'fly', life: 0.6 },
  blow: { size: 2, ink: ['#fffbe0', '#ffe28a', '#e0a83c'], way: 'fly', life: 0.9 },
  throw: { size: 2, ink: BONE, way: 'fly', life: 0.9 },
  fire: { size: 2, ink: FIRE, way: 'fly', life: 0.9 },
  trap: { size: 2, ink: ['#f4ffff', '#b4dce0', '#6ca4b0'], way: 'fly', life: 0.9 },
  sea: { size: 2, ink: ['#e8fff4', '#74e4cc', '#2ca49c'], way: 'fly', life: 0.9 },
  spike: { size: 1, ink: ['#f4ffff', '#9fdcf0', '#5ca0c0'], way: 'fly', life: 0.8 },
  burn: { size: 0, ink: ['#ffc85c', '#f08428'], way: 'climb', life: 0.95 },
  hotburn: { size: 2, ink: ['#ffffff', '#ffe070', '#ff9428'], way: 'climb', life: 0.95 },
  core: { size: 3, ink: ['#fffbe0', '#ffd860', '#eab042', '#b87420'], way: 'slam', life: 1.5, flash: '#8a4c14', roll: true },
  ouch: { size: 1, ink: ['#ffc4b0', '#ff7c60', '#d84030'], way: 'drop', life: 0.75 },
  slam: { size: 3, ink: ['#ffd8c8', '#ff7c60', '#d93a2b', '#98201c'], way: 'slam', life: 1.1, flash: '#74140f' },
  drain: { size: 0, ink: ['#e4ccff', '#ac7cf0'], way: 'pull', life: 0.8 },
  heal: { size: 2, ink: ['#f4ffc0', '#b4cc3c', '#7c9c28'], way: 'lift', life: 1.1 },
  gold: { size: 1, ink: ['#fff0b0', '#eab042', '#b87c24'], way: 'lift', life: 1.1 },
  block: { size: 1, ink: ['#ffffff', '#c4ecf8', '#84bcd4'], way: 'stamp', life: 0.9 },
  word: { size: 3, ink: ['#f0ffa0', '#b4cc3c', '#93ab2c'], way: 'slam', life: 1.3 },
  call: { size: 1, ink: [SOOT], way: 'slide', life: 0.95, board: '#f1e6cc' },
  callcore: { size: 1, ink: [SOOT], way: 'slide', life: 1.1, board: '#b4cc3c' },
  // statuses
  good: { size: 1, ink: ['#f0ffa0', '#b4cc3c'], way: 'stamp', life: 1.1 },
  bad: { size: 1, ink: ['#fff0c0', '#d9bc78'], way: 'stamp', life: 1.1 },
  hot: { size: 1, ink: FIRE, way: 'stamp', life: 1.1 },
  held: { size: 1, ink: ['#f4ffff', '#9ccad0'], way: 'stamp', life: 1.1 },
};
/** What each lasting condition is called when it takes hold, how it looks, and over whom. */
export const SAYS: Record<Status, { text: string; kind: Kind; on: 'foe' | 'hero' }> = {
  burning: { text: 'Burning', kind: 'hot', on: 'foe' },
  hotter: { text: 'Burning hotter', kind: 'hot', on: 'foe' },
  trapped: { text: 'Trapped', kind: 'held', on: 'foe' },
  blinded: { text: 'Blinded', kind: 'bad', on: 'foe' },
  delayed: { text: 'Held back', kind: 'held', on: 'foe' },
  sharpened: { text: 'Sharpened', kind: 'good', on: 'hero' },
  furious: { text: 'Furious', kind: 'good', on: 'hero' },
  undermined: { text: 'Undermined', kind: 'bad', on: 'foe' },
  buried: { text: 'Buried', kind: 'held', on: 'foe' },
  staggered: { text: 'Staggered', kind: 'good', on: 'foe' },
  baited: { text: 'Baited', kind: 'bad', on: 'foe' },
  hurried: { text: 'Hurried', kind: 'good', on: 'hero' },
};

const FIRES: string[] = ['kindle', 'coals', 'gale'], OWN: Partial<Record<SkillId | 'core' | 'swing', Kind>> = { core: 'core', swing: 'hit', frost: 'trap', anchor: 'sea', reel: 'sea', change: 'blow' };
/** How a blow of his should look, from what dealt it and how well the foe takes that. */
export function kindOf(id: SkillId | 'core' | 'swing', foe?: FoeId): Kind {
  const by = id === 'anchor' ? null : id === 'swing' || (id !== 'core' && SKILLS[id].power === 'blade') ? 0 : 1, shell = foe && by !== null ? FOES[foe].shell?.[by] ?? 1 : 1;
  if (id === 'swing' && shell < 1) return 'dull';
  return OWN[id] ?? (FIRES.includes(id) ? 'fire' : id !== 'core' && id !== 'swing' && SKILLS[id].kind === 'Brawling' ? 'blow' : 'throw');
}
/** Long numbers are cut short, as in the menus. */
export const brief = (n: number) => (n < 10000 ? `${Math.round(n)}` : n < 1e6 ? `${(n / 1000).toFixed(1)}k` : `${(n / 1e6).toFixed(1)}m`);

export interface Told { /** Which way the blow was going across the screen. */ dir?: number; crit?: Combo; /** A smaller line over it. */ over?: string }

const face = (text: string, size: Look['size']): Bits => (size === 0 ? set(text, THIN) : size === 1 ? set(text, BOLD) : double(set(text, size === 2 ? THIN : BOLD)));
/** The same share of a grid of sixteen is missing at each stage, so things come apart in pixels and never fade. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const PAD = 2;
/** A darker one of the same colour, so that a number stands clear of its own flash. */
const deep = (c: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.55).toString(16).padStart(2, '0')).join('')}`;

class Sprite {
  readonly w: number; readonly h: number; private frames = new Map<string, HTMLCanvasElement>();
  constructor(private b: Bits, private k: Look) { this.w = b.w + PAD * 2 + (k.board ? 8 : 0); this.h = b.h + PAD * 2 + (k.board ? 3 : 0); }
  /** gone: 0..15 sixteenths missing. white: the instant of the blow. */
  get(gone = 0, white = false) {
    const id = `${gone}${white}`; let c = this.frames.get(id); if (c) return c;
    const { b, k, w, h } = this, ox = PAD + (k.board ? 4 : 0), oy = PAD + (k.board ? 1 : 0); c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!;
    const on = (x: number, y: number) => x >= 0 && y >= 0 && x < b.w && y < b.h && b.on[y * b.w + x] === 1, put = (x: number, y: number, col: string) => { if (gone && BAYER[(y & 3) * 4 + (x & 3)] < gone) return; g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = x - ox, j = y - oy;
      if (on(i, j)) { put(x, y, white ? '#ffffff' : k.ink[Math.min(k.ink.length - 1, Math.floor((j / b.h) * k.ink.length))]); continue; }
      if (k.board) { const lean = Math.round((h - y) / 4), l = lean, r = w - Math.round(y / 4) - 2; if (x >= l && x < r && y < h - 1) put(x, y, white ? '#ffffff' : k.board); else if (x >= l + 1 && x < r + 1 && y > 0) put(x, y, SOOT); continue; }
      let near = false; for (let q = -1; q <= 1 && !near; q++) for (let p = -1; p <= 1; p++) if (on(i + p, j + q)) { near = true; break; }
      if (near || on(i, j - 2) || on(i - 1, j - 2)) put(x, y, SOOT);
    }
    this.frames.set(id, c); return c;
  }
}

interface Pop { text: string; k: Look; s: Sprite; over?: Sprite; x: number; y: number; t: number; dir: number; seed: number; top: number; hw: number; value?: number }
interface Spark { x: number; y: number; vx: number; vy: number; t: number; life: number; c: string; big: boolean }

const STILL = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Numbers {
  private g: CanvasRenderingContext2D; private cell = 2; private w = 1; private h = 1; private live: Pop[] = []; private sparks: Spark[] = []; private made = new Map<string, Sprite>(); private clean = true; private n = 0;
  /** What to keep clear of along the top, in CSS pixels, for something that reaches as far right as that x. */
  constructor(private c: HTMLCanvasElement, private roof: (x: number) => number = () => 0) { this.g = c.getContext('2d')!; }

  /** cell: the size of one of the picture's pixels, in CSS pixels, so that both are drawn on one grid.
      right: how much of the view buttons lie over on that side. */
  resize(w: number, h: number, cell: number, right = 0) {
    this.wide = Math.ceil((w - right) / cell);
    if (!w || !h || !cell || (w === this.box[0] && h === this.box[1] && cell === this.cell)) return;
    this.box = [w, h]; this.cell = cell;
    this.w = Math.ceil(w / cell); this.h = Math.ceil(h / cell); this.c.width = this.w; this.c.height = this.h;
    this.c.style.width = `${this.w * cell}px`; this.c.style.height = `${this.h * cell}px`; this.clean = true;
  }
  private box = [0, 0]; private wide = 1;
  private sprite(text: string, k: Look) {
    const id = `${text}|${k.size}|${k.ink[0]}${k.ink[1] ?? ''}${k.board ?? ''}`; let s = this.made.get(id); if (s) return s;
    if (this.made.size > 160) this.made.delete(this.made.keys().next().value!);
    this.made.set(id, s = new Sprite(face(text, k.size), k)); return s;
  }

  /** x, y in CSS pixels. amount: say a number instead of a text. */
  say(what: string | number, kind: Kind, x: number, y: number, o: Told = {}) {
    let k = KINDS[kind]; const value = typeof what === 'number' ? what : undefined;
    if (o.crit) k = { ...k, size: 3, way: 'slam', life: 1.3, flash: k.flash ?? deep(k.ink[Math.min(2, k.ink.length - 1)]) };
    const sign = kind === 'heal' || kind === 'gold' ? '+' : kind === 'ouch' || kind === 'slam' || kind === 'drain' ? '-' : '', text = value === undefined ? what as string : sign + brief(value);
    let s = this.sprite(text, k); if (value === undefined && k.size === 3 && s.w > this.wide * 0.86) s = this.sprite(text, k = { ...k, size: 1 });
    const over = o.crit ? 'Critical!' : o.over, p: Pop = { text, k, s, over: over ? this.sprite(over, { ...k, size: 1 }) : undefined, x: x / this.cell, y: y / this.cell, t: 0, dir: Math.sign(o.dir ?? 0) || (this.n % 2 ? 1 : -1), seed: this.n++, top: 0, hw: 0, value: k.roll && !STILL ? value : undefined };
    const hw = Math.max(s.w, p.over?.w ?? 0) / 2 + 1, top = (p.over ? p.over.h : 0) + s.h / 2 + 1, floor = this.h - s.h / 2 - 1;
    p.x = Math.max(hw, Math.min(this.wide - hw, p.x)); const roof = this.roof((p.x + hw) * this.cell) / this.cell + top; p.y = Math.max(roof, Math.min(floor, p.y)); p.top = top; p.hw = hw;
    // never on top of one another: it takes the next free place, up for what he deals and down for what he takes
    const step = k.way === 'drop' || k.way === 'pull' ? 1 : -1; let going = step;
    for (let i = 0; i < 6; i++) {
      const hit = this.live.find((q) => q.t < q.k.life * 0.7 && Math.abs(q.x - p.x) < (Math.max(q.s.w, q.over?.w ?? 0)) / 2 + hw - 2 && p.y - top < q.y + q.s.h / 2 - 1 && p.y + s.h / 2 > q.y - q.s.h / 2 - (q.over?.h ?? 0) + 1);
      if (!hit) break;
      const to = going < 0 ? hit.y - hit.s.h / 2 - (hit.over?.h ?? 0) - s.h / 2 - 2 : hit.y + hit.s.h / 2 + top + 1;
      if (to < roof || to > floor) { if (going !== step) break; going = -step; } else p.y = to;
    }
    if (this.live.length > 28) this.live.shift();
    this.live.push(p);
    if (k.flash && !STILL && !p.value) this.burst(p);
  }
  private burst(p: Pop) {
    const n = p.k.roll ? 34 : 18;
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + Math.random() * 0.3, v = 50 + Math.random() * 90; this.sparks.push({ x: p.x + Math.cos(a) * p.s.w * 0.4, y: p.y + Math.sin(a) * p.s.h * 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - 30, t: 0, life: 0.3 + Math.random() * 0.45, c: p.k.ink[i % 2], big: i % 3 === 0 }); }
  }
  clear() { this.live = []; this.sparks = []; }

  frame(dt: number) {
    if (!this.live.length && !this.sparks.length) { if (!this.clean) { this.g.clearRect(0, 0, this.w, this.h); this.clean = true; } return; }
    const { g } = this; this.clean = false; g.clearRect(0, 0, this.w, this.h); g.imageSmoothingEnabled = false;
    for (const p of this.live) p.t += dt;
    this.live = this.live.filter((p) => p.t < p.k.life);
    // crits last, so that nothing small is ever drawn over one
    for (const p of [...this.live].sort((a, b) => a.k.size - b.k.size)) this.draw(p);
    for (const s of this.sparks) { s.t += dt; s.vy += 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt; const n = s.big && s.t < s.life * 0.5 ? 2 : 1; g.fillStyle = s.c; g.fillRect(Math.round(s.x), Math.round(s.y), n, n); }
    this.sparks = this.sparks.filter((s) => s.t < s.life);
  }
  private draw(p: Pop): void {
    const { t, k, dir, seed } = p; let dx = 0, dy = 0, big = 1, white = false; const u = t / k.life, ease = (a: number) => 1 - (1 - Math.min(1, a)) ** 3;
    if (!STILL) switch (k.way) {
      // thrown off by the blow: up, over, and beginning to fall
      case 'fly': { const v = 34 + (seed * 7) % 12; dx = dir * (k.size === 2 ? 20 : 26) * t; dy = -(v + k.size * 8) * t + 62 * t * t; white = t < 0.05; if (t < 0.035 && k.size > 1) big = 2; break; }
      case 'climb': dy = -30 * ease(u) - 6 * t; dx = Math.sin(t * 9 + seed * 2.1) * 2.4 + ((seed % 3) - 1) * 7 * ease(u * 2); break;
      case 'drop': dx = -dir * 9 * ease(u); dy = t < 0.09 ? -46 * t : -4 + 70 * (t - 0.09) ** 2; white = t < 0.045; break;
      case 'pull': dx = dir * 44 * u * u; dy = -10 * u + Math.sin(t * 16 + seed) * 1.4; break;
      case 'lift': dy = -20 * ease(u * 1.4); break;
      // comes down out of the picture, hits, and rattles
      case 'slam': {
        if (p.value !== undefined) { const r = 0.34; if (t < r) { this.put(this.sprite(brief(p.value * (0.08 + 0.92 * (t / r) ** 1.6)), k), p.x + ((Math.floor(t * 40) * 7) % 3) - 1, p.y, 1); return; } p.value = undefined; p.t = 0; this.burst(p); return this.draw(p); }
        if (t < 0.075) { big = t < 0.04 ? 3 : 2; white = true; } else { const s = Math.max(0, 1 - (t - 0.075) / 0.26), f = Math.floor(t * 36); dx = [2, -2, 1, -1][f % 4] * Math.ceil(s * 1.5) * (s > 0 ? 1 : 0); dy = [1, -1, -1, 1][f % 4] * Math.ceil(s) * (s > 0 ? 1 : 0); white = t < 0.11; }
        if (u > 0.72) dy -= 26 * (u - 0.72) ** 2 * 10; break; }
      case 'stamp': if (t < 0.05) { big = 2; white = true; } else dy = t < 0.1 ? 1 : 0; break;
      case 'slide': dx = t < 0.09 ? -16 * (1 - t / 0.09) : 0; break;
    }
    const left = k.life - t, gone = left < 0.2 ? Math.min(15, Math.floor((1 - left / 0.2) * 16)) : 0, x = p.x + dx, y = Math.max(this.roof((p.x + p.hw) * this.cell) / this.cell + p.top, p.y + dy);
    if (k.flash && !STILL && t < 0.3) this.star(x, y, p, t / 0.3);
    this.put(p.s, x, y, big, gone, white);
    if (p.over && (STILL || t > 0.1)) this.put(p.over, x - dir * 3, y - p.s.h / 2 - p.over.h / 2 + 1 + (t < 0.15 && !STILL ? 3 : 0), 1, gone, t < 0.15 && !STILL);
  }
  /** Twice or three times its size only for the instant it appears, and always by a whole number. */
  private put(s: Sprite, x: number, y: number, big: number, gone = 0, white = false): void {
    const w = s.w * big, h = s.h * big; if (w > this.w * 1.1 && big > 1) return this.put(s, x, y, big - 1, gone, white);
    this.g.drawImage(s.get(gone, white), Math.round(x - w / 2), Math.round(y - h / 2), w, h);
  }
  private stars = new Map<string, HTMLCanvasElement>();
  /** The jagged flash behind a crit. It opens in a blink and comes apart, in eight drawings that are kept for the next one. */
  private star(cx: number, cy: number, p: Pop, u: number) {
    const f = Math.min(7, Math.floor(u * 8)), W = Math.round(p.s.w * 0.155) * 4 + 10, H = Math.round(p.s.h * 0.62) + 9, id = `${f}|${W}|${H}|${p.seed % 3}|${p.k.flash}`; let c = this.stars.get(id);
    if (!c) {
      if (this.stars.size > 120) this.stars.delete(this.stars.keys().next().value!);
      const k = (f + 0.5) / 8, open = Math.min(1, 0.6 + k * 1.6), gone = Math.floor(Math.max(0, k - 0.35) / 0.65 * 16), rx = Math.ceil(W * 1.4), ry = Math.ceil(H * 1.4), n = parseInt(p.k.flash!.slice(1), 16), seed = p.seed % 3, spikes = 13;
      c = document.createElement('canvas'); c.width = rx * 2 + 1; c.height = ry * 2 + 1; const g = c.getContext('2d')!, im = g.createImageData(c.width, c.height);
      for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
        if (BAYER[((y + ry) & 3) * 4 + ((x + rx) & 3)] < gone) continue;
        const q = (Math.atan2(y / H, x / W) / 6.2832 + 0.5) * spikes, long = 0.72 + 0.62 * Math.abs(Math.sin(((Math.floor(q) % spikes) + 1) * 12.9 + seed)), edge = 0.66 + (long - 0.66) * (1 - Math.abs((q % 1) - 0.5) * 2), r = Math.hypot(x / W, y / H) / open;
        if (r <= edge) im.data.set(r > edge - 0.13 ? [255, 246, 216, 255] : [n >> 16, (n >> 8) & 255, n & 255, 255], ((y + ry) * c.width + x + rx) * 4);
      }
      g.putImageData(im, 0, 0); this.stars.set(id, c);
    }
    this.g.drawImage(c, Math.round(cx) - (c.width >> 1), Math.round(cy) - (c.height >> 1));
  }
}
