import * as THREE from 'three';
import { Water, chip, motes, shaft } from '../render/daub';
import { ball, beam, box, course, hood, Kit, lathe, limb, pierced, staves } from '../render/scenery';
import { model } from '../render/models';
import { rng } from '../render/textures';
import { Route, terraces, type Shot } from './route';
import { bench, bills, boat, bunting, cafe, cart, coffins, drain, glowcaps, luggage, nets, pillar, planter, rope, rubble, sign, statue } from './dress';
import { floor, house, kerb, PALE, rail, terrace, VELVET, GOLD, glass, plot, sweep, lid, mask, type House } from './mason';
import { opera } from './opera';
import { paving, Town } from './town';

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

const FLAGS = ['7c7868', '848070', '747264', '8a8070'];
export interface Scene { group: THREE.Group; town: Town; water: Water; update(t: number): void; fireworks(): void }
export function* gloomreach(ready?: () => Uint8Array | undefined): Generator<void, Scene> {
  const t = new Town(), g = t.group, r = rng(77), rr = (a: number, b: number) => a + r() * (b - a);
  const hill = (x0: number, x1: number, y: number, z: number, h: number) => t.put(terrace(x0, x1, y, z, h, Math.round(x0 * 3 + y)));
  const put = (h: House, x: number, y: number, z: number, tilt = 0, more: { turn?: number; sag?: number } = {}) => t.put(house(h), { x, y, z, tilt, turn: more.turn }, false, more.sag ?? 1);
  /** A stretch of street: cobbles with a kerb each side of them, and slabs from there to the walls. */
  const street = (x0: number, x1: number, z0: number, z1: number, a: number, b: number, y: number, seed: number) => { t.put(new Kit(0, 0).add('setts', floor(x0, x1, a, b, y - 0.012), { c: '868072' }).add('dirt', [box(x1 - x0, 0.02, 0.16, (x0 + x1) / 2, y - 0.006, a + 0.2), box(x1 - x0, 0.02, 0.16, (x0 + x1) / 2, y - 0.006, b - 0.2)], { c: '3c4440' })); t.put(kerb(x0, x1, a, y, seed)); t.put(kerb(x0, x1, b, y, seed + 1)); for (const [p, q] of [[z0, a - 0.12], [b + 0.12, z1]]) if (q - p > 0.2) t.put(paving(x0, x1, p, q, y, seed + Math.round(q * 3), FLAGS, 1.0)); };
  const wide = (x: number, f: (typeof FLIGHTS)[number], w: number, seed: number) => {
    // each tread is one stone, and no two were cut by the same man
    const k = new Kit(0, 0), q = rng(seed), run = (f.z0 - f.z1) / f.n, up = (f.y1 - f.y0) / f.n; for (let i = 0; i < f.n; i++) { const y = f.y0 + (i + 1) * up, z = f.z0 - i * run, cut = 0.25 + q() * 0.5, c = ['8c8470', '948a74', '847e6c', '988c74'][Math.floor(q() * 4)], n = w > 8 ? 4 : 2; for (let j = 0; j < n; j++) { const at = (m: number) => (m <= 0 ? 0 : m >= n ? 1 : (m + (cut - 0.5) * 0.9) / n), a = -w / 2 + at(j) * w, b = -w / 2 + at(j + 1) * w, low = q() * 0.012; k.add('carved', [box(b - a - 0.02, up + 0.2, run + 0.04, x + (a + b) / 2, y - low - 0.05 - (up + 0.2) / 2, z - run / 2 - 0.03), box(b - a - 0.02, 0.055, run + 0.1, x + (a + b) / 2, y - low - 0.0275, z - run / 2 + 0.01)], { c }); } }
    k.add('dirt', beam([x, f.y0 - 0.45, f.z0 + 0.2], [x, f.y1 - 0.45, f.z1 + 0.2], w, 0.3), { c: '30302e' }); t.put(k);
    for (const e of [-1, 1]) { t.put(rail([x + e * (w / 2 + 0.3), f.y0, f.z0 + 0.15], [x + e * (w / 2 + 0.3), f.y1, f.z1 - 0.1])); t.put(new Kit(0, 0).add('block', Array.from({ length: Math.ceil(f.n / 5) }, (_, i) => { const z = f.z0 - (i + 0.5) * run * 5, h = Math.min(f.y1 - f.y0, (i + 1) * up * 5) + 1.2; return course(0.5, h, run * 5 + 0.02, x + e * (w / 2 + 0.3), f.y0 + (i + 0.5) * up * 5 - h / 2 - 0.1, z); }), { c: '74746a' })); }
  };

  /* The Landing: a quay, a boat, and a gate somebody has nailed bills to. */
  street(-9, 17, -4, 1.9, -2.2, 1.5, 0, 3); { const q = rng(8), k = new Kit(0, 0).add('block', course(26, 3, 1.2, 4, -1.82, 2.0), { c: '646c62' }); for (let x = -9; x < 17; ) { const l = Math.min(17 - x, 1.3 + q() * 0.9); k.add('carved', box(l - 0.04, 0.42, 0.95, x + l / 2, -0.2 - q() * 0.02, 2.24 + (q() - 0.5) * 0.05), { c: ['7c7868', '86806c', '747264'][Math.floor(q() * 3)] }); x += l; } t.put(k); } yield;
  for (const x of [-7.4, -3.6, 5.2, 9]) t.put(new Kit(0, 0).add('iron', lathe([[0.02, 0.62], [0.24, 0.58], [0.26, 0.48], [0.14, 0.4], [0.15, 0.08], [0.24, 0]], 10), { c: '3c4244' }), { x, z: 2.0 });
  t.put(boat(), { x: 1.2, y: -0.95, z: 4.3, turn: 0.12 }).lamp([4.1, 0.9, 4.0], '#ffb060', 12, 8, 0.4);
  t.put(new Kit(0, 0).add('cloth', [limb([[-3.6, 0.44, 2.0], [-3.0, -0.1, 2.9], [-1.7, 0.2, 4.3]], [0.035, 0.035], 5, 6), limb([[5.2, 0.44, 2.0], [4.9, -0.1, 2.8], [4.1, 0.2, 3.8]], [0.035, 0.035], 5, 6), ...[-3.6, 5.2].flatMap((x) => [0.4, 0.46, 0.52].map((y) => new THREE.TorusGeometry(0.19, 0.035, 5, 12).rotateX(1.571).translate(x, y, 2.0)))], { c: 'a08c60' }));
  t.put(rope(4), { x: -4.4, z: -2.3 }).put(rope(5), { x: 7.9, z: 1.3, s: 0.9 }).put(coffins(), { x: 0.5, z: -3.45 }).put(nets(), { x: -8.8, z: -2.2, turn: 0.2 }).put(luggage(3), { x: 5.0, z: -3.15, turn: -0.1 }).put(glowcaps(4), { x: -2.2, z: -3.5 }).put(glowcaps(6, 9), { x: 7.2, z: -3.6 }).put(drain(), { x: -0.4, z: 1.15 }).put(drain(), { x: 9.4, z: 1.15 }); yield;
  t.put(model('barrel'), { x: -5.2, z: -2.1 }); t.put(model('crate'), { x: -6.4, z: -1.9, turn: 0.3 }); t.put(model('crate'), { x: 6.6, z: -2.2, turn: -0.2, s: 0.9 }); yield;
  t.post(-2.6, 0, -2.2); t.post(7.0, 0, -2.8, -1); t.post(17.0, 0, -2.0, -1);
  // the houses that did not make it up the hill, shoulder to shoulder against the wall
  hill(-30, 9.3, 4, -10.9, 5.4); hill(14.7, 34, 4, -10.9, 5.4); yield;
  const quay: [number, number, number, Partial<House>][] = [[-13.5, 5.4, 0.05, { corner: 0.9 }], [-7.4, 5.6, -0.03, { roof: 'hip' }], [-1.2, 5.8, 0.025, { corner: 0.7, awning: { x: 1.5, w: 2.2, c: '3c5c50' } }], [4.9, 5.4, -0.025, { awning: { x: -1.2, w: 2.6 } }], [19.4, 6, 0.05, { corner: 1.2, round: true }], [26, 6, -0.04, {}]];
  for (const [i, [x, w, tilt, more]] of quay.entries()) { put({ w, d: 5.2, floors: 1, low: 2.75, seed: 21 + i, roof: 'hip', lit: 0.8, doors: [0], ...more }, x, -0.05, -4, tilt); yield; }
  t.put(sign('fish'), { x: -9.3, y: 2.0, z: -3.95 }).put(sign('bottle', '5a2c2c'), { x: 2.9, y: 2.05, z: -3.95 });
  // the boundary stone of a city that was three hundred feet higher up
  { const spike = (x: number) => lathe([[0.02, 1.2], [0.1, 1.0], [0.3, 0.5], [0.34, 0.1], [0.42, 0]], 12).translate(x, 9.7, -2.4); const o = plot({ w: 8.2, d: 0.8 }), leg = plot({ w: 1.5, d: 1.3 }), k = new Kit(0, 0.5).add('block', pierced(8.2, 9.2, 0.8, [{ x: 0, w: 5.4, h: 4.6 }], 12, 0, -2.4), { c: '8a8270' }).add('carved', [hood(5.4, 4.6, 0.34, 1.0, 12, 0, -2.4), hood(6.1, 4.6, 0.1, 1.14, 12, 0, -2.4), sweep(o, [[0, 9.0], [0.08, 9.06], [0.08, 9.2], [0.26, 9.34], [0.4, 9.46], [0.42, 9.62], [0, 9.66]]).translate(12, 0, -2.0), lid(o, 9.66, 0.1).translate(12, 0, -2.0)], { c: PALE });
    for (const e of [-1, 1]) k.add('carved', [sweep(leg, [[0.12, 0], [0.12, 0.3], [0, 0.46], [0, 3.6], [0.06, 3.66], [0.06, 3.8], [0.2, 3.95], [0.2, 4.1], [0, 4.12]]).translate(12 + e * 3.45, 0, -1.75), lid(leg, 4.1, 0.1).translate(12 + e * 3.45, 0, -1.75), lathe([[0.02, 0.98], [0.12, 0.9], [0.32, 0.6], [0.3, 0.4], [0.1, 0.2], [0.24, 0.06], [0.24, 0]], 12).translate(12 + e * 3.45, 4.1, -2.35)], { c: PALE });
    k.add('iron', [spike(8.4), spike(15.6), spike(12)], { c: '4c7c70' }); mask((q, m, w) => k.add(q, (Array.isArray(m) ? m : [m]).map((v) => v.translate(12, 0, 0)), w), 8.55 + 0.5 - 0.25, -1.86, 1.9); t.put(k); t.put(bills(7, 0.9, 1.5, 11), { x: 8.55, y: 1.1, z: -1.74 }).put(bills(4, 0.8, 1.1, 12), { x: 15.45, y: 1.2, z: -1.74 }); } yield;
  wide(12, FLIGHTS[0], 4.2, 5); yield; for (const z of [-3.6, -10.8]) t.post(12 + (z < -9 ? 2.9 : -2.9), ground(12, z) - 0.05, z, z < -9 ? -1 : 1, 3.0);

  /* The Crooked Street: palaces that lean on each other and on chains. */
  street(-30, 9.85, -17.4, -10.6, -15.75, -12.35, 4, 9); street(9.85, 14.15, -17.4, -10.98, -15.75, -12.35, 4, 10); street(14.15, 24, -17.4, -10.6, -15.75, -12.35, 4, 12); yield; for (const [a, b] of [[-30, -20], [-20, -12.9], [-12.9, -6.3], [-6.3, 0.3], [0.3, 9.2], [14.8, 23]]) t.put(rail([a, 4, -10.9], [b, 4, -10.9], { urn: a === -6.3 })); yield;
  const row: [number, number, House][] = [
    [20, -0.05, { w: 6.6, d: 6, floors: 3, seed: 31, bay: { x: -1.2, w: 2.6, d: 0.8 } }], [13.2, 0.035, { w: 6.2, d: 6, floors: 2, seed: 32, roof: 'dome', corner: 1.3, round: true, doors: [0], wash: 0 }],
    [6.2, -0.015, { w: 6.8, d: 6, floors: 1, seed: 33, roof: 'deck', doors: [0], awning: { x: 0, w: 4.7 }, lit: 0.8 }], [-0.8, 0.015, { w: 6.4, d: 6, floors: 1, seed: 34, roof: 'deck', bay: undefined, awning: { x: 1.2, w: 3.2, c: '3c5c50' }, lit: 0.9 }],
    [-7.3, -0.015, { w: 5.8, d: 6, floors: 2, seed: 35, roof: 'deck', gaol: true, bare: [-1.2, 1.2] }]];
  for (const [x, tilt, h] of row) { put({ lit: 0.6, ...h }, x, 3.8, -17.2, tilt); yield; }
  for (const [x, w, q] of [[-2.6, 1.6, 1], [0.6, 1.4, 2], [4.4, 1.5, 3], [7.8, 1.7, 4]] as const) t.put(planter(w, q), { x, y: 7.38, z: -18.4 });
  t.put(new Kit(0, 0).add('dirt', box(43, 0.6, 10, 2.5, 3.66, -22), { c: '34362f' }).add('dirt', box(48, 0.6, 11, 0, 8.66, -43), { c: '34362f' }));
  // the surgery: a kitchen table in the open air, because the light is better
  t.put(sign('saw', '80302e'), { x: 2.95, y: 6.35, z: -17.15 }).put(sign('mask'), { x: 10.9, y: 6.5, z: -17.0 }).put(sign('key', '34403c'), { x: -4.7, y: 6.6, z: -17.15 });
  { const k = new Kit(0, 0).add('wood', [box(2.3, 0.12, 0.95, 0, 0.92, 0), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => box(0.12, 0.88, 0.12, a * 1.0, 0.44, b * 0.36)))], { c: '7a5a40' }).add('cloth', box(1.5, 0.04, 0.99, 0.1, 0.99, 0), { c: 'b8a888' }).add('iron', [box(0.6, 0.03, 0.12, -0.6, 1.03, 0.1, 0.3), box(0.36, 0.03, 0.05, -0.1, 1.03, 0.2, -0.4), box(0.36, 0.03, 0.05, 0.1, 1.03, 0.0, 0.2)], { c: 'a8b4b4' }).candles(0.85, 0.98, -0.15, 5, 4, 0.13, 1); for (let i = 0; i < 4; i++) k.add('wax', lathe([[0.02, 0], [0.09, 0.01], [0.09, 0.2], [0.04, 0.26], [0.04, 0.32]], 8).translate(-0.95 + i * 0.22, 0.98, -0.32), { c: ['5c8a78', '8c4438', '7c8c50', '4c6c84'][i] }); t.put(k, { x: 7.6, y: 4, z: -16.0, turn: -0.12 }); }
  t.lamp([6.2, 6.6, -15.2], '#ffb060', 11, 9, 0.3); t.put(new Kit(0, 0).lantern(6.2, 6.9, -15.4, 0.8).add('iron', [beam([6.2, 6.95, -17.2], [6.2, 6.95, -15.3], 0.05), beam([6.2, 6.6, -17.15], [6.2, 6.93, -16.5], 0.035)], { c: '2c3836' })); yield;
  // the gaol: a front with bars in it, and a door nobody shuts
  { const k = new Kit(0, 0.5).add('dirt', glass(1.6, 1.7, 0).translate(-7.3, 4, -17.17), { c: '0c100f' }).add('carved', [hood(1.6, 1.7, 0.26, 0.4, -7.3, 4, -17.05), hood(2.1, 1.7, 0.09, 0.5, -7.3, 4, -17.05), box(2.7, 0.14, 0.7, -7.3, 4.05, -16.95)], { c: PALE }).add('iron', [0, 1, 2, 3, 4].map((i) => box(0.06, 2.7, 0.06, 0.2 + i * 0.32, 1.35, 0).rotateY(-1.15).translate(-8.1, 4, -16.9)).concat([0.5, 1.5, 2.4].map((y) => box(1.4, 0.09, 0.05, 0.8, y, 0).rotateY(-1.15).translate(-8.1, 4, -16.9)), [box(0.26, 0.34, 0.12, 1.34, 1.3, 0).rotateY(-1.15).translate(-8.1, 4, -16.9)]), { c: '50585a' }); mask((q, m, w) => k.add(q, (Array.isArray(m) ? m : [m]).map((v) => v.translate(-7.3, 0, 0)), w), 7.5, -16.95, 1.6, true, PALE); t.put(k); }
  t.put(bench(), { x: -5.1, y: 4, z: -16.75 }).put(cafe(1), { x: 0.6, y: 4, z: -16.1 }).put(cafe(2), { x: -1.4, y: 4, z: -16.2, turn: 0.9 }).put(cafe(3), { x: 12.4, y: 4, z: -16.25, turn: -0.5 }).put(planter(1.8, 5), { x: 3.2, y: 4, z: -11.45 }).put(planter(1.6, 6), { x: -9.6, y: 4, z: -11.45 }).put(pillar(1), { x: 17.6, y: 4, z: -12.0 }).put(cart(), { x: 19.8, y: 4, z: -14.6, turn: 0.4 }).put(rubble(2), { x: -18.7, y: 4, z: -16.1 }).put(glowcaps(8, 9), { x: -17.6, y: 4, z: -11.7 }).put(drain(), { x: 1.8, y: 4, z: -15.3 }).put(drain(), { x: -8.2, y: 4, z: -12.8 }).put(glowcaps(12), { x: 9.0, y: 4, z: -16.7 }).put(planter(1.4, 7), { x: 16.6, y: 4, z: -16.35 }); t.post(-2.6, 4, -16.2); t.post(9.6, 4, -16.7, 1); yield;
  // a room that used to join two houses, now held up by chains and habit, over his head
  { const h = house({ w: 3.0, d: 5.4, floors: 1, low: 2.6, seed: 71, wash: 2, roof: 'hip', lit: 1, plainBack: false }); h.add('carved', sweep(plot({ w: 3, d: 5.4 }), [[-1.2, -0.75], [-0.4, -0.62], [0.05, -0.4], [0.05, 0.05]]), { c: PALE }).add('wood', [-1, 1].flatMap((e) => [-0.8, 0.9].map((q) => box(0.2, 0.2, 1.2, q, -0.5, e < 0 ? 0.2 : -5.6))), { c: '4c382a' }); h.chain([-1.3, 2.7, -0.2], [-2, 24, -2], 0, 2.4).chain([1.3, 2.7, -0.2], [2, 24, -2], 0, 2.4).lantern(0, -0.8, -1.4, 0.9); t.put(h, { x: -4.0, y: 8.5, z: -11.2, tilt: 0.05, lean: 0.03 }, false, 1).lamp([-4.0, 7.4, -12.7], '#ffa850', 11, 9, 0.4); } yield;

  /* Up behind it. */
  hill(-34, -17.1, 9, -26.6, 6); hill(-10.9, 34, 9, -26.6, 6); wide(-14, FLIGHTS[1], 4.6, 6); yield; t.post(-17.5, 4, -16.6, 1); t.post(-10.9, 9, -27.6, -1);
  put({ w: 7, d: 7, floors: 2, seed: 41, roof: 'hip', lit: 0.6, corner: 1.2, plainBack: false }, -23, 3.7, -18.4, -0.04); yield;

  /* The square. */
  t.put(new Kit(0, 0).add('setts', floor(-24, 24, -37.6, -28.1, 8.988), { c: '8a8474' })); t.put(kerb(-24, 24, -28.1, 9, 31)); t.put(paving(-24, -16.35, -28.0, -26.5, 9, 14, FLAGS, 1.05)); t.put(paving(-16.35, -11.65, -28.0, -26.98, 9, 18, FLAGS, 1.05)); t.put(paving(-11.65, 24, -28.0, -26.5, 9, 16, FLAGS, 1.05)); yield;
  // the pattern in the middle of it: rings round the fountain, and the crown's points going out from them
  { const k = new Kit(0, 0), q = rng(4), cx = 2, cz = -34.2, flat = (pts: [number, number][], y: number) => { const e = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, -b)))).rotateX(-Math.PI / 2).translate(cx, y, cz); return e; }, ring = (r0: number, r1: number, n: number, y: number, tone: string[]) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = ((i + 0.955) / n) * 6.283, m = (a + b) / 2, P = (w: number, l: number): [number, number] => [Math.sin(w) * l, Math.cos(w) * l]; if (cz + Math.cos(m) * r1 < -42) continue; k.add('carved', flat([P(a, r0), P(a, r1), P(m, r1), P(b, r1), P(b, r0), P(m, r0)], y - q() * 0.004), { c: tone[Math.floor(q() * tone.length)] }); } };
    ring(2.3, 2.85, 22, 9.012, ['9c9078', 'a49880', '948a74']); ring(5.1, 5.45, 48, 9.012, ['9c9078', 'a49880', '948a74']); ring(5.5, 5.68, 60, 9.012, ['6c4038', '744840']); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, l = i % 3 ? 4.1 : 4.9, P = (w: number, d: number): [number, number] => [Math.sin(w) * d, Math.cos(w) * d]; k.add('carved', flat([P(a - 0.17, 2.95), P(a, l), P(a, 2.95)], 9.012), { c: i % 3 ? '6c4038' : 'a8925c' }).add('carved', flat([P(a, 2.95), P(a, l), P(a + 0.17, 2.95)], 9.012), { c: i % 3 ? '7c5044' : 'b89c60' }); } t.put(k); } yield; for (const [a, b] of [[-10.6, -4.5], [-4.5, 1.9], [1.9, 8.3], [8.3, 14.7], [14.7, 21]]) { t.put(rail([a, 9, -27.1], [b, 9, -27.1], { urn: true })); } yield;
  t.post(-6, 9, -27.9, 1); t.post(13.6, 9, -28.2, -1); t.post(-13, 9, -41.4, 1); t.post(17, 9, -36, -1);
  // Pell's work, stacked where the public can admire it
  { const k = new Kit(0, 0), fire = ['a03a34', 'd8a040', '2c6a56', 'd8c8a4']; k.add('wood', [box(1.5, 0.5, 0.8, 0, 0.25, 0), box(1.0, 0.45, 0.7, -0.1, 0.73, 0)], { c: '6a4c36' }); for (let i = 0; i < 9; i++) { const x = -0.6 + (i % 5) * 0.3, z = (i > 4 ? 0.2 : -0.14), h = 0.9 + (i * 7 % 5) * 0.18, y = 0.5; k.add('wood', beam([x, y, z], [x, y + h, z], 0.035), { c: 'a08458' }).add('cloth', staves(0.09, 0.09, 0.5, x, y + h, z, 8), { c: fire[i % 4] }).add('cloth', new THREE.ConeGeometry(0.13, 0.22, 8).translate(x, y + h + 0.35, z), { c: fire[(i + 1) % 4] }); } t.put(k, { x: 1.1, y: 9, z: -28.6, turn: 0.3 }); t.put(new Kit(0, 0).add('iron', limb([[0, 0.3, 0], [0.3, 0.9, 0], [0.75, 1.75, 0]], [0.26, 0.23, 0.24], 12, 4), { c: '5a6468' }).add('wood', [box(0.9, 0.3, 0.7, 0.1, 0.15, 0)], { c: '5a4230' }), { x: -3.4, y: 9, z: -28.5, turn: 1.1 }); }
  // a fountain that still works, with nobody left who knows why
  { const k = new Kit(0, 0.6), basin = plot({ w: 3.4, d: 3.4, corner: 1.0 }), at = (m: THREE.BufferGeometry) => m.translate(0, 0, 1.7); k.add('carved', [at(sweep(basin, [[0.22, 0], [0.22, 0.12], [0.08, 0.2], [0.04, 0.42], [0.14, 0.52], [0.14, 0.62], [-0.16, 0.62], [-0.2, 0.3]])), lathe([[0.42, 0.2], [0.42, 0.5], [0.2, 0.7], [0.16, 1.1], [0.26, 1.2], [0.82, 1.46], [0.86, 1.56], [0.7, 1.52], [0.14, 1.5], [0.1, 1.9], [0.2, 2.0], [0.42, 2.14], [0.44, 2.2], [0.1, 2.18]], 20, 10)], { c: PALE }).add('wax', at(lid(basin, 0.46, -0.16)), { burn: 'spore', k: 0.12, c: '3c9c94' }).add('wax', Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.283; return limb([[Math.sin(a) * 0.8, 1.5, Math.cos(a) * 0.8], [Math.sin(a) * 0.98, 1.3, Math.cos(a) * 0.98], [Math.sin(a) * 1.04, 0.46, Math.cos(a) * 1.04]], [0.025, 0.035], 5, 4); }), { burn: 'spore', k: 0.22, c: '78c8bc' }); k.add('iron', [lathe([[0.17, 2.2], [0.2, 2.24], [0.17, 2.3], [0.2, 2.38], [0.16, 2.38]], 10), ...Array.from({ length: 5 }, (_, i) => new THREE.ConeGeometry(0.05, 0.24, 4).translate(Math.sin(i * 1.257) * 0.18, 2.48, Math.cos(i * 1.257) * 0.18))], { c: GOLD }); t.put(k, { x: 2.0, y: 9, z: -35.0 }).lamp([2.0, 10.4, -34.2], '#58c8bc', 7, 6, 0.12); } yield;
  put({ w: 8, d: 7, floors: 4, seed: 51, lit: 0.6, bay: { x: 1.4, w: 2.8, d: 0.9 } }, -19.5, 8.75, -42, 0.04); yield; put({ w: 7.4, d: 7, floors: 3, seed: 52, lit: 0.6, roof: 'dome', corner: 1.6, round: true, doors: [0] }, -10.2, 8.75, -42, -0.025); yield; put({ w: 8, d: 7, floors: 4, seed: 53, lit: 0.6, corner: 1.2 }, 27, 8.75, -38, -0.04); yield;
  t.put(pillar(2), { x: -11.6, y: 9, z: -40.2 }).put(statue(1), { x: 17.6, y: 9, z: -38.6, turn: -0.25 }).put(planter(1.8, 8), { x: 11.3, y: 9, z: -27.8 }).put(planter(1.6, 9), { x: 5.2, y: 9, z: -27.8 }).put(bench(), { x: -8.2, y: 9, z: -27.9, turn: 3.14 }).put(luggage(6), { x: 15.6, y: 9, z: -34.6, turn: -0.9 }).put(rubble(5), { x: -19.8, y: 9, z: -38.4 }).put(cafe(5), { x: -7.4, y: 9, z: -40.6 }).put(cafe(6), { x: -13.4, y: 9, z: -40.4, turn: 1 }).put(bench(), { x: 14.6, y: 9, z: -30.6, turn: -1.571 }).put(glowcaps(21, 9), { x: 18.2, y: 9, z: -28.0 });

  /* The opera house. */
  t.put(new Kit(0, 0).add('setts', floor(-24, 1.2, -40.9, -37.6, 8.988), { c: '8a8474' })); t.put(kerb(-24, 1.2, -40.9, 9, 33)); t.put(paving(-24, 1.2, -42.4, -41.0, 9, 15, FLAGS, 1.05)); t.put(new Kit(0, 0).add('setts', floor(14.8, 24, -44, -37.6, 8.988), { c: '8a8474' })); wide(8, FLIGHTS[2], 13, 7); yield;
  t.put(paving(-1.4, 17.4, -47, -40.58, 10.6, 17, ['8c8270', '968a76', '847c6a'], 1.3)); yield; t.put(new Kit(0, 0).add('block', course(18.9, 1.4, 7.2, 8, 9.62, -44.3), { c: '868070' }));
  // the red carpet, which is beaten daily and has not been walked on by anybody new for years
  { const f = FLIGHTS[2], run = (f.z0 - f.z1) / f.n, up = (f.y1 - f.y0) / f.n, k = new Kit(0, 0), W = 2.5, strip = (w: number, c: string, h: number) => { k.add('cloth', box(w, 0.03, 1.5, 8, 9 + h, f.z0 + 0.82), { c }).add('cloth', box(w, 0.03, 6.2, 8, 10.6 + h, f.z1 - 3.15), { c }); for (let i = 0; i < f.n; i++) k.add('cloth', [box(w, 0.03, run + 0.12, 8, f.y0 + (i + 1) * up + h, f.z0 - i * run - run / 2 + 0.03), box(w, up, 0.03, 8, f.y0 + (i + 0.5) * up + h, f.z0 - i * run + 0.075 + h)], { c }); }; strip(W, 'a8843c', 0.008); strip(W - 0.24, VELVET, 0.016); for (let i = 0; i < f.n; i++) k.add('iron', box(W + 0.3, 0.035, 0.035, 8, f.y0 + i * up + 0.05, f.z0 - i * run + 0.12), { c: GOLD }); t.put(k); }
  opera(t, 8, 10.6, -47); yield;
  // the spire that got stuck on the way down
  { const k = house({ w: 4.6, d: 4.6, floors: 2, low: 3, seed: 81, roof: 'spire', lit: 0.8, plainBack: false, far: true }); t.put(k, { x: -4.5, y: 21.5 + 14, z: -45.3, tilt: Math.PI + 0.09, lean: -0.05 }); } yield;
  // chandeliers, hung from bare rock
  for (const [x, y, z, s] of [[2.5, 17.6, -35.5, 1.5], [13.8, 18.6, -36.5, 1.3], [-9.5, 17.4, -33, 1.2], [8, 14, -8, 1.3], [-9, 12.6, -11, 1.1]] as const) { const k = new Kit(0, 0).chain([0, 1.0, 0], [0, 22, 0], 0, 1.8); for (const [q, h] of [[1.0, 0], [0.62, 0.45]] as const) { k.add('iron', new THREE.TorusGeometry(q, 0.05, 6, 20).rotateX(1.571).translate(0, h, 0), { c: 'b89048' }); const n = q > 0.8 ? 10 : 6; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, X = Math.cos(a) * q, Z = Math.sin(a) * q; k.add('wax', box(0.07, 0.2, 0.07, X, h + 0.13, Z), { c: 'e8dcc0' }).add('wax', ball(0.075, X, h + 0.31, Z, 0.8, 1.5, 0.8, 6), { burn: 'flame', k: 0.8, c: 'ffffff' }); if (i % 2) k.add('iron', beam([X, h, Z], [0, 1.0, 0], 0.03), { c: 'b89048' }); } } t.put(k, { x, y, z, s, shadow: false }).lamp([x, y - 0.4, z], '#ffb868', 26 * s, 13, 0.4); yield; }
  for (const [a, b] of [[[22, 15, -19], [18, 30, -12]], [[-3.4, 14, -19], [-8, 30, -14]], [[-19, 17, -20], [-14, 30, -18]], [[17, 11, -18], [12, 30, -20]]] as [[number, number, number], [number, number, number]][]) t.put(new Kit(0, 0).chain(a, b, 0, 3), { shadow: false });
  // flags for the opening night, never taken down, because nobody can agree that it closed
  for (const [a, b, sag] of [[[9.7, 7.9, -16.9], [17.0, 7.7, -16.9], 0.45], [[17, 12, -36], [13.6, 11.7, -28.2], 0.7], [[-7.3, 4.6, -3.8], [-2.6, 2.75, -2.3], 0.35]] as [[number, number, number], [number, number, number], number][]) t.put(bunting(a, b, sag), { shadow: false });

  /* The rock it fell through, and the rest of the city, going away along the shore. */
  for (let i = 0; i < 34; i++) { const x = -52 + (i / 33) * 112 + rr(-2, 2); t.put(new Kit(0, 0).add('rock', chip(rr(5, 9), x, rr(24, 40), rr(-66, -58), i * 7 + 3, 1.1, 5), { c: i % 3 ? '2c464a' : '34504e' }), { shadow: false }, true); if (i % 3 === 0) yield; }
  for (let i = 0; i < 44; i++) { t.put(new Kit(0, 0).add('rock', chip(rr(3.5, 7), rr(-45, 50), rr(30, 35), rr(-60, 20), i * 11 + 1, 0.8, 5), { c: i % 2 ? '34484a' : '3a4a46' }), { shadow: false }, true); if (i % 4 === 0) yield; }
  for (let i = 0; i < 26; i++) { const e = i % 2 ? 1 : -1; t.put(new Kit(0, 0).add('rock', chip(rr(5, 8), e * rr(42, 50), rr(0, 26), rr(-60, 14), i * 13 + 5, 1.2, 5), { c: '2e484a' }), { shadow: false }, true); if (i % 4 === 0) yield; }
  for (let i = 0; i < 30; i++) { const e = i % 2 ? 1 : -1, up = rr(0, 1), x = e * rr(25, 40), z = -8 - up * 36, s = 60 + i; t.put(house({ w: rr(5, 8), d: rr(5, 7), floors: 2 + Math.floor(rr(0, 3)), seed: s, roof: (['slate', 'spire', 'dome', 'slate'] as const)[i % 4], corner: i % 3 === 1 ? 1.2 : 0, lit: 0.45, far: true }), { x, y: up * 9 - 1, z, tilt: rr(-0.07, 0.07), turn: -e * rr(0, 0.35), shadow: false }, true); if (i % 4 === 0) yield; }
  // over the water, for whoever looks back: another shore, with its lamps lit
  for (let i = 0; i < 20; i++) { const x = -52 + i * 5.6 + rr(-1.5, 1.5); t.put(house({ w: rr(5, 8), d: 6, floors: 1 + Math.floor(rr(0, 4)), seed: 90 + i, roof: (['slate', 'spire', 'dome'] as const)[i % 3], lit: 0.4, far: true }), { x, y: rr(-1, 1.5), z: 56 + Math.abs(x) * -0.12, turn: Math.PI, tilt: rr(-0.06, 0.06), shadow: false }, true); if (i % 4 === 0) yield; }
  for (let i = 0; i < 24; i++) t.put(new Kit(0, 0).add('rock', chip(rr(6, 10), -60 + i * 5.2, rr(8, 34), rr(66, 74), i * 17 + 2, 1.2, 5), { c: '24403f' }), { shadow: false }, true); yield;
  // a stair is all corners, and shaded like one the whole of it goes dull: between its rails only the deepest are kept
  const stairs = [12, -14, 8].map((x, i) => ({ ...FLIGHTS[i], x, half: [2.1, 2.3, 6.5][i] - 0.35 }));
  yield* t.done(new THREE.Vector3(-28, -1, -46), new THREE.Vector3(26, 17, 4), (x, y, z, v) => (stairs.some((f) => Math.abs(x - f.x) < f.half && z < f.z0 && z > f.z1 && y < f.y1 + 0.5) ? 84 + Math.max(0, v - 84) * 0.25 : v), ready);

  const water = new Water(-1.0, '#020a0c'); water.mesh.position.set(0, -1.0, 34); g.add(water.mesh);
  g.add(shaft('#58b8bc', 0.22, [24, 40, -50], [6, 0, -30], 3, 7), shaft('#58b8bc', 0.16, [-30, 40, 10], [-6, -2, 24], 3, 8), motes(60, [-16, 20, 0, 14, -26, 4], '#ffc070', 2.2, r), motes(60, [-20, 22, 9, 20, -46, -26], '#ffd890', 2.2, r));
  const burst = new Rockets(); g.add(burst.points);
  return { group: g, town: t, water, update(time) { burst.update(time); }, fireworks() { burst.go(); } };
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
