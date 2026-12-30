import type { Combo, Status } from '../sim/engine';
import { FOES, type FoeId, SKILLS, type SkillId } from '../sim/data';

/* Everything a fight says in numbers and words, set in our own
   gothic pixel letters (tools/gothic-pixel.py). George is trying those out: GOTHIC = false, or ?text=plain in the address, brings
   back Grenze. Skill names go on a scroll.
   What it is can be told three ways at once, so nobody has to rely on colour: how big, how it moves, what it says.
   What he deals flies up and away, what he takes drops, fire climbs, a drain is pulled towards the foe that drinks it.
   Only crits and finishers slam. To add a kind, add a row to KINDS; a status gets a row in SAYS. */

export type Kind = 'hit' | 'blow' | 'throw' | 'fire' | 'trap' | 'sea' | 'dull' | 'spike' | 'burn' | 'hotburn' | 'core' | 'ouch' | 'slam' | 'drain' | 'heal' | 'gold' | 'block' | 'word' | 'call' | 'callcore'
  | 'good' | 'bad' | 'hot' | 'held';
type Way = 'fly' | 'slam' | 'climb' | 'drop' | 'pull' | 'lift' | 'stamp' | 'unroll';
interface Look {
  /** 0 small change, 1 an ordinary blow or a word, 2 a skill, 3 a crit. Sizes in PX. */
  size: 0 | 1 | 2 | 3;
  /** Bright, main, deep: letters are the main one, sparks and flashes use the others. */
  ink: readonly string[];
  way: Way; life: number;
  /** Written on a little scroll instead of outlined: the name of a skill as he uses it. grand: the finisher's. */
  scroll?: 'plain' | 'grand';
  /** Colour of the jagged flash behind it and of the sparks it throws. */
  flash?: string;
  /** Degrees it leans. */
  tilt?: number;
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
  word: { size: 3, ink: ['#f0ffa0', '#b4cc3c', '#93ab2c'], way: 'slam', life: 1.3, tilt: -6 },
  call: { size: 1, ink: [SOOT], way: 'unroll', life: 1.05, scroll: 'plain' },
  callcore: { size: 1, ink: [SOOT], way: 'unroll', life: 1.4, scroll: 'grand' },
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

const GOTHIC = !(typeof location !== 'undefined' && /[?&]text=plain/.test(location.search));
/** Type size, outline and height of a capital for each size of lettering, in CSS pixels. A gothic letter's pixel is always a whole number of the screen's. */
const dpr = () => Math.min(globalThis.devicePixelRatio || 1, 4), snap = (n: number) => Math.round(n * dpr()) / dpr();
const type = (size: Look['size']): [number, number, number] => { if (!GOTHIC) { const [px, edge] = ([[22, 5], [27, 6], [40, 8], [54, 10]] as const)[size]; return [px, edge, px * 0.68]; } const dot = snap([1.5, 2, 3, 4][size]); return [dot * 12.5, dot * 2, dot * 10]; };
/** The same share of a grid of sixteen is missing at each stage, so the flash comes apart in pixels and never fades. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** A darker one of the same colour, so that a number stands clear of its own flash. */
const deep = (c: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.55).toString(16).padStart(2, '0')).join('')}`;

/** One piece of lettering on the page. w and h are what it covers, in the picture's pixels. */
class Label {
  readonly el = document.createElement('span'); w = 1; h = 1; private was = ''; private main: string; private mid: number; private box = [0, 0];
  constructor(host: HTMLElement, text: string, private k: Look, private cell: number) {
    const [px, edge] = type(k.size), { el } = this, st = el.style; this.mid = k.scroll ? 0.5 : GOTHIC ? 0.4 : 0.55; st.transformOrigin = `50% ${this.mid * 100}%`; this.main = k.ink[k.ink.length >> 1]; st.visibility = 'hidden'; st.zIndex = `${k.size}`; host.append(el);
    if (k.scroll) {
      const [l, m, r, cap] = ['i', 'b', 'i', 'em'].map((t) => document.createElement(t)); el.className = `scroll ${k.scroll}`; cap.textContent = text[0]; m.append(cap, text.slice(1)); el.append(l, m, r);
      const w = el.offsetWidth; this.box = [w, el.offsetHeight]; st.setProperty('--half', `${w / 2 - 9}px`); this.w = w / cell; this.h = el.offsetHeight / cell;
    } else { if (GOTHIC) el.className = 'gothic'; st.fontSize = `${px}px`; st.webkitTextStrokeWidth = `${edge}px`; st.color = this.main; this.set(text); }
  }
  set(text: string) { const [, edge, tall] = type(this.k.size), { el } = this; el.textContent = text; this.box = [el.offsetWidth, el.offsetHeight]; const w = this.box[0] + edge; this.w = w / this.cell; this.h = (tall + edge + (this.k.tilt && !GOTHIC ? w * 0.1 : 0)) / this.cell; }
  /** Centred on x, y, in the picture's pixels. show: how much is left of it, or how far a scroll is open. */
  put(x: number, y: number, big = 1, show = 1, white = false) {
    const { el, k } = this, st = el.style; st.transform = `translate(${snap(x * this.cell - this.box[0] / 2)}px, ${snap(y * this.cell - this.box[1] * this.mid)}px)${big === 1 ? '' : ` scale(${big.toFixed(3)})`}${k.tilt && !GOTHIC ? ` rotate(${k.tilt}deg)` : ''}`;
    const now = `${white}${show.toFixed(2)}`; if (now === this.was) return; this.was = now;
    st.visibility = 'visible'; if (k.scroll) st.setProperty('--open', show.toFixed(2)); else { st.opacity = show.toFixed(2); st.color = white ? '#fff' : this.main; }
  }
}

/** These stay where they are put, so nothing may land on them until they are all but gone. */
const FIXED: Way[] = ['slam', 'stamp', 'unroll'];
interface Pop { text: string; k: Look; s: Label; over?: Label; x: number; y: number; t: number; nx: number; ny: number; dir: number; seed: number; top: number; hw: number; value?: number }
interface Spark { x: number; y: number; vx: number; vy: number; t: number; life: number; c: string; big: boolean }

const STILL = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Numbers {
  private g: CanvasRenderingContext2D; private cell = 2; private w = 1; private h = 1; private live: Pop[] = []; private sparks: Spark[] = []; private clean = true; private n = 0;
  /** roof: what to keep clear of along the top, in CSS pixels, for something that reaches as far right as that x. */
  private c = document.createElement('canvas');
  constructor(private host: HTMLElement, private roof: (x: number) => number = () => 0) { host.append(this.c); this.g = this.c.getContext('2d')!; for (const f of ['800 27px Grenze', '27px "Pirata One"', '27px "Scroll Capital"', '25px "Underdeep Gothic Pixel"']) void document.fonts.load(f, 'L1'); }

  /** cell: the size of one of the picture's pixels, in CSS pixels, so that flashes and sparks are drawn on its grid.
      right: how much of the view buttons lie over on that side. */
  resize(w: number, h: number, cell: number, right = 0) {
    this.wide = Math.ceil((w - right) / cell);
    if (!w || !h || !cell || (w === this.box[0] && h === this.box[1] && cell === this.cell)) return;
    if (cell !== this.cell) this.clear();
    this.box = [w, h]; this.cell = cell;
    this.w = Math.ceil(w / cell); this.h = Math.ceil(h / cell); this.c.width = this.w; this.c.height = this.h;
    this.c.style.width = `${this.w * cell}px`; this.c.style.height = `${this.h * cell}px`; this.clean = true;
  }
  private box = [0, 0]; private wide = 1;
  private label(text: string, k: Look) { return new Label(this.host, text, k, this.cell); }
  private drop(p: Pop) { p.s.el.remove(); p.over?.el.remove(); }

  /** x, y in CSS pixels. amount: say a number instead of a text. */
  say(what: string | number, kind: Kind, x: number, y: number, o: Told = {}) {
    let k = KINDS[kind]; if (k.scroll) this.live = this.live.filter((p) => { if (p.k.scroll) this.drop(p); return !p.k.scroll; }); // one scroll at a time
    const value = typeof what === 'number' ? what : undefined;
    if (o.crit) k = { ...k, size: 3, way: 'slam', life: 1.3, flash: k.flash ?? deep(k.ink[Math.min(2, k.ink.length - 1)]) };
    const sign = kind === 'heal' || kind === 'gold' ? '+' : kind === 'ouch' || kind === 'slam' || kind === 'drain' ? '-' : '', text = value === undefined ? what as string : sign + brief(value);
    let s = this.label(text, k); for (; value === undefined && k.size > 1 && s.w > this.wide * 0.86;) { s.el.remove(); s = this.label(text, k = { ...k, size: k.size === 3 ? 2 : 1 }); }
    const over = o.crit ? 'Critical!' : o.over, p: Pop = { text, k, s, over: over ? this.label(over, { ...k, size: 1, tilt: undefined }) : undefined, x: x / this.cell, y: y / this.cell, nx: 0, ny: 0, t: 0, dir: Math.sign(o.dir ?? 0) || (this.n % 2 ? 1 : -1), seed: this.n++, top: 0, hw: 0, value: k.roll && !STILL ? value : undefined };
    const hw = Math.max(s.w, p.over?.w ?? 0) / 2 + 1, top = (p.over ? p.over.h : 0) + s.h / 2 + 1, floor = this.h - s.h / 2 - 1;
    p.x = Math.max(hw, Math.min(this.wide - hw, p.x)); const roof = this.roof((p.x + hw) * this.cell) / this.cell + top; p.y = Math.max(roof, Math.min(floor, p.y)); p.top = top; p.hw = hw;
    // never on top of one another: it takes the next free place, up for what he deals and down for what he takes
    const step = k.way === 'drop' || k.way === 'pull' ? 1 : -1; let going = step;
    for (let i = 0; i < 6; i++) {
      const hit = this.live.find((q) => q.t < (FIXED.includes(q.k.way) ? q.k.life - 0.15 : q.k.life * 0.7) && Math.abs(q.nx - p.x) < (Math.max(q.s.w, q.over?.w ?? 0)) / 2 + hw - 2 && p.y - top < q.ny + q.s.h / 2 - 1 && p.y + s.h / 2 > q.ny - q.s.h / 2 - (q.over?.h ?? 0) + 1);
      if (!hit) break;
      // a small step aside keeps a number by the foe it belongs to
      const side = p.x < hit.nx ? -1 : 1, aside = hit.nx + side * (Math.max(hit.s.w, hit.over?.w ?? 0) / 2 + hw - 1);
      if (!k.scroll && Math.abs(aside - p.x) < 32 && aside >= hw && aside <= this.wide - hw) { p.x = aside; continue; }
      const to = going < 0 ? hit.ny - hit.s.h / 2 - (hit.over?.h ?? 0) - s.h / 2 - 2 : hit.ny + hit.s.h / 2 + top + 1;
      if (to < roof || to > floor) { if (going !== step) break; going = -step; } else p.y = to;
    }
    p.nx = p.x; p.ny = p.y;
    if (this.live.length > 24) this.drop(this.live.shift()!);
    this.live.push(p);
    if (k.flash && !STILL && !p.value) this.burst(p);
  }
  private burst(p: Pop) {
    const n = p.k.roll ? 34 : 18;
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + Math.random() * 0.3, v = 50 + Math.random() * 90; this.sparks.push({ x: p.x + Math.cos(a) * p.s.w * 0.4, y: p.y + Math.sin(a) * p.s.h * 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - 30, t: 0, life: 0.3 + Math.random() * 0.45, c: p.k.ink[i % 2], big: i % 3 === 0 }); }
  }
  clear() { for (const p of this.live) this.drop(p); this.live = []; this.sparks = []; }

  frame(dt: number) {
    if (!this.live.length && !this.sparks.length) { if (!this.clean) { this.g.clearRect(0, 0, this.w, this.h); this.clean = true; } return; }
    const { g } = this; this.clean = false; g.clearRect(0, 0, this.w, this.h); g.imageSmoothingEnabled = false;
    for (const p of this.live) p.t += dt;
    this.live = this.live.filter((p) => { if (p.t < p.k.life) return true; this.drop(p); return false; });
    for (const p of this.live) this.draw(p);
    for (const s of this.sparks) { s.t += dt; s.vy += 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt; const n = s.big && s.t < s.life * 0.5 ? 2 : 1; g.fillStyle = s.c; g.fillRect(Math.round(s.x), Math.round(s.y), n, n); }
    this.sparks = this.sparks.filter((s) => s.t < s.life);
  }
  private draw(p: Pop): void {
    const { t, k, dir, seed } = p; let dx = 0, dy = 0, big = 1, white = false, show = k.scroll ? 1 : Math.min(1, (k.life - t) / 0.2); const u = t / k.life, ease = (a: number) => 1 - (1 - Math.min(1, a)) ** 3;
    if (!STILL) switch (k.way) {
      // thrown off by the blow: up, over, and beginning to fall
      case 'fly': { const v = 34 + (seed * 7) % 12; dx = dir * (k.size === 2 ? 20 : 26) * t; dy = -(v + k.size * 8) * t + 62 * t * t; white = t < 0.05; if (k.size > 1) big = 1 + 0.8 * Math.max(0, 1 - t / 0.09); break; }
      case 'climb': dy = -30 * ease(u) - 6 * t; dx = Math.sin(t * 9 + seed * 2.1) * 2.4 + ((seed % 3) - 1) * 7 * ease(u * 2); break;
      case 'drop': dx = -dir * 9 * ease(u); dy = t < 0.09 ? -46 * t : -4 + 70 * (t - 0.09) ** 2; white = t < 0.045; break;
      case 'pull': dx = dir * 44 * u * u; dy = -10 * u + Math.sin(t * 16 + seed) * 1.4; break;
      case 'lift': dy = -20 * ease(u * 1.4); break;
      // comes down out of the picture, hits, and rattles
      case 'slam': {
        if (p.value !== undefined) { const r = 0.34; if (t < r) { p.s.set(brief(p.value * (0.08 + 0.92 * (t / r) ** 1.6))); p.s.put(p.x + ((Math.floor(t * 40) * 7) % 3) - 1, p.y); return; } p.s.set(p.text); p.value = undefined; p.t = 0; this.burst(p); return this.draw(p); }
        if (t < 0.075) { big = 1 + 1.8 * (1 - t / 0.075); white = true; } else { const s = Math.max(0, 1 - (t - 0.075) / 0.26), f = Math.floor(t * 36); dx = [2, -2, 1, -1][f % 4] * Math.ceil(s * 1.5) * (s > 0 ? 1 : 0); dy = [1, -1, -1, 1][f % 4] * Math.ceil(s) * (s > 0 ? 1 : 0); white = t < 0.11; }
        if (u > 0.72) dy -= 26 * (u - 0.72) ** 2 * 10; break; }
      case 'stamp': big = 1 + 0.7 * Math.max(0, 1 - t / 0.08); white = t < 0.05; break;
      // snaps open, and rolls up again when it is done
      case 'unroll': show = Math.min(1, ease(t / 0.16), (k.life - t) / 0.12); break;
    }
    const x = p.x + dx, y = Math.max(this.roof((p.x + p.hw) * this.cell) / this.cell + p.top, p.y + dy);
    p.nx = x; p.ny = y;
    if (k.flash && !STILL && t < 0.3) this.star(x, y, p, t / 0.3);
    p.s.put(x, y, big, show, white);
    if (p.over && (STILL || t > 0.1)) p.over.put(x - dir * 3, y - p.s.h / 2 - p.over.h / 2 + 1 + (t < 0.15 && !STILL ? 3 : 0), 1, show, t < 0.15 && !STILL);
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
