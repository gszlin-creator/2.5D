import * as THREE from 'three';
import { BOSS_EVERY } from '../sim/data';
import type { State } from '../sim/engine';
import { CELLS, NEST, PERSON_IDS, type PersonId, aboutOf, beside, cellOf, dugOf, joins, roomsOf } from '../sim/people';
import { chip, loosePart, motes, shaft, Still } from './daub';
import type { View } from './lens';
import { type Item, model } from './models';
import { CLEAR, Lamps, fogged, sheet } from './painted';
import { Kit, ball, beam, box, course, lathe, limb, pane, pierced, staves, tube, hood } from './scenery';
import type { Site } from './sites';
import { rng } from './textures';

/* The two places where nobody fights. Overhead is a city hung from the roof of the cavern: one crooked street going up and down
   instead of along, and a lit door for everyone who lives there. The Warren is six rooms cut out of the lining of his own sack, seen
   from the side like a doll's house. Both are seen through the Lens, and stand still while people move about in them. */

export type PlaceId = 'city' | 'warren';
export interface Stand { id: PersonId; at: THREE.Vector3; turn: number }
/** A place with people in it. */
export interface Haunt extends Site {
  view: View;
  /** Arranges itself to suit the state, and says who stands where, in the world. */
  arrange(s: State): Stand[];
  /** Rooms that can be pressed, by the middle of their floor. */
  cells?: THREE.Vector3[];
}
type Raising = Generator<void, Haunt>;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ---- Overhead ---- */
/** Somebody else's end of the city: houses hung one under another, smaller as they go down, with a lamp at the very bottom. */
function hanging(seed: number, floors: number, c: string, roof: string, lit: number) {
  const r = rng(seed), k = new Kit(0, 0); let y = 0, w = 3.4 + r() * 1.2;
  for (let f = 0; f < floors; f++) {
    const h = 1.7 + r() * 0.8, x = (r() - 0.5) * 0.5; y -= h;
    k.add(f % 2 ? 'ashlar' : 'cloth', box(w, h, w * 0.8, x, y + h / 2, 0), { c }).add('wood', box(w + 0.5, 0.16, w * 0.8 + 0.5, x, y, 0), { c: roof }).add('wood', [-1, 1].map((q) => box(0.14, h, 0.12, x + q * (w / 2 - 0.1), y + h / 2, w * 0.4), ), { c: roof });
    for (let i = 0; i < 4; i++) if (r() < lit) k.add('wax', box(0.24, 0.42, 0.05, x + (-0.36 + i * 0.24) * w, y + h * (0.42 + r() * 0.2), w * 0.4 + 0.03), { burn: 'lamp', k: 0.9, c: r() < 0.16 ? '78d8c8' : 'ffb860' });
    w *= 0.8 + r() * 0.12;
  }
  k.add('roof', lathe([[0.02, -1.9], [w * 0.3, -0.9], [w * 0.62, 0]], 6).translate(0, y, 0), { c: roof }); return k.lantern(0, y - 1.9, 0, 1.1);
}
/** Doors: whose they are, where, and the colour of the wall round them. */
const DOORS: Record<PersonId, [number, number, string, string]> = {
  dray: [2.05, 0, '8a7458', '5a3c28'], marrow: [-1.85, 1, '7c7a56', '54402a'], tallow: [1.85, 1, 'a8885a', '5c4028'],
  latch: [-2.55, 2, '5e6a6c', '40342c'], peep: [0, 2, '7c6048', '4a3224'], hob: [2.55, 2, '54505e', '322a30'],
};
const UP = 3.75;
export function* overhead(): Raising {
  const group = new THREE.Group(); group.position.set(5, 0, 0); const at = group.position, r = rng(212), rr = (a: number, b: number) => a + r() * (b - a), s = new Still(), eye = V(0.6, 5.2, 25);
  const view: View = {
    eye: eye.clone().add(at), aim: V(0.2, 5.0, 0).add(at), fov: 38, at: [0.5, 0.88], room: [7.7, 14.2], wide: 27, pin: at.clone(), back: new THREE.Color('#164850'), fog: fogged('#19525c', 0.0125), lamps: [],
    focus: 25, near: 0.06, far: 0.16, blur: 0.3, air: 0.012, mist: new THREE.Color('#2a8088'), mistK: 0.28, exposure: 1.2, ...CLEAR,
  };
  group.add(new THREE.HemisphereLight('#5c9ca4', '#1a1210', 0.95)); const cold = new THREE.DirectionalLight('#6fd0dc', 1.5); cold.position.set(-12, 5, -8); group.add(cold, cold.target);
  const front = new THREE.DirectionalLight('#ffd8a8', 0.75); front.position.set(3, 6, 14); group.add(front, front.target);

  // the roof of the cavern, which is the ground here
  for (let i = 0; i < 46; i++) { const x = -15 + (i / 45) * 31 + rr(-0.4, 0.4); s.put(new Kit(0, 0).add('rock', chip(rr(1.2, 2.1), x, 13.1 + Math.abs(x) * -0.05 + rr(0, 2), rr(-3.5, 1), i * 7 + 3, rr(0.7, 1.1)), { c: i % 3 ? '5c5650' : '4c5452' }), { shadow: false }); yield; }
  for (let i = 0; i < 14; i++) { s.put(new Kit(0, 0).add('rock', chip(rr(2, 3.6), rr(-24, 26), rr(17, 21), rr(-22, -10), i * 5 + 1, 1.2), { c: '3a5254' }), { shadow: false }); yield; }

  // three floors, one under another, none of them quite square to the next
  const W = [6.3, 7.2, 8.1];
  for (let f = 0; f < 3; f++) {
    const y = f * UP, w = W[f], mine = PERSON_IDS.filter((id) => DOORS[id][1] === f).sort((a, b) => DOORS[a][0] - DOORS[b][0]), k = new Kit(0, 0), left = -w / 2 + 0.15;
    // each door has its own stretch of wall, put up by somebody with their own ideas
    let from = left; mine.forEach((id, i) => {
      const [x, , c, trim] = DOORS[id], to = i === mine.length - 1 ? w / 2 - 0.15 : (x + DOORS[mine[i + 1]][0]) / 2, mid = (from + to) / 2, wide = to - from, tall = UP - 0.3;
      k.add(id === 'latch' || id === 'dray' ? 'ashlar' : 'cloth', pierced(wide, tall, 0.3, [{ x: x - mid, w: 1.5, h: 1.45 }], mid, y, -1.2), { c }).add('wood', hood(1.5, 1.45, 0.16, 0.5, x, y, -1.15), { c: trim });
      k.add('wood', [box(0.2, tall, 0.2, from, y + tall / 2, -1.02), box(0.2, tall, 0.2, to, y + tall / 2, -1.02), box(wide, 0.2, 0.2, mid, y + tall - 0.05, -1.02)], { c: trim });
      // the light is on, and there is a room behind it
      k.add('wax', pane(1.5, 1.45, x, y, -2.3).scale(1, 1, 1), { burn: 'lamp', k: 0.42, c: 'f09a48' }).add('wood', [box(1.7, 0.1, 1.2, x, y - 0.02, -1.8), box(0.08, 2.6, 1.0, x - 0.8, y + 1.3, -1.8), box(0.08, 2.6, 1.0, x + 0.8, y + 1.3, -1.8)], { c: 'a06c40' });
      from = to;
    });
    if (f === 0) { k.add('cloth', pierced(2.4, UP - 0.3, 0.24, [{ x: 0, y: 1.1, w: 0.8, h: 0.6 }], -1.55, y, -1.0), { c: '9a8460' }).add('wood', hood(0.8, 0.6, 0.12, 0.4, -1.55, y + 1.1, -0.95), { c: '4c3626' }).add('wax', pane(0.8, 0.6, -1.55, y + 1.1, -1.25), { burn: 'lamp', k: 0.6, c: 'ffb050' }).add('wood', [box(0.06, 1.1, 0.06, -1.55, y + 1.6, -1.1), box(0.8, 0.06, 0.06, -1.55, y + 1.65, -1.1)], { c: '4c3626' }); }
    s.put(k); yield;
    // the ledge, one board at a time, on beams that stick out of the wall
    const deck = new Kit(0, 0), n = Math.round((w + 0.5) / 0.36); for (let i = 0; i < n; i++) deck.add('wood', box(0.33, 0.12, 2.7 + rr(-0.12, 0.2), -w / 2 - 0.1 + i * 0.36, y - 0.08 + rr(-0.012, 0.012), 0.1, rr(-0.02, 0.02)), { c: ['7a5638', '8f6a46', '80603e', '654630'][Math.floor(r() * 4)] });
    for (let x = -w / 2 + 0.3; x < w / 2; x += 1.5) deck.add('wood', [box(0.2, 0.24, 2.9, x, y - 0.26, 0), beam([x, y - 0.35, 1.1], [x, y - 1.2, -0.95], 0.13)], { c: '4c3626' });
    deck.add('wood', box(w + 0.7, 0.2, 0.1, 0, y - 0.16, 1.5), { c: '5a3e2a' }); s.put(deck); yield;
    // what holds it up
    const hung = new Kit(0, 0); for (const x of [-w / 2 - 0.12, w / 2 + 0.12]) hung.chain([x, y - 0.1, 1.2], [x * 1.05, y + UP + (f === 2 ? 3 : 0), 1.0], 0, 1.7).add('iron', new THREE.TorusGeometry(0.16, 0.05, 6, 12).translate(x, y - 0.02, 1.2), { c: '6a6870' });
    s.put(hung); yield;
  }
  // the underneath: it tapers to a point, as a thing does that was started at the top
  { const k = new Kit(0, 0).add('ashlar', course(5.4, 0.8, 2.2, 0, -0.75, -0.4), { c: '6c6258' }).add('ashlar', course(4.2, 0.7, 1.9, 0, -1.45, -0.5), { c: '5c564e' }).add('roof', lathe([[0.02, -5.0], [0.7, -3.4], [1.9, -1.75]], 7).translate(0, 0, -0.5), { c: '5e4030' }).lantern(0, -5.0, -0.5, 1.2);
    for (const x of [-1.5, -0.5, 0.5, 1.5]) k.add('wax', box(0.24, 0.3, 0.06, x, -0.9, 0.72), { burn: 'lamp', k: 0.8, c: 'ffb050' }); s.put(k); yield; }

  // ladders between the floors, because nobody has ever finished the stairs
  const climb = (x: number, y: number, lean: number) => { const k = new Kit(0, 0), a = (q: number): [number, number, number] => [x + q, y - 0.2, 1.42], b = (q: number): [number, number, number] => [x + q + lean, y + UP + 0.5, 1.3]; k.add('wood', [-0.24, 0.24].map((q) => beam(a(q), b(q), 0.09)), { c: 'a07848' }); for (let i = 1; i < 11; i++) { const q = i / 11, X = x + lean * q, Y = y - 0.2 + (UP + 0.7) * q; k.add('wood', beam([X - 0.27, Y, 1.42 - q * 0.12], [X + 0.27, Y, 1.42 - q * 0.12], 0.06), { c: 'b08a58' }); } s.put(k); };
  climb(-3.0, 0, -0.25); climb(3.35, UP, 0.2); yield;

  // what each of them leaves outside
  const set = (id: Item, x: number, y: number, z: number, o = {}) => s.put(model(id), { x, y, z, ...o });
  { const k = new Kit(0, 0); // Dray: a bag that has been hit for years, and some knitting on the line
    k.add('cloth', lathe([[0.02, 0], [0.24, 0.05], [0.28, 0.5], [0.24, 0.95], [0.06, 1.05]], 10).translate(3.15, 1.35, 0.6), { c: '8c6c48' }).chain([3.15, 2.4, 0.6], [3.15, 3.4, 0.6], 0, 0.8).add('cloth', [0.3, 0.65].map((y) => new THREE.TorusGeometry(0.27, 0.03, 5, 12).rotateX(1.571).translate(3.15, 1.4 + y, 0.6)), { c: 'c8a070' });
    s.put(k); set('barrel', -2.9, 0, -0.5, { s: 0.85 }); yield; }
  { const y = UP, k = new Kit(0, 0); // Marrow: a pot by the door, and what is going in it
    k.add('iron', lathe([[0.1, 0.12], [0.4, 0.2], [0.5, 0.5], [0.42, 0.75], [0.48, 0.82]], 14).translate(-3.05, y, 0.4), { c: '50505a' }).add('dirt', tube(0.42, 0.42, 0.04, -3.05, y + 0.72, 0.4, 14), { c: '8a9a48' }).add('wood', beam([-3.1, y + 0.5, 0.45], [-2.75, y + 1.35, 0.3], 0.06), { c: 'a07848' });
    for (let i = 0; i < 5; i++) k.add('cap', limb([[-0.75 + i * 0.16, y + 3.1, -0.9], [-0.75 + i * 0.16, y + 2.9, -0.86], [-0.68 + i * 0.16, y + 2.76, -0.9]], [0.06, 0.07, 0.04], 6, 3), { c: 'a86a48', hang: 0.1 });
    // Tallow: candles, on everything that would take one
    k.candles(3.05, y, 0.6, 9, 3, 0.28, 1.5).candles(0.75, y, 0.0, 6, 4, 0.2, 1.1).candles(3.2, y, -0.3, 5, 9, 0.16, 0.8); for (let i = 0; i < 7; i++) k.add('wax', lathe([[0.02, -0.5], [0.05, -0.46], [0.045, 0]], 6).translate(1.0 + i * 0.27, y + 3.1 - Math.sin((i / 6) * 3.14) * 0.12, -0.85), { c: 'e8d0a0', hang: 0.12 });
    s.put(k); yield; }
  { const y = 2 * UP, k = new Kit(0, 0); // Latch: everything he has ever opened
    for (let i = 0; i < 6; i++) { const x = -3.75 + i * 0.19, l = 0.2 + (i % 3) * 0.12; k.add('iron', [new THREE.TorusGeometry(0.075, 0.022, 5, 10).translate(x, y + 2.75 - l, -0.9), box(0.035, 0.32, 0.03, x, y + 2.52 - l, -0.9), box(0.1, 0.045, 0.03, x + 0.05, y + 2.4 - l, -0.9)], { c: 'd8a850', hang: 0.1 }); }
    k.add('iron', [box(0.6, 0.5, 0.42, -3.6, y + 0.25, 0.3), new THREE.TorusGeometry(0.2, 0.05, 6, 12, 3.14).translate(-3.6, y + 0.5, 0.5)], { c: '70747c' }).add('iron', ball(0.06, -3.6, y + 0.25, 0.53), { c: 'e0a848' });
    // Peep: a ticket on everything, the railing included
    k.add('wood', box(1.1, 0.7, 0.4, -1.12, y + 0.35, 0.1), { c: '7a5438' }).add('wood', box(1.25, 0.08, 0.55, -1.12, y + 0.74, 0.1), { c: 'a87848' }); k.add('iron', [lathe([[0.02, 0], [0.16, 0.02], [0.03, 0.08], [0.03, 0.42]], 8).translate(-1.3, y + 0.78, 0.1), box(0.6, 0.03, 0.03, -1.3, y + 1.2, 0.1)], { c: 'e0a848' }); for (const x of [-1.6, -1.0]) k.add('iron', lathe([[0.02, 0], [0.12, 0.05]], 8).translate(x, y + 0.95, 0.1), { c: 'e0a848' }); k.skull(-0.8, y + 0.78, 0.12, -0.3, 1.1);
    // Widow Hob: black cloth over the door, and the good lamp
    for (const q of [-1, 1]) k.add('cloth', limb([[2.55, y + 3.25, -0.86], [2.55 + q * 0.45, y + 3.0, -0.8], [2.55 + q * 0.85, y + 3.2, -0.86], [2.55 + q * 0.92, y + 2.2, -0.86]], [0.07, 0.12, 0.1, 0.05], 7, 4), { c: '2e2834' });
    k.lantern(3.75, y + 2.9, 0.3, 0.8, 'lamp', 0); set('grave0', 3.85, y, -0.4, { s: 0.62, turn: -0.2 }); s.put(k); yield; }

  // the rest of it, going away into the dark. Paler the further off it is
  for (const [x, y, z, q, f, c, w, l] of [[-7.6, 13.5, -7, 1.05, 4, '6c6a5c', '4c3c30', 0.7], [8.6, 14, -9, 1.2, 4, '666456', '4c3c30', 0.7], [-13, 15, -16, 1.5, 5, '4c6462', '3c4844', 0.6], [3.6, 17, -27, 1.6, 6, '446462', '385450', 0.6], [14.5, 16, -19, 1.7, 5, '4a6462', '3a4a48', 0.6], [-5.6, 18, -31, 1.9, 6, '426664', '365654', 0.6], [-20, 19, -30, 2.2, 5, '406664', '365654', 0.5], [22, 19, -32, 2.2, 5, '406664', '365654', 0.5], [9.8, 20, -42, 2.4, 6, '3e6a6a', '386260', 0.6], [-14, 22, -48, 2.8, 6, '3e6c6c', '386462', 0.55], [-1, 23, -52, 2.9, 6, '3e6c6c', '386462', 0.5]] as const) { s.put(hanging(Math.round(x * 7 + z), f, c, w, l), { x, y, z, s: q, turn: x * 0.05, shadow: false }); yield; }
  // bridges, for people with better ankles
  const span = (a: [number, number, number], b: [number, number, number], sag: number, c: string) => { const k = new Kit(0, 0), n = 22, p = (q: number, up = 0): [number, number, number] => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q - 4 * sag * q * (1 - q) + up, a[2] + (b[2] - a[2]) * q]; for (let i = 0; i < n; i++) { const [x, y, z] = p((i + 0.5) / n); k.add('wood', box(Math.abs(b[0] - a[0]) / n * 0.8, 0.08, 0.7, x, y, z), { c }); if (i % 3 === 0) k.add('wood', beam(p((i + 0.5) / n), p((i + 0.5) / n, 0.75), 0.05), { c }); } k.add('cloth', limb([p(0, 0.75), p(0.25, 0.75), p(0.5, 0.75), p(0.75, 0.75), p(1, 0.75)], [0.035, 0.035], 5, 5), { c: 'a08458' }); s.put(k, { shadow: false }); };
  span([3.7, UP * 2 - 0.05, -0.6], [8.0, 9.6, -7], 0.8, '7a5a3c'); span([-3.4, UP - 0.05, -0.6], [-7.2, 7.2, -6.4], 0.7, '7a5a3c'); yield;
  for (const [x, y, z, l] of [[-5.4, 13, -1.6, 5.5], [5.6, 13, -2.2, 3.6], [-9.6, 13.5, -3, 8], [11, 13, -3, 7]] as const) { s.put(new Kit(0, 0).chain([x, y, z], [x, y - l, z], 0, 2.6).lantern(x, y - l, z, 1.5), { shadow: false }); yield; }
  group.add(yield* s.done(eye, undefined, [-17, 17, 18])); yield;

  const lamps = new Lamps(group).key('#ffb060', 70, 30, V(2.5, 9, 12), V(0, 4, 0), 0.62, 0).put('#ffa24a', 14, 7, -2.7, 2.8, 1.6, 0.35).put('#ffa24a', 13, 7, 2.6, UP + 2.6, 1.5, 0.35).put('#ffa24a', 12, 7, -2.0, UP * 2 + 2.7, 1.5, 0.3).put('#ffa24a', 10, 7, 3.6, UP * 2 + 2.5, 1.2, 0.3).put('#ffa850', 16, 9, -5.4, 7, -1.4, 0.5).put('#ffa850', 16, 9, 5.6, 9, -2, 0.5).put('#ff9c50', 18, 7, 1.4, 1.6, 2.4);
  view.lamps = lamps.air;
  const swing = [[-2.7, 3.3, 1.35], [2.6, UP + 3.15, 1.35], [-2.0, UP * 2 + 3.2, 1.35]].map(([x, y, z]) => { const l = loosePart(new Kit(0, 0).lantern(0, 0, 0, 0.8), false); l.position.set(x, y, z); group.add(l); return l; });
  group.add(shaft('#4fb8bc', 0.2, [9, 18, -30], [-2, -8, -20], 2, 5), motes(40, [-7, 7, -3, 12, -4, 3], '#ffb868', 2.4, r), motes(40, [-16, 16, -6, 14, -30, -8], '#90e8e0', 1.8, r));
  const stands: Stand[] = [], mine = V(-0.75, 0, 0.55).add(at);
  return {
    group, region: null, plot: { x: 5, r: 1e4, back: -1e4, alone: true }, spot: mine, turn: 0.35, shot: [0, 0, 1], look: V(0, 0, 0), clear: 0, lights: [], view,
    update(t) { lamps.flicker(t); swing.forEach((l, i) => { l.rotation.z = Math.sin(t * 0.8 + i * 1.9) * 0.05; }); },
    arrange(st) {
      stands.length = 0; for (const id of aboutOf(st)) { const [x, f] = DOORS[id]; stands.push(st.rider === id ? { id, at: V(-2.15, 0, 0.35).add(at), turn: 0.45 } : { id, at: V(x, f * UP, 0.15).add(at), turn: x > 0.5 ? -0.32 : x < -0.5 ? 0.32 : 0.1 }); }
      return stands;
    },
  };
}
void BOSS_EVERY; void staves;

