import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { RegionId, WorkId } from '../sim/data';
import { noiseTile, rng } from './textures';
import { TALL, height, roadZ } from './world';

/* Where he works when he is not fighting: a jetty, a seam in a pit wall, and the inside of his own sack. A site stands
   in the same world as the road, borrows its lights, and holds no rules. A new place is one entry in SITES. */

export interface Site {
  group: THREE.Group;
  /** The road region round it, or none for a room of its own. */
  region: RegionId | null;
  /** Where he stands, which way he faces, and [yaw, pitch, zoom] of the camera. look: where it aims, from his feet. */
  spot: THREE.Vector3; turn: number; shot: readonly [number, number, number]; look: THREE.Vector3;
  /** Two lamps: position and strength. */
  lights: [THREE.Vector3, number, number][];
  /** How wide a patch is kept clear of plants. */
  clear: number;
  /** k runs 0..1 to the next haul. */
  update(t: number, k: number): void;
  /** Something that wears away with every haul, n being hauls so far. Live, it says where the piece came off and whether that was the last one. */
  wear?(n: number, live: boolean): { at: THREE.Vector3; through: boolean } | null;
}

const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0, rz = 0) => new THREE.BoxGeometry(w, h, d).rotateZ(rz).rotateY(ry).translate(x, y, z);
const tube = (a: number, b: number, h: number, x: number, y: number, z: number, n = 9) => new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z);
const lam = (color: number) => new THREE.MeshLambertMaterial({ color });
const grain = (c: string[], w = 32, h = 16, n = 3) => new THREE.MeshLambertMaterial({ map: noiseTile(c, w, h, n) });
const glowing = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false });
const adder = (group: THREE.Group) => (g: THREE.BufferGeometry | THREE.BufferGeometry[], m: THREE.Material, cast = true) => {
  const x = new THREE.Mesh(Array.isArray(g) ? mergeGeometries(g.map((q) => (q.index ? q.toNonIndexed() : q))) : g, m); x.castShadow = x.receiveShadow = cast; group.add(x); return x;
};
/** A stone or a lump of something, never twice the same. */
function lump(r: number, x: number, y: number, z: number, seed: number, flat = 0.8) {
  const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.78 + 0.4 * Math.abs(Math.sin(p.getX(i) * 7 / r + seed) * Math.cos(p.getY(i) * 5 / r + p.getZ(i) * 6 / r + seed)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * flat, p.getZ(i) * k); }
  g.computeVertexNormals(); return g.translate(x, y, z);
}

