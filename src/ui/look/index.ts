import { type Sheet, seedOf } from './dots';
import { mono } from './mono';
import { fable } from './fable';

/* What a look has to be able to draw, and how its pieces get onto the page. kit.ts asks for pieces; only the look decides how they are made. */
export type Role = 'card' | 'dim' | 'hot' | 'heavy' | 'channel' | 'bone' | 'work' | 'coin';
export interface Board { w: number; h: number; role: Role; loud: boolean; point: number; side: number; sideRole: Role; seed: number; n: number; what: 'title' | 'tab' | 'row' | 'card' | 'button' }
export type DiscState = 'ready' | 'cool' | 'empty' | 'on' | 'answer';
export interface Look {
  /** The size of a dot, in CSS pixels, and how many of them a drawing may hang over by. */
  dot: number; bleed: number;
  /** How large a call-out is, in dots, in a view so many dots wide. */
  /** A price's piece is only as wide as the price needs. */
  snug?: boolean;
  measure(text: string, grand: boolean, room: number, tall?: number): { w: number; h: number };
  board(s: Sheet, b: Board): void;
  ground(w: number, h: number, top: number, him?: Sheet): Sheet;
  shard(w: number, h: number): Sheet;
  /** What stands in front of his foot, where the picture of him is cut off. */
  rim?(w: number, h: number): Sheet;
  disc(s: Sheet, id: string | null, state: DiscState): void;
  health(s: Sheet, w: number, h: number, k: number): void;
  /** u runs 0 to 1: over the screen, then with `out` off it again. */
  wipe(s: Sheet, u: number, out: boolean): void;
  /** A title card: a new place, or a boss at the door. Only a look that has them. */
  card?(s: Sheet, title: string, boss: boolean, t: number, life: number): void;
  shout(s: Sheet, text: string, t: number, life: number, grand: boolean, id: string | null): void;
}
export const LOOKS = { mono, fable };
export let look: Look = fable;
/** Everything already drawn has to be drawn again after this. */
export function setLook(k: keyof typeof LOOKS) { look = LOOKS[k]; document.documentElement.dataset.tone = k; }

export function under(e: HTMLElement, cls = 'cut') { let c = e.querySelector<HTMLCanvasElement>(`:scope > canvas.${cls}`); if (!c) { c = document.createElement('canvas'); c.className = cls; c.setAttribute('aria-hidden', 'true'); e.prepend(c); } return c; }
export function place(c: HTMLCanvasElement, s: Sheet, bleed = look.bleed) { const d = look.dot; s.to(c); c.style.width = `${s.w * d}px`; c.style.height = `${s.h * d}px`; c.style.left = c.style.top = `${-bleed * d}px`; }
export { seedOf };
