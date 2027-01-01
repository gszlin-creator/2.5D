import * as THREE from 'three';

/* Soft shade where things meet: under a crate, along the foot of a wall, below an eave. It is worked out once from the shapes themselves and laid
   into a block of small cells that stands still in the world, so it cannot crawl as he walks, and costs the picture one lookup. What moves (feet)
   is a handful of round marks. Shown in flat steps, cool, and never on open ground: a floor with nothing on it is exactly as bright as before. */

/** Cells to the unit. */
export const CELLS = 6;
const FEET = 18, REACH = CELLS * 0.95, PAD = 6;
const block = (data: Uint8Array<ArrayBuffer>, w: number, h: number, d: number) => { const t = new THREE.Data3DTexture(data, w, h, d); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
const NONE = block(new Uint8Array(1), 1, 1, 1);
/** A finished block: what it holds, where its near corner is, how big it is, and whether it goes round and round along x, like the road. */
export interface Nook { map: THREE.Data3DTexture; at: THREE.Vector3; size: THREE.Vector3; round?: boolean }
export const shadeEnv = {
  uNook: { value: NONE }, uNookAt: { value: new THREE.Vector3(0, -1e6, 0) }, uNookSize: { value: new THREE.Vector4(1, 1, 1, 0) },
  /** 0: off, for comparing. */ uShade: { value: 1 },
  /** Where feet are: x, y of the sole, z, and how wide. */ uFeet: { value: Array.from({ length: FEET }, () => new THREE.Vector4()) }, uFeetN: { value: 0 },
};
/** Show this block, or none. */
export function useNook(n: Nook | null | undefined) { const { uNook, uNookAt, uNookSize } = shadeEnv; uNook.value = n?.map ?? NONE; if (n) { uNookAt.value.copy(n.at); uNookSize.value.set(n.size.x, n.size.y, n.size.z, n.round ? 1 : 0); } else { uNookAt.value.set(0, -1e6, 0); uNookSize.value.set(1, 1, 1, 0); } }
/** Keeps what is showing now, and says how to put it back. */
export function keepShade() { const e = shadeEnv, was = [e.uNook.value, e.uNookAt.value.clone(), e.uNookSize.value.clone()] as const; useNook(null); e.uFeetN.value = 0; return () => { e.uNook.value = was[0]; e.uNookAt.value.copy(was[1]); e.uNookSize.value.copy(was[2]); e.uFeetN.value = 0; }; }

/** nook: 0 in the open to 1 in a corner, in steps. shaded: what it does to the light, feet and all. Needs uRing, where a boss has had the floor cleared. */
export const SHADE = /* glsl */ `
precision highp sampler3D;uniform sampler3D uNook;uniform vec3 uNookAt;uniform vec4 uNookSize;uniform float uShade;
float hemmed(vec3 p,vec3 n){vec3 q=(p+n*.19-uNookAt)/uNookSize.xyz;vec3 e=vec3(uNookSize.w>.5?-1e6:.004,.004,.004);if(any(lessThan(q,e))||any(greaterThan(q,1.-e)))return 0.;
  return smoothstep(.37,.68,texture(uNook,q).r);}
vec3 dusk(float k){return mix(vec3(1.),vec3(.20,.26,.38),floor(k*3.+.5)/3.*uShade);}
`;
export const SHADE_FEET = /* glsl */ `
uniform vec4 uFeet[${FEET}];uniform int uFeetN;uniform vec3 uRing;
vec3 shaded(vec3 p,vec3 n){if(uShade<=0.)return vec3(1.);float k=uRing.z>0.&&distance(p.xz,uRing.xy)<uRing.z?0.:hemmed(p,n);
  if(n.y>.5)for(int i=0;i<${FEET};i++){if(i>=uFeetN)break;vec4 f=uFeet[i];float up=f.y-p.y;if(up>-.25&&up<.6){float d=length((p.xz-f.xz)*vec2(1.,1.25))/abs(f.w);k=max(k,(1.-smoothstep(.45,1.,d))*(1.-smoothstep(.08,.5,up))*(f.w<0.?.55:1.));}}
  return dusk(k);}
`;

/* ---- Working it out ---- */

/** Every way to look from a cell, as steps to the cells along it, and how much each one counts if something is there: the nearer, the darker. */
const WAYS: [number, number, number, number[]][] = [];
for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) { const l = Math.hypot(x, y, z), w: number[] = []; for (let m = 1; m * l <= REACH; m++) w.push(1 - 0.75 * Math.max(0, (m * l) / REACH - 0.25)); WAYS.push([x, y, z, w]); }

