import * as THREE from 'three';
import { type Burn, type Glim, type Shade, type Skin, layer } from './surface';
import { rng } from './textures';

/* The scenery of the underworld as small kits of parts. A model may mix any surfaces, and all the models on a stretch of
   road are poured into one mesh (Pour), so detail costs corners and not draw calls. Sizes are in units: the Merchant
   stands about two high, and the people who built all this stood three. */

type V = readonly [number, number, number];
export interface Wear {
  /** Colour, as hex. Left out, it takes the colour of the region's own stone. */
  c?: string;
  /** Lit from inside, and how strongly. */
  burn?: Burn; k?: number;
  /** 0..1: swings from where it hangs. */
  hang?: number;
  /** Runs downwards, like water. */
  flow?: boolean;
  smooth?: boolean;
}
export interface Model {
  pos: Float32Array; nor: Float32Array; uv: Float32Array; skin: Uint8Array;
  /** Linear colour, and 1 where the region's stone colour is mixed in. */
  tint: Float32Array; idx: Uint32Array; lights: Glim[]; foot: number;
}

const lin = (h: string) => new THREE.Color('#' + h);
/* Every helper lays its texture in units, with wood grain along the length. */
const scaleUV = (g: THREE.BufferGeometry, u: number, v: number, turn = false) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) { const x = a.getX(i) * u, y = a.getY(i) * v; if (turn) a.setXY(i, y, x); else a.setXY(i, x, y); } return g; };

