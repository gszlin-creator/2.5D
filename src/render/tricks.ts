import * as THREE from 'three';
import type { Event } from '../sim/engine';
import { SKILLS, type SkillId } from '../sim/data';
import { tex } from './textures';
import type { TrickId } from '../sim/tricks';
import type { Clay } from './clay';
import type { Model } from './rig';
import type { Fx } from './fx';
import { type Prop, Thing, prop } from './props';

/* What the bosses' tricks look like, further down: ten candles for Ten Bells, a goblin up to his neck, the tide, roots, bark.
   The stage says where everyone is and lends its paints. Nothing here decides anything, and nothing is drawn above depth 20. */

type P = THREE.Vector3;
type Trick = Extract<Event, { t: 'trick' }>;
/** What the stage lends. say: words over him, or over the foe. */
export interface Lent { art: Fx; hero(): P; foe(): P; /** The shoulder of whatever grows bark. */ back(): P; tall(): number; dir(): THREE.Vector2; /** A copy of where we look from. */ eye(): P; /** Which way to turn a flat thing so that it faces us. */ turn(): THREE.Quaternion; shake(n: number): void; say(words: string, who: 'hero' | 'foe', good: boolean): void; /** A skill's medal, as the counter shows it. */ medal(id: SkillId): HTMLCanvasElement | null; cue(name: 'thump' | 'clatter' | 'splash' | 'puff' | 'slam' | 'coins' | 'stamp', vol?: number): void }
const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
const WHITE = C(0.9, 0.95, 1), PURPLE = C(0.72, 0.42, 0.95), RED = C(1, 0.25, 0.2), FIRE = C(1, 0.6, 0.2), WATER = C(0.4, 0.7, 1), LEAF = C(0.45, 0.8, 0.3), BARK = C(0.5, 0.36, 0.22), DIRT = C(0.42, 0.34, 0.26), WAX = C(0.95, 0.9, 0.75), SMOKE = C(0.5, 0.5, 0.55);

/** A small thing stood somewhere. */
interface Stood { mesh: THREE.Group; pose(turn: number): void }
const STILL = { t: 0, anim: 'sit', k: 0, walk: 0, windup: 0, stun: 0, attack: 0 } as const;
/** What each of them brings out, so that it can be made before it is needed. */
const BRINGS: Partial<Record<TrickId, Prop[]>> = { sized: ['mound'], roots: ['roots'], bells: ['taper', 'stub'], backwash: ['wave'], interest: ['bill'], bark: ['plate'] };
/** The names their files go by. */
export const bringing = (tricks: TrickId[]) => tricks.flatMap((k) => (BRINGS[k] ?? []).map((p) => 'prop-' + p));

