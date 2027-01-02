import type { Combo, Status } from '../sim/engine';
import { look } from './look';
import { Sheet } from './look/dots';
import { type Reel, reel } from './reel';
import { FLOURISH, FOES, SENDOFF, type FoeId, SKILLS, type SkillId } from '../sim/data';

/* Everything a fight says in numbers and words, set in our own gothic pixel letters (tools/gothic-pixel.py). Skill names go
   on a scroll. What it is can be told three ways at once, so nobody has to rely on colour: how big, how it moves, what it says.
   What he deals flies up and away, what he takes drops, fire climbs, a drain is pulled towards the foe that drinks it.
   Only crits and finishers slam. Every effect has a colour of its own in INK, and the condition it leaves is named in the
   same one. To add a kind, add a row to KINDS; a status gets a row in SAYS. */

/** Three flat bands from the top of a letter to its foot. */
type Ink = readonly [string, string, string];
const INK = {
  bone: ['#fffaf0', '#f1e6cc', '#cdb98c'], dull: ['#b0a68e', '#8d8168', '#6f6450'],
  // his skills
  brawl: ['#fffcc8', '#ffe23c', '#e09c10'], fire: ['#ffe070', '#ff8c1a', '#e8400c'], white: ['#ffffff', '#ffec70', '#ff8c1a'], ghost: ['#ffffff', '#d6caff', '#9a84e4'],
  steel: ['#e4f6ff', '#74c0ff', '#4a8af0'], sea: ['#d4fff0', '#38e4bc', '#0e9a8c'], earth: ['#f8e2b4', '#cc9e64', '#9c6c40'], bite: ['#ffd4e6', '#ff68a6', '#cc2a6a'],
  edge: ['#ffffff', '#d4e6ee', '#8aa8b8'], ice: ['#ffffff', '#b4f4ff', '#54bcdc'], lime: ['#f0ffa0', '#b4cc3c', '#86a024'],
  // what comes in, and what is done to him
  life: ['#e4ffb8', '#7ce048', '#30a030'], coin: ['#fff6c0', '#ffc832', '#c47a14'], iron: ['#f4f0ea', '#b4b8bc', '#767e88'], blood: ['#ffb4a4', '#ff5844', '#d2342a'], violet: ['#f0d0ff', '#b860ff', '#8a48ec'],
} as const satisfies Record<string, Ink>;

