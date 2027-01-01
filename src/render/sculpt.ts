import * as THREE from 'three';
import { Clay } from './clay';
import type { Joint, Mat } from './rig';

/* How foes get bodies instead of balls: one skin drawn over a curved spine, with hair, plates and spikes set into it. */

type V = [number, number, number];
/** Anything repeatable will do; foes should look the same every time. */
export const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const v3 = (a: V) => new THREE.Vector3(...a);

export interface Spot { p: THREE.Vector3; n: THREE.Vector3; t: THREE.Vector3 }
/** u runs along the body 0..1; q goes round it, 0 on top, positive towards +x. */
export type Skin = (u: number, q: number) => Spot;

interface Look {
  /** Colour along the top and underneath, blended over the skin by how far it faces that way. */
  back?: Mat; belly?: Mat;
  /** Lumps: how deep, and how many to a unit. */
  lump?: number; pitch?: number;
  /** Folds or rings across the body: how deep, and how many in all. */
  fold?: number; folds?: number;
  round?: number; along?: number;
}

/** A skin over a spine of [x, y, z, half width, half height]. */
export function flesh(j: Joint, m: Mat, spine: [number, number, number, number, number][], o: Look = {}): Skin {
  const curve = new THREE.CatmullRomCurve3(spine.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal'), N = spine.length - 1;
  const R = o.round ?? 16, A = o.along ?? N * 5, lump = o.lump ?? 0, pitch = o.pitch ?? 6;
  const size = (u: number, k: 3 | 4) => { const f = Math.min(N - 1e-6, Math.max(0, u * N)), i = Math.floor(f), t = f - i, s = (n: number) => spine[Math.max(0, Math.min(N, n))][k], a = s(i - 1), b = s(i), c = s(i + 1), d = s(i + 2); return Math.max(0.002, b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))); };
  const noise = (p: THREE.Vector3) => Math.sin(p.x * pitch * 1.9 + p.z * pitch * 1.1 + 1.3) * Math.sin(p.y * pitch * 1.7 + p.x * pitch * 0.6) + 0.6 * Math.sin(p.z * pitch * 2.7 - p.y * pitch * 2.1 + 0.7);
  // which way is sideways, settled once for the whole length so the skin never twists
  const run = curve.getPoint(1).sub(curve.getPoint(0)), flat = Math.abs(run.x) > Math.max(Math.abs(run.y), Math.abs(run.z)) ? new THREE.Vector3(0, 0, -Math.sign(run.x)) : new THREE.Vector3(run.z < -Math.abs(run.y) ? -1 : 1, 0, 0);
  // a whole ring is asked for at a time, so the last one is remembered
  const ring = (u: number) => { const t = curve.getTangent(u), side = flat.clone().addScaledVector(t, -flat.dot(t)).normalize(); return { u, c: curve.getPoint(u), t, side, top: new THREE.Vector3().crossVectors(t, side), w: size(u, 3), h: size(u, 4) }; };
  let last: ReturnType<typeof ring> | null = null;
  const at: Skin = (u, q) => {
    u = Math.min(1, Math.max(0, u)); if (last?.u !== u) last = ring(u); const { side, top, w, h } = last, c = last.c.clone(), t = last.t.clone(), n = side.clone().multiplyScalar(Math.sin(q) / w).addScaledVector(top, Math.cos(q) / h).normalize(), p = c.addScaledVector(side, Math.sin(q) * w).addScaledVector(top, Math.cos(q) * h);
    p.addScaledVector(n, noise(p) * lump + (o.fold ? o.fold * (Math.sqrt(Math.abs(Math.sin(u * (o.folds ?? 6) * Math.PI))) - 1) : 0));
    return { p, n, t };
  };
  const clay = Clay.on(j), least = Math.min(...spine.map((q) => Math.max(q[3], q[4]))); if (clay && m.kind !== 5) { const big = Math.max(...spine.map((q) => Math.min(q[3], q[4]))); if (big > clay.cell) { clay.body(j, clay.as(m, o.back, o.belly), spine, { k: Math.min(0.2, Math.max(0.03, least * 0.7)) }); return at; } }
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= A; i++) for (let k = 0; k <= R; k++) pos.push(...at(i / A, (k / R) * Math.PI * 2).p.toArray());
  const row = R + 1; for (let i = 0; i < A; i++) for (let k = 0; k < R; k++) { const a = i * row + k; idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1); }
  for (const [i, flip] of [[0, 0], [A, 1]]) { const c = pos.length / 3; pos.push(...curve.getPoint(i / A).toArray()); for (let k = 0; k < R; k++) { const a = i * row + k; idx.push(...(flip ? [c, a + 1, a] : [c, a, a + 1])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // the seam would show as a crease
  const nn = g.attributes.normal; for (let i = 0; i <= A; i++) { const a = i * row, b = a + R, x = nn.getX(a) + nn.getX(b), y = nn.getY(a) + nn.getY(b), z = nn.getZ(a) + nn.getZ(b), l = Math.hypot(x, y, z) || 1; nn.setXYZ(a, x / l, y / l, z / l); nn.setXYZ(b, x / l, y / l, z / l); }
  tint(g, m, o); j.put(g, m);
  return at;
}

/** Colour a shape by which way it faces. */
function tint(g: THREE.BufferGeometry, m: Mat, o: Pick<Look, 'back' | 'belly'>) {
  const n = g.attributes.normal, p = g.attributes.position, c = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) {
    const y = n.getY(i) + Math.sin(p.getZ(i) * 13 + p.getX(i) * 7) * 0.16, a = o.back ? THREE.MathUtils.smoothstep(y, 0.15, 0.6) : 0, b = o.belly ? THREE.MathUtils.smoothstep(-y, 0.15, 0.6) : 0;
    for (let k = 0; k < 3; k++) c[i * 3 + k] = m.c[k] * (1 - a - b) + (o.back?.c[k] ?? 0) * a + (o.belly?.c[k] ?? 0) * b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
}

interface Coat { n: number; len: number; w: number; m: Mat[]; u?: [number, number]; q?: [number, number]; lift?: number; droop?: number; flow?: number; seed?: number; clump?: number }
/** Tufts of hair, feathers or weed lying along a skin, dark at the root and pale at the tip. */
export function coat(j: Joint, skin: Skin, o: Coat) {
  const clay = Clay.on(j);
  if (clay) {
    // fewer, heavier locks, that swell out of the hide and come to a point
    const [u0, u1] = o.u ?? [0.02, 0.98], [q0, q1] = o.q ?? [-Math.PI, Math.PI], n = Math.round(o.n * Clay.hand!.hair), s0 = (o.seed ?? 0) * 997;
    for (let i = 0; i < n; i++) { const r = (k: number) => rnd(i * 7 + k + s0), { p, n: N, t } = skin(u0 + (u1 - u0) * ((i + r(1)) / n), q0 + (q1 - q0) * ((i * 0.618 + r(2) * 0.4) % 1)), l = o.len * (0.9 + r(4) * 0.8), w = Math.max(clay.cell * 1.15, o.w * (0.5 + r(7) * 0.35)), side = new THREE.Vector3().crossVectors(N, t).normalize(), d = t.clone().multiplyScalar(o.flow ?? -1).addScaledVector(N, (o.lift ?? 0.35) * (0.6 + r(5))).addScaledVector(side, (r(6) - 0.5) * 0.8).normalize(), a = p.clone().addScaledVector(N, -w * 0.4), b = a.clone().addScaledVector(d, l * 0.5), c = a.clone().addScaledVector(d, l); b.y -= (o.droop ?? 0) * l * 0.25; c.y -= (o.droop ?? 0) * l; clay.run(j, clay.as(o.m[Math.floor(r(3) * o.m.length)]), [[a.x, a.y, a.z, w], [b.x, b.y, b.z, w * 0.72], [c.x, c.y, c.z, clay.cell * 0.3]], { k: w * 0.8 }); }
    return;
  }
  const [u0, u1] = o.u ?? [0.02, 0.98], [q0, q1] = o.q ?? [-Math.PI, Math.PI], s0 = (o.seed ?? 0) * 997, flow = o.flow ?? -1;
  const groups = o.m.map(() => ({ pos: [] as number[], nor: [] as number[], col: [] as number[] }));
  for (let i = 0; i < o.n; i++) {
    const r = (k: number) => rnd(i * 7 + k + s0), u = u0 + (u1 - u0) * ((i + r(1)) / o.n), q = q0 + (q1 - q0) * r(2), { p, n, t } = skin(u, q), g = groups[Math.floor(r(3) * o.m.length)], m = o.m[groups.indexOf(g)];
    const l = o.len * (0.65 + r(4) * 0.7), dir = t.clone().multiplyScalar(flow).addScaledVector(n, (o.lift ?? 0.35) * (0.5 + r(5))).normalize(), side = new THREE.Vector3().crossVectors(n, t).normalize(); dir.addScaledVector(side, (r(6) - 0.5) * 0.7).normalize();
    const across = new THREE.Vector3().crossVectors(dir, n).normalize().multiplyScalar(o.w * (0.7 + r(7) * 0.6) * 0.5), a = p.clone().addScaledVector(n, -0.012), mid = a.clone().addScaledVector(dir, l * 0.5).addScaledVector(n, l * 0.08), tip = a.clone().addScaledVector(dir, l); mid.y -= (o.droop ?? 0) * l * 0.25; tip.y -= (o.droop ?? 0) * l;
    const A = a.clone().add(across), B = a.clone().sub(across), C = mid.clone().addScaledVector(across, 0.8), D = mid.clone().addScaledVector(across, -0.8), shade = 0.82 + r(8) * 0.4;
    const nm = n.clone().addScaledVector(dir, 0.25).normalize(), put = (v: THREE.Vector3, k: number) => { g.pos.push(v.x, v.y, v.z); g.nor.push(nm.x, nm.y, nm.z); for (const c of m.c) g.col.push(c * k * shade); };
    put(A, 0.6); put(B, 0.6); put(C, 1); put(B, 0.6); put(D, 1); put(C, 1); put(C, 1); put(D, 1); put(tip, 1.45);
  }
  groups.forEach((g, i) => {
    if (!g.pos.length) return;
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(g.nor, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(g.col, 3)); j.put(b, { ...o.m[i], kind: 10 });
  });
}

/** One feather or leaf: a shaft with a vane that is notched where it has been used. */
export function vane(j: Joint, a: V, b: V, w: number, m: Mat, shaft: Mat, face: V = [0, 0, 1], sag = 0) {
  const A = v3(a), d = v3(b).sub(A), s = new THREE.Vector3().crossVectors(d, v3(face)).normalize(), N = 7, pos: number[] = [], col: number[] = [];
  const at = (k: number, e: number) => { const wide = w * Math.sin(Math.min(1, k * 1.5 + 0.16) * Math.PI * 0.5) * (k > 0.86 ? (1 - k) * 6 + 0.12 : 1) * (e > 0 ? 1 : 0.6); const p = A.clone().addScaledVector(d, k).addScaledVector(s, e * wide); p.y -= sag * k * k; return p; };
  const seed = (a[0] + b[1]) * 31;
  for (let i = 0; i < N; i++) for (const e of [1, -1]) {
    const k0 = i / N, k1 = (i + 1) / N, cut = rnd(seed + i * 3 + e) > 0.8 ? 0.5 : 1, P = at(k0, 0), Q = at(k0, e * cut), S = at(k1, e), T = at(k1, 0), c = (e > 0 ? 1.12 : 0.8) * (0.7 + 0.5 * k0);
    for (const p of [P, Q, S, P, S, T]) { pos.push(...p.toArray()); for (const x of m.c) col.push(x * c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); j.put(g, { ...m, kind: 1 });
  j.bar(a, [a[0] + d.x * 0.8, a[1] + d.y * 0.8 - sag * 0.64, a[2] + d.z * 0.8], 0.011, 0.005, shaft, 1, 4);
}

/** A solid from rings of [height, half width, front, back], bottom to top. Flat planes and corners: skulls, helmets, boulders. `cut` sets how many sides. */
export function carve(j: Joint, m: Mat, rings: [number, number, number, number][], at: V = [0, 0, 0], turn: V = [0, 0, 0], cut = 12, rough = 0) {
  const clay = m.kind === 5 ? null : Clay.on(j), slim = Math.min(...rings.map(([, w, f, b]) => Math.min(w, (f - b) / 2)));
  if (clay && Math.max(...rings.map(([, w, f, b]) => Math.min(w, (f - b) / 2))) > clay.cell * 1.6) { const M = new THREE.Matrix4().compose(v3(at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1)); void slim; clay.lathe(j, clay.as(m), rings, M, cut, rough, { k: 0.05, firm: m.kind === 2 || m.kind === 4 }); return j; }
  const pt = ([y, w, f, b]: [number, number, number, number], i: number, r: number) => { const q = ((i % cut) / cut) * 6.2832, c = Math.cos(q), s = Math.sin(q), k = 1 + (rnd((i % cut) * 13 + r * 7) - 0.5) * rough, e = (x: number) => Math.sign(x) * Math.abs(x) ** 0.82; return [e(s) * w * k, y + (rnd(i % cut + r * 31) - 0.5) * rough * 0.12, (f + b) / 2 + (e(c) * (f - b) * k) / 2]; };
  const v: number[] = [];
  for (let r = 1; r < rings.length; r++) for (let i = 0; i < cut; i++) { const a = pt(rings[r - 1], i, r - 1), b = pt(rings[r - 1], i + 1, r - 1), c = pt(rings[r], i + 1, r), d = pt(rings[r], i, r); v.push(...a, ...b, ...c, ...a, ...c, ...d); }
  for (const [k, up] of [[0, 0], [rings.length - 1, 1]]) { const [y, , f, b] = rings[k], o = [0, y, (f + b) / 2]; for (let i = 0; i < cut; i++) { const p = pt(rings[k], i, k), q = pt(rings[k], i + 1, k); v.push(...(up ? [...p, ...q, ...o] : [...q, ...p, ...o])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  g.applyMatrix4(new THREE.Matrix4().compose(v3(at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1)));
  return j.put(g, m);
}

/** A hanging sheet of cloth: rows of points from top to bottom, folded in and out, torn along the hem. */
export function drape(j: Joint, m: Mat, inside: Mat, w0: number, w1: number, len: number, o: { at?: V; turn?: V; folds?: number; deep?: number; wrap?: number; tear?: number; seed?: number; belly?: number } = {}) {
  const N = 30, M = 8, folds = o.folds ?? 5, wrap = o.wrap ?? 0, pos: number[][] = [], s = o.seed ?? 0;
  for (let r = 0; r <= M; r++) for (let i = 0; i <= N; i++) {
    const k = r / M, e = i / N - 0.5, w = w0 + (w1 - w0) * k, fold = Math.cos(e * folds * 6.283 + s) * (o.deep ?? 0.05) * (0.25 + k), torn = r === M ? -(rnd(i * 3 + s * 17) ** 2) * (o.tear ?? 0.2) * len * (i % 3 ? 1 : 0.2) : 0;
    const q = e * wrap, x = wrap ? Math.sin(q) * (w / wrap + fold) : e * w, z = wrap ? Math.cos(q) * (w / wrap + fold) - w0 / wrap : fold; pos.push([x, -len * k - torn, z + Math.sin(k * 3.14) * (o.belly ?? 0)]);
  }
  const tri = (back: number) => { const v: number[] = [], q = (a: number, b: number, c: number) => { for (const n of back ? [a, c, b] : [a, b, c]) { const p = pos[n]; v.push(p[0] * (1 - back * 0.02), p[1], p[2] - back * 0.016); } }; for (let r = 0; r < M; r++) for (let i = 0; i < N; i++) { const a = r * (N + 1) + i; q(a, a + N + 1, a + 1); q(a + 1, a + N + 1, a + N + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); g.applyMatrix4(new THREE.Matrix4().compose(v3(o.at ?? [0, 0, 0]), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.turn ?? [0, 0, 0]))), new THREE.Vector3(1, 1, 1))); return g; };
  j.put(tri(0), m).put(tri(1), inside);
}

/** Teeth, claws and horns: a curved cone through three points, ringed at the root. */
export function tusk(j: Joint, a: V, b: V, c: V, r: number, m: Mat) {
  const q = new THREE.QuadraticBezierCurve3(v3(a), v3(b), v3(c)), n = 5;
  const clay = m.kind === 5 ? null : Clay.on(j); if (clay && r > clay.cell * 1.1) { const at = (k: number, w: number): [number, number, number, number] => { const p = q.getPoint(k); return [p.x, p.y, p.z, w]; }; clay.run(j, clay.as(m), [at(0, r), at(0.35, r * 0.86), at(0.7, r * 0.52), at(1, clay.cell * 0.25)], { k: r * 0.5, firm: true }); return j; }
  for (let i = 0; i < n; i++) j.bar(q.getPoint(i / n).toArray() as V, q.getPoint((i + 1) / n).toArray() as V, r * (1 - (i / n) ** 1.4), Math.max(0.002, r * (1 - ((i + 1) / n) ** 1.4)), m, 1, 6);
  return j;
}
