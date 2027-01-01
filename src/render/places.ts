import * as THREE from 'three';
import { chip, fern, loosePart, motes, shaft, Still, Water } from './daub';
import type { View } from './lens';
import { type Item, model } from './models';
import { type Building, CLEAR, fogged, Lamps, sheet, V, workFace } from './painted';
import { ball, beam, box, course, Kit, lathe, limb, staves, tube } from './scenery';
import { rng } from './textures';

/* The places he finds later, and the pot. Same rules as painted.ts: a room says one thing. The Loft is a canary the size of a
   cottage, asleep; the Top Shelf is a mushroom with a view; Paupers' Row is a street of coffins with the lamps lit; Low Tide is
   a ship that got nearly all the way; the Dinner Bell is a church bell, upside down, with supper in it. */

type P3 = [number, number, number];
const plot = { x: 5, r: 1e4, back: -1e4, alone: true };
function room(seed: number, x: number, eye: P3, v: Omit<View, 'eye' | 'lamps' | 'back' | 'fog' | 'mist' | 'aim'> & { aim: P3; back: string; haze: number; mist: string }) {
  const group = new THREE.Group(); group.position.set(x, 0, 0); const at = group.position, r = rng(seed), E = V(...eye), { aim, back, haze, mist, ...rest } = v;
  const view: View = { ...rest, eye: E.clone().add(at), aim: V(...aim).add(at), back: new THREE.Color(back), fog: fogged(back, haze), mist: new THREE.Color(mist), lamps: [] };
  const s = new Still(), rr = (a: number, b: number) => a + r() * (b - a);
  const light = (sky: string, earth: string, k: number, c: string, kc: number, from: P3) => { const cold = new THREE.DirectionalLight(c, kc); cold.position.set(...from); group.add(new THREE.HemisphereLight(sky, earth, k), cold, cold.target); };
  const rock = (px: number, y: number, z: number, q: number, c: string, f = 1, shadow = true) => s.put(new Kit(0, 0).add('rock', chip(q, px, y, z, Math.floor(r() * 900), f), { c }), { shadow });
  const set = (id: Item, px: number, y: number, z: number, o = {}) => s.put(model(id), { x: px, y, z, ...o });
  return { group, at, r, rr, s, eye: E, view, light, rock, set };
}
/** What he roots about in, `at` a spot one arm's reach in front of him, and the thing in it that comes up between his hands as the haul nears. Where his arms end is set in goblin-gather.ts. */
const REACH = V(0.49, 0, 0.35);
function patch(group: THREE.Group, at: THREE.Vector3, prize: Kit, tall: number) {
  const it = loosePart(prize); it.position.copy(at); group.add(it);
  return (t: number, k: number) => { const up = Math.max(0, (k - 0.8) / 0.2), tug = Math.sin(t * 27) * Math.min(1, up * 4); it.visible = up > 0; it.position.y = at.y - tall * (1 - Math.min(1, up * 1.3) * 0.75); it.rotation.set(0, 0, 0.12 * tug); };
}

