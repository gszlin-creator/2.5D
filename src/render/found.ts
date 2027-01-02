import * as THREE from 'three';
import type { SkillId } from '../sim/data';
import type { Event } from '../sim/engine';
import type { Fx } from './fx';
import { type Prop, Thing, prop } from './props';

/* How the skills found in the depths look: what he takes out, what he does with it, and what it does to the foe. The stage says when and where and
   lends its paints; nothing here decides anything, and nothing here is drawn unless one of these skills is in use. */

type P = THREE.Vector3;
/** What the stage lends. */
export interface Tools { art: Fx; later(t: number, f: () => void): void; hero(): P; foe(): P; tall(): number; dir(): THREE.Vector2; yaw(): number; shake(n: number): void; pulse(p: P, c: number, k: number): void }
export interface Frame { turn: number; t: number; foe: boolean }
interface Put { a: Thing; id: Prop; from: P; to: P; t: number; time: number; arc: number; stay: number; scale: number; spin: boolean; lean: number; pop: boolean }
const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
const FIRE = C(1, 0.55, 0.15), PURPLE = C(0.72, 0.42, 0.95), LEAF = C(0.5, 0.85, 0.3), MINT = C(0.55, 1, 0.75), PINK = C(0.95, 0.4, 0.65), WATER = C(0.45, 0.7, 0.95), STRAW = C(0.85, 0.72, 0.4), DIRT = C(0.42, 0.34, 0.26);

export class Found {
  /** What the rules hold just now: the seed's size or -1, big blows the scarecrow will still take, and whether he sees double. */
  state = { seed: -1, ringer: 0, double: false };
  private puts: Put[] = []; private pool = new Map<Prop, Thing[]>(); private plant: Thing | null = null; private crow: Thing | null = null; private had = 0; private tilt = 0; private mote = 0;
  constructor(private scene: THREE.Scene, private k: Tools) {}
  private make(id: Prop) { const a = new Thing(prop(id)); a.mesh.visible = false; this.scene.add(a.mesh); return a; }
  /** Something shown for a while: from here to there in that time, then staying where it landed. */
  private put(id: Prop, from: P, to: P, time: number, o: Partial<Pick<Put, 'arc' | 'stay' | 'scale' | 'spin' | 'lean' | 'pop'>> = {}) {
    const free = (this.pool.get(id) ?? []).find((a) => !this.puts.some((q) => q.a === a)), a = free ?? this.make(id); if (!free) this.pool.set(id, [...(this.pool.get(id) ?? []), a]);
    this.puts.push({ a, id, from: from.clone(), to: to.clone(), t: 0, time: Math.max(0.01, time), arc: 0, stay: 0, scale: 1, spin: false, lean: 0, pop: false, ...o }); a.mesh.visible = true;
  }
  private head() { const q = this.k.hero(); q.y += 1.35; q.x += this.k.dir().x * 0.25; q.z += this.k.dir().y * 0.25; return q; }
  private chest() { const q = this.k.hero(); q.y += 0.9; q.x += this.k.dir().x * 0.45; q.z += this.k.dir().y * 0.45; return q; }
  /** A point on the foe, that far up it, on the side we see. */
  private on(up: number) { const q = this.k.foe(), y = this.k.yaw(); q.y += Math.min(2.4, this.k.tall()) * up; q.x += Math.sin(y) * 0.45; q.z += Math.cos(y) * 0.45; return q; }
  /** The top of the foe, where something can be planted. */
  private top() { const q = this.k.foe(), y = this.k.yaw(); q.y += Math.min(3.3, this.k.tall() * 0.92); q.x += Math.sin(y) * 0.3; q.z += Math.cos(y) * 0.3; return q; }
  /** Between him and the foe, on the ground. */
  private between(far = 1.15) { const q = this.k.hero(), d = this.k.dir(); q.x += d.x * far; q.z += d.y * far; return q; }

