import * as THREE from 'three';
import { daub, fern, chip, loosePart, motes, poured, shaft, Still, Water } from './daub';
import type { Burning, View } from './lens';
import { type Item, model } from './models';
import { Kit, ball, beam, box, course, limb, staves, tube } from './scenery';
import type { Site } from './sites';
import { rng } from './textures';

/* The two places he works that are seen through the Lens. Each is a room of its own with its own lamps, and says one
   thing: fishing is one warm hole in the dark, digging is a coin far too big for anybody. Positions are in the room's own
   space; `at` is where that stands in the world. */

/** A room is put up a rock or two at a time, with a pause after each, so that it can be done while he is busy elsewhere. */
export type Building = Generator<void, Site>;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SWAY = (t: number, n: number) => 1 + Math.sin(t * 11 + n * 3) * 0.035 + Math.sin(t * 4.3 + n * 5) * 0.03;

/** The lamps of a room: light on things, and light in the air round them. They flicker together. */
class Lamps {
  readonly air: Burning[] = []; private all: { l: THREE.Light; k: number; n: number; a?: Burning }[] = [];
  constructor(private group: THREE.Group) {}
  /** air: how thick the haze looks round it. Left out, the light has no visible source. */
  put(c: string, k: number, reach: number, x: number, y: number, z: number, air = 0, fall = 1.8) {
    const l = new THREE.PointLight(c, k, reach, fall); l.position.set(x, y, z); this.add(l, air); return this;
  }
  /** The one that throws his shadow. */
  key(c: string, k: number, reach: number, from: THREE.Vector3, to: THREE.Vector3, wide: number, air: number) {
    const l = new THREE.SpotLight(c, k, reach, wide, 0.7, 1.8); l.position.copy(from); l.target.position.copy(to); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.003; l.shadow.normalBias = 0.04; l.shadow.camera.near = 0.3; this.group.add(l.target); this.add(l, air); return this;
  }
  private add(l: THREE.Light, air: number) { this.group.add(l); const a = air ? { p: l.position.clone().add(this.group.position), c: new THREE.Color(l.color), k: air } : undefined; if (a) this.air.push(a); this.all.push({ l, k: l.intensity, n: this.all.length, a }); if (a) (a as Burning & { full: number }).full = air; }
  private drawn = -1;
  flicker(t: number) {
    // his shadow is redrawn as often as he is, not as often as the screen
    const now = Math.floor(t * 20), fresh = now !== this.drawn; this.drawn = now; for (const { l } of this.all) if (l instanceof THREE.SpotLight) { l.shadow.autoUpdate = false; if (fresh) l.shadow.needsUpdate = true; }
    for (const { l, k, n, a } of this.all) { const q = a ? SWAY(t, n) : 1; l.intensity = k * q; if (a) a.k = (a as Burning & { full: number }).full * q; } }
}
const fogged = (c: string, d: number) => new THREE.FogExp2(c, d);