/** A canary the size of a cottage, asleep on what he came for. */
export function* loft(): Building {
  const { group, at, r, rr, s, eye, view, light, set } = room(211, 5.75, [1.7, 2.9, 17], { aim: [0.3, 2.35, 0], fov: 34, at: [0.36, 0.83], room: [5, 6.6], back: '#143038', haze: 0.03, mist: '#3a8088', mistK: 0.5, focus: 17, near: 0.09, far: 0.24, blur: 0.36, air: 0.017, exposure: 1.18, behind: 0.65, ...CLEAR });
  light('#5a98a0', '#0c0a0c', 0.85, '#8fd8dc', 2.6, [-10, 18, -8]);
  const WOOD = ['6a4a34', '7e5a3e', '58402e'];
  // the beam he sits on, as wide as a road, and the posts that hold it
  const deck = new Kit(0, 0); for (let i = 0; i < 9; i++) deck.add('wood', box(1.12, 0.5, 2.5, 0.05 - i * 1.13, -0.25, -0.3), { c: WOOD[i % 3] });
  deck.add('iron', [-1.1, -4.4].map((x) => box(0.2, 0.56, 2.58, x, -0.25, -0.3)), { c: '4c4a50' }); s.put(deck); yield;
  const post = (x: number, z: number, w: number, c: string, shadow = true) => s.put(new Kit(0, 0).add('wood', [box(w, 24, w, x, 2, z), box(w * 1.25, 0.5, w * 1.25, x, 4.9, z)], { c }).add('iron', [1.2, 7].map((y) => box(w * 1.06, 0.16, w * 1.06, x, y, z)), { c: '4c4a50' }), { shadow });
  post(-3.3, -2.4, 0.9, '5c4230'); yield; post(7.4, -4.2, 1.1, '4c3a2e'); yield;
  // rafters over all of it, one shape each
  s.put(new Kit(0, 0).add('wood', [beam([-3.3, 3.6, -2.4], [-0.4, 7.6, -2.8], 0.5), beam([-3.3, 3.6, -2.4], [-6.6, 7.6, -2.4], 0.5), beam([7.4, 3.8, -4.2], [4.2, 8.6, -4.4], 0.6), box(26, 0.9, 0.9, 1, 7.7, -2.9)], { c: '50392a' })); yield;
  for (const [x, z, w] of [[-7.5, -12, 1.4], [0.4, -14, 1.5], [9.5, -13, 1.5], [4.6, -22, 1.8], [-4.5, -23, 1.8]] as const) { post(x, z, w, '33454a', false); s.put(new Kit(0, 0).add('wood', [box(16, 1.2, 1, x, 9.4, z), box(14, 0.7, 1, x, -3.2, z), beam([x, 4, z], [x + 4.5, 9.2, z], 0.7)], { c: '33454a' }), { shadow: false }); yield; }
  // the nest: everything it ever took a liking to
  const NX = 2.5, NZ = -0.7, nest = new Kit(0, 0);
  for (let i = 0; i < 150; i++) { const a = rr(0, 6.28), lay = i / 150, q = 1.3 + lay * 0.5 + rr(-0.12, 0.12), y = -1.75 + lay * 1.25 + rr(-0.08, 0.08), w = rr(0.35, 0.6); nest.add('bark', limb([0, 1, 2, 3].map((j) => { const b = a + (j / 3 - 0.5) * w * 1.4; return [NX + Math.cos(b) * (q + (j % 2) * 0.09), y + rr(-0.07, 0.07), NZ + Math.sin(b) * q * 0.8] as P3; }), [rr(0.05, 0.09), 0.03], 5, 2), { c: ['a07c4c', 'c09a5c', '7c5c3c', '8c6a40'][i % 4] }); if (i % 50 === 49) { s.put(nest); yield; } }
  { const k = new Kit(0, 0); for (let i = 0; i < 44; i++) k.add('bark', limb([[NX + rr(-1.4, 1.4), -1.7 + rr(0, 0.5), NZ + rr(-1.0, 1.0)], [NX + rr(-1.4, 1.4), -1.4 + rr(0, 0.4), NZ + rr(-1.2, 1.2)]], [0.07, 0.05], 5, 1), { c: 'b08c50' }); k.add('bark', [ball(1.45, NX, -2.0, NZ, 1.05, 0.62, 0.85, 14)], { c: '6c5034' }); s.put(k); yield; }
  // the eggs stand inside the rim, clear of the straw in front and of the bird behind
  { const k = new Kit(0, 0), EGGS: [number, number, number, number][] = [[1.84, -0.47, -0.2, 0.16], [2.5, -0.52, -0.1, -0.1], [3.16, -0.47, -0.2, -0.16]]; k.add('wax', EGGS.map(([x, y, z, t]) => lathe([[0, -0.42], [0.2, -0.36], [0.32, -0.16], [0.33, 0.02], [0.25, 0.26], [0.12, 0.42], [0, 0.46]], 16).rotateZ(t).translate(x, y, z)), { c: 'e8ecd8' });
    for (let i = 0; i < 26; i++) { const [x, y, z] = EGGS[i % 3], a = rr(-1, 1), h = rr(-0.2, 0.2); k.add('dirt', ball(rr(0.02, 0.045), x + Math.sin(a) * 0.3, y + h, z + Math.cos(a) * 0.3, 1, 1, 0.5, 6), { c: '7a8c80' }); } s.put(k); yield; }
  // what else is up here: cages nobody shuts any more, a ladder, lunch
  set('crate', -2.6, 0, -1.0, { s: 0.85, turn: 0.3 }); set('candles0', -1.45, 0, -1.1); set('barrel', -4.6, 0, -0.9);
  const cageAt = (x: number, y: number, z: number, q: number, c: string, shadow: boolean) => { const k = new Kit(0, 0).chain([0, 6, 0], [0, 1.45, 0], 0, 1.2); k.add('iron', [...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.283, c0 = Math.cos(a), s0 = Math.sin(a); return limb([[c0 * 0.62, 0, s0 * 0.62], [c0 * 0.62, 0.8, s0 * 0.62], [c0 * 0.42, 1.25, s0 * 0.42], [0, 1.45, 0]], [0.028, 0.028], 5, 3); }), new THREE.TorusGeometry(0.63, 0.04, 5, 20).rotateX(1.571), new THREE.TorusGeometry(0.63, 0.03, 5, 20).rotateX(1.571).translate(0, 0.75, 0), tube(0.63, 0.6, 0.08, 0, -0.02, 0, 18)], { c }); s.put(k, { x, y, z, s: q, shadow }); };
  cageAt(-1.75, 3.7, -1.7, 1.0, 'b08a48', true); yield; cageAt(-5.8, 2.6, -6, 1.5, '6a6a5c', false); yield; cageAt(5.8, 5.4, -10, 2, '4a5c5c', false); yield;
  { const k = new Kit(0, 0); for (let i = 0; i < 70; i++) { const x = rr(-6, 0.4), z = rr(-1.4, 0.85); k.add('bark', limb([[x, 0.02, z], [x + rr(-0.3, 0.3), 0.05, z + rr(-0.12, 0.12)]], [0.018, 0.01], 4, 1), { c: ['c8a058', 'a88448'][i % 2] }); } s.put(k); yield; }
  // the edge of the nest has slid down onto the end of the beam, and there is a hollow in it as wide as an egg
  const HIM = V(-0.32, 0, 0.42), HEAP = HIM.clone().add(REACH); { const k = new Kit(0, 0).add('bark', ball(0.3, HEAP.x, -0.03, HEAP.z, 1.35, 0.5, 0.8, 12), { c: '7c5c3c' }); for (let i = 0; i < 64; i++) { const a = rr(0, 6.28), q = 0.27 + 0.18 * (i / 64), h = 0.24 - q * 0.42, w = rr(0.16, 0.3), y = HEAP.y + h + rr(0, 0.05); k.add('bark', limb([[HEAP.x + Math.cos(a) * q * 1.3 - Math.sin(a) * w, y + rr(-0.05, 0.05), HEAP.z + Math.sin(a) * q * 0.8 + Math.cos(a) * w * 0.6], [HEAP.x + Math.cos(a) * q * 1.4, y + 0.04, HEAP.z + Math.sin(a) * q * 0.9], [HEAP.x + Math.cos(a) * q * 1.3 + Math.sin(a) * w, y + rr(-0.05, 0.05), HEAP.z + Math.sin(a) * q * 0.8 - Math.cos(a) * w * 0.6]], [0.026, 0.02], 5, 2), { c: ['a07c4c', 'c09a5c', 'd0ac68', '8c6a40'][i % 4] }); } s.put(k); yield; }
  s.put(new Kit(0, 0).add('iron', limb([[-0.4, 4.6, -1.8], [0.3, 4.75, -1.2], [0.9, 4.4, -0.7], [0.95, 4.1, -0.6]], [0.05, 0.035], 7, 4), { c: '4a4a50' }), { shadow: false }); s.put(new Kit(0, 0).lantern(3.4, 3.0, -17, 1.3).lantern(-3.6, 5.4, -12, 1.1), { shadow: false });
  group.add(yield* s.done(eye)); yield;

  // the bird: round as a loaf, its face on its chest
  const YEL = 'f0c23c', k = new Kit(0, 0); k.add('cloth', [ball(1.75, 0, 1.4, 0, 1.12, 1, 0.95, 26), ball(1.02, -0.72, 2.75, 0.42, 1.06, 0.96, 1, 22)], { c: YEL });
  // feathers in rows, laid like tiles, so that it is a bird and not a ball
  for (let row = 0; row < 6; row++) for (let i = 0; i < 9; i++) { const a = -1.15 + (i + (row % 2) * 0.5) * 0.29, h = 0.5 + row * 0.32, q = Math.sqrt(Math.max(0, 1 - ((h - 1.4) / 1.8) ** 2)) * 1.72; k.add('cloth', ball(0.24, Math.sin(a) * q * 1.12, h, Math.cos(a) * q * 0.95, 0.95, 1.2, 0.35, 8).rotateY(0), { c: (row + i) % 2 ? 'ffe27c' : 'f6c03c' }); }
  // a wing over the side nearest us, with its long feathers
  for (let i = 0; i < 7; i++) k.add('cloth', limb([[0.75, 2.35 - i * 0.16, 1.1 - i * 0.03], [1.55, 1.75 - i * 0.17, 1.15 - i * 0.04], [2.25 + (6 - i) * 0.1, 1.1 - i * 0.12, 0.7 - i * 0.03]], [0.2, 0.2, 0.05], 8, 4), { c: ['c88c28', 'dca434'][i % 2] });
  for (let i = 0; i < 4; i++) k.add('cloth', limb([[1.5, 0.9 + i * 0.12, -0.3], [2.6, 1.0 + i * 0.22, -0.4], [3.3, 1.15 + i * 0.32, -0.4]], [0.2, 0.17, 0.07], 7, 3), { c: ['b87c24', 'd09830'][i % 2] });
  k.add('cloth', [-0.12, 0.05, 0.2].map((x, i) => limb([[-0.75 + x, 3.65, 0.4], [-0.7 + x * 2.4, 4.0 + i * 0.05, 0.36], [-0.5 + x * 3.4, 4.15, 0.34]], [0.1, 0.03], 6, 4)), { c: 'f8d468' });
  k.add('cap', [new THREE.ConeGeometry(0.24, 0.6, 9).scale(1, 1, 0.8).rotateX(1.95).translate(-1.0, 2.48, 1.55), new THREE.ConeGeometry(0.2, 0.34, 9).scale(1, 1, 0.6).rotateX(2.1).translate(-1.0, 2.33, 1.45)], { c: 'e87c34' });
  k.add('cap', [ball(0.17, -1.52, 2.5, 1.05, 1, 0.7, 0.4), ball(0.17, -0.42, 2.45, 1.32, 1, 0.7, 0.4)], { c: 'f09850' });
  const bird = loosePart(k); bird.position.set(NX + 0.3, -0.72, NZ - 1.35); const BIG = 0.86; bird.scale.setScalar(BIG); group.add(bird);
  const eyes = (open: boolean) => { const e = new Kit(0, 0); for (const [x, y, z] of [[-1.36, 2.86, 1.2], [-0.52, 2.84, 1.4]] as P3[]) if (open) e.add('dirt', ball(0.15, x, y, z, 1, 1, 0.5, 12), { c: '0c0a10' }).add('wax', ball(0.05, x - 0.04, y + 0.06, z + 0.07, 1, 1, 0.5, 8), { c: 'ffffff' }); else e.add('dirt', limb([[x - 0.17, y, z - 0.01], [x, y - 0.1, z + 0.04], [x + 0.17, y, z + 0.01]], [0.03, 0.04, 0.03], 6, 4), { c: '3c2414' }); return loosePart(e, false); };
  const shut = eyes(false), wide = eyes(true); bird.add(shut, wide); wide.visible = false;

  const hang = loosePart(new Kit(0, 0).lantern(0, 0, 0, 0.85), false); hang.position.set(0.95, 4.05, -0.6); group.add(hang);
  const lamps = new Lamps(group).key('#ffb05c', 60, 16, V(0.6, 3.9, 2.4), V(0.9, 0.6, -0.6), 1.1, 0).put('#ffa850', 24, 13, 0.95, 3.6, 0.5, 1.2).put('#ff943e', 8, 5, -1.45, 0.6, -0.8, 0.2).put('#ffa850', 18, 9, 3.4, 2.5, -16.6, 0.5).put('#ffa850', 14, 9, -3.6, 4.9, -11.6, 0.4).put('#ffd8b0', 13, 9, 2.6, 1.8, 4.6);
  view.lamps = lamps.air; group.add(shaft('#58b8bc', 0.34, [8, 18, -18], [1.5, -2, -10], 1.4, 3.6), motes(34, [-4, 6, -1, 6, -3, 3], '#ffd880', 2.4, r), motes(16, [-4, 8, 0, 9, -16, -5], '#80d8d8', 1.4, r));
  // thin enough to stay inside the beam until it is up
  const work = patch(group, HEAP, new Kit(0, 0).add('wax', lathe([[0, 0], [0.13, 0.04], [0.2, 0.15], [0.2, 0.26], [0.13, 0.42], [0, 0.5]], 16).scale(1, 1, 0.75), { c: 'f0f0dc' }), 0.42);
  return {
    group, region: null, plot, spot: HIM.clone().add(at), turn: Math.PI / 2 - 0.62, shot: [0, 0, 1], look: V(0, 0, 0), clear: 0, lights: [], view, catch: REACH, brings: 'egg', way: 'forage',
    update(t, k) {
      lamps.flicker(t); hang.rotation.z = Math.sin(t * 0.8) * 0.045; const b = Math.sin(t * 1.15), near = Math.max(0, (k - 0.84) / 0.16);
      // it breathes, and just before the egg goes it opens its eyes and looks at nobody in particular
      const awake = near > 0.25 && near < 0.95; shut.visible = !awake; wide.visible = awake; bird.scale.set(BIG * (1 + b * 0.008), BIG * (1 + b * (awake ? 0 : 0.02)), BIG * (1 + b * 0.012)); work(t, k);
    },
  };
}