  /** The first two beats: what he is holding, and what leaves it. `hit` is when the result shows; both stretch by `pace`. */
  wind(id: SkillId, hit: number, pace: number) {
    const { art } = this.k, at = (t: number, f: () => void) => this.k.later(t * pace, f);
    switch (id) {
      case 'pepper':
        at(0.02, () => { const up = this.head(); up.y += 0.75; this.put('pepper', this.chest(), up, 0.16 * pace, { stay: 0.14 * pace, scale: 1.7 }); }); at(0.32, () => { const up = this.head(); up.y += 0.75; this.put('pepper', up, this.head(), 0.12 * pace, { scale: 1.7 }); });
        at(0.45, () => { const h = this.head(); h.y += 0.25; for (const s of [1, -1]) art.puff(h, s * 0.9, 0.9, 0, 0.12, 0.5, FIRE); });
        at(0.55, () => { const a = this.head(), b = this.on(0.5), time = Math.max(0.05, (hit - 0.55) * pace); art.trail(a, b, FIRE, { time, fat: true }); for (let i = 1; i <= 4; i++) this.k.later((time * i) / 5, () => art.flame(a.clone().lerp(b, i / 5), 0.2, 0.25)); });
        break;
      case 'log': at(0.12, () => { const from = this.k.hero(); from.y += 1.25; const to = this.k.foe(); to.y += 0.05; this.put('log', from, to, (hit - 0.12) * pace, { arc: 1.1, stay: 0.8, scale: 1.3, spin: true }); }); break;
      case 'shroom':
        at(0.02, () => { const up = this.head(); up.y += 0.75; this.put('cap', this.chest(), up, 0.18 * pace, { stay: 0.2 * pace, scale: 1.7 }); }); at(0.4, () => { const up = this.head(); up.y += 0.75; this.put('cap', up, this.head(), 0.12 * pace, { scale: 1.7 }); });
        at(0.5, () => art.shards(this.head(), 5, 1.2, 0.03, PURPLE, { life: 0.5 }));
        break;
      case 'seed': at(0.5, () => { const a = this.head(); a.y += 0.5; const b = this.top(); art.trail(a, b, WATER, { time: 0.3 * pace }); this.k.later(0.3 * pace, () => art.spit(b, 0, 0, 8, 1.5, WATER, { life: 0.4, up: 0.5 })); }); break;
      case 'ringer': at(0.15, () => art.dust(this.between(), 6, 1.4, 0.14, DIRT, 0.6)); break;
    }
  }
  /** The third beat: what it does. */
  hit(id: SkillId, flare: boolean) {
    const { art } = this.k;
    switch (id) {
      case 'pepper': { const m = this.on(0.5); art.star(m, 0.5, FIRE, 0.12); art.blaze(m, 0.45, 8, 0.3); break; }
      case 'log': { const m = this.k.foe(); m.y += 0.3; art.star(m, flare ? 0.8 : 0.5, FIRE, 0.14); art.blaze(m, flare ? 0.9 : 0.6, flare ? 16 : 9, 0.45); art.embers(m, 0.6, flare ? 18 : 8, 0.6); if (flare) this.k.pulse(m, 0xff6018, 12); break; }
      case 'shroom': { const h = this.k.hero(); art.coil(h, PURPLE, 0.7, 2.2, 0.8); art.embers(h, 0.6, 10, 0.6, PURPLE, 1.2); this.k.pulse(h, 0xb070ff, 8); break; }
      case 'seed': {
        const m = this.top(); if (!flare) { art.star(m, 0.4, LEAF, 0.12); art.shards(m, 4, 1.2, 0.03, LEAF, { life: 0.4 }); break; }
        // full size: the flower opens all at once, and it is not a nice flower
        this.put('bloom', m, m, 0.01, { stay: 0.9, scale: 4.2, pop: true }); art.star(m, 1.2, PINK, 0.18); art.shards(m, 18, 3.4, 0.05, PINK, { life: 0.8 }); art.shards(m, 8, 2.4, 0.04, LEAF, { life: 0.7 }); this.k.shake(0.6); this.k.pulse(m, 0xff60a0, 14); break;
      }
      case 'ringer': { const m = this.between(); m.y += 0.9; art.star(m, 0.5, STRAW, 0.12); art.shards(m, 8, 1.6, 0.035, STRAW, { life: 0.5 }); break; }
    }
  }
  /** Something the rules said between skills. */
  event(e: Event) {
    const { art } = this.k;
    if (e.t === 'grew') { const a = this.top(), b = this.chest(); art.star(a, 0.35 + e.size * 0.1, LEAF, 0.12); art.trail(a, b, MINT, { time: 0.4 }); }
  }
  /** Everything of these that is on the stage this frame. */
  frame(dt: number, w: Frame, draw: boolean) {
    const { art } = this.k, pose = { t: w.t, anim: 'sit', k: 0, walk: 0, windup: 0, stun: 0, attack: 0 };
    this.puts = this.puts.filter((q) => {
      q.t += dt; const k = Math.min(1, q.t / q.time), m = q.a.mesh; m.position.lerpVectors(q.from, q.to, k); m.position.y += Math.sin(k * Math.PI) * q.arc;
      m.scale.setScalar(q.scale * (q.pop ? Math.min(1, 0.3 + q.t * 6) : 1)); if (draw) q.a.pose(w.turn, k < 1 && q.spin ? { ...pose, anim: 'fly' } : { ...pose, k: q.lean });
      if (q.t < q.time + q.stay) return true; m.visible = false; return false;
    });
    // the seed sits on the foe and is a size bigger every few hits
    const sown = this.state.seed >= 0 && w.foe; if (sown && !this.plant) this.plant = this.make('sprout');
    if (this.plant) { const m = this.plant.mesh; m.visible = sown; if (sown) { const k = 1.1 + 0.45 * this.state.seed; m.position.copy(this.top()); m.position.y += 0.26 * k; m.scale.setScalar(k); if (draw) this.plant.pose(w.turn, { ...pose, k: Math.sin(w.t * 3) * 0.12 }); } }
    // the scarecrow stands between them, and rocks when it takes one for him
    const n = this.state.ringer, up = n > 0; if (up && !this.crow) this.crow = this.make('scarecrow');
    if (n < this.had && this.crow) { const p = this.crow.mesh.position.clone(); p.y += 0.9; art.star(p, 0.9, STRAW, 0.16); art.shards(p, n ? 12 : 22, 3, 0.045, STRAW, { life: 0.8 }); this.k.shake(0.3); this.tilt = 0.6; } this.had = n; this.tilt = Math.max(0, this.tilt - dt * 1.5);
    if (this.crow) { const m = this.crow.mesh; m.visible = up; if (up) { m.position.copy(this.between()); m.scale.setScalar(2.5); if (draw) this.crow.pose(w.turn, { ...pose, k: -this.tilt * Math.cos(w.t * 18) }); } }
    if (this.state.double && (this.mote -= dt) <= 0) { this.mote = 0.12; const h = this.head(); h.x += (Math.random() - 0.5) * 0.8; h.y += Math.random() * 0.4; art.ember(h, 0, 0.6, 0, PURPLE, 2, 0.5); }
  }
  /** The fight is over or another foe has come: nothing is left standing about. */
  clear() { for (const q of this.puts) q.a.mesh.visible = false; this.puts = []; }
}
