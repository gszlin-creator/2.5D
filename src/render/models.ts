import * as THREE from 'three';
import { Kit, type Model, ball, beam, box, course, hood, lathe, limb, pane, pierced, staves, stone, tube } from './scenery';
import { rng } from './textures';

/* Everything that stands about in the underworld. Built the first time it is wanted, then only copied. */

const OAK = '6a4a34', DARK = '48342a', PALE = '8a6a4a', IRON = '50505a', RUST = '80523a', GILT = 'd09a40', BONE = 'cdbb92', RED = '8a2c26', WAX = 'e0c898', ROPE = 'a08458', LEAF = '5c7a38', BARK = { c: '7a5c42' };
const many = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
const flatten = <T>(a: T[][]) => a.flat();

/** Clustered shafts on a base, running up out of sight. */
function pillar(lobes: number, r: number, high: number, ribs = 0) {
  const k = new Kit(r * 1.7, 0.8);
  k.add('ashlar', [lathe([[r * 1.75, -0.6], [r * 1.75, 0.28], [r * 1.6, 0.34], [r * 1.6, 0.5], [r * 1.3, 0.62], [r * 1.42, 0.74], [r * 1.1, 0.9]], 8).rotateY(0.39)]);
  k.add('ashlar', lathe([[r, 0.85], [r * 0.95, high * 0.3], [r * 0.93, high * 0.66]], lobes * 4, lobes));
  for (const y of [high * 0.33, high * 0.66]) k.add('ashlar', lathe([[r * 1.02, y - 0.16], [r * 1.24, y - 0.05], [r * 1.24, y + 0.07], [r, y + 0.17]], 16));
  if (ribs) for (let i = 0; i < ribs; i++) { const a = (i / ribs) * 6.283, c = Math.cos(a), s = Math.sin(a); k.add('ashlar', limb([[c * r * 0.4, high * 0.64, s * r * 0.4], [c * r * 0.9, high * 0.82, s * r * 0.9], [c * r * 2.6, high * 1.02, s * r * 2.6], [c * r * 6, high * 1.14, s * r * 6]], [r * 0.42, r * 0.36, r * 0.3, r * 0.26], 6, 4)); }
  return k;
}
/** Robed, hooded and holding the scales. Its face is nobody's business. */
function collector(s: number) {
  const k = new Kit(0.8 * s, 0.6), w = (g: THREE.BufferGeometry) => g.scale(s, s, s);
  k.add('ashlar', [w(course(1.5, 0.5, 1.3, 0, 0.1, 0)), w(course(1.25, 0.7, 1.05, 0, 0.6, 0)), w(course(1.4, 0.12, 1.2, 0, 1.0, 0))]);
  k.add('rock', [w(lathe([[0.62, 1.05], [0.56, 1.5], [0.42, 2.3], [0.46, 2.9], [0.5, 3.15], [0.3, 3.35], [0.16, 3.45]], 22, 9)), w(limb([[-0.42, 3.15, 0], [-0.8, 2.75, 0.12], [-0.62, 2.35, 0.5]], [0.2, 0.2, 0.16], 7)), w(limb([[0.42, 3.15, 0], [0.86, 3.05, 0.2], [1.1, 3.35, 0.4]], [0.2, 0.17, 0.12], 7)), w(lathe([[0.32, 3.22], [0.36, 3.5], [0.31, 3.8], [0.16, 4.02], [0.02, 4.12]], 12).rotateX(0.1)), w(box(0.62, 1.7, 0.1, 0, 2.0, 0.42, 0, 0, -0.06))]);
  k.add('iron', w(ball(0.23, 0, 3.55, 0.17, 1, 1.25, 0.7, 8)), { c: '08060a' }).add('iron', [-0.07, 0.07].map((x) => w(ball(0.026, x, 3.6, 0.33))), { burn: 'flame', k: 0.8, c: 'ffd0a0' });
  k.add('iron', [w(beam([1.1, 3.3, 0.4], [1.1, 4.0, 0.4], 0.05)), w(box(1.3, 0.06, 0.06, 1.1, 3.98, 0.4, 0, 0.12))], { c: GILT });
  for (const [x, y] of [[0.48, 3.9], [1.72, 4.05]]) { for (const q of [-0.16, 0.16]) k.add('iron', w(beam([x, y, 0.4], [x + q, y - 0.75, 0.4], 0.016)), { c: GILT }); k.add('iron', w(lathe([[0.0, y - 0.86], [0.16, y - 0.84], [0.23, y - 0.75], [0.2, y - 0.75], [0.0, y - 0.82]], 12).translate(x, 0, 0.4)), { c: GILT }); }
  return k;
}
function shelfOfSkulls(seed: number) {
  const k = new Kit(1.3, 0.4), r = rng(seed);
  k.add('wood', [box(2.9, 3.5, 0.12, 0, 1.75, -0.34), ...[-1.45, -0.02, 1.45].map((x) => box(0.17, 3.7, 0.66, x, 1.8, 0)), ...[0.12, 0.95, 1.78, 2.61, 3.44].map((y) => box(2.95, 0.1, 0.64, 0, y, 0)), box(3.25, 0.16, 0.8, 0, 3.66, 0.02), box(2.7, 0.24, 0.5, 0, 3.86, 0)], { c: OAK });
  k.add('ashlar', course(3.3, 0.3, 0.9, 0, 0, 0));
  for (let row = 0; row < 4; row++) for (let i = 0; i < 6; i++) {
    const x = -1.2 + i * 0.46 + (i > 2 ? 0.1 : 0), y = 0.17 + row * 0.83, q = r();
    if (q < 0.6) { k.skull(x, y, 0.06 + r() * 0.08, (r() - 0.5) * 0.7, 1.15); k.add('iron', box(0.2, 0.05, 0.02, x, y - 0.05, 0.335), { c: GILT }); }
    else if (q < 0.74) k.candles(x, y, 0.05, 3, seed + i + row * 9, 0.1, 0.7);
    else if (q < 0.9) k.add('books', box(0.4, 0.44, 0.34, x, y + 0.22, 0.02), { c: 'd0c0b0' });
  }
  return k;
}
function bookcase(seed: number) {
  const k = new Kit(1.2, 0.4), r = rng(seed);
  k.add('wood', [box(0.16, 4.4, 0.7, -1.2, 2.1, 0), box(0.16, 4.4, 0.7, 1.2, 2.1, 0), box(2.7, 0.2, 0.85, 0, 4.35, 0), box(2.6, 0.3, 0.8, 0, 0.1, 0), hood(1.7, 0.3, 0.16, 0.5, 0, 4.4, 0)], { c: DARK });
  const g = new THREE.PlaneGeometry(2.3, 4), a = g.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, a.getX(i) * 2.3, a.getY(i) * 4); k.add('books', g.translate(0, 2.25, 0.16), { c: 'e0d0c0' });
  k.add('wood', many(7, (i) => box(2.3, 0.07, 0.5, 0, 0.27 + i * 0.5, 0.05)), { c: OAK });
  k.add('wood', [beam([1.45, 0, 1.0], [1.05, 3.9, 0.34], 0.08), beam([0.75, 0, 1.0], [0.55, 3.9, 0.34], 0.08), ...many(8, (i) => box(0.66, 0.05, 0.06, 1.05 - i * 0.055 + 0.02, 0.4 + i * 0.44, 0.92 - i * 0.074))], { c: PALE });
  for (let i = 0; i < 4; i++) k.add('books', box(0.4, 0.12, 0.3, -0.75 + r() * 0.1, 0.1 + i * 0.12, 0.75, r()), { c: 'd8b090' });
  return k.candles(-0.75, 0.62, 0.75, 3, seed, 0.09, 0.8);
}
function clerksDesk() {
  const k = new Kit(1.1, 0.35);
  k.add('wood', [box(2.1, 0.12, 1.05, 0, 1.18, 0), box(0.6, 1.1, 0.9, -0.72, 0.6, 0), box(0.6, 1.1, 0.9, 0.72, 0.6, 0), box(1.9, 0.9, 0.08, 0, 0.7, -0.4)], { c: OAK }).add('iron', [0.35, 0.7, 1.0].flatMap((y) => [-0.72, 0.72].map((x) => ball(0.045, x, y, 0.47))), { c: GILT });
  k.add('bone', [box(0.42, 0.05, 0.5, -0.21, 1.28, 0.08, 0, 0.08), box(0.42, 0.05, 0.5, 0.21, 1.28, 0.08, 0, -0.08)], { c: 'dcc89c' }).add('cloth', box(0.92, 0.035, 0.56, 0, 1.25, 0.08), { c: RED });
  k.add('iron', [tube(0.03, 0.05, 0.75, 0.72, 1.6, -0.15, 6), box(0.6, 0.03, 0.03, 0.72, 1.95, -0.15), ...[-0.28, 0.28].map((q) => lathe([[0, 1.55], [0.11, 1.57], [0.14, 1.62]], 9).translate(0.72 + q, 0, -0.15)), ...[-0.28, 0.28].map((q) => beam([0.72 + q, 1.95, -0.15], [0.72 + q, 1.6, -0.15], 0.012)), tube(0.16, 0.18, 0.05, 0.72, 1.26, -0.15)], { c: GILT });
  k.add('books', [box(0.4, 0.14, 0.3, -0.75, 1.31, -0.2, 0.3), box(0.36, 0.12, 0.28, -0.74, 1.44, -0.2, 0.1)], { c: 'd8b090' }).skull(-0.75, 1.5, -0.2, 0.5).candles(0.42, 1.24, -0.32, 4, 91, 0.1, 0.8);
  k.add('coin', [ball(0.15, 0.52, 1.24, 0.3, 1.2, 0.5, 1), ...many(5, (i) => tube(0.04, 0.04, 0.05 + i * 0.02, 0.8 + (i % 3) * 0.09, 1.28, 0.25 + (i % 2) * 0.1, 8))], { c: 'e8c070' });
  return k.add('wood', [box(0.55, 0.08, 0.5, 0.1, 0.62, 1.0), ...[-0.18, 0.18].flatMap((x) => [0.8, 1.2].map((z) => box(0.06, 0.6, 0.06, 0.1 + x, 0.3, z)))], { c: PALE });
}
const gravestones = [
  () => new Kit(0.45, 0.35).add('rock', [new THREE.ExtrudeGeometry(new THREE.Shape().moveTo(-0.36, -0.2).lineTo(-0.36, 0.7).absarc(0, 0.7, 0.36, Math.PI, 0, true).lineTo(0.36, -0.2) as THREE.Shape, { depth: 0.12, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 1, curveSegments: 5 }).translate(0, 0, -0.06), box(0.95, 0.16, 0.4, 0, 0.02, 0)]).add('bone', [box(0.36, 0.035, 0.02, 0, 0.62, 0.105), box(0.28, 0.035, 0.02, 0, 0.52, 0.105), box(0.32, 0.035, 0.02, 0, 0.42, 0.105)], { c: '1c1a20' }).skull(0, 0.7, 0.02, 0, 0.8),
  () => new Kit(0.45, 0.35).add('rock', [box(0.2, 1.75, 0.18, 0, 0.75, 0), box(0.78, 0.2, 0.17, 0, 1.15, 0), new THREE.TorusGeometry(0.27, 0.06, 5, 14).translate(0, 1.15, 0), box(0.6, 0.24, 0.42, 0, 0.04, 0), box(0.44, 0.2, 0.32, 0, 0.22, 0)]),
  () => new Kit(0.5, 0.35).add('rock', [lathe([[0.42, -0.1], [0.42, 0.18], [0.32, 0.24], [0.26, 0.4], [0.17, 1.6], [0, 1.85]], 4).rotateY(0.785)]).candles(0.38, 0, 0.35, 4, 12, 0.13),
  // somebody important, with the lid not quite on
  () => new Kit(1.0, 0.4).add('ashlar', [course(1.0, 0.62, 2.0, 0, 0.28, 0), course(1.2, 0.14, 2.2, 0, 0.02, 0)]).add('rock', [box(1.12, 0.15, 2.12, 0.16, 0.68, 0.05, 0.16, 0.04), ball(0.2, 0.2, 0.8, -0.65, 1, 0.6, 1.1), box(0.42, 0.14, 1.05, 0.18, 0.78, 0.05, 0.16)]).candles(-0.35, 0.62, 0.8, 3, 31, 0.1).candles(0.75, 0, 0.9, 5, 32, 0.18),
];
/** A bay of a church wall: tracery, buttresses and what is left of the glass. */
function bay(broken: boolean, lit: 'flame' | 'spore' | null) {
  const k = new Kit(0, 0.9);
  k.add('ashlar', pierced(5.2, broken ? 4.6 : 6.4, 0.55, broken ? [{ x: 0, y: 0.9, w: 2.4, h: 1.7 }] : [{ x: 0, y: 0.9, w: 2.4, h: 2.6 }]));
  k.add('ashlar', [hood(2.4, broken ? 1.7 : 2.6, 0.2, 0.85).translate(0, 0.9, 0), course(3.1, 0.22, 0.95, 0, 0.85, 0), ...[-2.6, 2.6].flatMap((x) => [course(0.75, broken && x > 0 ? 2.6 : 5.4, 1.0, x, 1.2, 0.1), course(0.95, 1.0, 1.3, x, 0.2, 0.1)])]);
  if (!broken) k.add('ashlar', [course(5.8, 0.25, 0.8, 0, 6.45, 0), ...[-2.6, 2.6].map((x) => lathe([[0.42, 0], [0.32, 0.3], [0.1, 1.3], [0.12, 1.4], [0, 1.55]], 6).translate(x, 3.9, 0.1))]);
  const h = broken ? 1.7 : 2.6; k.add('iron', [box(0.09, h + 1.9, 0.1, 0, 0.9 + (h + 1.9) / 2, 0), ...[-0.6, 0.6].map((x) => box(0.07, h + 0.9, 0.08, x, 0.9 + (h + 0.9) / 2, 0)), ...many(Math.floor(h), (i) => box(2.4, 0.06, 0.08, 0, 1.6 + i * 0.85, 0)), new THREE.TorusGeometry(0.42, 0.05, 5, 14).translate(0, 0.9 + h + 0.9, 0)], { c: '3a3840' });
  if (lit) { k.add('books', pane(2.4, h, 0, 0.9, -0.1), { burn: lit, k: 0.32, c: lit === 'flame' ? 'ffb890' : 'c0fff0' }); k.light(lit, 0, 2, 1.1, 4, 0.55); }
  if (broken) k.add('rock', many(9, (i) => stone(0.2 + (i % 4) * 0.1, 1.2 + (i % 5) * 0.45, 0.08, 0.6 + (i % 3) * 0.4, i + 5)));
  return k;
}
/** Behind everything: a church the size of a hill, still open for payments. */
function cathedral() {
  const k = new Kit(0, 0), bays = [-7.2, -3.6, 0, 3.6, 7.2];
  k.add('ashlar', [pierced(18.6, 7.4, 1.4, bays.map((x) => ({ x, w: 2.3, h: 3.2 }))), pierced(18.6, 4.6, 1.0, flatten(bays.map((x) => [-0.75, 0.75].map((q) => ({ x: x + q, y: 0.6, w: 0.85, h: 1.9 })))), 0, 7.4, -0.3), course(19, 0.4, 1.8, 0, 7.4, 0), course(19, 0.35, 1.5, 0, 12.0, -0.2), pierced(7.6, 6, 0.9, [], 0, 12.1, -0.4, [[0, 2.6, 2.05]])]);
  k.add('ashlar', bays.map((x) => hood(2.3, 3.2, 0.24, 1.8, x, 0, 0)));
  for (const x of [-9, -5.4, -1.8, 1.8, 5.4, 9]) k.add('ashlar', [course(0.8, 7.6, 1.9, x, 3.7, 0.25), course(0.6, 5, 1.3, x, 9.8, 0), lathe([[0.42, 0], [0.34, 0.5], [0.1, 2.4], [0, 2.7]], 6).translate(x, 12.2, 0)]);
  // the rose, and the scales in it
  k.add('ashlar', [new THREE.TorusGeometry(2.1, 0.2, 6, 28).translate(0, 14.7, 0.1), ...many(12, (i) => box(0.1, 1.3, 0.2).translate(0, 1.35, 0).rotateZ(i * 0.5236).translate(0, 14.7, -0.1)), new THREE.TorusGeometry(0.7, 0.11, 5, 18).translate(0, 14.7, 0)]);
  k.add('books', new THREE.CircleGeometry(2.05, 28).translate(0, 14.7, -0.35), { burn: 'flame', k: 0.5, c: 'ff9a70' });
  for (const x of bays) { k.add('books', [-0.75, 0.75].map((q) => pane(0.85, 1.9, x + q, 8.0, -0.4)), { burn: 'flame', k: 0.34, c: 'ffb070' }); if (x % 7.2) k.add('wax', pane(2.3, 3.2, x, 0, -0.5), { c: '0a0c12' }); }
  k.add('books', pane(2.3, 3.2, 0, 0, -0.5), { burn: 'flame', k: 0.5, c: 'ffa860' });
  return k;
}
function flag(hang = 0.35) {
  const g = new THREE.PlaneGeometry(1.15, 2.7, 4, 7), p = g.attributes.position, a = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(x * 7) * 0.07 * (1.6 - y)); if (y < -1.3) p.setY(i, y + [0.5, 0.05, 0.75, 0.2, 0.6][Math.round((x / 1.15 + 0.5) * 4)]); a.setXY(i, x, y); } g.computeVertexNormals(); const back = g.clone(); back.index!.array.reverse(); back.computeVertexNormals();
  const k = new Kit(0.2, 0), e = 0.06; k.add('cloth', [g.translate(0, 2.25, 0), back.translate(0, 2.25, -0.012)], { c: '7c2824', hang });
  k.add('coin', [box(0.03, 1.0, 0.01, 0, 2.55, e), box(0.68, 0.035, 0.01, 0, 2.95, e), box(0.3, 0.035, 0.01, 0, 2.05, e), ...[-0.33, 0.33].flatMap((x) => [beam([x, 2.95, e], [x - 0.12, 2.6, e], 0.014, 0.01), beam([x, 2.95, e], [x + 0.12, 2.6, e], 0.014, 0.01), box(0.28, 0.05, 0.012, x, 2.58, e)])], { c: 'b08040', hang });
  return k;
}
function post(): Kit {
  const k = new Kit(0.32, 0.4);
  k.add('ashlar', lathe([[0.27, -0.2], [0.27, 0.16], [0.2, 0.22], [0.2, 0.36], [0.1, 0.42]], 6)).add('iron', [lathe([[0.075, 0.38], [0.05, 0.6], [0.05, 1.2], [0.085, 1.25], [0.05, 1.32], [0.045, 2.45], [0.09, 2.5], [0.03, 2.6], [0.06, 2.68], [0, 2.8]], 7), limb([[0, 1.75, 0], [0.26, 2.05, 0], [0.3, 2.35, 0], [0.62, 2.42, 0], [0.7, 2.3, 0]], [0.028, 0.026, 0.024, 0.02], 5), new THREE.TorusGeometry(0.1, 0.02, 4, 10, 5).translate(0.2, 2.3, 0)], { c: IRON });
  return k.lantern(0.66, 2.24, 0, 0.92);
}
const bollard = () => new Kit(0.28, 0.35).add('ashlar', [course(0.36, 0.95, 0.36, 0, 0.36, 0), course(0.48, 0.14, 0.48, 0, 0.02, 0)]).add('rock', [lathe([[0.31, 0], [0.31, 0.08], [0.0, 0.3]], 4).rotateY(0.785).translate(0, 0.84, 0)]).add('iron', new THREE.TorusGeometry(0.07, 0.02, 4, 8).translate(0, 0.7, 0.2), { c: IRON });
const rubble = (seed: number, wide: number, n: number) => { const r = rng(seed), k = new Kit(wide * 0.8, 0.25); for (let i = 0; i < n; i++) { const d = Math.sqrt(r()) * wide, a = r() * 6.3, s = (0.09 + r() * 0.3) * (1.25 - (d / wide) * 0.7); k.add(i % 3 ? 'rock' : 'ashlar', i % 3 ? stone(s, Math.cos(a) * d, s * 0.3, Math.sin(a) * d * 0.7, seed * 9 + i) : box(s * 1.8, s * 1.1, s * 1.3, Math.cos(a) * d, s * 0.4, Math.sin(a) * d * 0.7, r() * 3, (r() - 0.5) * 0.7)); } return k; };
const boulder = (seed: number) => new Kit(0.75, 0.4).add('rock', [stone(0.75, 0, 0.18, 0, seed, 0.75, 2), stone(0.4, 0.78, 0.08, 0.25, seed + 1), stone(0.24, -0.72, 0.03, 0.4, seed + 2), stone(0.14, 0.5, 0.02, 0.7, seed + 3)]);
const bones = (seed: number) => { const r = rng(seed), k = new Kit(0.5, 0.15); for (let i = 0; i < 9; i++) { const a = r() * 6.3, x = (r() - 0.5) * 0.9, z = (r() - 0.5) * 0.7, l = 0.16 + r() * 0.16, y = 0.04 + r() * 0.12; k.add('bone', limb([[x - Math.cos(a) * l, y, z - Math.sin(a) * l], [x, y + 0.03, z], [x + Math.cos(a) * l, y, z + Math.sin(a) * l]], [0.045, 0.024, 0.024, 0.048], 5, 2), { c: BONE }); } return k.skull(0.1, 0.08, 0.1, r() * 3, 1.1).skull(-0.3, 0, 0.25, 2.4 * r(), 1); };
const cage = (tenant: boolean) => {
  const k = new Kit(0, 0), h = { hang: 0.9 }; k.chain([0, 9, 0], [0, 4.1, 0], 0, 1.3, 0.8);
  k.add('iron', [lathe([[0.02, 4.1], [0.2, 3.98], [0.46, 3.72], [0.48, 3.66]], 9), lathe([[0.5, 2.36], [0.5, 2.28], [0, 2.25]], 9), ...[3.66, 3.05, 2.4].map((y) => new THREE.TorusGeometry(0.47, 0.028, 4, 14).rotateX(1.571).translate(0, y, 0)), ...many(9, (i) => box(0.035, 1.35, 0.035, Math.cos(i * 0.698) * 0.47, 3.0, Math.sin(i * 0.698) * 0.47))], { c: IRON, ...h });
  if (tenant) { k.add('bone', [ball(0.15, 0.06, 2.95, 0.12), box(0.14, 0.09, 0.12, 0.07, 2.83, 0.18), limb([[0, 2.8, 0], [-0.05, 2.6, -0.06], [0, 2.38, 0]], [0.045, 0.06, 0.08], 6), ...many(3, (i) => new THREE.TorusGeometry(0.13 - i * 0.01, 0.018, 4, 8, 4.6).rotateX(1.4).translate(-0.02, 2.72 - i * 0.09, 0.02)), limb([[0.05, 2.4, 0.05], [0.25, 2.55, 0.25], [0.3, 2.2, 0.42], [0.3, 1.95, 0.45]], [0.035, 0.03, 0.03, 0.04], 5)], { c: BONE, ...h }).add('iron', [0.02, 0.12].map((x) => ball(0.035, x, 2.97, 0.25)), { c: '0a080a', ...h }); }
  else { k.add('dirt', lathe([[0.4, 2.36], [0.38, 2.6], [0, 2.72]], 8), { burn: 'flame', k: 0.5, c: 'ff7038', ...h }).light('flame', 0, 2.3, 0, 4.4, 0.8); }
  return k;
};
const chandelier = () => {
  const k = new Kit(0, 0), h = { hang: 0.5 }; k.chain([0, 10, 0], [0, 5.3, 0], 0, 1.4, 0.4);
  for (const [R, y] of [[1.15, 4.1], [0.6, 4.7]] as const) { k.add('iron', [new THREE.TorusGeometry(R, 0.05, 5, 22).rotateX(1.571).translate(0, y, 0) as THREE.BufferGeometry, ...[0, 1, 2, 3].map((i) => beam([Math.cos(i * 1.571) * R, y, Math.sin(i * 1.571) * R], [0, 5.35, 0], 0.03))], { c: '6a5a48', ...h }); const n = R > 1 ? 10 : 5; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, x = Math.cos(a) * R, z = Math.sin(a) * R; k.add('wax', [tube(0.045, 0.055, 0.2, x, y + 0.14, z, 6), limb([[x, y, z], [x * 1.03, y - 0.12, z * 1.03]], [0.03, 0.004], 4, 2)], { c: WAX, ...h }).add('wax', new THREE.OctahedronGeometry(0.042).scale(0.75, 2.2, 0.75).translate(x, y + 0.33, z), { burn: 'flame', k: 1.1, c: 'ffffff', ...h }); } }
  return k.light('flame', 0, 4, 0, 5.2, 1.15);
};
const teeth = (seed: number) => { const r = rng(seed), k = new Kit(0, 0); for (let i = 0; i < 6; i++) { const x = (r() - 0.5) * 2.6, z = (r() - 0.5) * 1.6, l = 2 + r() * 3.6, w = 0.22 + r() * 0.4; k.add('rock', lathe([[0, 9 - l], [w * 0.22, 9 - l * 0.8], [w * 0.4, 9 - l * 0.55], [w * 0.8, 9 - l * 0.25], [w * 1.5, 9.4]], 8).translate(x, 0, z)); } return k; };
const barrel = () => new Kit(0.42, 0.3).add('wood', staves(0.3, 0.38, 0.5, 0, 0.72, 0, 12), { c: PALE }).add('wood', [staves(0.38, 0.3, 0.5, 0, 0.23, 0, 12), tube(0.27, 0.27, 0.02, 0, 0.93, 0)], { c: PALE }).add('iron', [0.1, 0.38, 0.62, 0.9].map((y) => tube(y > 0.3 && y < 0.7 ? 0.395 : 0.33, y > 0.3 && y < 0.7 ? 0.395 : 0.33, 0.06, 0, y, 0, 12)), { c: RUST });
const crate = (s = 0.75) => new Kit(s * 0.75, 0.25).add('wood', box(s * 0.94, s * 0.94, s * 0.94, 0, s / 2, 0), { c: OAK }).add('wood', [0, 1].flatMap((f) => [...[-1, 1].flatMap((a) => [-1, 1].map((b) => box(f ? s * 0.12 : s, f ? s : s * 0.12, s * 0.12, f ? a * s * 0.45 : 0, f ? s / 2 : s / 2 + a * s * 0.45, b * s * 0.45))), ...(f ? [beam([-s * 0.4, s * 0.1, s * 0.48], [s * 0.4, s * 0.9, s * 0.48], s * 0.1, 0.05)] : [])]), { c: PALE });
const stores = (seed: number) => { const r = rng(seed), k = new Kit(1, 0.35), at = (x: number, y: number, z: number, s: number, q: number) => { k.add('wood', box(s, s, s, x, y + s / 2, z, q), { c: q > 0.2 ? OAK : PALE }).add('iron', [box(s * 1.03, 0.05, s * 1.03, x, y + s * 0.15, z, q), box(s * 1.03, 0.05, s * 1.03, x, y + s * 0.85, z, q)], { c: RUST }); }; at(0, 0, 0, 0.8, r() * 0.5); at(0.85, 0, 0.15, 0.6, 0.5); at(0.1, 0.8, 0.02, 0.55, 0.6); for (const [x, z] of [[-0.75, 0.2], [-0.62, -0.5]]) k.add('wood', [staves(0.26, 0.33, 0.42, x, 0.63, z), staves(0.33, 0.26, 0.42, x, 0.21, z)], { c: PALE }).add('iron', [0.12, 0.42, 0.74].map((y) => tube(y === 0.42 ? 0.34 : 0.285, y === 0.42 ? 0.34 : 0.285, 0.05, x, y, z)), { c: RUST }); return k.add('cloth', [ball(0.3, 0.55, 0.2, 0.7, 1, 0.85, 0.9, 9), ball(0.09, 0.56, 0.5, 0.7, 1, 0.9, 1, 6)], { c: ROPE }).add('cloth', limb([[0.5, 0.44, 0.7], [0.62, 0.46, 0.72]], [0.07, 0.07], 6), { c: RED }); };
const hoard = (seed: number) => { const r = rng(seed), k = new Kit(1.1, 0.12); k.add('coin', [lathe([[1.1, -0.02], [0.8, 0.16], [0.45, 0.42], [0.15, 0.56], [0, 0.58]], 14), lathe([[0.6, -0.02], [0.35, 0.16], [0, 0.24]], 10).translate(0.95, 0, 0.35)], { c: 'f0c878' }); k.add('wood', [box(0.95, 0.5, 0.6, -0.65, 0.32, -0.4, 0.35), box(0.95, 0.12, 0.62, -0.76, 0.75, -0.68, 0.35, 0, -1.0)], { c: OAK }).add('iron', [-0.36, 0.36].map((x) => box(0.07, 0.54, 0.64, -0.65 + x * 0.94, 0.33, -0.4 - x * 0.34, 0.35)), { c: GILT }); for (let i = 0; i < 26; i++) { const a = r() * 6.3, d = 0.8 + r() * 0.9; k.add('coin', new THREE.CylinderGeometry(0.06, 0.06, 0.016, 7).rotateX((r() - 0.5) * 0.8).translate(Math.cos(a) * d, 0.03, Math.sin(a) * d * 0.7), { c: 'ffd890' }); } k.add('iron', [lathe([[0.09, 0.5], [0.03, 0.55], [0.03, 0.66], [0.13, 0.76], [0.14, 0.88], [0.11, 0.88]], 9).rotateZ(0.4).translate(0.4, -0.06, 0)], { c: 'f0b850' }); return k.skull(0.35, 0.36, 0.3, 0.6); };

