import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { daub, poured, type Place } from '../render/daub';
import { Kit, type Model, box, lathe, beam } from '../render/scenery';
import { Cells, type Nook } from '../render/shade';
import { rng } from '../render/textures';

/* Things to build a town out of when the camera walks about in it. Unlike a room, which is only ever seen from one side,
   everything here has a back, and it is welded in blocks so that what is out of sight costs nothing. */

type V3 = [number, number, number];
export interface Glow { p: THREE.Vector3; c: string; k: number; reach: number; /** How thick the haze looks round it. */ air: number }
/** Nothing here is quite straight any more: walls belly, floors dip. Windows go with them. */
function settle(g: THREE.BufferGeometry, k: number, seed: number) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = Math.min(1, Math.max(0, y) / 3); p.setXYZ(i, x + Math.sin(y * 0.42 + seed) * 0.11 * k * up, y + Math.sin(x * 0.62 + z * 0.3 + seed * 1.3) * 0.075 * k * up, z + Math.sin(y * 0.8 + x * 0.36 + seed) * 0.07 * k * up); } }
export class Town {
  private blocks = new Map<string, THREE.BufferGeometry[]>(); readonly lamps: Glow[] = []; readonly group = new THREE.Group();
  /** solid: things he or the camera could walk into, for the test that says neither does. */
  readonly solid: THREE.Mesh[] = [];
  put(k: Kit | Model, o: Place = {}, far = false, sag = 0) {
    const g = poured(k, o.tint), s = o.s ?? 1; if (sag) settle(g, sag, (o.x ?? 0) * 1.7); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(o.x, o.y, o.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.lean ?? 0, o.turn ?? 0, o.tilt ?? 0, 'YXZ')), new THREE.Vector3(s, s, s)));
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
  /** The soft shade where things meet. It is part of every town: all it has to be told is which part he walks through. ease: see Cells. ready: the same, worked out beforehand, if it is to hand. */
  nook: Nook | null = null;
  *done(lo: THREE.Vector3, hi: THREE.Vector3, ease?: (x: number, y: number, z: number, v: number) => number, ready?: () => Uint8Array | undefined): Generator<void> {
    { const cells = new Cells(lo, hi); this.nook = cells.kept(ready?.()); if (!this.nook) { for (const [key, list] of this.blocks) if (!key.startsWith('far') && key.endsWith('1')) for (const g of list) yield* cells.stand(g); this.nook = yield* cells.done(ease); } }
    for (const [key, list] of this.blocks) { const m = new THREE.Mesh(mergeGeometries(list), daub); list.forEach((g) => g.dispose()); m.geometry.computeBoundingSphere(); m.castShadow = !key.startsWith('far') && key.endsWith('1'); m.receiveShadow = true; this.group.add(m); if (!key.startsWith('far')) this.solid.push(m); yield; }
    this.blocks.clear();
  }
}

/** Paving laid slab by slab, each one shape and one shade. */
export function paving(x0: number, x1: number, z0: number, z1: number, y: number, seed: number, c = ['6f716c', '7b7a72', '666a68', '82796c'], size = 1.15) {
  const r = rng(seed), k = new Kit(0, 0); let row = 0; for (let z = z0; z < z1 - 0.01; z += size * 0.8, row++) { const deep = Math.min(size * 0.8, z1 - z); for (let x = x0 - (row % 2) * size * 0.5; x < x1 - 0.01; ) { const w = size * (0.75 + r() * 0.6), a = Math.max(x0, x), b = Math.min(x1, x + w); if (b - a > 0.05) k.add('carved', box(b - a - 0.035, 0.3, deep - 0.035, (a + b) / 2, y - 0.15 - r() * 0.012, z + deep / 2), { c: c[Math.floor(r() * c.length)] }); x += w; } }
  return k.add('dirt', box(x1 - x0, 0.2, z1 - z0, (x0 + x1) / 2, y - 0.16, (z0 + z1) / 2), { c: '2a2c2a' });
}
