import * as THREE from 'three';
import type { RegionId, WorkId } from '../sim/data';
import type { View } from './lens';
import { type Item, model } from './models';
import { type Building, quay, seam } from './painted';
import { Kit, type Model, Pour, ball, box, course, lathe, limb, staves, tube } from './scenery';
import { scenery } from './surface';
import { rng } from './textures';
import type { Plot } from './world';

/* Where he works when he is not fighting: a jetty and a seam in a pit wall (painted.ts), and the inside of his own sack.
   A site holds no rules. One with a `view` is seen through the Lens. A new place is one entry in SITES. */

export interface Site {
  group: THREE.Group;
  /** The road region round it, or none for a room of its own. */
  region: RegionId | null;
  /** Where he stands, which way he faces, and [yaw, pitch, zoom] of the camera. look: where it aims, from his feet. */
  spot: THREE.Vector3; turn: number; shot: readonly [number, number, number]; look: THREE.Vector3;
  /** Two lamps: position and strength. None for a site with a view. */
  lights: [THREE.Vector3, number, number][];
  /** What it asks of the ground round it, and the small lights it brings. */
  plot: Plot;
  /** How wide a patch is kept clear of plants. */
  clear: number;
  /** k runs 0..1 to the next haul. rod is the end of his rod, where he is a solid figure and holds one. */
  update(t: number, k: number, rod?: THREE.Vector3 | null): void;
  /** Seen through the Lens: how. He is then a solid figure, and the site brings all of its own light. */
  view?: View;
  /** Told the size of the picture in its own pixels. */
  resize?(w: number, h: number): void;
  /** Where a fish comes up, from his feet. */
  catch?: THREE.Vector3;
  /** Something that wears away with every haul, n being hauls so far. Live, it says where the piece came off and whether that was the last one. */
  wear?(n: number, live: boolean): { at: THREE.Vector3; through: boolean } | null;
}

/** Pours a site's own scenery into one mesh. */
class Yard {
  readonly group = new THREE.Group(); readonly pour: Pour;
  constructor(readonly at: THREE.Vector3, private tint: THREE.Color, corners = 60000) { this.pour = new Pour(corners); this.group.position.copy(at); }
  put(id: Item | Kit, x = 0, y = 0, z = 0, o: Parameters<Pour['put']>[5] = {}) { const m: Model = typeof id === 'string' ? model(id) : id.done(); if (!this.pour.put(m, x, y, z, 0, { ...o, stone: this.tint })) console.warn('no room for', id); return this; }
  done() { this.pour.pour(); for (const l of [...this.pour.lights, ...this.pour.shades]) { l.x += this.at.x; l.z += this.at.z; } for (const l of this.pour.lights) l.y += this.at.y; const m = new THREE.Mesh(this.pour.geometry, scenery); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); return this.pour; }
}
/** Something that moves on its own. */
function part(k: Kit, tint = new THREE.Color(1, 1, 1)) { const m = k.done(), p = new Pour(m.pos.length / 3); p.put(m, 0, 0, 0, 0, { stone: tint }); p.pour(); const x = new THREE.Mesh(p.geometry, scenery); x.castShadow = x.receiveShadow = true; return x; }
const OAK = '6a4a34', DARK = '48342a', PALE = '8a6a4a', RUST = '80523a', GILT = 'd09a40', RED = '8a2c26';

