import * as THREE from 'three';
import { limber, type Sinew } from '../limber';
import { Joint, type Pose } from '../rig';

/* What every body has in common, whatever its shape: how a blow is timed, how feet hold the floor, how a limb finds its
   place, and how the loose parts trail the heavy ones. Taken from how animals move, and from how games show it:
   - A foot on the ground stays there. The body travels over it, and it steps when it has been left behind.
   - A walk goes hind foot, fore foot, one side and then the other; a run gathers the whole back and lets it out.
   - Stride goes with the square root of size, so something twice as tall takes 1.4 times as long over everything.
   - A blow is a clear pose, a very quick strike, a pose held, and a slow return.
   - Nothing starts or stops together: hips lead, then ribs, neck, head, hands, tail.
   - The head stays level on what it is looking at while the rest moves under it. */

export type V = [number, number, number];
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const ease = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (i: number, s: number) => { const q = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return q - Math.floor(q); };
/** Drifts about between -1 and 1 and never repeats. */
export const wander = (t: number, seed: number) => { const f = (x: number, s: number) => { const i = Math.floor(x), k = x - i, u = k * k * (3 - 2 * k); return mix(hash(i, s), hash(i + 1, s), u) * 2 - 1; }; return f(t, seed) * 0.7 + f(t * 2.3, seed + 9) * 0.3; };
/** Looks somewhere, holds it, then looks somewhere else. Most of the time that is straight ahead. */
export const glance = (t: number, seed: number, every = 2.2) => { const i = Math.floor(t / every + hash(3, seed)); return hash(i, seed) < 0.45 ? 0 : hash(i, seed + 1) * 2 - 1; };
/** A twitch now and then: 0, and briefly 1. */
export const twitch = (t: number, seed: number, every = 1.7) => { const x = t / every + seed * 0.37, i = Math.floor(x), k = (x - i) * every; return hash(i, seed) < 0.5 ? Math.max(0, Math.sin(clamp(k / 0.18) * Math.PI)) : 0; };

/** The shape of one blow. due: seconds until it lands; since: seconds after. It starts down early enough to arrive on time. */
export function stroke(due: number, since: number, heft: number): { held: number; hit: number } {
  const lead = 0.05 + 0.045 * heft, stay = 0.12 + 0.09 * heft, back = 0.34 + 0.22 * heft; due = Math.max(0, due - 0.025 - 0.02 * Math.sqrt(heft)); // the parts are all a little late, so it lets go a little early
  if (since < stay + back) return { held: 0, hit: 1 - ease(stay, stay + back, since) };
  if (due < lead) { const u = 1 - due / lead; return { held: 1 - u, hit: u * u }; }
  return { held: 1, hit: 0 };
}

/** How far it has come forward for a blow, 0..1. It sets off before the limbs do and slows as it arrives, so that the whole body is seen to cross the floor. */
export function charge(due: number, since: number, heft: number): number {
  const q = Math.sqrt(heft), stay = 0.1 + 0.08 * q; return due < 0.14 + 0.07 * q ? ease(0.14 + 0.07 * q, 0.01, due) : 1 - ease(stay, stay + 0.36 + 0.2 * q, since);
}

/** One value that is pulled towards another, runs past it and settles. */
export class Spring {
  v = 0;
  constructor(public x = 0) {}
  to(goal: number, quick: number, loose: number, dt: number) { const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n, d = 2 * quick * (1 - loose * 0.65); for (let i = 0; i < n; i++) { this.v += (quick * quick * (goal - this.x) - d * this.v) * h; this.x += this.v * h; } return this.x; }
  set(x: number) { this.x = x; this.v = 0; return x; }
}

/** What is being asked of a body just now. */
export interface Cue {
  t: number; dt: number; fresh: boolean;
  /** 0..1 drawn back; 0..1 landed; and whether that is an ordinary blow (0) or a huge one (1). */
  coil: number; hit: number; heavy: number;
  /** Which side leads this time, 1 or -1. */
  side: number;
  chan: number; stun: number; hurt: number;
  /** 1 still lying there, 0 up. And 0..1 falling dead. */
  low: number; fall: number;
  /** How far forward it has come, how fast it is going, and the ground it has covered. */
  go: number; v: number; dist: number;
}