// ---- the drowned parts
const mooring = () => new Kit(0.36, 0.3).add('wood', staves(0.2, 0.23, 1.5, 0, 0.35, 0, 9), { c: DARK }).add('cloth', [0.62, 0.72, 0.82].map((y) => (new THREE.TorusGeometry(0.235, 0.05, 5, 14).rotateX(1.5).translate(0, y, 0)) as THREE.BufferGeometry).concat([limb([[0.2, 0.7, 0.1], [0.45, 0.35, 0.3], [0.5, 0.04, 0.55], [0.15, 0.05, 0.75], [-0.25, 0.05, 0.6]], [0.045, 0.045], 6, 5), new THREE.TorusGeometry(0.26, 0.05, 5, 14).rotateX(1.571).translate(0.75, 0.06, 0.5), new THREE.TorusGeometry(0.2, 0.05, 5, 12).rotateX(1.571).translate(0.75, 0.15, 0.5)]), { c: ROPE });
export function boatHull(k: Kit, x: number, y: number, z: number, turn: number, s: number) {
  const n = 13, P: number[] = [], uv: number[] = [], I: number[] = [], prof = [[0, 0], [0.55, 0.05], [0.9, 0.34], [1, 0.68]];
  for (let i = 0; i <= n; i++) { const t = (i / n) * 2 - 1, w = 0.62 * (1 - Math.abs(t) ** 2.6) + 0.02, up = Math.abs(t) ** 3 * 0.34; for (const q of [-1, 1]) for (const [a, b] of prof) { P.push(t * 1.75, b + up, q * a * w); uv.push(t * 1.75, a * 0.9 + b); } if (i) for (const q of [0, 1]) for (let j = 0; j < 3; j++) { const a = (i - 1) * 8 + q * 4 + j, b = a + 8; if (q) I.push(a, b, a + 1, b, b + 1, a + 1); else I.push(a, a + 1, b, b, a + 1, b + 1); } }
  const make = (flip: boolean) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.map((v, i) => (flip && i % 3 === 1 ? v + 0.05 : v)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(flip ? [...I].reverse() : I); g.computeVertexNormals(); return g; };
  const put = (g: THREE.BufferGeometry) => g.scale(s, s, s).rotateY(turn).translate(x, y, z);
  return k.add('wood', [put(make(false)), put(make(true))], { c: OAK }).add('wood', [-0.7, 0.1, 0.85].map((q) => put(box(0.26, 0.06, 1.1 - Math.abs(q) * 0.35, q, 0.5, 0))), { c: PALE }).add('wood', [1, -1].map((q) => put(limb([[-1.74, 1.02, 0], [-1.2, 0.8, q * 0.42], [0, 0.69, q * 0.64], [1.2, 0.8, q * 0.42], [1.74, 1.02, 0]], [0.05, 0.05], 5, 4, true))), { c: DARK });
}
const barge = () => { const k = boatHull(new Kit(0, 0.3), 0, 0, 0, 0.2, 1.25); for (const [x, y, s] of [[0.5, 0.45, 0.55], [1.05, 0.5, 0.42], [0.65, 1.0, 0.36]]) k.add('wood', box(s, s, s, x, y + s / 2, 0.02 - x * 0.2, 0.4), { c: PALE }); k.add('wood', beam([-1.55, 0.7, 0.35], [-1.6, 2.5, 0.35], 0.07), { c: DARK }).add('iron', beam([-1.6, 2.45, 0.35], [-1.25, 2.5, 0.35], 0.04), { c: IRON }); return k.lantern(-1.27, 2.42, 0.35, 0.8, 'flame'); };
/** A tenement built on somebody else's bridge, one floor at a time. */
function house(seed: number, roofC: string, wallC: string, floors = 2) {
  const r = rng(seed), k = new Kit(1.8, 0.6), w = 2.6 + r() * 0.8, d = 2.2; let y = 0.5;
  k.add('ashlar', course(w + 0.2, 1.0, d + 0.2, 0, 0.2, 0));
  for (let f = 0; f < floors; f++) {
    const W = w + f * 0.36, D = d + f * 0.3, h = 1.75; k.add('cloth', box(W, h, D, 0, y + h / 2, 0), { c: wallC });
    k.add('wood', [...[-1, 1].flatMap((a) => [box(0.17, h, 0.17, a * (W / 2 - 0.03), y + h / 2, D / 2 - 0.03), box(0.17, h, 0.17, a * (W / 2 - 0.03), y + h / 2, -D / 2 + 0.03)]), box(W + 0.12, 0.17, D + 0.12, 0, y + 0.04, 0), box(W + 0.12, 0.17, D + 0.12, 0, y + h, 0), box(0.13, h, 0.1, 0, y + h / 2, D / 2 + 0.01), beam([-W / 2, y + 0.1, D / 2 + 0.02], [-W / 2 + 0.55, y + h - 0.1, D / 2 + 0.02], 0.1, 0.06), beam([W / 2, y + 0.1, D / 2 + 0.02], [W / 2 - 0.55, y + h - 0.1, D / 2 + 0.02], 0.1, 0.06), ...many(4, (i) => box(0.13, 0.14, 0.4, -W / 2 + (i + 0.5) * (W / 4), y - 0.08, D / 2 + 0.02))], { c: DARK });
    for (const x of [-W * 0.25, W * 0.25]) { if (f === 0 && x > 0) { k.add('wood', box(0.72, 1.35, 0.08, x, y + 0.75, D / 2 + 0.02, 0), { c: OAK }).add('ashlar', course(1.0, 0.2, 0.6, x, y - 0.1, D / 2 + 0.3)); continue; } const lit = r() < 0.75; k.add('wax', box(0.62, 0.78, 0.04, x, y + 0.95, D / 2 + 0.01), lit ? { burn: 'flame', k: 0.75, c: 'ffc880' } : { c: '10141c' }).add('wood', [box(0.05, 0.8, 0.06, x, y + 0.95, D / 2 + 0.05), box(0.64, 0.05, 0.06, x, y + 1.0, D / 2 + 0.05), box(0.8, 0.09, 0.16, x, y + 0.52, D / 2 + 0.06), box(0.76, 0.08, 0.1, x, y + 1.38, D / 2 + 0.05), ...[-1, 1].map((q) => box(0.26, 0.8, 0.04, x + q * 0.47, y + 0.95, D / 2 + 0.08, q * -0.35))], { c: PALE }); if (lit) k.light('flame', x, y, D / 2 + 0.7, 2.6, 0.4); }
    y += h;
  }
  const W = w + floors * 0.36 + 0.3, D = d + floors * 0.3 + 0.4, H = 1.9, l = Math.hypot(H, D / 2) + 0.2, a = Math.atan2(H, D / 2);
  const slope = (q: number) => { const g = new THREE.PlaneGeometry(W, l, 8, 3), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) { u.setXY(i, u.getX(i) * W, u.getY(i) * l); p.setZ(i, -0.13 * (1 - (p.getX(i) / (W / 2)) ** 2)); } return g.rotateX(-1.571 + a).translate(0, y + H / 2 - 0.08, D / 4).rotateY(q ? Math.PI : 0); };
  k.add('roof', [slope(0), slope(1)], { c: roofC }).add('wood', [0, 1].flatMap((q) => [-1, 1].map((s) => beam([(s * W) / 2, y - 0.1, q ? D / 2 : -D / 2], [(s * W) / 2, y + H, 0], 0.16, 0.12))).concat(box(W + 0.2, 0.14, 0.16, 0, y + H - 0.05, 0)), { c: DARK });
  for (const s of [-1, 1]) k.add('cloth', new THREE.BufferGeometry().copy(new THREE.ShapeGeometry(new THREE.Shape().moveTo(-D / 2 + 0.2, 0).lineTo(D / 2 - 0.2, 0).lineTo(0, H - 0.1) as THREE.Shape)).rotateY(s * 1.571).translate(s * (W / 2 - 0.16), y, 0), { c: wallC });
  return k.add('ashlar', [course(0.55, 2.3, 0.55, W * 0.28, y + 1.4, -0.45), course(0.7, 0.16, 0.7, W * 0.28, y + 2.5, -0.45)]);
}
/** Arches striding off into the dark, with a street along the top. */
function aqueduct(town: boolean) {
  const k = new Kit(0, 0), bays = [-6.3, -2.1, 2.1, 6.3];
  k.add('ashlar', [pierced(16.8, 6.2, 1.8, bays.map((x) => ({ x, w: 3.1, h: 2.4 }))), course(17, 0.35, 2.3, 0, 6.25, 0), ...many(12, (i) => course(0.3, 0.65, 0.3, -7.7 + i * 1.4, 6.7, 1.0)), course(16.8, 0.14, 0.4, 0, 7.05, 1.0)]);
  k.add('ashlar', bays.map((x) => hood(3.1, 2.4, 0.26, 2.15, x, 0, 0))); for (const x of [-8.4, -4.2, 0, 4.2, 8.4]) k.add('ashlar', [lathe([[1.0, -1], [0.9, 0.6], [0.62, 1.0], [0.5, 3.4], [0, 4.2]], 6).translate(x, 0, 0.85)]);
  if (town) k.lantern(-4.2, 8.6, 1.0, 1.5, 'lamp').lantern(4.2, 8.6, 1.0, 1.5, 'lamp').add('iron', [-4.2, 4.2].flatMap((x) => [box(0.09, 1.9, 0.09, x - 0.3, 7.9, 1.0), box(0.5, 0.07, 0.07, x - 0.1, 8.7, 1.0)]), { c: IRON });
  // it leaks, and has been reported
  const fall = new THREE.PlaneGeometry(1.5, 8, 3, 1), a = fall.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * 1.5, a.getY(i) * 5); return k.add('wax', fall.translate(2.1, 2.6, 1.25), { c: '88c8d0', flow: true }).add('ashlar', course(1.9, 0.5, 0.7, 2.1, 6.5, 1.05));
}
const crane = () => { const k = new Kit(1.4, 0.5); k.add('wood', [beam([-0.9, 0, 0.5], [0, 4.3, 0], 0.26), beam([0.9, 0, 0.5], [0, 4.3, 0], 0.26), beam([0, 0, -1.1], [0, 4.3, 0], 0.24), beam([-0.75, 0.9, 0.38], [0.75, 0.9, 0.38], 0.18), beam([-0.6, 3.3, 0], [3.4, 5.2, 0], 0.24), beam([0, 2.2, 0], [1.9, 4.45, 0], 0.16)], { c: DARK }); k.add('wood', [new THREE.TorusGeometry(0.95, 0.1, 5, 20).translate(-0.2, 2.1, 0.55), ...many(8, (i) => box(0.09, 1.9, 0.09, 0, 0, 0, 0, i * 0.3927).translate(-0.2, 2.1, 0.55))], { c: PALE }); k.chain([3.3, 5.1, 0], [3.3, 2.7, 0], 0, 1, 0.4); k.add('wood', [box(1.2, 0.1, 1.0, 3.3, 1.75, 0), box(0.55, 0.5, 0.5, 3.1, 2.05, 0.1, 0.2), box(0.4, 0.36, 0.4, 3.62, 1.98, -0.1, 0.5)], { c: OAK, hang: 0.4 }).add('cloth', [-0.55, 0.55].flatMap((x) => [-0.45, 0.45].map((z) => beam([3.3 + x, 1.8, z], [3.3, 2.75, 0], 0.03))), { c: ROPE, hang: 0.4 }); return k; };
/** A toll booth, still attended in principle. */
const booth = () => { const k = new Kit(1.4, 0.4); k.add('ashlar', lathe([[1.35, -0.1], [1.35, 0.2], [1.2, 0.28]], 8)); k.add('iron', [lathe([[1.08, 0.2], [1.08, 1.25], [1.2, 1.3], [1.2, 1.4]], 8), lathe([[1.25, 3.3], [1.3, 3.45], [1.1, 3.6], [1.05, 3.95], [0.8, 4.4], [0.35, 4.7], [0.12, 4.8], [0.16, 4.95], [0.03, 5.1], [0.03, 5.5], [0, 5.5]], 16), ...many(8, (i) => box(0.12, 2.1, 0.12, Math.cos(i * 0.785 + 0.39) * 1.12, 2.35, Math.sin(i * 0.785 + 0.39) * 1.12)), ...[2, 3, 4, 6, 7].map((i) => hood(0.62, 0.0, 0.1, 0.1).translate(0, 2.75, 1.05).rotateY(-i * 0.785))], { c: '5c8478' }).add('books', [box(1.3, 1.5, 0.1, 0, 2.2, -0.75)], { c: 'd0c0b0' }).add('cloth', [limb([[-0.7, 3.3, 0.85], [-0.8, 2.7, 0.8], [-0.95, 2.0, 0.6]], [0.22, 0.14, 0.2], 7)], { c: RED }).add('wood', box(1.6, 0.09, 0.7, 0, 1.42, 0.95), { c: OAK }).add('bone', box(0.5, 0.05, 0.36, 0.05, 1.5, 1.0, 0.2), { c: 'dcc89c' }); return k.candles(-0.5, 1.46, 0.95, 4, 61, 0.1).lantern(0.75, 3.25, 1.05, 0.9, 'lamp', 0.1); };

