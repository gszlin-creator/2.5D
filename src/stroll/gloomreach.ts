import * as THREE from 'three';
import { Water, chip, motes, shaft } from '../render/daub';
import { ball, beam, box, course, hood, Kit, lathe, limb, pane, pierced, staves } from '../render/scenery';
import { model } from '../render/models';
import { rng } from '../render/textures';
import { Route, terraces, type Shot } from './route';
import { palace, paving, rail, Town } from './town';

/* Gloomreach: the grandest quarter of a rich city, which fell through the ground one night, opera house and all, landed
   crooked on a slope above black water, and declined to notice. One broken stair climbs through it. He comes in at the
   water, goes up behind the bills to the Crooked Street, up again to the square, and stops at the doors of the opera. */

export const FLIGHTS = [{ z0: -3, z1: -11, y0: 0, y1: 4, n: 20 }, { z0: -17, z1: -27, y0: 4, y1: 9, n: 25 }, { z0: -37.4, z1: -40.6, y0: 9, y1: 10.6, n: 8 }];
const CORNERS = [{ x: -2.4, z: 0 }, { x: 12, z: 0, r: 2.4 }, { x: 12, z: -14, r: 2.4 }, { x: -14, z: -14, r: 2.4 }, { x: -14, z: -31, r: 3 }, { x: 8, z: -31, r: 3 }, { x: 8, z: -43.4 }];
export type StopId = 'water' | 'surgery' | 'gaol' | 'overlook' | 'opera';
/** Where he can be sent, as a place on the plan; the way finds its own nearest point. */
export const STOPS: Record<StopId, { name: string; text: string; x: number; z: number }> = {
  water: { name: 'The Landing', text: 'Black water, one boat, the Widow.', x: 1.4, z: 0 },
  surgery: { name: 'The Surgery', text: 'Doctor Marrow is in. So is the saw.', x: 5.2, z: -14 },
  gaol: { name: 'The Old Gaol', text: 'All doors open. One man stayed.', x: -7.4, z: -14 },
  overlook: { name: 'The Overlook', text: 'The view, and a man with a fuse.', x: 0.6, z: -31 },
  opera: { name: 'The Opera House', text: 'Tonight and every night.', x: 8, z: -43.1 },
};
export const ground = terraces(FLIGHTS);
export function gloomWay() {
  const plain = new Route(CORNERS, ground), S = (x: number, z: number) => plain.near(x, z), shots: Shot[] = [
    { s: 0, yaw: -0.35, pitch: 0.16, dist: 11.5, up: 1.9 }, { s: S(5, 0), yaw: -0.3, pitch: 0.12, dist: 12, up: 2.3 }, { s: S(12, -2), yaw: 0.06, pitch: 0.04, dist: 10.5, up: 2.8, ahead: 0.4 }, { s: S(12, -6.5), yaw: 0, pitch: 0.05, dist: 9, up: 2.7, ahead: 0.6 }, { s: S(12, -10.4), yaw: 0, pitch: 0.06, dist: 7.4, up: 2.5, ahead: 0.6 },
    { s: S(7, -14), yaw: 0.16, pitch: 0.14, dist: 9.6, up: 2.1 }, { s: S(-3, -14), yaw: -0.12, pitch: 0.14, dist: 11.5, up: 2.2 }, { s: S(-9, -14), yaw: 0.1, pitch: 0.16, dist: 11, up: 2.1 }, { s: S(-14, -17), yaw: 0.14, pitch: 0.07, dist: 10.5, up: 2.7, ahead: 0.3 }, { s: S(-14, -26), yaw: -0.1, pitch: 0.1, dist: 10, up: 2.5, ahead: 0.3 },
    { s: S(-10, -31), yaw: -1.45, pitch: 0.16, dist: 9.5, up: 2.4 }, { s: S(-3, -31), yaw: -2.75, pitch: 0.2, dist: 9, up: 2.1 }, { s: S(1, -31), yaw: -2.6, pitch: 0.2, dist: 9, up: 2.1 }, { s: S(8, -33), yaw: -0.35, pitch: 0.05, dist: 10.5, up: 3.6, ahead: 0.2 }, { s: S(8, -41), yaw: -0.12, pitch: 0.07, dist: 11.5, up: 3.4, ahead: 0 },
  ];
  return new Route(CORNERS, ground, shots);
}