function quay(): Site {
  const group = new THREE.Group(), add = adder(group), x0 = 61, z0 = -9.4, wood = grain(['4a3228', '5e4234', '745440', '3a2822']), dark = grain(['2c201c', '3a2a24', '463430']), tallow = new THREE.MeshLambertMaterial({ color: 0xc8b484, emissive: 0x4a2c10 }), iron = lam(0x34363e), r = rng(8);
  // the jetty, one board at a time, none of them the same length
  for (let i = 0; i < 26; i++) add(box(2.5 + r() * 0.5, 0.11, 0.33, (r() - 0.5) * 0.2, (r() - 0.5) * 0.05, 7.4 - i * 0.36, (r() - 0.5) * 0.06, (r() - 0.5) * 0.02), i % 5 === 2 ? dark : wood);
  add([-1.15, 1.15].flatMap((x) => [7, 4.4, 1.8, -1.2].map((z) => tube(0.13, 0.15, 3.2, x, -0.75, z, 7))), dark);
  add([tube(0.16, 0.16, 0.12, -1.15, 0.9, -1.2, 7), tube(0.16, 0.16, 0.12, -1.15, 0.9, 1.8, 7)], iron);
  // rendered down, poured and stacked: the reason for the name and the smell
  const candles: [number, number, number, number][] = []; for (let i = 0; i < 17; i++) { const c = i % 3; candles.push([[-0.95, -0.85, 0.95][c] + (r() - 0.5) * 0.35, 0.16 + r() * 0.34, [-1.2, 2.2, 2.9][c] + (r() - 0.5) * 0.7, 0.06 + r() * 0.05]); }
  add(candles.map(([x, h, z, w]) => tube(w * 0.8, w * 1.25, h, x, 0.05 + h / 2, z, 7)), tallow);
  const flames = candles.map(([x, h, z]) => { const f = add(new THREE.ConeGeometry(0.045, 0.17, 5).translate(0, 0.08, 0), glowing(3, 1.7, 0.6), false); f.position.set(x, h + 0.06, z); return f; });
  // barrels of what he has caught, and of what he said he had
  add([tube(0.36, 0.32, 0.8, -0.85, 0.45, 0.6), tube(0.36, 0.32, 0.8, -0.75, 0.45, 3.9)], wood); add([0.25, 0.68].flatMap((y) => [tube(0.38, 0.38, 0.07, -0.85, y, 0.6), tube(0.38, 0.38, 0.07, -0.75, y, 3.9)]), iron);
  const scale = lam(0x7c98a0); add([0, 1, 2, 3].map((i) => new THREE.SphereGeometry(0.17, 7, 5).scale(0.6, 0.45, 1.5).rotateY(i * 1.3).rotateX(0.4).translate(-0.85 + Math.cos(i * 1.6) * 0.14, 0.9 + i * 0.03, 0.6 + Math.sin(i * 1.6) * 0.14)), scale);
  // a boat that floats out of habit
  const boat = new THREE.Group(); boat.position.set(-3.1, -0.42, -0.3); boat.rotation.y = 0.35; group.add(boat); const put = adder(boat);
  const hull = new THREE.CylinderGeometry(0.75, 0.42, 0.62, 12, 1, true).scale(1, 1, 2.1); put(hull, new THREE.MeshLambertMaterial({ map: dark.map, side: THREE.DoubleSide })); put(new THREE.CircleGeometry(0.62, 12).rotateX(-Math.PI / 2).scale(1, 1, 2.1).translate(0, -0.08, 0), dark); put([box(1.35, 0.08, 0.3, 0, 0.14, 0.45), box(1.2, 0.08, 0.28, 0, 0.14, -0.6)], wood); put(box(0.06, 0.06, 2.6, 0.35, 0.3, 0, 0.2), wood);
  // the lamp over the water, which is what brings them up
  add([tube(0.07, 0.09, 3.6, 1.2, 1.6, -2.1, 6), box(1.1, 0.09, 0.09, 1.65, 3.3, -2.1), box(0.05, 0.4, 0.05, 2.1, 3.1, -2.1)], iron); add(box(0.3, 0.4, 0.3, 2.1, 2.75, -2.1), glowing(3.2, 1.9, 0.8), false); add([box(0.38, 0.06, 0.38, 2.1, 2.98, -2.1), box(0.38, 0.06, 0.38, 2.1, 2.52, -2.1)], iron);
  const line = add(new THREE.CylinderGeometry(0.012, 0.012, 1, 4), glowing(0.7, 0.75, 0.6), false), float = add([new THREE.SphereGeometry(0.1, 8, 6), box(0.03, 0.26, 0.03, 0, 0.13, 0)], new THREE.MeshLambertMaterial({ color: 0xc43824, emissive: 0x501008 }));
  const rings = [0, 1].map(() => add(new THREE.RingGeometry(0.42, 0.47, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9cdcd0, transparent: true, depthWrite: false }), false));
  // old pillars, standing in it since before it was wet
  const stone = grain(['3c4c50', '4a5a5c', '56666a', '2e3c42'], 32, 32, 2); stone.flatShading = true;
  add([[-4.6, -4.2, 0.9], [-0.9, -5.6, 1.05], [4.2, -4.6, 0.95], [8.6, -5.2, 1.1], [-9, -5, 1]].map(([x, z, k]) => TALL.column().scale(k, k, k).translate(x, -0.9, z)), stone);
  group.position.set(x0, 0.28, z0);
  const tip = new THREE.Vector3(1.92, 1.02, 0.12), end = new THREE.Vector3(), d = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  return {
    group, region: 'undercroft', spot: new THREE.Vector3(x0 + 0.35, 0.34, z0), turn: Math.PI / 2, shot: [0.5, 0.3, 0.9], look: new THREE.Vector3(0.75, 1.0, -0.2), clear: 0,
    lights: [[new THREE.Vector3(x0 + 2.1, 2.9, z0 - 1.7), 0xffc080, 13], [new THREE.Vector3(x0 - 0.8, 1.2, z0 + 1.6), 0xffa860, 6]],
    update(t, k) {
      // the float nods, nods, and goes under just before the catch
      const bite = Math.max(0, (k - 0.86) / 0.14), y = -0.5 + Math.sin(t * 1.7) * 0.03 - bite * 0.22 * (0.6 + 0.4 * Math.sin(t * 30));
      end.set(2.75, y, 0.25); float.position.copy(end); d.copy(end).sub(tip); line.position.copy(tip).addScaledVector(d, 0.5); line.scale.y = d.length(); line.quaternion.setFromUnitVectors(UP, d.normalize());
      rings.forEach((q, i) => { const p = (t * (0.35 + bite) + i * 0.5) % 1; q.position.set(2.75, -0.5, 0.25); q.scale.setScalar(0.4 + p * 2.2); (q.material as THREE.MeshBasicMaterial).opacity = (1 - p) * (0.35 + bite * 0.5); });
      line.visible = float.visible = k > 0.14;
      flames.forEach((f, i) => f.scale.set(1, 1 + Math.sin(t * 11 + i * 2) * 0.16, 1)); boat.position.y = -0.42 + Math.sin(t * 0.9) * 0.04; boat.rotation.z = Math.sin(t * 0.7) * 0.05;
    },
  };
}