function sack(): Site {
  const x0 = 5, s = new Yard(new THREE.Vector3(x0, 0, 0), new THREE.Color('#8a7a72'), 70000), { group } = s, r = rng(5);
  // sackcloth from floor to roof, sagging between bent timbers
  const deep = (x: number, v: number) => { const bend = Math.min(1, Math.max(0, (v - 3.4) / 5)); return [v - bend * bend * 3.2, -3.6 + bend * bend * 6 + Math.max(0, Math.abs(x) - 3.5) ** 2 * 0.3]; };
  const wall = new THREE.PlaneGeometry(20, 12, 90, 40), p = wall.attributes.position, uv = wall.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = p.getY(i) + 6, [y, z] = deep(x, v); p.setXYZ(i, x, y, z - Math.cos((x / 2.6) * Math.PI) * 0.16 - Math.sin(x * 1.9 + v) * 0.08 - Math.sin(x * 5.3 + v * 0.7) * 0.035); uv.setXY(i, x, v); }
  wall.computeVertexNormals(); const room = new Kit(0, 0).add('cloth', wall, { c: 'a87848' });
  for (const x of [-6.5, -3.9, -1.3, 1.3, 3.9, 6.5]) room.add('bark', limb(Array.from({ length: 8 }, (_, i) => { const [y, z] = deep(x, i * 1.15); return [x + Math.sin(i * 2.1 + x) * 0.07, y - 0.1, z + 0.14] as const; }), [0.2, 0.17, 0.15, 0.13], 9, 3), { c: '7a563a' });
  for (const [x, y, w, c] of [[-2.6, 2.9, 1.2, RED], [2.7, 3.35, 1.0, '5c6c40'], [0.2, 3.3, 0.8, 'a87c3c'], [-5.2, 1.6, 1.1, '4c5c70']] as const) { room.add('cloth', box(w, w * 0.85, 0.05, x, y, deep(x, y)[1] + 0.18, 0, 0.1), { c }).add('cloth', Array.from({ length: 14 }, (_, i) => box(0.035, 0.17, 0.03, x - w / 2 + 0.06 + ((i % 7) * (w - 0.12)) / 6, y + (i < 7 ? 1 : -1) * w * 0.43, deep(x, y)[1] + 0.22, 0, 0.1 + ((i % 3) - 1) * 0.15)), { c: 'e0c890' }); }
  for (let i = 0; i < 14; i++) room.add('wood', box(20, 0.1, 0.72, (r() - 0.5) * 1.4, -0.05, -3.9 + i * 0.74), { c: i % 4 === 1 ? DARK : i % 3 ? '7a5236' : OAK });
  s.put(room);
  // a rug, won fairly
  const rug = new Kit(0, 0); for (const [a, y, c] of [[2.0, 0.012, 'a08040'], [1.88, 0.018, '2c5850'], [1.35, 0.024, 'a08040'], [1.27, 0.03, '7c2c28'], [0.62, 0.036, 'a08040'], [0.55, 0.042, '2c5850']] as const) rug.add('cloth', new THREE.CylinderGeometry(a, a, 0.012, 40).scale(1, 1, 0.62).translate(0.1, y, 1.0), { c }); s.put(rug);
  // the bench and what is on it
  // low, since the smith is: the top is at his knee, where a hammer lands flat
  s.put(new Kit(0.8, 0.3).add('wood', [staves(0.52, 0.56, 0.2, 1.25, 0.1, 0.16, 12)], { c: DARK }).add('iron', [tube(0.555, 0.56, 0.06, 1.25, 0.12, 0.16), box(0.62, 0.1, 0.42, 1.25, 0.24, 0.16), box(0.36, 0.16, 0.3, 1.25, 0.34, 0.16), box(1.0, 0.18, 0.42, 1.27, 0.49, 0.16), new THREE.ConeGeometry(0.15, 0.55, 10).scale(0.7, 1, 1).rotateZ(Math.PI / 2).translate(0.6, 0.51, 0.16)], { c: '70707a' }));
  const hot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.2).rotateY(0.15).translate(1.15, 0.605, 0.16), new THREE.MeshBasicMaterial({ color: 0xff7020 })); group.add(hot);
  // the stove, and a pipe that goes somewhere
  s.put(new Kit(0.9, 0.3).add('ashlar', course(1.7, 0.14, 1.4, -1.75, 0.06, -2.1)).add('iron', [box(1.1, 1.0, 0.8, -1.75, 0.74, -2.1), box(1.25, 0.1, 0.94, -1.75, 1.28, -2.1), tube(0.14, 0.14, 2.4, -1.5, 2.5, -2.25), limb([[-1.5, 3.6, -2.25], [-1.5, 4.0, -2.2], [-1.2, 4.3, -1.9], [-0.9, 5.4, -1.4]], [0.15, 0.15], 9, 4), tube(0.19, 0.19, 0.12, -1.5, 2.3, -2.25), ...[-0.5, 0.5].flatMap((x) => [-0.32, 0.32].map((z) => lathe([[0.04, 0.08], [0.07, 0.16], [0.05, 0.28]], 7).translate(-1.75 + x, 0, -2.1 + z))), box(0.84, 0.66, 0.03, -1.75, 0.7, -1.7), ...[-0.24, -0.08, 0.08, 0.24].map((x) => box(0.035, 0.5, 0.05, -1.75 + x, 0.7, -1.66))], { c: '585660' }).add('dirt', box(0.66, 0.46, 0.02, -1.75, 0.7, -1.675), { burn: 'flame', k: 1.25, c: 'ff9850' }).light('flame', -1.75, 0.6, -1.0, 4.5, 1.3).add('coin', [ball(0.2, -1.95, 1.5, -2, 1, 0.9, 1, 12), limb([[-1.78, 1.5, -2], [-1.68, 1.55, -2], [-1.62, 1.66, -2]], [0.045, 0.025], 6), new THREE.TorusGeometry(0.15, 0.016, 5, 14, 3.14).translate(-1.95, 1.62, -2)], { c: 'd89050' }));
  s.put(new Kit(0, 0).add('iron', [0, 1, 2].flatMap((i) => [new THREE.CylinderGeometry(0.16 - i * 0.02, 0.13 - i * 0.02, 0.06, 12).rotateX(1.571).translate(-2.75 + i * 0.42, 2.0, -3.25), box(0.035, 0.34, 0.03, -2.75 + i * 0.42, 2.28, -3.25)]).concat(box(1.4, 0.05, 0.05, -2.35, 2.46, -3.28)), { c: GILT }));
  // shelves of things that will come in useful
  const shelf = new Kit(1.2, 0.3).add('wood', [0.08, 0.8, 1.55, 2.35, 3.0].map((y) => box(2.75, 0.09, 0.55, 2.7, y, -2.75)).concat([box(0.13, 3.1, 0.55, 1.4, 1.5, -2.75), box(0.13, 3.1, 0.55, 4.0, 1.5, -2.75), box(2.6, 3.0, 0.05, 2.7, 1.5, -3.0)]), { c: OAK });
  for (const [x, y, c] of [[1.75, 1.6, '6cb090'], [2.02, 1.6, 'd08048'], [3.0, 2.4, 'a068a0'], [3.3, 2.4, '70a0c0'], [1.7, 0.85, 'b0a050']] as const) shelf.add('wax', lathe([[0.1, 0], [0.13, 0.05], [0.13, 0.22], [0.05, 0.3], [0.05, 0.37]], 10).translate(x, y, -2.68), { c }).add('wood', tube(0.045, 0.04, 0.07, x, y + 0.39, -2.68, 7), { c: PALE });
  shelf.add('books', [box(0.95, 0.44, 0.32, 3.4, 1.82, -2.72), box(0.9, 0.44, 0.32, 2.05, 2.62, -2.72)], { c: 'e0d0c0' }).skull(2.5, 1.6, -2.62, 0.3, 1.1).skull(3.6, 2.4, -2.62, -0.4, 1.0).add('coin', [ball(0.2, 2.5, 0.98, -2.62), lathe([[0.1, 0.85], [0.03, 0.92], [0.03, 1.02], [0.14, 1.14], [0.15, 1.26]], 10).translate(3.2, 0, -2.65), ball(0.14, 3.6, 0.92, -2.6)], { c: 'e8b860' }).add('wood', box(0.5, 0.42, 0.4, 2.05, 1.06, -2.7), { c: PALE }).candles(2.9, 1.6, -2.6, 4, 44, 0.1, 0.8).candles(2.7, 3.05, -2.7, 5, 45, 0.16, 0.8); s.put(shelf);
  // the takings, and scrap sorted by where it landed
  s.put('hoard', -3.7, 0, 0.2, { turn: 0.7, s: 1.15 }).put('stores0', 4.5, 0, 0.2, { turn: -0.5 }).put('candles1', -3.0, 0, -1.5).put('candles0', 3.4, 0, -1.6).put('barrel', -4.6, 0, 2.0).put('crate', 3.9, 0, 2.1, { turn: 0.4 }).put('desk', -4.7, 0, -2.3, { turn: 0.5, s: 0.85 });
  const scrap = new Kit(0.8, 0.1); for (let i = 0; i < 20; i++) { const x = -1.9 - r() * 1.1, y = 0.06 + r() * 0.16, z = -0.5 + r() * 0.9, q = r() * 3; scrap.add('iron', i % 3 === 0 ? new THREE.TorusGeometry(0.12 + r() * 0.08, 0.03, 5, 12).rotateX(1.2).translate(x, y, z) : i % 3 === 1 ? tube(0.035, 0.035, 0.45, 0, 0, 0, 7).rotateZ(1.3).rotateY(q).translate(x, y, z) : box(0.26, 0.05, 0.12, x, y, z, q, r() * 0.6), { c: i % 2 ? RUST : '787880' }); } s.put(scrap);
  const pour = s.done();
  // the lamp overhead
  const lamp = part(new Kit(0, 0).chain([0, 0, 0], [0, -1.6, 0], 0, 1.1).lantern(0, -1.62, 0, 1.5, 'flame')); lamp.position.set(0.4, 5.2, -0.8); lamp.castShadow = false; group.add(lamp);
  pour.lights.push({ burn: 'flame', x: x0 + 0.4, y: 3, z: 0.2, r: 6.5, k: 0.9 });
  return {
    group, region: null, plot: { x: x0, r: 1e4, back: -1e4, pour, alone: true }, spot: new THREE.Vector3(x0, 0.02, 0), turn: Math.PI / 2 - 0.2, shot: [-0.16, 0.24, 0.92], look: new THREE.Vector3(0.1, 1.2, -0.3), clear: 0,
    lights: [[new THREE.Vector3(x0 + 0.3, 3.0, 0.9), 0xffd0a0, 7], [new THREE.Vector3(x0 - 1.5, 1.0, -0.9), 0xff8840, 5]],
    update(t, k) { hot.material.color.setRGB(2.6 - k * 1.5, 0.75 - k * 0.45, 0.16); lamp.rotation.z = Math.sin(t * 0.9) * 0.03; },
  };
}

export const SITES: Record<WorkId, () => Site | Building> = { forage: quay, dig: seam, tinker: sack };