export interface Scene { group: THREE.Group; town: Town; water: Water; update(t: number): void; fireworks(): void }
const STONE = ['7c7a70', '907c54', '5a746e', '8e6a5c', '66707e'], TRIM = ['a49a84', '98988c', 'b09c80', '8c948c'];
export function* gloomreach(): Generator<void, Scene> {
  const t = new Town(), g = t.group, r = rng(77), rr = (a: number, b: number) => a + r() * (b - a);
  const hill = (x0: number, x1: number, y: number, z: number, h: number, c = '6a706a') => t.put(new Kit(0, 0).add('ashlar', course(x1 - x0, h, 1.6, (x0 + x1) / 2, y - h / 2, z - 0.8), { c }).add('ashlar', [box(x1 - x0 + 0.1, 0.26, 1.9, (x0 + x1) / 2, y - 0.14, z - 0.8), box(x1 - x0, 0.2, 1.75, (x0 + x1) / 2, y - h * 0.55, z - 0.8)], { c: '868a80' }));
  const wide = (x: number, f: (typeof FLIGHTS)[number], w: number, seed: number) => {
    // each tread is one stone, and no two were cut by the same man
    const k = new Kit(0, 0), q = rng(seed), run = (f.z0 - f.z1) / f.n, up = (f.y1 - f.y0) / f.n; for (let i = 0; i < f.n; i++) { const y = f.y0 + (i + 1) * up, z = f.z0 - i * run, cut = 0.25 + q() * 0.5, c = ['808078', '8a867a', '74786f', '8c8272'][Math.floor(q() * 4)]; for (const [a, b] of [[-w / 2, -w / 2 + w * cut], [-w / 2 + w * cut, w / 2]]) k.add('rock', box(b - a - 0.03, up + 0.25, run + 0.06, x + (a + b) / 2, y - (up + 0.25) / 2, z - run / 2 - 0.03), { c }); }
    k.add('dirt', beam([x, f.y0 - 0.45, f.z0 + 0.2], [x, f.y1 - 0.45, f.z1 + 0.2], w, 0.3), { c: '30302e' }); t.put(k);
    for (const e of [-1, 1]) { t.put(rail([x + e * (w / 2 + 0.3), f.y0, f.z0 + 0.15], [x + e * (w / 2 + 0.3), f.y1, f.z1 - 0.1])); t.put(new Kit(0, 0).add('ashlar', Array.from({ length: Math.ceil(f.n / 5) }, (_, i) => { const z = f.z0 - (i + 0.5) * run * 5, h = Math.min(f.y1 - f.y0, (i + 1) * up * 5) + 1.2; return course(0.5, h, run * 5 + 0.02, x + e * (w / 2 + 0.3), f.y0 + (i + 0.5) * up * 5 - h / 2 - 0.1, z); }), { c: '6c726c' })); }
  };

  /* The Landing: a quay, a boat, and a gate somebody has nailed bills to. */
  t.put(paving(-9, 17, -3, 2.6, 0, 3, ['5f6664', '6c6c66', '585e5e', '746c60'])); t.put(new Kit(0, 0).add('ashlar', course(26, 3, 1.2, 4, -1.62, 2.1), { c: '4c5654' })); yield;
  for (const x of [-7.4, -3.6, 5.2, 9]) t.put(new Kit(0, 0).add('iron', lathe([[0.02, 0.62], [0.24, 0.58], [0.26, 0.48], [0.14, 0.4], [0.15, 0.08], [0.24, 0]], 10), { c: '3c4244' }), { x, z: 2.0 });
  { const k = new Kit(0, 0); for (let i = 0; i < 9; i++) { const u = i / 8 - 0.5, w = Math.cos(u * 2.5) * 0.85; k.add('wood', limb([[u * 5, 0.75 + u * u * 1.6, -w], [u * 5, 0.1, -w * 0.8], [u * 5, -0.15, 0], [u * 5, 0.1, w * 0.8], [u * 5, 0.75 + u * u * 1.6, w]], [0.05, 0.07, 0.05], 5, 4), { c: '4c382a' }); } for (const [y, q] of [[0.72, 1], [0.45, 0.94], [0.2, 0.84]] as const) for (const e of [-1, 1]) k.add('wood', limb([-1, -0.5, 0, 0.5, 1].map((u) => [u * 2.55, y + u * u * 0.42, e * q * Math.cos(u * 1.3) * 0.86] as [number, number, number]), [0.09, 0.12, 0.12, 0.09], 6, 4), { c: '6a4c36' }); k.add('wood', [box(0.3, 0.07, 1.3, -0.8, 0.5, 0), box(0.3, 0.07, 1.3, 0.9, 0.5, 0)], { c: '8a6a4a' }).lantern(2.55, 2.0, 0, 0.7).add('wood', beam([2.4, 0.5, 0], [2.55, 2.1, 0], 0.07), { c: '4c382a' }); t.put(k, { x: 1.2, y: -0.95, z: 4.3, turn: 0.12 }).lamp([3.7, 0.9, 4.0], '#ffb060', 12, 8, 0.4); }
  t.put(model('barrel'), { x: -5.2, z: -2.1 }); t.put(model('crate'), { x: -6.4, z: -1.9, turn: 0.3 }); t.put(model('crate'), { x: 6.6, z: -2.2, turn: -0.2, s: 0.9 }); yield;
  t.post(-2.6, 0, -2.2); t.post(7.0, 0, -2.8, -1); t.post(15.2, 0, -2.0, -1);
  // the houses that did not make it up the hill, shoulder to shoulder against the wall
  hill(-22, 9.3, 4, -10.9, 5.4); hill(14.7, 34, 4, -10.9, 5.4); yield;
  for (const [x, w, f, turn, tilt, s] of [[-13.5, 5.4, 1, 0, 0.05, 21], [-7.4, 5.6, 1, 0, -0.04, 22], [-1.2, 5.8, 1, 0, 0.03, 23], [4.9, 5.4, 1, 0, -0.03, 24], [19.4, 6, 1, 0, 0.05, 25], [26, 6, 1, 0, -0.04, 26]] as const) { t.put(palace({ w, d: 5.2, floors: f, storey: 2.7, seed: s, c: STONE[s % 5], trim: TRIM[s % 4], roof: 'flat', lit: 0.75, sides: 'frl', doors: [0] }), { x, y: -0.05, z: -4.0, turn, tilt }); yield; }
  // the boundary stone of a city that was three hundred feet higher up
  { const spike = (x: number) => lathe([[0.02, 1.2], [0.1, 1.0], [0.3, 0.5], [0.34, 0.1], [0.42, 0]], 12).translate(x, 9.7, -2.4); t.put(new Kit(0, 0).add('ashlar', pierced(8.2, 9.2, 0.8, [{ x: 0, w: 5.4, h: 4.6 }], 12, 0, -2.4), { c: '7c7a70' }).add('ashlar', [hood(5.4, 4.6, 0.3, 1.05, 12, 0, -2.4), box(8.7, 0.32, 1.1, 12, 9.3, -2.4), box(8.0, 0.22, 0.95, 12, 9.56, -2.4)], { c: 'a49a84' }).add('iron', [spike(8.3), spike(15.7), spike(12)], { c: '5a6e68' })); } yield;
  wide(12, FLIGHTS[0], 4.2, 5); yield; for (const z of [-3.6, -10.8]) t.post(12 + (z < -9 ? 2.9 : -2.9), ground(12, z) - 0.05, z, z < -9 ? -1 : 1, 3.0);

  /* The Crooked Street: palaces that lean on each other and on chains. */
  t.put(paving(-19, 24, -17, -10.6, 4, 9)); yield; for (const [a, b] of [[-19, -13.2], [-12.6, -6.6], [-6, 0], [0.6, 9.2], [14.8, 23]]) t.put(rail([a, 4, -10.9], [b, 4, -10.9])); yield;
  const row: [number, number, number, number, number, 'mansard' | 'spire' | 'dome' | 'flat', number[]][] = [[20, 6.6, 3, -0.05, 31, 'mansard', []], [13.2, 6.2, 2, 0.04, 32, 'dome', [0]], [6.2, 6.8, 1, -0.02, 33, 'flat', [0]], [-0.8, 6.4, 1, 0.02, 34, 'flat', []], [-7.3, 5.8, 2, -0.02, 35, 'flat', []]];
  for (const [x, w, f, tilt, s, roof, doors] of row) { t.put(palace({ w, d: 6, floors: f, seed: s, c: STONE[s % 5], trim: TRIM[s % 4], roof, doors, lit: 0.55 }), { x, y: 3.8, z: -17.2, tilt }); yield; }
  for (const [a, b] of [[-3.8, -0.9], [-0.7, 2.2], [3.1, 6.1], [6.3, 9.4]]) t.put(rail([a, 7.36, -17.35], [b, 7.36, -17.35]));
  t.put(new Kit(0, 0).add('dirt', box(43, 0.6, 10, 2.5, 3.66, -22), { c: '34362f' }).add('dirt', box(48, 0.6, 11, 0, 8.66, -43), { c: '34362f' }));
  // the surgery: a kitchen table in the open air, because the light is better
  t.put(new Kit(0, 0).add('cloth', [box(4.6, 0.09, 2.0, 0, 3.05, 0.9, 0, 0, 0.24)], { c: 'a03a34' }).add('cloth', Array.from({ length: 5 }, (_, i) => box(0.46, 0.1, 2.02, -1.84 + i * 0.92, 3.065, 0.9, 0, 0, 0.24)), { c: 'd8c8a4' }).add('wood', [beam([-2.2, 0, 1.75], [-2.2, 2.85, 1.75], 0.09), beam([2.2, 0, 1.75], [2.2, 2.85, 1.75], 0.09)], { c: '4c382a' }), { x: 6.2, y: 4, z: -17.1 });
  { const k = new Kit(0, 0).add('wood', [box(2.3, 0.12, 0.95, 0, 0.92, 0), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => box(0.12, 0.88, 0.12, a * 1.0, 0.44, b * 0.36)))], { c: '7a5a40' }).add('cloth', box(1.5, 0.04, 0.99, 0.1, 0.99, 0), { c: 'b8a888' }).add('iron', [box(0.6, 0.03, 0.12, -0.6, 1.03, 0.1, 0.3), box(0.36, 0.03, 0.05, -0.1, 1.03, 0.2, -0.4), box(0.36, 0.03, 0.05, 0.1, 1.03, 0.0, 0.2)], { c: 'a8b4b4' }).candles(0.85, 0.98, -0.15, 5, 4, 0.13, 1); for (let i = 0; i < 4; i++) k.add('wax', lathe([[0.02, 0], [0.09, 0.01], [0.09, 0.2], [0.04, 0.26], [0.04, 0.32]], 8).translate(-0.95 + i * 0.22, 0.98, -0.32), { c: ['5c8a78', '8c4438', '7c8c50', '4c6c84'][i] }); t.put(k, { x: 7.6, y: 4, z: -16.0, turn: -0.12 }); }
  t.lamp([6.2, 6.6, -15.4], '#ffb060', 18, 9, 0.3); t.put(new Kit(0, 0).lantern(6.2, 6.9, -15.4, 0.8)); yield;
  // the gaol: a front with bars in it, and a door nobody shuts
  { const k = new Kit(0, 0); for (const x of [-9.4, -5.2]) { k.add('dirt', box(1.3, 1.5, 0.1, x, 5.9, -17.12), { c: '101614' }).add('ashlar', box(1.7, 0.2, 0.3, x, 5.05, -17.05), { c: '8c948c' }); for (let i = 0; i < 5; i++) k.add('iron', box(0.07, 1.5, 0.07, x - 0.5 + i * 0.25, 5.9, -17.0), { c: '4c5456' }); } k.add('dirt', pane(1.6, 1.7, -7.3, 4, -17.08), { c: '0c100f' }).add('ashlar', hood(1.6, 1.7, 0.22, 0.4, -7.3, 4, -17.05), { c: '8c948c' }).add('iron', [0, 1, 2, 3, 4].map((i) => box(0.07, 2.7, 0.07, 0.2 + i * 0.32, 1.35, 0).rotateY(-1.15).translate(-8.1, 4, -16.9)).concat([0.5, 1.5, 2.4].map((y) => box(1.4, 0.09, 0.06, 0.8, y, 0).rotateY(-1.15).translate(-8.1, 4, -16.9))), { c: '50585a' }); t.put(k); }
  t.put(new Kit(0, 0).add('wood', [box(1.9, 0.1, 0.5, 0, 0.5, 0), box(0.12, 0.46, 0.42, -0.75, 0.23, 0), box(0.12, 0.46, 0.42, 0.75, 0.23, 0)], { c: '6a4c36' }), { x: -5.1, y: 4, z: -16.4 }); t.post(-2.4, 4, -16.6); t.post(9.6, 4, -16.7, 1); yield;
  // a room that used to join two houses, now held up by chains and habit, over his head
  t.put(new Kit(0, 0).add('ashlar', course(3.0, 2.6, 5.6, 0, 1.3, 0), { c: '86806f' }).add('ashlar', [box(3.3, 0.18, 5.9, 0, 0, 0), box(3.3, 0.18, 5.9, 0, 2.6, 0)], { c: 'b09c80' }).add('wax', [pane(0.8, 1.1, 0, 0.6, 2.83), pane(0.7, 1.1, 0, 0.6, 0).rotateY(1.571).translate(1.52, 0, 1.4), pane(0.7, 1.1, 0, 0.6, 0).rotateY(1.571).translate(1.52, 0, -1.2), pane(0.7, 1.1, 0, 0.6, 0).rotateY(-1.571).translate(-1.52, 0, 1.4), pane(0.7, 1.1, 0, 0.6, 0).rotateY(-1.571).translate(-1.52, 0, -1.2)], { burn: 'lamp', k: 0.6, c: 'ffb060' }).add('roof', new THREE.CylinderGeometry(0.5, 0.74, 1, 4).rotateY(0.785).scale(3.0, 1.3, 5.6).translate(0, 3.3, 0), { c: '34444a' }).chain([-1.3, 2.7, 2.6], [-2, 24, 1], 0, 2.4).chain([1.3, 2.7, 2.6], [2, 24, 1], 0, 2.4).lantern(0, 0, 1.2, 0.9), { x: -4.0, y: 8.5, z: -13.9, tilt: 0.05, lean: 0.03 }).lamp([-4.0, 8, -12.7], '#ffa850', 15, 9, 0.4); yield;

  /* Up behind it. */
  hill(-34, -17.1, 9, -26.6, 6); hill(-10.9, 34, 9, -26.6, 6); wide(-14, FLIGHTS[1], 4.6, 6); yield; t.post(-17.0, 4, -16.6, 1); t.post(-10.9, 9, -27.6, -1);
  t.put(palace({ w: 7, d: 7, floors: 2, seed: 41, c: STONE[1], trim: TRIM[0], roof: 'flat', lit: 0.5 }), { x: -23, y: 3.7, z: -18.4, tilt: -0.05 }); yield;

  /* The square. */
  t.put(paving(-24, 24, -37.6, -26.5, 9, 14, ['78786f', '86806f', '6e726c', '8e8474'], 1.35)); yield; for (const [a, b] of [[-10.6, -4.8], [-4.2, 1.6], [2.2, 8], [8.6, 14.4], [15, 21]]) { t.put(rail([a, 9, -27.1], [b, 9, -27.1])); } yield;
  t.post(-6, 9, -27.9, 1); t.post(13.6, 9, -28.2, -1); t.post(-13, 9, -41.4, 1); t.post(17, 9, -36, -1);
  // Pell's work, stacked where the public can admire it
  { const k = new Kit(0, 0), fire = ['a03a34', 'd8a040', '2c6a56', 'd8c8a4']; k.add('wood', [box(1.5, 0.5, 0.8, 0, 0.25, 0), box(1.0, 0.45, 0.7, -0.1, 0.73, 0)], { c: '6a4c36' }); for (let i = 0; i < 9; i++) { const x = -0.6 + (i % 5) * 0.3, z = (i > 4 ? 0.2 : -0.14), h = 0.9 + (i * 7 % 5) * 0.18, y = 0.5; k.add('wood', beam([x, y, z], [x, y + h, z], 0.035), { c: 'a08458' }).add('cloth', staves(0.09, 0.09, 0.5, x, y + h, z, 8), { c: fire[i % 4] }).add('cloth', new THREE.ConeGeometry(0.13, 0.22, 8).translate(x, y + h + 0.35, z), { c: fire[(i + 1) % 4] }); } t.put(k, { x: 1.1, y: 9, z: -28.6, turn: 0.3 }); t.put(new Kit(0, 0).add('iron', limb([[0, 0.3, 0], [0.3, 0.9, 0], [0.75, 1.75, 0]], [0.26, 0.23, 0.24], 12, 4), { c: '5a6468' }).add('wood', [box(0.9, 0.3, 0.7, 0.1, 0.15, 0)], { c: '5a4230' }), { x: -3.4, y: 9, z: -28.5, turn: 1.1 }); }
  // a fountain that still works, with nobody left who knows why
  t.put(new Kit(0, 0).add('ashlar', [lathe([[1.7, 0], [1.75, 0.5], [1.9, 0.6], [1.55, 0.62], [1.5, 0.3]], 20), lathe([[0.3, 0.2], [0.2, 1.2], [0.75, 1.5], [0.8, 1.6], [0.15, 1.62], [0.12, 2.2], [0.36, 2.4], [0.02, 2.44]], 14)], { c: '8a8c80' }).add('wax', lathe([[1.52, 0.44], [0.02, 0.45]], 20), { burn: 'spore', k: 0.12, c: '3c9c94' }), { x: 2.0, y: 9, z: -35.0 }).lamp([2.0, 10.4, -34.2], '#58c8bc', 7, 6, 0.12); yield;
  for (const [x, w, f, s, roof, tilt] of [[-19.5, 8, 4, 51, 'mansard', 0.05], [-10.2, 7.4, 3, 52, 'dome', -0.03], [27, 8, 4, 53, 'mansard', -0.05]] as const) { t.put(palace({ w, d: 7, floors: f, seed: s, c: STONE[s % 5], trim: TRIM[s % 4], roof, lit: 0.6, sides: 'frl' }), { x, y: 8.75, z: x < 0 ? -42 : -38, tilt }); yield; }

  /* The opera house. */
  t.put(paving(-24, 1.2, -42.4, -37.6, 9, 15, ['78786f', '86806f', '6e726c', '8e8474'], 1.35)); wide(8, FLIGHTS[2], 13, 7); yield; t.put(paving(-1.4, 17.4, -47, -40.5, 10.6, 17, ['8c8474', '9a8f7c', '80796c'], 1.5)); yield; t.put(new Kit(0, 0).add('ashlar', course(18.9, 1.4, 7.2, 8, 9.62, -44.3), { c: '6c726c' })); opera(t, 8, 10.6, -47); yield;
  // the spire that got stuck on the way down
  { const k = new Kit(0, 0).add('roof', lathe([[0.02, 0], [0.5, 2.6], [1.5, 7.5], [2.4, 11.5]], 8), { c: '3c565a' }).add('iron', [lathe([[0.02, -1.6], [0.07, -1.4], [0.07, 0]], 6), box(0.9, 0.1, 0.1, 0, -0.9, 0), ball(0.24, 0, -0.1, 0)], { c: 'c09a48' }).add('ashlar', [course(4.6, 5, 4.6, 0, 14, 0), box(5.3, 0.4, 5.3, 0, 11.6, 0)], { c: '7c7a70' }); for (const q of [0, 1, 2, 3]) k.add('wax', pane(1.2, 2.0, 0, -15.4, 0).rotateZ(Math.PI).translate(0, 0, 2.33).rotateY((q * Math.PI) / 2), { burn: 'lamp', k: 0.45, c: 'ffb060' }); t.put(k, { x: -4.5, y: 21.5, z: -43, tilt: 0.09, lean: -0.05 }); } yield;
  // chandeliers, hung from bare rock
  for (const [x, y, z, s] of [[2.5, 17.6, -35.5, 1.5], [13.8, 18.6, -36.5, 1.3], [-9.5, 17.4, -33, 1.2], [8, 14, -8, 1.3], [-9, 12.6, -11, 1.1]] as const) { const k = new Kit(0, 0).chain([0, 1.0, 0], [0, 22, 0], 0, 1.8); for (const [q, h] of [[1.0, 0], [0.62, 0.45]] as const) { k.add('iron', new THREE.TorusGeometry(q, 0.05, 6, 20).rotateX(1.571).translate(0, h, 0), { c: 'b89048' }); const n = q > 0.8 ? 10 : 6; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, X = Math.cos(a) * q, Z = Math.sin(a) * q; k.add('wax', box(0.07, 0.2, 0.07, X, h + 0.13, Z), { c: 'e8dcc0' }).add('wax', ball(0.075, X, h + 0.31, Z, 0.8, 1.5, 0.8, 6), { burn: 'flame', k: 0.8, c: 'ffffff' }); if (i % 2) k.add('iron', beam([X, h, Z], [0, 1.0, 0], 0.03), { c: 'b89048' }); } } t.put(k, { x, y, z, s, shadow: false }).lamp([x, y - 0.4, z], '#ffb868', 26 * s, 13, 0.4); yield; }
  for (const [a, b] of [[[22, 15, -19], [18, 30, -12]], [[-3.4, 14, -19], [-8, 30, -14]], [[-19, 17, -20], [-14, 30, -18]], [[17, 11, -18], [12, 30, -20]]] as [[number, number, number], [number, number, number]][]) t.put(new Kit(0, 0).chain(a, b, 0, 3), { shadow: false });
  // the crowd's washing, strung where the public can't be spared it
  for (const [x0, x1, y, z] of [[10.5, 18, 8.6, -13.8], [-12, -5.6, 9.4, -16.2]] as const) { const k = new Kit(0, 0).add('cloth', limb([[x0, y, z], [(x0 + x1) / 2, y - 0.5, z], [x1, y + 0.3, z]], [0.025, 0.025], 4, 6), { c: '8a7a58' }); for (let i = 1; i < 6; i++) { const q = i / 6, x = x0 + (x1 - x0) * q, d = y - 2 * q * (1 - q) + 0.3 * q * q; k.add('cloth', box(0.7, 0.8 + (i % 3) * 0.2, 0.03, x, d - 0.45, z), { c: ['d8ccb0', '8c4048', '4c7470', 'c89c50', '9a8ca0'][i % 5], hang: 0.12 }); } t.put(k, { shadow: false }); }

  /* The rock it fell through, and the rest of the city, going away along the shore. */
  for (let i = 0; i < 34; i++) { const x = -52 + (i / 33) * 112 + rr(-2, 2); t.put(new Kit(0, 0).add('rock', chip(rr(5, 9), x, rr(24, 40), rr(-66, -58), i * 7 + 3, 1.1, 5), { c: i % 3 ? '2c464a' : '34504e' }), { shadow: false }, true); if (i % 3 === 0) yield; }
  for (let i = 0; i < 44; i++) { t.put(new Kit(0, 0).add('rock', chip(rr(3.5, 7), rr(-45, 50), rr(30, 35), rr(-60, 20), i * 11 + 1, 0.8, 5), { c: i % 2 ? '34484a' : '3a4a46' }), { shadow: false }, true); if (i % 4 === 0) yield; }
  for (let i = 0; i < 26; i++) { const e = i % 2 ? 1 : -1; t.put(new Kit(0, 0).add('rock', chip(rr(5, 8), e * rr(42, 50), rr(0, 26), rr(-60, 14), i * 13 + 5, 1.2, 5), { c: '2e484a' }), { shadow: false }, true); if (i % 4 === 0) yield; }
  for (let i = 0; i < 30; i++) { const e = i % 2 ? 1 : -1, up = rr(0, 1), x = e * rr(25, 40), z = -8 - up * 36, s = 60 + i; t.put(palace({ w: rr(5, 8), d: rr(5, 7), floors: 2 + Math.floor(rr(0, 3)), seed: s, c: ['4c6664', '52665e', '445e60'][i % 3], trim: '5c7672', roof: (['mansard', 'spire', 'dome', 'mansard'] as const)[i % 4], lit: 0.45, far: true, sides: 'frl' }), { x, y: up * 9 - 1, z, tilt: rr(-0.07, 0.07), turn: -e * rr(0, 0.35), shadow: false }, true); if (i % 4 === 0) yield; }
  // over the water, for whoever looks back: another shore, with its lamps lit
  for (let i = 0; i < 20; i++) { const x = -52 + i * 5.6 + rr(-1.5, 1.5); t.put(palace({ w: rr(5, 8), d: 6, floors: 1 + Math.floor(rr(0, 4)), seed: 90 + i, c: '38575a', trim: '4a6c6a', roof: (['mansard', 'spire', 'dome'] as const)[i % 3], lit: 0.4, far: true, sides: 'f' }), { x, y: rr(-1, 1.5), z: 56 + Math.abs(x) * -0.12, turn: Math.PI, tilt: rr(-0.06, 0.06), shadow: false }, true); if (i % 4 === 0) yield; }
  for (let i = 0; i < 24; i++) t.put(new Kit(0, 0).add('rock', chip(rr(6, 10), -60 + i * 5.2, rr(8, 34), rr(66, 74), i * 17 + 2, 1.2, 5), { c: '24403f' }), { shadow: false }, true); yield;
  yield* t.done();

  const water = new Water(-1.0, '#020a0c'); water.mesh.position.set(0, -1.0, 34); g.add(water.mesh);
  g.add(shaft('#58b8bc', 0.22, [24, 40, -50], [6, 0, -30], 3, 7), shaft('#58b8bc', 0.16, [-30, 40, 10], [-6, -2, 24], 3, 8), motes(60, [-16, 20, 0, 14, -26, 4], '#ffc070', 2.2, r), motes(60, [-20, 22, 9, 20, -46, -26], '#ffd890', 2.2, r));
  const burst = new Rockets(); g.add(burst.points);
  return { group: g, town: t, water, update(time) { burst.update(time); }, fireworks() { burst.go(); } };
}