/** The highest mushroom there is, and it has a view. */
export function* shelf(): Building {
  const { group, at, r, rr, s, eye, view, light, set } = room(307, 5.75, [1.7, 2.9, 17], { aim: [0.3, 2.35, 0], fov: 34, at: [0.36, 0.83], room: [5, 6.6], back: '#12363c', haze: 0.028, mist: '#38a098', mistK: 0.55, focus: 17, near: 0.09, far: 0.26, blur: 0.36, air: 0.018, exposure: 1.18, behind: 0.75, ...CLEAR });
  light('#5cb0a8', '#0a0c10', 0.9, '#90e8d8', 2.8, [12, 18, -10]);
  // a bracket: a half moon of fungus, banded, pale underneath
  const bracket = (x: number, y: number, z: number, q: number, cs: [string, string, string], tilt = 0, shadow = true, turn = 0, rim = 0.13, mid = 0.17) => { const k = new Kit(0, 0);
    k.add('cap', lathe([[1.02, -0.05], [1.0, 0.06], [0.86, rim]], 34).scale(q, q, q * 0.72), { c: cs[2] }).add('cap', lathe([[0.87, rim - 0.005], [0.62, mid]], 34).scale(q, q, q * 0.72), { c: cs[0] }).add('cap', lathe([[0.63, mid - 0.005], [0.4, 0.2]], 34).scale(q, q, q * 0.72), { c: cs[1] }).add('cap', lathe([[0.41, 0.195], [0, 0.21]], 34).scale(q, q, q * 0.72), { c: cs[0] });
    k.add('wax', lathe([[0, -0.36], [0.25, -0.35], [0.5, -0.3], [0.72, -0.23], [0.9, -0.14], [1.02, -0.05]], 34).scale(q, q, q * 0.72), { c: 'd8cca8' }); s.put(k, { x, y, z, tilt, turn, shadow }); };
  const OCHRE: [string, string, string] = ['8c5a34', 'a8743e', 'e0c088'], PLUM: [string, string, string] = ['6c4450', '84545c', 'c8a090'], FAR: [string, string, string] = ['3c5a58', '46686a', '6c9088'];
  // his own is flat enough to kneel on
  bracket(-2.95, -0.75, -0.55, 3.55, OCHRE, 0, true, 0, 0.19, 0.203); yield;
  bracket(2.45, -1.93, -0.45, 1.75, PLUM, 0.04); yield; bracket(5.0, 2.7, -2.6, 2.1, PLUM, -0.06); yield; bracket(-5.4, 3.9, -2.8, 2.6, OCHRE, 0.05); yield; bracket(3.4, 5.6, -3.4, 1.7, OCHRE); yield;
  // the trunk it all grows on: a wall of bark, folded, each fold one shape
  for (let i = 0; i < 15; i++) { const x = -9.5 + i * 1.32, z = -4.9 - Math.abs(i - 9) * 0.05 + (i % 2) * 0.35; if (i > 5 && i < 9) continue; s.put(new Kit(0, 0).add('bark', limb([[x + rr(-0.3, 0.3), -5, z], [x + rr(-0.25, 0.25), 0, z], [x + rr(-0.3, 0.3), 5, z], [x + rr(-0.5, 0.5), 13, z - 0.4]], [0.85, 0.78, 0.8, 0.95], 9, 6), { c: ['5c4a3c', '66503e', '50443a'][i % 3] })); yield; }
  // through the split in it, the rest of the wood, a long way down and a long way up
  for (const [x, z, w] of [[-1.6, -15, 0.9], [0.9, -20, 1.3], [-0.4, -28, 1.6], [2.4, -30, 2]] as const) { s.put(new Kit(0, 0).add('bark', limb([[x, -12, z], [x + 0.3, 2, z], [x - 0.2, 20, z]], [w * 1.2, w], 10, 4), { c: '35565a' }), { shadow: false }); for (let i = 0; i < 3; i++) bracket(x + (i % 2 ? w : -w), 0.6 + i * 3.1 + rr(-0.6, 0.6), z + 0.4, w * 1.3, FAR, 0, false); yield; }
  // the hot caps: the big ones down where he cannot reach, and a patch of young ones in the moss where he can
  const HX = 1.62, HY = 0.42, hot = new Kit(0, 0), grow = (k: Kit, x: number, y: number, z: number, h: number, w: number) => k.add('bark', limb([[x, y, z], [x + 0.03, y + h * 0.5, z], [x, y + h, z]], [w * 0.34, w * 0.22, w * 0.26], 8, 3), { c: 'f0dcb8' }).add('cap', lathe([[w, -0.06], [w * 1.02, 0], [w * 0.8, w * 0.42], [w * 0.4, w * 0.72], [0, w * 0.82]], 16).translate(x, y + h, z), { burn: 'flame', k: 0.42, c: 'ff4020' }).add('wax', [0, 1, 2, 3, 4].map((i) => { const a = i * 1.3 + x, q = i ? 0.62 : 0; return ball(w * 0.13, x + Math.sin(a) * w * q, y + h + w * (i ? 0.56 : 0.8), z + Math.cos(a) * w * q, 1, 0.6, 1, 6); }), { c: 'fff0c8' });
  for (const [x, y, z, h, w] of [[HX, -1.95, 0.35, 0.95, 0.36], [HX + 0.62, -1.95, 0.1, 1.35, 0.46], [HX - 0.5, -1.98, 0.2, 0.55, 0.24], [HX + 1.25, -1.95, 0.3, 0.8, 0.32], [HX + 0.25, -1.98, 0.75, 0.42, 0.2], [HX + 1.0, -1.98, 0.75, 0.35, 0.18]]) grow(hot, x, y + HY, z, h, w); s.put(hot, { shadow: false }); yield;
  const HIM = V(-1.0, -0.04, 0.4), BED = HIM.clone().add(REACH); BED.y = -0.07; { const k = new Kit(0, 0).add('dirt', ball(0.34, BED.x + 0.04, BED.y - 0.04, BED.z, 1.4, 0.4, 0.8, 12), { c: '4c6a44' }); for (const [x, z, h, w] of [[0.36, -0.1, 0.3, 0.13], [0.5, 0.1, 0.17, 0.09], [0.2, -0.34, 0.24, 0.11], [0.3, 0.26, 0.11, 0.07], [-0.02, -0.42, 0.14, 0.08]]) grow(k, BED.x + x, BED.y, BED.z + z, h, w); s.put(k, { shadow: false }); const moss = new Kit(0, 0); for (let i = 0; i < 11; i++) { const a = i * 0.571; fern(moss, r, BED.x + 0.05 + Math.cos(a) * 0.36, BED.y, BED.z + Math.sin(a) * 0.2, rr(0.13, 0.22), 6, ['5f9a6a', '7f9a5c', '4f8f80'][i % 3]); } s.put(moss); yield; }
  // what else has moved in
  set('candles0', -1.5, -0.04, -1.2); set('tuft0', -3.6, 0, -1.4, { s: 1.1 }); set('tuft1', -0.35, -0.15, -1.5, { s: 0.9 }); set('tuft0', -4.9, -0.05, 0.6, { s: 0.8, turn: 2 }); set('tuft1', 5.6, 3.05, -1.9, { s: 1.1 }); set('tuft0', 3.6, 5.9, -2.9, { s: 1.2 }); yield;
  { const k = new Kit(0, 0).add('bark', staves(0.36, 0.26, 0.42, -2.45, 0.2, -0.75, 12), { c: 'b08450' }).add('bark', new THREE.TorusGeometry(0.33, 0.03, 6, 16, Math.PI).translate(-2.45, 0.4, -0.75), { c: '8a6438' }); for (let i = 0; i < 7; i++) k.add('cap', ball(0.13, -2.45 + Math.cos(i) * 0.18, 0.44 + (i % 2) * 0.05, -0.75 + Math.sin(i) * 0.18, 1, 0.7, 1, 8), { c: i % 2 ? 'e85838' : 'c8a070' }); s.put(k); yield; }
  let green = new Kit(0, 0); for (let i = 0; i < 26; i++) fern(green, r, i % 2 ? rr(-6, -3) : rr(3.2, 7), rr(-1, 6), rr(-4.0, -3.5), rr(0.3, 0.65), 7, ['5f9a6a', '7f9a5c', '4f8f80'][i % 3], i % 2 === 1); s.put(green); yield; green = new Kit(0, 0); for (const [x, y, z, q] of [[-4.6, 0, -1.2, 0.8], [-3.9, 0, -1.6, 0.6], [1.6, -2, -1.0, 0.6], [4.5, -2.0, -0.8, 0.6]] as const) fern(green, r, x, y, z, q); s.put(green); yield;
  s.put(new Kit(0, 0).lantern(-3.4, 3.4, -1.6, 0.85).chain([-3.4, 5.0, -1.6], [-3.4, 3.45, -1.6], 0, 0.8), { shadow: false });
  group.add(yield* s.done(eye)); yield;

  const lamps = new Lamps(group).key('#ffb268', 54, 16, V(1.2, 4.4, 3.0), V(-0.8, 0.3, -0.4), 1.05, 0).put('#ff6a3c', 26, 8, HX + 0.4, 0.5, 1.2, 0.7).put('#ffa850', 16, 9, -3.4, 2.9, -1.0, 0.8).put('#ff943e', 7, 5, -1.5, 0.6, -0.9, 0.2).put('#50e0c8', 40, 13, 4.4, 5.2, -1.2, 0, 1.6).put('#50e0c8', 22, 16, 0.5, 7, -11).put('#ffd8b0', 9, 9, 1.4, 2.2, 5);
  view.lamps = lamps.air; group.add(shaft('#58d8c8', 0.5, [3, 20, -17], [-1, -2, -11], 1.2, 3.2), motes(44, [-5, 6, -2, 7, -3, 3], '#80f0d8', 2.4, r), motes(22, [1.4, 4, -1.4, 2.4, -0.5, 1.4], '#ff9050', 2.6, r));
  const young = new Kit(0, 0); grow(young, 0, 0, 0, 0.34, 0.17); const work = patch(group, BED, young, 0.46);
  return {
    group, region: null, plot, spot: HIM.clone().add(at), turn: Math.PI / 2 - 0.62, shot: [0, 0, 1], look: V(0, 0, 0), clear: 0, lights: [], view, catch: REACH, brings: 'cap', way: 'forage',
    update(t, k) { lamps.flicker(t); work(t, k); },
  };
}