// ---- the pit
const trestle = (seed: number) => { const k = new Kit(1.5, 0.5), h = 4.4 + (seed % 3) * 0.5; k.add('wood', [beam([-1.5, -0.3, 0], [-1.15, h, 0], 0.3), beam([1.5, -0.3, 0], [1.15, h, 0], 0.3), box(3.7, 0.34, 0.36, 0, h + 0.1, 0), beam([-1.25, h - 1.5, 0], [-0.3, h, 0], 0.18), beam([1.25, h - 1.5, 0], [0.3, h, 0], 0.18), beam([-1.4, 1.0, 0.1], [1.25, h - 1.2, 0.1], 0.13), beam([-0.95, h, -0.1], [-0.8, 11, -0.5], 0.22), beam([0.95, h, -0.1], [1.05, 11, -0.5], 0.22)], { c: OAK }).add('iron', [-1.17, 1.17].flatMap((x) => [box(0.42, 0.1, 0.44, x, h - 0.2, 0), box(0.42, 0.1, 0.44, x * 1.12, h - 2.2, 0)]), { c: RUST }); return k.lantern(0, h - 0.05, 0.05, 0.95, 'lamp', 0.15); };
/** The winding gear: how anything gets out, when it does. */
const winding = () => { const k = new Kit(0, 0), H = 11; k.add('wood', [...[-1, 1].flatMap((x) => [-1, 1].map((z) => beam([x * 2.6, -1, z * 1.6], [x * 0.8, H, z * 0.6], 0.42))), ...[2, 5, 8].flatMap((y) => { const w = 2.6 - (y / H) * 1.8 + 0.2, d = 1.6 - y / H; return [box(w * 2, 0.26, 0.26, 0, y, d), box(w * 2, 0.26, 0.26, 0, y, -d), beam([-w, y, d], [w * 0.75, y + 2.9, d * 0.8], 0.17), beam([w, y, d], [-w * 0.75, y + 2.9, d * 0.8], 0.17)]; }), box(3.6, 0.4, 2.2, 0, H, 0)], { c: OAK }).add('iron', [new THREE.TorusGeometry(1.7, 0.16, 6, 26).translate(0, H + 1.5, 0), ...many(6, (i) => box(0.12, 3.3, 0.12, 0, 0, 0, 0, i * 0.5236).translate(0, H + 1.5, 0)), ball(0.3, 0, H + 1.5, 0)], { c: RUST }); k.add('cloth', [beam([1.7, H + 1.5, 0], [1.7, 1, 0], 0.08), beam([-1.5, H + 2.2, 0], [-8, 0, -1], 0.08)], { c: ROPE }).add('iron', [box(1.2, 1.3, 1.2, 1.7, 3.4, 0)], { c: RUST }); return k.lantern(-1.7, 5, 1.4, 1.6, 'lamp').lantern(1.4, 8, 1.2, 1.5, 'lamp'); };
/** A furnace as big as a chapel, and fed more often. */
const furnace = (s: number) => { const k = new Kit(1.9 * s, 0.6), f = (g: THREE.BufferGeometry) => g.scale(s, s, s); k.add('ashlar', [f(lathe([[1.75, -0.4], [1.75, 0.5], [1.55, 0.6], [1.45, 2.6], [1.1, 3.4], [0.72, 3.9], [0.66, 7], [0.8, 7.1], [0.8, 7.35], [0.55, 7.35]], 14)), f(hood(1.1, 0.55, 0.24, 0.6).translate(0, 0.35, 1.4))]).add('iron', [f(tube(1.62, 1.66, 0.14, 0, 1.0, 0, 14)), f(tube(1.5, 1.52, 0.14, 0, 2.3, 0, 14)), f(tube(0.74, 0.74, 0.12, 0, 4.6, 0, 12)), f(tube(0.72, 0.72, 0.12, 0, 6, 0, 12)), ...[-0.35, 0, 0.35].map((x) => f(box(0.07, 1.4, 0.07, x, 1.0, 1.66))), f(limb([[1.3, 1.8, 0.3], [2.1, 2.2, 0.4], [2.2, 3.5, 0.2], [1.5, 4.6, 0], [0.6, 4.9, 0]], [0.2, 0.2], 8, 5))], { c: RUST }).add('coin', f(pane(1.1, 0.55, 0, 0.35, 1.52)), { burn: 'flame', k: 1.5, c: 'ff9040' }).add('dirt', f(lathe([[0.7, 0.02], [0.4, 0.16], [0, 0.2]], 9).translate(0, 0, 2.1)), s > 1 ? { burn: 'flame', k: 0.14, c: 'ff9030' } : { burn: 'flame', k: 0.7, c: 'ff6020' }); return k.light('flame', 0, 0.8, 2.4 * s, 6 * s, 1.5); };
const oreCart = () => { const k = new Kit(0.9, 0.25); k.add('iron', [box(1.5, 0.62, 0.95, 0, 0.72, 0), box(1.62, 0.09, 1.07, 0, 1.02, 0), box(1.3, 0.14, 0.7, 0, 0.36, 0), ...[-0.48, 0.48].flatMap((x) => [-0.42, 0.42].map((z) => new THREE.CylinderGeometry(0.22, 0.22, 0.09, 12).rotateX(1.571).translate(x, 0.24, z)))], { c: RUST }).add('coin', lathe([[0.68, 1.0], [0.42, 1.2], [0, 1.32]], 10).scale(1, 1, 0.66), { c: 'e0b060' }).add('rock', many(6, (i) => stone(0.17, -0.45 + (i % 3) * 0.45, 1.14, i < 3 ? -0.2 : 0.22, i + 80)), { c: '6a5048' }); return k; };
const rails = () => { const k = new Kit(0, 0); k.add('wood', many(12, (i) => box(0.2, 0.09, 1.3, -4.2 + i * 0.76, 0.05, 0, (i % 3) * 0.05 - 0.05)), { c: DARK }).add('iron', [-0.42, 0.42].flatMap((z) => [box(9.2, 0.1, 0.07, 0, 0.15, z)]), { c: '8a7468' }); return k; };
const slag = (seed: number) => { const r = rng(seed), k = new Kit(1.1, 0.3); for (let i = 0; i < 11; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * 1.1, s = 0.42 - d * 0.2 + r() * 0.12; k.add('rock', stone(s, Math.cos(a) * d, s * 0.5 + (1.1 - d) * 0.35, Math.sin(a) * d * 0.7, seed + i)); if (i % 3 === 0) k.add('coin', stone(s * 0.36, Math.cos(a) * d * 1.1, s * 0.5 + (1.1 - d) * 0.6, Math.sin(a) * d * 0.7 + 0.2, seed * 3 + i), { c: 'f0b858' }); } return k; };
const ladder = () => new Kit(0, 0).add('wood', [beam([-0.28, -0.2, 0.7], [-0.24, 5.2, -0.5], 0.09), beam([0.28, -0.2, 0.7], [0.24, 5.2, -0.5], 0.09), ...many(12, (i) => box(0.56, 0.06, 0.07, 0, 0.3 + i * 0.41, 0.59 - i * 0.091, 0, (i % 4 === 2 ? 0.1 : 0)))], { c: PALE });