/** One warm hole in the dark, over black water. */
export function* quay(): Building {
  const group = new THREE.Group(); group.position.set(5.75, 0, 0); const at = group.position, r = rng(31), rr = (a: number, b: number) => a + r() * (b - a), s = new Still(), eye = V(1.7, 2.7, 17), POOL = -0.5;
  const view: View = {
    eye: eye.clone().add(at), aim: V(0.3, 2.35, 0).add(at), fov: 34, at: [0.36, 0.83], room: [5, 6.6], back: new THREE.Color('#0f343c'), fog: fogged('#0f343c', 0.03), lamps: [],
    focus: 17, near: 0.09, far: 0.24, blur: 0.4, air: 0.017, mist: new THREE.Color('#2a8088'), mistK: 0.4, exposure: 1.25, clear: 0.35,
  };
  group.add(new THREE.HemisphereLight('#4c98a0', '#070b0e', 0.9)); const cold = new THREE.DirectionalLight('#6fd0dc', 3.2); cold.position.set(16, 16, -12); group.add(cold, cold.target);

  // the burrow: an arch of rock with a shelf in it, open to the water on the right
  const rock = (x: number, y: number, z: number, q: number, f = 1, c = '62605f') => s.put(new Kit(0, 0).add('rock', chip(q, x, y, z, Math.floor(r() * 900), f), { c }));
  for (let i = 0; i <= 17; i++) for (const q of [0, 1]) { const a = 1.0 + (i / 17) * 2.5; rock(-1.7 + Math.cos(a) * (4.1 + q * 1.1), 0.9 + Math.sin(a) * (4.4 + q * 1.2), rr(-1.2, -0.1) + q * 0.5, rr(0.6, 1.05), rr(0.7, 1.1), q ? '585a5c' : '706862'); yield; }
  for (let i = 0; i < 52; i++) { const x = rr(-9, 5); rock(x, 7.2 + Math.max(0, x) * 0.35 + r() * 4, rr(-4, 0.6), rr(1.0, 1.8), 0.9, '4c585c'); yield; }
  for (let i = 0; i < 30; i++) { rock(rr(-10, -5.4), rr(-1, 7), rr(-3, 1), rr(0.9, 1.5), 1.1, '4c585c'); yield; }
  for (let i = 0; i < 40; i++) { rock(rr(-5.8, 1.2), rr(-0.2, 5), rr(-4.8, -3.6), rr(0.6, 1.1), rr(0.7, 1.3), '5c5049'); yield; }
  // roots through the roof, and things growing wherever the lamp reaches
  const roots = new Kit(0, 0); for (let i = 0; i < 16; i++) { const x = rr(-4.6, 1.6), y = 5.6 - Math.abs(x + 1.6) * 0.22, l = rr(0.5, 1.9); roots.add('bark', limb([[x, y, rr(-2, -0.6)], [x + rr(-0.15, 0.15), y - l * 0.5, rr(-1.6, -0.6)], [x + rr(-0.3, 0.3), y - l, rr(-1.6, -0.6)]], [0.07, 0.04, 0.012], 6, 4), { c: '6a5040' }); } s.put(roots); yield;
  let green = new Kit(0, 0); const plant = () => { s.put(green); green = new Kit(0, 0); }; for (const [x, y, z, q] of [[-4.6, 0.1, 0.3, 0.7], [-3.9, 0.1, 0.75, 0.5], [-2.9, 0.06, 0.75, 0.45], [-0.1, 0.05, -1.2, 0.55], [0.25, 0.05, -1.0, 0.4], [-5.0, 0.2, -0.4, 0.9]] as const) fern(green, r, x, y, z, q);
  for (let i = 0; i < 13; i++) { const a = 1.0 + r() * 1.7, q = rr(3.7, 4.1); fern(green, r, -1.7 + Math.cos(a) * q, 0.9 + Math.sin(a) * q * 1.05, rr(0.1, 0.7), rr(0.35, 0.7), 7, ['6f9a58', '5c8a60', '86a050'][i % 3], true); }
  plant(); yield; for (let i = 0; i < 40; i++) fern(green, r, rr(-4.6, 0.1), rr(1.6, 5), rr(-2.9, -2.4), rr(0.18, 0.42), 6, ['5f8a6a', '7f9a5c', '4f7f74'][i % 3], i % 2 === 1); plant(); yield;
  for (let i = 0; i < 5; i++) fern(green, r, rr(-0.4, 1.1), rr(5.4, 6.4), rr(0.6, 1.2), rr(0.4, 0.9), 8, '4f8468', i % 2 === 1); s.put(green); yield;
  // the jetty, one board at a time
  const deck = new Kit(0, 0); for (let i = 0; i < 25; i++) deck.add('wood', box(0.34, 0.1, 2.5 + rr(-0.25, 0.25), 0.48 - i * 0.355, rr(-0.015, 0.015), -0.3 + rr(-0.08, 0.08), rr(-0.03, 0.03)), { c: ['6a4a34', '8a6a4a', '745440', '55392a'][Math.floor(r() * 4)] });
  deck.add('wood', [0.72, -1.2].map((z) => box(9.2, 0.2, 0.18, -3.8, -0.15, z)), { c: '48342a' });
  for (const [x, z] of [[0.45, 0.85], [0.45, -1.35], [-2.2, 0.9]]) deck.add('wood', staves(0.12, 0.15, 2.4, x, -0.55, z, 10), { c: '4c382c' }).add('cloth', [0.3, 0.38, 0.46].map((y) => new THREE.TorusGeometry(0.15, 0.035, 6, 14).rotateX(1.5).translate(x, y, z)), { c: 'a08458' }); s.put(deck); yield;
  const set = (id: Item, x: number, y: number, z: number, o = {}) => s.put(model(id), { x, y, z, ...o });
  set('barrel', -2.55, 0.05, -1.3); set('crate', -3.4, 0.05, -0.9, { s: 0.8, turn: 0.3 }); set('candles0', -1.5, 0.05, -1.25); set('tuft0', -4.2, 0.06, -0.2, { s: 0.9 }); set('tuft1', -0.35, 0.05, -1.5, { s: 0.8 }); set('barrel', -5.2, 0.05, -0.9, { turn: 1 });
  // supper, hung up to dry
  const hung = new Kit(0, 0).add('wood', beam([-2.9, 2.55, -1.9], [0.3, 2.75, -1.9], 0.07), { c: '5a4030' }); for (let i = 0; i < 6; i++) hung.add('iron', [ball(0.13, -2.2 + i * 0.37, 2.22 + i * 0.02, -1.85, 0.55, 1.6, 0.4, 10), new THREE.ConeGeometry(0.1, 0.16, 4).scale(1, 1, 0.35).translate(-2.2 + i * 0.37, 1.98 + i * 0.02, -1.85)], { c: '8aa0a6', hang: 0.12 }); s.put(hung);
  // the dark: drowned pillars going away, and one other light
  for (const [x, z, k] of [[4.6, -9, 1], [2.2, -15, 1.2], [7.4, -17, 1.4], [4.4, -26, 1.5], [10.5, -12, 1.2]]) set('drowned', x, -1.0, z, { s: k * 1.35, turn: x, shadow: false });
  for (let i = 0; i < 10; i++) s.put(new Kit(0, 0).add('rock', chip(rr(4, 7), rr(0, 20), rr(-1, 4), rr(-44, -38), i + 5, 1, 8), { c: '2c4448' }), { shadow: false });
  s.put(new Kit(0, 0).lantern(3.05, 2.1, -20, 1.2), { shadow: false }).put(new Kit(0, 0).add('iron', limb([[0.1, 5.2, -1], [0.5, 4.5, -0.7], [0.95, 4.15, -0.45], [1.12, 3.95, -0.4]], [0.05, 0.045, 0.035, 0.025], 8, 6), { c: '4a4a50' }), { shadow: false });
  group.add(yield* s.done(eye, POOL)); yield;

  // the one lamp, hung out over the water, which is what brings them up
  const hook = loosePart(new Kit(0, 0).lantern(0, 0, 0, 0.85), false); hook.position.set(1.12, 3.9, -0.4); group.add(hook);
  const lamps = new Lamps(group).key('#ffa24a', 58, 15, V(1.1, 3.6, 1.6), V(-0.9, 0.4, -0.3), 1.05, 1.4).put('#ffa24a', 24, 14, 1.1, 3.45, 0.9).put('#ff943e', 9, 5, -1.5, 0.7, -1.0, 0.22).put('#ffa850', 16, 8, 3.05, 1.7, -19.6, 0.5).put('#ff9c50', 7, 7, -2.2, 2.2, 0.6).put('#ffd8b0', 14, 9, 2.4, 2.2, 4.4);
  view.lamps = lamps.air;
  const water = new Water(POOL, '#020a0c'); group.add(water.mesh, shaft('#3aa0a8', 0.16, [6, 16, -20], [3.4, -1, -13], 1.6, 3.4), motes(22, [-3.4, 0.9, 0.5, 4.4, -2, 2], '#ffb060', 3, r), motes(14, [1, 6, 0.3, 6, -18, -5], '#58d8d0', 2, r));

  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 1, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.54, 0.4), fog: false })), float = loosePart(new Kit(0, 0).add('cap', ball(0.085, 0, 0.03, 0), { c: 'e03828' }).add('bone', [ball(0.086, 0, 0, 0, 1, 0.8, 1), box(0.03, 0.2, 0.03, 0, 0.15, 0)], { c: 'f0e8d0' }), false); group.add(line, float);
  const tip = V(0.2, 0.98, 1.0), end = V(0, 0, 0), d = V(0, 0, 0), UP = V(0, 1, 0), REST = V(1.7, -0.45, 1.5); water.float.value.set(REST.x + at.x, REST.z);
  return {
    group, region: null, plot: { x: 5, r: 1e4, back: -1e4, alone: true }, spot: V(-0.45, 0.06, 0.92).add(at), turn: Math.PI / 2 - 0.62, shot: [0, 0, 1], look: V(0, 0, 0), clear: 0, lights: [], view, catch: V(2.45, -0.5, 1.5),
    resize: (w, h) => water.resize(w, h),
    update(t, k, rod) {
      lamps.flicker(t); hook.rotation.z = Math.sin(t * 0.8) * 0.045;
      // the float nods, nods, and goes under just before the catch
      const bite = Math.max(0, (k - 0.86) / 0.14), out = k > 0.14; if (rod) tip.copy(rod).sub(at); water.stir.value = out ? bite : Math.max(0, 1 - k / 0.14);
      end.copy(REST); end.y += Math.sin(t * 1.7) * 0.025 - bite * 0.17 * (0.6 + 0.4 * Math.sin(t * 30)); float.position.copy(end); float.rotation.z = Math.sin(t * 1.1) * 0.12; end.y += 0.08;
      d.copy(end).sub(tip); line.position.copy(tip).addScaledVector(d, 0.5); line.scale.y = d.length(); line.quaternion.setFromUnitVectors(UP, d.normalize()); line.visible = float.visible = out;
    },
  };
}