/** A street of coffins with the lamps lit. Some of them are let. */
export function* row(): Building {
  const { group, at, r, rr, s, eye, view, light, rock, set } = room(419, 5, [-1.4, 2.1, 18], { aim: [0.5, 4.4, 0], fov: 40, at: [0.42, 0.9], room: [5, 6.6], back: '#142c34', haze: 0.026, mist: '#4a8488', mistK: 0.6, focus: 18, near: 0.09, far: 0.28, blur: 0.14, air: 0.019, exposure: 1.2, behind: 0.5, ...CLEAR }), HIM = V(0.1, 0, 0);
  light('#5a90a0', '#0c0a0c', 0.9, '#a8d0e0', 2.4, [-10, 18, 14]);
  // a coffin stood on its foot is a house: door, window, chimney, number
  const lid = (w: number, h: number, d: number) => { const q = new THREE.Shape(); q.moveTo(-w * 0.3, 0); q.lineTo(-w * 0.5, h * 0.72); q.lineTo(-w * 0.27, h); q.lineTo(w * 0.27, h); q.lineTo(w * 0.5, h * 0.72); q.lineTo(w * 0.3, 0); q.closePath(); return new THREE.ExtrudeGeometry(q, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }).translate(0, 0, -d); };
  const house = (x: number, z: number, w: number, h: number, c: string, o: { lit?: boolean; tilt?: number; far?: boolean; turn?: number; stack?: boolean } = {}) => { const k = new Kit(0, 0), trim = o.far ? '3c5054' : '3a2c26', y1 = h * 0.62;
    k.add('wood', lid(w, h, w * 0.62), { c }).add('wood', lid(w * 0.8, h * 0.9, 0.08).translate(0, h * 0.045, 0.12), { c: o.far ? c : new THREE.Color('#' + c).multiplyScalar(1.25).getHexString() });
    k.add('wood', [box(w * 0.36, h * 0.3, 0.1, -w * 0.08, h * 0.2, 0.16), box(w * 0.46, 0.12, 0.3, -w * 0.08, h * 0.03, 0.24)], { c: trim }).add('iron', [ball(0.05, w * 0.03, h * 0.19, 0.24, 1, 1, 1, 6), box(w * 0.09, h * 0.2, 0.08, 0, h * 0.84, 0.17), box(w * 0.26, h * 0.035, 0.08, 0, h * 0.87, 0.17)], { c: 'd8a048' });
    k.add('wood', [box(w * 0.42, 0.1, 0.2, 0, y1 - h * 0.075, 0.2), box(w * 0.42, 0.08, 0.16, 0, y1 + h * 0.075, 0.2), box(0.06, h * 0.15, 0.14, -w * 0.19, y1, 0.2), box(0.06, h * 0.15, 0.14, w * 0.19, y1, 0.2), box(0.05, h * 0.15, 0.1, 0, y1, 0.22)], { c: trim });
    if (o.lit) k.add('books', box(w * 0.34, h * 0.13, 0.04, 0, y1, 0.16), { burn: 'flame', k: 0.95, c: 'ffb060' }); else k.add('dirt', box(w * 0.34, h * 0.13, 0.04, 0, y1, 0.16), { c: '101418' });
    if (o.stack) k.add('ashlar', [course(w * 0.17, h * 0.2, w * 0.17, w * 0.12, h * 1.04, -w * 0.3), course(w * 0.22, 0.12, w * 0.22, w * 0.12, h * 1.14, -w * 0.3)], { c: o.far ? '405458' : '6c6260' });
    s.put(k, { x, z, tilt: o.tilt, turn: o.turn, shadow: !o.far }); };
  house(-4.35, -3.5, 2.3, 4.9, '6a4a38', { lit: true, tilt: 0.045, stack: true }); yield; house(-1.95, -3.7, 2.1, 5.7, '55443c', { tilt: -0.02, stack: true }); yield; house(0.35, -3.6, 2.2, 5.2, '74503a', { lit: true, tilt: 0.03 }); yield; house(2.75, -3.8, 2.3, 6.1, '5c4a42', { lit: true, tilt: -0.05, stack: true }); yield; house(5.2, -3.6, 2.3, 5.0, '6a4a38', { tilt: 0.04 }); yield; house(-6.8, -3.5, 2.3, 5.4, '5c463a', { tilt: -0.04, stack: true }); yield; house(7.7, -3.7, 2.3, 5.6, '584640', { lit: true, tilt: -0.03 }); yield;
  // and the better part of town, up the hill
  for (let i = 0; i < 15; i++) { const x = -13 + i * 2.0; house(x, -13 - (i % 3) * 1.4, 2.2, 6.6 + Math.sin(i * 1.7) * 1.2 + Math.max(0, 7 - Math.abs(x - 2)) * 0.45, ['3c5258', '465c60', '364a50'][i % 3], { far: true, lit: i % 4 === 1, stack: i % 2 === 0, tilt: Math.sin(i * 3) * 0.03 }); yield; }
  for (let i = 0; i < 26; i++) { rock(rr(-14, 16), rr(15, 20), rr(-22, -17), rr(1.8, 3), '3a5056', 0.9, false); yield; }
  // the ground: a cobbled street with earth where he has had it up
  const floor = new Kit(0, 0); for (let i = 0; i < 26; i++) for (let q = 0; q < 6; q++) floor.add('flag', course(0.76, 0.3, 0.86, -10.4 + i * 0.8 + (q % 2) * 0.4, -0.15 + rr(-0.02, 0.02), -2.8 + q * 0.9, rr(-0.03, 0.03)), { c: ['5c5a5c', '535458', '666264'][Math.floor(r() * 3)] }); floor.add('dirt', box(50, 0.5, 30, 0, -0.4, 0), { c: '3a322e' }); s.put(floor); yield;
  // the bank he is working: the row went on this way once
  for (let i = 0; i < 40; i++) { const h = rr(0, 2.5); s.put(new Kit(0, 0).add('rock', chip(rr(0.4, 0.75), rr(2.6, 4.2) + h * 0.2, h, rr(-2.4, 1.1), i + 320, 0.85), { c: '6a5040' })); yield; } for (let i = 0; i < 12; i++) { s.put(new Kit(0, 0).add('rock', chip(rr(0.8, 1.3), rr(4.6, 8), rr(-0.3, 1.5), rr(-2.6, 0.2), i + 420, 0.8), { c: '5c4a3e' })); yield; }
  const box0 = (x: number, y: number, z: number, turn: number, tilt: number, c: string) => { s.put(new Kit(0, 0).add('wood', lid(0.85, 2.0, 0.5), { c }).add('iron', [box(0.08, 0.5, 0.06, 0, 1.3, 0.08), box(0.3, 0.08, 0.06, 0, 1.42, 0.08), ...[-0.3, 0.3].flatMap((q) => [0.5, 1.4].map((h) => ball(0.045, q * (0.7 + h * 0.3), h, 0.06, 1, 1, 0.6, 6)))], { c: 'c89448' }), { x, y, z, turn, tilt }); };
  box0(3.5, 2.0, 0.6, -0.25, -1.75, '7e5a40'); yield; box0(4.4, 0.9, 1.2, 0.2, 1.35, '6a4a38'); yield; box0(2.75, 2.45, -1.2, 0.3, 0.35, '8a6444'); yield; box0(5.6, 2.0, 0.5, 0.1, -0.25, '74503a'); yield;
  { const k = new Kit(0, 0); for (let i = 0; i < 40; i++) { const x = rr(-0.4, 1.9), z = rr(-1.2, 1.4); k.add('rock', ball(rr(0.05, 0.13), x, 0.05, z, 1, 0.7, 1, 6), { c: '7a5c46' }); } k.add('iron', Array.from({ length: 9 }, () => { const x = rr(-0.2, 1.6), z = rr(0.5, 1.5); return beam([x, 0.05, z], [x + rr(-0.2, 0.2), 0.06, z + rr(-0.1, 0.1)], 0.03); }), { c: 'b8bcc0' }); s.put(k); yield; }
  set('grave0', -3.2, 0, 0.3, { turn: 0.25, tilt: 0.08 }); set('grave1', -5.0, 0, -0.6, { turn: -0.2 }); set('candles0', -2.5, 0, 0.45); set('skulls', -9.2, 0, -2.6); set('candles2', -4.35, 0.2, -2.9); yield;
  let green = new Kit(0, 0); for (let i = 0; i < 14; i++) fern(green, r, rr(-8, 2), 0, rr(-3.0, -2.6), rr(0.25, 0.5), 7, ['5c8a60', '4f8468', '86a050'][i % 3]); for (let i = 0; i < 12; i++) { const h = rr(1.2, 2.8); fern(green, r, 2.7 + h * 0.3 + rr(0, 1.8), h, rr(-0.6, 1.2), rr(0.25, 0.45), 7, '6f9a58', i % 2 === 1); } s.put(green); yield;
  // a street lamp, since somebody pays the rates
  s.put(new Kit(0, 0).add('iron', [lathe([[0.2, 0], [0.18, 0.3], [0.07, 0.5], [0.06, 3.3], [0.1, 3.36], [0, 3.5]], 10), limb([[0, 3.2, 0], [0.4, 3.55, 0], [0.75, 3.3, 0]], [0.045, 0.035], 7, 5)], { c: '4c4c56' }), { x: -0.1, z: -1.75 }); s.put(new Kit(0, 0).lantern(0.65, 3.25, -1.75, 0.95), { shadow: false });
  group.add(yield* s.done(eye)); yield;

  const lamps = new Lamps(group).key('#ffaa5c', 48, 14, V(0.3, 3.8, 2.4), V(1.0, 0.6, -0.2), 1.0, 0).put('#ffa650', 26, 11, 0.65, 2.7, -1.1, 1.1).put('#ff943e', 7, 5, -2.5, 0.55, 0.7, 0.2).put('#ffa04a', 9, 6, -4.4, 3.0, -2.5, 0.4).put('#ffa04a', 9, 6, 0.35, 3.3, -2.8, 0.4).put('#ffa04a', 9, 6, 2.8, 3.9, -2.9, 0.4).put('#80c8d8', 60, 18, 2, 12, -9, 0, 1.6);
  view.lamps = lamps.air; group.add(shaft('#68b8c8', 0.4, [-9, 19, -9], [-3, 1, -9], 1.2, 3.4), motes(34, [-3, 3, 0.3, 6, -3, 3], '#ffb868', 2.6, r), motes(24, [-6, 7, 1, 10, -11, -5], '#98d8e0', 1.2, r));
  const nail = () => { const a = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize(); return a; };
  const face = workFace(group, r, HIM, ['785a46', '6a5040', '84644c'], (k, on) => { for (let q = 0; q < 9; q++) { const p = on(0.27), d = nail().multiplyScalar(0.14); k.add('iron', [beam([p.x, p.y, p.z], [p.x + d.x, p.y + d.y, p.z + d.z], 0.028), ball(0.032, p.x + d.x, p.y + d.y, p.z + d.z, 1, 1, 1, 5)], { c: 'c8ccd0' }); } });
  return { group, region: null, plot, spot: V(HIM.x - 0.02, 0, -0.13).add(at), turn: Math.PI / 2 - 0.42, shot: [0, 0, 1], look: V(0, 0, 0), clear: 0, lights: [], view, wear: face.wear, update(t, k) { lamps.flicker(t); face.update(t, k); } };
}

