import * as THREE from 'three';
import type { RegionId, WorkId } from '../sim/data';
import { type Item, boatHull, model } from './models';
import { Kit, type Model, Pour, ball, box, course, lathe, limb, staves, stone, tube } from './scenery';
import { scenery } from './surface';
import { rng } from './textures';
import { type Plot, height, roadZ } from './world';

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
  /** What it asks of the ground round it, and the small lights it brings. */
  plot: Plot;
  /** How wide a patch is kept clear of plants. */
  clear: number;
  /** k runs 0..1 to the next haul. */
  update(t: number, k: number): void;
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
const glowing = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false });
const OAK = '6a4a34', DARK = '48342a', PALE = '8a6a4a', IRON = '50505a', RUST = '80523a', GILT = 'd09a40', RED = '8a2c26', ROPE = 'a08458', BONE = 'cdbb92';
const STONE = new THREE.Color('#96786a'), FACE = 42;

function quay(): Site {
  const x0 = 61, z0 = -9.4, s = new Yard(new THREE.Vector3(x0, 0.28, z0), new THREE.Color('#80989a')), { group } = s, r = rng(8);
  // the jetty, one board at a time, none of them the same length
  const deck = new Kit(0, 0); for (let i = 0; i < 27; i++) deck.add('wood', box(2.5 + r() * 0.5, 0.1, 0.325, (r() - 0.5) * 0.2, (r() - 0.5) * 0.04, 7.4 - i * 0.36, (r() - 0.5) * 0.06, (r() - 0.5) * 0.02), { c: [OAK, PALE, '745440', DARK][Math.floor(r() * 4)] });
  deck.add('wood', [-0.95, 0.95].map((x) => box(0.2, 0.22, 9.9, x, -0.16, 2.7)), { c: DARK });
  for (const x of [-1.2, 1.2]) for (const z of [7, 4.4, 1.8, -1.35]) deck.add('wood', staves(0.13, 0.16, 3.2 + r() * 0.2, x, -0.72, z, 9), { c: DARK }).add('cloth', [0.42, 0.5, 0.58].map((y) => new THREE.TorusGeometry(0.16, 0.035, 5, 12).rotateX(1.5).translate(x, y, z)), { c: ROPE });
  for (const x of [-1.2, 1.2]) for (const [a, b] of [[7, 4.4], [4.4, 1.8]]) deck.add('cloth', limb([[x, 0.52, a], [x, 0.18, (a + b) / 2], [x, 0.52, b]], [0.035, 0.035], 5, 6), { c: ROPE });
  s.put(deck);
  // rendered down, poured and stacked: the reason for the name and the smell
  s.put('candles1', -0.95, 0.05, -0.75).put('candles0', 0.98, 0.05, 2.4).put('candles2', -0.98, 0.05, 2.7).put('candles0', -0.98, 0.05, 5.1).put('candles2', 1.0, 0.05, -0.75);
  s.put(new Kit(0.4, 0).add('wax', [0, 1, 2, 3, 4, 5].map((i) => box(0.3, 0.13, 0.17, -0.85 + (i % 2) * 0.05, 0.12 + Math.floor(i / 2) * 0.135, 3.0 + (i % 2) * 0.2, 0.1 * i)), { c: 'd8c08c' }));
  // barrels of what he has caught, and of what he said he had
  s.put('barrel', -0.88, 0.05, 0.62).put('barrel', -0.8, 0.05, 4.0).put('crate', 0.95, 0.05, 4.7, { turn: 0.3, s: 0.8 });
  s.put(new Kit(0, 0).add('iron', [0, 1, 2, 3].flatMap((i) => [ball(0.15, 0, 0, 0, 0.55, 0.42, 1.5, 9), new THREE.ConeGeometry(0.1, 0.17, 4).scale(0.35, 1, 1).rotateX(1.571).translate(0, 0, -0.27)].map((g) => g.rotateY(i * 1.3).rotateX(0.4).translate(-0.88 + Math.cos(i * 1.6) * 0.13, 1.0 + i * 0.03, 0.62 + Math.sin(i * 1.6) * 0.13))), { c: '9cb8c0' }));
  // the lamp over the water, which is what brings them up
  s.put(new Kit(0.2, 0).add('iron', [tube(0.05, 0.08, 3.5, 1.2, 1.6, -2.1, 8), limb([[1.2, 2.6, -2.1], [1.5, 3.1, -2.1], [1.75, 3.35, -2.1], [2.15, 3.3, -2.1], [2.2, 3.1, -2.1]], [0.035, 0.03, 0.028, 0.022], 6), lathe([[0.09, 3.3], [0.04, 3.4], [0.07, 3.48], [0, 3.6]], 8).translate(1.2, 0, -2.1)], { c: IRON }).lantern(2.2, 3.02, -2.1, 1.1, 'flame'));
  // old pillars, standing in it since before it was wet, and what has been built on the others
  for (const [x, z, k] of [[-4.6, -3.4, 0.9], [-2.2, -5.6, 1.0], [5.0, -3.8, 0.95], [8.8, -5.2, 1.1], [-9, -4.6, 1]]) s.put('drowned', x, -1.0, z, { s: k, turn: x });
  s.put('barge', 6.6, -0.72, -1.2, { turn: 0.55, s: 0.95 }).put('barge', -7.4, -0.72, -1.6, { turn: -0.3 }).put('teeth0', 3.4, 1.6, -4.4).put('teeth1', -2.8, 1.2, -5.0, { turn: 1 }).put('brazier', 0.9, -0.3, -4.2).put('mooring', 2.6, -0.85, 5.6).put('stores1', 2.9, height(x0 + 2.9, z0 + 7.4) - 0.3, 7.4, { turn: 0.4 });
  s.put('aqueduct', 2, 0.6, -9.4, { turn: -0.12 }).put('house1', -5.5, 1.2, -8.2, { s: 1.7, turn: 0.2 }).put('house2', 8.2, 0.4, -7.6, { s: 1.8, turn: -0.3 });
  // a boat that floats out of habit
  const boat = part(boatHull(new Kit(0, 0), 0, 0, 0, 1.571, 1).add('wood', limb([[0.35, 0.62, -1.2], [0.3, 0.62, 1.3]], [0.03, 0.03], 6, 2, true), { c: PALE }).add('wood', box(0.2, 0.03, 0.5, 0.29, 0.62, 1.5), { c: PALE })); boat.position.set(-3.1, -0.78, -0.3); boat.rotation.y = 0.35; group.add(boat);
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 4), glowing(0.7, 0.75, 0.6)), float = part(new Kit(0, 0).add('cap', [ball(0.1, 0, 0, 0)], { c: 'f04030' }).add('bone', [ball(0.101, 0, -0.03, 0, 1, 0.8, 1), box(0.03, 0.26, 0.03, 0, 0.13, 0)], { c: 'f0e8d0' })); group.add(line, float);
  const rings = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.43, 0.46, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9cdcd0, transparent: true, depthWrite: false })); group.add(m); return m; });
  const pour = s.done(), tip = new THREE.Vector3(), idle = new THREE.Vector3(1.87, 1.51, -0.23), ready = new THREE.Vector3(1.9, 1.59, -0.26), end = new THREE.Vector3(), d = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  return {
    group, region: 'undercroft', plot: { x: x0, r: 12, back: -16.4, pour }, spot: new THREE.Vector3(x0 + 0.35, 0.34, z0), turn: Math.PI / 2, shot: [0.5, 0.3, 0.9], look: new THREE.Vector3(0.75, 1.0, -0.2), clear: 0,
    lights: [[new THREE.Vector3(x0 + 2.1, 2.9, z0 - 1.7), 0xffc080, 6], [new THREE.Vector3(x0 - 0.8, 1.2, z0 + 1.6), 0xffa860, 4]],
    update(t, k) {
      // the float nods, nods, and goes under just before the catch
      const bite = Math.max(0, (k - 0.86) / 0.14), y = -0.5 + Math.sin(t * 1.7) * 0.03 - bite * 0.22 * (0.6 + 0.4 * Math.sin(t * 30));
      tip.lerpVectors(idle, ready, THREE.MathUtils.smoothstep(k, 0.84, 0.88)); end.set(2.75, y, 0.25); float.position.copy(end); d.copy(end).sub(tip); line.position.copy(tip).addScaledVector(d, 0.5); line.scale.y = d.length(); line.quaternion.setFromUnitVectors(UP, d.normalize());
      rings.forEach((q, i) => { const p = (t * (0.35 + bite) + i * 0.5) % 1; q.position.set(2.75, -0.5, 0.25); q.scale.setScalar(0.4 + p * 2.2); q.material.opacity = (1 - p) * (0.35 + bite * 0.5); });
      line.visible = float.visible = k > 0.14;
      boat.position.y = -0.78 + Math.sin(t * 0.9) * 0.04; boat.rotation.z = Math.sin(t * 0.7) * 0.05;
    },
  };
}

