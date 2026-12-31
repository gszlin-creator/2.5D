import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { daub, poured, type Place } from '../render/daub';
import { Kit, type Model, box, course, hood, lathe, pane, beam } from '../render/scenery';
import { rng } from '../render/textures';

/* Things to build a town out of when the camera walks about in it. Unlike a room, which is only ever seen from one side,
   everything here has a back, and it is welded in blocks so that what is out of sight costs nothing. */

type V3 = [number, number, number];
export interface Glow { p: THREE.Vector3; c: string; k: number; reach: number; /** How thick the haze looks round it. */ air: number }
export class Town {
  private blocks = new Map<string, THREE.BufferGeometry[]>(); readonly lamps: Glow[] = []; readonly group = new THREE.Group();
  /** solid: things he or the camera could walk into, for the test that says neither does. */
  readonly solid: THREE.Mesh[] = [];
  put(k: Kit | Model, o: Place = {}, far = false) {
    const g = poured(k, o.tint), s = o.s ?? 1; g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(o.x, o.y, o.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.lean ?? 0, o.turn ?? 0, o.tilt ?? 0, 'YXZ')), new THREE.Vector3(s, s, s)));
    // only what was really poured, so that blocks can be joined
    const r = g.drawRange, ix = g.index!, n = Math.min(ix.count, r.count); g.setIndex(new THREE.BufferAttribute(new Uint32Array((ix.array as Uint32Array).slice(r.start, r.start + n)), 1)); g.setDrawRange(0, Infinity);
    g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new THREE.Vector3()), key = far ? `far${Math.round(c.x / 60)}` : `${Math.round(c.x / 9)},${Math.round(c.z / 9)},${o.shadow === false ? 0 : 1}`;
    const list = this.blocks.get(key) ?? []; list.push(g); this.blocks.set(key, list); return this;
  }
  lamp(p: V3, c = '#ffa850', k = 15, reach = 9, air = 0.35) { this.lamps.push({ p: new THREE.Vector3(...p), c, k, reach, air }); return this; }
  /** A post with a lantern on a bracket. */
  post(x: number, y: number, z: number, side = 1, tall = 2.7) {
    this.put(new Kit(0, 0).add('iron', [lathe([[0.02, 0], [0.2, 0.02], [0.18, 0.14], [0.07, 0.22], [0.05, tall], [0.09, tall + 0.05], [0.01, tall + 0.22]], 8), beam([0, tall - 0.12, 0], [side * 0.5, tall + 0.05, 0], 0.045)], { c: '3c4244' }).lantern(side * 0.5, tall, 0, 0.75), { x, y, z }); return this.lamp([x + side * 0.5, y + tall - 0.35, z + 0.1]);
  }
  *done(): Generator<void> {
    for (const [key, list] of this.blocks) { const m = new THREE.Mesh(mergeGeometries(list), daub); list.forEach((g) => g.dispose()); m.geometry.computeBoundingSphere(); m.castShadow = !key.startsWith('far') && key.endsWith('1'); m.receiveShadow = true; this.group.add(m); if (!key.startsWith('far')) this.solid.push(m); yield; }
    this.blocks.clear();
  }
}