/** A block. Its faces are measured, so masonry and planks keep their size on it. */
export function box(w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0, rz = 0, rx = 0) {
  const g = new THREE.BoxGeometry(w, h, d), a = g.attributes.uv, long = Math.max(w, h, d), off = (w * 7.3 + h * 3.1 + x * 1.7 + z) % 8;
  // +x -x +y -y +z -z, four corners each
  [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]].forEach(([u, v], f) => { for (let i = f * 4; i < f * 4 + 4; i++) { const p = a.getX(i) * u, q = a.getY(i) * v, up = v === long && v > u; a.setXY(i, (up ? q : p) + off, (up ? p : q) + off * 0.61); } });
  return g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z);
}
/** Like box, but masonry courses stay level on something tall. */
export function course(w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d), a = g.attributes.uv;
  [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]].forEach(([u, v], f) => { for (let i = f * 4; i < f * 4 + 4; i++) a.setXY(i, a.getX(i) * u + x, a.getY(i) * v + y - h / 2); });
  return g.rotateY(ry).translate(x, y, z);
}
export const beam = (a: V, b: V, w: number, d = w) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B); return box(w, l, d).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())).translate(...(A.add(B).multiplyScalar(0.5).toArray() as [number, number, number])); };
export const tube = (a: number, b: number, h: number, x = 0, y = 0, z = 0, n = 12) => scaleUV(new THREE.CylinderGeometry(a, b, h, n), 6.28 * Math.max(a, b), h).translate(x, y, z);
/** Staves: wood running up a barrel. */
export const staves = (a: number, b: number, h: number, x = 0, y = 0, z = 0, n = 12) => scaleUV(new THREE.CylinderGeometry(a, b, h, n), 6.28 * Math.max(a, b), h, true).translate(x, y, z);
export const lathe = (pts: readonly (readonly [number, number])[], n = 14, lobes = 0) => {
  const len = pts.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0), g = scaleUV(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(0.001, x), y)), n), 6.28 * Math.max(...pts.map((p) => p[0])), len);
  if (lobes) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.13 * Math.abs(Math.cos((Math.atan2(p.getZ(i), p.getX(i)) * lobes) / 2)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); }
  return g;
};
export const ball = (r: number, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, n = 10) => scaleUV(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), 6.28 * r, 3.14 * r).scale(sx, sy, sz).translate(x, y, z);
/** A curved, tapering thing: root, rib, rope, chain of drips. */
export function limb(pts: readonly V[], radii: readonly number[], sides = 7, steps = 4, along = false) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = (pts.length - 1) * steps, len = curve.getLength(), pos: number[] = [], uv: number[] = [], idx: number[] = [], up = new THREE.Vector3(0.31, 0.2, 0.93), side = new THREE.Vector3(), t = new THREE.Vector3(), other = new THREE.Vector3(), c = new THREE.Vector3(), wide = 6.28 * Math.max(...radii);
  for (let i = 0; i <= n; i++) {
    const k = i / n, q = k * (radii.length - 1), j = Math.min(radii.length - 2, Math.floor(q)), r = radii[j] + (radii[j + 1] - radii[j]) * (q - j);
    curve.getPoint(k, c); curve.getTangent(k, t); side.crossVectors(t, up).normalize(); other.crossVectors(t, side); up.copy(other).negate();
    for (let s = 0; s <= sides; s++) { const a = (s / sides) * 6.2832, x = Math.cos(a) * r, y = Math.sin(a) * r; pos.push(c.x + side.x * x + other.x * y, c.y + side.y * x + other.y * y, c.z + side.z * x + other.z * y); if (along) uv.push(k * len, (s / sides) * wide); else uv.push((s / sides) * wide, k * len); }
    if (i) for (let s = 0; s < sides; s++) { const a = (i - 1) * (sides + 1) + s, b = a + sides + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** A stone, never twice the same. */
export function stone(r: number, x: number, y: number, z: number, seed: number, flat = 0.72, detail = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, q = rng(seed * 131 + 7), cut = Array.from({ length: 9 }, () => { const v = new THREE.Vector3(q() - 0.5, q() - 0.5, q() - 0.5).normalize(); return [v.x, v.y, v.z, 0.62 + q() * 0.3]; }), turn = q() * 6;
  // planed off by a few flat cuts, which is what makes it a stone and not a potato
  for (let i = 0; i < p.count; i++) { let X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); for (const [a, b, c, d] of cut) { const o = X * a + Y * b + Z * c - d; if (o > 0) { X -= a * o; Y -= b * o; Z -= c * o; } } p.setXYZ(i, X * r * 1.15, Y * r * flat * 1.15, Z * r * 1.15); }
  g.deleteAttribute('uv'); g.computeVertexNormals();
  // worn: the edges between the cuts are rounded off
  { const n = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(n, i).multiplyScalar(0.55).add(c.fromBufferAttribute(p, i).setY(p.getY(i) / flat).normalize()).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
  g.rotateY(turn).translate(x, y, z); return wrap(g);
}
/** Lays the texture on from the side each face looks to. */
function wrap(g: THREE.BufferGeometry) {
  const h = g.index ? g.toNonIndexed() : g, p = h.attributes.position, uv = new Float32Array(p.count * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); const X = Math.abs(b.x), Y = Math.abs(b.y), Z = Math.abs(b.z); for (let k = i; k < i + 3; k++) { const [u, v] = Y > X && Y > Z ? [p.getX(k), p.getZ(k)] : X > Z ? [p.getZ(k), p.getY(k)] : [p.getX(k), p.getY(k)]; uv[k * 2] = u; uv[k * 2 + 1] = v; } }
  h.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return h;
}
const point = (s: THREE.Path, x: number, y: number, w: number, h: number) => { s.moveTo(x - w / 2, y).lineTo(x - w / 2, y + h); s.absarc(x + w / 2, y + h, w, Math.PI, (Math.PI * 2) / 3, true); s.absarc(x - w / 2, y + h, w, Math.PI / 3, 0, true); s.lineTo(x + w / 2, y); s.closePath(); return s; };
interface Hole { x: number; y?: number; w: number; h: number }
const cutOut = (s: THREE.Shape, d: number, bevel: number, seg = 5) => new THREE.ExtrudeGeometry(s, { depth: d - bevel * 2, curveSegments: seg, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 }).translate(0, 0, -d / 2 + bevel);
/** A wall with pointed openings cut through it. */
export function pierced(w: number, h: number, d: number, holes: Hole[], x = 0, y = 0, z = 0, rounds: [number, number, number][] = []) {
  const s = new THREE.Shape().moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(w / 2, h).lineTo(-w / 2, h).closePath() as unknown as THREE.Shape;
  for (const o of holes) s.holes.push(point(new THREE.Path(), o.x, o.y ?? 0.001, o.w, o.h));
  for (const [cx, cy, r] of rounds) { const p = new THREE.Path(); p.absarc(cx, cy, r, 0, 6.2832, true); s.holes.push(p); }
  return cutOut(s, d, 0.05).translate(x, y, z);
}
/** The moulding round a pointed opening. */
export function hood(w: number, h: number, t: number, d: number, x = 0, y = 0, z = 0) { const s = point(new THREE.Shape(), 0, 0, w + t * 2, h) as THREE.Shape; s.holes.push(point(new THREE.Path(), 0, 0.001, w, h)); return cutOut(s, d, Math.min(0.05, t * 0.3), 6).translate(x, y, z); }
/** A pane that fills one. */
export const pane = (w: number, h: number, x: number, y: number, z: number) => new THREE.ShapeGeometry(point(new THREE.Shape(), 0, 0, w, h) as THREE.Shape, 5).translate(x, y, z);
const spin = (g: THREE.BufferGeometry, x: number, y: number, z: number, turn: number, s = 1) => g.scale(s, s, s).rotateY(turn).translate(x, y, z);

export class Kit {
  private parts: { g: THREE.BufferGeometry; skin: Skin; o: Wear }[] = [];
  private lights: Glim[] = [];
  /** low: how far up the dirt and the shadow climb. */
  constructor(private foot = 0.6, private low = 0.5) {}
  add(skin: Skin, g: THREE.BufferGeometry | THREE.BufferGeometry[], o: Wear = {}) { for (const q of Array.isArray(g) ? g : [g]) this.parts.push({ g: q, skin, o }); return this; }
  light(burn: Burn, x: number, y: number, z: number, r: number, k: number) { this.lights.push({ burn, x, y, z, r, k }); return this; }
  /** A handful of candles and the puddle they stand in. */
  candles(x: number, y: number, z: number, n: number, seed: number, wide = 0.2, tall = 1) {
    const r = rng(seed * 53 + 5);
    this.add('wax', ball(wide * 1.25, x, y, z, 1, 0.16, 1, 8), { c: 'c4a878' });
    for (let i = 0; i < n; i++) { const a = r() * 6.3, d = Math.sqrt(i / n) * wide, h = (0.12 + r() * 0.3) * tall, q = 0.035 + r() * 0.022, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; this.add('wax', lathe([[q * 1.8, 0], [q, 0.05], [q * 1.1, h * 0.95], [0, h]], 6).translate(px, y, pz), { c: 'e0c898' }).add('wax', new THREE.OctahedronGeometry(0.036).scale(0.75, 2.2, 0.75).translate(px, y + h + 0.075, pz), { burn: 'flame', k: 1, c: 'ffffff' }); }
    return this.light('flame', x, y + 0.4, z, 1.9 + n * 0.09, 0.32 + n * 0.035);
  }
  skull(x: number, y: number, z: number, turn = 0, s = 1) {
    return this.add('bone', [spin(ball(0.15, 0, 0.17, 0, 1, 0.95, 1.12, 8), x, y, z, turn, s), spin(box(0.15, 0.09, 0.13, 0, 0.045, 0.09), x, y, z, turn, s), spin(box(0.2, 0.045, 0.05, 0, 0.175, 0.14), x, y, z, turn, s)], { c: 'd8c8a0' }).add('bone', [-1, 1].map((q) => spin(new THREE.OctahedronGeometry(0.05).scale(1, 1.1, 0.7).translate(q * 0.062, 0.135, 0.13), x, y, z, turn, s)).concat(spin(box(0.03, 0.045, 0.03, 0, 0.085, 0.155), x, y, z, turn, s)), { c: '100a0c' });
  }
  /** A lantern in a cage. It hangs from the point given. */
  lantern(x: number, y: number, z: number, s = 1, burn: Burn = 'lamp', hang = 0) {
    const o = { c: '4a4a54', hang };
    this.add('iron', [lathe([[0.02, 0], [0.05, -0.03], [0.05, -0.07], [0.19, -0.17], [0.2, -0.2]], 6), lathe([[0.17, -0.55], [0.2, -0.56], [0.17, -0.61], [0.05, -0.65], [0, -0.72]], 6), new THREE.TorusGeometry(0.06, 0.014, 4, 8).translate(0, 0.05, 0), ...[0, 1, 2, 3, 4, 5].map((i) => box(0.022, 0.38, 0.022, Math.cos(i * 1.047) * 0.165, -0.38, Math.sin(i * 1.047) * 0.165))].map((g) => g.scale(s, s, s).translate(x, y, z)), o);
    this.add('wax', lathe([[0.02, -0.55], [0.12, -0.53], [0.135, -0.36], [0.1, -0.21], [0.02, -0.2]], 6).scale(s, s, s).translate(x, y, z), { burn, k: 1, c: 'ffffff', hang });
    return this.light(burn, x, y - 0.4 * s, z, 4.2 * s, 1.1);
  }
  chain(a: V, b: V, sag: number, s = 1, hang = 0) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + sag, n = Math.max(3, Math.round(l / (0.165 * s))), at = (k: number) => new THREE.Vector3(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - 4 * sag * k * (1 - k), a[2] + (b[2] - a[2]) * k);
    for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n), d = at((i + 1) / n).sub(at(i / n)).normalize(); this.add('iron', scaleUV(new THREE.TorusGeometry(0.062 * s, 0.021 * s, 3, 5), 0.4, 0.1).scale(0.72, 1.55, 1).rotateY(i % 2 ? 1.57 : 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)).translate(p.x, p.y, p.z), { c: '5c5a60', hang }); }
    return this;
  }
  done(): Model {
    const count = this.parts.map(({ g }) => g.attributes.position.count), n = count.reduce((a, b) => a + b, 0), ni = this.parts.reduce((a, { g }, i) => a + (g.index ? g.index.count : count[i]), 0);
    const m: Model = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), uv: new Float32Array(n * 2), skin: new Uint8Array(n * 4), tint: new Float32Array(n * 4), idx: new Uint32Array(ni), lights: this.lights, foot: this.foot };
    let v = 0, k = 0;
    this.parts.forEach(({ g, skin, o }, j) => {
      const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array, c = count[j], col = o.c ? lin(o.c) : new THREE.Color(1, 1, 1), code = o.burn ? { flame: 1, lamp: 2, spore: 3 }[o.burn] : 0, lay = layer(skin);
      m.pos.set(P as Float32Array, v * 3); m.nor.set(N as Float32Array, v * 3); m.uv.set(U as Float32Array, v * 2);
      for (let i = 0; i < c; i++) {
        const y = P[i * 3 + 1], ao = code ? 1 : this.low ? Math.min(1, 0.5 + (0.5 * Math.max(0, y)) / this.low) : 1, b = (o.k ?? 1) * ao;
        const at = (v + i) * 4; m.skin[at] = lay; m.skin[at + 1] = code; m.skin[at + 2] = (o.hang ?? 0) * 255 * Math.min(1, Math.max(0, (6 - y) / 5)); m.skin[at + 3] = o.flow ? 2 : 0; m.tint[at] = col.r * b; m.tint[at + 1] = col.g * b; m.tint[at + 2] = col.b * b; m.tint[at + 3] = o.c || o.burn ? 0 : 1;
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) m.idx[k++] = v + g.index.array[i]; else for (let i = 0; i < c; i++) m.idx[k++] = v + i;
      v += c; g.dispose();
    });
    return m;
  }
}

