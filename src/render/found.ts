import * as THREE from 'three';
import type { SkillId } from '../sim/data';
import type { Event } from '../sim/engine';
import type { Fx } from './fx';
import { type Prop, Thing, prop } from './props';
import type { Clay } from './clay';
import type { Model } from './rig';

/* How the skills found in the depths look: what he takes out, what he does with it, and what it does to the foe. The stage says when and where and
   lends its paints; nothing here decides anything, and nothing here is drawn unless one of these skills is in use. */

type P = THREE.Vector3;
/** What the stage lends. */
export interface Tools { art: Fx; later(t: number, f: () => void): void; hero(): P; foe(): P; tall(): number; crown(): P; dir(): THREE.Vector2; yaw(): number; eye(): P; shake(n: number): void; lunge(): void; play(name: 'bow' | 'down' | 'thumb', t: number): void; pulse(p: P, c: number, k: number): void }
/** How far off its own floor a small thing is held (`small` in props.ts). */
const LIFT = 0.35;
export interface Frame { turn: number; t: number; foe: boolean }
interface Put { a: Thing; id: Prop; from: P; to: P; t: number; time: number; arc: number; stay: number; scale: number; spin: boolean; lean: number; pop: boolean; /** How far it is leant over, by its age. */ sway?: (t: number) => number }
const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
const FIRE = C(1, 0.55, 0.15), PURPLE = C(0.72, 0.42, 0.95), LEAF = C(0.5, 0.85, 0.3), MINT = C(0.55, 1, 0.75), PINK = C(0.95, 0.4, 0.65), WATER = C(0.45, 0.7, 0.95), STRAW = C(0.85, 0.72, 0.4), GOLD = C(1, 0.8, 0.3), STONE = C(0.6, 0.6, 0.66), DIRT = C(0.42, 0.34, 0.26);

const many = (id: Prop, n: number) => Array<Prop>(n).fill(id);
/** What each of them brings out, so that it can be made before he needs it: as many of each as are ever out at once. */
const BRINGS: Partial<Record<SkillId, Prop[]>> = { pepper: ['pepper', 'fireball'], log: ['log'], shroom: ['cap'], seed: ['can', 'sprout', 'bloom'], ringer: ['scarecrow'], rites: ['book'], plate: ['dish', 'pile', 'penny', 'penny'], miracle: ['nimbus', 'wings'], hole: ['burrow', 'burrow'], knock: ['lid', ...many('hand', 9)], prop: ['post', 'post', 'slab', 'shade'], bigger: ['chime', 'jawUp', 'jawDown', 'jawUp', 'jawDown'], jackpot: ['bandit', 'crank', ...many('win', 3), ...many('dud', 3), 'thumb', ...many('penny', 8)] };
/** The names their files go by. */
export const broughtBy = (four: SkillId[]) => four.flatMap((id) => [...new Set<string>(BRINGS[id]), ...(id === 'knock' ? ['pit'] : [])].map((p) => 'prop-' + p)); // the neighbours come up out of the broken ground every trapped foe stands in