// ---- the roots
function mushroom(h: number, w: number, seed: number, glow = true, c = 'a0603c') {
  const r = rng(seed), k = new Kit(0.28 * w + 0.1, 0.3), bx = (r() - 0.5) * 0.4 * w, bz = (r() - 0.5) * 0.3 * w, g = (q: THREE.BufferGeometry) => q.rotateZ(-bx * 0.18).translate(bx, h, bz);
  k.add('bark', limb([[0, -0.2, 0], [bx * 0.2, h * 0.35, 0], [bx * 0.9, h * 0.75, bz], [bx, h, bz]], [w * 0.2, w * 0.12, w * 0.1, w * 0.13], 9, 4), { c: 'c8b898' });
  k.add('cap', g(lathe([[w * 0.98, -w * 0.1], [w, 0], [w * 0.93, w * 0.16], [w * 0.7, w * 0.34], [w * 0.36, w * 0.46], [0, w * 0.5]], 18)), { c });
  const gill = lathe([[w * 0.1, -w * 0.02], [w * 0.55, w * 0.02], [w * 0.98, -w * 0.1]], 18); k.add('wax', g(gill), glow ? { burn: 'spore', k: 0.5, c: 'e8ffe8' } : { c: 'b0a080' }).add('bark', g(lathe([[w * 0.13, -w * 0.32], [w * 0.24, -w * 0.3], [w * 0.13, -w * 0.18]], 10)), { c: 'c8b898' });
  if (glow) k.light('spore', bx, h * 0.6, bz, 1.4 + w * 2.2, 0.35 + Math.min(0.5, w * 0.35)); return k;
}
const toadstools = (seed: number) => { const r = rng(seed), k = new Kit(0.35, 0.12); for (let i = 0; i < 6; i++) { const a = r() * 6.3, d = r() * 0.34, h = 0.12 + r() * 0.34, w = 0.07 + r() * 0.1, x = Math.cos(a) * d, z = Math.sin(a) * d; k.add('bark', limb([[x * 0.7, -0.03, z * 0.7], [x, h, z]], [0.034, 0.022], 5, 2), { c: 'c8c0a0' }).add('cap', lathe([[w, -0.01], [w * 0.92, w * 0.35], [w * 0.5, w * 0.8], [0, w * 0.95]], 9).translate(x, h, z), { burn: 'spore', k: 0.7, c: 'e0fff0' }); } return k.light('spore', 0, 0.3, 0, 1.7, 0.5); };
/** One root of something nobody has seen the rest of. */
const root = (seed: number) => { const r = rng(seed), k = new Kit(1.2, 0.5), q = (n: number) => (r() - 0.5) * n; k.add('bark', limb([[q(1.6), 11, -1], [q(1.5), 7.5, -0.3], [q(1.2), 4.6, 0], [q(0.5), 2.2, 0], [0, 0.8, 0], [0.1, -0.4, 0.1]], [0.62, 0.6, 0.5, 0.42, 0.56, 0.75], 11, 5), BARK); for (let i = 0; i < 5; i++) { const a = i * 1.257 + q(0.6), c = Math.cos(a), s = Math.sin(a), l = 1.3 + r() * 1.3; k.add('bark', limb([[c * 0.1, 1.5 + q(0.4), s * 0.1], [c * 0.5, 0.75, s * 0.45], [c * l * 0.7, 0.22 + r() * 0.2, s * l * 0.6], [c * l, -0.25, s * l * 0.85]], [0.3, 0.26, 0.16, 0.06], 7, 4), BARK); } k.add('bark', limb([[0, 4.6, 0], [1.1, 3.9, 0.3], [1.3, 2.8, 0.5], [1.7, 1.9, 0.6]], [0.24, 0.17, 0.1, 0.02], 6, 4), BARK); for (let i = 0; i < 5; i++) { const y = 1.4 + i * 0.52, a = 1.1 + q(1.4); k.add('cap', lathe([[0.26 - i * 0.02, -0.02], [0.25, 0.05], [0.1, 0.11], [0, 0.12]], 9).scale(1, 1, 0.75).translate(Math.cos(a) * 0.5, y, Math.sin(a) * 0.52), { c: i % 2 ? 'c88848' : 'b06838' }); } return k; };
/** A root that crosses overhead, with everything that has grown down from it. */
const overhang = (seed: number) => { const r = rng(seed), k = new Kit(0, 0.4), y = 4.6 + r(); k.add('bark', limb([[-5, -0.6, 0.4], [-3.8, 2.2, 0], [-1.6, y - 0.3, -0.3], [1.2, y, 0], [3.6, y - 1.6, 0.3], [4.8, -0.6, 0.4]], [0.75, 0.55, 0.42, 0.42, 0.5, 0.8], 11, 6), BARK); for (let i = 0; i < 11; i++) { const x = -2.6 + i * 0.52, top = y - 0.35 - Math.abs(x) * 0.16, l = 0.5 + r() * 1.7; k.add('bark', limb([[x, top + 0.2, 0], [x + 0.06, top - l * 0.5, 0.04], [x, top - l, 0]], [0.05, 0.035, 0.006], 5, 3), { c: LEAF, hang: 0.6 }); } return k.lantern(0.5, y - 0.9, 0.1, 0.9, 'flame', 0.3).chain([0.5, y - 0.2, 0.1], [0.5, y - 0.86, 0.1], 0, 0.7, 0.3); };
/** A king of somewhere, face down in the roots since the lease ran out. */
const fallenKing = () => { const k = new Kit(1.8, 0.7); k.add('rock', [ball(1.5, 0, 1.2, 0, 0.92, 1.2, 0.95, 20), box(0.52, 1.35, 0.7, 0, 1.4, 1.38, 0, 0, -0.22), ball(0.4, 0, 0.85, 1.62, 0.95, 0.7, 0.9), box(1.95, 0.3, 0.6, 0, 1.98, 1.02, 0, 0, 0.15), box(0.85, 0.15, 0.3, 0, 0.42, 1.4), box(0.7, 0.13, 0.28, 0, 0.22, 1.38), ball(0.85, 0, -0.05, 0.75, 0.95, 0.8, 0.85)]).add('rock', [-0.62, 0.62].flatMap((x) => [ball(0.34, x, 1.55, 1.08, 1.15, 0.62, 0.7), box(0.62, 0.07, 0.12, x, 1.5, 1.3, 0, x * 0.12)])).add('ashlar', lathe([[1.5, 2.15], [1.56, 2.2], [1.56, 2.62], [1.46, 2.66], [1.3, 2.5]], 22)).add('rock', many(7, (i) => { const a = i * 0.9 - 1.1; return new THREE.ConeGeometry(0.26, 0.95, 4).rotateY(0.785 - a).translate(Math.cos(a) * 1.45, 3.05, Math.sin(a) * 1.45); })); k.add('bark', [limb([[-3, -0.3, 0.6], [-1.9, 1.5, 0.9], [-1.0, 2.6, 0.9], [0.4, 3.0, 0.3], [2.2, 1.9, 0.2], [3.2, -0.3, 0.9]], [0.42, 0.32, 0.24, 0.24, 0.28, 0.4], 9, 5), limb([[-2.0, -0.2, 1.7], [-1.25, 0.8, 1.35], [-0.95, 1.9, 1.1], [-0.7, 2.7, 0.7]], [0.24, 0.17, 0.13, 0.08], 7), limb([[2.2, -0.2, 1.7], [1.35, 0.5, 1.5], [1.1, 1.3, 1.1], [1.5, 2.2, 0.4]], [0.2, 0.16, 0.12, 0.08], 7)], { c: '7a5c42' }); k.candles(0.75, 0.0, 2.2, 5, 71, 0.2).candles(-0.4, 0, 2.35, 3, 72, 0.12); return k; };
const jar = () => { const k = new Kit(0.2, 0.1); k.add('iron', [lathe([[0.17, 0], [0.19, 0.03], [0.17, 0.06]], 9), lathe([[0.12, 0.4], [0.14, 0.42], [0.13, 0.48], [0, 0.5]], 9)], { c: GILT }).add('wax', lathe([[0.02, 0.05], [0.16, 0.08], [0.17, 0.28], [0.11, 0.4]], 9), { burn: 'spore', k: 0.75, c: 'd8ffb0' }); return k.light('spore', 0, 0.2, 0, 1.8, 0.5); };