type Way = 'fly' | 'slam' | 'climb' | 'drop' | 'pull' | 'lift' | 'stamp' | 'unroll';
interface Look {
  /** 0 small change, 1 an ordinary blow or a word, 2 a skill, 3 a crit. Sizes in DOT. */
  size: 0 | 1 | 2 | 3;
  ink: Ink;
  way: Way; life: number;
  /** Written on a little scroll instead of outlined: the name of a skill as he uses it, or No Refunds over a creep. grand: Paid in Full over a boss. */
  scroll?: 'plain' | 'grand';
  /** Colour of the jagged flash behind it and of the sparks it throws. */
  flash?: string;
  /** Rolls up to its value before it slams. */
  roll?: boolean;
}
export const KINDS = {
  hit: { size: 1, ink: INK.bone, way: 'fly', life: 0.7 },
  dull: { size: 0, ink: INK.dull, way: 'fly', life: 0.6 },
  blow: { size: 2, ink: INK.brawl, way: 'fly', life: 0.9 },
  throw: { size: 2, ink: INK.ghost, way: 'fly', life: 0.9 },
  fire: { size: 2, ink: INK.fire, way: 'fly', life: 0.9 },
  trap: { size: 2, ink: INK.steel, way: 'fly', life: 0.9 },
  sea: { size: 2, ink: INK.sea, way: 'fly', life: 0.9 },
  earth: { size: 2, ink: INK.earth, way: 'fly', life: 0.9 },
  bite: { size: 2, ink: INK.bite, way: 'fly', life: 0.9 },
  regrow: { size: 0, ink: INK.life, way: 'climb', life: 0.95 },
  spike: { size: 1, ink: INK.ice, way: 'fly', life: 0.8 },
  burn: { size: 0, ink: INK.fire, way: 'climb', life: 0.95 },
  bleed: { size: 0, ink: INK.bite, way: 'climb', life: 0.95 },
  hotburn: { size: 2, ink: INK.white, way: 'climb', life: 0.95 },
  core: { size: 3, ink: INK.coin, way: 'slam', life: 1.5, flash: '#8a4c14', roll: true },
  ouch: { size: 1, ink: INK.blood, way: 'drop', life: 0.75 },
  slam: { size: 3, ink: INK.blood, way: 'slam', life: 1.1, flash: '#74140f' },
  drain: { size: 0, ink: INK.violet, way: 'pull', life: 0.8 },
  heal: { size: 2, ink: INK.life, way: 'lift', life: 1.1 },
  gold: { size: 1, ink: INK.coin, way: 'lift', life: 1.1 },
  scrap: { size: 1, ink: INK.iron, way: 'lift', life: 1.1 },
  block: { size: 1, ink: INK.ice, way: 'stamp', life: 0.9 },
  broken: { size: 1, ink: INK.violet, way: 'stamp', life: 0.9 },
  word: { size: 3, ink: INK.lime, way: 'slam', life: 1.3 },
  call: { size: 1, ink: INK.bone, way: 'unroll', life: 1.2, scroll: 'plain' },
  paid: { size: 1, ink: INK.bone, way: 'unroll', life: 1.15, scroll: 'plain' },
  paidboss: { size: 1, ink: INK.bone, way: 'unroll', life: 1.55, scroll: 'grand' },
  // conditions, each in the colour of what causes it
  hot: { size: 1, ink: INK.fire, way: 'stamp', life: 1.1 },
  hotter: { size: 1, ink: INK.white, way: 'stamp', life: 1.1 },
  held: { size: 1, ink: INK.steel, way: 'stamp', life: 1.1 },
  hooked: { size: 1, ink: INK.sea, way: 'stamp', life: 1.1 },
  dirt: { size: 1, ink: INK.earth, way: 'stamp', life: 1.1 },
  dazed: { size: 1, ink: INK.brawl, way: 'stamp', life: 1.1 },
  keen: { size: 1, ink: INK.edge, way: 'stamp', life: 1.1 },
  rage: { size: 1, ink: INK.bite, way: 'stamp', life: 1.1 },
  quick: { size: 1, ink: INK.lime, way: 'stamp', life: 1.1 },
} satisfies Record<string, Look>;
export type Kind = keyof typeof KINDS;
/** What each lasting condition is called when it takes hold, how it looks, and over whom. */
export const SAYS: Record<Status, { text: string; kind: Kind; on: 'foe' | 'hero' }> = {
  burning: { text: 'Burning', kind: 'hot', on: 'foe' },
  hotter: { text: 'Burning hotter', kind: 'hotter', on: 'foe' },
  trapped: { text: 'Trapped', kind: 'held', on: 'foe' },
  blinded: { text: 'Blinded', kind: 'dirt', on: 'foe' },
  delayed: { text: 'Held back', kind: 'hooked', on: 'foe' },
  sharpened: { text: 'Sharpened', kind: 'keen', on: 'hero' },
  furious: { text: 'Furious', kind: 'rage', on: 'hero' },
  undermined: { text: 'Undermined', kind: 'dirt', on: 'foe' },
  buried: { text: 'Buried', kind: 'dirt', on: 'foe' },
  staggered: { text: 'Staggered', kind: 'dazed', on: 'foe' },
  baited: { text: 'Baited', kind: 'hooked', on: 'foe' },
  hurried: { text: 'Hurried', kind: 'quick', on: 'hero' },
  bleeding: { text: 'Bleeding', kind: 'rage', on: 'foe' },
  frozen: { text: 'Frozen', kind: 'held', on: 'foe' },
  fooled: { text: 'Sure to miss', kind: 'dirt', on: 'foe' },
};