export class Found {
  /** What the rules hold just now: the seed's size or -1, big blows the scarecrow will still take, and whether he sees double. */
  state = { seed: -1, ringer: 0, double: false, plate: -1, reels: 0, roof: false, hands: 0 };
  /** How far down his hole he is. */
  down = 0; private goal = 0; private boom = 0;
  /** How far along the ground he has got while he was under it: he comes up at the foe's feet, and hops back. */
  shift = new THREE.Vector3(); private reach = new THREE.Vector3(); private far = 0; private along = 0;
  private puts: Put[] = []; private pool = new Map<Prop, Thing[]>(); private plant: Thing | null = null; private crow: Thing | null = null; private had = 0; private tilt = 0; private tray: Thing | null = null; private heap: Thing | null = null; private dark: Thing | null = null; private arms: Thing[] = []; private swung = 0; private mote = 0;
  constructor(private scene: THREE.Scene, private k: Tools) {}
  /** A spare one if there is one, put by for him if nobody has asked yet. */
  private make(id: Prop) { const a = this.spare.get(id)?.pop() ?? this.begin(id); a.ahead(Infinity); return a; }
  private begin(id: Prop) { const a = new Thing(this.drawn.get(id) ?? prop(id), true); this.drawn.delete(id); a.mesh.visible = false; this.scene.add(a.mesh); return a; }
  private spare = new Map<Prop, Thing[]>(); private made = new Map<Prop, number>(); private drawn = new Map<Prop, Model>(); private half: { id: Prop; a: Thing } | null = null;
  /** Makes what his four will bring out, a few milliseconds at a time, and no more than `each` of one thing. What it has just finished, null while there is more to do, false once there is nothing left. */
  prepare(four: SkillId[], ms: number, each = Infinity): THREE.Group | null | false {
    if (this.half) { const { id, a } = this.half; if (!a.ahead(ms)) return null; this.half = null; this.spare.set(id, [...(this.spare.get(id) ?? []), a]); return a.mesh; }
    const need = new Map<Prop, number>(); for (const k of four) { const n = new Map<Prop, number>(); for (const p of BRINGS[k] ?? []) n.set(p, (n.get(p) ?? 0) + 1); for (const [p, c] of n) need.set(p, Math.max(need.get(p) ?? 0, c)); }
    const id = [...need].find(([p, n]) => (this.made.get(p) ?? 0) < Math.min(n, each))?.[0]; if (!id) return false;
    // its file has to have come first
    const m = this.drawn.get(id) ?? prop(id); this.drawn.set(id, m); if (!((m.root.userData.clay as Clay | undefined)?.ahead(ms) ?? true)) return null;
    this.half = { id, a: this.begin(id) }; this.made.set(id, (this.made.get(id) ?? 0) + 1); return null;
  }
  /** Something shown for a while: from here to there in that time, then staying where it landed. */
  private put(id: Prop, from: P, to: P, time: number, o: Partial<Pick<Put, 'arc' | 'stay' | 'scale' | 'spin' | 'lean' | 'pop' | 'sway'>> = {}) {
    const free = (this.pool.get(id) ?? []).find((a) => !this.puts.some((q) => q.a === a)), a = free ?? this.make(id); if (!free) this.pool.set(id, [...(this.pool.get(id) ?? []), a]);
    this.puts.push({ a, id, from: from.clone(), to: to.clone(), t: 0, time: Math.max(0.01, time), arc: 0, stay: 0, scale: 1, spin: false, lean: 0, pop: false, ...o }); a.mesh.visible = true;
  }
  /** Where to put a thing of this size so that its middle is there, and not LIFT above it. */
  private low(p: P, scale: number) { const q = p.clone(); q.y -= LIFT * scale; return q; }
  private head() { const q = this.k.hero(); q.y += 1.35; q.x += this.k.dir().x * 0.25; q.z += this.k.dir().y * 0.25; return q; }
  private chest() { const q = this.k.hero(); q.y += 0.9; q.x += this.k.dir().x * 0.45; q.z += this.k.dir().y * 0.45; return q; }
  /** A point on the foe, that far up it, on the side we see. */
  private on(up: number) { const q = this.k.foe(), y = this.k.yaw(); q.y += Math.min(2.4, this.k.tall()) * up; q.x += Math.sin(y) * 0.45; q.z += Math.cos(y) * 0.45; return q; }
  /** The top of the foe, where something can be planted. */
  private top() { const q = this.k.crown(); q.z += 0.05; return q; }
  private coins = 0;
  /** Where he holds the plate out. */
  private dish() { const q = this.k.hero(), d = this.k.dir(); q.y += 0.7; q.x += d.x * 0.8; q.z += d.y * 0.8; return q; }
  /** Beside the foe, on the ground, on his side of it. */
  private side() { const q = this.k.foe(), d = this.k.dir(); q.x -= d.x * 0.9; q.z -= d.y * 0.9 - 0.3; return q; }
  /** Where he holds the big book up to read from it. */
  private lectern() { const q = this.k.hero(), d = this.k.dir(); q.y += 1.9; q.x += d.x * 0.35; q.z += d.y * 0.35; return q; }
  /** Between him and the foe, on the ground. */
  private between(far = 1.3) { const q = this.k.hero(), d = this.k.dir(); q.x += d.x * far; q.z += d.y * far; return q; }