/** Grand, vain and slightly tilted. */
function opera(t: Town, x: number, y: number, z: number) {
  const c = '6e6c62', trim = '9c8c6c', k = new Kit(0, 0.5), W = 19;
  k.add('ashlar', course(W, 9.4, 8.4, 0, 4.7, -5.0), { c }).add('ashlar', pierced(W, 6.6, 0.8, [-6.6, -3.3, 0, 3.3, 6.6].map((q) => ({ x: q, w: q ? 1.9 : 2.3, h: q ? 2.4 : 2.8 })), 0, 0, 0.1), { c });
  for (const q of [-6.6, -3.3, 0, 3.3, 6.6]) { const w = q ? 1.9 : 2.3, h = q ? 2.4 : 2.8; k.add('ashlar', hood(w, h, 0.2, 1.1, q, 0, 0.12), { c: trim }).add('wax', pane(w, h, q, 0, -0.45), { burn: 'lamp', k: 0.3, c: q ? 'e08838' : 'f0a850' }).add('wood', [box(0.09, h + 1.4, 0.1, q, (h + 1.4) / 2, -0.38), box(w, 0.1, 0.1, q, h, -0.38), box(0.07, h, 0.08, q - w * 0.27, h / 2, -0.38), box(0.07, h, 0.08, q + w * 0.27, h / 2, -0.38)], { c: '3c2820' }); }
  // columns in pairs, with a balcony for being seen on
  for (const q of [-8.6, -4.95, -1.65, 1.65, 4.95, 8.6]) k.add('ashlar', [lathe([[0.62, 0], [0.62, 0.3], [0.46, 0.5], [0.42, 3], [0.38, 5.9], [0.6, 6.3], [0.64, 6.5]], 14, 0).translate(q, 0, 1.6)], { c: '8c8470' });
  k.add('ashlar', [box(W + 0.8, 0.5, 2.9, 0, 6.75, 1.0), box(W + 1.2, 0.18, 3.2, 0, 7.05, 1.0)], { c: trim }); 
  for (const q of [-6.6, -3.3, 0, 3.3, 6.6]) k.add('ashlar', hood(1.5, 1.5, 0.16, 0.5, q, 7.3, 0), { c: trim }).add('wax', pane(1.5, 1.5, q, 7.3, 0.06), { burn: 'lamp', k: 0.34, c: 'f0a04c' });
  // the pediment, a crowned mask in it, and the dome behind
  const tri = new THREE.Shape(); tri.moveTo(-W / 2 - 0.5, 0); tri.lineTo(W / 2 + 0.5, 0); tri.lineTo(0, 3.6); tri.closePath(); k.add('ashlar', new THREE.ExtrudeGeometry(tri, { depth: 1.4, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.15, bevelSegments: 1 }).translate(0, 9.7, -0.6), { c }); k.add('ashlar', box(W + 1.4, 0.4, 2, 0, 9.6, 0), { c: trim });
  k.add('iron', [ball(0.95, 0, 11.2, 0.95, 0.85, 1.1, 0.35, 14), ...[-1, 0, 1].map((q) => new THREE.ConeGeometry(0.2, 0.7, 5).translate(q * 0.45, 12.5 - Math.abs(q) * 0.12, 0.9))], { c: 'd0a448' }).add('dirt', [ball(0.2, -0.32, 11.4, 1.22, 1.2, 0.6, 0.4, 8), ball(0.2, 0.32, 11.4, 1.22, 1.2, 0.6, 0.4, 8), ball(0.3, 0, 10.75, 1.2, 1.2, 0.45, 0.4, 8)], { c: '14100c' });
  k.add('ashlar', lathe([[5.2, 0], [5.2, 1.6], [5.5, 1.7], [5.5, 1.9]], 24).translate(0, 10, -6), { c: trim }).add('roof', lathe([[0.4, 5.6], [2.4, 5.0], [4.4, 3.0], [5.1, 0.4], [5.2, 0]], 24, 16).translate(0, 11.9, -6), { c: '3c6c64' }).add('iron', lathe([[0.02, 2.6], [0.12, 1.4], [0.7, 0.8], [0.8, 0]], 10).translate(0, 17.4, -6), { c: 'd0a448' });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; k.add('wax', box(0.6, 0.9, 0.1, 0, 10.8, 5.24).rotateY(a).translate(0, 0, -6), { burn: 'lamp', k: 0.6, c: 'ffc068' }); }
  for (const e of [-1, 1]) { k.add('cloth', [box(1.1, 4.6, 0.08, e * 3.3, 4.2, 2.35), new THREE.ConeGeometry(0.55, 0.6, 4).rotateZ(Math.PI).scale(1, 1, 0.12).translate(e * 3.3, 1.65, 2.35)], { c: '7c2430', hang: 0.03 }).add('iron', ball(0.26, e * 3.3, 4.6, 2.42, 1, 1.2, 0.3, 10), { c: 'd0a448' }); }
  t.put(k, { x, y: y - 0.05, z, tilt: 0.035 });
  for (const [q, s] of [[-6.6, 1], [0, 1.3], [6.6, 1]]) { t.put(new Kit(0, 0).lantern(x + q, y + 5.6, z + 1.7, 1.2 * s), { shadow: false }); t.lamp([x + q, y + 4.6, z + 3], '#ffb060', 14 * s, 11, 0.3); }
}