/** How many lumps make a face. The save counts loads, so this must not change. */
const FACE = 42;
/** Far too big: the pit is dug round one coin. */
export function* seam(): Building {
  const group = new THREE.Group(); group.position.set(5, 0, 0); const at = group.position, r = rng(57), rr = (a: number, b: number) => a + r() * (b - a), s = new Still(), eye = V(-1.4, 1.9, 18), HIM = V(0.1, 0, 0);
  const view: View = {
    eye: eye.clone().add(at), aim: V(0.5, 5.3, 0).add(at), fov: 42, at: [0.42, 0.91], room: [5, 6.7], back: new THREE.Color('#0e262a'), fog: fogged('#0e262a', 0.021), lamps: [],
    focus: 18, near: 0.09, far: 0.3, blur: 0.12, air: 0.02, mist: new THREE.Color('#2a5c5c'), mistK: 0.5, exposure: 1.32, clear: 0.35,
  };
  group.add(new THREE.HemisphereLight('#4f8a8c', '#0c0a0c', 0.9)); const cold = new THREE.DirectionalLight('#a8dcd0', 2.4); cold.position.set(-12, 20, 16); group.add(cold, cold.target);

  // the coin: on its edge, with a worn king on it
  const c = new Kit(0, 0), GOLD = 'ffb040', RAD = 8.2;
  c.add('iron', [new THREE.CylinderGeometry(RAD, RAD, 1.1, 80).rotateX(Math.PI / 2), new THREE.TorusGeometry(RAD - 0.25, 0.3, 8, 80).translate(0, 0, 0.55), new THREE.TorusGeometry(RAD - 2.05, 0.07, 6, 80).translate(0, 0, 0.58)], { c: GOLD });
  for (let i = 0; i < 96; i++) c.add('iron', box(0.2, 0.16, 1.1, 0, RAD, 0).rotateZ((i / 96) * 6.2832), { c: GOLD });
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.2832 + 0.1; if (i % 7 === 6) continue; c.add('iron', [box(0.13, 0.95, 0.2, -0.26, RAD - 1.2, 0.6), box(0.13, 0.95, 0.2, 0.26, RAD - 1.2, 0.6), box(0.5, 0.13, 0.2, 0, RAD - (i % 3 ? 0.8 : 1.2), 0.6), ...(i % 2 ? [box(0.5, 0.13, 0.2, 0, RAD - 1.62, 0.6)] : [])].map((x) => x.rotateZ(a)), { c: 'ffc050' }); }
  {
    const k = new THREE.Shape(); k.moveTo(-1.9, -4.6); k.bezierCurveTo(-1.6, -3.2, -2.6, -2.2, -2.7, -0.4); for (const [x, y] of [[-2.9, 1.6], [-3.4, 3.6], [-2.0, 2.5], [-1.3, 4.3], [-0.3, 2.7], [0.9, 4.2], [1.2, 2.4], [2.5, 3.2], [1.9, 1.3]]) k.lineTo(x, y);
    k.bezierCurveTo(2.0, 0.8, 1.9, 0.5, 2.1, 0.2); k.lineTo(3.4, -1.0); k.lineTo(2.3, -1.3); k.bezierCurveTo(2.5, -1.7, 2.5, -1.8, 2.15, -2.0); k.bezierCurveTo(2.5, -2.3, 2.3, -2.6, 2.0, -2.7); k.bezierCurveTo(2.1, -3.5, 1.2, -3.8, 0.6, -3.6); k.lineTo(0.9, -4.8); k.closePath();
    c.add('iron', new THREE.ExtrudeGeometry(k, { depth: 0.22, bevelEnabled: true, bevelSize: 0.28, bevelThickness: 0.26, bevelSegments: 5, curveSegments: 14 }).translate(0, 0, 0.5), { c: 'ffba4c' })
      .add('iron', [limb([[1.7, 0.15, 0.95], [1.1, 0.4, 1.05], [0.5, 0.1, 0.95]], [0.1, 0.16, 0.08], 8, 6), ball(0.2, 1.15, -0.1, 0.92, 1.5, 0.8, 0.6, 12), limb([[2.1, -1.95, 0.9], [1.5, -1.9, 0.98], [0.9, -1.7, 0.92]], [0.05, 0.1, 0.05], 8, 5), limb([[-2.7, 1.5, 0.95], [-0.4, 1.15, 1.08], [1.9, 1.2, 0.95]], [0.16, 0.2, 0.16], 8, 6)], { c: 'e8a440' });
  }
  s.put(c, { x: 1.5, y: 5.5, z: -5.7, turn: -0.2, lean: -0.08, tilt: 0.13, s: 0.63, shadow: false }); yield;
  // the rock it is stuck in
  const rock = (x: number, y: number, z: number, q: number, f = 1, w = '625e5e') => s.put(new Kit(0, 0).add('rock', chip(q, x, y, z, Math.floor(r() * 900), f), { c: w }), { shadow: false });
  for (let i = 0; i < 90; i++) { const a = rr(-0.5, 3.7), q = rr(5.9, 9); rock(1.5 + Math.cos(a) * q, 5.6 + Math.sin(a) * q, rr(-7.4, -4.8), rr(0.9, 1.7)); yield; }
  for (let i = 0; i < 14; i++) { rock(rr(-10, 12), rr(-0.8, 0.8), rr(-6.4, -4.6), rr(1.1, 1.7), 0.7); yield; }
  // the face he is working, from the part he cannot reach outwards
  for (let i = 0; i < 52; i++) { const h = rr(0, 3.3); s.put(new Kit(0, 0).add('rock', chip(rr(0.4, 0.8), rr(2.55, 3.9) + h * 0.16, h, rr(-2.6, 1.2), i + 300, 0.9), { c: '766860' })); yield; } for (let i = 0; i < 14; i++) { s.put(new Kit(0, 0).add('rock', chip(rr(0.8, 1.5), rr(4.4, 8), rr(-0.4, 1.8), rr(-3.4, 0.2), i + 400, 0.8), { c: '625e5e' })); yield; }
  for (let i = 0; i < 56; i++) { s.put(new Kit(0, 0).add('rock', chip(rr(1.6, 3), rr(-16, 16), rr(3, 19), rr(-12, -8.5), i + 100, rr(0.7, 1.3), 8), { c: '4a5658' }), { shadow: false }); yield; }
  // coins of the ordinary size, packed in behind
  const coin = () => tube(0.1, 0.1, 0.03, 0, 0, 0, 10).rotateX(r() * 3).rotateZ(r() * 3), small = new Kit(0, 0); for (let i = 0; i < 130; i++) { const h = Math.abs(rr(-1, 1)) ** 1.5 * 2.6; small.add('coin', coin().translate(1.85 + h * 0.24 + rr(-0.3, 0.3), h + 0.1, rr(-1.6, 1.1)), { c: 'e0a848' }); }
  for (let i = 0; i < 90; i++) small.add('coin', tube(0.1, 0.1, 0.03, rr(-0.2, 2), 0.03 + r() * 0.05, rr(-1.2, 1.5), 10), { c: 'd09a40' }); s.put(small); yield;
  const floor = new Kit(0, 0); for (let i = 0; i < 14; i++) for (let q = 0; q < 4; q++) floor.add('flag', course(1.36, 0.4, 1.3, -10.6 + i * 1.4 + (q % 2) * 0.7, -0.2 + rr(-0.03, 0.03), -2.6 + q * 1.35, rr(-0.015, 0.015)), { c: ['6c625e', '5f5856', '766a62'][Math.floor(r() * 3)] }); floor.add('dirt', box(50, 0.5, 30, 0, -0.42, 0), { c: '3c3430' }); s.put(floor); yield;
  let green = new Kit(0, 0); const plant = () => { s.put(green); green = new Kit(0, 0); }; for (let i = 0; i < 34; i++) fern(green, r, rr(-6, 5), rr(0.1, 0.9), rr(-4.2, -3.1), rr(0.4, 0.8), 8, ['5c8a60', '4f8468', '86a050'][i % 3]); plant(); yield; for (let i = 0; i < 16; i++) { const h = rr(0.6, 3.4); fern(green, r, 2.5 + h * 0.2 + rr(0, 1.2), h, rr(-0.6, 1.4), rr(0.25, 0.5), 7, '6f9a58', i % 2 === 1); } s.put(green); yield;
  s.put(model('rails'), { x: -2, z: 2.6 }).put(model('cart'), { x: -2.9, y: 0.02, z: 2.6, turn: 0.04 });
  // ladders and lamps up the face of it, which is how you know the size
  const w = new Kit(0, 0), ladder = (x: number, a: number, b: number, z: number) => w.add('wood', [box(0.07, b - a, 0.07, x - 0.2, (a + b) / 2, z), box(0.07, b - a, 0.07, x + 0.2, (a + b) / 2, z), ...Array.from({ length: Math.floor((b - a) / 0.3) }, (_, i) => box(0.4, 0.045, 0.05, x, a + 0.2 + i * 0.3, z))], { c: '6a4c36' }), plank = (x: number, y: number, l: number, z: number) => w.add('wood', [box(l, 0.08, 0.6, x, y, z), box(0.09, 1.1, 0.09, x - l / 2 + 0.1, y - 0.5, z + 0.2, 0, 0.5), box(0.09, 1.1, 0.09, x + l / 2 - 0.1, y - 0.5, z + 0.2, 0, -0.5), box(l, 0.04, 0.04, x, y + 0.55, z + 0.28)], { c: '5c4230' });
  ladder(-2.5, 0, 3.4, -4.4); plank(-1.9, 3.4, 2.2, -4.6); ladder(-1.3, 3.4, 6.3, -4.7); plank(-1.9, 6.3, 2.0, -4.9); ladder(-2.3, 6.3, 8.9, -5.0); plank(-1.5, 8.9, 2.4, -5.2); w.lantern(-0.95, 4.5, -4.2, 0.8).lantern(-2.7, 7.3, -4.5, 0.8).lantern(-0.5, 9.9, -4.8, 0.8); s.put(w, { shadow: false }); yield;
  // his own lamp, on the prop that holds up what he has not got to yet
  s.put(new Kit(0, 0).add('wood', [box(0.22, 3.3, 0.22, 1.35, 1.6, -1.7), box(2.6, 0.22, 0.24, 2.3, 3.15, -1.7), box(0.5, 0.08, 0.08, 1.1, 3.0, -1.45)], { c: '5c4230' })); s.put(new Kit(0, 0).lantern(1.0, 2.95, -1.3, 0.9), { shadow: false });
  group.add(yield* s.done(eye)); yield;
  const lamps = new Lamps(group).key('#ffa650', 46, 13, V(0.5, 3.4, 2.2), V(1.0, 0.6, -0.2), 1.0, 0).put('#ffa650', 24, 11, 0.95, 2.5, -0.6, 1.0).put('#ffa04a', 7, 6, -0.95, 4.2, -3.6, 0.4).put('#ffa04a', 7, 6, -2.7, 7.0, -3.9, 0.4).put('#ffa04a', 7, 6, -0.5, 9.6, -4.2, 0.4).put('#ffcf8a', 90, 14, 6.4, 10.4, -3.4, 0, 1.6);
  view.lamps = lamps.air;
  group.add(shaft('#5fc8c8', 0.55, [-8, 20, -4.6], [-2.6, 3, -4.6], 1.2, 3.4), shaft('#5fc8c8', 0.4, [-3.5, 21, -4.8], [1.5, 8, -4.8], 0.8, 2.4), motes(40, [-3, 3, 0.3, 8, -3, 4], '#ffb868', 3, r), motes(30, [-5, 4, 2, 14, -5, 0], '#90e8e0', 1.2, r));

  // the face itself: one lump comes away with every load, those his pick can reach going first. One in three is mostly money
  const HIT = V(HIM.x + 1.15, 0.9, 0.45), KINDS = 3, part = Math.ceil(FACE / KINDS), shapes = Array.from({ length: KINDS }, (_, i) => {
    const k = new Kit(0, 0).add('rock', chip(i === 2 ? 0.27 : 0.36, 0, 0, 0, i + 40, 0.9, 5), { c: ['7a6c62', '6c6460', '6a5a4c'][i] }); if (i === 2) for (let q = 0; q < 26; q++) { const a = r() * 6.28, u = r() * 2 - 1, e = Math.sqrt(1 - u * u) * 0.3; k.add('coin', coin().translate(Math.cos(a) * e, u * 0.27, Math.sin(a) * e), { c: 'e8b050' }); }
    const g = new THREE.InstancedMesh(poured(k), daub, part); g.castShadow = g.receiveShadow = true; g.frustumCulled = false; group.add(g); return g;
  });
  const lumps = Array.from({ length: FACE }, (_, i) => {
    const row = Math.floor(i / 7), h = 0.2 + row * 0.42 + (r() - 0.5) * 0.12, z = -1.15 + (i % 7) * 0.4 + (row % 2) * 0.2 + (r() - 0.5) * 0.1;
    return { mesh: shapes[i % KINDS], n: Math.floor(i / KINDS), home: V(HIM.x + 1.52 + h * 0.13 - Math.max(0, z) * 0.12 + r() * 0.1, h, z), p: V(0, 0, 0), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 0.8 - 0.4, r() * 6, r() * 0.8 - 0.4)), shown: true, order: Math.hypot(h - HIT.y, z - HIT.z) + r() * 0.35 };
  }).sort((a, b) => a.order - b.order);
  let gone = 0, fall = 9, clock = 0; const M = new THREE.Matrix4(), ONE = V(1, 1, 1), NONE = V(0, 0, 0);
  return {
    group, region: null, plot: { x: 5, r: 1e4, back: -1e4, alone: true }, spot: V(HIM.x + 0.27, 0, 0).add(at), turn: Math.PI / 2 - 0.42, shot: [0, 0, 1], look: V(0, 0, 0), clear: 0, lights: [], view,
    wear(n, live) {
      const was = lumps[gone % FACE], left = n % FACE, through = live && left === 0;
      // the pit fills its own holes: when he gets through, the next face comes down from above
      if (through) fall = -1.1; else if (!live) fall = 9;
      gone = left; lumps.forEach((l, i) => { l.shown = i >= gone && !through; });
      return live ? { at: was.home.clone().add(at), through } : null;
    },
    update(t, k) {
      const dt = Math.min(0.05, Math.max(0, t - clock)); clock = t; fall += dt; lamps.flicker(t); const blow = (k * 3) % 1, hits = Math.floor(k * 3);
      lumps.forEach((l, i) => {
        l.p.copy(l.home);
        if (fall < 2) { const q = fall - (l.home.y * 0.16 + (i % 5) * 0.04), d = Math.max(0, 0.42 - q) / 0.42; l.shown = q > 0; l.p.y += (1 - (1 - d) ** 2) * 3.4; }
        // the next to go works loose a little with each blow
        else if (i === gone) { l.p.x -= hits * 0.05; l.p.z += hits && blow < 0.12 ? Math.sin(t * 90) * 0.03 : 0; }
        l.mesh.setMatrixAt(l.n, M.compose(l.p, l.q, l.shown ? ONE : NONE));
      });
      for (const g of shapes) g.instanceMatrix.needsUpdate = true;
    },
  };
}