/** A ship that got nearly all the way. She is still looking where she was going. */
export function* wreck(): Building {
  const POOL = -0.3, { group, at, r, rr, s, eye, view, light, rock, set } = room(523, 5, [-1.4, 2.1, 18], { aim: [0.5, 4.4, 0], fov: 40, at: [0.42, 0.88], room: [5, 6.6], back: '#0f3a44', haze: 0.027, mist: '#3090a0', mistK: 0.55, focus: 18, near: 0.09, far: 0.28, blur: 0.2, air: 0.018, exposure: 1.2, behind: 0.5, ...CLEAR }), HIM = V(0.1, 0, 0);
  light('#4c98a8', '#080b0e', 0.9, '#7fd4e4', 3.0, [14, 16, -8]);
  // the bow, from the keel up, plank by plank: it comes at us out of the right
  const PL = ['5c4636', '6a503c', '4e3c30', '745842'], rib = (u: number, v: number, side: number): P3 => { const w = (0.12 + 2.5 * Math.sin(Math.min(1, u) * 1.45)) * (0.22 + 0.78 * Math.sin(Math.min(1, v * 1.15) * 1.5)); return [2.4 - (1 - u) * (1.5 * v ** 1.6) + u * 6.4 - v * 0.5, 0.3 + v * 6.2 + (1 - u) ** 2 * 0.7 * v, -2.7 + side * w - 0.4 * u]; };
  for (let j = 0; j < 14; j++) { const v0 = j / 14, v1 = (j + 0.93) / 14, k = new Kit(0, 0); for (const side of [1, -1]) k.add('wood', sheet(14, 1, 7, 0.45, (u, v) => { const p = rib(side > 0 ? u : 1 - u, v0 + (v1 - v0) * v, side); p[2] += (1 - v) * 0.09 * side; return p; }), { c: PL[(j * 3 + 1) % 4] }); s.put(k); yield; }
  { const k = new Kit(0, 0); k.add('wood', limb([0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => { const p = rib(0, v, 1); return [p[0] - 0.08, p[1], -2.7] as P3; }), [0.2, 0.17], 8, 4), { c: '3c2e26' }); for (const v of [0.62, 0.99]) k.add('wood', limb([0, 0.15, 0.35, 0.6, 0.85, 1].map((u) => rib(u, v, 1)), [0.11, 0.11], 7, 4), { c: 'c08c44' });
    // the hole that finished her, with the ribs showing
    k.add('dirt', sheet(6, 4, 1, 1, (u, v) => { const a = u * 6.283, q = v * (0.75 + 0.2 * Math.sin(a * 5)), p = rib(0.5 + Math.cos(a) * q * 0.2, 0.42 + Math.sin(a) * q * 0.17, 1); p[2] += 0.12; return p; }), { c: '0a0c10' }); for (const u of [0.38, 0.47, 0.56, 0.65]) k.add('wood', limb([0.27, 0.4, 0.55].map((v) => { const p = rib(u, v, 1); p[2] += 0.1; return p; }), [0.08, 0.08], 6, 3), { c: '8a6a4c' });
    // bowsprit, and a mast that has lost the argument
    k.add('wood', [limb([[1.6, 6.3, -2.7], [-0.6, 7.6, -2.6], [-2.4, 8.5, -2.5]], [0.2, 0.1], 8, 3), limb([[5.6, 5, -3.2], [5.2, 9, -3.3], [4.6, 14, -3.4]], [0.3, 0.2], 9, 3), beam([3.0, 10.6, -3.2], [7.6, 9.8, -3.2], 0.2)], { c: '5a4434' }); for (const [a, b] of [[[-2.3, 8.4, -2.5], [4.9, 11.6, -3.3]], [[-0.8, 7.6, -2.6], [5.1, 9.6, -3.3]]] as [P3, P3][]) k.add('cloth', limb([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.5, -2.9], b], [0.035, 0.035], 5, 5), { c: '8a7450' }); s.put(k); yield; }
  { // what is left of the sail
    s.put(new Kit(0, 0).add('cloth', sheet(16, 10, 4, 3, (u, v) => { const x = 3.1 + u * 4.3, rag = 0.5 + 0.35 * Math.sin(u * 9) + 0.2 * Math.sin(u * 23); return [x, 10.5 - u * 0.75 - (1 - v) * (2.3 + rag), -3.1 + Math.sin(u * 7 + v * 3) * 0.2]; }), { c: 'a89c84' }), { shadow: false }); yield; }
  { // her: a woman with a lantern, leaning out over him, all gilt gone but the hair
    const k = new Kit(0, 0), W = 'c8b490'; k.add('bone', limb([[0.35, -2.55, -0.1], [0.12, -2.2, -0.5], [0, -1.5, -0.5], [0, -0.7, -0.1], [0, 0.0, 0], [0, 0.4, 0]], [0.06, 0.11, 0.24, 0.36, 0.34, 0.25], 14, 6), { c: '2c5a58' }).add('cloth', [limb([[0.33, -2.5, -0.1], [0.75, -2.5, 0.1], [1.0, -2.95, 0.15]], [0.1, 0.15, 0.03], 7, 4), limb([[0.33, -2.5, -0.1], [0.3, -2.9, 0.15], [0.05, -3.2, 0.2]], [0.1, 0.14, 0.03], 7, 4)], { c: '3f7f78' }).add('iron', new THREE.TorusGeometry(0.265, 0.05, 6, 18).rotateX(1.571).translate(0, 0.38, 0), { c: 'e0a448' }); k.add('bone', [limb([[0, 0.38, 0], [0, 0.85, 0.02], [0, 1.08, 0.02]], [0.25, 0.33, 0.2], 14, 4), tube(0.12, 0.14, 0.3, 0, 1.2, 0.02), ball(0.27, 0, 1.52, 0.03, 0.88, 1.12, 0.95, 14), ball(0.07, 0, 1.5, 0.3, 0.7, 1.3, 0.8, 8), limb([[-0.3, 0.95, 0.05], [-0.5, 0.55, 0.3], [-0.36, 0.7, 0.85]], [0.11, 0.09, 0.06], 7, 4), limb([[0.3, 0.95, 0.05], [0.5, 0.5, 0.05], [0.42, 0.05, 0.2]], [0.11, 0.09, 0.07], 7, 4)], { c: W });
    k.add('iron', [ball(0.33, 0, 1.62, -0.1, 0.95, 1.05, 0.9, 12), limb([[-0.2, 1.7, -0.15], [-0.4, 1.3, -0.25], [-0.32, 0.8, -0.35], [-0.48, 0.4, -0.4]], [0.13, 0.14, 0.05], 7, 5), limb([[0.2, 1.7, -0.15], [0.42, 1.25, -0.22], [0.34, 0.75, -0.3], [0.5, 0.3, -0.4]], [0.13, 0.14, 0.05], 7, 5), new THREE.TorusGeometry(0.3, 0.045, 6, 18).rotateX(1.35).translate(0, 1.72, 0.02)], { c: 'e0a448' }).add('dirt', [ball(0.045, -0.1, 1.56, 0.25, 1, 0.8, 0.5, 6), ball(0.045, 0.1, 1.56, 0.25, 1, 0.8, 0.5, 6), box(0.12, 0.025, 0.03, 0, 1.36, 0.255)], { c: '3c2a20' });
    s.put(k, { x: 0.78, y: 4.75, z: -2.35, turn: -0.75, lean: 0.24, s: 0.86 }); s.put(new Kit(0, 0).lantern(0.3, 5.1, -1.6, 0.8), { shadow: false }); yield; }
  // sand, one long bar of it, and stones the tide has finished with
  s.put(new Kit(0, 0).add('dirt', sheet(60, 16, 26, 7, (u, v) => { const x = -13 + u * 26, z = 2.4 - v * 7.4, edge = Math.min(1, v / 0.12) * Math.min(1, (1 - v) / 0.3); return [x, -0.85 + 0.85 * Math.min(1, edge) ** 0.6 + Math.sin(x * 1.3 + z) * 0.025, z + Math.sin(x * 0.9) * 0.25]; }), { c: '8c7a62' })); yield;
  for (let i = 0; i < 26; i++) { rock(rr(-9, 9), rr(-0.15, 0.02), rr(-4.6, -3.2), rr(0.2, 0.5), ['5c686a', '6a6864', '4e5c60'][i % 3], 0.6); if (i % 4 === 0) yield; }
  // the bank under her, that he is working
  for (let i = 0; i < 34; i++) { const h = rr(0, 2.2); s.put(new Kit(0, 0).add('rock', chip(rr(0.38, 0.7), rr(2.6, 4.2) + h * 0.2, h, rr(-2.2, 0.9), i + 340, 0.85), { c: ['5c6058', '686458'][i % 2] })); yield; } for (let i = 0; i < 10; i++) { s.put(new Kit(0, 0).add('rock', chip(rr(0.7, 1.2), rr(4.6, 8.5), rr(-0.4, 1.2), rr(-2.2, 0.2), i + 440, 0.8), { c: '525a58' })); yield; }
  { const k = new Kit(0, 0); for (let i = 0; i < 26; i++) { const h = rr(0.1, 2.4); k.add('bone', lathe([[0.075, 0], [0.045, 0.06], [0.02, 0.065]], 7).rotateZ(rr(0.6, 1.4)).translate(2.35 + h * 0.22 + rr(-0.1, 0.4), h, rr(-0.8, 1.2)), { c: ['d8d4c0', 'b8b8a8'][i % 2] }); } for (let i = 0; i < 16; i++) { const x = rr(-6, 5), z = rr(-3, 1.6); k.add('bone', ball(rr(0.05, 0.1), x, 0.05, z, 1.3, 0.5, 1, 7), { c: 'e0d4b8' }); } s.put(k); yield; }
  // what came ashore with her
  set('crate', -2.7, 0, -1.4, { turn: 0.4, tilt: 0.16, s: 0.95 }); set('barrel', -3.8, -0.05, -0.7, { turn: 1, tilt: 0.5 }); set('barrel', -4.9, 0, -2.0); set('candles0', -1.75, 0, -0.9); yield;
  { const k = new Kit(0, 0).add('iron', [limb([[0, 0, 0], [0.1, 1.0, 0], [0.2, 2.1, 0]], [0.1, 0.09], 8, 3), limb([[-0.85, 0.62, 0], [-0.55, 0.12, 0], [0, -0.08, 0], [0.55, 0.05, 0], [0.9, 0.5, 0]], [0.05, 0.1, 0.12, 0.1, 0.05], 8, 5), beam([-0.35, 1.85, 0], [0.7, 1.75, 0], 0.11), new THREE.TorusGeometry(0.18, 0.045, 6, 14).translate(0.22, 2.3, 0)], { c: '7a6458' }); s.put(k, { x: -4.9, y: -0.05, z: 0.2, tilt: 0.34, turn: 0.3, s: 1.15 }); yield; }
  let green = new Kit(0, 0); for (let i = 0; i < 20; i++) fern(green, r, i % 2 ? rr(-7, -1) : rr(2.6, 5), i % 2 ? 0 : rr(0.6, 2.4), i % 2 ? rr(-3.6, -2.6) : rr(-0.5, 1), rr(0.25, 0.5), 6, ['3f8a78', '5c9a70', '4a7a50'][i % 3], i % 2 === 0); s.put(green); yield;
  // others that did worse, and the roof of it all
  for (const [x, z, q, t] of [[-7, -14, 1, 0.3], [-1.5, -22, 1.3, -0.25], [9.5, -19, 1.4, 0.2]] as const) { s.put(new Kit(0, 0).add('wood', [limb([[0, -1, 0], [0.2, 4, 0], [0.5, 8, 0]], [0.22, 0.12], 7, 3), beam([-1.4, 5.4, 0], [1.7, 5.0, 0], 0.16), ...[-1.2, -0.6, 0, 0.6, 1.2].map((u) => limb([[u * 1.5, -1, 0.3], [u * 1.7, 0.8, 0.5], [u * 1.5, 1.9 - Math.abs(u) * 0.3, 0.2]], [0.13, 0.08], 6, 4))], { c: '36585e' }), { x, z, tilt: t, s: q * 1.1, shadow: false }); yield; }
  for (let i = 0; i < 40; i++) { rock(rr(-16, 18), rr(11, 19), rr(-26, -12), rr(1.8, 3.4), '345258', 0.9, false); yield; } for (let i = 0; i < 12; i++) { const x = rr(-14, 16); s.put(new Kit(0, 0).add('rock', chip(rr(1.2, 2.2), x, rr(-0.6, 1.4), rr(-34, -28), i + 9, 1.4, 6), { c: '33555c' }), { shadow: false }); yield; }
  group.add(yield* s.done(eye, POOL)); yield;

  const lamps = new Lamps(group).key('#ffaa5c', 46, 14, V(0.3, 3.8, 2.4), V(1.0, 0.6, -0.2), 1.0, 0).put('#ffa650', 24, 11, 0.3, 4.6, -0.8, 1.1).put('#ffb878', 15, 7, 0.9, 2.0, 1.6).put('#ff943e', 8, 5, -1.75, 0.6, -0.5, 0.25).put('#60c8dc', 70, 17, 5.5, 9, 0, 0, 1.6);
  view.lamps = lamps.air; const water = new Water(POOL, '#02090c'); group.add(water.mesh, shaft('#48b0c0', 0.42, [-6, 20, -13], [-3.5, -1, -10], 1.4, 3.6), motes(26, [-3, 3, 0.3, 6, -3, 3], '#ffc078', 2.6, r), motes(24, [-6, 7, 1, 10, -14, -5], '#80d8e8', 1.2, r));
  const face = workFace(group, r, HIM, ['6a6a60', '5a6464', '4c545c'], (k, on) => { for (let q = 0; q < 12; q++) { const p = on(0.24); k.add('ring', chip(rr(0.08, 0.12), p.x, p.y, p.z, q + 60, 0.7, 2), { c: q % 3 ? '98a8b8' : 'e8f0f4' }); } });
  return { group, region: null, plot, spot: V(HIM.x - 0.02, 0, -0.13).add(at), turn: Math.PI / 2 - 0.42, shot: [0, 0, 1], look: V(0, 0, 0), clear: 0, lights: [], view, wear: face.wear, resize: (w, h) => water.resize(w, h), update(t, k) { lamps.flicker(t); face.update(t, k); } };
}