const SHOP = {
  gothic: () => pillar(8, 0.62, 10, 6), drowned: () => pillar(6, 0.72, 10, 4), stump: () => pillar(8, 0.62, 2.6).add('rock', many(5, (i) => stone(0.3, 0.9 + (i % 2) * 0.5, 0.1, -0.5 + i * 0.35, i + 60))),
  collector: () => collector(0.95), colossus: () => collector(2.6), skulls: () => shelfOfSkulls(7), skulls2: () => shelfOfSkulls(19), bookcase: () => bookcase(4), desk: () => clerksDesk(),
  grave0: gravestones[0], grave1: gravestones[1], grave2: gravestones[2], tomb: gravestones[3], bay: () => bay(false, 'flame'), ruin: () => bay(true, null), moonbay: () => bay(true, 'spore'), cathedral, flag: () => flag(), standard: () => flag(0.2).add('wood', [box(0.09, 4.0, 0.09, 0, 1.9, -0.12), box(1.35, 0.08, 0.08, 0, 3.62, -0.04)], { c: DARK }).add('iron', [ball(0.09, 0, 3.98, -0.12)], { c: GILT }),
  post, bollard, chain: () => new Kit(0, 0).chain([0, 0.7, 0], [1.72, 0.7, 0], 0.26).chain([0, 0.45, 0.06], [1.72, 0.45, 0.06], 0.3), rubble0: () => rubble(3, 0.9, 11), rubble1: () => rubble(8, 0.6, 8), rubble2: () => rubble(15, 1.4, 17), boulder0: () => boulder(2), boulder1: () => boulder(11), bones0: () => bones(3), bones1: () => bones(12),
  candles0: () => new Kit(0.25, 0).candles(0, 0, 0, 6, 1, 0.2), candles1: () => new Kit(0.35, 0).candles(0, 0, 0, 11, 2, 0.32, 1.3), candles2: () => new Kit(0.15, 0).candles(0, 0, 0, 3, 3, 0.11), cage: () => cage(true), brazier: () => cage(false), chandelier, teeth0: () => teeth(4), teeth1: () => teeth(9),
  barrel, crate: () => crate(), stores0: () => stores(3), stores1: () => stores(8), hoard: () => hoard(5), mooring, barge, house0: () => house(3, '6c4a40', 'a89070'), house1: () => house(8, '4a6068', '8c8878', 3), house2: () => house(14, '745038', '98785a', 1), aqueduct: () => aqueduct(true), arches: () => aqueduct(false), crane, booth,
  trestle: () => trestle(1), trestle2: () => trestle(2), winding, furnace: () => furnace(0.85), kiln: () => furnace(1.7), cart: oreCart, rails, slag0: () => slag(4), slag1: () => slag(21), ladder,
  cap0: () => mushroom(2.6, 1.1, 3), cap1: () => mushroom(3.8, 1.6, 8, true, '8c5470'), cap2: () => mushroom(1.3, 0.55, 5), capBig: () => mushroom(8.5, 3.8, 9, true, '7c5a6c'), tuft0: () => toadstools(3), tuft1: () => toadstools(17), root0: () => root(3), root1: () => root(14), overhang0: () => overhang(3), overhang1: () => overhang(11), king: fallenKing, jar,
};
export type Item = keyof typeof SHOP;
const made = new Map<Item, Model>();
export function model(id: Item): Model { let m = made.get(id); if (!m) made.set(id, m = SHOP[id]().done()); return m; }
export const items = Object.keys(SHOP) as Item[];