/* ---- The Warren ---- */
const CW = 3.75, CH = 4.05, cellX = (c: number) => (c % 2 ? CW / 2 : -CW / 2), cellY = (c: number) => (2 - (c >> 1)) * CH;
/** What each of them brings. Positions are from the middle of the floor; the room is three wide, three high and two and a half deep. */
const FURNISH: Record<PersonId, (k: Kit) => void> = {
  // sawdust, a rope, and one good stool
  dray(k) {
    for (const x of [-1.4, 1.4]) k.add('wood', staves(0.07, 0.08, 1.3, x, 0.65, -0.75, 8), { c: 'b89060' }).add('iron', ball(0.1, x, 1.34, -0.75), { c: 'e0a848' });
    for (const y of [0.5, 0.85, 1.2]) k.add('cloth', limb([[-1.4, y, -0.75], [0, y - 0.05, -0.8], [1.4, y, -0.75]], [0.035, 0.035], 6, 6), { c: 'e8d8b0' });
    k.add('cloth', lathe([[0.02, 0], [0.24, 0.05], [0.29, 0.5], [0.24, 0.95], [0.06, 1.05]], 10).translate(-1.0, 1.2, 0.0), { c: 'a07848' }).chain([-1.0, 2.25, 0], [-1.0, 3.0, 0], 0, 0.8);
    k.add('wood', [tube(0.28, 0.26, 0.08, 1.15, 0.5, 0.35, 12), ...[0, 1, 2].map((i) => beam([1.15 + Math.cos(i * 2.1) * 0.2, 0.5, 0.35 + Math.sin(i * 2.1) * 0.2], [1.15 + Math.cos(i * 2.1) * 0.28, 0, 0.35 + Math.sin(i * 2.1) * 0.28], 0.05))], { c: '9a6a40' }).add('cloth', [ball(0.15, 1.1, 0.66, 0.35, 1, 0.9, 1, 8), ball(0.11, 1.32, 0.62, 0.42, 1, 0.9, 1, 8)], { c: '4c8a80' });
  },
  tallow(k) {
    k.add('iron', [lathe([[0.4, 0.35], [0.52, 0.5], [0.52, 0.9], [0.3, 1.25], [0.1, 1.35], [0.1, 1.6]], 16).translate(-0.95, 0, -0.55)], { c: 'd88848' }).add('iron', limb([[-0.95, 1.55, -0.55], [-0.5, 1.85, -0.55], [-0.1, 1.5, -0.6], [0.0, 0.9, -0.6]], [0.07, 0.05], 8, 6), { c: 'd88848' }).add('iron', limb(Array.from({ length: 14 }, (_, i) => [0.05 + Math.cos(i * 1.1) * 0.2, 0.95 - i * 0.055, -0.6 + Math.sin(i * 1.1) * 0.2] as const), [0.04, 0.04], 6, 3), { c: 'e8a860' });
    k.add('dirt', box(0.6, 0.12, 0.5, -0.95, 0.1, -0.55), { burn: 'flame', k: 1, c: 'ff8838' }).add('ashlar', [box(0.2, 0.36, 0.7, -1.4, 0.18, -0.55), box(0.2, 0.36, 0.7, -0.5, 0.18, -0.55)], { c: '7a6a60' });
    k.candles(1.2, 0, -0.5, 10, 7, 0.28, 1.6).candles(1.3, 0, 0.45, 6, 8, 0.2, 0.9); for (let i = 0; i < 8; i++) k.add('wax', lathe([[0.02, -0.5], [0.05, -0.46], [0.045, 0]], 6).translate(-0.4 + i * 0.22, 2.75, -0.9), { c: 'f0dcb0', hang: 0.1 });
  },
  marrow(k) {
    k.add('iron', lathe([[0.1, 0.4], [0.5, 0.48], [0.64, 0.8], [0.52, 1.15], [0.6, 1.22]], 16).translate(-0.85, 0, -0.35), { c: '54545e' }).add('dirt', tube(0.53, 0.53, 0.05, -0.85, 1.12, -0.35, 16), { c: 'a0b050' }).add('dirt', [[-1.0, -0.2], [-0.7, -0.45], [-0.75, -0.15]].map(([x, z]) => ball(0.08, x, 1.15, z)), { c: 'd8d0a0' }).add('dirt', box(0.8, 0.12, 0.6, -0.85, 0.08, -0.35), { burn: 'flame', k: 1.1, c: 'ff8838' }).add('wood', beam([-0.7, 0.9, -0.3], [-0.35, 1.9, -0.45], 0.07), { c: 'c09058' });
    k.add('iron', [lathe([[0.3, 0], [0.24, 0.1], [0.18, 0.35], [0.05, 0.45]], 12).translate(1.15, 2.25, -0.4), ball(0.07, 1.15, 2.22, -0.4)], { c: 'e8b048', hang: 0.1 }); k.add('wood', box(1.5, 0.08, 0.35, 0.75, 1.75, -1.1), { c: '8a6040' }); for (let i = 0; i < 5; i++) k.add('wax', lathe([[0.09, 0], [0.12, 0.05], [0.12, 0.22], [0.06, 0.3]], 9).translate(0.2 + i * 0.27, 1.79, -1.08), { c: ['58a088', 'd87840', 'c8b050', 'a06898', '70a8c0'][i] });
  },
  latch(k) {
    k.add('wood', [box(1.7, 0.1, 0.65, -0.65, 0.88, -0.7), box(0.12, 0.88, 0.5, -1.35, 0.44, -0.7), box(0.12, 0.88, 0.5, 0.1, 0.44, -0.7)], { c: '9a6a44' }).add('iron', [box(0.3, 0.26, 0.2, -1.1, 1.06, -0.55), box(0.12, 0.3, 0.1, -0.88, 1.08, -0.55)], { c: '70747c' }).add('iron', [new THREE.TorusGeometry(0.13, 0.035, 6, 12, 3.14).translate(-0.3, 1.18, -0.6), box(0.36, 0.28, 0.16, -0.3, 1.06, -0.6)], { c: 'e0a848' });
    k.add('wood', box(2.0, 1.0, 0.06, -0.3, 2.1, -1.15), { c: '6a4a34' }); for (let i = 0; i < 9; i++) { const x = -1.15 + i * 0.21, y = 2.4 - (i % 2) * 0.18; k.add('iron', [new THREE.TorusGeometry(0.07, 0.022, 5, 10).translate(x, y, -1.08), box(0.035, 0.3, 0.03, x, y - 0.22, -1.08), box(0.09, 0.045, 0.03, x + 0.05, y - 0.34, -1.08)], { c: i % 3 ? 'd8a850' : 'a8b0b8' }); }
    k.add('iron', [new THREE.TorusGeometry(0.34, 0.05, 6, 16, 3.14).rotateX(-1.3).translate(1.2, 0.08, 0.3), ...[0, 1, 2, 3, 4].map((i) => new THREE.ConeGeometry(0.045, 0.16, 4).translate(1.2 + Math.cos(0.3 + i * 0.63) * 0.34, 0.14, 0.3 - Math.sin(0.3 + i * 0.63) * 0.3))], { c: '8a8e96' });
  },
  peep(k) {
    k.add('wood', [box(1.5, 0.95, 0.45, -0.7, 0.48, -0.35), box(1.65, 0.1, 0.6, -0.7, 1.0, -0.35)], { c: '8a5c3c' }).add('iron', [lathe([[0.02, 0], [0.2, 0.02], [0.04, 0.1], [0.03, 0.55]], 10).translate(-0.7, 1.05, -0.35), box(0.8, 0.04, 0.04, -0.7, 1.6, -0.35), ...[-1.07, -0.33].map((x) => lathe([[0.02, 0], [0.16, 0.06]], 10).translate(x, 1.28, -0.35)), ...[-1.07, -0.33].map((x) => box(0.015, 0.3, 0.015, x, 1.45, -0.35))], { c: 'e8b048' });
    for (const y of [1.6, 2.35]) k.add('wood', box(2.6, 0.08, 0.35, 0, y, -1.1), { c: '6a4a34' }); k.skull(0.5, 1.64, -1.05, -0.2, 1.2); k.add('iron', lathe([[0.02, 0], [0.12, 0.02], [0.05, 0.1], [0.14, 0.26], [0.16, 0.4]], 10).translate(1.0, 1.64, -1.05), { c: 'e8b048' }).add('wax', lathe([[0.1, 0], [0.15, 0.08], [0.13, 0.28], [0.05, 0.34]], 9).translate(-0.4, 2.39, -1.05), { c: '58a088' }).add('books', box(0.5, 0.34, 0.24, 0.3, 2.56, -1.05), { c: 'e0d0c0' }).add('wood', box(0.36, 0.42, 0.28, -0.95, 2.6, -1.05), { c: 'a87848' });
    for (const [x, y, z] of [[-1.2, 0.8, -0.1], [-0.3, 0.76, -0.1], [0.5, 1.5, -0.88], [1.0, 1.5, -0.88], [-0.4, 2.25, -0.88], [0.3, 2.25, -0.88]]) k.add('wax', box(0.17, 0.11, 0.02, x, y, z, 0, 0.2), { c: 'f8f0d8' });
  },
  hob(k) {
    k.add('ashlar', [course(0.32, 1.35, 0.6, -1.35, 0.68, -0.8), course(0.32, 1.35, 0.6, -0.15, 0.68, -0.8), course(1.75, 0.22, 0.75, -0.75, 1.42, -0.8), course(1.2, 1.5, 0.5, -0.75, 2.25, -0.9)], { c: '7a7280' }).add('dirt', box(0.85, 0.9, 0.1, -0.75, 0.5, -1.0), { c: '2a2024' }).add('dirt', [ball(0.2, -0.95, 0.15, -0.7, 1, 0.7, 1, 7), ball(0.24, -0.62, 0.16, -0.75, 1, 0.8, 1, 7), new THREE.ConeGeometry(0.2, 0.6, 6).translate(-0.78, 0.5, -0.75)], { burn: 'flame', k: 1.2, c: 'ff9040' });
    k.candles(-1.25, 1.53, -0.7, 3, 5, 0.08, 0.7); k.add('wax', [-0.95, -0.7, -0.45, -0.2].map((x) => box(0.17, 0.24, 0.04, x, 1.66, -0.65)), { c: '4a4250' }).add('iron', [-0.95, -0.7, -0.45, -0.2].map((x) => ball(0.055, x, 1.67, -0.62, 1, 1.3, 0.4, 6)), { c: 'd8c8a0' });
    k.add('cloth', [box(0.75, 0.4, 0.7, 1.1, 0.35, -0.65), box(0.75, 0.95, 0.18, 1.1, 0.8, -1.0), box(0.15, 0.32, 0.7, 0.72, 0.62, -0.65), box(0.15, 0.32, 0.7, 1.48, 0.62, -0.65)], { c: '4a3a54' });
  },
};
export function* warren(): Raising {
  const group = new THREE.Group(); group.position.set(5, 0, 0); const at = group.position, r = rng(77), rr = (a: number, b: number) => a + r() * (b - a), s = new Still(), eye = V(0.3, 5.8, 24);
  const view: View = {
    eye: eye.clone().add(at), aim: V(0, 5.8, 0).add(at), fov: 36, at: [0.5, 0.92], room: [8.4, 13.6], wide: 27, pin: at.clone(), back: new THREE.Color('#1c3436'), fog: fogged('#17383c', 0.012), lamps: [],
    focus: 24, near: 0.06, far: 0.2, blur: 0.25, air: 0.008, mist: new THREE.Color('#2a8088'), mistK: 0.35, exposure: 1.2, ...CLEAR,
  };
  group.add(new THREE.HemisphereLight('#8cb0a8', '#3a2418', 1.15)); const front = new THREE.DirectionalLight('#ffd0a0', 1.5); front.position.set(-3, 7, 14); group.add(front, front.target);

  // the front of it: one thickness of lining, with a hole cut for every room that could be
  const X0 = -CW - 0.35, X1 = CW + 0.35, Y0 = -0.55, Y1 = 3 * CH + 0.35, round = (p: THREE.Path, x: number, y: number, w: number, h: number, q: number) => { p.moveTo(x + q, y); p.lineTo(x + w - q, y); p.quadraticCurveTo(x + w, y, x + w, y + q); p.lineTo(x + w, y + h - q); p.quadraticCurveTo(x + w, y + h, x + w - q, y + h); p.lineTo(x + q, y + h); p.quadraticCurveTo(x, y + h, x, y + h - q); p.lineTo(x, y + q); p.quadraticCurveTo(x, y, x + q, y); };
  { const o = new THREE.Shape(); round(o, X0, Y0, X1 - X0, Y1 - Y0, 0.9); for (let c = 0; c < CELLS; c++) { const h = new THREE.Path(); round(h, cellX(c) - 1.6, cellY(c), 3.2, 3.6, 0.55); o.holes.push(h); }
    s.put(new Kit(0, 0).add('cloth', new THREE.ExtrudeGeometry(o, { depth: 0.45, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 1, curveSegments: 5 }).translate(0, 0, 0.75), { c: 'b88a58' })); yield; }
  // hemmed all the way round, by hand, and round every hole
  const hem = (x: number, y: number, w: number, h: number, q: number, n: number, c: string) => { const p = new THREE.Path(); round(p, x, y, w, h, q); const k = new Kit(0, 0); for (let i = 0; i < n; i++) { const a = p.getPointAt((i + 0.2) / n), b = p.getPointAt((i + 0.72) / n); k.add('cloth', beam([a.x, a.y, 1.3], [b.x, b.y, 1.3], 0.06), { c }); } s.put(k); };
  hem(X0 + 0.16, Y0 + 0.16, X1 - X0 - 0.32, Y1 - Y0 - 0.32, 0.8, 74, 'ecd8a8'); for (let c = 0; c < CELLS; c++) { hem(cellX(c) - 1.7, cellY(c) - 0.1, 3.4, 3.8, 0.6, 34, c === NEST ? 'f0b848' : 'd8c090'); yield; }
  // the rooms: floor, walls and a back, all of them more or less cloth
  for (let c = 0; c < CELLS; c++) {
    const x = cellX(c), y = cellY(c), k = new Kit(0, 0), tone = ['8a6448', '7c6a50', '9a6c44', '74684e', '84604a', '8a6a4c'][c];
    k.add('cloth', sheet(24, 10, 3.6, 3.9, (u, v) => [x - 1.75 + u * 3.5, y - 0.05 + v * 3.9, -1.5 + Math.sin(u * 19 + c) * 0.06 + Math.sin(u * 7 + v * 3) * 0.07]), { c: tone }).add('cloth', [box(0.2, 3.9, 2.4, x - 1.76, y + 1.9, -0.35), box(0.2, 3.9, 2.4, x + 1.76, y + 1.9, -0.35), box(3.6, 0.2, 2.4, x, y + 3.82, -0.35)], { c: '6e4e36' });
    for (let i = 0; i < 9; i++) k.add('wood', box(0.38, 0.1, 2.3, x - 1.56 + i * 0.39, y - 0.05 + rr(-0.01, 0.01), -0.35), { c: ['8a6040', '9a7048', '7a5438'][Math.floor(r() * 3)] });
    k.add('bark', limb([[x - 1.6, y, -1.35], [x - 1.5, y + 2.8, -1.35], [x, y + 3.65, -1.35], [x + 1.5, y + 2.8, -1.35], [x + 1.6, y, -1.35]], [0.1, 0.1], 7, 5), { c: '5c3c28' }); s.put(k); yield;
  }
  // his own nest: a bed of money, a blanket and somewhere to put the lamp
  { const x = cellX(NEST), y = cellY(NEST), k = new Kit(0, 0).add('coin', sheet(24, 10, 4, 2, (u, v) => { const a = u * Math.PI, q = (v * Math.PI) / 2, n = 1 + Math.sin(u * 17) * 0.05; return [x - 0.2 - Math.cos(a) * Math.cos(q) * 1.4 * n, y + Math.sin(q) * 0.75 * n, -1.1 + Math.sin(a) * Math.cos(q) * 0.75 * n]; }), { c: 'f0c058' });
    for (let i = 0; i < 70; i++) { const a = r() * Math.PI, q = r() * 1.4; k.add('coin', tube(0.09, 0.09, 0.03, 0, 0, 0, 9).rotateX(rr(-0.8, 1.2)).rotateZ(rr(-0.6, 0.6)).translate(x - 0.2 - Math.cos(a) * Math.cos(q) * 1.4, y + Math.sin(q) * 0.75 + 0.03, -1.1 + Math.sin(a) * Math.cos(q) * 0.75), { c: ['ffd880', 'ffc458', 'd8a040'][i % 3] }); }
    k.add('cloth', sheet(12, 8, 1.6, 1.1, (u, v) => [x - 0.9 + u * 1.5, y + 0.8 - Math.abs(u - 0.45) * 0.5 - v * 0.42 + Math.sin(u * 12) * 0.03, -0.9 + v * 0.75]), { c: '8a2e26' }).candles(x + 1.35, y, -0.7, 4, 2, 0.14, 0.9); s.put(k); yield; }

  // the rest of the sack goes on for some way behind and below
  s.put(new Kit(0, 0).add('cloth', sheet(90, 24, 40, 24, (u, v) => { const x = -20 + u * 40, y = -7 + v * 25; return [x, y, -6 - Math.cos(x * 0.09) * 3 + Math.sin(x * 1.3 + Math.sin(y * 0.4)) * 0.45 + Math.sin(x * 3.1 + y * 0.3) * 0.16]; }), { c: '7c5a3e' }), { shadow: false }); yield;
  for (const x of [-15, -9.6, 9.4, 14.8]) { s.put(new Kit(0, 0).add('bark', limb([[x, -7, -5.6], [x * 1.05, 2, -5.0], [x * 1.0, 9, -5.2], [x * 0.9, 17, -6]], [0.3, 0.26], 9, 5), { c: '50362a' }), { shadow: false }); yield; }
  const dune = (x: number, y: number, z: number, w: number, h: number, q: number) => { const k = new Kit(0, 0).add('coin', sheet(30, 14, w * 2.4, w * 1.2, (u, v) => { const a = u * Math.PI, b = (v * Math.PI) / 2, n = 1 + Math.sin(u * 17 + q) * 0.05 + Math.sin(v * 9 + q * 2 + u * 6) * 0.05; return [x - Math.cos(a) * Math.cos(b) * w * n, y + Math.sin(b) ** 1.25 * h * n, z + Math.sin(a) * Math.cos(b) * w * 0.6 * n]; }), { c: 'e8b850' }); for (let i = 0; i < 80; i++) { const a = r() * Math.PI, b = r() * 1.5; k.add('coin', tube(0.16, 0.16, 0.05, 0, 0, 0, 9).rotateX(rr(-0.9, 1.4)).rotateZ(rr(-0.7, 0.7)).translate(x - Math.cos(a) * Math.cos(b) * w, y + Math.sin(b) ** 1.25 * h + 0.03, z + Math.sin(a) * Math.cos(b) * w * 0.6), { c: ['ffd880', 'ffc458', 'd8a040'][i % 3] }); } s.put(k, { shadow: false }); };
  for (const [x, y, z, w, h, q] of [[-8.5, -3, -1.5, 4.2, 3.6, 1], [8.8, -3, -2, 4.6, 4.4, 2], [0, -4.2, 0.4, 6.5, 2.9, 3], [-14, -3, -3, 4, 5, 4], [14.5, -3, -3, 4, 5.4, 5]] as const) { dune(x, y, z, w, h, q); yield; }
  for (const [x, y, z, h, tilt] of [[-7.4, -0.5, -2, 4.2, 0.18], [7.8, 0.6, -2.6, 5, -0.2], [12, 1, -3.4, 4, 0.12]]) s.put(new Kit(0, 0).add('iron', [box(0.36, h, 0.07, 0, h / 2, 0), box(0.12, h, 0.1, 0, h / 2, 0)], { c: '7c868c' }).add('iron', [box(1.4, 0.18, 0.2, 0, h, 0), ball(0.2, 0, h + 1.1, 0)], { c: 'd8a048' }).add('cloth', tube(0.1, 0.11, 0.9, 0, h + 0.5, 0), { c: '6a2c28' }), { x, y, z, tilt, shadow: false });
  group.add(yield* s.done(eye, undefined, [-17, 17, 16])); yield;

  // what changes: whose things are where, what is still sewn up, and which rooms have a light on between them
  const sewn = new Map<number, THREE.Object3D>(), glow: THREE.PointLight[] = [], lamp: THREE.Mesh[] = [], cells: THREE.Vector3[] = [];
  for (let c = 0; c < CELLS; c++) {
    const x = cellX(c), y = cellY(c); cells.push(V(x, y, 0.2).add(at));
    if (c !== NEST) { const k = new Kit(0, 0).add('cloth', sheet(10, 10, 3.4, 3.4, (u, v) => [-1.68 + u * 3.36, -0.05 + v * 3.72, 0.74 + Math.sin(u * 8 + c) * 0.05 + Math.sin(v * 6 + u * 4) * 0.04]), { c: ['b48658', 'a08a5c'][c % 2] }); for (let i = 0; i < 7; i++) { const w = -1.15 + i * 0.38, h = 1.95 + Math.sin(i * 1.3) * 0.12; k.add('cloth', [beam([w - 0.14, h - 0.2, 0.86], [w + 0.14, h + 0.2, 0.86], 0.06), beam([w + 0.14, h - 0.2, 0.88], [w - 0.14, h + 0.2, 0.88], 0.06)], { c: 'ecd8a8' }); } const m = loosePart(k, false); m.position.set(x, y, 0); group.add(m); sewn.set(c, m); }
    const l = new THREE.PointLight('#ffa850', 0, 5.2, 1.6); l.position.set(x + (c % 2 ? 0.7 : -0.7), y + 2.2, 0.55); group.add(l); glow.push(l);
    const q = loosePart(new Kit(0, 0).lantern(0, 0, 0, 0.72), false); q.position.set(l.position.x, y + 3.55, 0.35); group.add(q); lamp.push(q);
    view.lamps.push({ p: l.position.clone().add(at), c: new THREE.Color('#ffa850'), k: 0 }); yield;
  }
  const own = {} as Record<PersonId, THREE.Mesh>; for (const id of PERSON_IDS) { const k = new Kit(0, 0); FURNISH[id](k); const m = own[id] = loosePart(k); m.visible = false; group.add(m); yield; }
  const links: { a: number; b: number; m: THREE.Mesh }[] = []; for (let a = 0; a < CELLS; a++) for (let b = a + 1; b < CELLS; b++) if (beside(a, b)) { const m = loosePart(new Kit(0, 0).add('iron', [new THREE.TorusGeometry(0.27, 0.07, 7, 18), ...[0, 1, 2, 3, 4, 5].map((i) => ball(0.05, Math.cos(i * 1.047) * 0.27, Math.sin(i * 1.047) * 0.27, 0.07))], { c: 'f0b848' }).add('wax', tube(0.21, 0.21, 0.08, 0, 0, 0, 16).rotateX(1.571), { burn: 'lamp', k: 1.1, c: 'ffc868' }), false); const high = a >> 1 === b >> 1 ? 1.5 : CH - 0.24; m.position.set((cellX(a) + cellX(b)) / 2, a >> 1 === b >> 1 ? cellY(a) + high : cellY(b) + high, 1.42); m.visible = false; group.add(m); links.push({ a, b, m }); }
  group.add(motes(50, [-8, 8, -1, 11, -2, 3], '#ffb868', 2, r));
  const lit = Array(CELLS).fill(0) as number[], stands: Stand[] = [], nest = V(cellX(NEST) - 0.75, cellY(NEST), 0.25).add(at);
  return {
    group, region: null, plot: { x: 5, r: 1e4, back: -1e4, alone: true }, spot: nest, turn: 0.3, shot: [0, 0, 1], look: V(0, 0, 0), clear: 0, lights: [], view, cells,
    update(t) { for (let c = 0; c < CELLS; c++) { const q = lit[c] * (1 + Math.sin(t * 11 + c * 3) * 0.03 + Math.sin(t * 4.3 + c * 5) * 0.03); glow[c].intensity = 15 * q; view.lamps[c].k = 0.22 * q; } for (const [i, { m }] of links.entries()) m.scale.setScalar(1 + Math.sin(t * 2.2 + i) * 0.05); },
    arrange(st) {
      stands.length = 0; const dug = dugOf(st), rooms = roomsOf(st), on = joins(st);
      for (let c = 0; c < CELLS; c++) {
        const who = rooms[c], home = who && who !== st.rider; lit[c] = c === NEST ? 1 : home ? 1 : who ? 0.28 : dug.includes(c) ? 0.2 : 0; lamp[c].visible = c === NEST || dug.includes(c); const m = sewn.get(c); if (m) m.visible = !dug.includes(c);
        if (home) stands.push({ id: who, at: V(cellX(c) + 0.45, cellY(c), 0.15).add(at), turn: c % 2 ? -0.25 : 0.2 });
      }
      for (const id of PERSON_IDS) { const c = cellOf(st, id); own[id].visible = c >= 0; if (c >= 0) own[id].position.set(cellX(c), cellY(c), 0); }
      if (st.rider) stands.push({ id: st.rider, at: V(cellX(NEST) + 0.72, cellY(NEST), 0.05).add(at), turn: -0.2 });
      for (const l of links) l.m.visible = on.some((j) => j.cells[0] === l.a && j.cells[1] === l.b);
      return stands;
    },
  };
}
