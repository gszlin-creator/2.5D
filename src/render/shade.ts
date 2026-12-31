import * as THREE from 'three';

/* Soft shade where things meet: under a crate, along the foot of a wall, below an eave. It is worked out once from the shapes themselves and laid
   into a block of small cells that stands still in the world, so it cannot crawl as he walks, and costs the picture one lookup. What moves (feet)
   is a handful of round marks. Shown in flat steps, cool, and never on open ground: a floor with nothing on it is exactly as bright as before. */

const DIRS: [number, number, number][] = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) DIRS.push([x, y, z]);
export const FEET = 18;
const none = new THREE.Data3DTexture(new Uint8Array([0]), 1, 1, 1); none.format = THREE.RedFormat; none.unpackAlignment = 1; none.needsUpdate = true;
export const shadeEnv = {
  uNook: { value: none as THREE.Data3DTexture }, uNookAt: { value: new THREE.Vector3() }, uNookSize: { value: new THREE.Vector3(1, 1, 1) },
  /** 0: off, which is how the game has it until George says otherwise. 1: as meant. */ uShade: { value: 0 },
  /** Where feet are: x, y of the sole, z, and how wide. */ uFeet: { value: Array.from({ length: FEET }, () => new THREE.Vector4(0, -99, 0, 0)) },
};
export const SHADE = /* glsl */ `
precision highp sampler3D;uniform sampler3D uNook;uniform vec3 uNookAt,uNookSize;uniform float uShade;uniform vec4 uFeet[${FEET}];
vec3 shaded(vec3 p,vec3 n){if(uShade<=0.)return vec3(1.);
  vec3 q=(p+n*.17-uNookAt)/uNookSize;float a=0.;if(all(greaterThan(q,vec3(.004)))&&all(lessThan(q,vec3(.996))))a=texture(uNook,q).r;
  float k=smoothstep(.37,.68,a);
  if(n.y>.5)for(int i=0;i<${FEET};i++){vec4 f=uFeet[i];float up=f.y-p.y;if(f.w>0.&&up>-.25&&up<.6){float d=length((p.xz-f.xz)*vec2(1.,1.25))/f.w;k=max(k,(1.-smoothstep(.45,1.,d))*(1.-smoothstep(.08,.5,up))*(f.w>.5?.55:1.));}}
  k=floor(k*3.+.5)/3.;return mix(vec3(1.),vec3(.20,.26,.38),k*uShade);}
`;

