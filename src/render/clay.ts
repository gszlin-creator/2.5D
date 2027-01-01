import * as THREE from 'three';
import baked from 'virtual:skins';
import { unpack } from './bake';
import type { Joint, Mat } from './rig';

/* How foes are modelled. Volumes are worked into one another like clay, then covered with a single skin that bends at
   the joints, so there are no parts to see: a shoulder runs into an arm, and hide closes round whatever is stuck in it.
   The surface is then worked by hand, following the form, in the way each material wears. */

type V = [number, number, number];
export type Work = 'hide' | 'fur' | 'wet' | 'stone' | 'wood' | 'horn' | 'metal' | 'lit' | 'cloth' | 'skin' | 'jute';
/** c is the middle tone. under: what it turns to on the belly side. amp: how deeply it is worked, 1 by default. */
export interface Stuff { c: THREE.Color; under?: THREE.Color; over?: THREE.Color; moss?: number; work: Work; amp: number; /** One plain hide: pores and patches held back by this much, 0..1. */ calm?: number }
export const stuff = (hex: string, work: Work, o: { under?: string; moss?: number; amp?: number } = {}): Stuff => ({ c: new THREE.Color('#' + hex), under: o.under ? new THREE.Color('#' + o.under) : undefined, moss: o.moss, work, amp: o.amp ?? 1 });

