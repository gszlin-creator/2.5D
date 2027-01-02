import * as THREE from 'three';
import { Clay, stuff } from './clay';
import { hide } from './hide';
import { stocked } from './larder';
import { Joint, mat, type Model, type Pose } from './rig';
import { Solid } from './solid';

/* Things that come out of the sack and leave it at speed. All of it is
   modelled in clay and painted like the foes, so it is made of the same pixels as whatever it hits. */

const flame = mat('ffa838', 5);

/** Something thrown. Anything given to this gets the paint, and the light of the place it is in. */
export class Thing {
  private solid: Solid; readonly mesh: THREE.Group; readonly u: Solid['u'];
  /** early: it is put together a little at a time, by asking for it `ahead`. */
  constructor(model: Model, early = false) { this.solid = new Solid(model, 1, false, early); this.mesh = this.solid.mesh; this.u = this.solid.u; }
  ahead(ms: number) { return this.solid.ahead(ms); }
  pose(turn: number, p: Pose) { this.solid.show(turn, p); }
}

type V = [number, number, number];
export type Make = (c: Clay, j: Joint) => void;
/** What things are made of. */
export const M = { iron: stuff('6c7484', 'metal'), dark: stuff('3c3c48', 'metal'), rust: stuff('9c5834', 'metal'), brass: stuff('c8923c', 'metal'), bronze: stuff('5f8468', 'metal'), bone: stuff('c4ac7c', 'horn', { amp: 0.4 }), hole: stuff('140e14', 'hide', { amp: 0 }), hide: stuff('8c5432', 'hide'), sole: stuff('30242a', 'hide'), rag: stuff('b8a078', 'hide'), glass: stuff('4f9468', 'wet'), scale: stuff('6c9ca4', 'wet', { under: 'd8d0a4' }), fin: stuff('b4604c', 'wet'), wood: stuff('8c5c34', 'wood'), enamel: stuff('d4ccb0', 'horn', { amp: 0.5 }), weed: stuff('4c7844', 'hide'), cloth: stuff('9c3428', 'hide') };
const ID = new THREE.Matrix4(), round = (c: Clay, j: Joint, m: (typeof M)['iron'], rings: [number, number][], at = ID, o: { cut?: boolean; k?: number } = {}) => c.lathe(j, m, rings.map(([y, r]) => [y, r, r, -r]), at, 20, 0.03, { k: 0.02, firm: true, ...o });
const TIP = new THREE.Matrix4().makeRotationX(Math.PI / 2);

/** What there is, and how each is made: gripped nowhere, about half a unit across, facing +z. To add one, add a line here and,
    if it is only rubbish, its name to JUNK. */