/** A block of cells, each filled or empty, with a margin round it so that nobody has to ask whether they are at the edge. */
export class Cells {
  readonly W: number; readonly H: number; readonly D: number; readonly full: Uint8Array; readonly row: number; readonly slab: number;
  constructor(readonly lo: THREE.Vector3, hi: THREE.Vector3) { [this.W, this.H, this.D] = (['x', 'y', 'z'] as const).map((k) => Math.round((hi[k] - lo[k]) * CELLS)); this.row = this.W + PAD * 2; this.slab = this.row * (this.H + PAD * 2); this.full = new Uint8Array(this.slab * (this.D + PAD * 2)); }
  at(x: number, y: number, z: number) { return (z + PAD) * this.slab + (y + PAD) * this.row + x + PAD; }
  /** Fill what a mesh stands in. What swings or burns keeps nothing dark, and is left out. */
  *stand(g: THREE.BufferGeometry, M?: THREE.Matrix4): Generator<void> {
    const P = g.attributes.position.array, ix = g.index!.array, r = g.drawRange, end = Math.min(ix.length, r.start + r.count), skin = g.attributes.skin?.array, E = M?.elements, { lo, full, row, slab } = this, X = this.W + PAD * 2, Y = this.H + PAD * 2, Z = this.D + PAD * 2, c = new Float32Array(9);
    for (let i = r.start; i + 2 < end; i += 3) {
      if (i % 9000 === 0) yield;
      const a = ix[i] * 4; if (skin && (skin[a + 2] > 0 || skin[a + 1] > 0)) continue;
      for (let j = 0; j < 9; j += 3) { const k = ix[i + j / 3] * 3; let x = P[k], y = P[k + 1], z = P[k + 2]; if (E) { const X = x, Y = y; x = E[0] * X + E[4] * Y + E[8] * z + E[12]; y = E[1] * X + E[5] * Y + E[9] * z + E[13]; z = E[2] * X + E[6] * Y + E[10] * z + E[14]; } c[j] = (x - lo.x) * CELLS + PAD; c[j + 1] = (y - lo.y) * CELLS + PAD; c[j + 2] = (z - lo.z) * CELLS + PAD; }
      if (Math.max(c[0], c[3], c[6]) < 0 || Math.max(c[1], c[4], c[7]) < 0 || Math.max(c[2], c[5], c[8]) < 0 || Math.min(c[0], c[3], c[6]) >= X || Math.min(c[1], c[4], c[7]) >= Y || Math.min(c[2], c[5], c[8]) >= Z) continue;
      const ux = c[3] - c[0], uy = c[4] - c[1], uz = c[5] - c[2], wx = c[6] - c[0], wy = c[7] - c[1], wz = c[8] - c[2], n = Math.max(1, Math.min(600, Math.ceil(Math.sqrt(Math.max(ux * ux + uy * uy + uz * uz, wx * wx + wy * wy + wz * wz, (ux - wx) ** 2 + (uy - wy) ** 2 + (uz - wz) ** 2)) * 1.3)));
      for (let j = 0; j <= n; j++) for (let k = 0; k <= n - j; k++) { const x = Math.floor(c[0] + (ux * j + wx * k) / n), y = Math.floor(c[1] + (uy * j + wy * k) / n), z = Math.floor(c[2] + (uz * j + wz * k) / n); if (x >= 0 && y >= 0 && z >= 0 && x < X && y < Y && z < Z) full[z * slab + y * row + x] = 1; }
    }
  }
  /** Fill everything under the open ground. */
  ground(floor: (x: number, z: number) => number) { for (let z = -PAD; z < this.D + PAD; z++) for (let x = -PAD; x < this.W + PAD; x++) { const top = Math.min(this.H + PAD, Math.floor((floor(this.lo.x + (x + 0.5) / CELLS, this.lo.z + (z + 0.5) / CELLS) - this.lo.y) * CELLS)); for (let y = -PAD, i = this.at(x, y, z); y < top; y++, i += this.row) this.full[i] = 1; } }
  /** Look all ways from every empty cell beside something, between two places along x, and hand over what was found. */
  *look(x0: number, x1: number, out: (x: number, y: number, z: number, v: number) => void): Generator<void> {
    const { W, H, D, full, row, slab } = this, ways = WAYS.map(([x, y, z, w]) => [x + y * row + z * slab, w] as const), seen = new Uint8Array(full.length), side = ways.map((w) => w[0]), step = Int32Array.from(side), far = Int32Array.from(WAYS, (w) => w[3].length), weigh = WAYS.map((w) => Float64Array.from(w[3]));
    // 1: beside something. What is further off is open air, and nothing ever asks about it
    for (let i = slab + row + 1; i < full.length - slab - row - 1; i++) if (full[i]) for (const o of side) seen[i + o] = 1; yield;
    const val = new Uint8Array(full.length);
    for (let z = -1; z <= D; z++) { for (let y = -1; y <= H; y++) for (let x = Math.max(-1, x0 - 1), i = this.at(x, y, z); x <= Math.min(W, x1); x++, i++) {
      if (full[i] || !seen[i]) continue; let s = 0;
      for (let q = 0; q < 26; q++) { const o = step[q], n = far[q]; for (let m = 0, j = i + o; m < n; m++, j += o) if (full[j]) { s += weigh[q][m]; break; } }
      val[i] = 1 + (s / 26) * 254;
    } if (z % 3 === 0) yield; }
    // a cell that is filled, or next to nothing, borrows from its neighbours, so that looking between two cells never dips
    for (let z = 0; z < D; z++) { for (let y = 0; y < H; y++) for (let x = x0, i = this.at(x, y, z); x < x1; x++, i++) { let v = val[i]; if (!v && (full[i] || seen[i])) { let s = 0, n = 0; for (const o of side) if (val[i + o]) { s += val[i + o]; n++; } if (n) v = s / n; } out(x, y, z, v); } if (z % 6 === 0) yield; }
  }
  /** All of it, as a block that stands by itself. ease: softens some places by hand. */
  *done(ease?: (x: number, y: number, z: number, v: number) => number): Generator<void, Nook> {
    const { W, H, D, lo } = this, data = new Uint8Array(W * H * D); yield* this.look(0, W, (x, y, z, v) => { data[(z * H + y) * W + x] = ease && v ? ease(lo.x + (x + 0.5) / CELLS, lo.y + (y + 0.5) / CELLS, lo.z + (z + 0.5) / CELLS, v) : v; });
    return this.kept(data)!;
  }
  /** The block made of what was found another time, if it is the right size. */
  kept(data?: Uint8Array): Nook | null { const { W, H, D, lo } = this; return data?.length === W * H * D ? { map: block(data as Uint8Array<ArrayBuffer>, W, H, D), at: lo, size: new THREE.Vector3(W, H, D).divideScalar(CELLS) } : null; }
}