const hash = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x: number, y: number, z: number) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h), l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(l(l(hash(i, j, k), hash(i + 1, j, k), u), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
};
const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

/** Distance to a volume, and where on it: along its length, round its girth, and how thick it is there. */
interface Volume { on: number; add: boolean; k: number; m: Stuff; firm: boolean; bend: number; lo: THREE.Vector3; hi: THREE.Vector3; d(p: THREE.Vector3): number; map(p: THREE.Vector3): [number, number, number] }
interface How { /** How softly it runs into what is there. */ k?: number; /** Does not bend: stone, timber, bone. */ firm?: boolean; /** How far a neighbouring joint pulls on it. Small for fingers. */ bend?: number; /** Squeeze across this axis. */ flat?: [V, number]; cut?: boolean }

/** Skins already worked out, by name, for anyone who is drawn up more than once. A build of the game brings the Merchant's with it: see bake.ts. */
export const KEPT = new Map<string, THREE.BufferGeometry>(Object.entries(baked).map(([n, s]) => [n, unpack(s)]));
/** Cloth hung from something. u runs across it and v down it, both 0..1, in the space of the joint it hangs from. */
export interface Hang {
  at(u: number, v: number): V;
  /** Which joints carry it there, and by how much. */
  bones(u: number, v: number): [Joint, number][];
  /** How many folds across, and how deep they are by the time they reach the hem. They are nothing where it is held. */
  folds: number; deep: number; seed?: number; closed?: boolean;
  /** How far up the tears reach, as a share of the length. */ torn?: number; /** Where it is pulled in: a belt, a cuff. */ held?: number;
  nu: number; nv: number;
}

export class Clay {
  private all: Volume[] = []; private joints: Joint[] = [];
  private a = new THREE.Vector3(); private b = new THREE.Vector3();
  /** The one being worked, if any: while it is set, the ordinary shapes on a Joint go into it instead of being stuck on. */
  static hand: { cell: number; warp: number; hair: number } | null = null;
  static on(j: THREE.Object3D) { if (!Clay.hand) return null; let r = j; while (r.parent) r = r.parent; return (r.userData.clay as Clay | undefined) ?? new Clay(r as Joint, Clay.hand.cell, Clay.hand.warp); }
  constructor(readonly root: Joint, readonly cell = 0.05, private warp = 0) { root.userData.clay = this; }
  private known = new Map<Mat, Stuff>();
  /** The same material, as clay. */
  as(m: Mat, back?: Mat, belly?: Mat): Stuff {
    if (!back && !belly && this.known.has(m)) return this.known.get(m)!;
    const c = (x: Mat) => new THREE.Color(...x.c), work: Work = m.work ?? (({ 1: 'fur', 2: 'stone', 4: 'metal', 5: 'lit', 8: 'horn', 9: 'wood', 10: 'fur' } as Record<number, Work>)[m.kind] ?? 'hide'), s: Stuff = { c: c(m), work, amp: 1, moss: m.moss || undefined, over: back && c(back), under: belly && c(belly) };
    if (!back && !belly) this.known.set(m, s); return s;
  }
  /** Nothing alive is true: everything leans a little off where it was drawn. */
  bent(p: THREE.Vector3) { const w = this.warp; if (!w) return p; const { x, y, z } = p; p.x += (noise(x * 1.7 + 9, y * 1.7, z * 1.7) - 0.5) * w; p.y += (noise(x * 1.7, y * 1.7 + 5, z * 1.7) - 0.5) * w * 0.7; p.z += (noise(x * 1.7, y * 1.7, z * 1.7 + 3) - 0.5) * w; return p; }
  /** A body with its own width and height all along: [x, y, z, half width, half height]. */
  body(j: Joint, m: Stuff, spine: [number, number, number, number, number][], o: How = {}) {
    const M = this.place(j), pts = spine.map(([x, y, z]) => new THREE.Vector3(x, y, z)), c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), S = spine.length - 1, n = S * 4, P: THREE.Vector3[] = [], W: number[] = [], H: number[] = [], L = [0], X: THREE.Vector3[] = [], Y: THREE.Vector3[] = [];
    const run = pts[S].clone().sub(pts[0]), flat = Math.abs(run.x) > Math.max(Math.abs(run.y), Math.abs(run.z)) ? new THREE.Vector3(0, 0, -Math.sign(run.x)) : new THREE.Vector3(run.z < -Math.abs(run.y) ? -1 : 1, 0, 0);
    for (let i = 0; i <= n; i++) {
      const u = i / n, f = Math.min(S - 1e-6, u * S), a = Math.floor(f), t = f - a, r = (k: 3 | 4) => { const v = (q: number) => spine[Math.max(0, Math.min(S, q))][k], A = v(a - 1), B = v(a), C = v(a + 1), D = v(a + 2); return Math.max(0.006, B + 0.5 * t * (C - A + t * (2 * A - 5 * B + 4 * C - D + t * (3 * (B - C) + D - A)))); };
      const T = c.getTangent(u), side = flat.clone().addScaledVector(T, -flat.dot(T)).normalize(); X.push(side.clone().transformDirection(M)); Y.push(new THREE.Vector3().crossVectors(T, side).transformDirection(M)); P.push(c.getPoint(u).applyMatrix4(M)); W.push(r(3)); H.push(r(4)); if (i) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
    }
    // the ends stop where they were drawn, rather than swelling past it
    const max = Math.max(...W, ...H), box = new THREE.Box3().setFromPoints(P), off = new THREE.Vector3(), ba = new THREE.Vector3(), T0 = P[1].clone().sub(P[0]).normalize(), T1 = P[n].clone().sub(P[n - 1]).normalize(), best = { d: 0, i: 0, h: 0 };
    const near = (p: THREE.Vector3) => { best.d = 1e9; for (let i = 1; i <= n; i++) { ba.subVectors(P[i], P[i - 1]); off.subVectors(p, P[i - 1]); const h = Math.min(1, Math.max(0, off.dot(ba) / Math.max(1e-9, ba.lengthSq()))); off.addScaledVector(ba, -h); const w = W[i - 1] + (W[i] - W[i - 1]) * h, t = H[i - 1] + (H[i] - H[i - 1]) * h, x = off.dot(X[i]), y = off.dot(Y[i]), z2 = Math.max(0, off.lengthSq() - x * x - y * y), lo = Math.min(w, t), q = Math.sqrt((x * x) / (w * w) + (y * y) / (t * t) + z2 / (lo * lo * 0.3)), g = Math.sqrt((x * x) / (w * w * w * w) + (y * y) / (t * t * t * t) + z2 / (lo * lo * lo * lo * 0.09)), d = g < 1e-6 ? -lo : (q * (q - 1)) / g; if (d < best.d) { best.d = d; best.i = i; best.h = h; } } return best; };
    void T0; void T1;
    return this.add(j, m, o, box.min.subScalar(max), box.max.addScalar(max), (p) => near(p).d, (p) => { const { i, h } = near(p), r = (W[i] + H[i]) / 2; off.subVectors(p, P[i - 1]); return [L[i - 1] + (L[i] - L[i - 1]) * h, Math.atan2(off.dot(X[i]), off.dot(Y[i])) * r, r]; });
  }

  private add(j: Joint, m: Stuff, o: How, lo: THREE.Vector3, hi: THREE.Vector3, d: Volume['d'], map: Volume['map']) {
    let on = this.joints.indexOf(j); if (on < 0) on = this.joints.push(j) - 1;
    const k = o.k ?? 0.12; this.all.push({ on, add: !o.cut, k, m, firm: !!o.firm, bend: o.bend ?? 0.07, lo: lo.subScalar(k + 0.04), hi: hi.addScalar(k + 0.04), d, map }); return this;
  }
  private place(j: Joint) { this.root.updateMatrixWorld(true); return j.matrixWorld; }

  /** A body, limb, horn or fold: a line of [x, y, z, thickness] with the flesh swelling and thinning along it. */
  run(j: Joint, m: Stuff, pts: [number, number, number, number][], o: How = {}) {
    const M = this.place(j), c = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z).applyMatrix4(M)), false, 'centripetal'), n = Math.max(2, (pts.length - 1) * 5), P: THREE.Vector3[] = [], R: number[] = [], L: number[] = [0];
    if (pts.length === 2) { P.push(c.points[0], c.points[1]); R.push(pts[0][3], pts[1][3]); L.push(P[0].distanceTo(P[1])); }
    else for (let i = 0; i <= n; i++) { const u = (i / n) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), t = u - k, r = (q: number) => pts[Math.max(0, Math.min(pts.length - 1, q))][3], a = r(k - 1), b = r(k), d = r(k + 1), e = r(k + 2); P.push(c.getPoint(i / n)); R.push(Math.max(0.004, b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))))); if (i) L.push(L[i - 1] + P[i].distanceTo(P[i - 1])); }
    const max = Math.max(...R), box = new THREE.Box3().setFromPoints(P), fx = o.flat ? new THREE.Vector3(...o.flat[0]).transformDirection(M) : null, fk = o.flat ? 1 / o.flat[1] - 1 : 0, off = new THREE.Vector3(), ba = new THREE.Vector3(), best = { d: 0, i: 0, h: 0 };
    const near = (p: THREE.Vector3) => { best.d = 1e9; for (let i = 1; i < P.length; i++) { ba.subVectors(P[i], P[i - 1]); off.subVectors(p, P[i - 1]); const h = Math.min(1, Math.max(0, off.dot(ba) / ba.lengthSq())); off.addScaledVector(ba, -h); if (fx) off.addScaledVector(fx, off.dot(fx) * fk); const d = off.length() - (R[i - 1] + (R[i] - R[i - 1]) * h); if (d < best.d) { best.d = d; best.i = i; best.h = h; } } return best; };
    const T = P[P.length - 1].clone().sub(P[0]).normalize(), top = Math.abs(T.y) > 0.8 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), side = new THREE.Vector3().crossVectors(top, T).normalize(); top.crossVectors(T, side);
    return this.add(j, m, o, box.min.clone().subScalar(max * (fk < 0 ? 1 / (1 + fk) : 1)), box.max.clone().addScalar(max * (fk < 0 ? 1 / (1 + fk) : 1)), (p) => near(p).d, (p) => { const { i, h } = near(p), r = R[i - 1] + (R[i] - R[i - 1]) * h, s = L[i - 1] + (L[i] - L[i - 1]) * h, at = P[i - 1].clone().lerp(P[i], h), o2 = p.clone().sub(at); return [s, Math.atan2(o2.dot(side), o2.dot(top)) * r, r]; });
  }
  /** A swelling: muscle, belly, cheek, skull. */
  lump(j: Joint, m: Stuff, at: V, r: V | number, o: How & { turn?: V } = {}) {
    const [x, y, z] = typeof r === 'number' ? [r, r, r] : r, M = this.place(j).clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.turn ?? [0, 0, 0]))), new THREE.Vector3(1, 1, 1))), I = M.clone().invert(), c = new THREE.Vector3().setFromMatrixPosition(M), big = Math.max(x, y, z), q = new THREE.Vector3();
    return this.add(j, m, o, c.clone().subScalar(big), c.clone().addScalar(big), (p) => { q.copy(p).applyMatrix4(I); const a = Math.hypot(q.x / x, q.y / y, q.z / z), b = Math.hypot(q.x / (x * x), q.y / (y * y), q.z / (z * z)); return b < 1e-6 ? -Math.min(x, y, z) : (a * (a - 1)) / b; }, (p) => { q.copy(p).applyMatrix4(I); return [q.z, Math.atan2(q.x, q.y) * (x + y) * 0.5, (x + y) / 2]; });
  }
  /** A broken stone. Each face is where something split off; the corners have since worn. */
  rock(j: Joint, m: Stuff, at: V, r: V, seed: number, o: How & { turn?: V; faces?: number } = {}) {
    const M = this.place(j).clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.turn ?? [0, 0, 0]))), new THREE.Vector3(1, 1, 1))), I = M.clone().invert(), c = new THREE.Vector3().setFromMatrixPosition(M), big = Math.max(...r) * 1.1, q = new THREE.Vector3(), F: [THREE.Vector3, number][] = [];
    for (let i = 0; i < (o.faces ?? 9); i++) { const y = 1 - (2 * (i + hash(i, seed, 1) * 0.8 + 0.1)) / (o.faces ?? 9), a = i * 2.4 + hash(i, seed, 2) * 1.6, s = Math.sqrt(1 - y * y), n = new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s), e = Math.hypot(n.x * r[0], n.y * r[1], n.z * r[2]); F.push([n, e * (0.68 + hash(i, seed, 3) * 0.26)]); }
    return this.add(j, m, { k: 0.05, firm: true, ...o }, c.clone().subScalar(big), c.clone().addScalar(big), (p) => { q.copy(p).applyMatrix4(I); const l = Math.hypot(q.x / r[0], q.y / r[1], q.z / r[2]); let d = (l - 1) * Math.min(...r); for (const [n, h] of F) d = -smin(-d, -(q.dot(n) - h), 0.07); return d; }, (p) => { q.copy(p).applyMatrix4(I); return [q.y, q.x + q.z * 0.7, r[0]]; });
  }
  /** Something turned or dressed: rings of [height, half width, front, back] on an upright axis, with worn flats. */
  lathe(j: Joint, m: Stuff, rings: [number, number, number, number][], at: THREE.Matrix4, sides: number, rough: number, o: How = {}) {
    const M = this.place(j).clone().multiply(at), I = M.clone().invert(), q = new THREE.Vector3(), box = new THREE.Box3(), y0 = rings[0][0], y1 = rings[rings.length - 1][0], s0 = rings.length + y1 * 7; for (const [y, w, f, b] of rings) for (const x of [-w, w]) for (const z of [f, b]) box.expandByPoint(q.set(x, y, z).applyMatrix4(M).clone());
    const pad = (sides < 12 ? 0.35 : 0) + rough * 0.4;
    return this.add(j, m, o, box.min.subScalar(0.1), box.max.addScalar(0.1), (p) => { q.copy(p).applyMatrix4(I); const y = Math.min(y1, Math.max(y0, q.y)); let i = 1; while (i < rings.length - 1 && rings[i][0] < y) i++; const A = rings[i - 1], B = rings[i], t = (y - A[0]) / Math.max(1e-6, B[0] - A[0]), w = A[1] + (B[1] - A[1]) * t, f = A[2] + (B[2] - A[2]) * t, b = A[3] + (B[3] - A[3]) * t, z = (f + b) / 2, r = (f - b) / 2, X = q.x / w, Z = (q.z - z) / r, L = Math.hypot(X, Z); let e = L; if (pad) { const a = (Math.atan2(X, Z) / 6.2832) * sides, c = Math.floor(a + 0.5); e = L * (1 - pad * 0.16 * (Math.cos(((a - c) * 6.2832) / sides) < 0.96 ? -0.5 : 0.3)) * (1 + (hash(c, i, s0) - 0.5) * rough); } const d = (e - 1) * Math.min(w, r), v = Math.max(y0 - q.y, q.y - y1); return Math.hypot(Math.max(d, 0), Math.max(v + 0.03, 0)) + Math.min(Math.max(d, v + 0.03), 0) - 0.03; }, (p) => { q.copy(p).applyMatrix4(I); const r = rings[0][1]; return [q.y, Math.atan2(q.x, q.z) * r, r]; });
  }
  /** Sawn timber from a to b, w by h, bowed, and snapped off ragged at the far end. */
  beam(j: Joint, m: Stuff, a: V, b: V, w: number, h: number, o: How & { snap?: number; roll?: number; seed?: number } = {}) {
    const M = this.place(j), A = new THREE.Vector3(...a).applyMatrix4(M), B = new THREE.Vector3(...b).applyMatrix4(M), t = B.clone().sub(A), len = t.length(); t.normalize(); const x = new THREE.Vector3().crossVectors(Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), t).normalize().applyAxisAngle(t, o.roll ?? 0), y = new THREE.Vector3().crossVectors(t, x), q = new THREE.Vector3(), s = o.seed ?? 1, big = Math.hypot(w, h);
    const loc = (p: THREE.Vector3): V => { q.subVectors(p, A); const z = q.dot(t), bow = Math.sin((z / len) * 3.1) * 0.03 * len; return [q.dot(x) - bow, q.dot(y) + bow * 0.5, z]; };
    return this.add(j, m, { k: 0.045, firm: true, ...o }, A.clone().min(B).subScalar(big), A.clone().max(B).addScalar(big), (p) => { const [X, Y, Z] = loc(p), rag = (o.snap ?? 0) * (hash(Math.floor((X / w) * 2.5), Math.floor((Y / h) * 2.5), s) * 0.8 + (X / w) * 0.3), worn = 0.88 + noise(Z * 3, X * 2, s * 7) * 0.24, dx = Math.abs(X) - w * worn + 0.02, dy = Math.abs(Y) - h * worn + 0.02, dz = Math.max(-Z, Z - len + rag); return Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0) - 0.02; }, (p) => { const [X, Y, Z] = loc(p); return [Z, Math.abs(Y / h) > Math.abs(X / w) ? X : Y + 3, w]; });
  }

  /** Sheet metal cut to an outline of [z, y], lying in the plane of x, `half` thick either side. Corners stay corners; as a cut it takes out a bite. */
  plate(j: Joint, m: Stuff, outline: [number, number][], half: number, o: How = {}) {
    const M = this.place(j).clone(), I = M.clone().invert(), box = new THREE.Box3(), q = new THREE.Vector3(), n = outline.length; for (const [z, y] of outline) for (const x of [-half, half]) box.expandByPoint(q.set(x, y, z).applyMatrix4(M));
    return this.add(j, m, { k: 0.003, firm: true, ...o }, box.min.clone(), box.max.clone(), (p) => {
      q.copy(p).applyMatrix4(I); let d = 1e9, inside = false;
      for (let i = 0, l = n - 1; i < n; l = i++) { const [az, ay] = outline[i], [bz, by] = outline[l], ez = bz - az, ey = by - ay, wz = q.z - az, wy = q.y - ay, t = Math.min(1, Math.max(0, (wz * ez + wy * ey) / (ez * ez + ey * ey))); d = Math.min(d, Math.hypot(wz - ez * t, wy - ey * t)); if (ay > q.y !== by > q.y && q.z < az + (ez * (q.y - ay)) / ey) inside = !inside; }
      const a = inside ? -d : d, b = Math.abs(q.x) - half; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0);
    }, (p) => { q.copy(p).applyMatrix4(I); return [q.z, q.y, half]; });
  }

  private field(p: THREE.Vector3) { let d = 1e3; for (const v of this.all) { if (p.x < v.lo.x || p.y < v.lo.y || p.z < v.lo.z || p.x > v.hi.x || p.y > v.hi.y || p.z > v.hi.z) continue; const e = v.d(p); d = v.add ? smin(d, e, v.k) : -smin(-d, e, v.k); } return d; }

  /** How each material is worked: height above the plain form, and how light or dark that leaves it. */
  private worked(m: Stuff, [s, q, r]: [number, number, number], p: THREE.Vector3, n: THREE.Vector3): [number, number] {
    const A = m.amp;
    switch (m.work) {
      case 'fur': {
        // locks, each lying over the one behind, broad where the body is broad
        let h = 0, c = 0; const wide = 0.13 + Math.min(0.13, r * 0.14), long = wide * 2.1;
        for (const o of [0, 1]) { const col = q / wide + o * 0.5, ci = Math.floor(col), x = col - ci - 0.5, row = s / long + hash(ci, o, 3) * 4 + noise(p.x * 3, p.y * 3, p.z * 3) * 0.5, ri = Math.floor(row), f = 1 - (row - ri), id = hash(ci, ri, o), tip = (1 - f) * 1.2 + Math.abs(x) * 0.9, k = f ** 0.7 * step(0.72, 0.2, tip * 0.5 + Math.abs(x) * f); if (k > h) { h = k; c = id; } }
        const hair = noise(q * 30, s * 2.2, 4) - 0.5; return [h * 0.06 * A * Math.min(1, r * 2.4) + hair * 0.022, h * 0.42 - 0.26 + (c - 0.5) * 0.4 + hair * 0.6];
      }
      case 'stone': {
        // bedding planes that step, and a few cracks that go somewhere
        const l = (s + noise(p.x * 1.6, p.y, p.z * 1.6) * 0.3) * 5.5, f = l - Math.floor(l), id = hash(Math.floor(l), 1, 2), crack = Math.abs(noise(p.x * 2.6, p.y * 2.6, p.z * 2.6) - 0.5), chip = noise(p.x * 7, p.y * 7, p.z * 7); const deep = step(0.035, 0, crack);
        return [((id - 0.5) * 0.05 - step(0.8, 1, f) * 0.03 - deep * 0.045 + (chip - 0.5) * 0.022) * A, (id - 0.5) * 0.35 - step(0.75, 1, f) * 0.3 - deep * 0.6 + (chip - 0.5) * 0.3];
      }
      case 'wood': { const g = noise(q * 22, s * 1.6, 3) * 0.6 + noise(q * 48, s * 3, 7) * 0.4, split = step(0.09, 0, Math.abs(noise(q * 9, s * 0.8, 11) - 0.5)); return [((g - 0.5) * 0.03 - split * 0.035) * A, (g - 0.5) * 0.9 - split * 0.6]; }
      case 'horn': { const ring = Math.sin(s * 46 + noise(q * 8, s * 4, 1) * 3) * step(0.45, 0, s), g = noise(q * 30, s * 2.4, 5); return [(ring * 0.006 + (g - 0.5) * 0.008) * A, ring * 0.12 + (g - 0.5) * 0.4 + step(0, 0.7, s) * 0.3]; }
      case 'metal': { if (!A) return [0, 0]; /* polished: one clean tone */ const g = noise(p.x * 6, p.y * 6, p.z * 6); return [(g - 0.5) * 0.012 * A, (g - 0.5) * 0.6]; }
      case 'lit': return [0, 0.6];
      // young and tight: only the broadest change of tone
      case 'skin': return [0, (noise(p.x * 1.7, p.y * 1.7, p.z * 1.7) - 0.5) * 0.3 + n.y * 0.08];
      default: {
        // skin: slack folds across the limb, pores where it is thick
        const w = noise(p.x * 1.7, p.y * 1.7, p.z * 1.7), loud = 1 - (m.calm ?? 0), fold = Math.sin(s * 26 + noise(q * 4, s * 2, 9) * 5) * step(0.35, 0.75, noise(p.x * 2.3 + 5, p.y * 2.3, p.z * 2.3)), pore = noise(p.x * 9, p.y * 9, p.z * 9);
        return [(fold * 0.013 + (pore - 0.5) * 0.02) * A, (w - 0.5) * 0.5 * loud + fold * 0.16 * loud + (pore - 0.5) * 0.35 * loud + n.y * 0.08];
      }
    }
  }

  private sheets: { j: Joint; m: Stuff; h: Hang }[] = [];
  /** A thin sheet that hangs, instead of a thickness laid on. Folds start one by one below where it is held, drift, and deepen on the way down. */
  cloth(j: Joint, m: Stuff, h: Hang) {
    this.sheets.push({ j, m, h });
    // its joints are put on the list now, always in the same order, so that a second body can wear a sheet already made for the first
    for (let v = 0; v <= 6; v++) for (let u = 0; u <= 12; u++) for (const [b] of h.bones(u / 12, v / 6)) if (!this.joints.includes(b)) this.joints.push(b);
    return this;
  }
  private *hang({ j, m, h }: { j: Joint; m: Stuff; h: Hang }) {
    const M = this.place(j).clone(), { nu, nv } = h, S = (h.seed ?? 1) * 13.7, row = nu + 1, pos: number[] = [], col: number[] = [], kind: number[] = [], si: number[] = [], sw: number[] = [], tri: number[] = [], base: THREE.Vector3[] = [], hem: number[] = [];
    const round = (u: number, k: number) => { if (!h.closed) return noise(u * k, S, 0.5); const q = u * 6.28318, w = k / 6.28318; return noise(Math.cos(q) * w + 20, Math.sin(q) * w + 20, S); };
    for (let i = 0; i <= nu; i++) { const u = i / nu; hem.push(1 - (h.torn ?? 0) * Math.max(0, round(u, h.folds * 1.7) * 1.5 - 0.35 + (hash(i % nu, S, 1) - 0.5) * 0.3)); }
    for (let k = 0; k <= nv; k++) { for (let i = 0; i <= nu; i++) base.push(new THREE.Vector3(...h.at(i / nu, (k / nv) * hem[i])).applyMatrix4(M)); yield; }
    const mid = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), p = new THREE.Vector3(); let out = 0; const N: THREE.Vector3[] = [];
    for (let k = 0; k <= nv; k++) {
      mid.set(0, 0, 0); for (let i = 0; i < nu; i++) mid.addScaledVector(base[k * row + i], 1 / nu);
      for (let i = 0; i <= nu; i++) { const L = h.closed && i === 0 ? nu - 1 : Math.max(0, i - 1), R = h.closed && i === nu ? 1 : Math.min(nu, i + 1); a.subVectors(base[k * row + R], base[k * row + L]); b.subVectors(base[Math.min(nv, k + 1) * row + i], base[Math.max(0, k - 1) * row + i]); n.crossVectors(b, a); if (n.lengthSq() < 1e-12) n.set(0, 1, 0); n.normalize(); N.push(n.clone()); out += n.dot(p.subVectors(base[k * row + i], mid)); }
    }
    const flip = out < 0;
    for (let k = 0; k <= nv; k++) { if (k % 2 === 0) yield; for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = (k / nv) * hem[i], at = k * row + i; n.copy(N[at]); if (flip) n.negate();
      // rounded ridges with tight valleys between, each beginning at its own height and running into its neighbours
      const drift = (round(u, h.folds * 0.6) - 0.5) * 1.6 + (noise(u * 3 * (h.closed ? 0 : 1), v * 2.2, S + 4) - 0.5) * 0.9, f = u * h.folds + drift * (0.3 + v * 0.7) * (h.closed ? Math.min(1, u * 8, (1 - u) * 8) : 1), id = ((Math.floor(f) % h.folds) + h.folds) % h.folds, from = hash(id, S, 2) * 0.38, grow = step(from * 0.7, from + 0.5, v), ridge = Math.abs(Math.sin(f * Math.PI)), fine = Math.abs(Math.sin(f * Math.PI * 2.0 + v * 2 + id)), pull = h.held === undefined ? 1 : step(0, 0.16, Math.abs(v - h.held)) * 0.75 + 0.25, deep = h.deep * grow * (0.65 + hash(id, S, 3) * 0.7) * pull;
      p.copy(base[at]).addScaledVector(n, ridge * deep - deep * 0.5 + fine * h.deep * 0.13 * v); this.bent(p); pos.push(p.x, p.y, p.z);
      const wear = noise(base[at].x * 3, base[at].y * 3, base[at].z * 3), edge = step(0.94, 1, k / nv), tone = 0.42 + (ridge - 0.55) * 0.62 * (0.25 + grow * 0.75) + (fine - 0.6) * 0.09 + (wear - 0.5) * 0.26 + n.y * 0.1 - step(0.75, 1, v) * 0.16 + edge * 0.16;
      const under = m.under ? step(0.55, 1, v + (wear - 0.5) * 0.5) : 0; for (const c of ['r', 'g', 'b'] as const) col.push(m.c[c] + ((m.under?.[c] ?? 0) - m.c[c]) * under); kind.push(17, Math.max(0, Math.min(1, tone)));
      const w = h.bones(u, v).filter((x) => x[1] > 0.01).sort((x, y) => y[1] - x[1]).slice(0, 4), sum = w.reduce((x, y) => x + y[1], 0); for (let q = 0; q < 4; q++) { const e = w[q]; if (e) { let on = this.joints.indexOf(e[0]); if (on < 0) on = this.joints.push(e[0]) - 1; si.push(on); sw.push(e[1] / sum); } else { si.push(0); sw.push(0); } }
      if (k < nv && i < nu) { const c = at + row; tri.push(...(flip ? [at, at + 1, c, at + 1, c + 1, c] : [at, c, at + 1, at + 1, c, c + 1])); }
    } }
    return { pos, col, kind, si, sw, tri, row, rows: nv + 1, closed: !!h.closed };
  }

  private made: THREE.BufferGeometry | null = null; private job: Generator<void, THREE.BufferGeometry> | null = null;
  /** Do a little of the work, for `ms` at most, so a foe two rooms off can be made ready without anyone noticing. True once done. */
  ahead(ms: number) { if (this.made) return true; this.job ??= this.shape(); const end = performance.now() + ms; do { const r = this.job.next(); if (r.done) { this.made = r.value; return true; } } while (performance.now() < end); return false; }
  /** Anything stuck on has to lean with the body it is stuck to. */
  carry(j: Joint) { if (!this.warp) return; j.updateWorldMatrix(true, false); const I = j.matrixWorld.clone().invert(), p = new THREE.Vector3(); for (const g of j.parts) { const c = g.boundingSphere ?? (g.computeBoundingSphere(), g.boundingSphere!), a = c.center.clone().applyMatrix4(j.matrixWorld), d = this.bent(p.copy(a)).sub(a).add(new THREE.Vector3().setFromMatrixPosition(j.matrixWorld)).applyMatrix4(I); g.translate(d.x, d.y, d.z); } }
  get empty() { return !this.all.some((v) => v.add); }
  build(material: THREE.Material, same?: string) {
    if (same) this.made ??= KEPT.get(same) ?? null;
    this.ahead(1e9); if (same) KEPT.set(same, this.made!); this.root.updateMatrixWorld(true); const mesh = new THREE.SkinnedMesh(this.made!, material); mesh.frustumCulled = false; this.root.add(mesh); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(this.joints as unknown as THREE.Bone[])); return mesh;
  }
  private *shape(): Generator<void, THREE.BufferGeometry> {
    const { cell: C, all } = this, box = new THREE.Box3(); for (const v of all) if (v.add) box.expandByPoint(v.lo).expandByPoint(v.hi);
    const o = box.min, nx = Math.ceil((box.max.x - o.x) / C) + 1, ny = Math.ceil((box.max.y - o.y) / C) + 1, nz = Math.ceil((box.max.z - o.z) / C) + 1, D = new Float32Array(nx * ny * nz).fill(1e3), id = (x: number, y: number, z: number) => x + nx * (y + ny * z), p = new THREE.Vector3();
    // a rough look first, four cells at a time, so that only what is near the surface is worked out in full
    const B = 4, reach = C * B * 1.75;
    for (let z0 = 0; z0 < nz; z0 += B) { for (let y0 = 0; y0 < ny; y0 += B) { yield; for (let x0 = 0; x0 < nx; x0 += B) {
      p.set(o.x + (x0 + 1.5) * C, o.y + (y0 + 1.5) * C, o.z + (z0 + 1.5) * C); const some: Volume[] = []; for (const v of all) if (p.x > v.lo.x - reach && p.y > v.lo.y - reach && p.z > v.lo.z - reach && p.x < v.hi.x + reach && p.y < v.hi.y + reach && p.z < v.hi.z + reach) some.push(v); if (!some.length) continue;
      let m = 1e3; const keep: Volume[] = []; for (const v of some) { const e = v.d(p); m = v.add ? smin(m, e, v.k) : -smin(-m, e, v.k); if (e < reach + v.k + C * 6) keep.push(v); }
      const far = Math.abs(m) > reach * 1.7, x1 = Math.min(nx, x0 + B), y1 = Math.min(ny, y0 + B), z1 = Math.min(nz, z0 + B);
      for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { let d = m; if (!far) { d = 1e3; p.set(o.x + x * C, o.y + y * C, o.z + z * C); for (const v of keep) { const e = v.d(p); d = v.add ? smin(d, e, v.k) : -smin(-d, e, v.k); } } D[id(x, y, z)] = d; }
    } } }
    yield;
    /** The distance anywhere, from the grid. */
    const at = (q: THREE.Vector3) => { const X = Math.min(nx - 1.001, Math.max(0, (q.x - o.x) / C)), Y = Math.min(ny - 1.001, Math.max(0, (q.y - o.y) / C)), Z = Math.min(nz - 1.001, Math.max(0, (q.z - o.z) / C)), i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z), f = X - i, g = Y - j, h = Z - k, n = id(i, j, k), xy = nx * ny, l = (a: number, b: number, t: number) => a + (b - a) * t; return l(l(l(D[n], D[n + 1], f), l(D[n + nx], D[n + nx + 1], f), g), l(l(D[n + xy], D[n + xy + 1], f), l(D[n + xy + nx], D[n + xy + nx + 1], f), g), h); };
    // one point in every cell the surface passes through, joined up across every edge it crosses
    const own = new Int32Array(nx * ny * nz).fill(-1), pos: number[] = [], tri: number[] = [];
    for (let z = 0; z < nz - 1; z++, yield) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
      let sx = 0, sy = 0, sz = 0, n = 0; const g = (a: number, b: number, c: number) => D[id(x + a, y + b, z + c)];
      const edge = (a: number, b: number, c: number, d: number, e: number, f: number) => { const u = g(a, b, c), v = g(d, e, f); if (u < 0 === v < 0) return; const t = u / (u - v); sx += a + (d - a) * t; sy += b + (e - b) * t; sz += c + (f - c) * t; n++; };
      const any = g(0, 0, 0) < 0; let same = true; for (let k = 1; k < 8 && same; k++) same = g(k & 1, (k >> 1) & 1, k >> 2) < 0 === any; if (same) continue;
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { edge(0, a, b, 1, a, b); edge(a, 0, b, a, 1, b); edge(a, b, 0, a, b, 1); }
      own[id(x, y, z)] = pos.length / 3; pos.push(o.x + (x + sx / n) * C, o.y + (y + sy / n) * C, o.z + (z + sz / n) * C);
    }
    const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; tri.push(...(flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); };
    for (let z = 1; z < nz - 1; z++, yield) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
      const i = id(x, y, z), a = D[i] < 0; if (a !== D[i + 1] < 0) quad(own[id(x, y - 1, z - 1)], own[id(x, y, z - 1)], own[id(x, y - 1, z)], own[i], !a); if (a !== D[i + nx] < 0) quad(own[id(x - 1, y, z - 1)], own[id(x - 1, y, z)], own[id(x, y, z - 1)], own[i], !a); if (a !== D[i + nx * ny] < 0) quad(own[id(x - 1, y - 1, z)], own[id(x, y - 1, z)], own[id(x - 1, y, z)], own[i], !a);
    }
    const N = pos.length / 3, col = new Float32Array(N * 3), kind = new Float32Array(N * 2), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), n = new THREE.Vector3(), q = new THREE.Vector3(), c = new THREE.Color(), H = C * 0.9, WORK: Record<Work, number> = { hide: 11, fur: 12, wet: 15, stone: 13, wood: 14, horn: 11, metal: 16, lit: 5, cloth: 17, skin: 18, jute: 19 };
    for (let i = 0; i < N; i++) {
      if (i % 50 === 0) yield; p.fromArray(pos, i * 3);
      n.set(at(q.copy(p).setX(p.x + H)) - at(q.copy(p).setX(p.x - H)), at(q.copy(p).setY(p.y + H)) - at(q.copy(p).setY(p.y - H)), at(q.copy(p).setZ(p.z + H)) - at(q.copy(p).setZ(p.z - H))); if (n.lengthSq() < 1e-9) n.set(0, 1, 0); n.normalize();
      // whose surface is this, and which bones carry it
      let first: Volume | null = null, best = 1e9; const near: [Volume, number][] = []; for (const v of all) { if (!v.add || p.x < v.lo.x || p.y < v.lo.y || p.z < v.lo.z || p.x > v.hi.x || p.y > v.hi.y || p.z > v.hi.z) continue; const e = v.d(p); near.push([v, e]); if (e < best) { best = e; first = v; } }
      if (!first) continue; const m = first.m, map = first.map(p), [h, tone] = this.worked(m, map, p, n);
      const bones = new Map<number, number>(); if (first.firm) bones.set(first.on, 1); else for (const [v, e] of near) if (!v.firm) { const w = Math.exp(-(e - best) / first.bend); if (w > 0.02) bones.set(v.on, Math.max(bones.get(v.on) ?? 0, w)); }
      for (const [b, w] of [...bones]) { const share = this.joints[b].userData.spread as ((p: THREE.Vector3) => [Joint, number][]) | undefined; if (!share) continue; bones.delete(b); for (const [j, k] of first.firm ? share(first.lo.clone().add(first.hi).multiplyScalar(0.5)).sort((x, y) => y[1] - x[1]).slice(0, 1).map(([x]) => [x, 1] as [Joint, number]) : share(p)) { if (k < 0.01) continue; let on = this.joints.indexOf(j); if (on < 0) on = this.joints.push(j) - 1; bones.set(on, (bones.get(on) ?? 0) + w * k); } }
      const list = [...bones].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = list.reduce((a, b) => a + b[1], 0); list.forEach(([b, w], k) => { si[i * 4 + k] = b; sw[i * 4 + k] = w / sum; });
      // light gathers on worn edges and leaves the places nothing touches
      let open = 0; for (const e of [2, 4.5, 8]) open += Math.min(1, Math.max(0, at(q.copy(p).addScaledVector(n, e * C)) / (e * C))); open /= 3;
      const bulge = (at(q.copy(p).setX(p.x + 2 * C)) + at(q.copy(p).setX(p.x - 2 * C)) + at(q.copy(p).setY(p.y + 2 * C)) + at(q.copy(p).setY(p.y - 2 * C)) + at(q.copy(p).setZ(p.z + 2 * C)) + at(q.copy(p).setZ(p.z - 2 * C))) / (12 * C);
      let tint = m.c; if (m.under) tint = c.copy(m.c).lerp(m.under, step(0.1, -0.65, n.y + (noise(p.x * 4, p.y * 4, p.z * 4) - 0.5) * 0.7 * (1 - (m.calm ?? 0)))); let r = tint.r, g = tint.g, b = tint.b, w = WORK[m.work];
      if (m.over) { const q = c.setRGB(r, g, b).lerp(m.over, step(0.1, 0.7, n.y + (noise(p.x * 5, p.y * 5, p.z * 5) - 0.5) * 0.8 * (1 - (m.calm ?? 0)))); r = q.r; g = q.g; b = q.b; }
      if (m.moss && n.y + (noise(p.x * 3.4, p.y * 3.4, p.z * 3.4) - 0.5) * 1.3 > 1.1 - m.moss) { r = 0.075; g = 0.105; b = 0.026; w = 12; p.addScaledVector(n, 0.02); }
      p.addScaledVector(n, h); this.bent(p); p.toArray(pos, i * 3); col.set([r, g, b], i * 3); kind.set([w, m.work === 'lit' ? 0 : Math.max(0, Math.min(1, 0.04 + open * 0.52 + tone * 0.42 + Math.max(-0.2, Math.min(0.26, bulge * 0.5))))], i * 2);
    }
    const hung: { pos: number[]; col: number[]; kind: number[]; si: number[]; sw: number[]; tri: number[]; row: number; rows: number; closed: boolean }[] = []; for (const s of this.sheets) hung.push(yield* this.hang(s));
    const all4 = <T extends Float32Array | Uint16Array>(own: T, key: 'col' | 'kind' | 'si' | 'sw') => { const o = new (own.constructor as new (n: number) => T)(own.length + hung.reduce((a, h) => a + h[key].length, 0)); o.set(own); let i = own.length; for (const h of hung) { o.set(h[key], i); i += h[key].length; } return o; };
    const seams: [number, number][] = []; for (const h of hung) { const z = pos.length / 3; for (const x of h.pos) pos.push(x); for (const x of h.tri) tri.push(x + z); if (h.closed) for (let k = 0; k < h.rows; k++) seams.push([z + k * h.row, z + (k + 1) * h.row - 1]); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.BufferAttribute(all4(col, 'col'), 3)); G.setAttribute('kind', new THREE.BufferAttribute(all4(kind, 'kind'), 2)); G.setAttribute('skinIndex', new THREE.BufferAttribute(all4(si, 'si'), 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(all4(sw, 'sw'), 4)); G.setIndex(tri); G.computeVertexNormals();
    const nn = G.attributes.normal; for (const [a, b] of seams) { n.set(nn.getX(a) + nn.getX(b), nn.getY(a) + nn.getY(b), nn.getZ(a) + nn.getZ(b)).normalize(); nn.setXYZ(a, n.x, n.y, n.z); nn.setXYZ(b, n.x, n.y, n.z); } return G;
  }
  /** Matted locks hanging off a body, given the line it was run along. They break the outline, which bare volumes never do. */
  mane(j: Joint, m: Stuff[], line: [number, number, number, number][], o: { n: number; len: number; r: number; u?: [number, number]; q?: [number, number]; droop?: number; lift?: number; flow?: number; seed?: number; k?: number }) {
    const c = new THREE.CatmullRomCurve3(line.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal'), [u0, u1] = o.u ?? [0, 1], [q0, q1] = o.q ?? [-3, 3], s = o.seed ?? 1;
    for (let i = 0; i < o.n; i++) {
      const u = u0 + ((u1 - u0) * (i + hash(i, s, 1))) / o.n, q = q0 + (q1 - q0) * ((i * 0.618 + hash(i, s, 2) * 0.35) % 1), f = u * (line.length - 1), a = Math.min(line.length - 2, Math.floor(f)), R = line[a][3] + (line[a + 1][3] - line[a][3]) * (f - a), t = c.getTangent(u), side = new THREE.Vector3(1, 0, 0).addScaledVector(t, -t.x).normalize(), n = new THREE.Vector3().crossVectors(t, side).multiplyScalar(Math.cos(q)).addScaledVector(side, Math.sin(q));
      const l = o.len * (0.6 + hash(i, s, 3) * 0.8), r = o.r * (0.7 + hash(i, s, 4) * 0.6), p = c.getPoint(u).addScaledVector(n, R - r * 0.35), d = t.multiplyScalar(o.flow ?? -1).addScaledVector(n, o.lift ?? 0.3).addScaledVector(side, (hash(i, s, 5) - 0.5) * 0.7); d.y -= (o.droop ?? 0.5) * 0.6; d.normalize(); const b = p.clone().addScaledVector(d, l * 0.5), e = b.clone().addScaledVector(d, l * 0.5); e.y -= (o.droop ?? 0.5) * l * 0.35;
      this.run(j, m[Math.floor(hash(i, s, 6) * m.length)], [[p.x, p.y, p.z, r], [b.x, b.y, b.z, r * 0.72], [e.x, e.y, e.z, 0.012]], { k: o.k ?? r * 0.9 });
    } return this;
  }
  /** Where a line from outside first meets the surface: for setting small things into it. */
  meet(from: V, to: V): V { const a = this.a.set(...from), b = this.b.set(...to).clone(), d = b.sub(a), p = new THREE.Vector3(); for (let i = 0; i <= 200; i++) { p.copy(a).addScaledVector(d, i / 200); if (this.field(p) < 0) break; } return p.toArray() as V; }
}