const SMALL: Record<Exclude<Prop, 'trap'>, Make> = {
  // what the bosses' tricks stand about the fight: a candle alight, the same one out, the earth he is up to his neck in, and roots round his feet
  // a wave with a curl to it, a bill for the pile, and a plate of bark
  wave: (c, j) => { const W = stuff('2c6c8e', 'wet'), L = stuff('62b4d2', 'wet'), F = stuff('e6f4f6', 'cloth'); c.lump(j, W, [0.08, -0.27, 0], [0.56, 0.11, 0.32], { k: 0.05 }).lump(j, W, [0.14, -0.1, 0], [0.33, 0.2, 0.29], { k: 0.08 }).lump(j, W, [0.06, 0.1, 0], [0.2, 0.18, 0.26], { k: 0.08 }); for (const z of [-0.17, 0, 0.17]) c.run(j, W, [[0.04, 0.14, z, 0.14], [-0.08, 0.3, z, 0.1], [-0.25, 0.34, z, 0.07], [-0.37, 0.25, z, 0.04], [-0.4, 0.14, z, 0.015]], { k: 0.05 }); for (const [x, z] of [[0.36, 0.2], [0.2, 0.27], [0.02, 0.25]]) c.run(j, L, [[x, -0.24, z, 0.012], [x * 0.7 + 0.02, 0, z, 0.022], [x * 0.3 - 0.06, 0.26, z * 0.85, 0.014]], { k: 0.01 }); for (const [x, y, z, r] of [[-0.06, 0.38, 0.12, 0.06], [-0.18, 0.41, 0, 0.07], [-0.3, 0.36, 0.14, 0.06], [-0.4, 0.24, 0.05, 0.05], [-0.42, 0.13, 0.16, 0.035], [-0.2, 0.4, 0.2, 0.05], [-0.42, -0.26, 0.14, 0.08], [-0.52, -0.3, 0, 0.06], [-0.3, -0.24, 0.26, 0.07], [-0.12, -0.28, 0.32, 0.05]]) c.lump(j, F, [x, y, z], [r, r * 0.8, r], { k: 0.015 }); },
  bill: (c, j) => { const P = stuff('e6dcc0', 'cloth'); c.lump(j, P, [0, 0, 0], [0.3, 0.035, 0.2], { k: 0.01 }).lump(j, stuff('a8201c', 'cloth'), [0.12, 0.03, 0.12], [0.1, 0.02, 0.05], { k: 0.005 }).lump(j, M.hole, [-0.08, 0.035, 0.12], [0.14, 0.012, 0.025], { k: 0.003 }); },
  plate: (c, j) => { const B = stuff('94795a', 'wood'), R = stuff('c8ab7c', 'wood'), D = stuff('2e2018', 'wood'), G = stuff('5c7028', 'hide'); c.lump(j, B, [0, 0.06, 0], [0.25, 0.26, 0.07], { k: 0.03 }).lump(j, B, [-0.07, -0.18, 0.01], [0.13, 0.16, 0.06], { k: 0.05 }).lump(j, B, [0.13, -0.13, 0], [0.1, 0.12, 0.06], { k: 0.04 }); for (const [x, t, b, l] of [[-0.17, 0.16, -0.16, 0.02], [-0.06, 0.26, -0.28, -0.03], [0.07, 0.24, -0.12, 0.03], [0.18, 0.14, -0.18, -0.02]]) c.run(j, R, [[x, t, 0.05, 0.03], [x + l, (t + b) / 2, 0.08, 0.04], [x - l, b, 0.05, 0.02]], { k: 0.02 }); c.run(j, D, [[0.0, 0.2, 0.085, 0.012], [0.03, 0.05, 0.095, 0.018], [-0.02, -0.12, 0.08, 0.01]], { k: 0.004 }); c.lump(j, G, [-0.08, 0.3, 0], [0.13, 0.035, 0.06], { k: 0.03 }).lump(j, G, [0.15, 0.1, 0.07], [0.05, 0.08, 0.03], { k: 0.03 }); },
  taper: (c, j) => { const W = stuff('efe2c0', 'wet'); round(c, j, M.brass, [[-0.34, 0.16], [-0.3, 0.17], [-0.27, 0.06]]); round(c, j, W, [[-0.28, 0.07], [0.14, 0.065], [0.17, 0.03]]); c.run(j, M.hole, [[0, 0.16, 0, 0.012], [0.01, 0.23, 0, 0.01]], { k: 0.003 }); j.ball([0, 0.31, 0], [0.07, 0.12, 0.07], flame); },
  stub: (c, j) => { const W = stuff('b8ae98', 'wet'); round(c, j, M.brass, [[-0.34, 0.16], [-0.3, 0.17], [-0.27, 0.06]]); round(c, j, W, [[-0.28, 0.07], [0.14, 0.065], [0.17, 0.03]]); c.run(j, M.hole, [[0, 0.16, 0, 0.012], [0.02, 0.22, 0, 0.01]], { k: 0.003 }); },
  mound: (c, j) => { const E = stuff('86623e', 'hide'); c.lump(j, E, [0, -0.3, 0.06], [0.42, 0.16, 0.3], { k: 0.05 }).lump(j, E, [0.3, -0.3, 0.12], [0.2, 0.1, 0.18], { k: 0.04 }).lump(j, E, [-0.32, -0.31, -0.06], [0.2, 0.09, 0.2], { k: 0.04 }).lump(j, stuff('5a3e28', 'hide'), [0.05, -0.18, 0.24], [0.12, 0.06, 0.1], { k: 0.03 }); },
  roots: (c, j) => { const R = stuff('96703e', 'wood'); for (const [x, z, s] of [[-0.3, 0.16, 1], [0.3, 0.18, -1], [0, 0.3, 1], [-0.12, -0.2, -1], [0.2, -0.16, 1]]) c.run(j, R, [[x * 1.5, -0.34, z * 1.5, 0.05], [x, -0.2, z, 0.045], [x * 0.4 + 0.08 * s, -0.02, z * 0.5, 0.035], [x * 0.2 - 0.1 * s, 0.14, z * 0.3, 0.02]], { k: 0.01 }); },
  bottle: (c, j) => { round(c, j, M.glass, [[-0.2, 0.12], [-0.17, 0.14], [0.05, 0.14], [0.13, 0.07], [0.17, 0.05], [0.25, 0.05]]); c.run(j, M.rag, [[0, 0.22, 0, 0.05], [0.02, 0.3, 0.01, 0.045], [0.08, 0.34, 0.03, 0.025]], { k: 0.02 }); j.ball([0.03, 0.4, 0], [0.08, 0.12, 0.08], flame); },
  jar: (c, j) => { round(c, j, M.dark, [[-0.24, 0.12], [-0.2, 0.2], [-0.05, 0.27], [0.08, 0.25], [0.15, 0.17], [0.19, 0.2], [0.23, 0.2]]); for (const [x, y] of [[0.13, 0.0], [-0.12, -0.06], [0.0, 0.05]]) c.lump(j, M.hole, [x, y, 0.25], [0.055, 0.07, 0.08], { cut: true, k: 0.01 }); j.ball([0, 0, 0.06], [0.2, 0.15, 0.17], flame).ball([0, 0.26, 0], [0.15, 0.12, 0.15], flame); c.run(j, M.rust, [[-0.26, 0.06, 0, 0.025], [-0.2, 0.34, 0, 0.025], [0.2, 0.34, 0, 0.025], [0.26, 0.06, 0, 0.025]], { k: 0.01 }); },
  candle: (c, j) => { const W = stuff('efe2c0', 'wet'); round(c, j, W, [[-0.24, 0.1], [-0.2, 0.11], [0.16, 0.09], [0.19, 0.05]]); c.run(j, W, [[0.08, 0.14, 0.03, 0.035], [0.1, 0.02, 0.04, 0.035], [0.1, -0.08, 0.04, 0.025]], { k: 0.015 }); round(c, j, M.brass, [[-0.3, 0.17], [-0.26, 0.2], [-0.22, 0.19]]); j.ball([0, 0.3, 0], [0.08, 0.14, 0.08], flame); },
  // laces gone, sole talking
  boot: (c, j) => { c.run(j, M.hide, [[0, 0.26, -0.08, 0.13], [0, 0.08, -0.08, 0.115], [0, -0.08, -0.05, 0.12], [0, -0.13, 0.1, 0.105], [0, -0.13, 0.24, 0.1]], { k: 0.05 }).lump(j, M.hole, [0, 0.36, -0.08], [0.09, 0.12, 0.09], { cut: true, k: 0.015 }).run(j, M.rag, [[0.13, 0.26, -0.08, 0.035], [0, 0.27, 0.05, 0.035], [-0.13, 0.25, -0.08, 0.035]], { k: 0.02 }).run(j, M.sole, [[0, -0.23, -0.16, 0.085], [0, -0.23, 0.0, 0.07], [0, -0.25, 0.14, 0.09], [0, -0.3, 0.32, 0.06]], { k: 0.01, flat: [[0, 1, 0], 0.5] }).lump(j, M.sole, [0, -0.25, -0.13], [0.09, 0.06, 0.08], { k: 0.01 }); for (const y of [0.1, 0.0]) c.run(j, M.rag, [[-0.07, y, 0.03, 0.018], [0.07, y + 0.03, 0.03, 0.018]], { k: 0.01 }); },
  skull: (c, j) => { c.run(j, M.bone, [[0, 0.09, -0.08, 0.17], [0, 0.07, 0.04, 0.165], [0, -0.05, 0.1, 0.105]], { k: 0.05 }).run(j, M.bone, [[-0.11, -0.1, -0.02, 0.03], [-0.075, -0.215, 0.11, 0.04], [0.075, -0.215, 0.11, 0.04], [0.11, -0.1, -0.02, 0.03]], { k: 0.02 }); for (const s of [1, -1]) c.run(j, M.bone, [[0.13 * s, 0.13, 0.13, 0.03], [0.04 * s, 0.11, 0.19, 0.03]], { k: 0.02 }).lump(j, M.hole, [0.08 * s, 0.035, 0.19], [0.062, 0.058, 0.09], { cut: true, k: 0.01 }).lump(j, M.hole, [0.08 * s, 0.035, 0.13], [0.068, 0.062, 0.05], { k: 0.004 }).lump(j, M.hole, [0.17 * s, -0.02, -0.02], [0.03, 0.05, 0.07], { cut: true, k: 0.02 }); c.lump(j, M.hole, [0, -0.06, 0.2], [0.026, 0.04, 0.05], { cut: true, k: 0.008 }).lump(j, M.hole, [0, -0.06, 0.165], [0.03, 0.04, 0.03], { k: 0.003 }).lump(j, M.hole, [0, -0.16, 0.05], [0.085, 0.05, 0.1], { k: 0.004 }); for (const x of [-0.055, 0.0, 0.055]) c.lump(j, M.bone, [x, -0.135, 0.18], [0.021, 0.034, 0.022], { k: 0.004 }).lump(j, M.bone, [x * 0.9 + 0.02, -0.18, 0.145], [0.017, 0.022, 0.018], { k: 0.004 }); },
  pan: (c, j) => { round(c, j, M.dark, [[-0.05, 0.22], [0.0, 0.27], [0.06, 0.29]], TIP); round(c, j, M.hole, [[0.0, 0.22], [0.12, 0.25]], TIP, { cut: true, k: 0.01 }); round(c, j, M.hole, [[-0.025, 0.2], [0.008, 0.21]], TIP, { k: 0.004 }); c.run(j, M.iron, [[0, -0.27, 0.02, 0.04], [0, -0.45, 0.0, 0.035], [0, -0.66, 0.02, 0.045]], { k: 0.02 }).lump(j, M.enamel, [0.04, 0.02, 0.0], [0.12, 0.1, 0.03], { k: 0.01 }).lump(j, M.brass, [0.05, 0.03, 0.03], [0.045, 0.045, 0.03], { k: 0.005 }); },
  fish: (c, j) => { c.body(j, M.scale, [[0, 0, -0.32, 0.03, 0.05], [0, 0, -0.16, 0.07, 0.11], [0, 0.01, 0.04, 0.1, 0.16], [0, 0, 0.24, 0.08, 0.11], [0, -0.01, 0.34, 0.03, 0.04]], { k: 0.03 }); const F = (a: V, b: V, r: number) => c.run(j, M.fin, [[...a, r], [...b, r * 0.6]], { k: 0.03, flat: [[1, 0, 0], 0.4] }); F([0, 0, -0.3], [0, 0.17, -0.5], 0.06); F([0, 0, -0.3], [0, -0.17, -0.5], 0.06); F([0, 0.13, 0.04], [0, 0.23, -0.1], 0.055); F([0, -0.13, 0.05], [0, -0.21, -0.05], 0.045); for (const s of [1, -1]) c.lump(j, M.enamel, [0.075 * s, 0.035, 0.22], 0.04, { k: 0.005 }).lump(j, M.hole, [0.11 * s, 0.035, 0.225], 0.02, { k: 0.003 }); },
  egg: (c, j) => { const S = stuff('dfe6d2', 'horn', { amp: 0.2 }), D = stuff('7a9080', 'hide', { amp: 0 }); round(c, j, S, [[-0.27, 0.06], [-0.23, 0.15], [-0.1, 0.225], [0.03, 0.215], [0.16, 0.14], [0.26, 0.05]]); for (const [a, y] of [[0.3, 0.05], [1.4, -0.1], [2.3, 0.1], [3.4, -0.05], [4.4, 0.08], [5.4, -0.12]]) c.lump(j, D, [Math.cos(a) * 0.205, y, Math.sin(a) * 0.205], [0.035, 0.04, 0.035], { k: 0.003 }); },
  cap: (c, j) => { c.run(j, M.bone, [[0, -0.26, 0, 0.07], [0, -0.08, 0, 0.055], [0, 0.04, 0, 0.07]], { k: 0.02 }); round(c, j, stuff('e8482c', 'wet'), [[0.0, 0.25], [0.05, 0.27], [0.13, 0.22], [0.21, 0.12], [0.25, 0.03]]); for (const [x, y, z] of [[0, 0.25, 0], [0.16, 0.16, 0.1], [-0.15, 0.17, 0.08], [0.02, 0.15, 0.2], [0.03, 0.17, -0.18]]) c.lump(j, M.enamel, [x, y, z], [0.045, 0.03, 0.045], { k: 0.004 }); },
  // the rare things, one from each place he works
  eel: (c, j) => { const E = stuff('3c6a78', 'wet', { under: 'e0d8a0' }); c.run(j, E, [[-0.34, -0.2, 0, 0.03], [-0.24, -0.02, 0, 0.06], [-0.1, 0.06, 0, 0.085], [0.04, -0.04, 0, 0.095], [0.16, -0.14, 0, 0.1], [0.3, -0.06, 0, 0.1], [0.34, 0.1, 0, 0.1]], { k: 0.04 }).lump(j, M.hole, [0.4, 0.13, 0.08], [0.025, 0.03, 0.03], { k: 0.004 }).run(j, M.fin, [[0.32, 0.18, 0, 0.018], [0.22, 0.34, 0, 0.012], [0.1, 0.36, 0, 0.012]], { k: 0.01 }); j.ball([0.06, 0.33, 0], [0.075, 0.085, 0.075], flame); },
  penny: (c, j) => { round(c, j, M.bronze, [[-0.045, 0.27], [-0.03, 0.3], [0.03, 0.3], [0.045, 0.27]], TIP); round(c, j, M.brass, [[0.03, 0.235], [0.052, 0.225]], TIP); c.run(j, M.bronze, [[-0.03, -0.1, 0.055, 0.05], [0, 0.02, 0.06, 0.07], [0.03, 0.07, 0.06, 0.055]], { k: 0.02 }).run(j, M.bronze, [[-0.08, 0.1, 0.055, 0.02], [0.0, 0.17, 0.055, 0.03], [0.1, 0.11, 0.055, 0.02]], { k: 0.01 }); },
  // a clockwork rat, nose to +x, with its key standing out of its back
  rat: (c, j) => {
    c.lump(j, M.brass, [-0.03, 0, 0], [0.22, 0.15, 0.14], { k: 0.02 }).lump(j, M.brass, [0.22, 0.03, 0], [0.12, 0.105, 0.1], { k: 0.015 }).lump(j, M.dark, [0.34, 0.0, 0], [0.04, 0.04, 0.04], { k: 0.006 });
    for (const s of [1, -1]) c.lump(j, M.rust, [0.17, 0.14, 0.075 * s], [0.055, 0.06, 0.03], { k: 0.008 }).lump(j, M.hole, [0.27, 0.07, 0.085 * s], [0.025, 0.025, 0.02], { k: 0.003 }).lump(j, M.dark, [0.11, -0.15, 0.1 * s], [0.05, 0.04, 0.04], { k: 0.006 }).lump(j, M.dark, [-0.14, -0.15, 0.1 * s], [0.05, 0.04, 0.04], { k: 0.006 });
    c.run(j, M.iron, [[-0.24, 0.02, 0, 0.03], [-0.36, 0.1, 0, 0.022], [-0.46, 0.04, 0, 0.012]], { k: 0.006 }).run(j, M.iron, [[-0.05, 0.13, 0, 0.028], [-0.05, 0.27, 0, 0.026]], { k: 0.006 }).beam(j, M.iron, [-0.15, 0.31, 0], [0.05, 0.31, 0], 0.03, 0.07, { k: 0.01 });
  },
  // a nail as it stands in a foe: fat, rust-red, with a broad pale head so it is never taken for part of the foe
  spike: (c, j) => { c.run(j, M.rust, [[0, 0.24, 0, 0.07], [0.01, 0, 0, 0.06], [0, -0.3, 0, 0.03]], { k: 0.012 }).beam(j, M.enamel, [-0.1, 0.29, 0], [0.1, 0.29, 0], 0.04, 0.08, { k: 0.015 }); },
  // a squat pot, brim full and running down the side
  glue: (c, j) => { const G = stuff('e0b050', 'wet'); round(c, j, M.dark, [[-0.24, 0.14], [-0.18, 0.23], [0.02, 0.25], [0.14, 0.2], [0.18, 0.22]]); c.lump(j, G, [0, 0.19, 0], [0.19, 0.07, 0.19], { k: 0.02 }); for (const [x, y, z] of [[0.14, -0.06, 0.2], [-0.12, 0.02, 0.22], [0.02, -0.12, -0.24]]) c.run(j, G, [[x * 0.9, 0.2, z * 0.9, 0.05], [x * 1.05, 0.05, z * 1.05, 0.05], [x, y, z, 0.035]], { k: 0.02 }); },
  // whatever he snapped off the foe
  bit: (c, j) => { c.lump(j, M.bone, [-0.04, 0, 0], [0.2, 0.13, 0.12], { k: 0.03, cut: false }).lump(j, M.bone, [0.13, 0.08, 0.02], [0.11, 0.08, 0.08], { k: 0.02 }).lump(j, M.hole, [-0.16, 0.06, 0.09], [0.05, 0.04, 0.04], { k: 0.008 }); },
  // what a creep carries over its head to say what it is: a riveted plate, a drop, an eel in a knot, a thorn
  signPlate: (c, j) => { c.lump(j, M.iron, [0, 0.02, 0], [0.22, 0.25, 0.05], { k: 0.03 }).lump(j, M.dark, [0, -0.2, 0], [0.12, 0.1, 0.05], { k: 0.03 }); for (const [x, y] of [[-0.13, 0.16], [0.13, 0.16], [0, -0.02]]) c.lump(j, M.brass, [x, y, 0.06], [0.035, 0.035, 0.025], { k: 0.006 }); },
  signDrop: (c, j) => { const B = stuff('4c8cc8', 'wet'), L = stuff('b8dcf4', 'wet'); c.run(j, B, [[0, 0.3, 0, 0.02], [0, 0.12, 0, 0.1], [0, -0.08, 0, 0.19], [0, -0.2, 0, 0.12]], { k: 0.03 }).lump(j, L, [-0.06, -0.04, 0.14], [0.04, 0.07, 0.03], { k: 0.008 }); },
  signEel: (c, j) => { const G = stuff('5c8c58', 'wet'), Y = stuff('d8d49c', 'wet'); c.run(j, G, [[-0.26, -0.16, 0, 0.05], [-0.1, 0.12, 0.03, 0.07], [0.12, 0.14, 0, 0.07], [0.2, -0.06, -0.03, 0.065], [0, -0.18, 0, 0.06], [-0.12, -0.02, 0.05, 0.05], [0.02, 0.28, 0.05, 0.045]], { k: 0.02 }).lump(j, Y, [0.04, 0.3, 0.09], [0.02, 0.02, 0.015], { k: 0.004 }); },
  signThorn: (c, j) => { const R2 = stuff('f0d8b0', 'horn'), D2 = stuff('e04450', 'wet'); c.lump(j, D2, [0, -0.04, 0], [0.11, 0.11, 0.1], { k: 0.02 }); for (const [x, y] of [[0, 1], [0.9, 0.35], [-0.9, 0.35], [0.6, -0.8], [-0.6, -0.8]]) c.run(j, R2, [[x * 0.08, -0.04 + y * 0.08, 0, 0.05], [x * 0.2, -0.04 + y * 0.2, 0, 0.03], [x * 0.32, -0.04 + y * 0.32, 0, 0.006]], { k: 0.008 }); },
  nail: (c, j) => { c.run(j, M.iron, [[0, 0.26, 0, 0.045], [0.012, 0.0, 0, 0.04], [-0.01, -0.22, 0, 0.026], [0.03, -0.36, 0, 0.006]], { k: 0.01 }).beam(j, M.dark, [-0.1, 0.29, 0], [0.1, 0.29, 0], 0.035, 0.1, { k: 0.015 }).run(j, M.rust, [[0.005, 0.1, 0.02, 0.036], [0.01, 0.0, 0.02, 0.034]], { k: 0.01 }); },
  flint: (c, j) => { c.body(j, stuff('4c5a68', 'stone', { amp: 0.6 }), [[0, -0.02, -0.26, 0.05, 0.05], [0, 0, -0.1, 0.2, 0.16], [0, 0.02, 0.1, 0.18, 0.18], [0, 0, 0.27, 0.05, 0.06]], { k: 0.02, firm: true }).lump(j, stuff('dfe8ea', 'stone'), [0.12, 0.08, 0.12], [0.1, 0.1, 0.1], { k: 0.01 }); j.ball([0.17, 0.2, 0.14], [0.035, 0.05, 0.035], flame); },
  // kept for their own sake: three from each place
  teeth: (c, j) => { const G = stuff('b8505c', 'wet'); for (const s of [1, -1]) { c.run(j, G, [[-0.24, 0.13 * s, -0.12, 0.06], [-0.17, 0.13 * s, 0.1, 0.07], [0, 0.13 * s, 0.2, 0.07], [0.17, 0.13 * s, 0.1, 0.07], [0.24, 0.13 * s, -0.12, 0.06]], { k: 0.03 }); for (let i = -3; i <= 3; i++) c.lump(j, M.enamel, [i * 0.072, 0.045 * s, 0.22 - i * i * 0.028], [0.034, 0.055, 0.03], { k: 0.004 }); } },
  feather: (c, j) => { const F = stuff('f0b838', 'metal'), D = stuff('a86a1c', 'metal'); c.body(j, F, [[0, -0.2, 0, 0.02, 0.02], [0.03, -0.05, 0, 0.11, 0.03], [0.02, 0.15, 0, 0.13, 0.03], [-0.03, 0.3, 0, 0.08, 0.025], [-0.08, 0.4, 0, 0.02, 0.02]], { k: 0.02 }).run(j, D, [[-0.04, -0.4, 0.02, 0.018], [0.02, 0, 0.035, 0.02], [-0.07, 0.38, 0.03, 0.01]], { k: 0.004 }); for (const y of [0.0, 0.14]) c.run(j, M.hole, [[0.05, y, 0.03, 0.012], [0.16, y + 0.08, 0.03, 0.012]], { cut: true, k: 0.004 }); },
  buttons: (c, j) => { const N = stuff('8a6236', 'hide'); for (let i = 0; i < 9; i++) { const a = i * 0.7, b = a + 1.1; c.run(j, N, [[Math.cos(a) * 0.29, -0.12 + (i % 3) * 0.05, Math.sin(a) * 0.29, 0.05], [Math.cos(b) * 0.27, -0.07 + (i % 2) * 0.05, Math.sin(b) * 0.27, 0.045]], { k: 0.01 }); } c.lump(j, N, [0, -0.16, 0], [0.26, 0.07, 0.26], { k: 0.02 }); for (const [x, y, z, col] of [[-0.1, 0.04, 0.08, 'd8483c'], [0.1, 0.05, 0.1, '58b0c8'], [0.0, 0.14, -0.04, 'f0e0b0']] as const) { c.lump(j, stuff(col, 'wet'), [x, y, z], [0.1, 0.1, 0.045], { k: 0.004 }); for (const s of [1, -1]) c.lump(j, M.hole, [x + 0.026 * s, y, z + 0.045], [0.014, 0.014, 0.02], { k: 0.002 }); } },
  chime: (c, j) => { round(c, j, M.brass, [[-0.24, 0.26], [-0.18, 0.2], [0.0, 0.16], [0.12, 0.13], [0.18, 0.05]]); c.run(j, M.brass, [[-0.05, 0.22, 0, 0.022], [-0.05, 0.31, 0, 0.022], [0.05, 0.31, 0, 0.022], [0.05, 0.22, 0, 0.022]], { k: 0.01 }).lump(j, M.dark, [0, -0.3, 0.02], [0.065, 0.065, 0.065], { k: 0.004 }).run(j, stuff('b03038', 'hide'), [[0.0, 0.31, 0.03, 0.03], [0.14, 0.26, 0.06, 0.03], [0.2, 0.12, 0.07, 0.022]], { k: 0.01 }); },
  puff: (c, j) => { const P = stuff('e8dcc0', 'hide', { amp: 0.4 }); c.lump(j, P, [0, 0.04, 0], [0.29, 0.25, 0.28], { k: 0.02 }).run(j, P, [[0, -0.18, 0, 0.1], [0, -0.3, 0, 0.08]], { k: 0.05 }); for (const [x, y, z] of [[0.12, 0.16, 0.2], [-0.14, 0.1, 0.22], [0, -0.02, 0.27], [-0.03, 0.24, 0.14]]) c.lump(j, stuff('b08c5c', 'hide'), [x, y, z], [0.035, 0.03, 0.03], { k: 0.003 }); c.lump(j, M.hole, [0.04, 0.29, 0.02], [0.05, 0.03, 0.05], { cut: true, k: 0.004 }); },
  snail: (c, j) => { const S = stuff('c87848', 'wet', { under: 'f0d8a0' }), pts: [number, number, number, number][] = []; for (let i = 0; i < 16; i++) { const a = i * 0.62, r = 0.27 - i * 0.0165; pts.push([Math.cos(a - 1.2) * r, 0.02 + Math.sin(a - 1.2) * r, i * 0.007, 0.1 - i * 0.004]); } c.run(j, S, pts, { k: 0.012 }).lump(j, M.hole, [0.16, -0.24, 0.05], [0.075, 0.06, 0.07], { k: 0.006 }); },
  beetle: (c, j) => { const B = stuff('6a3c98', 'wet'); c.lump(j, B, [-0.05, 0.0, 0], [0.23, 0.18, 0.2], { k: 0.02 }).lump(j, stuff('d8a838', 'metal'), [0.18, -0.02, 0], [0.1, 0.12, 0.13], { k: 0.01 }).lump(j, M.dark, [0.29, -0.05, 0], [0.07, 0.07, 0.08], { k: 0.01 }).run(j, M.dark, [[0.31, 0, 0, 0.03], [0.37, 0.12, 0, 0.025], [0.31, 0.2, 0, 0.012]], { k: 0.006 }).run(j, M.hole, [[0.08, 0.13, 0.13, 0.014], [-0.08, 0.17, 0.09, 0.014], [-0.25, 0.06, 0.08, 0.014]], { cut: true, k: 0.004 }); for (const x of [-0.17, -0.02, 0.13]) c.run(j, M.dark, [[x, -0.08, 0.14, 0.03], [x - 0.02, -0.12, 0.24, 0.025], [x - 0.05, -0.24, 0.26, 0.015]], { k: 0.006 }); },
  pyrite: (c, j) => { const P = stuff('d8b44c', 'metal'); for (const [x, y, z, s] of [[-0.09, -0.09, 0, 0.3], [0.14, 0.04, 0.06, 0.22], [-0.05, 0.16, -0.02, 0.2], [0.17, -0.17, 0.1, 0.17], [-0.2, 0.08, 0.1, 0.13]]) c.beam(j, P, [x - s / 2, y, z], [x + s / 2, y, z], s / 2, s / 2, { k: 0.004 }); },
  azurite: (c, j) => { const A = stuff('2858d8', 'wet', { under: '78c8f8' }), P = stuff('58606c', 'stone', { amp: 0.6 }); c.lump(j, P, [0, -0.23, 0], [0.28, 0.11, 0.22], { k: 0.02 }); for (const [x, z, h, l, r] of [[0, 0, 0.36, 0.02, 0.105], [-0.14, 0.05, 0.18, -0.13, 0.085], [0.15, 0.04, 0.2, 0.14, 0.085], [-0.05, 0.15, 0.05, -0.05, 0.07], [0.09, 0.14, 0.0, 0.07, 0.06]]) c.run(j, A, [[x, -0.24, z, r], [x + l * 0.6, h - 0.09, z, r * 0.95], [x + l, h, z, 0.012]], { k: 0.003 }); },
  spiral: (c, j) => { const P = stuff('8c8474', 'stone', { amp: 0.5 }), S = stuff('d8c094', 'horn'), pts: [number, number, number, number][] = []; for (let i = 0; i < 20; i++) { const a = i * 0.6, r = 0.235 - i * 0.0115; pts.push([Math.cos(a) * r, Math.sin(a) * r, 0.1, 0.05 - i * 0.0014]); } c.lump(j, P, [0, 0, -0.04], [0.35, 0.31, 0.12], { k: 0.02 }).run(j, S, pts, { k: 0.006 }); for (let i = 0; i < 10; i++) { const a = i * 0.6, r = 0.24 - i * 0.0115; c.lump(j, M.hole, [Math.cos(a) * r, Math.sin(a) * r, 0.155], [0.012, 0.012, 0.02], { k: 0.002 }); } },
  ring: (c, j) => { const pts: [number, number, number, number][] = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2; pts.push([Math.cos(a) * 0.2, -0.08 + Math.sin(a) * 0.2, 0, 0.05]); } c.run(j, stuff('e8b440', 'metal'), pts, { k: 0.004 }).beam(j, M.brass, [-0.06, 0.16, 0], [0.06, 0.16, 0], 0.035, 0.06, { k: 0.008 }).lump(j, stuff('c82840', 'wet', { under: 'ff90a0' }), [0, 0.25, 0], [0.095, 0.085, 0.08], { k: 0.004 }); },
  handle: (c, j) => { c.beam(j, M.brass, [-0.3, 0.13, -0.03], [0.3, 0.13, -0.03], 0.1, 0.03, { k: 0.02 }).run(j, M.iron, [[-0.23, 0.12, 0.04, 0.05], [-0.25, -0.08, 0.1, 0.045], [-0.14, -0.2, 0.12, 0.05], [0.14, -0.2, 0.12, 0.05], [0.25, -0.08, 0.1, 0.045], [0.23, 0.12, 0.04, 0.05]], { k: 0.01 }); for (const x of [-0.23, 0, 0.23]) c.lump(j, x ? M.dark : M.bone, [x, 0.13, 0.03], [x ? 0.045 : 0.07, x ? 0.045 : 0.07, 0.05], { k: 0.004 }); },
  shot: (c, j) => { c.lump(j, stuff('4a5260', 'metal'), [0, -0.02, 0], [0.29, 0.29, 0.29], { k: 0.01 }).lump(j, M.hole, [0.13, 0.1, 0.24], [0.06, 0.05, 0.05], { cut: true, k: 0.01 }); for (const [x, y, z] of [[-0.18, -0.14, 0.2], [-0.12, -0.21, 0.19], [-0.23, -0.05, 0.18]]) c.lump(j, M.bone, [x, y, z], [0.05, 0.045, 0.04], { k: 0.005 }).lump(j, M.hole, [x, y, z + 0.04], [0.018, 0.018, 0.02], { k: 0.002 }); },
  compass: (c, j) => { round(c, j, M.brass, [[-0.07, 0.24], [-0.05, 0.29], [0.05, 0.29], [0.07, 0.26]], TIP); round(c, j, stuff('e8dcb8', 'horn', { amp: 0.1 }), [[0.05, 0.22], [0.075, 0.21]], TIP, { k: 0.004 }); c.run(j, stuff('d03830', 'wet'), [[0, 0, 0.09, 0.035], [0.1, 0.14, 0.09, 0.012]], { k: 0.003 }).run(j, M.dark, [[0, 0, 0.09, 0.035], [-0.1, -0.14, 0.09, 0.012]], { k: 0.003 }).run(j, M.brass, [[-0.05, 0.28, 0, 0.022], [-0.05, 0.37, 0, 0.022], [0.05, 0.37, 0, 0.022], [0.05, 0.28, 0, 0.022]], { k: 0.01 }); },
  pearl: (c, j) => { const S = stuff('88787c', 'horn', { amp: 0.5 }), I = stuff('f0d0c8', 'wet'); c.lump(j, S, [0, -0.16, 0.04], [0.32, 0.1, 0.24], { k: 0.01 }).lump(j, I, [0, -0.1, 0.06], [0.26, 0.05, 0.19], { k: 0.004 }); for (let i = -2; i <= 2; i++) c.run(j, S, [[i * 0.03, -0.12, -0.14, 0.05], [i * 0.115, 0.16 - i * i * 0.022, -0.16, 0.07], [i * 0.135, 0.24 - i * i * 0.035, -0.1, 0.035]], { k: 0.012 }); c.lump(j, I, [0, 0.06, -0.09], [0.2, 0.13, 0.03], { k: 0.006 }).lump(j, stuff('2c2c44', 'wet', { under: 'a090e0' }), [0, 0.02, 0.08], [0.115, 0.115, 0.115], { k: 0.003 }); },
  kettle: (c, j) => { round(c, j, M.rust, [[-0.2, 0.2], [-0.16, 0.25], [0.02, 0.23], [0.12, 0.13], [0.16, 0.13]]); round(c, j, M.dark, [[0.14, 0.12], [0.19, 0.09]]); c.lump(j, M.dark, [0, 0.22, 0], 0.045, { k: 0.01 }).run(j, M.rust, [[0.18, -0.08, 0, 0.07], [0.32, 0.02, 0, 0.05], [0.4, 0.14, 0, 0.04]], { k: 0.03 }).run(j, M.iron, [[-0.2, 0.06, 0, 0.028], [-0.18, 0.34, 0, 0.028], [0.14, 0.34, 0, 0.028], [0.17, 0.08, 0, 0.028]], { k: 0.01 }).lump(j, M.hole, [-0.08, -0.04, 0.22], [0.05, 0.035, 0.05], { cut: true, k: 0.01 }); },
  // four strings left on it at the last count, all of them loose
  lute: (c, j) => { c.body(j, M.wood, [[0, -0.36, 0, 0.1, 0.06], [0, -0.2, 0, 0.22, 0.12], [0, 0.0, 0, 0.16, 0.09], [0, 0.12, 0, 0.06, 0.045]], { k: 0.03 }).lump(j, M.hole, [0, -0.14, 0.13], [0.065, 0.065, 0.06], { cut: true, k: 0.01 }).lump(j, M.hole, [0, -0.14, 0.055], [0.068, 0.068, 0.035], { k: 0.003 }).beam(j, M.sole, [0, 0.05, 0.03], [0, 0.46, 0.0], 0.035, 0.03, { k: 0.01 }).beam(j, M.wood, [0, 0.44, 0.0], [0, 0.58, -0.1], 0.06, 0.03, { k: 0.01 }); for (const [x, y] of [[0.08, 0.5], [-0.08, 0.53], [0.08, 0.57]]) c.lump(j, M.brass, [x, y, -0.05], 0.028, { k: 0.01 }); for (const x of [-0.02, 0.018]) c.run(j, M.enamel, [[x * 0.5, 0.42, 0.036, 0.009], [x, 0.1, 0.075, 0.009], [x * 1.4, -0.3, 0.1, 0.009]], { k: 0.002 }); },
  // what the skills found in the depths take out of the sack
  pepper: (c, j) => { const R = stuff('d83a24', 'wet'), G = stuff('4c8c3c', 'hide'); c.run(j, R, [[0.03, -0.3, 0, 0.03], [0, -0.12, 0, 0.1], [0, 0.08, 0, 0.13], [0, 0.18, 0, 0.1]], { k: 0.03 }).run(j, G, [[0, 0.22, 0, 0.06], [0.02, 0.32, 0, 0.03], [0.08, 0.38, 0, 0.025]], { k: 0.01 }); },
  log: (c, j) => { const E = stuff('e0b878', 'wood'); c.run(j, M.wood, [[-0.3, 0, 0, 0.13], [0.3, 0, 0, 0.13]], { k: 0.01, firm: true }); for (const s of [1, -1]) c.lump(j, E, [0.31 * s, 0, 0], [0.03, 0.1, 0.1], { k: 0.004 }); c.run(j, M.wood, [[0.05, 0.1, 0.02, 0.04], [0.14, 0.24, 0.03, 0.03]], { k: 0.01 }); },
  // a holy book far too big for him, open; the tin can he waters with; the heap on the plate
  book: (c, j) => {
    const K = stuff('6c2420', 'hide'), W = stuff('b89c68', 'cloth'), I = stuff('2a1c20', 'hide');
    // open, each half leaning in to the spine, pages swelling up from it
    for (const s of [1, -1]) {
      c.run(j, K, [[0.02 * s, -0.01, -0.03, 0.05], [0.44 * s, 0.05, 0.05, 0.05]], { k: 0.01 }).beam(j, K, [0.24 * s, -0.31, 0.0], [0.24 * s, 0.31, 0.0], 0.05, 0.46);
      for (const [x, z] of [[0.09, 0.07], [0.2, 0.1], [0.31, 0.085], [0.39, 0.06]]) c.beam(j, W, [x * s, -0.26, z - 0.03], [x * s, 0.26, z - 0.03], 0.07, 0.13);
      for (const [n, y] of [0.17, 0.08, -0.01, -0.1, -0.19].entries()) c.lump(j, I, [(0.23 - (n === 4 ? 0.04 : 0)) * s, y, 0.14], [n === 4 ? 0.07 : 0.12, 0.02, 0.03], { k: 0.002 });
    }
    // the spine, a great red letter and the ribbon
    c.beam(j, I, [0, -0.28, 0.06], [0, 0.28, 0.06], 0.05, 0.04).lump(j, stuff('c8302c', 'cloth'), [-0.33, 0.17, 0.14], [0.045, 0.055, 0.035], { k: 0.002 }).lump(j, stuff('c8302c', 'cloth'), [0.03, -0.34, 0.07], [0.028, 0.12, 0.012], { k: 0.002 });
  },
  can: (c, j) => { const T = stuff('4c9cc8', 'metal'); c.lump(j, T, [0, 0, 0], [0.13, 0.13, 0.11], { k: 0.01 }).run(j, T, [[0.1, 0.0, 0, 0.035], [0.3, 0.14, 0, 0.025]], { k: 0.006 }).lump(j, T, [0.32, 0.16, 0], [0.05, 0.05, 0.05], { k: 0.004 }).run(j, T, [[-0.1, 0.08, 0, 0.02], [-0.22, 0.02, 0, 0.02], [-0.12, -0.08, 0, 0.02]], { k: 0.004 }); },
  pile: (c, j) => { for (const [x, y, z, r] of [[0, 0, 0, 0.16], [0.14, -0.02, 0.04, 0.1], [-0.14, -0.02, -0.03, 0.1], [0.03, 0.12, 0, 0.1], [-0.05, 0.05, 0.1, 0.08], [0.06, 0.2, 0.02, 0.06]]) c.lump(j, M.brass, [x, y, z], [r, r * 0.6, r], { k: 0.01 }); },
  // what the saved wear: a ring on a bent wire, and a pair of wings that have seen better days
  wings: (c, j) => {
    const W = stuff('a89c8c', 'cloth'), D = stuff('7c7068', 'cloth'), rad = Math.PI / 180;
    for (const s of [1, -1]) {
      // the far one is bent halfway and hangs
      const bent = s < 0, top = bent ? 0.2 : 0.42, tip: [number, number] = bent ? [0.5, 0.02] : [0.66, 0.5];
      c.run(j, D, [[0.05 * s, 0, 0, 0.05], [0.28 * s, top, 0, 0.05], [tip[0] * s, tip[1], 0, 0.03]], { k: 0.01 });
      for (let n = 0; n < 6; n++) { const f = n / 5, x = 0.12 + (tip[0] - 0.12) * f, y = f < 0.35 ? (top * f) / 0.35 : top + ((tip[1] - top) * (f - 0.35)) / 0.65, a = (bent ? -80 + 10 * f : -75 + 62 * f) * rad, len = 0.24 + 0.16 * f; c.run(j, n % 2 ? D : W, [[x * s, y, 0.01 * n, 0.045], [(x + Math.cos(a) * len * 0.6) * s, y + Math.sin(a) * len * 0.6, 0.01 * n, 0.05], [(x + Math.cos(a) * len) * s, y + Math.sin(a) * len, 0.01 * n, 0.015]], { k: 0.004 }); }
    }
  },
  dish: (c, j) => { round(c, j, M.brass, [[-0.05, 0.1], [-0.03, 0.24], [0.02, 0.34], [0.04, 0.36]]); round(c, j, M.hole, [[0.0, 0.2], [0.012, 0.26]]); },
  nimbus: (c, j) => { const pts: [number, number, number, number][] = []; for (let i = 0; i <= 10; i++) { const a = i * 0.6283; pts.push([Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24, 0.035]); } c.run(j, stuff('ffe070', 'wet', { under: 'fff4c0' }), pts, { k: 0.004 }); c.run(j, M.iron, [[0.22, 0, 0, 0.012], [0.26, -0.14, 0, 0.012], [0.16, -0.22, 0, 0.012], [0.2, -0.36, 0, 0.012]], { k: 0.002 }); },
  // a hole in the ground with the dirt thrown up round it, a pit prop, a piece of the roof, and one reel of the machine
  burrow: (c, j) => { const D = stuff('5c4630', 'stone'); round(c, j, D, [[-0.02, 0.5], [0.05, 0.46], [0.07, 0.34]]); round(c, j, M.hole, [[0.03, 0.3], [0.075, 0.36]]); for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4; c.lump(j, D, [Math.cos(a) * 0.45, 0.05, Math.sin(a) * 0.45], [0.1, 0.07, 0.09], { k: 0.02 }); } },
  // a pit prop far too long to have been in the sack
  post: (c, j) => { const up = ['7a5a3a', '5e4630', '443426', '2c231c', '18130f', '0c0a08']; c.beam(j, M.wood, [0, -0.5, 0], [0, 1.3, 0], 0.13, 0.13); up.forEach((h, i) => c.beam(j, stuff(h, 'wood'), [0, 1.3 + i * 0.45, 0], [0, 1.75 + i * 0.45, 0], 0.13, 0.13)); for (const y of [-0.2, 0.6]) c.lump(j, M.iron, [0, y, 0], [0.085, 0.03, 0.085], { k: 0.004 }); },
  win: (c, j) => { const G = stuff('ffd040', 'lit'); c.lump(j, G, [0, 0, 0], [0.075, 0.1, 0.03], { k: 0.01 }).lump(j, stuff('fff4b0', 'lit'), [0, 0, 0.03], [0.035, 0.05, 0.015], { k: 0.006 }); },
  dud: (c, j) => { c.lump(j, stuff('5a5650', 'stone'), [0, 0, 0], [0.07, 0.095, 0.03], { k: 0.01 }); },
  thumb: (c, j) => { const S = stuff('58a83c', 'skin'); c.lump(j, S, [0, 0, 0], [0.11, 0.1, 0.09], { k: 0.03 }).run(j, S, [[0.04, 0.06, 0, 0.045], [0.05, 0.24, 0, 0.04]], { k: 0.01 }); },
  shade: (c, j) => { round(c, j, M.hole, [[0, 0.5], [0.012, 0.46]]); },
  // a one-armed bandit, and the arm is an arm
  bandit: (c, j) => { const R = stuff('b8302a', 'metal'), W = stuff('f4ecd8', 'cloth'), D = stuff('c8302c', 'wet'); c.lump(j, R, [0, -0.08, 0], [0.27, 0.4, 0.2], { k: 0.02 }).lump(j, M.brass, [0, 0.36, 0], [0.3, 0.12, 0.22], { k: 0.02 }).lump(j, M.brass, [0, -0.44, 0], [0.31, 0.08, 0.23], { k: 0.02 }).lump(j, W, [0, 0.1, 0.17], [0.22, 0.11, 0.07], { k: 0.01 }).lump(j, M.hole, [0, -0.2, 0.19], [0.14, 0.05, 0.04], { k: 0.01 }); for (const x of [-0.14, 0, 0.14]) c.lump(j, D, [x, 0.1, 0.24], [0.045, 0.06, 0.03], { k: 0.006 }); },
  // its arm, made apart so that it can be brought down and shaken: it turns about the shoulder
  crank: (c, j) => { c.run(j, M.bone, [[0, 0, 0, 0.055], [-0.18, 0.16, 0.03, 0.045], [-0.2, 0.46, 0.03, 0.045]], { k: 0.01, firm: true }).lump(j, M.brass, [0, 0, 0], [0.08, 0.08, 0.07], { k: 0.01 }).lump(j, M.bone, [-0.2, 0.54, 0.03], [0.075, 0.07, 0.06], { k: 0.01 }); for (const x of [-0.055, 0, 0.055]) c.run(j, M.bone, [[-0.2 + x, 0.58, 0.03, 0.022], [-0.2 + x * 1.5, 0.7, 0.03, 0.018]], { k: 0.004 }); },
  // a hand up through the floor, a coffin lid, and the two halves of something that is mostly mouth
  hand: (c, j) => { const G = stuff('8c9c84', 'skin'); c.run(j, G, [[0, -0.4, 0, 0.05], [0.02, -0.1, 0, 0.045], [0, 0.1, 0, 0.06]], { k: 0.006 }); for (const [x, y] of [[-0.09, 0.26], [-0.03, 0.32], [0.03, 0.32], [0.09, 0.27]]) c.run(j, G, [[x * 0.6, 0.12, 0, 0.02], [x, y - 0.06, 0, 0.018], [x * 0.8, y, 0.04, 0.014]], { k: 0.003 }); },
  // narrow at the head, wide at the shoulder and narrow again at the foot, which is how anybody knows what it is
  lid: (c, j) => {
    const K = stuff('5c4028', 'wood'), E = stuff('2c1c18', 'wood'), wide = (y: number) => (y > 0.2 ? 0.27 - (y - 0.2) * 0.5 : 0.15 + (y + 0.45) * 0.185);
    for (let n = 0; n < 9; n++) { const y = -0.4 + n * 0.1; c.beam(j, K, [-wide(y), y, 0], [wide(y), y, 0], 0.105, 0.06, { k: 0.01 }); }
    for (const s of [1, -1]) c.run(j, E, [[wide(-0.45) * s, -0.45, 0.02, 0.028], [wide(0.2) * s, 0.2, 0.02, 0.028], [wide(0.45) * s, 0.45, 0.02, 0.028]], { k: 0.004 });
    c.run(j, E, [[-wide(0.45), 0.45, 0.02, 0.028], [wide(0.45), 0.45, 0.02, 0.028]], { k: 0.004 }).run(j, E, [[-wide(-0.45), -0.45, 0.02, 0.028], [wide(-0.45), -0.45, 0.02, 0.028]], { k: 0.004 });
    c.lump(j, M.brass, [0, 0.1, 0.06], [0.028, 0.24, 0.025], { k: 0.002 }).lump(j, M.brass, [0, 0.2, 0.06], [0.12, 0.028, 0.025], { k: 0.002 });
  },
  jawUp: (c, j) => { const D = stuff('1c2830', 'wet', { under: '6c2c3c' }); c.lump(j, D, [0, 0.16, 0], [0.5, 0.2, 0.3], { k: 0.04 }); for (let i = 0; i < 7; i++) { const x = -0.42 + i * 0.14; c.run(j, M.enamel, [[x, 0.02, 0.2, 0.05], [x, -0.16 - (i % 2) * 0.05, 0.2, 0.01]], { k: 0.004 }); } },
  jawDown: (c, j) => { const D = stuff('1c2830', 'wet', { under: '6c2c3c' }); c.lump(j, D, [0, -0.16, 0], [0.5, 0.2, 0.3], { k: 0.04 }); for (let i = 0; i < 6; i++) { const x = -0.35 + i * 0.14; c.run(j, M.enamel, [[x, -0.02, 0.2, 0.05], [x, 0.15 + (i % 2) * 0.05, 0.2, 0.01]], { k: 0.004 }); } },
  slab: (c, j) => { const S = stuff('6a6660', 'stone', { moss: 0.15 }); c.lump(j, S, [0, 0, 0], [0.5, 0.22, 0.34], { k: 0.05 }).lump(j, S, [0.3, 0.1, 0.1], [0.2, 0.16, 0.18], { k: 0.04 }).lump(j, S, [-0.32, -0.05, -0.08], [0.2, 0.15, 0.2], { k: 0.04 }); },
  reel: (c, j) => { c.beam(j, M.brass, [0, -0.2, 0], [0, 0.2, 0], 0.2, 0.36).beam(j, stuff('f4ecd8', 'cloth'), [0, -0.15, 0.09], [0, 0.15, 0.09], 0.04, 0.28).lump(j, stuff('c8302c', 'wet'), [0, 0, 0.12], [0.08, 0.08, 0.03], { k: 0.006 }); },
  fireball: (c, j) => { c.lump(j, stuff('ff7a1c', 'wet', { under: 'ffe070' }), [0, 0, 0], [0.16, 0.15, 0.15], { k: 0.02 }).lump(j, stuff('ffe890', 'wet'), [0.05, 0, 0.06], [0.08, 0.08, 0.08], { k: 0.01 }).run(j, stuff('e8501c', 'wet'), [[-0.1, 0.02, 0, 0.1], [-0.3, 0.05, 0, 0.03]], { k: 0.01 }); },
  sprout: (c, j) => { const G = stuff('5ca838', 'hide'), L = stuff('86c848', 'wet'); c.run(j, G, [[0, -0.3, 0, 0.05], [0.02, -0.05, 0, 0.045], [-0.02, 0.18, 0, 0.04]], { k: 0.01 }); for (const s of [1, -1]) c.run(j, L, [[0.02 * s, 0.1, 0, 0.03], [0.16 * s, 0.22, 0, 0.09], [0.32 * s, 0.2, 0, 0.03]], { k: 0.02 }); c.lump(j, stuff('d04c8c', 'wet'), [-0.02, 0.3, 0.02], [0.07, 0.08, 0.07], { k: 0.006 }); },
  // big, ugly, and it has teeth
  bloom: (c, j) => { const P = stuff('c83c7c', 'wet', { under: 'f0a0c0' }), Y = stuff('e8c83c', 'wet'); for (let i = 0; i < 6; i++) { const a = i * 1.047; c.lump(j, P, [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0], [0.13, 0.13, 0.05], { k: 0.01 }); } c.lump(j, Y, [0, 0, 0.05], [0.12, 0.12, 0.07], { k: 0.008 }); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; c.run(j, M.enamel, [[Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.1, 0.03], [Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.19, 0.008]], { k: 0.004 }); } },
  // a post, a cross-piece, a green sack for a head with two ears, and his spare coat
  scarecrow: (c, j) => { const S = stuff('58a83c', 'skin'), R = stuff('b8362c', 'cloth'), K = stuff('8c5a34', 'jute'); c.beam(j, M.wood, [0, -0.42, 0], [0, 0.1, 0], 0.05, 0.05).beam(j, M.wood, [-0.3, 0.0, 0], [0.3, 0.0, 0], 0.05, 0.05); c.lump(j, R, [0, -0.1, 0], [0.19, 0.2, 0.13], { k: 0.02 }).lump(j, K, [-0.16, -0.06, -0.1], [0.16, 0.18, 0.13], { k: 0.02 }); for (const s of [1, -1]) c.run(j, R, [[0.1 * s, 0.02, 0, 0.07], [0.3 * s, 0.0, 0, 0.05]], { k: 0.01 }).lump(j, S, [0.33 * s, -0.01, 0], [0.045, 0.05, 0.04], { k: 0.006 }); c.lump(j, S, [0.02, 0.27, 0], [0.19, 0.16, 0.15], { k: 0.02 }).run(j, S, [[0.14, 0.24, 0.02, 0.05], [0.26, 0.22, 0.03, 0.03]], { k: 0.01 }); for (const s of [1, -1]) c.run(j, S, [[-0.02, 0.3, 0.1 * s, 0.06], [-0.2, 0.42, 0.24 * s, 0.035], [-0.36, 0.5, 0.3 * s, 0.01]], { k: 0.008 }); c.lump(j, stuff('fff4d0', 'lit'), [0.12, 0.31, 0.11], [0.04, 0.045, 0.03], { k: 0.003 }).lump(j, M.hole, [0.14, 0.31, 0.13], [0.018, 0.022, 0.012], { k: 0.002 }).beam(j, M.hole, [0.1, 0.2, 0.13], [0.2, 0.19, 0.12], 0.015, 0.01); for (const x of [-0.05, 0.05]) c.lump(j, M.brass, [x * 0.2 + 0.03, -0.1 + x, 0.13], [0.02, 0.02, 0.01], { k: 0.002 }); },
};
/** Everything small that is ever thrown, caught or dug up. */
export const PROPS = () => [...Object.keys(SMALL), 'trap'] as Prop[];
export type Prop = 'wave' | 'bill' | 'plate' | 'taper' | 'stub' | 'mound' | 'roots' | 'bottle' | 'trap' | 'candle' | 'boot' | 'skull' | 'pan' | 'fish' | 'egg' | 'cap' | 'eel' | 'penny' | 'nail' | 'flint' | 'teeth' | 'feather' | 'buttons' | 'chime' | 'puff' | 'snail' | 'beetle' | 'pyrite' | 'azurite' | 'spiral' | 'ring' | 'handle' | 'shot' | 'compass' | 'pearl' | 'jar' | 'kettle' | 'lute' | 'rat' | 'bit' | 'spike' | 'pepper' | 'log' | 'sprout' | 'bloom' | 'scarecrow' | 'fireball' | 'book' | 'can' | 'pile' | 'wings' | 'dish' | 'nimbus' | 'burrow' | 'post' | 'shade' | 'bandit' | 'crank' | 'signPlate' | 'signDrop' | 'signEel' | 'signThorn' | 'hand' | 'lid' | 'jawUp' | 'jawDown' | 'slab' | 'reel' | 'glue' | 'win' | 'dud' | 'thumb';
/** What he throws when nothing better is to hand. */
export const JUNK: Prop[] = ['boot', 'skull', 'pan', 'fish', 'kettle', 'lute'];

