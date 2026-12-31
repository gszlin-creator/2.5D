import * as THREE from 'three';
import type { Clay } from './clay';
import { type Heavy, heavy, STOCK, Thing } from './props';
import type { Model } from './rig';

/* Paid in Full. Every fight ends with the bill: something far too big leaves the sack, comes down on whoever has just lost, and
   goes back in the sack, because he always goes back for it. A creep gets one thing. A boss gets everything he owns, one after
   another, and then the stamp. Only for show: the rules were done with the foe before the first of it leaves the sack.
   Times are seconds from the moment he reaches for the sack. */

export const CREEP = { reach: 0.1, land: 0.6, back: 0.42, walk: 1.2 } as const;
export const BOSS = {
  reach: 0.12,
  /** What falls, when it lands, and how far to one side of the foe, in shares of how wide it stands. */
  rain: [['bell', 0.95, -0.75], ['safe', 1.17, 0.8], ['bath', 1.37, -0.3], ['anvil', 1.53, 0.42]] as readonly (readonly [Heavy, number, number])[],
  stamp: 2.25, back: 0.95, /** After the stamp, and how much longer if there is something to tell first. */ receipt: 0.85, news: 0.65, walk: 4.2,
} as const;
/** The rules may have been done with a creep for a while before the blow is seen, and the next one will not wait: then all of it goes quicker. */
export const hurry = (late: number) => Math.max(0.6, Math.min(1, (1.9 - late) / 1.1));
/** How long a word that came with the win waits, so that it is not said over the blow. */
export const HUSH = { creep: 0.35, boss: 1.9 } as const;

interface Fall { a: Thing; t: number; land: number; leave: number; from: THREE.Vector3; to: THREE.Vector3; high: number; size: number; top: number; roll: THREE.Vector3; back: number; at: THREE.Vector3; seat: THREE.Vector3 }
const RETURN = 0.36;

export class Payoff {
  readonly group = new THREE.Group();
  private things = new Map<Heavy, Thing>(); private made = new Map<Heavy, Model>(); private falls: Fall[] = []; private used = 0;
  private get order(): Heavy[] { return [...STOCK, 'stamp']; }
  /** Gets the next of them ready, a few milliseconds at a time. False once all are. */
  prepare(ms: number) {
    const id = this.order.find((x) => !this.things.has(x)); if (!id) return false;
    let m = this.made.get(id); if (!m) { this.made.set(id, m = heavy(id)); return true; }
    if ((m.root.userData.clay as Clay | undefined)?.ahead(ms) ?? true) this.thing(id); return true;
  }
  private thing(id: Heavy) { let a = this.things.get(id); if (!a) { this.things.set(id, a = new Thing(this.made.get(id) ?? heavy(id))); a.mesh.visible = false; this.group.add(a.mesh); } return a; }
  next(): Heavy { return STOCK[this.used++ % STOCK.length]; }
  /** leave: when it comes out of the sack. top: how high up it strikes; from there it rolls off along `roll`. back: how long it lies there. */
  drop(id: Heavy, o: { from: THREE.Vector3; to: THREE.Vector3; leave: number; land: number; high: number; size: number; back: number; top?: number; roll?: THREE.Vector3 }) {
    const a = this.thing(id); this.falls = this.falls.filter((f) => f.a !== a); a.u.gone.value = 0; a.u.glow.value = 1; a.mesh.visible = false;
    this.falls.push({ a, t: 0, top: 0, roll: new THREE.Vector3(), at: new THREE.Vector3(), seat: new THREE.Vector3(), ...o });
  }
  /** Whatever is still out goes back at once: the next one is already here. */
  stow() { for (const f of this.falls) { if (f.t < f.land) f.a.mesh.visible = false; f.back = Math.min(f.back, f.t - f.land); } this.falls = this.falls.filter((f) => f.t >= f.land); }
  clear() { for (const f of this.falls) f.a.mesh.visible = false; this.falls = []; }

  update(dt: number, t: number, yaw: number, sack: THREE.Vector3) {
    for (const f of this.falls) {
      f.t += dt; const m = f.a.mesh, k = (f.t - f.leave) / (f.land - f.leave), after = f.t - f.land, gone = (after - f.back) / RETURN; let tip = 0;
      m.visible = k > 0 && gone < 1; if (!m.visible) continue;
      if (k < 1) {
        // up out of the sack, a moment to be appreciated, and down
        const e = 1 - (1 - Math.min(1, k / 0.62)) ** 3, fall = Math.max(0, (k - 0.76) / 0.24) ** 2;
        m.scale.setScalar(f.size * (0.2 + 0.8 * e)); f.at.lerpVectors(f.from, f.to, e); f.at.y = f.from.y + (f.to.y + f.high - f.from.y) * e - (f.high - f.top) * fall;
      } else {
        const r = f.top ? Math.min(1, Math.max(0, after - 0.08) / 0.4) : 0; tip = r * 0.55;
        m.scale.setScalar(f.size); f.at.copy(f.to).addScaledVector(f.roll, r); f.at.y += f.top * (1 - r * r) + Math.abs(Math.sin(after * 13)) * 0.16 * Math.max(0, 1 - after / 0.32) * (f.top ? 0 : 1);
        if (gone > 0) { const e = gone ** 1.5; tip *= 1 - e; m.scale.setScalar(f.size * (1 - 0.88 * e)); f.seat.copy(f.at).lerp(sack, e); f.seat.y += Math.sin(e * Math.PI) * 0.9; m.position.copy(f.seat); }
      }
      if (gone <= 0 || k < 1) m.position.copy(f.at);
      f.a.pose(yaw + 0.35, { t, anim: 'idle', k: tip, walk: 0, windup: 0, stun: 0, attack: 0 });
    }
    for (const f of this.falls) if (f.t - f.land >= f.back + RETURN) f.a.mesh.visible = false;
    this.falls = this.falls.filter((f) => f.t - f.land < f.back + RETURN);
  }
}
