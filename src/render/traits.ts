import * as THREE from 'three';
import type { Trait } from '../sim/creeps';
import type { Fx } from './fx';
import { type Prop, Thing, prop } from './props';

/* The trait a creep shares with its place: a small sign held over its head from the moment it arrives, and a word for it before the first blow.
   The stage says when and where; nothing here decides anything. */

type P = THREE.Vector3;
export interface Lent { art: Fx; later(t: number, f: () => void): void; crown(): P; eye(): P; say(what: string, at: P): void; /** How far up the screen a spot is, from -1 at the bottom to 1 at the top. */ up(at: P): number; /** Where the foe's name plate ends over that spot, on the same scale. */ roof(at: P): number }
/** How far a sign may sink to stay below the name plate: to come into view, and to stay there. A taller creep goes without, and the seal on its plate says the trait. */
const SINK = [0.3, 0.6];
const SIGN: Record<Trait, Prop> = { armoured: 'signPlate', damp: 'signDrop', slippery: 'signEel', nasty: 'signThorn' };
const NAME: Record<Trait, string> = { armoured: 'Armoured', damp: 'Damp', slippery: 'Slippery', nasty: 'Nasty' }, DID: Partial<Record<Trait, string>> = { slippery: 'Slipped out', nasty: '+1s rest' };
const HUE: Record<Trait, THREE.Color> = { armoured: new THREE.Color(0.7, 0.72, 0.8), damp: new THREE.Color(0.45, 0.7, 0.95), slippery: new THREE.Color(0.6, 0.85, 0.6), nasty: new THREE.Color(0.9, 0.35, 0.4) };

export class Traits {
  private signs = new Map<Trait, Thing>(); private half: Thing | null = null; private on: Trait | null = null; private age = 0; private jolt = 0; private roof = 1; private look = 0; private room = false;
  constructor(private scene: THREE.Scene, private k: Lent) {}
  /** The four signs are made a few milliseconds at a time while nothing needs them, so that the first creep to carry one does not stop the fight. */
  private ready(ms: number) {
    const next = (Object.keys(SIGN) as Trait[]).find((t) => !this.signs.has(t)); if (!next) return;
    const a = this.half ?? (this.half = new Thing(prop(SIGN[next]), true)); if (!this.half.mesh.parent) { a.mesh.visible = false; this.scene.add(a.mesh); }
    if (a.ahead(ms)) { this.signs.set(next, a); this.half = null; }
  }
  event(e: { id: Trait; what: 'named' | 'did' }) {
    const at = this.k.crown(); at.y += 0.9;
    if (e.what === 'named') { this.on = e.id; this.age = 0; this.look = 0; this.room = false; this.k.say(NAME[e.id], at); return; }
    // the rules are ahead of the picture: the trap is still in the air when it has already slipped it, so the word waits for the trap to be seen
    this.k.later(e.id === 'slippery' ? 0.9 : 0, () => { if (this.on !== e.id) return; const q = this.k.crown(); q.y += 0.9; this.jolt = 0.3; this.k.art.star(q, 0.3, HUE[e.id], 0.1); const w = DID[e.id]; if (w) this.k.say(w, q); });
  }
  /** A fight picked up half way, from a save: the creep was named before he left. */
  wear(id?: Trait) { this.on = id ?? null; this.age = 1; this.look = 0; }
  /** The foe has gone. */
  clear() { this.on = null; for (const a of this.signs.values()) a.mesh.visible = false; }
  frame(dt: number, t: number, foe: boolean, draw: boolean) {
    this.ready(2); this.age += dt; this.jolt = Math.max(0, this.jolt - dt);
    for (const [id, a] of this.signs) {
      const show = foe && this.on === id && this.age > 0.2; /* its name plate is up by then */ a.mesh.visible = show; if (!show) continue;
      const at = this.k.crown(), eye = this.k.eye(), m = a.mesh; at.y += 0.18 + Math.round(Math.sin(t * 3) * 2) * 0.03 + (this.jolt > 0 ? 0.12 : 0); // bobs in steps, and hops when it does its thing
      const near = new THREE.Vector3(eye.x - at.x, 0, eye.z - at.z).normalize(); at.addScaledVector(near, 0.5); at.y += 0.45; // a hat or a lamp on its head must not hide it
      if (this.age >= this.look) { this.roof = this.k.roof(at); this.look = this.age + 0.1; }
      let sunk = 0; for (; sunk <= SINK[1] && this.k.up(new THREE.Vector3(at.x, at.y + 0.6, at.z)) > this.roof; sunk += 0.1) at.y -= 0.1;
      this.room = sunk <= SINK[+this.room]; if (!this.room) { m.visible = false; continue; }
      m.position.copy(at); m.scale.setScalar(1.25 * Math.min(1, this.age * 2.5));
      if (draw) a.pose(Math.atan2(eye.x - at.x, eye.z - at.z), { t, anim: 'sit', k: 0, walk: 0, windup: 0, stun: 0, attack: 0 });
    }
  }
}
