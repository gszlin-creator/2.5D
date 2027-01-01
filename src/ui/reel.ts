import { look } from './look';
import { Sheet } from './look/dots';
import { mug } from './look/mono';

/* A call-out is painted dot by dot, which takes longer than all the rest of a fight's frame. So every drawing of it is painted once, a
   sixtieth of a second apart, and kept like a strip of film, for the next time he shouts the same. Those he is likely to shout are
   painted ahead, one drawing at a time. */

const RATE = 60, KEEP = 14;
/** When a call-out has unrolled, and how long before its end it starts to go. In between it stands still. */
const COME = 0.5, GO = 0.3, HELD = 0.6;

export class Reel {
  /** Each drawing as a number for each dot, into `inks`: there are only a handful of colours, and this takes a quarter of the room. */
  private shots = new Map<number, Uint8Array>(); private inks: number[] = [0]; private left: number[];
  constructor(readonly w: number, readonly h: number, private text: string, private grand: boolean, private id: string | null, private life: number) {
    const n = Math.ceil(life * RATE) + 1; this.left = Array.from({ length: n }, (_, i) => i).filter((i) => this.at(i / RATE) === i); this.left.push(-1);
  }
  /** Which drawing shows at t. -1 is the one that stands still. */
  at(t: number) { return t > COME && this.life - t > GO ? -1 : Math.floor(t * RATE + 1e-6); }
  private paint(i: number) {
    const s = new Sheet(this.w, this.h), { inks } = this; look.shout(s, this.text, i < 0 ? HELD : i / RATE, i < 0 ? 9 : this.life, this.grand, this.id);
    const shot = new Uint8Array(s.d.length); let last = 0, as = 0; for (let k = 0; k < shot.length; k++) { const c = s.d[k]; if (c !== last) { last = c; as = inks.indexOf(c); if (as < 0) as = inks.push(c) - 1; } shot[k] = as; }
    this.shots.set(i, shot); return shot;
  }
  show(i: number, s: Sheet) { const shot = this.shots.get(i) ?? this.paint(i), { inks } = this, { d } = s; for (let k = 0; k < d.length; k++) d[k] = inks[shot[k]]; }
  /** Paints one more that is missing. False when there are none. */
  more() { for (let i; (i = this.left.shift()) !== undefined;) if (!this.shots.has(i)) { this.paint(i); return true; } return false; }
}

const reels = new Map<string, Reel>(); let face = mug;
/** The film of this call-out, begun if there is none. Those not shouted for longest are thrown away. */
export function reel(w: number, h: number, text: string, grand: boolean, id: string | null, life: number) {
  if (face !== mug) { face = mug; reels.clear(); } // his face is on some of them
  const key = `${w}|${h}|${grand}|${life}|${text}`, r = reels.get(key) ?? new Reel(w, h, text, grand, id, life); reels.delete(key); reels.set(key, r);
  if (reels.size > KEEP) reels.delete(reels.keys().next().value!); return r;
}