/** What Pell has been waiting eleven years to do. */
class Rockets {
  readonly points: THREE.Points; private at = -99; private now = 0; private n = 900;
  constructor() {
    const p = new Float32Array(this.n * 3), a = new Float32Array(this.n * 4), r = rng(5); for (let i = 0; i < this.n; i++) { const shell = Math.floor(i / (this.n / 6)), u = r() * 2 - 1, q = r() * 6.283, s = Math.sqrt(1 - u * u); p.set([Math.cos(q) * s, u, Math.sin(q) * s], i * 3); a.set([shell, r(), r(), r()], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 4));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 99 } }, vertexShader: `attribute vec4 a;uniform float t;varying vec3 c;varying float k;
      void main(){float s=a.x,q=t-s*.75,up=clamp(q/.8,0.,1.),b=max(0.,q-.8);vec3 home=vec3(4.+sin(s*4.1)*5.,9.6,-24.),top=home+vec3(4.+sin(s*4.1)*5.,8.+sin(s*5.)*3.,24.+s*1.5);
        vec3 p=mix(home,top,1.-(1.-up)*(1.-up));p.y-=(1.-up)*a.y*1.2;if(b>0.)p=top+position*(6.4+a.z*1.6)*(1.-exp(-b*2.6))*(.75+.25*a.w)-vec3(0.,b*b*.9,0.);
        c=mod(s,3.)<.5?vec3(1.,.72,.3):mod(s,3.)<1.5?vec3(1.,.32,.24):vec3(.4,.95,.8);k=q<0.?0.:b>0.?max(0.,1.-b/2.)*(.6+.4*sin(b*30.+a.y*40.)):.8*step(.75,a.w);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=b>0.&&b<.5?3.:2.;if(k<=0.)gl_Position=vec4(2.);}`, fragmentShader: 'varying vec3 c;varying float k;void main(){gl_FragColor=vec4(c*k*4.,1.);}' })); this.points.frustumCulled = false; this.points.visible = false;
  }
  go() { this.at = this.now; }
  update(t: number) { this.now = t; const q = t - this.at; this.points.visible = q < 8; (this.points.material as THREE.ShaderMaterial).uniforms.t.value = q; }
}