/** The shade of an endless road, a stretch at a time, in a block that goes round and round. */
export class RoadShade {
  private readonly W: number; private readonly H: number; private readonly D: number; private data: Uint8Array<ArrayBuffer>; readonly nook: Nook;
  private kept = new Map<number, Cells>();
  /** len: after how many units it comes round again. step: how long a stretch is. */
  constructor(len: number, private step: number, private lo = new THREE.Vector3(0, -1, -11), private hi = new THREE.Vector3(0, 5, 6)) {
    this.W = len * CELLS; this.H = Math.round((hi.y - lo.y) * CELLS); this.D = Math.round((hi.z - lo.z) * CELLS); this.data = new Uint8Array(this.W * this.H * this.D);
    const map = block(this.data, this.W, this.H, this.D); map.wrapS = THREE.RepeatWrapping; this.nook = { map, at: new THREE.Vector3(0, lo.y, lo.z), size: new THREE.Vector3(len, hi.y - lo.y, hi.z - lo.z), round: true };
  }
  /** Take note of what stands on a stretch. A house may lean three units over into the next. */
  *lay(i: number, g: THREE.BufferGeometry, floor: (x: number, z: number) => number): Generator<void> {
    const x = i * this.step, c = new Cells(new THREE.Vector3(x - OVER, this.lo.y, this.lo.z), new THREE.Vector3(x + this.step + OVER, this.hi.y, this.hi.z)); c.ground(floor); yield* c.stand(g, new THREE.Matrix4().makeTranslation(x, 0, 0)); this.kept.set(i, c);
  }
  drop(i: number) { this.kept.delete(i); }
  /** Shade a stretch that has been laid, with the ends of its neighbours. */
  *shade(i: number): Generator<void> {
    const me = this.kept.get(i); if (!me) return; const all = new Cells(me.lo, new THREE.Vector3(me.lo.x + me.W / CELLS, this.hi.y, this.hi.z)), n = this.step * CELLS; all.full.set(me.full);
    for (const s of [-1, 1]) { const o = this.kept.get(i + s); if (!o) continue; for (let b = 0; b < all.full.length; b += all.row) for (let x = Math.max(0, s * n); x < Math.min(all.row, all.row + s * n); x++) if (o.full[b + x - s * n]) all.full[b + x] = 1; } yield;
    const { W, H, data } = this, from = Math.round(me.lo.x * CELLS), e = CELLS; yield* all.look(e, all.W - e, (x, y, z, v) => { data[(z * H + y) * W + ((((from + x) % W) + W) % W)] = v; }); this.nook.map.needsUpdate = true;
  }
}
const OVER = 3;