const FIRES: string[] = ['kindle', 'coals', 'gale'], OWN: Partial<Record<SkillId | 'swing', Kind>> = { swing: 'hit', frost: 'trap', anchor: 'sea', reel: 'sea', sand: 'earth', grave: 'earth', bite: 'bite' };
/** How a blow of his should look, from what dealt it and how well the foe takes that. */
export function kindOf(id: SkillId | 'swing', foe?: FoeId, shut = false): Kind {
  const by = id === 'anchor' ? null : id === 'swing' || SKILLS[id].power === 'blade' ? 0 : 1, shell = foe && by !== null ? FOES[foe].shell?.[by] ?? 1 : 1;
  // whatever lands on something covered up looks like it, a throw through shells aside
  if ((id === 'swing' && shell < 1) || (shut && id !== 'anchor')) return 'dull';
  return OWN[id] ?? (FIRES.includes(id) ? 'fire' : id !== 'swing' && ['Brawling', 'Armed'].includes(SKILLS[id].kind) ? 'blow' : 'throw');
}
/** Long numbers are cut short, as in the menus. */
export const brief = (n: number) => (n < 10000 ? `${Math.round(n)}` : n < 1e6 ? `${(n / 1000).toFixed(1)}k` : `${(n / 1e6).toFixed(1)}m`);

export interface Told { /** Which way the blow was going across the screen. */ dir?: number; crit?: Combo; /** A smaller line over it. */ over?: string }