/** Loads to a whole face of the pit. */
const FACE = 42;

function seam(): Site {
  const group = new THREE.Group(), add = adder(group), x0 = 33, z0 = roadZ(33), rock = grain(['4a3c38', '5c4a42', '6e584c', '3a2e2c'], 32, 32, 2), wood = grain(['4a3022', '60402c', '755238']), iron = grain(['3c3c44', '4c4a50', '6a4a38', '2c2c34'], 16, 16, 2), brass = new THREE.MeshLambertMaterial({ color: 0xc8922c, emissive: 0x3a2004 }), r = rng(21);
  rock.flatShading = true;
  // a wall of other people's leavings, packed so long that it thinks it is stone
  const wall: THREE.BufferGeometry[] = []; for (let i = 0; i < 24; i++) { const a = i / 24, h = r() * 3.4, z = 0.9 - a * 5.2 + (r() - 0.5) * 0.8, back = Math.abs(z) < 1.9 && h < 3 ? 1.15 : 0; wall.push(lump(0.75 + r() * 0.75, 2.1 + back + r() * 1.3 + a * 0.9 + h * 0.14, h - 0.1, z, i, 0.9)); } add(wall, rock);
  // what is packed in behind the face: pipes, brass, and whoever was digging here before
  const bits: THREE.BufferGeometry[] = [], gilt: THREE.BufferGeometry[] = [], bones: THREE.BufferGeometry[] = [], holes: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 34; i++) { const h = 0.2 + r() * 2.5, z = 1.1 - r() * 3.2, x = 1.72 + h * 0.1 + r() * 0.25, turn = r() * 3; (i % 2 ? bits : gilt).push(i % 4 === 0 ? new THREE.TorusGeometry(0.2 + r() * 0.12, 0.05, 5, 10).rotateY(turn).toNonIndexed().translate(x, h, z) : i % 4 === 1 ? tube(0.05, 0.05, 0.7 + r() * 0.5, 0, 0, 0, 6).rotateZ(1 + r()).rotateY(turn).translate(x, h, z) : box(0.3, 0.2, 0.26, x, h, z, turn, r())); }
  for (const [h, z, q] of [[0.75, 0.1, 0.2], [1.75, -0.65, -0.3], [1.35, 0.8, 0.5]]) {
    const put = (g: THREE.BufferGeometry) => g.rotateX(q).translate(1.62 + h * 0.1, h, z);
    bones.push(put(new THREE.SphereGeometry(0.2, 9, 7).scale(1, 0.95, 0.9)), put(box(0.18, 0.12, 0.2, -0.06, -0.2, 0))); for (const e of [-0.075, 0.075]) holes.push(put(new THREE.SphereGeometry(0.052, 6, 5).translate(-0.18, 0, e)));
  }
  for (let i = 0; i < 9; i++) { const h = 0.3 + r() * 2.1, z = 0.9 - r() * 2.4, q = r() * 3; bones.push(tube(0.035, 0.035, 0.5, 0, 0, 0, 6).rotateX(q).translate(1.6 + h * 0.1, h, z)); for (const e of [-0.25, 0.25]) bones.push(new THREE.SphereGeometry(0.06, 6, 5).translate(0, e, 0).rotateX(q).translate(1.6 + h * 0.1, h, z)); }
  add(bits, iron); add(gilt, brass); add(bones, lam(0xc8b890)); add(holes, lam(0x120c0c));
  // the face itself: one lump comes away with every load, the ones his pick can reach going first
  const lumps = Array.from({ length: FACE }, (_, i) => {
    const row = Math.floor(i / 7), h = 0.22 + row * 0.44 + (r() - 0.5) * 0.12, z = -1.35 + (i % 7) * 0.42 + (row % 2) * 0.2 + (r() - 0.5) * 0.1, m = add(lump(0.37 + r() * 0.07, 0, 0, 0, i + 40, 0.86), rock);
    const home = new THREE.Vector3(1.27 + h * 0.11 + r() * 0.1, h, z); m.position.copy(home); m.rotation.set(r() * 6, r() * 6, r() * 6); return { m, home, order: Math.hypot(h - 0.9, z) + r() * 0.35 };
  }).sort((a, b) => a.order - b.order);
  let gone = 0, fall = 9, clock = 0;
  // props holding up the part he has not got to yet
  add([box(0.24, 3.7, 0.24, 1.0, 1.75, -1.9, 0.1, 0.05), box(0.24, 3.7, 0.24, 3.6, 1.75, 1.5, 0, -0.04), box(4.2, 0.26, 0.28, 2.4, 3.6, -0.3, 0.9), box(0.2, 1.7, 0.2, 1.5, 2.95, -1.5, 0.9, 0.75)], wood);
  // the furnace: open, roaring, and nobody's job to put out
  const fx = -2.7, fz = -3.1; add([tube(1.15, 1.45, 2.6, fx, 1.2, fz, 12), tube(0.55, 0.95, 1.5, fx, 3.2, fz, 10), tube(0.62, 0.62, 0.2, fx, 3.95, fz, 10)], rock); add([tube(1.24, 1.28, 0.16, fx, 1.9, fz, 12), tube(1.44, 1.46, 0.16, fx, 0.5, fz, 12), box(1.25, 0.16, 0.5, fx + 0.35, 0.42, fz + 1.25, 0.25)], iron);
  const mouth = add(new THREE.CircleGeometry(0.62, 14).scale(1, 0.85, 1).rotateY(0.28).translate(fx + 0.4, 1.02, fz + 1.36), glowing(4, 1.5, 0.35), false); add([-0.35, 0, 0.35].map((x) => box(0.07, 1.05, 0.07, fx + 0.41 + x, 1.02, fz + 1.44 - x * 0.28)), iron);
  // the cart, and the rails it no longer meets
  add([box(6, 0.07, 0.09, -2.4, 0.06, 1.55, 0.05), box(6, 0.07, 0.09, -2.4, 0.06, 2.25, 0.05)], iron); add(Array.from({ length: 8 }, (_, i) => box(0.2, 0.06, 1.15, -5 + i * 0.75, 0.03, 1.9, 0.05)), wood);
  add([box(1.45, 0.75, 0.95, -2.1, 0.75, 1.9, 0.05), box(1.6, 0.1, 1.1, -2.1, 1.12, 1.9, 0.05)], wood); add([-0.5, 0.5].flatMap((x) => [-0.45, 0.45].map((z) => new THREE.CylinderGeometry(0.22, 0.22, 0.1, 10).rotateX(Math.PI / 2).translate(-2.1 + x, 0.27, 1.9 + z))), iron);
  add(Array.from({ length: 9 }, (_, i) => lump(0.2 + r() * 0.12, -2.65 + (i % 3) * 0.5, 1.2 + (i > 5 ? 0.12 : 0), 1.62 + Math.floor(i / 3) * 0.24, i)), iron); add([lump(0.16, -2.2, 1.42, 1.9, 3), lump(0.13, -1.7, 1.33, 2.1, 5)], brass);
  add(Array.from({ length: 16 }, (_, i) => lump(0.1 + r() * 0.16, 0.7 + r() * 1.0, 0.06, -0.9 + r() * 2.2, i * 3)), rock);
  const lamp = add(box(0.24, 0.32, 0.24, 1.0, 2.75, -1.55), glowing(3.2, 1.7, 0.6), false); add([box(0.05, 0.5, 0.05, 1.0, 3.12, -1.55), box(0.31, 0.06, 0.31, 1.0, 2.93, -1.55)], iron);
  // the rest of the pit, propped up by the same three beams since anyone can remember
  add([[-7.5, -6.4, 0.3], [0.6, -7.2, -0.2], [6.4, -6.2, 0.2]].map(([x, z, q]) => TALL.frame().rotateY(q).translate(x, height(x0 + x, z0 + z), z)), wood);
  group.position.set(x0, 0, z0);
  return {
    group, region: 'pit', spot: new THREE.Vector3(x0, 0.02, z0), turn: Math.PI / 2 - 0.12, shot: [-0.28, 0.27, 0.92], look: new THREE.Vector3(0.3, 1.15, -0.3), clear: 5,
    lights: [[new THREE.Vector3(x0 - 1.7, 1.5, z0 - 0.7), 0xff8838, 11], [new THREE.Vector3(x0 + 0.6, 2.7, z0 - 0.4), 0xffc890, 6]],
    wear(n, live) {
      const was = lumps[gone % FACE], left = n % FACE, through = live && left === 0;
      // the pit fills its own holes: when he gets through, the next face comes down from above
      if (through) fall = -1.1; else if (!live) fall = 9;
      gone = left; lumps.forEach((l, i) => { l.m.visible = i >= gone && !through; });
      return live ? { at: was.home.clone().add(group.position), through } : null;
    },
    update(t, k) {
      const dt = Math.min(0.05, Math.max(0, t - clock)); clock = t; fall += dt;
      const blow = (k * 3) % 1, hits = Math.floor(k * 3);
      lumps.forEach((l, i) => {
        if (fall < 2) { const q = fall - (l.home.y * 0.16 + (i % 5) * 0.04), d = Math.max(0, 0.42 - q) / 0.42; l.m.visible = q > 0; l.m.position.copy(l.home); l.m.position.y += (1 - (1 - d) ** 2) * 3.4; }
        // the next to go works loose a little with each blow
        else if (i === gone) { l.m.position.copy(l.home); l.m.position.x -= hits * 0.05; l.m.position.z += hits && blow < 0.12 ? Math.sin(t * 90) * 0.03 : 0; } else l.m.position.copy(l.home);
      });
      const q = 1 + Math.sin(t * 13) * 0.12 + Math.sin(t * 31) * 0.08; (mouth.material as THREE.MeshBasicMaterial).color.setRGB(4 * q, 1.5 * q, 0.35); lamp.rotation.y = 0;
    },
  };
}