/* ---- Feet ---- */

const Q = new THREE.Vector3(), tips = new WeakMap<THREE.BufferGeometry, THREE.Vector3>();
/** The point of a limb furthest from its joint, which on a leg is where it stands. */
function tip(g: THREE.BufferGeometry) { let v = tips.get(g); if (!v) { v = new THREE.Vector3(); const p = g.attributes.position; let far = -1; for (let i = 0; i < p.count; i++) { const d = p.getX(i) ** 2 + p.getY(i) ** 2 + p.getZ(i) ** 2; if (d > far) { far = d; v.fromBufferAttribute(p, i); } } tips.set(g, v); } return v; }
const limbs = new WeakMap<THREE.BufferGeometry, [number, THREE.Vector3][]>();
/** The same for a skin that bends: one point for every bone it hangs on. */
function ends(m: THREE.SkinnedMesh) {
  let l = limbs.get(m.geometry); if (l) return l; const p = m.geometry.attributes.position, bi = m.geometry.attributes.skinIndex, bw = m.geometry.attributes.skinWeight, best = new Map<number, [number, THREE.Vector3]>(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { let k = 0; for (let j = 1; j < 4; j++) if (bw.getComponent(i, j) > bw.getComponent(i, k)) k = j; const n = bi.getComponent(i, k); v.fromBufferAttribute(p, i).applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[n]); const d = v.lengthSq(), was = best.get(n); if (!was || d > was[0]) best.set(n, [d, v.clone()]); }
  l = [...best].map(([n, [, q]]) => [n, q]); limbs.set(m.geometry, l); return l;
}
/** wide: 1 for the Merchant. reach: how far out from the middle a foot can be; past that it is a weapon. */
export interface Stander { mesh: THREE.Object3D; wide: number; reach?: number }
/** Marks under whoever is standing about: a wide faint one under the body, and one under every limb that touches the ground, whatever its shape. */
export function feet(who: Stander[], floor: (x: number, z: number) => number) {
  const out = shadeEnv.uFeet.value; let n = 0;
  for (const { mesh, wide, reach = 9 } of who) {
    if (!mesh.visible || n >= FEET) continue; mesh.updateWorldMatrix(true, true); const mine: THREE.Vector4[] = [], mx = mesh.matrixWorld.elements[12], mz = mesh.matrixWorld.elements[14], r = 0.27 * wide;
    const mark = () => { const y = Q.y, up = y - floor(Q.x, Q.z); if (up > 0.22 || up < -0.3 || Math.hypot(Q.x - mx, Q.z - mz) > reach) return; const w = mine.find((v) => Math.hypot(v.x - Q.x, v.z - Q.z) < r * 0.9); if (w) { w.x = (w.x + Q.x) / 2; w.z = (w.z + Q.z) / 2; w.y = Math.min(w.y, y); } else mine.push(new THREE.Vector4(Q.x, y, Q.z, r)); };
    mesh.traverse((o) => {
      const m = o as THREE.SkinnedMesh; if (!m.isMesh || m.userData.ink) return;
      if (m.isSkinnedMesh) for (const [b, v] of ends(m)) { m.skeleton.bones[b].localToWorld(Q.copy(v)); mark(); } else { o.localToWorld(Q.copy(tip(m.geometry))); mark(); }
    });
    out[n++].set(mx, floor(mx, mz), mz, -0.72 * wide); for (const v of mine.sort((a, b) => a.y - b.y).slice(0, 8)) if (n < FEET) out[n++].copy(v);
  }
  shadeEnv.uFeetN.value = n;
}