export interface House { w: number; d: number; floors: number; storey?: number; seed: number; c: string; trim: string; roof?: 'mansard' | 'spire' | 'dome' | 'flat'; lit?: number; /** Which sides have windows: front, right, back, left. */ sides?: string; /** Doors along the front, by x. */ doors?: number[]; far?: boolean }
/** A town palace: tall storeys, tall windows, a cornice for every floor, and a roof with more roof on it. The middle of its front stands at 0,0,0 and it runs back from there. */
export function palace(h: House) {
  const r = rng(h.seed), H = h.storey ?? 3.1, k = new Kit(0, h.far ? 0 : 0.8), { w, d, floors, c, trim } = h, sides = h.sides ?? 'frbl', lit = h.lit ?? 0.5; let y = 0;
  for (let f = 0; f < floors; f++) {
    const tall = f ? H : H * 1.15, inset = f * 0.09, W = w - inset * 2, D = d - inset * 2;
    k.add('ashlar', course(W, tall, D, 0, y + tall / 2, -d / 2), { c }); k.add('ashlar', [box(W + 0.34, 0.16, D + 0.34, 0, y + tall - 0.02, -d / 2), box(W + 0.18, 0.12, D + 0.18, 0, y + tall - 0.18, -d / 2)], { c: trim });
    for (const [q, name] of [[0, 'f'], [1, 'r'], [2, 'b'], [3, 'l']] as const) {
      if (!sides.includes(name)) continue; const span = q % 2 ? D : W, out = (q % 2 ? W : D) / 2, n = Math.max(1, Math.floor(span / 1.7)), bay = span / n, turn = [0, Math.PI / 2, Math.PI, -Math.PI / 2][q], spin = (g: THREE.BufferGeometry) => g.rotateY(turn).translate(0, 0, -d / 2);
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * bay - span / 2, door = q === 0 && !f && h.doors?.some((a) => Math.abs(a - x) < bay / 2), ww = door ? 1.15 : 0.78, wh = door ? 1.5 : tall * 0.4, wy = y + (door ? 0 : tall * 0.27), on = door || r() < lit, cool = r() < 0.1;
        if (!h.far) k.add('ashlar', spin(hood(ww, wh, 0.12, 0.22, x, wy, out)), { c: trim });
        k.add('wax', spin(pane(ww, wh, x, wy, out + 0.02)), on ? { burn: 'lamp', k: door ? 0.55 : 0.35 + r() * 0.4, c: cool ? '78d8c8' : r() < 0.3 ? 'ff9c4c' : 'ffbc68' } : { c: '16262a' });
        if (!h.far) { k.add('wood', [spin(box(0.05, wh * 1.4, 0.05, x, wy + wh * 0.7, out + 0.04)), spin(box(ww, 0.05, 0.05, x, wy + wh * 0.62, out + 0.04))], { c: '20201e' }); if (!door) k.add('ashlar', spin(box(ww + 0.36, 0.1, 0.24, x, wy - 0.06, out + 0.06)), { c: trim }); if (f === 1 && q === 0 && r() < 0.5) k.add('iron', [spin(box(ww + 0.5, 0.06, 0.6, x, wy - 0.12, out + 0.3)), spin(box(ww + 0.5, 0.05, 0.05, x, wy + 0.45, out + 0.58)), ...Array.from({ length: 7 }, (_, j) => spin(box(0.035, 0.55, 0.035, x + (j / 6 - 0.5) * (ww + 0.45), wy + 0.17, out + 0.58)))], { c: '30383a' }); }
      }
      if (!h.far) k.add('ashlar', [-1, 1].map((e) => spin(course(0.3, tall, 0.14, e * (span / 2 - 0.14), y + tall / 2, out + 0.02))), { c: trim });
    }
    y += tall;
  }
  const R = h.roof ?? 'mansard', top = '34444a';
  if (R === 'mansard') { const rh = H * 0.8, g = new THREE.CylinderGeometry(0.66, 0.735, 1, 4, 1).rotateY(Math.PI / 4).scale(w * 0.96, rh, d * 0.96).translate(0, y + rh / 2, -d / 2); k.add('roof', g, { c: top }).add('ashlar', box(w * 0.93, 0.12, d * 0.93, 0, y + rh, -d / 2), { c: trim });
    const n = Math.max(1, Math.floor(w / 2.4)); for (let i = 0; i < n; i++) for (const z of h.far ? [0] : [0, -d]) { const x = (i + 0.5) * (w / n) - w / 2, s = z ? -1 : 1; k.add('ashlar', box(0.8, 1.2, 0.7, x, y + 0.75, z - s * 0.32), { c: trim }).add('wax', box(0.44, 0.7, 0.04, x, y + 0.75, z + s * 0.05), { burn: 'lamp', k: 0.5, c: 'ffb860' }).add('roof', new THREE.ConeGeometry(0.65, 0.55, 4).rotateY(Math.PI / 4).translate(x, y + 1.6, z - s * 0.3), { c: top }); }
    k.add('ashlar', [-1, 1].map((e) => box(0.5, 1.5, 0.5, e * w * 0.3, y + rh + 0.6, -d * 0.6)), { c }); }
  else if (R === 'spire') k.add('roof', new THREE.ConeGeometry(Math.min(w, d) * 0.62, H * 2.6, h.far ? 6 : 8).translate(0, y + H * 1.3, -d / 2), { c: top }).add('iron', box(0.08, 1.4, 0.08, 0, y + H * 2.6 + 0.5, -d / 2), { c: 'b08c40' });
  else if (R === 'dome') k.add('roof', lathe([[0.02, H * 1.35], [w * 0.2, H * 1.2], [w * 0.4, H * 0.7], [w * 0.47, 0.2], [w * 0.48, 0]], 16, 8).translate(0, y, -d / 2), { c: '3c6460' }).add('iron', lathe([[0.02, 1.3], [0.08, 0.4], [0.3, 0.2], [0.3, 0]], 8).translate(0, y + H * 1.33, -d / 2), { c: 'c09a48' });
  return k;
}
/** Turned stone posts and a rail along them. */
export function rail(a: V3, b: V3, c = '7c8680') {
  const k = new Kit(0, 0), l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(l / 0.42)), turn = -Math.atan2(b[2] - a[2], b[0] - a[0]);
  for (let i = 0; i < n; i++) { const q = (i + 0.5) / n; k.add('ashlar', lathe([[0.1, 0], [0.1, 0.08], [0.05, 0.14], [0.1, 0.32], [0.045, 0.56], [0.09, 0.64], [0.09, 0.7]], 7).translate(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q), { c }); }
  const long = Math.hypot(l, b[1] - a[1]), pitch = Math.atan2(b[1] - a[1], l), slab = (y: number, h: number, w: number) => box(long, h, w, 0, 0, 0, 0, pitch).rotateY(turn).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + y, (a[2] + b[2]) / 2);
  k.add('ashlar', [slab(0.78, 0.15, 0.32), slab(0.03, 0.1, 0.28)], { c }); for (const p of [a, b]) k.add('ashlar', [box(0.36, 1.05, 0.36, p[0], p[1] + 0.5, p[2]), box(0.46, 0.12, 0.46, p[0], p[1] + 1.06, p[2])], { c }); return k;
}
/** Paving laid slab by slab, each one shape and one shade. */
export function paving(x0: number, x1: number, z0: number, z1: number, y: number, seed: number, c = ['6f716c', '7b7a72', '666a68', '82796c'], size = 1.15) {
  const r = rng(seed), k = new Kit(0, 0); let row = 0; for (let z = z0; z < z1 - 0.01; z += size * 0.8, row++) { const deep = Math.min(size * 0.8, z1 - z); for (let x = x0 - (row % 2) * size * 0.5; x < x1 - 0.01; ) { const w = size * (0.75 + r() * 0.6), a = Math.max(x0, x), b = Math.min(x1, x + w); if (b - a > 0.05) k.add('rock', box(b - a - 0.035, 0.3, deep - 0.035, (a + b) / 2, y - 0.15 - r() * 0.012, z + deep / 2), { c: c[Math.floor(r() * c.length)] }); x += w; } }
  return k.add('dirt', box(x1 - x0, 0.2, z1 - z0, (x0 + x1) / 2, y - 0.16, (z0 + z1) / 2), { c: '2a2c2a' });
}