/** A trap's plate and its chain. */
const plate = (c: Clay, j: Joint) => { round(c, j, M.rust, [[-0.02, 0.16], [0.06, 0.14]]); c.run(j, M.iron, [[-0.44, 0.02, 0, 0.045], [0.44, 0.02, 0, 0.045]], { k: 0.01, firm: true }); for (let i = 0; i < 4; i++) c.lump(j, M.iron, [0.5 + i * 0.085, 0.03, i % 2 ? 0.03 : -0.03], [0.055, 0.035, 0.035], { k: 0.005 }); };
/** One toothed jaw, lifted that far. */
const bow = (c: Clay, j: Joint, s: number, up: number) => { const at = (k: number, y = 0, r = 0.38): V => { const q = k * Math.PI, z = Math.sin(q) * r; return [Math.cos(q) * r, y * Math.cos(up) + z * Math.sin(up), (z * Math.cos(up) - y * Math.sin(up)) * s]; }; c.run(j, M.iron, Array.from({ length: 9 }, (_, i) => [...at(i / 8), 0.036] as [number, number, number, number]), { k: 0.01 }); for (let i = 0; i < 7; i++) c.run(j, M.bone, [[...at((i + 0.5) / 7), 0.034], [...at((i + 0.5) / 7, 0.17, 0.35), 0.008]], { k: 0.01 }); };