  /** The first two beats: what he is holding, and what leaves it. `hit` is when the result shows; both stretch by `pace`. */
  wind(id: SkillId, hit: number, pace: number) {
    const { art } = this.k, at = (t: number, f: () => void) => this.k.later(t * pace, f);
    switch (id) {
      case 'pepper':
        at(0.02, () => { const up = this.head(); up.y += 0.75; this.put('pepper', this.chest(), up, 0.16 * pace, { stay: 0.14 * pace, scale: 1.7 }); }); at(0.32, () => { const up = this.head(); up.y += 0.75; this.put('pepper', up, this.head(), 0.12 * pace, { scale: 1.7 }); });
        at(0.45, () => { const h = this.head(); h.y += 0.25; for (const s of [1, -1]) art.puff(h, s * 0.9, 0.9, 0, 0.12, 0.5, FIRE); });
        // one quick fireball, not a stream: Swig breathes, this spits
        at(0.55, () => { const a = this.head(), b = this.on(0.5), time = Math.max(0.05, (hit - 0.55) * pace); a.x += this.k.dir().x * 0.3; a.z += this.k.dir().y * 0.3; art.halo(a, 0.35, FIRE, 0.15); this.put('fireball', a, b, time, { scale: 1.5, spin: true }); for (let i = 1; i <= 3; i++) this.k.later((time * i) / 4, () => art.ember(a.clone().lerp(b, i / 4), 0, 0.4, 0, FIRE, 2, 0.3)); });
        break;
      case 'log': at(0.12, () => { const from = this.k.hero(); from.y += 1.25; const to = this.k.foe(); to.y += 0.05; this.put('log', from, to, (hit - 0.12) * pace, { arc: 1.1, stay: 0.8, scale: 1.3, spin: true }); }); break;
      case 'shroom':
        at(0.02, () => { const up = this.head(); up.y += 0.75; this.put('cap', this.chest(), up, 0.18 * pace, { stay: 0.2 * pace, scale: 1.7 }); }); at(0.4, () => { const up = this.head(); up.y += 0.75; this.put('cap', up, this.head(), 0.12 * pace, { scale: 1.7 }); });
        at(0.5, () => art.shards(this.head(), 5, 1.2, 0.03, PURPLE, { life: 0.5 }));
        break;
      case 'seed':
        at(0.05, () => { const up = this.head(); up.y += 0.35; up.x += this.k.dir().x * 0.45; up.z += this.k.dir().y * 0.45 + 0.2; this.put('can', this.chest(), up, 0.25 * pace, { stay: 0.7 * pace, scale: 2.6, lean: -0.5 }); });
        at(0.5, () => { const a = this.head(); a.y += 0.55; a.x += this.k.dir().x * 0.8; a.z += this.k.dir().y * 0.8; const b = this.top(); art.trail(a, b, WATER, { time: 0.3 * pace }); this.k.later(0.3 * pace, () => art.spit(b, 0, 0, 8, 1.5, WATER, { life: 0.4, up: 0.5 })); });
        break;
      // out comes a holy book far too big for him, one line is read, and it is dropped on the foe's head
      case 'rites':
        at(0.05, () => this.put('book', this.chest(), this.lectern(), 0.3 * pace, { stay: 0.8 * pace, scale: 2.1, pop: true }));
        at(0.6, () => { const b = this.lectern(); art.halo(b, 0.9, GOLD, 0.4 * pace); for (let i = 0; i < 4; i++) art.ember(b, (i - 1.5) * 0.3, 0.7, 0, GOLD, 2, 0.5); });
        at(1.15, () => this.put('book', this.lectern(), this.top(), Math.max(0.05, (hit - 1.15) * pace), { arc: 1.6, stay: 0.4, scale: 2.1 }));
        break;
      // into the ground here, out of the ground there
      case 'hole':
        at(0.02, () => { const g = this.k.hero(); g.y += 0.02; this.put('burrow', g, g, 0.01, { stay: 1.1 * pace, scale: 1.1, pop: true }); art.dust(g, 8, 1.6, 0.14, DIRT, 0.6); this.goal = 1.7; });
        at(hit - 0.3, () => { const h = this.k.hero(), g = h.clone().lerp(this.k.foe(), 0.62); g.y = h.y + 0.02; g.z += 0.3; this.put('burrow', g, g, 0.01, { stay: 0.9, scale: 1.1, pop: true }); art.dust(g, 10, 2, 0.16, DIRT, 0.7); this.reach.copy(g).sub(this.k.hero()).setY(0); this.far = this.along = 1; });
        at(hit - 0.18, () => { this.goal = 0; });
        at(hit + 0.3, () => { this.far = 0; });
        break;
      // a pit prop far too long to have come out of the sack: wedged under the roof, patted, and booted out
      case 'prop':
        at(0.1, () => { const g = this.side(), from = this.chest(); g.y += 0.32; this.put('post', from, g, 0.45 * pace, { arc: 0.4, stay: 0.5 * pace, scale: 2 }); });
        at(0.6, () => { const g = this.side(); g.y += 0.05; art.dust(g, 5, 1, 0.1, DIRT, 0.4); this.k.shake(0.1); });
        for (const w of [0.78, 0.96]) at(w, () => { const g = this.side(); g.y += 0.9; art.star(g, 0.22, STRAW, 0.07); art.dust(g, 2, 0.4, 0.05, DIRT, 0.25); });
        at(1.05, () => { const g = this.side(), to = g.clone(), d = this.k.dir(); g.y += 0.32; to.x += d.x * 3; to.z += d.y * 3 + 1.2; to.y += 0.3; this.put('post', g, to, 0.4, { arc: 1.2, stay: 0.25, scale: 2, spin: true }); art.star(g, 0.5, STRAW, 0.1); });
        // a crack, dust from above, a pause in which nothing happens, and then the roof
        at(1.15, () => { const up = this.top(); up.y += 2.6; art.seal('crack', up, 2.2, STONE, 0.5); this.k.shake(0.25); for (let i = 0; i < 3; i++) { const q = up.clone(); q.x += (i - 1) * 0.6; art.dust(q, 4, 0.5, 0.1, STONE, 0.8); } });
        at(hit - 0.14, () => { const to = this.top(), up = to.clone(); up.y += 4.5; this.put('slab', up, this.low(to, 2.2), 0.14 * pace, { stay: 0.5, scale: 2.6 }); });
        break;
      // a one-armed bandit whose arm is an arm: he shakes it by the hand, and a reel pays for each of burning, trapped and staggered
      case 'jackpot': {
        const n = this.state.reels, box = () => { const q = this.between(1.45); q.y += 0.8; q.z -= 0.55; return q; };
        const spot = (i: number) => { const q = box(), e = this.k.eye(), side = new THREE.Vector3(e.z - q.z, 0, q.x - e.x).normalize(), near = new THREE.Vector3(e.x - q.x, 0, e.z - q.z).normalize(); q.y += 0.99; q.addScaledVector(side, (1 - i) * 0.31).addScaledVector(near, 0.6); return q; };
        const shoulder = () => { const q = box(), e = this.k.eye(), side = new THREE.Vector3(e.z - q.z, 0, q.x - e.x).normalize(), near = new THREE.Vector3(e.x - q.x, 0, e.z - q.z).normalize(); q.y += 0.06; return q.addScaledVector(side, -0.55).addScaledVector(near, 0.15); };
        const ease = (a: number, b: number, t: number) => THREE.MathUtils.smoothstep(t, a, b), sway = (age: number) => { const t = age / pace, down = ease(0.14, 0.3, t) - ease(0.8, 0.98, t); return 1.95 * down + (t > 0.34 && t < 0.79 ? 0.22 * Math.sin(((t - 0.34) / 0.15) * Math.PI * 2) : 0); };
        at(0.02, () => { this.put('bandit', box(), box(), 0.01, { stay: (hit + 0.45) * pace, scale: 2.2, pop: true }); this.put('crank', shoulder(), shoulder(), 0.01, { stay: (hit + 0.45) * pace, scale: 1.9, pop: true, sway }); art.dust(this.between(1.45), 6, 1.2, 0.12, DIRT, 0.5); });
        // the handshake: the arm comes down to him, is shaken three times, and goes back up
        for (const t of [0.42, 0.57, 0.72]) at(t, () => { const q = shoulder(); q.x -= this.k.dir().x * 0.5; q.y -= 0.15; art.star(q, 0.3, STRAW, 0.1); this.k.shake(0.08); });
        for (let i = 0; i < 3; i++) {
          const stop = 0.85 + 0.17 * i;
          at(0.68, () => { for (let w = 0; w < 3; w++) this.k.later((w * (stop - 0.68) * pace) / 3, () => art.ember(spot(i), 0, 0.9, 0, STONE, 1.5, 0.12, 0)); });
          at(stop, () => { const q = spot(i), to = this.low(q, i < n ? 3.4 : 2.6); this.put(i < n ? 'win' : 'dud', to, to, 0.01, { stay: (hit - stop + 0.45) * pace, scale: i < n ? 3.4 : 2.6, pop: true }); if (i < n) { art.star(q, 0.55, GOLD, 0.14); art.halo(q, 0.5, GOLD, (hit - stop + 0.4) * pace); this.k.shake(0.12); } else art.dust(q, 3, 0.4, 0.06, STONE, 0.3); });
        }
        at(hit - 0.12, () => { const a = box(); a.y += 1.2; art.trail(a, this.on(0.6), GOLD, { time: 0.12 * pace, fat: n > 1 }); });
        break;
      }
      // he hammers on a coffin lid until somebody answers
      case 'knock':
        at(0.02, () => { const q = this.between(0.95); q.y += 0.2; q.z -= 0.12; this.put('lid', q, q, 0.01, { stay: 0.95 * pace, scale: 1.7, pop: true, lean: 0.12 }); });
        for (const w of [0.16, 0.4, 0.64]) at(w, () => { const q = this.between(0.7); q.y += 0.75; q.z += 0.1; art.star(q, 0.45, STRAW, 0.1); art.ring(q, STRAW, 6, 1, 0.25); art.dust(q, 3, 0.8, 0.07, DIRT, 0.3); this.k.shake(0.18); });
        break;
      // the dinner bell, and then the mouth of something that was waiting for it
      case 'bigger':
        at(0.03, () => { const up = this.head(); up.y += 0.6; this.put('chime', this.chest(), up, 0.12 * pace, { stay: 0.7 * pace, scale: 1.6 }); });
        for (const w of [0.12, 0.4, 0.68]) at(w, () => { const up = this.head(); up.y += 0.6; art.ring(up, GOLD, 8, 1.2, 0.35); });
        at(hit - 0.4, () => {
          const f = this.k.foe(), tall = Math.min(2.6, this.k.tall()), from = (y: number) => { const q = f.clone(); q.z -= 4.5; q.y += y; return q; }, time = 0.36 * pace;
          const up = this.low(f, 5.5), low = this.low(f, 5.5); up.y += tall + 0.7; up.z += 0.1; low.y += 0.3; low.z += 0.1;
          this.put('jawUp', from(6), up, time, { stay: 0.12, scale: 5.5 }); this.put('jawDown', from(-3), low, time, { stay: 0.12, scale: 5.5 });
          this.k.later(time + 0.12, () => { this.put('jawUp', up, from(6), 0.45, { scale: 5.5 }); this.put('jawDown', low, from(-3), 0.45, { scale: 5.5 }); });
        });
        break;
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
        this.put('bloom', m, m, 0.01, { stay: 0.9, scale: 4.2, pop: true }); art.star(m, 1.2, PINK, 0.18); art.shards(m, 18, 3.4, 0.05, PINK, { life: 0.8 }); art.shards(m, 8, 2.4, 0.04, LEAF, { life: 0.7 }); this.k.shake(0.6); this.k.pulse(m, 0xff60a0, 14); this.k.later(0.35, () => this.k.play('bow', 0.9)); break;
      }
      case 'rites': { const m = this.top(); art.star(m, flare ? 1.2 : 0.8, GOLD, 0.16); art.shards(m, flare ? 14 : 7, 2.2, 0.04, GOLD, { life: 0.5 }); art.dust(this.k.foe(), flare ? 12 : 6, 2, 0.16, STONE, 0.6); this.k.shake(flare ? 0.7 : 0.4); if (flare) this.k.pulse(m, 0xffd060, 10); break; }
      case 'plate': {
        if (!flare) { art.star(this.dish(), 0.3, GOLD, 0.1); break; }
        // the collection is over, and he hits the foe with the plate and everything on it
        const m = this.on(0.6); this.swung = 0.5; this.put('dish', this.dish(), m, 0.08, { stay: 0.25, scale: 1.3 }); art.star(m, 1, GOLD, 0.16); art.shards(m, 6 + 2 * Math.max(0, this.coins), 3.2, 0.045, GOLD, { life: 0.8 }); this.k.shake(0.3 + 0.03 * this.coins); this.k.pulse(m, 0xffc040, 10); this.coins = 0; break;
      }
      case 'hole': { const m = this.on(0.4); art.star(m, flare ? 0.9 : 0.6, STRAW, 0.14); art.dust(this.k.foe(), 10, 2.2, 0.16, DIRT, 0.7); if (flare) this.k.shake(0.4); break; }
      case 'prop': {
        const m = this.top(), g = this.k.foe();
        if (flare) { art.star(m, 1.1, STONE, 0.18); art.shards(m, 16, 3.2, 0.06, STONE, { life: 0.8 }); art.dust(g, 14, 2.6, 0.2, STONE, 0.9); this.k.shake(0.7); break; }
        // and the roof goes on coming down, a lump at a time
        const up = m.clone(); up.y += 4.2; this.put('slab', up, this.low(m, 1.4), 0.24, { stay: 0.25, scale: 1.7, lean: 0.3 }); for (let i = 0; i < 3; i++) { const q = up.clone(); q.y -= i * 0.8; q.x += (i - 1) * 0.25; art.dust(q, 3, 0.5, 0.09, STONE, 0.7); } this.boom = 1; this.k.later(0.24, () => { const at = this.top(); art.star(at, 0.7, STONE, 0.14); art.shards(at, 8, 2.4, 0.05, STONE, { life: 0.6 }); art.dust(this.k.foe(), 8, 1.8, 0.14, STONE, 0.7); this.k.shake(0.3); }); break;
      }
      case 'jackpot': {
        const m = this.on(0.6), n = this.state.reels; art.star(m, 0.4 + 0.25 * n, GOLD, 0.14); art.shards(m, 4 + 6 * n, 2 + 0.6 * n, 0.045, GOLD, { life: 0.7 });
        // all three: it pays out, and it pays out in pennies
        if (flare) { this.k.shake(0.6); this.k.pulse(m, 0xffc040, 14); this.k.later(0.3, () => { this.k.play('thumb', 1); this.k.later(0.18, () => { const q = this.head(); q.y += 0.42; q.z += 0.1; this.put('thumb', q, q, 0.01, { stay: 0.7, scale: 1.5, pop: true }); art.star(q, 0.35, GOLD, 0.1); }); }); for (let i = 0; i < 8; i++) this.k.later(i * 0.04, () => { const a = this.top(), b = this.k.foe(); a.y += 0.6; b.x += (Math.random() - 0.5) * 2.4; b.z += Math.random() * 0.8; b.y += 0.05; this.put('penny', a, b, 0.45, { arc: 0.9, spin: true, stay: 0.5, scale: 0.8 }); }); }
        break;
      }
      case 'knock': { const g = this.k.foe(); g.y += 0.05; art.dust(g, 8, 1.8, 0.14, DIRT, 0.6); art.ring(g, STONE, 8, 1.4, 0.4); if (flare) this.k.shake(0.35); break; }
      case 'bigger': { const m = this.on(0.55); art.star(m, 1.5, PINK, 0.2); art.shards(m, 18, 3.6, 0.06, PINK, { life: 0.8 }); this.k.shake(1); this.k.pulse(m, 0x80c0ff, 14); break; }
      case 'ringer': { const m = this.between(); m.y += 0.9; art.star(m, 0.5, STRAW, 0.12); art.shards(m, 8, 1.6, 0.035, STRAW, { life: 0.5 }); break; }
    }
  }
  /** Something the rules said between skills. */
  event(e: Event) {
    const { art } = this.k;
    if (e.t === 'coin') { this.coins = e.n; const a = this.on(0.5), b = this.dish(); this.put('penny', a, b, 0.28, { arc: 0.6, spin: true, scale: 0.9 }); this.k.later(0.28, () => art.ember(this.dish(), 0, 0.8, 0, GOLD, 2, 0.3)); }
    if (e.t === 'risen') {
      // he falls and lies there a moment; then a shaft of light, a ring on a bent wire, a pair of bent wings, and he is up
      const h = this.k.hero(); this.k.later(0.08, () => this.k.play('down', 0.86)); /* after the blow has made him wince */ art.dust(h, 6, 1.4, 0.12, DIRT, 0.5);
      this.k.later(0.5, () => { this.ray = 1.5; art.seal('ward', h, 1.8, GOLD, 1.4); for (let i = 0; i < 8; i++) { const a = h.clone(); a.x += (Math.random() - 0.5) * 0.9; a.y += Math.random() * 2.5; art.ember(a, 0, -0.5, 0, GOLD, 2, 0.9, 0); } });
      this.k.later(0.9, () => {
        const up = this.k.hero(), top = up.clone(), back = this.k.hero(), d = this.k.dir(); up.y += 1.45; top.y += 1.75; back.y += 0.5; back.x -= d.x * 0.25; back.z -= d.y * 0.25 + 0.15;
        this.put('nimbus', up, top, 0.4, { stay: 1.4, scale: 1.5, pop: true }); this.put('wings', back, back, 0.01, { stay: 1.8, scale: 1.7, pop: true });
        art.gather(this.chest(), GOLD, 0.5, 14, 2.2); art.halo(this.chest(), 0.9, GOLD, 0.5); this.k.pulse(h, 0xffe080, 14);
      });
    }
    if (e.t === 'grew') { const a = this.top(), b = this.chest(); art.star(a, 0.35 + e.size * 0.1, LEAF, 0.12); art.trail(a, b, MINT, { time: 0.4 }); }
  }
  /** The light that comes down for him: seconds it has left, and the column it comes down in, brightest at the top. Only its far side is drawn, so that it stands behind him. */
  private ray = 0; private beam: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial> | null = null;
  private shaft() {
    const g = new THREE.CylinderGeometry(0.5, 0.85, 7, 14, 4, true), y = g.attributes.position, c = new Float32Array(y.count * 3); for (let i = 0; i < y.count; i++) { const k = 0.35 + 0.65 * (y.getY(i) / 7 + 0.5); c.set([GOLD.r * k, GOLD.g * k, GOLD.b * k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.BackSide })); m.visible = false; this.scene.add(m); return m;
  }
  /** Everything of these that is on the stage this frame. */
  frame(dt: number, w: Frame, draw: boolean) {
    const { art } = this.k, pose = { t: w.t, anim: 'sit', k: 0, walk: 0, windup: 0, stun: 0, attack: 0 }; const eye = this.k.eye(), to = (p: P) => Math.atan2(eye.x - p.x, eye.z - p.z); // what is not spinning is turned to face us
    this.puts = this.puts.filter((q) => {
      q.t += dt; const k = Math.min(1, q.t / q.time), m = q.a.mesh; m.position.lerpVectors(q.from, q.to, k); m.position.y += Math.sin(k * Math.PI) * q.arc;
      m.scale.setScalar(q.scale * (q.pop ? Math.min(1, 0.3 + q.t * 6) : 1)); if (draw) q.a.pose(q.spin ? w.turn : to(m.position), k < 1 && q.spin ? { ...pose, anim: 'fly' } : { ...pose, k: q.sway ? q.sway(q.t) : q.lean });
      if (q.t < q.time + q.stay) return true; m.visible = false; return false;
    });
    // a shaft of light down onto him, there at once and slow to go
    this.ray = Math.max(0, this.ray - dt); if (this.ray > 0 && !this.beam) this.beam = this.shaft();
    if (this.beam) { const m = this.beam; m.visible = this.ray > 0; if (m.visible) { m.position.copy(this.k.hero()); m.position.y += 3.4; m.material.opacity = 0.5 * Math.min(1, (1.5 - this.ray) * 8, this.ray * 1.6); } }
    // the seed sits on the foe and is a size bigger every few hits
    const sown = this.state.seed >= 0 && w.foe; if (sown && !this.plant) this.plant = this.make('sprout');
    if (this.plant) { const m = this.plant.mesh; m.visible = sown; if (sown) { const k = 1.1 + 0.45 * this.state.seed; m.position.copy(this.top()); m.position.y += (0.27 - LIFT) * k; m.scale.setScalar(k); if (draw) this.plant.pose(to(this.plant.mesh.position), { ...pose, k: Math.sin(w.t * 3) * 0.12 }); } }
    // the scarecrow stands between them, and rocks when it takes one for him
    const n = this.state.ringer, up = n > 0; if (up && !this.crow) this.crow = this.make('scarecrow');
    if (n < this.had && this.crow) { const p = this.crow.mesh.position.clone(); p.y += 0.9; art.star(p, 0.9, STRAW, 0.16); art.shards(p, n ? 12 : 22, 3, 0.045, STRAW, { life: 0.8 }); this.k.shake(0.3); this.tilt = 0.6; } this.had = n; this.tilt = Math.max(0, this.tilt - dt * 1.5);
    if (this.crow) { const m = this.crow.mesh; m.visible = up; if (up) { m.position.copy(this.between()); m.scale.setScalar(1.9); m.position.y += (0.42 - LIFT) * 1.9; if (draw) this.crow.pose(to(this.crow.mesh.position) + 0.35, { ...pose, k: -this.tilt * Math.cos(w.t * 18) }); } }
    this.down += Math.max(-dt * 9, Math.min(dt * 9, this.goal - this.down));
    this.along += Math.max(-dt * 3.5, Math.min(dt * 30, this.far - this.along)); this.shift.copy(this.reach).multiplyScalar(this.along);
    // the plate is held out for as long as the collection lasts
    this.swung = Math.max(0, this.swung - dt); const out = this.state.plate >= 0 && this.swung <= 0; if (out && !this.tray) this.tray = this.make('dish');
    if (this.tray) { const m = this.tray.mesh; m.visible = out; if (out) { m.position.copy(this.dish()); m.position.y += Math.sin(w.t * 5) * 0.02; m.scale.setScalar(1.1); if (draw) this.tray.pose(to(this.tray.mesh.position), pose); } }
    // the pile on the plate is as big as the collection
    const coins = out ? this.state.plate : 0; if (coins > 0 && !this.heap) this.heap = this.make('pile');
    if (this.heap) { const m = this.heap.mesh; m.visible = coins > 0; if (coins > 0) { const k = 0.5 + 0.13 * coins; m.position.copy(this.dish()); m.position.y += 0.06 + 0.08 * k; m.scale.setScalar(k * 1.4); if (draw) this.heap.pose(to(this.heap.mesh.position), pose); } }
    // the roof is still coming down: its shadow stays on the foe
    const under = this.state.roof && w.foe; if (under && !this.dark) this.dark = this.make('shade');
    if (this.dark) { const m = this.dark.mesh; m.visible = under; if (under) { m.position.copy(this.k.foe()); m.position.y += 0.04; this.boom = Math.max(0, this.boom - dt * 2.5); m.scale.setScalar(2.9 + Math.sin(w.t * 2) * 0.2 + this.boom * 1.2); if (draw) this.dark.pose(to(this.dark.mesh.position), pose); } }
    // the neighbours have hold of it: three more hands each time he knocks, all on our side of it
    const held = w.foe ? Math.min(9, this.state.hands * 3) : 0; while (this.arms.length < held) this.arms.push(this.make('hand'));
    this.arms.forEach((a, i) => { const m = a.mesh; m.visible = i < held; if (i >= held) return; const q = this.k.foe(), row = Math.floor(i / 3), across = ((i % 3) - 1) * 0.62 + (row % 2 ? 0.3 : 0) - (row > 1 ? 0.3 : 0); q.x += across; q.z += 0.45 + row * 0.22; q.y += 0.55 + row * 0.1 + Math.sin(w.t * 6 + i * 2) * 0.07; m.position.copy(q); m.scale.setScalar(2.1 - row * 0.2); if (draw) a.pose(to(a.mesh.position), { ...pose, k: Math.sin(w.t * 5 + i) * 0.25 }); });
    if (this.state.double && (this.mote -= dt) <= 0) { this.mote = 0.12; const h = this.head(); h.x += (Math.random() - 0.5) * 0.8; h.y += Math.random() * 0.4; art.ember(h, 0, 0.6, 0, PURPLE, 2, 0.5); }
  }
  /** The fight is over or another foe has come: nothing is left standing about. */
  clear() { this.ray = 0; if (this.beam) this.beam.visible = false; this.goal = this.far = this.along = 0; this.shift.set(0, 0, 0); for (const q of this.puts) q.a.mesh.visible = false; this.puts = []; }
}
