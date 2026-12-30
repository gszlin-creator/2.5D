import { BLEED, DOT, Sheet, type Ramp, ramp, seedOf } from './dots';
import { warpaint } from './warpaint';
import { swag } from './swag';
import { lamplight } from './lamplight';
import { mono } from './mono';

/* Which of the looks is on, and how its pieces get onto the page. kit.ts asks for pieces; only the look decides how they are made. */
export type Role = 'card' | 'dim' | 'hot' | 'heavy' | 'channel' | 'bone' | 'work' | 'coin';
export interface Board { w: number; h: number; role: Role; loud: boolean; point: number; side: number; sideRole: Role; seed: number; n: number; what: 'title' | 'tab' | 'row' | 'card' | 'button' }
export type DiscState = 'ready' | 'cool' | 'empty' | 'on' | 'answer';
export interface Look {
  name: string; css: string;
  /** Finer dots than the usual, in CSS pixels, and how many of them a drawing may hang over by. */
  dot?: number; bleed?: number;
  /** How large a call-out's lettering is, for a look that sets its own. */
  measure?(text: string, grand: boolean, room: number): { w: number; h: number };
  board(s: Sheet, b: Board): void;
  ground(w: number, h: number, top: number, him?: Sheet): Sheet;
  shard(w: number, h: number): Sheet;
  disc(s: Sheet, id: string | null, tint: Ramp, state: DiscState): void;
  health(s: Sheet, w: number, h: number, k: number): void;
  /** u runs 0 to 1: over the screen, then with `out` off it again. */
  wipe(s: Sheet, u: number, out: boolean): void;
  shout(s: Sheet, text: string, t: number, life: number, grand: boolean, ink: Ramp): void;
}
export const LOOKS: Look[] = [warpaint, swag, lamplight, mono];
export let look: Look = LOOKS[3];
const told: (() => void)[] = [];
export const onLook = (f: () => void) => { told.push(f); };
export function wear(i: number) { look = LOOKS[i] ?? LOOKS[3]; document.documentElement.dataset.look = look.css; told.forEach((f) => f()); }

/** Each skill in the colour its numbers have in a fight. */
const T = { fire: '6a1c08 d8480c ff901c ffe070', brawl: '5c3a08 c4860c f8cc30 fff8b4', trap: '142c58 3464c8 6cb0ff d8f0ff', sea: '083c3c 128c80 38d8b4 c8fff0', earth: '3c2412 8c5c34 c89860 f4dcac', bone: '34284e 7464b8 b4a4ec f4ecff', bite: '4c0c2c b42460 fc64a0 ffd0e4', life: '143c14 309430 78d848 e0ffb4', steel: '1c2c34 5c7c8c a4c0cc f4fcff', coin: '4c2808 b87010 f4b82c fff0b0', lime: '2c4410 789820 b4d43c f0ffa0' };
const TINT: Record<string, keyof typeof T> = { kindle: 'fire', gale: 'fire', coals: 'fire', bonk: 'brawl', frenzy: 'bite', bite: 'bite', guard: 'steel', sharpen: 'steel', frost: 'trap', anchor: 'sea', reel: 'sea', snack: 'life', sand: 'earth', grave: 'earth', skulls: 'bone', rummage: 'coin', change: 'coin', core: 'lime' };
const RAMPS = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, ramp(v)])) as Record<keyof typeof T, Ramp>;
export const tintOf = (id: string | null): Ramp => RAMPS[TINT[id ?? ''] ?? 'steel'];

export function under(e: HTMLElement, cls = 'cut') { let c = e.querySelector<HTMLCanvasElement>(`:scope > canvas.${cls}`); if (!c) { c = document.createElement('canvas'); c.className = cls; c.setAttribute('aria-hidden', 'true'); e.prepend(c); } return c; }
export const dotOf = () => look.dot ?? DOT;
export function place(c: HTMLCanvasElement, s: Sheet, bleed = look.bleed ?? BLEED) { const d = dotOf(); s.to(c); c.style.width = `${s.w * d}px`; c.style.height = `${s.h * d}px`; c.style.left = c.style.top = `${-bleed * d}px`; }
export { seedOf };