export const prop = (id: Prop) => stocked('prop-' + id, () => small(id))();
function small(id: Prop): Model {
  const root = new Joint(), c = new Clay(root, id === 'trap' ? 0.024 : 0.022, 0.015);
  if (id === 'trap') {
    plate(c, root); const jaws = [1, -1].map((s) => { const jaw = root.joint([0, 0.03, 0]); bow(c, jaw, s, 0); return { jaw, s }; });
    // k is how far it has shut
    return { root, w: 1.5, h: 1.2, foe: true, pose({ t, anim, k }) {
      const fly = anim === 'fly'; root.position.y = fly ? 0.35 : 0.02; root.rotation.set(fly ? 0.5 : 0, fly ? t * 16 : 0.5, 0);
      for (const { jaw, s } of jaws) jaw.bend(-s * (fly ? 0.15 : 0.15 + 1.05 * k), 0, 0);
    } };
  }
  SMALL[id](c, root);
  return { root, w: 1.3, h: 1.3, foe: true, pose({ t, anim, k }) {
    // standing in something, leant by k; or on the floor, busy; otherwise in the air
    if (anim === 'sit') { root.position.y = 0.35; root.rotation.set(0, 0, k); return; }
    if (anim === 'gnaw') { root.position.y = 0.2 + Math.abs(Math.sin(t * 13)) * 0.05; root.rotation.set(0, 0, Math.sin(t * 26) * 0.09); return; }
    root.position.y = 0.35; root.rotation.set(t * 13, 0.4 + Math.sin(t * 3) * 0.3, 0);
  } };
}