/** Size of one of a letter's pixels for each size of lettering, in CSS pixels, always a whole number of the screen's. A capital is ten of them tall. */
const DOT = [1.5, 2, 3, 4], dpr = () => Math.min(globalThis.devicePixelRatio || 1, 4), snap = (n: number) => Math.round(n * dpr()) / dpr();
/** The same share of a grid of sixteen is missing at each stage, so the flash comes apart in pixels and never fades. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** A darker one of the same colour, so that a number stands clear of its own flash. */
const deep = (c: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.55).toString(16).padStart(2, '0')).join('')}`;

/** A skill's name, called out in the look's own way. How big its dots are depends on the room. */
const CALL = (wide: number, grand: boolean) => (grand ? wide < 390 ? 1.25 : wide < 900 ? 2 : 2.5 : wide < 900 ? 1 : 1.5);
const idOf = (name: string) => name === SENDOFF ? 'paid' : Object.values(SKILLS).find((k) => k.name === name)?.id ?? null;

/** The film of a call-out for a view of this size, and how big its dots are. */
const filmed = (text: string, k: Look, room: number, tall: number) => { const grand = k.scroll === 'grand', dot = snap(CALL(room, grand)), { w, h } = look.measure(text, grand, Math.ceil(room / dot) + 2, tall / dot); return { dot, film: reel(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)), text, grand, idOf(text), k.life) }; };

/** One piece of lettering on the page. w and h are what it covers, in the picture's pixels. */
class Label {
  readonly el = document.createElement('span'); w = 1; h = 1; private was = ''; private mid: number; private box = [0, 0]; private dot: number;
  constructor(host: HTMLElement, text: string, private k: Look, private cell: number, room = 400, tall = 999) {
    const { el } = this, st = el.style; this.dot = snap(DOT[k.size]); st.fontSize = `${this.dot * 12.5}px`; st.setProperty('--dot', `${this.dot}px`); this.mid = k.scroll ? 0.5 : 0.4; st.transformOrigin = `50% ${this.mid * 100}%`; st.visibility = 'hidden'; st.zIndex = `${k.size}`; host.append(el);
    if (k.scroll) {
      const { dot: d, film } = filmed(text, k, room, tall), c = this.c = document.createElement('canvas'); this.dot = d; this.film = film; this.s = new Sheet(film.w, film.h);
      el.className = k.scroll === 'grand' ? 'shout grand' : 'shout'; el.setAttribute('aria-label', text); c.style.width = `${this.s.w * d}px`; c.style.height = `${this.s.h * d}px`; el.append(c); this.box = [this.s.w * d, this.s.h * d]; this.w = this.box[0] / cell; this.h = this.box[1] / cell;
    } else { el.className = 'gothic'; k.ink.forEach((c, i) => st.setProperty(`--ink${i}`, c)); this.set(text); }
  }
  private c?: HTMLCanvasElement; private s?: Sheet; private film?: Reel; private still = -2;
  /** Shows a call-out as it is t seconds in. In between its coming and going it stands still and is left alone. */
  tell(t: number) { const { s, c, film } = this; if (!s || !c || !film) return; const at = film.at(t); if (at === this.still) return; this.still = at; film.show(at, s); s.to(c); }
  set(text: string) { const { el, dot } = this; el.textContent = el.dataset.t = text; this.box = [el.offsetWidth, el.offsetHeight]; this.w = (this.box[0] + dot * 2) / this.cell; this.h = dot * 12 / this.cell; }
  /** Centred on x, y, in the picture's pixels. show: how much is left of it, or how far a scroll is open. */
  put(x: number, y: number, big = 1, show = 1, white = false) {
    const { el, k } = this, st = el.style; st.transform = `translate(${snap(x * this.cell - this.box[0] / 2)}px, ${snap(y * this.cell - this.box[1] * this.mid)}px)${big === 1 ? '' : ` scale(${big.toFixed(3)})`}`;
    const now = `${white}${show.toFixed(2)}`; if (now === this.was) return; this.was = now;
    st.visibility = 'visible'; if (!k.scroll) { st.opacity = show.toFixed(2); el.classList.toggle('struck', white); }
  }
}

/** These stay where they are put. */
const FIXED: Way[] = ['slam', 'stamp', 'unroll'];
interface Pop { text: string; k: Look; s: Label; over?: Label; x: number; y: number; t: number; nx: number; ny: number; dir: number; seed: number; top: number; hw: number; value?: number }
interface Spark { x: number; y: number; vx: number; vy: number; t: number; life: number; c: string; big: boolean }

const STILL = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Where a new one may go instead, in steps aside and rows away. */
const PLACES = [0, 1, -1, 2, -2, 3, -3].flatMap((aside) => [0, 1, 2, 3, -1, -2].map((up) => [aside, up] as const));
/** How far from its place a moving one is after t seconds. */
function drift({ k, dir, seed }: Pick<Pop, 'k' | 'dir' | 'seed'>, t: number): [number, number] {
  const u = t / k.life, ease = (a: number) => 1 - (1 - Math.min(1, a)) ** 3; if (STILL) return [0, 0];
  switch (k.way) {
    // thrown off by the blow: up, over, and beginning to fall
    case 'fly': return [dir * (k.size === 2 ? 20 : 26) * t, -(34 + (seed * 7) % 12 + k.size * 8) * t + 62 * t * t];
    case 'climb': return [Math.sin(t * 9 + seed * 2.1) * 2.4 + ((seed % 3) - 1) * 7 * ease(u * 2), -30 * ease(u) - 6 * t];
    case 'drop': return [-dir * 9 * ease(u), t < 0.09 ? -46 * t : -4 + 70 * (t - 0.09) ** 2];
    case 'pull': return [dir * 44 * u * u, -10 * u + Math.sin(t * 16 + seed) * 1.4];
    case 'lift': return [0, -20 * ease(u * 1.4)];
    default: return [0, 0];
  }
}

export class Numbers {
  private g: CanvasRenderingContext2D; private cell = 2; private w = 1; private h = 1; private live: Pop[] = []; private sparks: Spark[] = []; private clean = true; private n = 0;
  /** roof: what to keep clear of along the top, in CSS pixels, for something that reaches as far right as that x. floor: where the controls along the bottom begin. */
  private c = document.createElement('canvas');
  constructor(private host: HTMLElement, private roof: (x: number) => number = () => 0, private floor: () => number = () => Infinity) { host.append(this.c); this.g = this.c.getContext('2d')!; void document.fonts.load('25px "Underdeep Gothic Pixel"'); }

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
  private label(text: string, k: Look) { return new Label(this.host, text, k, this.cell, this.wide * this.cell, this.box[1]); }
  private drop(p: Pop) { p.s.el.remove(); p.over?.el.remove(); }

  /** x, y in CSS pixels. amount: say a number instead of a text. */
  say(what: string | number, kind: Kind, x: number, y: number, o: Told = {}) {
    let k: Look = KINDS[kind]; if (k.scroll === 'plain' && this.live.some((p) => p.k.scroll === 'grand' && p.t < p.k.life - 0.2)) return; // nothing talks over the finisher
    if (k.scroll) this.live = this.live.filter((p) => { if (p.k.scroll) this.drop(p); return !p.k.scroll; }); // one scroll at a time
    const value = typeof what === 'number' ? what : undefined;
    if (o.crit) k = { ...k, size: 3, way: 'slam', life: 1.3, flash: k.flash ?? deep(k.ink[Math.min(2, k.ink.length - 1)]) };
    const sign = kind === 'heal' || kind === 'gold' ? '+' : kind === 'ouch' || kind === 'slam' || kind === 'drain' ? '-' : '', text = value === undefined ? what as string : sign + brief(value);
    let s = this.label(text, k); for (; value === undefined && k.size > 1 && s.w > this.wide * 0.86;) { s.el.remove(); s = this.label(text, k = { ...k, size: k.size === 3 ? 2 : 1 }); }
    const over = o.crit ? 'Critical!' : o.over, p: Pop = { text, k, s, over: over ? this.label(over, { ...k, size: 1 }) : undefined, x: x / this.cell, y: y / this.cell, nx: 0, ny: 0, t: 0, dir: Math.sign(o.dir ?? 0) || (this.n % 2 ? 1 : -1), seed: this.n++, top: 0, hw: 0, value: k.roll && !STILL ? value : undefined };
    const hw = Math.max(s.w, p.over?.w ?? 0) / 2 + 1, top = (p.over ? p.over.h : 0) + s.h / 2 + 1, floor = this.h - s.h / 2 - 1;
    p.x = Math.max(hw, Math.min(this.wide - hw, p.x)); const roof = this.roof((p.x + hw) * this.cell) / this.cell + top; p.y = Math.max(roof, Math.min(floor, p.y)); p.top = top; p.hw = hw;
    // never on top of one another, now or on their way: of the places near by, the nearest in which it and those already up keep clear for as long as they can be read
    if (!k.scroll) {
      const step = k.way === 'drop' || k.way === 'pull' ? 1 : -1, row = s.h + 2, x0 = p.x, y0 = p.y, up = this.live.map((q) => ({ q, roof: this.roof((q.x + q.hw) * this.cell) / this.cell + q.top })); let best = Infinity;
      for (const [aside, rows] of PLACES) {
        const x = Math.max(hw, Math.min(this.wide - hw, x0 + aside * 20)), y = y0 + rows * row * step; if (y < roof || y > floor) continue;
        const cost = (Math.abs(x - x0) + Math.abs(y - y0)) / 60; if (cost >= best) continue;
        const all = cost + this.clash(p, x, y, roof, up); if (all < best) { best = all; p.x = x; p.y = y; }
      }
    }
    // the finisher's crosses the whole view, along the floor below the two of them
    if (k.scroll === 'grand') { p.x = this.wide / 2; p.y = this.h * (this.box[0] >= 800 ? 0.68 : this.box[1] < 640 ? 0.68 : 0.64); p.y = Math.min(p.y, this.h - s.h / 2 - 2); } else
    // a skill's name comes in from the left edge, low down, under the two of them and over the controls
    if (k.scroll) this.low(p);
    p.nx = p.x; p.ny = p.y;
    if (this.live.length > 24) this.drop(this.live.shift()!);
    this.live.push(p);
    if (k.flash && !STILL && !p.value) this.burst(p);
  }
  /** How much of it would be covered at x, y, or cover another, summed over the tenths of a second it can be read for. */
  private clash(p: Pop, x: number, y: number, roof: number, up: { q: Pop; roof: number }[]) {
    let sum = 0; const w = p.hw * 2, h = p.top + p.s.h / 2;
    for (let a = 0; a < Math.min(1, p.k.life - 0.1); a += 0.1) {
      const d = drift(p, a), px = x + d[0], py = Math.max(roof, y + d[1]);
      for (const { q, roof: top } of up) {
        if (q.t + a > q.k.life - 0.15) continue;
        const e = drift(q, q.t + a), qx = q.x + e[0], qy = Math.max(top, q.y + e[1]), ww = q.hw * 2, hh = q.top + q.s.h / 2, over = Math.min(p.hw + q.hw - Math.abs(px - qx), w, ww), deep = Math.min(py + p.s.h / 2, qy + q.s.h / 2) - Math.max(py - p.top, qy - q.top);
        if (over > 0 && deep > 0) sum += (over * deep) / Math.min(w * h, ww * hh);
      }
    }
    return sum;
  }
  private burst(p: Pop) {
    const n = p.k.roll ? 34 : 18;
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + Math.random() * 0.3, v = 50 + Math.random() * 90; this.sparks.push({ x: p.x + Math.cos(a) * p.s.w * 0.4, y: p.y + Math.sin(a) * p.s.h * 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - 30, t: 0, life: 0.3 + Math.random() * 0.45, c: p.k.ink[i % 2], big: i % 3 === 0 }); }
  }
  clear() { for (const p of this.live) this.drop(p); this.live = []; this.sparks = []; }

  /** What he may shout before long: films of it are made ahead, a drawing at a time, while nothing else is being said and only where there is time to spare: a phone that falls behind paints them as they are shown. */
  expect(names: string[]) { const id = `${names}|${this.wide}|${this.box}`; if (id === this.hoped || !this.box[0]) return; this.hoped = id; this.ahead = names.map((n) => filmed(n, KINDS[n === SENDOFF ? 'paid' : n === FLOURISH ? 'paidboss' : 'call'], this.wide * this.cell, this.box[1]).film); }
  private hoped = ''; private ahead: Reel[] = [];

  frame(dt: number) {
    if (dt < 0.02 && !this.live.some((p) => p.k.scroll) && this.ahead.length && !STILL && !this.ahead[0].more()) this.ahead.shift();
    if (!this.live.length && !this.sparks.length) { if (!this.clean) { this.g.clearRect(0, 0, this.w, this.h); this.clean = true; } return; }
    const { g } = this; this.clean = false; g.clearRect(0, 0, this.w, this.h); g.imageSmoothingEnabled = false;
    for (const p of this.live) p.t += dt;
    this.live = this.live.filter((p) => { if (p.t < p.k.life) return true; this.drop(p); return false; });
    for (const p of this.live) this.draw(p);
    for (const s of this.sparks) { s.t += dt; s.vy += 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt; const n = s.big && s.t < s.life * 0.5 ? 2 : 1; g.fillStyle = s.c; g.fillRect(Math.round(s.x), Math.round(s.y), n, n); }
    this.sparks = this.sparks.filter((s) => s.t < s.life);
  }
  private low(p: Pop) { p.x = p.s.w / 2; p.y = Math.min(this.h, this.floor() / this.cell) - p.s.h * 0.46; }
  private draw(p: Pop): void {
    const { t, k, dir } = p; let [dx, dy] = drift(p, t), big = 1, white = false, show = k.scroll ? 1 : Math.min(1, (k.life - t) / 0.2); const u = t / k.life;
    if (!STILL) switch (k.way) {
      case 'fly': white = t < 0.05; if (k.size > 1) big = 1 + 0.8 * Math.max(0, 1 - t / 0.09); break;
      case 'drop': white = t < 0.045; break;
      // comes down out of the picture, hits, and rattles
      case 'slam': {
        if (p.value !== undefined) { const r = 0.34; if (t < r) { p.s.set(brief(p.value * (0.08 + 0.92 * (t / r) ** 1.6))); p.s.put(p.x + ((Math.floor(t * 40) * 7) % 3) - 1, p.y); return; } p.s.set(p.text); p.value = undefined; p.t = 0; this.burst(p); return this.draw(p); }
        if (t < 0.075) { big = 1 + 1.8 * (1 - t / 0.075); white = true; } else { const s = Math.max(0, 1 - (t - 0.075) / 0.26), f = Math.floor(t * 36); dx = [2, -2, 1, -1][f % 4] * Math.ceil(s * 1.5) * (s > 0 ? 1 : 0); dy = [1, -1, -1, 1][f % 4] * Math.ceil(s) * (s > 0 ? 1 : 0); white = t < 0.11; }
        if (u > 0.72) dy -= 26 * (u - 0.72) ** 2 * 10; break; }
      case 'stamp': big = 1 + 0.7 * Math.max(0, 1 - t / 0.08); white = t < 0.05; break;
      // snaps open, and rolls up again when it is done
      case 'unroll': if (k.scroll === 'plain') this.low(p); break;
    }
    const x = p.x + dx; let y = Math.max(this.roof((p.x + p.hw) * this.cell) / this.cell + p.top, p.y + dy);
    // a number on its way up stops under a word that is standing there, or neither can be read
    if (!FIXED.includes(k.way)) for (const q of this.live) if (q !== p && q.k.way === 'stamp' && p.y > q.y - 2 && Math.abs(q.x - x) < q.s.w / 2 + p.s.w / 2) y = Math.max(y, q.y + q.s.h / 2 + p.top);
    p.nx = x; p.ny = y; if (k.scroll) p.s.tell(STILL ? 0.6 : t);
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