export interface Solidish { g: THREE.BufferGeometry; at: THREE.Matrix4 }
/** Fill the block from what stands in it. per: cells to the unit. floor: the height of open ground, where that is not one of the meshes. */
export function nooks(things: Solidish[], lo: THREE.Vector3, hi: THREE.Vector3, per = 8, floor?: (x: number, z: number) => number) {
  const [W, H, D] = [0, 1, 2].map((i) => Math.ceil((hi.getComponent(i) - lo.getComponent(i)) * per)), full = new Uint8Array(W * H * D), at = (x: number, y: number, z: number) => (z * H + y) * W + x;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), P = new THREE.Vector3();
  for (const { g, at: M } of things) {
    const p = g.attributes.position, ix = g.index!, r = g.drawRange, end = Math.min(ix.count, r.start + r.count), hang = g.attributes.skin as THREE.BufferAttribute | undefined;
    for (let i = r.start; i + 2 < end; i += 3) {
      const [u, v, w] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (hang && (hang.getZ(u) > 0 || hang.getY(u) > 0)) continue; // what swings or burns keeps nothing dark
      a.fromBufferAttribute(p, u).applyMatrix4(M).sub(lo).multiplyScalar(per); b.fromBufferAttribute(p, v).applyMatrix4(M).sub(lo).multiplyScalar(per); c.fromBufferAttribute(p, w).applyMatrix4(M).sub(lo).multiplyScalar(per);
      if (Math.max(a.x, b.x, c.x) < 0 || Math.max(a.y, b.y, c.y) < 0 || Math.max(a.z, b.z, c.z) < 0 || Math.min(a.x, b.x, c.x) > W || Math.min(a.y, b.y, c.y) > H || Math.min(a.z, b.z, c.z) > D) continue;
      const n = Math.min(400, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) * 1.3)) || 1;
      for (let j = 0; j <= n; j++) for (let k = 0; k <= n - j; k++) { P.copy(a).multiplyScalar(1 - (j + k) / n).addScaledVector(b, j / n).addScaledVector(c, k / n); const x = Math.floor(P.x), y = Math.floor(P.y), z = Math.floor(P.z); if (x >= 0 && y >= 0 && z >= 0 && x < W && y < H && z < D) full[at(x, y, z)] = 1; }
    }
  }
  if (floor) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) { const top = Math.min(H, Math.floor((floor(lo.x + (x + 0.5) / per, lo.z + (z + 0.5) / per) - lo.y) * per)); for (let y = 0; y < top; y++) full[at(x, y, z)] = 1; }
  // from every empty cell beside something, look all ways round for about a unit: the nearer what is in the way, the darker
  const R = Math.round(per * 0.95), out = new Uint8Array(W * H * D), near = (x: number, y: number, z: number) => { for (let k = -2; k <= 2; k++) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = x + i, Y = y + j, Z = z + k; if (X >= 0 && Y >= 0 && Z >= 0 && X < W && Y < H && Z < D && full[at(X, Y, Z)]) return true; } return false; };
  for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (full[at(x, y, z)] || !near(x, y, z)) continue; let s = 0, all = 0;
    for (const [i, j, k] of DIRS) { const l = Math.hypot(i, j, k); all++; for (let m = 1; m * l <= R; m++) { const X = x + i * m, Y = y + j * m, Z = z + k * m; if (X < 0 || Y < 0 || Z < 0 || X >= W || Y >= H || Z >= D) break; if (full[at(X, Y, Z)]) { s += 1 - 0.75 * Math.max(0, (m * l) / R - 0.25); break; } } }
    out[at(x, y, z)] = 1 + (s / all) * 254;
  }
  // a filled cell borrows from its empty neighbours, so that looking between two cells never dips
  const done = out.slice(); for (let z = 1; z < D - 1; z++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (full[at(x, y, z)]) { let s = 0, n = 0; for (const [i, j, k] of DIRS) { const v = out[at(x + i, y + j, z + k)]; if (v) { s += v; n++; } } if (n) done[at(x, y, z)] = s / n; }
  const t = new THREE.Data3DTexture(done, W, H, D); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  shadeEnv.uNook.value = t; shadeEnv.uNookAt.value.copy(lo); shadeEnv.uNookSize.value.set(W / per, H / per, D / per); return { cells: W * H * D, W, H, D };
}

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
/** Marks under whoever is standing about: one wide faint one under the body and one under each low joint, which are its feet whatever its shape. */
export function feet(who: { mesh: THREE.Object3D; wide: number; /** How far out a foot can be. Past that it is a weapon. */ reach?: number }[], floor: (x: number, z: number) => number) {
  const out = shadeEnv.uFeet.value, put: THREE.Vector4[] = [];
  for (const { mesh, wide, reach = 9 } of who) {
    if (!mesh.visible) continue; mesh.updateWorldMatrix(true, true); const mine: THREE.Vector4[] = [];
    const mark = (y: number) => { const up = y - floor(Q.x, Q.z); if (up > 0.22 || up < -0.3 || Math.hypot(Q.x - mesh.position.x, Q.z - mesh.position.z) > reach) return; const r = 0.27 * wide, w = mine.find((v) => Math.hypot(v.x - Q.x, v.z - Q.z) < r * 0.9); if (w) { w.x = (w.x + Q.x) / 2; w.z = (w.z + Q.z) / 2; w.y = Math.min(w.y, y); } else mine.push(new THREE.Vector4(Q.x, y, Q.z, r)); };
    mesh.traverse((o) => {
      const m = o as THREE.SkinnedMesh; if (m.userData.ink || !m.isMesh) return;
      if (m.isSkinnedMesh) for (const [n, v] of ends(m)) { m.skeleton.bones[n].localToWorld(Q.copy(v)); mark(Q.y); } else { o.localToWorld(Q.copy(tip(m.geometry))); mark(Q.y); }
    });
    mesh.getWorldPosition(Q); put.push(new THREE.Vector4(Q.x, floor(Q.x, Q.z), Q.z, 0.72 * wide), ...mine.sort((a, b) => a.y - b.y).slice(0, 8));
  }
  out.forEach((v, i) => { if (put[i]) v.copy(put[i]); else v.set(0, -99, 0, 0); });
}