/** What he drags out when the lantern is full. All of it larger than the sack, which he does not discuss. */
export type Heavy = 'bell' | 'safe' | 'anvil' | 'bath' | 'anchor' | 'stamp';
export const STOCK: Heavy[] = ['bell', 'safe', 'anvil', 'bath'];

/** The big ones, standing on the floor. A new one is another line, and its name in STOCK. */
const BIG: Record<Heavy, Make> = {
  bell: (c, j) => {
    round(c, j, M.bronze, [[0.0, 1.3], [0.12, 1.32], [0.3, 1.16], [0.6, 1.02], [1.1, 0.9], [1.4, 0.8], [1.62, 0.58], [1.74, 0.2]]); round(c, j, M.hole, [[-0.1, 1.12], [0.3, 0.98], [1.0, 0.76], [1.45, 0.4]], ID, { cut: true });
    for (const [y, r] of [[0.3, 1.18], [0.52, 1.07], [1.32, 0.87]]) round(c, j, M.brass, [[y, r], [y + 0.05, r + 0.05], [y + 0.1, r]]);
    c.run(j, M.iron, [[-0.28, 1.66, 0, 0.1], [-0.26, 1.98, 0, 0.1], [0.26, 1.98, 0, 0.1], [0.28, 1.66, 0, 0.1]], { k: 0.03 });
    // somebody's likeness on the front, and the crack that got it retired
    c.run(j, M.bone, [[0, 0.98, 0.94, 0.2], [0, 0.88, 1.0, 0.18], [0, 0.72, 1.08, 0.1]], { k: 0.04 }); for (const s of [1, -1]) c.lump(j, M.hole, [0.09 * s, 0.95, 1.13], [0.066, 0.075, 0.07], { k: 0.005 });
    c.run(j, M.hole, [[0.6, 0.0, 1.2, 0.05], [0.68, 0.3, 0.98, 0.045], [0.56, 0.6, 0.88, 0.035], [0.62, 0.9, 0.72, 0.02]], { cut: true, k: 0.01 });
  },
  safe: (c, j) => {
    c.beam(j, M.dark, [0, 0.12, 0], [0, 1.86, 0], 0.75, 0.95, { seed: 2, k: 0.02 }).beam(j, M.iron, [0, 0.3, 0.76], [0, 1.68, 0.76], 0.07, 0.76, { seed: 4, k: 0.02 }); for (const y of [0.08, 1.9]) c.beam(j, M.brass, [-1.02, y, 0], [1.02, y, 0], 0.82, 0.09, { seed: 6 + y, k: 0.02 });
    round(c, j, M.brass, [[0.8, 0.26], [0.92, 0.24]], new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0.3, 1.0, 0)); round(c, j, M.dark, [[0.9, 0.13], [0.98, 0.1]], new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0.3, 1.0, 0)); c.run(j, M.brass, [[-0.4, 0.66, 0.92, 0.07], [-0.4, 1.34, 0.92, 0.07]], { k: 0.01, firm: true });
    for (const x of [-0.8, 0.8]) for (const y of [0.32, 1.66]) c.lump(j, M.brass, [x, y, 0.8], 0.08, { k: 0.01 });
    // a corner has been tried before, with something blunt
    c.rock(j, M.rust, [0.88, 1.5, 0.62], [0.2, 0.26, 0.2], 3, { cut: true, k: 0.03 }).lump(j, M.rust, [0.72, 1.42, 0.5], [0.2, 0.24, 0.2], { k: 0.02 });
  },
  anvil: (c, j) => {
    c.beam(j, M.dark, [-0.78, 0.18, 0], [0.78, 0.18, 0], 0.52, 0.2, { seed: 1, k: 0.12 }).beam(j, M.dark, [0, 0.2, 0], [0, 1.1, 0], 0.32, 0.4, { seed: 2, k: 0.22 }).beam(j, M.iron, [-0.95, 1.22, 0], [0.75, 1.22, 0], 0.44, 0.28, { seed: 3, k: 0.12 });
    c.run(j, M.iron, [[0.6, 1.24, 0, 0.36], [1.05, 1.28, 0, 0.24], [1.5, 1.38, 0, 0.13], [1.78, 1.48, 0, 0.04]], { k: 0.1 }).beam(j, M.enamel, [-0.95, 1.52, 0], [0.7, 1.52, 0], 0.42, 0.035, { seed: 5, k: 0.01 }).lump(j, M.hole, [-0.72, 1.56, 0], [0.09, 0.1, 0.09], { cut: true, k: 0.01 });
  },
  // for the last of a big bill. The handle is worn where a much larger hand once held it
  stamp: (c, j) => {
    c.beam(j, M.fin, [0, 0.09, 0], [0, 0.2, 0], 1.16, 0.78, { seed: 3, k: 0.02 }).beam(j, M.wood, [0, 0.26, 0], [0, 0.66, 0], 1.24, 0.86, { seed: 4, k: 0.06 });
    round(c, j, M.brass, [[0.68, 0.46], [0.8, 0.44], [0.9, 0.3]]); round(c, j, M.wood, [[0.88, 0.25], [1.15, 0.2], [1.5, 0.22], [1.72, 0.36], [1.95, 0.44], [2.15, 0.38], [2.28, 0.18]]); round(c, j, M.brass, [[1.36, 0.23], [1.41, 0.27], [1.46, 0.23]]);
    for (const x of [-1, 1]) c.lump(j, M.brass, [1.06 * x, 0.46, 0.84], 0.07, { k: 0.01 }); c.beam(j, M.enamel, [0, 0.36, 0.87], [0, 0.56, 0.87], 0.62, 0.035, { seed: 5, k: 0.01 });
  },
  anchor: (c, j) => {
    c.run(j, M.rust, [[0, 0.2, 0, 0.24], [0, 1.2, 0, 0.17], [0, 2.3, 0, 0.17]], { k: 0.05 }).beam(j, M.wood, [-0.75, 1.95, 0], [0.75, 1.95, 0], 0.13, 0.12, { seed: 4, k: 0.02 }); for (const s of [1, -1]) c.run(j, M.rust, [[0, 0.16, 0, 0.25], [0.6 * s, 0.32, 0, 0.19], [1.02 * s, 0.86, 0, 0.13]], { k: 0.1 }).run(j, M.iron, [[0.78 * s, 0.74, 0, 0.18], [1.12 * s, 0.98, 0, 0.24], [1.14 * s, 1.36, 0, 0.05]], { k: 0.06, flat: [[0, 0, 1], 0.6] });
    c.run(j, M.iron, Array.from({ length: 11 }, (_, i) => { const q = i * 0.6283; return [Math.cos(q) * 0.28, 2.62 + Math.sin(q) * 0.28, 0, 0.075] as [number, number, number, number]; }), { k: 0.01 }); for (const [x, y] of [[0.14, 1.3], [-0.42, 0.34], [0.5, 1.9]]) c.run(j, M.weed, [[x, y, 0.14, 0.1], [x * 1.1, y - 0.3, 0.24, 0.08], [x, y - 0.62, 0.2, 0.02]], { k: 0.05 });
  },
  bath: (c, j) => {
    c.body(j, M.enamel, [[-1.52, 1.12, 0, 0.45, 0.32], [-1.2, 0.98, 0, 0.72, 0.52], [0, 0.94, 0, 0.8, 0.56], [1.2, 0.98, 0, 0.72, 0.52], [1.52, 1.12, 0, 0.45, 0.32]], { k: 0.05 }).body(j, M.hole, [[-1.32, 1.42, 0, 0.42, 0.3], [-0.9, 1.32, 0, 0.6, 0.46], [0.9, 1.32, 0, 0.6, 0.46], [1.32, 1.42, 0, 0.42, 0.3]], { cut: true, k: 0.02 });
    c.run(j, M.brass, Array.from({ length: 17 }, (_, i) => { const q = i * 0.3927; return [Math.cos(q) * 1.5, 1.45, Math.sin(q) * 0.74, 0.075] as [number, number, number, number]; }), { k: 0.02 }).run(j, M.brass, [[1.45, 1.4, 0, 0.09], [1.72, 1.85, 0, 0.085], [1.45, 2.12, 0, 0.08], [1.22, 1.98, 0, 0.07]], { k: 0.02 });
    for (const x of [-0.95, 0.95]) for (const z of [0.5, -0.5]) c.run(j, M.brass, [[x, 0.6, z * 0.8, 0.13], [x * 1.16, 0.32, z * 1.15, 0.1], [x * 1.1, 0.1, z * 1.1, 0.12]], { k: 0.05 });
    c.run(j, M.cloth, [[-0.5, 1.52, 0.7, 0.17], [-0.46, 1.25, 0.86, 0.17], [-0.56, 0.86, 0.88, 0.1]], { k: 0.03 }).run(j, M.wood, [[0.45, 1.35, 0.1, 0.05], [0.6, 2.1, 0.2, 0.05]], { k: 0.01, firm: true }).lump(j, M.rag, [0.62, 2.18, 0.2], [0.1, 0.18, 0.09], { k: 0.02 });
  },
};
export const heavy = (id: Heavy) => stocked('heavy-' + id, () => large(id))();
function large(id: Heavy): Model {
  const root = new Joint(); BIG[id](new Clay(root, 0.05, 0.05), root);
  // k is how far it has toppled
  return { root, w: 4.2, h: 3.4, foe: true, pose({ k }) { root.rotation.set(0, 0.45, -k * 1.1); root.position.y = 0.05 + Math.abs(Math.sin(Math.min(1, k) * 1.6)) * 0.55; } };
}