/** Turns the fight's pose into cues, with a memory, so that parts can be late. */
export class Motor {
  private last = NaN; private go = 0; private v = 0; private dist = 0; private side = 1; private struck = false; private big = 0; private hit = 0;
  private past: [number, number, number][] = [];
  constructor(readonly heft: number) {}
  read(p: Pose): Cue {
    const dt = p.t - this.last, fresh = !(dt >= 0 && dt < 0.2), h = this.heft, go = p.go ?? 0; this.last = p.t;
    const chan = p.anim === 'channel' ? p.windup : 0, rear = p.anim === 'channel' ? 0 : p.windup, heavy = rear > 0.02 || ((p.after ?? 9) < 1.2 && (p.due ?? 9) > 0.4) ? 1 : 0;
    const s = heavy ? stroke(rear > 0.02 ? p.due ?? 9 : 9, p.after ?? 9, h) : stroke(p.due ?? 9, p.since ?? 9, h), hit = this.hit = fresh ? s.hit : this.hit + clamp(s.hit - this.hit, -dt * 9, dt / (0.6 * (0.05 + 0.045 * h)));
    if (this.struck ? hit < 0.02 : hit > 0.5) { this.struck = !this.struck; if (!this.struck) this.side = hash(Math.floor(p.t * 7), 5) < 0.62 ? -this.side : this.side; }
    if (fresh) { this.go = go; this.v = 0; this.dist = 0; this.big = heavy; this.past = []; } else if (dt > 0) { const v = (go - this.go) / dt; this.v += (v - this.v) * (1 - Math.exp(-dt * 18)); this.dist += Math.abs(go - this.go); this.go = go; this.big += (heavy - this.big) * (1 - Math.exp(-dt * 14)); }
    const coil = Math.max(rear, (p.ready ?? 0) * 0.8) * s.held * (1 - hit), up = p.rise ?? 1; this.past.push([p.t, coil, hit]); if (this.past.length > 60) this.past.shift();
    return { t: p.t, dt: fresh ? 0 : dt, fresh, coil, hit, heavy: this.big, side: this.side, chan, stun: p.stun, hurt: p.hurt ?? 0, low: 1 - up * up * (3 - 2 * up), fall: p.fall ?? 0, go, v: this.v, dist: this.dist };
  }
  /** Drawn back (less than nothing) or landed (more), as it was k seconds ago. */
  late(k: number): number { const P = this.past; if (!P.length) return 0; const t = P[P.length - 1][0] - k; for (let i = P.length - 1; i >= 0; i--) if (P[i][0] <= t) return P[i][2] - P[i][1]; return P[0][2] - P[0][1]; }
}