/** One mesh with room for everything on a stretch of road. */
export class Pour {
  readonly geometry = new THREE.BufferGeometry();
  readonly lights: Glim[] = []; readonly shades: Shade[] = [];
  private pos: Float32Array; private nor: Int8Array; private uv: Float32Array; private skin: Uint8Array; private tint: Uint8Array; private idx: Uint32Array;
  private v = 0; private n = 0;
  /** Things by the kerb, which step aside for a boss ring: where they stand, and their corners. */
  private loose: { x: number; z: number; r: number; from: number; to: number; was?: Uint32Array }[] = [];
  constructor(private corners: number) {
    this.pos = new Float32Array(corners * 3); this.nor = new Int8Array(corners * 4); this.uv = new Float32Array(corners * 2); this.skin = new Uint8Array(corners * 4); this.tint = new Uint8Array(corners * 4); this.idx = new Uint32Array(corners * 6);
    const g = this.geometry; g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2)); g.setAttribute('skin', new THREE.BufferAttribute(this.skin, 4)); g.setAttribute('tint', new THREE.BufferAttribute(this.tint, 4, true)); g.setIndex(new THREE.BufferAttribute(this.idx, 1));
    for (const a of Object.values(g.attributes)) (a as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
  }
  clear() { this.v = this.n = this.close = 0; this.lights.length = this.shades.length = this.loose.length = this.things.length = 0; }
  get used() { return this.v; }
  /** x is measured from the mesh; x0 is where the mesh stands, for the light. */
  put(m: Model, x: number, y: number, z: number, x0: number, o: { s?: number; sy?: number; turn?: number; lean?: number; tilt?: number; stone?: THREE.Color; kerb?: boolean; glow?: number } = {}) {
    const c = m.pos.length / 3; if (this.v + c > this.corners || this.n + m.idx.length > this.idx.length) return false;
    const { s = 1, turn = 0, lean = 0, tilt = 0, stone } = o, sy = o.sy ?? s, M = MAT.makeRotationFromEuler(EUL.set(lean, turn, tilt, 'YXZ')).elements, sr = stone?.r ?? 1, sg = stone?.g ?? 1, sb = stone?.b ?? 1, { pos, nor, uv, skin, tint, idx } = this, base = this.v, du = Math.floor(Math.abs(x * 53.7)) * 0.125, first = this.n;
    for (let i = 0; i < c; i++) {
      const k = base + i, a = m.pos[i * 3] * s, b = m.pos[i * 3 + 1] * sy, d = m.pos[i * 3 + 2] * s, p = m.nor[i * 3], q = m.nor[i * 3 + 1], r = m.nor[i * 3 + 2], w = m.tint[i * 4 + 3];
      pos[k * 3] = M[0] * a + M[4] * b + M[8] * d + x; pos[k * 3 + 1] = M[1] * a + M[5] * b + M[9] * d + y; pos[k * 3 + 2] = M[2] * a + M[6] * b + M[10] * d + z;
      nor[k * 4] = (M[0] * p + M[4] * q + M[8] * r) * 127; nor[k * 4 + 1] = (M[1] * p + M[5] * q + M[9] * r) * 127; nor[k * 4 + 2] = (M[2] * p + M[6] * q + M[10] * r) * 127;
      uv[k * 2] = m.uv[i * 2] + du; uv[k * 2 + 1] = m.uv[i * 2 + 1];
      skin[k * 4] = m.skin[i * 4]; skin[k * 4 + 1] = m.skin[i * 4 + 1]; skin[k * 4 + 2] = m.skin[i * 4 + 2]; skin[k * 4 + 3] = m.skin[i * 4 + 3];
      tint[k * 4] = Math.min(255, Math.sqrt((m.tint[i * 4] * (w ? sr : 1)) / 4) * 255); tint[k * 4 + 1] = Math.min(255, Math.sqrt((m.tint[i * 4 + 1] * (w ? sg : 1)) / 4) * 255); tint[k * 4 + 2] = Math.min(255, Math.sqrt((m.tint[i * 4 + 2] * (w ? sb : 1)) / 4) * 255);
    }
    for (let i = 0; i < m.idx.length; i++) idx[this.n++] = m.idx[i] + base;
    this.v += c; this.things.push({ from: first, to: this.n, box: new THREE.Box3() });
    if (o.kerb) this.loose.push({ x: x + x0, z, r: m.foot * s * 0.8, from: first, to: this.n });
    for (const l of m.lights) { const a = l.x * s, b = l.y * sy, d = l.z * s; this.lights.push({ burn: l.burn, r: l.r * Math.max(0.6, s), k: l.k * (o.glow ?? 1), x: M[0] * a + M[4] * b + M[8] * d + x + x0, y: M[1] * a + M[5] * b + M[9] * d + y, z: M[2] * a + M[6] * b + M[10] * d + z }); }
    if (m.foot) this.shades.push({ x: x + x0, z, r: m.foot * s * 1.5, k: 0.72 });
    return true;
  }
  private close = 0;
  /** Everything so far throws shadows; what follows stands too far back for it. */
  near() { this.close = this.n; }
  /** Draws only what a view can have in it. Most of what stands about is outside the lamp that throws the shadows, and much of it outside the picture. */
  shade(m: THREE.Mesh) {
    const to = (cam: THREE.Camera, n: number) => {
      SEEN.setFromProjectionMatrix(MAT.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(m.matrixWorld)); let a = n, b = 0;
      for (const t of this.things) if (t.from < n && SEEN.intersectsBox(t.box)) { a = Math.min(a, t.from); b = Math.max(b, t.to); }
      this.geometry.setDrawRange(a, Math.max(0, b - a));
    };
    m.onBeforeShadow = (_gl, _m, _cam, lamp) => to(lamp, this.close || this.n); m.onBeforeRender = (_gl, _scene, cam) => to(cam, this.n); m.onAfterShadow = m.onAfterRender = () => this.geometry.setDrawRange(0, this.n);
  }
  /** Each thing in it: its corners, and the room it takes up with a little over for what sways. */
  private things: { from: number; to: number; box: THREE.Box3 }[] = [];
  /** Puts the things in order along the road, so that those in view lie together and can be drawn in one go. */
  private sort() {
    const { pos, idx } = this, was = idx.slice(0, this.n), close = this.close || this.n; let at = 0;
    for (const t of this.things) { t.box.makeEmpty(); for (let i = t.from; i < t.to; i++) { const k = was[i] * 3; t.box.expandByPoint(AT.set(pos[k], pos[k + 1], pos[k + 2])); } t.box.expandByScalar(0.4); }
    this.things.sort((a, b) => +(a.from >= close) - +(b.from >= close) || a.box.min.x + a.box.max.x - b.box.min.x - b.box.max.x);
    const moved = new Map<number, number>(); for (const t of this.things) { idx.set(was.subarray(t.from, t.to), at); moved.set(t.from, at); const n = t.to - t.from; t.from = at; t.to = at += n; }
    for (const l of this.loose) { const n = l.to - l.from; l.from = moved.get(l.from)!; l.to = l.from + n; }
  }
  pour() {
    const g = this.geometry, up = (a: THREE.BufferAttribute, n: number) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
    this.sort();
    for (const a of Object.values(g.attributes)) up(a as THREE.BufferAttribute, this.v); up(g.index!, this.n); g.setDrawRange(0, this.n);
  }
  /** Hide what stands by the kerb inside a circle, or bring it all back. */
  part(x: number, z: number, r: number) {
    let any = false;
    for (const l of this.loose) { const hide = r > 0 && Math.hypot(l.x - x, l.z - z) < r + l.r + (l.z > z ? 1 : 0); if (hide === !!l.was) continue; any = true; if (hide) { l.was = this.idx.slice(l.from, l.to); this.idx.fill(l.was[0], l.from, l.to); } else { this.idx.set(l.was!, l.from); l.was = undefined; } }
    if (any) { const a = this.geometry.index!; a.clearUpdateRanges(); a.addUpdateRange(0, this.n); a.needsUpdate = true; }
  }
}
const MAT = new THREE.Matrix4(), EUL = new THREE.Euler(), SEEN = new THREE.Frustum(), AT = new THREE.Vector3();