function seam(): Site {
  const x0 = 33, z0 = roadZ(33), s = new Yard(new THREE.Vector3(x0, 0, z0), STONE), { group } = s, r = rng(21);
  // a wall of other people's leavings, packed so long that it thinks it is stone
  const wall = new Kit(0, 0.4); for (let i = 0; i < 26; i++) { const a = (i % 24) / 24, h = r() * 3.6, z = 0.9 - a * 5.2 + (r() - 0.5) * 0.8, back = Math.abs(z) < 1.9 && h < 3 ? 1.15 : 0; wall.add('rock', stone(0.85 + r() * 0.8, 2.1 + back + r() * 1.3 + a * 0.9 + h * 0.14, h - 0.1, z, i, 0.9, 2)); } s.put(wall);
  // what is packed in behind the face: pipes, brass, and whoever was digging here before
  const bits = new Kit(0, 0);
  for (let i = 0; i < 34; i++) { const h = 0.2 + r() * 2.5, z = 1.1 - r() * 3.2, x = 1.72 + h * 0.1 + r() * 0.25, turn = r() * 3; bits.add(i % 2 ? 'iron' : 'coin', i % 4 === 0 ? new THREE.TorusGeometry(0.2 + r() * 0.12, 0.05, 6, 14).rotateY(turn).translate(x, h, z) : i % 4 === 1 ? tube(0.05, 0.05, 0.7 + r() * 0.5, 0, 0, 0, 8).rotateZ(1 + r()).rotateY(turn).translate(x, h, z) : box(0.3, 0.2, 0.26, x, h, z, turn, r()), { c: i % 2 ? RUST : 'f0c070' }); }
  for (const [h, z, q] of [[0.75, 0.1, -1.4], [1.75, -0.65, -1.75], [1.35, 0.8, -1.2]]) bits.skull(1.6 + h * 0.1, h - 0.15, z, q, 1.4);
  for (let i = 0; i < 9; i++) { const h = 0.3 + r() * 2.1, z = 0.9 - r() * 2.4, q = r() * 3, c = Math.cos(q) * 0.25, e = Math.sin(q) * 0.25, x = 1.6 + h * 0.1; bits.add('bone', limb([[x, h - c, z - e], [x, h, z], [x, h + c, z + e]], [0.06, 0.032, 0.032, 0.06], 6, 3), { c: BONE }); }
  bits.add('coin', lathe([[0.75, 0], [0.5, 0.12], [0.2, 0.26], [0, 0.3]], 12).translate(1.95, 0, -1.6), { c: 'f0c878' }); s.put(bits);
  // the face itself: one lump comes away with every load, the ones his pick can reach going first
  const lumps = Array.from({ length: FACE }, (_, i) => {
    const row = Math.floor(i / 7), h = 0.22 + row * 0.44 + (r() - 0.5) * 0.12, z = -1.35 + (i % 7) * 0.42 + (row % 2) * 0.2 + (r() - 0.5) * 0.1, m = part(new Kit(0, 0).add('rock', stone(0.4 + r() * 0.08, 0, 0, 0, i + 40, 0.9)), STONE); group.add(m);
    const home = new THREE.Vector3(1.27 + h * 0.11 + r() * 0.1, h, z); m.position.copy(home); m.rotation.set(r() * 6, r() * 6, r() * 6); return { m, home, order: Math.hypot(h - 0.9, z) + r() * 0.35 };
  }).sort((a, b) => a.order - b.order);
  let gone = 0, fall = 9, clock = 0;
  // props holding up the part he has not got to yet
  s.put(new Kit(0, 0.4).add('wood', [box(0.26, 3.7, 0.26, 1.0, 1.75, -1.9, 0.1, 0.05), box(0.26, 3.7, 0.26, 3.6, 1.75, 1.5, 0, -0.04), box(4.2, 0.28, 0.3, 2.4, 3.6, -0.3, 0.9), box(0.2, 1.7, 0.2, 1.5, 2.95, -1.5, 0.9, 0.75)], { c: OAK }).add('iron', [box(0.34, 0.1, 0.34, 1.0, 3.2, -1.9, 0.1), box(0.34, 0.1, 0.34, 1.0, 0.9, -1.9, 0.1)], { c: RUST }).lantern(1.0, 3.05, -1.52, 0.95, 'flame'));
  // the furnace: open, roaring, and nobody's job to put out
  s.put('furnace', -2.75, 0, -3.5, { turn: 0.28, s: 1.0 });
  // the cart, and the rails it no longer meets
  s.put('rails', -2.6, 0, 1.95, { turn: -0.05 }).put('cart', -2.3, 0.02, 1.95, { turn: 0.05 }).put('slag0', 0.9, -0.05, -3.3, { s: 0.9 }).put('hoard', -4.9, 0, -0.9, { turn: 0.7 }).put('stores0', -5.4, 0, -3.2, { turn: 0.4 }).put('bones0', -1.15, 0, -1.7, { turn: 2 }).put('ladder', 3.0, 0, 2.6, { turn: -1.2 });
  const chips = new Kit(0, 0.1); for (let i = 0; i < 22; i++) chips.add('rock', stone(0.09 + r() * 0.13, 0.75 + r() * 1.0, 0.05, -1.0 + r() * 2.3, i * 3 + 200)); s.put(chips);
  // the rest of the pit, propped up by the same three beams since anyone can remember
  for (const [x, z, q] of [[-7.5, -5.6, 0.3], [0.6, -6.9, -0.2], [6.4, -6.2, 0.2]]) s.put('trestle', x, height(x0 + x, z0 + z), z, { turn: q }); s.put('house2', -5, height(x0 - 5, z0 - 7.2), -7.2, { turn: 0.3 }).put('brazier', -0.6, -0.2, -5.6);
  const pour = s.done(), hot = part(new Kit(0, 0).add('dirt', lathe([[0.6, 0.02], [0.35, 0.1], [0, 0.13]], 9), { burn: 'flame', k: 0.6, c: 'ff6020' })); hot.position.set(-2.0, 0.02, -1.6); hot.castShadow = false; group.add(hot);
  return {
    group, region: 'pit', plot: { x: x0, r: 9.5, back: -13.6, pour }, spot: new THREE.Vector3(x0, 0.02, z0), turn: Math.PI / 2 - 0.12, shot: [-0.28, 0.27, 0.92], look: new THREE.Vector3(0.3, 1.15, -0.3), clear: 5,
    lights: [[new THREE.Vector3(x0 - 1.7, 1.5, z0 - 0.7), 0xff8838, 7], [new THREE.Vector3(x0 + 0.6, 2.7, z0 - 0.4), 0xffc890, 4]],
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
    },
  };
}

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
  s.put(new Kit(0.8, 0.3).add('wood', [staves(0.52, 0.56, 0.32, 1.25, 0.16, 0, 12)], { c: DARK }).add('iron', [tube(0.555, 0.56, 0.07, 1.25, 0.2, 0), box(0.62, 0.12, 0.42, 1.25, 0.37, 0), box(0.36, 0.2, 0.3, 1.25, 0.47, 0), box(1.0, 0.2, 0.42, 1.27, 0.63, 0), new THREE.ConeGeometry(0.15, 0.55, 10).scale(0.7, 1, 1).rotateZ(Math.PI / 2).translate(0.6, 0.65, 0)], { c: '70707a' }));
  const hot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.2).rotateY(0.15).translate(1.2, 0.76, 0), new THREE.MeshBasicMaterial({ color: 0xff7020 })); group.add(hot);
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

export const SITES: Record<WorkId, () => Site> = { forage: quay, dig: seam, tinker: sack };