function sack(): Site {
  const group = new THREE.Group(), add = adder(group), x0 = 5, wood = grain(['4a2e20', '62402c', '7a5238', '583624']), dark = grain(['2e1e18', '3c2820', '4a3228']), iron = lam(0x3c3e4a), brass = lam(0xb8862c), red = lam(0x7c2428), bone = lam(0xc8b488), r = rng(5);
  // sackcloth from floor to roof, sagging between bent timbers
  const cloth = grain(['6c4a2c', '745030', '7c5634', '664628'], 48, 48, 0.5); cloth.map!.repeat.set(11, 7); cloth.side = THREE.DoubleSide;
  const deep = (x: number, v: number) => { const bend = Math.min(1, Math.max(0, (v - 3.4) / 5)); return [v - bend * bend * 3.2, -3.6 + bend * bend * 6 + Math.max(0, Math.abs(x) - 3.5) ** 2 * 0.3]; };
  const wall = new THREE.PlaneGeometry(20, 12, 70, 30), p = wall.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = p.getY(i) + 6, [y, z] = deep(x, v); p.setXYZ(i, x, y, z - Math.cos((x / 2.6) * Math.PI) * 0.13 - Math.sin(x * 1.9 + v) * 0.07); }
  wall.computeVertexNormals(); add(wall, cloth);
  const ribs: THREE.BufferGeometry[] = []; for (const x of [-6.5, -3.9, -1.3, 1.3, 3.9, 6.5]) for (let i = 0; i < 8; i++) { const v = i * 1.1, [y, z] = deep(x, v), b = Math.min(1, Math.max(0, (v - 3.4) / 5)); ribs.push(box(0.28, 1.25, 0.24).rotateX(b * 1.1).translate(x, y + 0.5, z + 0.2)); } add(ribs, wood);
  for (const [x, y, w, c] of [[-2.6, 2.7, 1.2, 0x7c2c30], [2.7, 3.0, 1.0, 0x4c5838], [0.2, 3.3, 0.8, 0x8c6c34]]) { const m = add(box(w, w * 0.85, 0.05, x, y, deep(x, y)[1] + 0.14, 0, 0.1), lam(c)); m.castShadow = false; add(Array.from({ length: 10 }, (_, i) => box(0.04, 0.16, 0.03, x - w / 2 + 0.06 + (i % 5) * (w - 0.12) / 4, y + (i < 5 ? 1 : -1) * w * 0.43, deep(x, y)[1] + 0.18, 0, 0.1)), bone); }
  for (let i = 0; i < 13; i++) add(box(20, 0.1, 0.72, (r() - 0.5) * 1.4, -0.05, -3.9 + i * 0.74), i % 4 === 1 ? dark : wood);
  // the bench and what is on it
  add([box(1.1, 0.75, 0.85, 1.25, 0.37, 0)], dark); add([box(0.62, 0.24, 0.4, 1.25, 0.87, 0), box(1.0, 0.2, 0.44, 1.25, 1.03, 0), new THREE.ConeGeometry(0.17, 0.5, 8).rotateZ(Math.PI / 2).translate(0.62, 1.04, 0)], iron);
  const piece = add([box(0.62, 0.05, 0.26, 1.2, 1.16, 0, 0.15)], new THREE.MeshBasicMaterial({ color: 0xff7020 }), false);
  // the stove, and a pipe that goes somewhere
  add([box(1.5, 0.12, 1.2, -1.75, 0.06, -2.1)], grain(['4a4648', '5c5854', '3a383c'])); add([box(1.1, 1.05, 0.8, -1.75, 0.72, -2.1), box(1.25, 0.1, 0.94, -1.75, 1.28, -2.1), tube(0.14, 0.14, 4.5, -1.5, 3.4, -2.25), tube(0.19, 0.19, 0.12, -1.5, 2.3, -2.25)], iron);
  const fire = add(box(0.68, 0.5, 0.04, -1.75, 0.68, -1.7), glowing(3.6, 1.4, 0.35), false); add([-0.22, 0, 0.22].map((x) => box(0.05, 0.54, 0.05, -1.75 + x, 0.68, -1.66)), iron); add([new THREE.SphereGeometry(0.22, 9, 7).translate(-1.95, 1.5, -2), tube(0.04, 0.04, 0.12, -1.95, 1.74, -2)], brass);
  // shelves of things that will come in useful
  add([box(2.6, 0.1, 0.5, 2.7, 1.5, -2.7), box(2.6, 0.1, 0.5, 2.7, 2.35, -2.7), box(0.12, 2.7, 0.5, 1.4, 1.3, -2.7), box(0.12, 2.7, 0.5, 4.0, 1.3, -2.7)], dark);
  add([tube(0.13, 0.15, 0.34, 1.8, 1.72, -2.65), tube(0.1, 0.13, 0.26, 3.0, 2.53, -2.65), box(0.34, 0.26, 0.28, 3.6, 1.68, -2.65)], brass); add([tube(0.14, 0.14, 0.3, 2.2, 1.7, -2.65), box(0.4, 0.12, 0.3, 2.1, 2.46, -2.65, 0.2), box(0.36, 0.1, 0.28, 2.12, 2.57, -2.65)], red); add([new THREE.SphereGeometry(0.16, 9, 7).translate(2.7, 1.72, -2.6), box(0.18, 0.1, 0.15, 2.7, 1.59, -2.52), new THREE.SphereGeometry(0.15, 9, 7).translate(3.55, 2.57, -2.6)], bone);
  // scrap in a heap, sorted by where it landed
  add(Array.from({ length: 22 }, (_, i) => i % 3 ? lump(0.13 + r() * 0.15, -2.6 - r() * 1.3, 0.1 + r() * 0.35, -0.6 + r() * 1.3, i) : box(0.4, 0.07, 0.12, -2.6 - r() * 1.2, 0.2 + r() * 0.4, -0.6 + r() * 1.3, r() * 3, r())), iron); add([lump(0.15, -2.9, 0.5, 0.2, 2), lump(0.12, -3.3, 0.42, 0.5, 4), new THREE.TorusGeometry(0.22, 0.05, 5, 10).rotateX(1.2).toNonIndexed().translate(-2.75, 0.5, -0.1)], brass);
  add([box(1.1, 0.7, 0.8, 3.6, 0.35, 1.6, 0.4), box(0.8, 0.5, 0.65, 3.7, 0.95, 1.55, 0.1), tube(0.32, 0.36, 0.8, -4.1, 0.4, 1.9)], wood);
  // the lamp overhead
  const lamp = new THREE.Group(); lamp.position.set(0.4, 5.2, -0.8); group.add(lamp); const hang = adder(lamp); hang([box(0.04, 1.8, 0.04, 0, -0.9, 0), box(0.4, 0.07, 0.4, 0, -1.8, 0), box(0.4, 0.07, 0.4, 0, -2.36, 0)], iron); hang(box(0.28, 0.48, 0.28, 0, -2.08, 0), glowing(3.4, 2, 0.9), false);
  group.position.set(x0, 0, 0);
  return {
    group, region: null, spot: new THREE.Vector3(x0, 0.02, 0), turn: Math.PI / 2 - 0.2, shot: [-0.16, 0.24, 0.92], look: new THREE.Vector3(0.1, 1.2, -0.3), clear: 0,
    lights: [[new THREE.Vector3(x0 + 0.3, 3.0, 0.9), 0xffd0a0, 11], [new THREE.Vector3(x0 - 1.5, 1.0, -0.9), 0xff8840, 7]],
    update(t, k) { const q = 1 + Math.sin(t * 12) * 0.12 + Math.sin(t * 29) * 0.07; (fire.material as THREE.MeshBasicMaterial).color.setRGB(3.6 * q, 1.4 * q, 0.35); (piece.material as THREE.MeshBasicMaterial).color.setRGB(2.6 - k * 1.5, 0.75 - k * 0.45, 0.16); lamp.rotation.z = Math.sin(t * 0.9) * 0.03; },
  };
}

export const SITES: Record<WorkId, () => Site> = { forage: quay, dig: seam, tinker: sack };