const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), m0 = new THREE.Matrix4(), inv = new THREE.Matrix4(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3(), X = new THREE.Vector3();
const basis = (u: THREE.Vector3, w: THREE.Vector3) => { X.crossVectors(u, w); return new THREE.Quaternion().setFromRotationMatrix(m0.makeBasis(u, w, X)); };
/** The place of a joint as its root sees it. */
export const placeOf = (root: THREE.Object3D, j: THREE.Object3D, at: V | THREE.Vector3 = [0, 0, 0]) => { j.updateWorldMatrix(true, false); inv.copy(root.matrixWorld).invert(); const p = at instanceof THREE.Vector3 ? at.clone() : new THREE.Vector3(...at); return p.applyMatrix4(j.matrixWorld).applyMatrix4(inv); };

/** A body whose bones were first laid out bent. Where one of them is, seen from its root; and a joint hung on one of ours that lies the way it lay, so
    that what was sculpted for the bent one fits. */
export const spot = (like: THREE.Object3D, at: V = [0, 0, 0]): V => { like.updateWorldMatrix(true, false); return new THREE.Vector3(...at).applyMatrix4(like.matrixWorld).toArray() as V; };
export const shell = (on: Joint, like: Joint) => { const e = new THREE.Euler().setFromQuaternion(like.getWorldQuaternion(new THREE.Quaternion())); return on.joint([0, 0, 0], [e.x, e.y, e.z]); };

/** Where the bones of one limb lie when it is sculpted, all measured from the same place: top, middle, wrist or hock, and the point that touches. */
export interface Limb { top: V; mid: V; end: V; tip: V; /** Thickness at each, for the plain body. */ r?: [number, number, number, number] }
export const mirror = (l: Limb, s: number): Limb => (s > 0 ? l : { ...l, top: [-l.top[0], l.top[1], l.top[2]], mid: [-l.mid[0], l.mid[1], l.mid[2]], end: [-l.end[0], l.end[1], l.end[2]], tip: [-l.tip[0], l.tip[1], l.tip[2]] });

/** Three bones that reach. Used for legs, arms and wings alike. */
export class Reach {
  readonly up: Joint; readonly mid: Joint; readonly end: Joint;
  readonly l1: number; readonly l2: number; readonly foot = new THREE.Vector3(); readonly home = new THREE.Vector3(); readonly len: number;
  private r1!: THREE.Quaternion; private r2!: THREE.Quaternion; private b1!: THREE.Quaternion; private b2!: THREE.Quaternion; private rp!: THREE.Quaternion; private r3!: THREE.Quaternion; private pole = new THREE.Vector3(); private bent = new THREE.Vector3(); private aim = new THREE.Vector3(0, -1, 0);
  /** from: the joint it hangs on. at: where that joint is, in the measure the limb is given in. */
  constructor(readonly root: Joint, readonly from: Joint, at: V, readonly limb: Limb, readonly s: number, bend?: V) {
    const { top, mid, end, tip } = limb, sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    this.up = from.joint(sub(top, at)); this.mid = this.up.joint(sub(mid, top)); this.end = this.mid.joint(sub(end, mid)); this.foot.set(...sub(tip, end));
    this.l1 = v0.set(...sub(mid, top)).length(); this.l2 = v0.set(...sub(end, mid)).length(); this.len = this.l1 + this.l2;
    root.updateMatrixWorld(true); this.home.copy(placeOf(root, this.end, sub(tip, end)));
    const H = placeOf(root, this.up), K = placeOf(root, this.mid), A = placeOf(root, this.end), n = A.clone().sub(H).normalize(); this.pole.copy(K).sub(H); this.pole.addScaledVector(n, -this.pole.dot(n));
    if (this.pole.length() < 0.03 * this.len || bend) this.pole.set(...(bend ?? [0, 0, 1])).addScaledVector(n, -n.dot(bend ? v0.set(...bend) : v0.set(0, 0, 1))); this.pole.normalize();
    const w = new THREE.Vector3().crossVectors(n, this.pole).normalize(), d1 = K.clone().sub(H).normalize(), d2 = A.clone().sub(K).normalize(), w1 = w.clone().addScaledVector(d1, -w.dot(d1)).normalize(), w2 = w.clone().addScaledVector(d2, -w.dot(d2)).normalize();
    const own = (j: Joint) => { root.getWorldQuaternion(q0).invert(); return j.getWorldQuaternion(new THREE.Quaternion()).premultiply(q0); }; this.rp = own(from).invert(); this.b1 = basis(d1, w1).invert(); this.b2 = basis(d2, w2).invert(); this.r1 = own(this.up); this.r2 = own(this.mid); this.r3 = own(this.end);
  }
  /** Puts the tip at `to` in the root's space. heel: how far the wrist or hock is tipped up over it. bend: which way the elbow points, if not as it was made. Returns how stretched it is. */
  solve(to: THREE.Vector3, dt: number, heel = 0, yaw = 0, turn?: THREE.Quaternion, bend?: THREE.Vector3) {
    const { root, from } = this; from.updateWorldMatrix(true, false); inv.copy(root.matrixWorld).invert(); m0.copy(from.matrixWorld).premultiply(inv); const H = this.up.position.clone().applyMatrix4(m0); root.getWorldQuaternion(q0).invert(); const Q = from.getWorldQuaternion(new THREE.Quaternion()).premultiply(q0), delta = Q.clone().multiply(this.rp);
    const max = this.len * 0.995, F = new THREE.Quaternion(); let A = new THREE.Vector3(), d = 0;
    for (let i = 0; i < 2; i++) { F.setFromEuler(new THREE.Euler(heel, yaw, 0, 'YXZ')); if (turn) F.copy(turn); A = to.clone().sub(v0.copy(this.foot).applyQuaternion(F)); d = A.distanceTo(H); if (turn || d < max * 0.965 || this.foot.lengthSq() < 1e-5) break; heel += Math.min(0.9, (d / max - 0.965) * 5); }
    const over = d / max, n = A.sub(H).divideScalar(Math.max(d, 1e-5)); d = clamp(d, Math.abs(this.l1 - this.l2) * 1.02 + 0.01, max);
    const p = bend ? bend.clone() : this.pole.clone().applyQuaternion(delta); p.addScaledVector(n, -p.dot(n));
    // which way it bends is remembered, and carried along as the limb swings, so that one that passes across its own elbow rolls over instead of snapping
    const was = this.bent; if (dt > 0) { was.applyQuaternion(q1.setFromUnitVectors(this.aim, n)).addScaledVector(n, -was.dot(n)); if (was.lengthSq() < 1e-4) was.copy(p); was.normalize(); const sure = p.length(); if (sure > 1e-3) { p.divideScalar(sure); const a = Math.atan2(X.crossVectors(was, p).dot(n), was.dot(p)), most = dt * 9 * clamp(sure * 2.5); was.applyAxisAngle(n, clamp(a * Math.min(1, dt * 40), -most, most)); } p.copy(was); } else { if (p.lengthSq() < 1e-4) p.set(0, 0, 1).addScaledVector(n, -n.z); was.copy(p.normalize()); }
    this.aim.copy(n);
    const c = clamp((this.l1 * this.l1 + d * d - this.l2 * this.l2) / (2 * this.l1 * d), -1, 1), s = Math.sqrt(1 - c * c); U.copy(n).multiplyScalar(c).addScaledVector(p, s); W.crossVectors(n, p).normalize();
    const K = H.clone().addScaledVector(U, this.l1), a = basis(U, W).multiply(this.b1).multiply(this.r1); v1.copy(H).addScaledVector(n, d).sub(K).normalize(); const b = basis(v1, W).multiply(this.b2).multiply(this.r2), e = F.multiply(this.r3);
    // and nothing with muscles on it turns faster than this, however late it is, except to keep hold of a tool
    const most = dt > 0 ? dt * (bend ? 64 : 32) : 9, go = (j: Joint, to: THREE.Quaternion) => { j.quaternion.rotateTowards(to, most); };
    go(this.up, Q.invert().multiply(a)); go(this.mid, q1.copy(a).invert().multiply(b)); go(this.end, q1.copy(b).invert().multiply(e));
    return over;
  }
}

/** A foot, and where it was last put down. */
interface Foot { leg: Reach; /** Those that must be down while this one is up. */ pals: number[]; at: THREE.Vector3; from: THREE.Vector3; k: number; time: number; /** 0..1 taken off the ground altogether, and where to. */ air: number; airAt: THREE.Vector3; /** Where it would rather stand than at rest. */ want: THREE.Vector3; seed: number; yaw: number; high: number; /** How far it is being asked to stretch: past 1 it is off the floor. */ pull: number; /** Where the tip really is. It never starts or stops at once. */ tip: THREE.Vector3; vel: THREE.Vector3; /** How long it has been down. */ down: number; /** Told exactly where to be, by a move that was drawn by hand. */ held: THREE.Vector3 | null }
/** Feet that hold the floor. They are kept in the world, not on the body, so a lunge leaves them behind until they step. */
export class Feet {
  readonly all: Foot[]; /** How hard something has just come down. */ thud = 0; /** 0..1 clear of the ground altogether: too fast for legs this long to walk, so it is one bound instead of a dozen little steps. */ fly = 0; /** For a walker: which foot has the weight, 1 left to -1 right, and how far the right one is in front of the left. */ readonly gait = { weight: 0, ahead: 0 }; private go = 0;
  constructor(legs: Reach[], private heft: number, pals: (i: number) => number[], private lift = 0.2, private plod = false) { this.all = legs.map((leg, i) => ({ leg, pals: pals(i), at: leg.home.clone(), from: leg.home.clone(), k: 1, time: 0.2, air: 0, airAt: leg.home.clone(), want: new THREE.Vector3(), seed: i * 7 + 1, yaw: 0, high: 0, pull: 0, tip: leg.home.clone(), vel: new THREE.Vector3(), down: 9, held: null })); }
  step(c: Cue, x = 0) {
    const { dt, go, v } = c; this.thud = 0; const quick = Math.sqrt(this.heft), mean = this.all.reduce((a, f) => a + f.leg.len, 0) / Math.max(1, this.all.length), moved = go - this.go; this.go = go;
    if (c.fresh || this.plod) this.fly = 0; else this.fly += (ease(1.8, 3.4, Math.abs(v) / mean) - this.fly) * (1 - Math.exp(-dt * 24));
    for (const f of this.all) {
      const L = f.leg.len, fidget = L * 0.07 * (1 - clamp(Math.abs(v))), aim = f.leg.home.clone().add(f.want); aim.x += x + (hash(Math.floor(c.t / (11 * quick) + f.seed * 0.29), f.seed) - 0.5) * 2 * fidget; aim.z += go + (hash(Math.floor(c.t / (11 * quick) + f.seed * 0.29), f.seed + 3) - 0.5) * 2 * fidget;
      // a walker's legs are nearly straight, so its step is no longer than they can reach, and it has to take it in the time the other foot gives it
      const most = L * (this.plod ? 0.36 : 0.6), easy = clamp(0.24 * quick * Math.sqrt(L), 0.09, 0.6), swing = this.plod ? Math.min(easy, (1.7 * most) / Math.max(0.01, Math.abs(v))) : easy, fast = clamp(Math.abs(v) / (3 * L)), lead = clamp(Math.abs(v) * swing * 0.62, 0, most); aim.z += lead * Math.sign(v);
      if (f.held) { f.at.copy(f.held); f.at.z += go; f.k = 1; continue; }
      if (c.fresh) { f.at.copy(aim); f.k = 1; continue; }
      if (f.air > 0.5) { f.k = 0; f.from.copy(f.airAt); f.from.z += go; f.time = 0.07 + 0.03 * this.heft; f.at.copy(f.from); continue; }
      if (this.fly > 0.45) { const to = f.leg.home.clone().add(f.want).lerp(f.leg.home, 0.5); to.z += go - Math.sign(v) * L * 0.3; to.y += L * 0.26; f.at.z += moved; f.at.lerp(to, 1 - Math.exp(-dt * 20)); f.k = 0; f.from.copy(f.at); f.time = 0.08 + 0.03 * this.heft; continue; }
      const off = Math.hypot(f.at.x - aim.x, f.at.z - aim.z);
      if (f.k >= 1 && this.plod && lead > L * 0.12 && f.pull <= 1.2) {
        // a walker leaves each foot where it is until he has gone over it, and waits for the other to have taken his weight, so that the two fall evenly
        const way = Math.sign(v), gone = (g: Foot) => (g.leg.home.z + g.want.z + go - g.at.z) * way; if (gone(f) > lead * 0.7 && f.pals.every((i) => this.all[i].k >= 1 && gone(this.all[i]) > -lead * 0.82)) { f.k = 0; f.from.copy(f.at); f.time = swing; }
      } else if (f.k >= 1) { const busy = f.pals.some((i) => this.all[i].k < 0.75); if (f.pull > 1 || (off > L * (0.17 + fast * 0.1) && (!busy || off > L * 0.62))) { f.k = 0; f.from.copy(f.at); f.time = swing * mix(1 + 0.8 * (1 - clamp(Math.abs(v) / L)), 0.5, Math.max(fast, f.pull > 1 ? 1 : 0, clamp(off / L - 0.4))); } }
      if (f.k < 1) {
        f.k = Math.min(1, f.k + dt / f.time); const e = ease(0, 1, f.k); f.at.lerpVectors(f.from, aim, e); const far = Math.min(1, Math.hypot(aim.x - f.from.x, aim.z - f.from.z) / (L * 0.35)); f.at.y = mix(f.from.y, aim.y, e * e) + Math.sin(Math.min(1, f.k * 1.15) * Math.PI) * L * this.lift * (0.35 + 0.65 * far) * (f.k * 1.15 < 1 ? 1 : 0);
        if (f.k >= 1) { f.at.y = aim.y; this.thud = Math.max(this.thud, far); }
      }
    }
    if (this.plod && this.all.length > 1) { const [l, r] = this.all, up = (f: Foot) => (f.k < 1 ? Math.sin(f.k * Math.PI) : 0); this.gait.weight = up(r) - up(l); this.gait.ahead = clamp((r.at.z - r.want.z - l.at.z + l.want.z) * Math.sign(v || 1) / (mean * 0.9), -1, 1); }
  }
  /** Bend every leg to its foot. */
  plant(c: Cue) {
    for (const f of this.all) { const p = f.at.clone(); p.z -= c.go; if (f.air > 0) p.lerp(f.airAt, ease(0, 0.6, f.air)); const up = f.k < 1 ? Math.sin(f.k * Math.PI) * mix(1, 0.3, ease(0.3, 0.75, f.k)) : 0; 
      f.down = f.k >= 1 && !f.air ? f.down + c.dt : 0; p.z += c.go; if (!c.dt) { if (c.fresh) { f.tip.copy(p); f.vel.set(0, 0, 0); } } else { const w = f.down ? 60 + f.down * 900 : 42, n = Math.ceil(c.dt / 0.004), h = c.dt / n; if (w > 160) { f.tip.copy(p); f.vel.set(0, 0, 0); } else for (let i = 0; i < n; i++) { f.vel.addScaledVector(p, w * w * h).addScaledVector(f.tip, -w * w * h).multiplyScalar(1 / (1 + 2 * w * h)); f.tip.addScaledVector(f.vel, h); } }
      p.copy(f.tip); p.z -= c.go; f.pull = f.leg.solve(p, c.dt, up * 0.65 + f.air * 0.9 + f.high, f.yaw); }
  }
}

/** Holds loose parts together: every joint named here arrives late, in its own way. heft slows all of it. */
export const sinews = (heft: number, parts: Sinew[]) => limber(parts.map(([j, quick, loose]) => [j, quick / Math.sqrt(heft), loose]));

/** Contents sculpted on `trunk` are shared out along a line of joints, so that one piece of clay bends like a back. */
export function spread(trunk: Joint, axis: 0 | 1 | 2, line: [Joint, number][]) {
  const s = [...line].sort((a, b) => a[1] - b[1]);
  trunk.userData.spread = (p: THREE.Vector3): [Joint, number][] => { const x = p.getComponent(axis); if (x <= s[0][1]) return [[s[0][0], 1]]; for (let i = 1; i < s.length; i++) if (x < s[i][1]) { const k = ease(s[i - 1][1], s[i][1], x); return [[s[i - 1][0], 1 - k], [s[i][0], k]]; } return [[s[s.length - 1][0], 1]]; };
}
/** The joint that carries most of a place on a trunk, for things that do not bend. */
export const nearest = (trunk: Joint, p: V): Joint => { const at = placeOf(top(trunk), trunk, p); return (trunk.userData.spread as (p: THREE.Vector3) => [Joint, number][])(at).sort((a, b) => b[1] - a[1])[0][0]; };
const top = (j: THREE.Object3D) => { let r = j; while (r.parent) r = r.parent; return r; };
/** A joint for something stuck on a trunk, given where it is on the trunk. */
export function fix(trunk: Joint, at: V, turn: V = [0, 0, 0]) { const on = nearest(trunk, at), p = placeOf(on, trunk, at); return on.joint([p.x, p.y, p.z], turn); }