/* What he holds. Each of these is worked in clay like the rest and hung on the joint it is given: handle at the middle,
   business end along z. Named skins come ready made with a build, so none of it costs anything as the game opens. */
export const held = (name: string, on: Joint, make: Make, cell = 0.02) => { const j = new Joint(), c = new Clay(j, cell, 0.008); make(c, j); c.build(hide, name); j.userData.clay = undefined; on.add(j); return on; };
/** The same things he throws, a little smaller. */
export const bottle = (on: Joint) => held('bottle', on, SMALL.bottle), jar = (on: Joint) => held('jar', on, SMALL.jar), skull = (on: Joint) => held('skull', on, SMALL.skull);
export function trap(on: Joint) { held('trap', on, (c, j) => { plate(c, j); for (const s of [1, -1]) bow(c, j, s, 0.35); }); }

/** The lid of a cooking pot, dented by a career it was not meant for. Faces z. */
export const lid = (on: Joint) => held('lid', on, (c, j) => {
  round(c, j, M.iron, [[-0.01, 0.33], [0.025, 0.35], [0.05, 0.31], [0.1, 0.2], [0.13, 0.08]], TIP); round(c, j, M.hole, [[-0.1, 0.31], [0.02, 0.28], [0.07, 0.17]], TIP, { cut: true, k: 0.01 });
  round(c, j, M.dark, [[0.0, 0.335], [0.02, 0.365], [0.045, 0.335]], TIP); round(c, j, M.rust, [[0.06, 0.255], [0.09, 0.25], [0.1, 0.225]], TIP);
  c.lump(j, M.hole, [0.2, 0.16, 0.13], [0.1, 0.07, 0.055], { cut: true, k: 0.03, turn: [0, 0, 0.7] }).run(j, M.hole, [[-0.3, -0.12, 0.05, 0.02], [-0.16, -0.05, 0.12, 0.012]], { cut: true, k: 0.01 });
  c.run(j, M.brass, [[-0.075, 0, 0.12, 0.022], [-0.07, 0, 0.19, 0.024], [0.07, 0, 0.19, 0.024], [0.075, 0, 0.12, 0.022]], { k: 0.01 }).run(j, M.rag, [[-0.045, 0, 0.19, 0.036], [0.045, 0, 0.19, 0.036]], { k: 0.01 });
  for (let i = 0; i < 6; i++) { const q = i * 1.047 + 0.3; c.lump(j, M.brass, [Math.cos(q) * 0.3, Math.sin(q) * 0.3, 0.06], 0.022, { k: 0.005 }); }
}, 0.022);
/** Hangs from the hand by its ring. */
export const lamp = (on: Joint) => {
  held('lamp', on, (c, j) => {
    c.run(j, M.dark, [[-0.06, -0.05, 0, 0.012], [-0.05, 0.02, 0, 0.012], [0.05, 0.02, 0, 0.012], [0.06, -0.05, 0, 0.012]], { k: 0.005 }); round(c, j, M.dark, [[-0.14, 0.145], [-0.11, 0.12], [-0.07, 0.06], [-0.04, 0.03]]); round(c, j, M.brass, [[-0.45, 0.13], [-0.42, 0.145], [-0.385, 0.12]]);
    for (let i = 0; i < 4; i++) { const q = i * 1.571 + 0.78, x = Math.cos(q) * 0.115, z = Math.sin(q) * 0.115; c.run(j, M.dark, [[x, -0.4, z, 0.013], [x * 1.08, -0.27, z * 1.08, 0.013], [x, -0.13, z, 0.013]], { k: 0.005 }); }
  });
  return on.bar([0, -0.39, 0], [0, -0.14, 0], 0.085, 0.085, mat('ffb850', 5), 1, 8);
};
/** A bar of grey slate, hollowed by years of the same stroke. */
export const stone = (on: Joint, half: number) => held('stone', on, (c, j) => { c.beam(j, stuff('8f9aa0', 'stone', { amp: 0.4 }), [0, 0, -0.16], [0, 0, 0.16], 0.062, half + 0.004, { seed: 3, k: 0.012 }); }, 0.014);
export const pick = (on: Joint) => held('pick', on, (c, j) => {
  c.run(j, M.wood, [[0, 0, -0.32, 0.04], [0.008, 0, 0.0, 0.032], [-0.006, 0, 0.4, 0.034], [0, 0, 0.86, 0.04]], { k: 0.01 }).run(j, M.rag, [[0, 0, -0.2, 0.046], [0.004, 0, -0.04, 0.044]], { k: 0.01 });
  // forged, and sharpened more often on one side than the other
  for (const s of [1, -1]) c.run(j, M.iron, [[0, 0, 0.8, 0.07], [0, 0.17 * s, 0.79, 0.05], [0, 0.32 * s, 0.745, 0.032], [0, 0.43 * s, 0.7, 0.008]], { k: 0.02 }); c.beam(j, M.dark, [-0.055, 0, 0.8], [0.055, 0, 0.8], 0.07, 0.08, { seed: 2, k: 0.015 });
});
export const hammer = (on: Joint) => held('hammer', on, (c, j) => {
  c.run(j, M.wood, [[0, 0, -0.14, 0.036], [0.006, 0, 0.06, 0.028], [0, 0, 0.5, 0.032]], { k: 0.01 }).run(j, M.hide, [[0, 0, -0.1, 0.04], [0.004, 0, 0.04, 0.036]], { k: 0.01 });
  c.beam(j, M.dark, [0, -0.12, 0.5], [0, 0.12, 0.5], 0.062, 0.068, { seed: 1, k: 0.03 }); for (const s of [1, -1]) c.beam(j, M.iron, [0, 0.105 * s, 0.5], [0, 0.17 * s, 0.5], 0.08, 0.084, { seed: 2 + s, k: 0.015 }); c.lump(j, M.brass, [0, 0, 0.58], [0.03, 0.04, 0.025], { k: 0.01 });
});
/** A ladle for a pot his size: an oar with a bowl on the end. */
export const ladle = (on: Joint) => held('ladle', on, (c, j) => {
  c.run(j, M.wood, [[0, 0, -0.34, 0.044], [0.008, 0, 0.0, 0.032], [0, 0, 0.6, 0.034]], { k: 0.01 }).run(j, M.rag, [[0, 0, -0.22, 0.046], [0.004, 0, -0.06, 0.044]], { k: 0.01 });
  c.body(j, M.wood, [[0, 0, 0.56, 0.04, 0.034], [0, 0, 0.7, 0.13, 0.04], [0, 0, 0.84, 0.12, 0.036], [0, 0, 0.92, 0.05, 0.03]], { k: 0.012 });
});
/** A square of somebody's coat, already sewn on once before. */
export const scrap = (on: Joint) => held('scrap', on, (c, j) => {
  c.beam(j, M.cloth, [0, -0.14, 0], [0, 0.14, 0], 0.026, 0.16, { seed: 8, k: 0.02 }).beam(j, stuff('5a7458', 'hide'), [0.06, -0.09, 0.012], [0.05, 0.05, 0.012], 0.026, 0.07, { seed: 3, k: 0.008 });
  for (const [x, y, u, w] of [[-0.16, 0.08, 1, 0], [-0.16, -0.06, 1, 0], [0.16, 0.08, 1, 0], [0.16, -0.06, 1, 0], [-0.06, 0.14, 0, 1], [0.07, 0.14, 0, 1], [-0.012, -0.02, 1, 0], [0.13, -0.02, 1, 0]]) c.run(j, M.enamel, [[x - 0.03 * u, y - 0.03 * w, 0.03, 0.01], [x + 0.03 * u, y + 0.03 * w, 0.03, 0.01]], { k: 0.003 });
}, 0.016);
/** A blacksmith's bellows, nozzle along z. The leather swells (`puff`, scaled in y) as the two boards part. */
export function bellows(on: Joint): { puff: Joint; boards: Joint[] } {
  held('nozzle', on, (c, j) => { c.run(j, M.brass, [[0, 0, 0.24, 0.075], [0, 0, 0.36, 0.045], [0, 0, 0.5, 0.034], [0, 0, 0.53, 0.042]], { k: 0.01 }).run(j, M.dark, [[0, 0, 0.27, 0.08], [0, 0, 0.3, 0.074]], { k: 0.01 }).lump(j, M.hole, [0, 0, 0.57], [0.022, 0.022, 0.05], { cut: true, k: 0.005 }); });
  const puff = held('puff', on.joint([0, 0, 0]), (c, j) => {
    // pleats: each fold of leather stands out past the crease beside it
    for (let i = 0; i < 4; i++) { const y = (i - 1.5) * 0.058, w = 0.155 + (i % 2) * 0.014; c.body(j, i % 2 ? M.cloth : stuff('7a2820', 'hide'), [[0, y, 0.25, 0.04, 0.03], [0, y, 0.12, w * 0.72, 0.034], [0, y, -0.03, w, 0.036], [0, y, -0.15, w * 0.7, 0.03]], { k: 0.012 }); }
  });
  const boards = [1, -1].map((s) => held(s > 0 ? 'board' : 'board2', on.joint([0, 0.1 * s, 0.26]), (c, j) => {
    c.body(j, M.wood, [[0, 0, 0.0, 0.06, 0.028], [0, 0, -0.12, 0.13, 0.028], [0, 0, -0.27, 0.18, 0.028], [0, 0, -0.42, 0.13, 0.028], [0, 0, -0.48, 0.045, 0.03]], { k: 0.01, firm: true }).run(j, M.wood, [[0, 0, -0.46, 0.036], [0, 0, -0.54, 0.032], [0, 0, -0.62, 0.042]], { k: 0.015 });
    c.run(j, M.hole, [[0.07, 0.03 * s, -0.1, 0.008], [0.075, 0.03 * s, -0.4, 0.008]], { cut: true, k: 0.004 }).run(j, M.hole, [[-0.06, 0.03 * s, -0.14, 0.008], [-0.065, 0.03 * s, -0.38, 0.008]], { cut: true, k: 0.004 });
    for (const [x, z] of [[0.07, -0.06], [-0.07, -0.06], [0.155, -0.26], [-0.155, -0.26], [0.1, -0.42], [-0.1, -0.42]]) c.lump(j, M.brass, [x, 0.027 * s, z], [0.02, 0.014, 0.02], { k: 0.004 });
  }));
  return { puff, boards };
}