export class Tricks {
  /** What the rules hold just now. candles: how many are lit, or -1 where there is no bell. */
  state = { candles: -1, buried: false, tide: false, rooted: false, bark: 0, taken: undefined as SkillId | undefined, debt: -1, mired: false };
  /** How far into the ground he is. */
  sunk = 0;
  private lit: Stood[] = []; private out: Stood[] = []; private mound: Stood | null = null; private grip: Stood | null = null; private drip = 0; private shown = 0;
  /** The tide: a slab of water round both their feet, as deep as level. */
  private water: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial> | null = null; private level = 0;
  /** The medal it took: where it is, where it is going, and how far along. */
  private coin: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | null = null; private faces = new Map<SkillId, THREE.Texture>(); private held: 'no' | 'out' | 'up' | 'back' = 'no'; private fly = 0; private jab = 0;
  /** The wave on its way to him: how far along, and what it carries. */
  private wave: Stood | null = null; private roll = -1; private hot = false;
  /** What he owes: bills in a pile by the boss, and the pile in the air when it is called in. */
  private bills: Stood[] = []; private owed = 0; private drop = -1; private dropped = 0;
  /** The plates of its bark, and the ones just broken away. */
  private plates: Stood[] = []; private knock = 0; private off: { a: Stood; t: number; v: THREE.Vector3 }[] = [];
  constructor(private scene: THREE.Scene, private k: Lent) {}
  private over() { const f = this.k.foe(); f.y += Math.min(2.6, this.k.tall() * 0.85) + 0.5; f.z += 0.7; f.x -= this.k.dir().x * 0.8; return f; }
  private pile() { const q = this.k.hero().lerp(this.k.foe(), 0.42); q.z += 1.4; q.y -= 0.62; return q; }
  /** Where the nth plate lies: lapped over one another on its shoulder, like slates, and going wherever the shoulder goes. */
  private plate(i: number) { const [x, y] = [[-0.85, 0.65], [0.1, 0.95], [-0.55, -0.1], [0.5, 0.15]][i] ?? [0, 0], f = this.k.back(), d = this.k.dir(); f.x += d.x * x; f.y += y - 0.35 * 2.2; return f.add(this.k.eye().sub(f).normalize().multiplyScalar(1.9 + i * 0.12)); }
  private face(id: SkillId) { let m = this.faces.get(id); if (!m) { const c = this.k.medal(id); if (!c) return null; m = tex(c); this.faces.set(id, m); } return m; }
  /** Puts a skill's medal in the air. */
  private hold(id: SkillId) { const m = this.face(id); if (!m) return false; if (!this.coin) { this.coin = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: m, alphaTest: 0.5, fog: false, depthTest: false })); this.coin.renderOrder = 80; this.scene.add(this.coin); } this.coin.material.map = m; this.fly = 0; return true; }
  /** One of each is made, and every other is the same shape stood somewhere else. */
  private first = new Map<Prop, Thing>(); private whole = new Set<Prop>();
  private make(id: Prop): Stood {
    let a = this.first.get(id); if (!a) this.first.set(id, a = new Thing(prop(id), true)); if (!this.whole.has(id)) { a.ahead(Infinity); this.whole.add(id); a.pose(0, STILL); }
    a.mesh.updateMatrixWorld(true); const mesh = new THREE.Group(), back = a.mesh.matrixWorld.clone().invert();
    a.mesh.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; const b = new THREE.Mesh(o.geometry, o.material); b.applyMatrix4(back.clone().multiply(o.matrixWorld)); b.castShadow = o.castShadow; b.receiveShadow = o.receiveShadow; b.frustumCulled = o.frustumCulled; b.renderOrder = o.renderOrder; b.onBeforeRender = o.onBeforeRender; if (o.userData.ink) b.userData.ink = o.userData.ink; mesh.add(b); });
    mesh.visible = false; this.scene.add(mesh); return { mesh, pose: (turn) => { mesh.rotation.y = turn; } };
  }
  /** Makes what the boss ahead will bring out, a few milliseconds at a time. What it has just finished, null while there is more to do, false once there is nothing left. */
  prepare(tricks: TrickId[], ms: number): THREE.Group | null | false {
    const id = tricks.flatMap((k) => BRINGS[k] ?? []).find((p) => !this.whole.has(p)); if (!id) return false;
    const a = this.first.get(id); if (!a) { const m = this.drawn.get(id) ?? prop(id); this.drawn.set(id, m); if (((m.root.userData.clay as Clay | undefined)?.ahead(ms)) ?? true) { this.first.set(id, new Thing(m, true)); this.drawn.delete(id); } return null; }
    if (!a.ahead(ms)) return null; this.whole.add(id); a.pose(0, STILL); return a.mesh;
  }
  private drawn = new Map<Prop, Model>();
  /** Where the nth of ten candles stands: a row along the near edge of the fight, between the two of them. */
  private stand(i: number) { const h = this.k.hero(), f = this.k.foe(), q = h.clone().lerp(f, 0.12 + 0.086 * i); q.y = h.y + (f.y - h.y) * (0.12 + 0.086 * i); q.z += 1.05 + (i % 2) * 0.14; return q; }

  /** Something the rules said. */
  event(e: Trick) {
    const { art } = this.k, h = this.k.hero(), f = this.k.foe(), up = (p: P, y: number) => { const q = p.clone(); q.y += y; return q; };
    switch (e.id) {
      case 'buried': art.dust(h, 14, 2.4, 0.18, DIRT, 0.9); art.shards(up(h, 0.3), 10, 2.6, 0.05, DIRT, { life: 0.7 }); this.k.shake(0.5); this.k.say('Buried!', 'hero', false); break;
      case 'dugOut': art.dust(h, 10, 2, 0.16, DIRT, 0.7); this.k.say('Out!', 'hero', true); break;
      case 'tide': art.dust(up(f, 0.9), 12, 1.4, 0.22, WHITE, 1.4); art.dust(up(h, 0.6), 6, 1, 0.16, WHITE, 1.1); this.k.cue('splash'); this.k.cue('puff', 0.8); art.ring(up(f, 0.1), WATER, 18, 3.4, 0.8); art.ring(up(h, 0.1), WATER, 12, 2.4, 0.7); for (let i = 0; i < 16; i++) { const q = h.clone().lerp(f, Math.random()); q.y += 0.1; art.ember(q, 0, 1.6 + Math.random(), 0, WATER, 2, 0.9, -2); } this.k.shake(0.4); break;
      case 'ebb': art.ring(up(f, 0.1), WATER, 10, 1.6, 0.5); this.k.say('The tide goes out', 'foe', true); break;
      case 'taken': { const a = up(h, 1); art.star(a, 0.7, WAX, 0.14); art.shards(a, 8, 2, 0.04, WAX, { life: 0.5 }); if (e.skill && this.hold(e.skill)) this.held = 'out'; this.k.cue('clatter'); this.k.shake(0.35); this.k.say(`Taken: ${e.skill ? SKILLS[e.skill].name : 'a skill'}`, 'hero', false); break; }
      case 'lent': { const a = this.over(), b = up(h, 0.8); this.jab = 1; art.trail(a, b, WAX, { time: 0.2, fat: true }); art.star(b, 0.6, WAX, 0.12); this.k.shake(0.25); break; }
      case 'returned': { if (this.held !== 'no') { this.held = 'back'; this.fly = 0; } this.k.cue('coins', 0.6); this.k.say(`Back: ${e.skill ? SKILLS[e.skill].name : 'his skill'}`, 'hero', true); break; }
      case 'rooted': art.ring(up(h, 0.1), LEAF, 12, 1.8, 0.6); art.shards(up(h, 0.2), 8, 1.8, 0.04, BARK, { life: 0.6 }); this.k.say('Rooted!', 'hero', false); break;
      case 'unrooted': art.shards(up(h, 0.3), 10, 2.4, 0.04, BARK, { life: 0.6 }); art.star(up(h, 0.3), 0.5, FIRE, 0.12); this.k.say('Roots burnt off', 'hero', true); break;
      case 'toll': { const n = e.n ?? 0, q = up(this.stand(n), 0.55); art.dust(q, 4, 0.5, 0.07, SMOKE, 0.9); art.seal('toll', up(f, 0.1), 3.2, WAX, 0.9, 1.2); this.k.shake(0.15); this.k.say(`${n} left`, 'foe', false); break; }
      case 'relit': for (let i = 0; i < 10; i++) { const q = up(this.stand(i), 0.55); if (i < (e.n ?? 0)) art.star(q, 0.25, FIRE, 0.1); } this.k.say('Relit', 'foe', true); break;
      case 'tenth': art.seal('toll', up(h, 0.1), 6, WAX, 2, 1.6); this.k.shake(0.9); this.k.say('The tenth bell', 'hero', false); break;
      case 'bounce': { const q = this.plate(Math.max(0, (e.n ?? 1) - 1)); this.knock = 1; art.star(q, 0.45, WHITE, 0.1); art.shards(q, 3, 1.2, 0.03, BARK, { life: 0.4 }); this.k.cue('thump', 0.7); break; }
      case 'chip': { const n = e.n ?? 1, q = this.plate(n), a = this.plates[n]; if (a) { const spare = this.make('plate'); spare.mesh.position.copy(q); spare.mesh.scale.setScalar(2.1); spare.pose(0); spare.mesh.visible = true; this.off.push({ a: spare, t: 0, v: new THREE.Vector3(-this.k.dir().x * 3, 3.5, 1.5) }); } art.shards(q, 14, 3, 0.06, BARK, { life: 0.8 }); art.star(q, 0.8, WHITE, 0.12); this.k.cue('clatter'); this.k.shake(0.3); this.k.say('Plate broken', 'foe', true); break; }
      case 'bark': { const q = this.plate(Math.max(0, (e.n ?? 1) - 1)); art.shards(q, 12, 2.2, 0.06, BARK, { life: 0.7 }); art.ring(q, BARK, 10, 1.6, 0.5); this.k.cue('thump'); this.k.say(`Bark ${'I'.repeat(e.n ?? 1)}`, 'foe', false); break; }
      case 'backwash': this.roll = 0; this.hot = (e.n ?? 0) > 0; this.dropped = e.n ?? 0; if (!this.wave) this.wave = this.make('wave'); this.k.cue('splash'); break;
    }
  }

  /** One frame. draw: it is time for a new drawing of whatever stands about. */
  frame(dt: number, t: number, foe: boolean, draw: boolean) {
    const { art } = this.k, s = this.state, eye = this.k.eye(), to = (p: P) => Math.atan2(eye.x - p.x, eye.z - p.z);
    const goal = foe && s.buried ? 0.85 : 0; this.sunk += Math.max(-dt * 5, Math.min(dt * 5, goal - this.sunk));
    // the ten candles: a lit one and a dead one stand in each place, and one of the two is shown
    const bell = foe && s.candles >= 0;
    if (bell && !this.lit.length) for (let i = 0; i < 10; i++) { this.lit.push(this.make('taper')); this.out.push(this.make('stub')); }
    this.shown += Math.max(-dt * 12, Math.min(dt * 12, (bell ? s.candles : 0) - this.shown));
    this.lit.forEach((a, i) => {
      const on = bell && i < s.candles, b = this.out[i]; a.mesh.visible = on; b.mesh.visible = bell && !on; if (!bell) return;
      const q = this.stand(i), m = (on ? a : b).mesh; m.position.copy(q); m.scale.setScalar(0.9); if (draw) (on ? a : b).pose(to(q));
      if (on && Math.random() < dt * 3) { const w = q.clone(); w.y += 0.62; art.ember(w, 0, 0.5, 0, FIRE, 2, 0.4, 0.3); }
    });
    const put = (a: Stood | null, on: boolean, id: Prop, scale: number) => { if (on && !a) a = this.make(id); if (a) { a.mesh.visible = on; if (on) { const q = this.k.hero(); q.y += 0.02; a.mesh.position.copy(q); a.mesh.scale.setScalar(scale); if (draw) a.pose(to(q)); } } return a; };
    this.mound = put(this.mound, foe && this.sunk > 0.3, 'mound', 2); this.grip = put(this.grip, foe && s.rooted, 'roots', 1.7);
    // the tide: water that comes up round their feet and stays
    const h0 = this.k.hero(), f0 = this.k.foe(); this.level += Math.max(-dt * 0.5, Math.min(dt * 0.5, (foe && s.tide ? 0.36 : 0) - this.level));
    if (this.level > 0.01 && !this.water) { this.water = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x2a5a70, transparent: true, opacity: 0.42, depthWrite: false })); this.water.renderOrder = 5; this.scene.add(this.water); }
    if (this.water) { const w = this.water; w.visible = this.level > 0.01; if (w.visible) { w.position.set((h0.x + f0.x) / 2, Math.min(h0.y, f0.y) + this.level / 2 + Math.sin(t * 2.2) * 0.02, (h0.z + f0.z) / 2 + 2); w.scale.set(60, this.level, 14); } }
    // the medal it took: out of him, held up over its head, and back when it is made to let go
    if (foe && s.taken && this.held === 'no' && this.hold(s.taken)) this.held = 'up'; // a fight picked up where it was left
    if (this.coin) {
      const m = this.coin, from = this.k.hero(); from.y += 1; const at = this.over(); this.fly = Math.min(1, this.fly + dt / 0.4); this.jab = Math.max(0, this.jab - dt * 4);
      if (!foe) this.held = 'no'; if (this.held === 'out' && this.fly >= 1) this.held = 'up'; if (this.held === 'back' && this.fly >= 1) { this.held = 'no'; art.star(from, 0.7, WAX, 0.14); }
      m.visible = this.held !== 'no';
      if (m.visible) { const k = this.held === 'out' ? this.fly : this.held === 'back' ? 1 - this.fly : 1; m.position.lerpVectors(from, at, k); m.position.y += Math.sin(k * Math.PI) * 0.8 + (this.held === 'up' ? Math.sin(t * 4) * 0.08 : 0); if (this.jab > 0) m.position.lerp(from, Math.sin(this.jab * Math.PI) * 0.45); m.scale.setScalar(this.held === 'up' ? 1.6 : 0.7 + 0.9 * k); m.quaternion.copy(this.k.turn()); }
    }
    // the wave: it rolls from the boss to him, in the colours of what it throws back, and breaks on him
    if (this.wave) {
      const a = this.wave; if (this.roll >= 0) { this.roll += dt / 0.6; const k = Math.min(1, this.roll), q = this.k.foe().lerp(this.k.hero(), k); q.y += 0.1; q.z += 0.35; a.mesh.visible = true; a.mesh.position.copy(q); a.mesh.scale.setScalar(2.1 + Math.sin(k * Math.PI) * 0.7); if (draw) a.pose(to(q) + (this.k.dir().x > 0 ? 0 : Math.PI));
        const w = q.clone(); w.y += 0.5 + Math.random() * 0.7; art.ember(w, this.k.dir().x * 1.5, 0.8, 0, this.hot && Math.random() < 0.5 ? FIRE : Math.random() < 0.5 ? PURPLE : WATER, 2, 0.5, -1.5, 0.05);
        if (this.roll >= 1) { this.roll = -1; a.mesh.visible = false; const on = this.k.hero(); on.y += 0.7; art.shards(on, 16, 3, 0.06, WATER, { life: 0.7 }); art.star(on, 1, WATER, 0.16); if (this.hot) { art.shards(on, 10, 2.4, 0.05, FIRE, { life: 0.7, glow: true }); } this.k.shake(0.6); this.k.cue('slam', 0.8); this.k.say(this.dropped ? 'Backwash! -' + this.dropped : 'Backwash!', 'hero', false); }
      } else a.mesh.visible = false;
    }
    // what he owes: a bill on the pile for every three hits, and the whole pile on his head when it is called in
    const due = foe && s.debt >= 0 ? Math.min(8, Math.ceil(s.debt / 3)) : 0;
    if (due > this.owed && this.drop < 0) { const q = this.pile(); q.y += 0.1 + due * 0.13; art.star(q, 0.35, WAX, 0.1); }
    if (due < this.owed && this.owed > 0 && foe && this.drop < 0) { this.drop = 0; this.dropped = this.owed; } if (this.drop < 0) this.owed = due;
    while (this.bills.length < Math.max(due, this.drop >= 0 ? this.dropped : 0)) this.bills.push(this.make('bill'));
    if (this.drop >= 0) { this.drop += dt / 0.45; if (this.drop >= 1 || !foe) { this.drop = -1; this.owed = due; const on = this.k.hero(); on.y += 1; art.shards(on, 6 + this.dropped * 3, 3, 0.06, RED, { life: 0.7, glow: true }); art.shards(on, 8, 2.5, 0.05, WAX, { life: 0.8 }); this.k.cue('stamp'); this.k.say('Paid in full', 'hero', false); } }
    this.bills.forEach((a, i) => {
      const flying = this.drop >= 0 && i < this.dropped, on = flying || (this.drop < 0 && i < due); a.mesh.visible = on; if (!on) return;
      const q = this.pile(); q.y += 0.1 + i * 0.16; if (flying) { const k = this.drop, on2 = this.k.hero(); on2.y += 1.2 + i * 0.13; q.lerp(on2, k); q.y += Math.sin(k * Math.PI) * 1.6; }
      a.mesh.position.copy(q); a.mesh.scale.setScalar(1.9); if (draw) a.pose(to(q) + ((i * 37) % 5 - 2) * 0.12);
    });
    // its bark: plates to count, up its near side
    const n = foe ? s.bark : 0; while (this.plates.length < n) this.plates.push(this.make('plate')); this.knock = Math.max(0, this.knock - dt * 5);
    this.plates.forEach((a, i) => { a.mesh.visible = i < n; if (i >= n) return; const q = this.plate(i); if (i === n - 1) q.x += Math.sin(this.knock * 20) * 0.05 * this.knock; a.mesh.position.copy(q); a.mesh.scale.setScalar(2.2); if (draw) a.pose(to(q)); });
    this.off = this.off.filter((o) => { o.t += dt; o.v.y -= dt * 12; o.a.mesh.position.addScaledVector(o.v, dt); o.a.mesh.rotation.z += dt * 9; if (o.t > 0.9) { this.scene.remove(o.a.mesh); return false; } return true; });
    if ((this.drip -= dt) <= 0) {
      this.drip = 0.1;
      if (foe && s.mired) { const q = this.k.hero(); q.y += 0.15 + Math.random() * 0.5; q.x += (Math.random() - 0.5) * 0.6; art.ember(q, 0, -0.4, 0, PURPLE, 1.6, 0.6, -0.5, 0.05); }
      if (this.level > 0.1) { const q = this.k.hero().lerp(this.k.foe(), -0.3 + Math.random() * 1.6); q.y = Math.min(h0.y, f0.y) + this.level + 0.02; q.z += -1 + Math.random() * 3; art.ember(q, 0.3, 0, 0, WHITE, 0.7, 0.5, 0, 0.05); const r = this.k.hero().lerp(this.k.foe(), -0.5 + Math.random() * 2); r.y = q.y; r.z += -1 + Math.random() * 3; art.ember(r, 0.3, 0, 0, WATER, 1, 0.6, 0, 0.06); }
      if (foe && s.tide) for (let n = 0; n < 3; n++) { const q = this.k.hero().lerp(this.k.foe(), Math.random() * 1.1); q.z += (Math.random() - 0.3) * 1.2; q.y += 0.05; art.ember(q, 0, 0.9 + Math.random() * 0.6, 0, WATER, 1.6, 0.8, -1.2, 0.06); if (Math.random() < 0.25) art.ring(q, WATER, 6, 0.9, 0.5); }
      if (foe && s.rooted && Math.random() < 0.4) { const q = this.k.hero(); q.y += 0.2; q.x += (Math.random() - 0.5) * 0.5; art.ember(q, 0, 0.5, 0, LEAF, 1.4, 0.6, 0); }
    }
  }
}