/** How high he stands beside the pot. */
const STEP = 0.86;
/** A church bell the right way up for soup. */
export function* bell(): Building {
  const { group, at, r, rr, s, eye, view, light, set } = room(631, 5, [0.2, 3.1, 17], { aim: [0.9, 2.6, 0], fov: 34, at: [0.42, 0.82], room: [5, 6.6], back: '#1c4048', haze: 0.027, mist: '#3a8088', mistK: 0.45, focus: 17, near: 0.09, far: 0.24, blur: 0.24, air: 0.018, exposure: 1.18, behind: 0.8, ...CLEAR }), BX = 1.42, BZ = 0.35;
  light('#5a98a0', '#120c0a', 0.8, '#80d0dc', 1.6, [-8, 14, -10]);
  // the bell on its crown over the fire: one lip, one waist, three bands
  { const k = new Kit(0, 0), GOLD = 'c88c3c', prof: [number, number][] = [[0.14, 0.36], [0.42, 0.4], [0.56, 0.56], [0.62, 0.86], [0.7, 1.14], [0.86, 1.36], [1.06, 1.48], [1.1, 1.56]];
    k.add('iron', lathe(prof, 36), { c: GOLD }).add('iron', lathe([[1.1, 1.56], [1.02, 1.57], [0.88, 1.42], [0.8, 1.3]], 36), { c: 'e8b058' }); for (const [q, y, w] of [[0.6, 0.62, 0.035], [0.65, 0.96, 0.03], [0.73, 1.17, 0.03], [1.09, 1.5, 0.045]] as const) k.add('iron', new THREE.TorusGeometry(q, w, 6, 36).rotateX(1.571).translate(0, y, 0), { c: 'e8b058' });
    // letters nobody has read since it was hung, and the crack that got it taken down
    for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283; k.add('iron', [box(0.05, 0.15, 0.04, Math.cos(a) * 0.665, 0.8 + 0.0, Math.sin(a) * 0.665, -a), ...(i % 2 ? [box(0.04, 0.05, 0.1, Math.cos(a) * 0.665, 0.8 + (i % 3) * 0.03, Math.sin(a) * 0.665, -a)] : [])], { c: 'f0c070' }); }
    k.add('dirt', limb([[0.42, 1.56, 1.0], [0.36, 1.42, 0.9], [0.42, 1.26, 0.68], [0.3, 1.1, 0.64], [0.34, 0.98, 0.58]], [0.03, 0.012], 5, 3), { c: '1c120c' });
    // the crown it stands on, wedged in stones
    k.add('iron', [0, 1, 2, 3].map((i) => new THREE.TorusGeometry(0.17, 0.06, 6, 12, Math.PI).rotateX(Math.PI).rotateY(i * 0.785).translate(0, 0.38, 0)), { c: GOLD }); s.put(k, { x: BX, z: BZ }); yield; }
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.35; s.put(new Kit(0, 0).add('rock', chip(rr(0.24, 0.32), BX + Math.cos(a) * 0.86, 0.12, BZ + Math.sin(a) * 0.86, i + 700, 0.75), { c: ['7a706c', '6a6464'][i % 2] })); } yield;
  { const k = new Kit(0, 0).add('bark', Array.from({ length: 7 }, (_, i) => { const a = i * 0.9; return limb([[BX + Math.cos(a) * 0.62, 0.08, BZ + Math.sin(a) * 0.62], [BX + Math.cos(a) * 0.12, 0.26, BZ + Math.sin(a) * 0.12]], [0.075, 0.06], 7, 2); }), { c: '3c2820' }).add('dirt', Array.from({ length: 22 }, () => ball(rr(0.05, 0.1), BX + rr(-0.5, 0.5), 0.07, BZ + rr(-0.45, 0.5), 1, 0.7, 1, 6)), { burn: 'flame', k: 0.9, c: 'ff8038' }); s.put(k, { shadow: false }); yield; }
  // what he stands on: the hymn books, which nobody had taken out for years
  { const k = new Kit(0, 0), C = ['7c2c28', '3c5c58', '6a4a2c', '8a6a34', '4a4468']; for (let i = 0; i < 6; i++) { const h = STEP / 6, y = h * (i + 0.5), x = -0.02 + rr(-0.05, 0.05), w = 1.05 - i * 0.03, a = rr(-0.1, 0.1); k.add('cloth', [box(w, h * 0.22, 0.92, x, y + h * 0.39, 0, a), box(w, h * 0.22, 0.92, x, y - h * 0.39, 0, a), box(0.05, h, 0.92, x - w / 2, y, 0, a)], { c: C[i % 5] }).add('bone', box(w * 0.94, h * 0.58, 0.86, x, y, 0, a), { c: 'dccca0' }); }
    for (let i = 0; i < 3; i++) k.add('cloth', box(0.62, 0.05, 0.7, -0.86, 0.03 + i * 0.14, 0.1, i * 0.12), { c: C[i + 1] }).add('cloth', box(0.62, 0.03, 0.7, -0.86, 0.135 + i * 0.14, 0.1, i * 0.12), { c: C[i + 1] }).add('bone', box(0.58, 0.08, 0.66, -0.86, 0.085 + i * 0.14, 0.1, i * 0.12), { c: 'dccca0' }); s.put(k, { z: 0.1 }); yield; }
  // the ringing chamber, turned kitchen: a big arch with the dark behind it, and the beam the bell came off
  const wall = new Kit(0, 0.9); for (let row = 0; row < 12; row++) for (let i = 0; i < 13; i++) { const x = -9 + i * 1.55 + (row % 2) * 0.77, y = 0.4 + row * 0.82; if (Math.hypot((x - 0.4) / 2.75, Math.max(0, y - 2.6) / 2.75) < 1.0) continue; wall.add('ashlar', course(1.57, 0.84, 0.8, x, y, -3.4 + rr(-0.05, 0.05)), { c: ['6c6462', '5e5a5c', '766c66'][Math.floor(r() * 3)] }); } s.put(wall); yield;
  { const k = new Kit(0, 0); for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; k.add('ashlar', course(0.72, 0.62, 1.05, 0, 0, 0).rotateZ(a - Math.PI / 2).translate(0.4 + Math.cos(a) * 2.8, 2.6 + Math.sin(a) * 2.8, -3.3), { c: i % 2 ? '8a7c70' : '7a6e66' }); } for (const x of [-2.4, 3.2]) for (let i = 0; i < 4; i++) k.add('ashlar', course(0.74, 0.64, 1.05, x, 0.32 + i * 0.66, -3.3), { c: i % 2 ? '8a7c70' : '7a6e66' }); s.put(k); yield; }
  s.put(new Kit(0, 0).add('wood', [box(14, 0.5, 0.55, 0.4, 6.15, -1.9), beam([-4.2, 4.6, -2.8], [-2.2, 6.0, -1.9], 0.3), beam([5.0, 4.6, -2.8], [3.0, 6.0, -1.9], 0.3)], { c: '5a4230' }).add('iron', [box(0.7, 0.62, 0.66, 1.42, 6.15, -1.9), new THREE.TorusGeometry(0.2, 0.06, 6, 14).translate(1.42, 5.72, -1.9)], { c: '4c4c54' }), { shadow: false }); yield;
  { const q = new THREE.Shape(); q.moveTo(-12, -1); q.lineTo(-12, 13); q.lineTo(14, 13); q.lineTo(14, -1); q.closePath(); const h = new THREE.Path(); h.moveTo(-2.45, -0.5); h.lineTo(-2.45, 2.6); h.absarc(0.4, 2.6, 2.85, Math.PI, 0, true); h.lineTo(3.25, -0.5); h.closePath(); q.holes.push(h); s.put(new Kit(0, 0).add('rock', new THREE.ExtrudeGeometry(q, { depth: 0.2, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -3.85), { c: '3a3434' })); yield; }
  // the rope still hangs, and dinner still gets rung for
  s.put(new Kit(0, 0).add('cloth', limb([[-1.65, 7, -1.7], [-1.66, 3.6, -1.7], [-1.62, 2.6, -1.7]], [0.045, 0.045], 7, 3), { c: 'c8a878' }).add('cloth', limb([[-1.63, 3.5, -1.7], [-1.62, 2.9, -1.7]], [0.09, 0.09], 8, 2), { c: 'a83830' }).add('cloth', ball(0.1, -1.62, 2.55, -1.7, 1, 1.3, 1, 8), { c: 'c8a878' }), { shadow: false }); yield;
  // through the arch: the tower going up, landing after landing, and the other bells, which are nervous
  for (const [x, y, z, q] of [[-1.2, 7.2, -11, 1.5], [2.4, 5.6, -14, 1.7], [0.5, 8.6, -19, 2.0]] as const) { s.put(new Kit(0, 0).add('iron', [lathe([[1.1, 0], [1.06, 0.08], [0.86, 0.2], [0.7, 0.42], [0.62, 0.7], [0.56, 1.0], [0.42, 1.16], [0, 1.2]], 24), tube(0.03, 0.03, 0.5, 0, -0.1, 0), ball(0.14, 0, -0.32, 0)], { c: '5c7068' }).add('wood', box(4.4, 0.3, 0.4, 0, 1.4, 0), { c: '34484a' }), { x, y: y - 2, z, s: q, shadow: false }); yield; }
  for (let i = 0; i < 9; i++) { const y = -0.4 + i * 0.75; s.put(new Kit(0, 0).add('wood', [box(1.4, 0.16, 1.2, -3.4 + i * 0.95, y, -9 - (i % 2) * 0.3), box(0.08, 0.9, 0.08, -3.4 + i * 0.95, y + 0.5, -8.6)], { c: '3c5052' }), { shadow: false }); } yield;
  for (let i = 0; i < 18; i++) for (let q = 0; q < 6; q++) if (r() < 0.95) s.put(new Kit(0, 0).add('flag', course(1.12, 0.3, 1.12, -10 + i * 1.16 + (q % 2) * 0.58, -0.15 + rr(-0.015, 0.015), -2.9 + q * 1.16, rr(-0.012, 0.012)), { c: ['6c625e', '5f5856', '766a62'][Math.floor(r() * 3)] })); yield; s.put(new Kit(0, 0).add('dirt', box(40, 0.4, 30, 0, -0.42, 0), { c: '342e2c' })); yield;
  // the larder, all of it hanging
  { const k = new Kit(0, 0), H = 0.12; k.add('iron', beam([2.6, 4.55, -2.2], [6.2, 4.55, -2.2], 0.06), { c: '54545c' }); for (let i = 0; i < 3; i++) { const x = 3.0 + i * 0.36; for (let j = 0; j < 5; j++) k.add('wax', ball(0.13, x + (j % 2 ? 0.08 : -0.08), 4.3 - j * 0.17, -2.15, 1, 0.9, 1, 8), { c: ['e0b070', 'c88c50'][i % 2], hang: H }); } k.add('cap', lathe([[0, 0], [0.24, 0.12], [0.3, 0.4], [0.18, 0.75], [0.07, 0.95]], 14).translate(4.35, 3.4, -2.15), { c: 'a85040', hang: H }).add('bone', ball(0.09, 4.35, 4.4, -2.15), { c: 'e8dcc0', hang: H }); for (let i = 0; i < 3; i++) k.add('iron', [ball(0.13, 4.95 + i * 0.3, 3.95, -2.15, 0.55, 1.6, 0.4, 10), new THREE.ConeGeometry(0.1, 0.16, 4).scale(1, 1, 0.35).translate(4.95 + i * 0.3, 3.7, -2.15)], { c: '8aa0a6', hang: H }); s.put(k); yield; }
  // the table: places laid for more than have ever come
  { const k = new Kit(0, 0).add('wood', [box(3.4, 0.14, 1.0, 0, 0.95, 0), box(0.16, 0.9, 0.8, -1.4, 0.45, 0), box(0.16, 0.9, 0.8, 1.4, 0.45, 0)], { c: '7a5a3e' }); for (const x of [-1.2, -0.4, 0.4, 1.2]) k.add('wax', lathe([[0.08, 1.02], [0.17, 1.08], [0.21, 1.2], [0.18, 1.2], [0.1, 1.09]], 14).translate(x, 0, 0.18), { c: 'd8ccb0' }); k.candles(0, 1.02, -0.2, 4, 71, 0.1, 0.8); s.put(k, { x: 4.75, z: -1.0, turn: -0.08 }); yield; }
  set('barrel', -2.7, 0, -1.5); set('crate', -3.7, 0, -1.2, { s: 0.95, turn: 0.25 }); set('stores0', -5.4, 0, -1.6, { s: 0.9 }); set('candles0', -2.0, 0, -1.9); yield;
  { const k = new Kit(0, 0); for (let i = 0; i < 9; i++) k.add('wax', ball(rr(0.11, 0.16), -3.7 + rr(-0.28, 0.28), 0.78 + (i % 2) * 0.1, -1.2 + rr(-0.25, 0.25), 1, 0.85, 1, 8), { c: ['a8c060', 'd87c48', 'c8a058'][i % 3] }); s.put(k); yield; }
  group.add(yield* s.done(eye)); yield;

  // supper itself
  const soup = new THREE.Group(); soup.position.set(BX, 1.38, BZ); group.add(soup);
  const stew = loosePart(new Kit(0, 0).add('wax', tube(0.84, 0.84, 0.04, 0, 0, 0, 30), { c: 'c87830' }).add('wax', [[0.4, 0.2, 'f0b048'], [-0.35, 0.35, 'a8c060'], [-0.15, -0.45, 'f0b048'], [0.5, -0.3, 'e87848'], [0.05, 0.55, 'e8dcc0'], [-0.6, -0.1, 'e87848'], [0.15, 0.05, 'e8dcc0']].map(([x, z, c], i) => ball(0.1 + (i % 3) * 0.02, x as number, 0.02, z as number, 1, 0.6, 1, 8)), { c: 'e8b058' }), false); soup.add(stew);
  const lamp = loosePart(new Kit(0, 0).chain([0, 0, 0], [0, -1.4, 0], 0, 0.8).lantern(0, -1.4, 0, 0.95), false); lamp.position.set(-0.55, 6.0, -1.5); group.add(lamp);
  const lamps = new Lamps(group).key('#ffaa5c', 48, 14, V(0.4, 4.8, 2.6), V(0.7, 0.9, 0), 1.0, 0).put('#ff8a3c', 11, 6, BX - 0.2, 0.35, BZ + 1.25, 0.8).put('#ffa650', 22, 11, -0.55, 4.0, -1.1, 1.0).put('#ff943e', 9, 6, 4.75, 1.7, -0.8, 0.35).put('#ffb070', 12, 6, BX, 2.3, BZ + 0.4).put('#58c8d0', 26, 18, 3, 4, -9);
  view.lamps = lamps.air;
  const steam = Array.from({ length: 3 }, (_, i) => motes(16, [BX - 0.6, BX + 0.6, 1.5 + i * 0.4, 3.4 + i * 0.6, BZ - 0.4, BZ + 0.4], '#ffe8c8', 1.3, r)); group.add(shaft('#58b8c4', 0.4, [3, 16, -13], [0, 0, -9], 1.0, 2.8), ...steam, motes(30, [-3, 4, 0.3, 5.5, -3, 3], '#ffb868', 2.2, r));
  return { group, region: null, plot, spot: V(0, STEP, 0.1).add(at), turn: Math.PI / 2 - 0.3, shot: [0, 0, 1], look: V(0, 0, 0), clear: 0, lights: [], view, update(t) { lamps.flicker(t); lamp.rotation.z = Math.sin(t * 0.7) * 0.03; stew.rotation.y = -t * 0.9; stew.position.y = Math.sin(t * 2.3) * 0.012; } };
}
