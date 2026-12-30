import * as THREE from 'three';
import { Clay, stuff } from './clay';
import { Joint, mat, type Model, type Pose } from './rig';
import { Solid } from './solid';

/* Things that come out of the sack and leave it at speed. What he holds is drawn with him; what he has let go of is
   modelled in clay and painted like the foes, so it is made of the same pixels as whatever it hits. */

const iron = mat('5c6068', 4), rust = mat('8a5a40', 4), bone = mat('c8b890', 2), black = mat('0a080a'), glass = mat('4c7a5c', 4), rag = mat('9a8c6c', 3), flame = mat('ffa838', 5);

export function bottle(on: Joint) {
  on.bar([0, -0.15, 0], [0, 0.06, 0], 0.1, 0.1, glass, 1, 8).bar([0, 0.06, 0], [0, 0.13, 0], 0.1, 0.035, glass, 1, 8).bar([0, 0.13, 0], [0, 0.21, 0], 0.035, 0.035, glass, 1, 6);
  return on.limb([[0, 0.2, 0], [0.03, 0.27, 0]], [0.035, 0.03], rag).ball([0.03, 0.33, 0], [0.065, 0.1, 0.065], flame);
}
/** An iron pot of live coals with its lid tied on. */
export const jar = (on: Joint) => on.ball([0, 0, 0], [0.24, 0.22, 0.24], iron).bar([0, 0.16, 0], [0, 0.28, 0], 0.15, 0.19, rust, 1, 9).ball([0.12, 0.02, 0.17], [0.07, 0.1, 0.06], flame).ball([-0.13, -0.03, 0.17], [0.05, 0.09, 0.05], flame).ball([0, 0.34, 0], [0.13, 0.17, 0.13], flame).ball([0, 0.02, -0.2], [0.09, 0.1, 0.05], flame);
export const skull = (on: Joint) => on.ball([0, 0.04, 0], [0.16, 0.16, 0.18], bone).box([0, -0.12, 0.08], [0.17, 0.1, 0.14], bone).ball([0.065, 0.02, 0.155], 0.045, black).ball([-0.065, 0.02, 0.155], 0.045, black);
/** Two toothed jaws on a plate. Returns the jaws, so they can snap. */
export function trap(on: Joint) {
  on.bar([0, 0, 0], [0, 0.04, 0], 0.13, 0.13, rust, 1, 8).bar([-0.4, 0.02, 0], [0.4, 0.02, 0], 0.03, 0.03, iron);
  for (let i = 0; i < 4; i++) on.ball([0.46 + i * 0.07, 0.03, i % 2 ? 0.03 : -0.02], 0.04, iron);
  return [1, -1].map((s) => {
    const jaw = on.joint([0, 0.03, 0]);
    for (let i = 0; i < 8; i++) {
      const p = (k: number): [number, number, number] => { const q = (k / 8) * Math.PI; return [Math.cos(q) * 0.36, 0, Math.sin(q) * 0.36 * s]; }, a = p(i), b = p(i + 1), m = p(i + 0.5);
      jaw.bar(a, b, 0.034, 0.034, iron).bar(m, [m[0] * 0.95, 0.13, m[2] * 0.95], 0.032, 0.002, bone);
    }
    return { jaw, s };
  });
}

/** Something thrown. Anything given to this gets the paint, and the light of the place it is in. */
export class Thing {
  private solid: Solid; readonly mesh: THREE.Group; readonly u: Solid['u'];
  constructor(model: Model) { this.solid = new Solid(model, 1, false); this.mesh = this.solid.mesh; this.u = this.solid.u; }
  pose(turn: number, p: Pose) { this.solid.show(turn, p); }
}

type V = [number, number, number];
type Make = (c: Clay, j: Joint) => void;
const M = { iron: stuff('6c7484', 'metal'), dark: stuff('3c3c48', 'metal'), rust: stuff('9c5834', 'metal'), brass: stuff('c8923c', 'metal'), bronze: stuff('5f8468', 'metal'), bone: stuff('dcc894', 'horn', { amp: 0.4 }), hole: stuff('140e14', 'hide', { amp: 0 }), hide: stuff('8c5432', 'hide'), sole: stuff('30242a', 'hide'), rag: stuff('b8a078', 'hide'), glass: stuff('4f9468', 'wet'), scale: stuff('6c9ca4', 'wet', { under: 'd8d0a4' }), fin: stuff('b4604c', 'wet'), wood: stuff('8c5c34', 'wood'), enamel: stuff('d4ccb0', 'horn', { amp: 0.5 }), weed: stuff('4c7844', 'hide'), cloth: stuff('9c3428', 'hide') };
const ID = new THREE.Matrix4(), round = (c: Clay, j: Joint, m: (typeof M)['iron'], rings: [number, number][], at = ID, o: { cut?: boolean; k?: number } = {}) => c.lathe(j, m, rings.map(([y, r]) => [y, r, r, -r]), at, 20, 0.03, { k: 0.02, firm: true, ...o });
const TIP = new THREE.Matrix4().makeRotationX(Math.PI / 2);

/** What there is, and how each is made: gripped nowhere, about half a unit across, facing +z. To add one, add a line here and,
    if it is only rubbish, its name to JUNK. */
const SMALL: Record<Exclude<Prop, 'trap'>, Make> = {
  bottle: (c, j) => { round(c, j, M.glass, [[-0.2, 0.12], [-0.17, 0.14], [0.05, 0.14], [0.13, 0.07], [0.17, 0.05], [0.25, 0.05]]); c.run(j, M.rag, [[0, 0.22, 0, 0.05], [0.02, 0.3, 0.01, 0.045], [0.08, 0.34, 0.03, 0.025]], { k: 0.02 }); j.ball([0.03, 0.4, 0], [0.08, 0.12, 0.08], flame); },
  jar: (c, j) => { round(c, j, M.dark, [[-0.24, 0.12], [-0.2, 0.2], [-0.05, 0.27], [0.08, 0.25], [0.15, 0.17], [0.19, 0.2], [0.23, 0.2]]); for (const [x, y] of [[0.13, 0.0], [-0.12, -0.06], [0.0, 0.05]]) c.lump(j, M.hole, [x, y, 0.25], [0.055, 0.07, 0.08], { cut: true, k: 0.01 }); j.ball([0, 0, 0.06], [0.2, 0.15, 0.17], flame).ball([0, 0.26, 0], [0.15, 0.12, 0.15], flame); c.run(j, M.rust, [[-0.26, 0.06, 0, 0.025], [-0.2, 0.34, 0, 0.025], [0.2, 0.34, 0, 0.025], [0.26, 0.06, 0, 0.025]], { k: 0.01 }); },
  // laces gone, sole talking
  boot: (c, j) => { c.run(j, M.hide, [[0, 0.26, -0.08, 0.13], [0, 0.08, -0.08, 0.115], [0, -0.08, -0.05, 0.12], [0, -0.13, 0.1, 0.105], [0, -0.13, 0.24, 0.1]], { k: 0.05 }).lump(j, M.hole, [0, 0.36, -0.08], [0.09, 0.12, 0.09], { cut: true, k: 0.015 }).run(j, M.rag, [[0.13, 0.26, -0.08, 0.035], [0, 0.27, 0.05, 0.035], [-0.13, 0.25, -0.08, 0.035]], { k: 0.02 }).run(j, M.sole, [[0, -0.23, -0.16, 0.085], [0, -0.23, 0.0, 0.07], [0, -0.25, 0.14, 0.09], [0, -0.3, 0.32, 0.06]], { k: 0.01, flat: [[0, 1, 0], 0.5] }).lump(j, M.sole, [0, -0.25, -0.13], [0.09, 0.06, 0.08], { k: 0.01 }); for (const y of [0.1, 0.0]) c.run(j, M.rag, [[-0.07, y, 0.03, 0.018], [0.07, y + 0.03, 0.03, 0.018]], { k: 0.01 }); },
  skull: (c, j) => { c.run(j, M.bone, [[0, 0.08, -0.06, 0.19], [0, 0.06, 0.05, 0.175], [0, -0.07, 0.1, 0.1]], { k: 0.05 }).run(j, M.bone, [[-0.1, -0.12, -0.02, 0.035], [-0.07, -0.21, 0.12, 0.045], [0.07, -0.21, 0.12, 0.045], [0.1, -0.12, -0.02, 0.035]], { k: 0.02 }); for (const s of [1, -1]) c.lump(j, M.hole, [0.083 * s, 0.03, 0.2], [0.06, 0.062, 0.08], { cut: true, k: 0.015 }); c.lump(j, M.hole, [0, -0.07, 0.2], [0.025, 0.035, 0.05], { cut: true, k: 0.01 }); for (const x of [-0.055, 0, 0.055]) c.lump(j, M.bone, [x, -0.14, 0.17], [0.022, 0.035, 0.025], { k: 0.005 }); },
  pan: (c, j) => { round(c, j, M.dark, [[-0.05, 0.22], [0.0, 0.27], [0.06, 0.29]], TIP); round(c, j, M.hole, [[0.0, 0.22], [0.12, 0.25]], TIP, { cut: true, k: 0.01 }); c.run(j, M.iron, [[0, -0.27, 0.02, 0.04], [0, -0.45, 0.0, 0.035], [0, -0.66, 0.02, 0.045]], { k: 0.02 }).lump(j, M.enamel, [0.04, 0.02, 0.0], [0.12, 0.1, 0.03], { k: 0.01 }).lump(j, M.brass, [0.05, 0.03, 0.03], [0.045, 0.045, 0.03], { k: 0.005 }); },
  fish: (c, j) => { c.body(j, M.scale, [[0, 0, -0.32, 0.03, 0.05], [0, 0, -0.16, 0.07, 0.11], [0, 0.01, 0.04, 0.1, 0.16], [0, 0, 0.24, 0.08, 0.11], [0, -0.01, 0.34, 0.03, 0.04]], { k: 0.03 }); const F = (a: V, b: V, r: number) => c.run(j, M.fin, [[...a, r], [...b, r * 0.6]], { k: 0.03, flat: [[1, 0, 0], 0.4] }); F([0, 0, -0.3], [0, 0.17, -0.5], 0.06); F([0, 0, -0.3], [0, -0.17, -0.5], 0.06); F([0, 0.13, 0.04], [0, 0.23, -0.1], 0.055); F([0, -0.13, 0.05], [0, -0.21, -0.05], 0.045); for (const s of [1, -1]) c.lump(j, M.enamel, [0.075 * s, 0.035, 0.22], 0.04, { k: 0.005 }).lump(j, M.hole, [0.11 * s, 0.035, 0.225], 0.02, { k: 0.003 }); },
  kettle: (c, j) => { round(c, j, M.rust, [[-0.2, 0.2], [-0.16, 0.25], [0.02, 0.23], [0.12, 0.13], [0.16, 0.13]]); round(c, j, M.dark, [[0.14, 0.12], [0.19, 0.09]]); c.lump(j, M.dark, [0, 0.22, 0], 0.045, { k: 0.01 }).run(j, M.rust, [[0.18, -0.08, 0, 0.07], [0.32, 0.02, 0, 0.05], [0.4, 0.14, 0, 0.04]], { k: 0.03 }).run(j, M.iron, [[-0.2, 0.06, 0, 0.028], [-0.18, 0.34, 0, 0.028], [0.14, 0.34, 0, 0.028], [0.17, 0.08, 0, 0.028]], { k: 0.01 }).lump(j, M.hole, [-0.08, -0.04, 0.22], [0.05, 0.035, 0.05], { cut: true, k: 0.01 }); },
  // four strings left on it at the last count, all of them loose
  lute: (c, j) => { c.body(j, M.wood, [[0, -0.36, 0, 0.1, 0.06], [0, -0.2, 0, 0.22, 0.12], [0, 0.0, 0, 0.16, 0.09], [0, 0.12, 0, 0.06, 0.045]], { k: 0.03 }).lump(j, M.hole, [0, -0.14, 0.13], [0.065, 0.065, 0.06], { cut: true, k: 0.01 }).beam(j, M.sole, [0, 0.05, 0.03], [0, 0.46, 0.0], 0.035, 0.03, { k: 0.01 }).beam(j, M.wood, [0, 0.44, 0.0], [0, 0.58, -0.1], 0.06, 0.03, { k: 0.01 }); for (const [x, y] of [[0.08, 0.5], [-0.08, 0.53], [0.08, 0.57]]) c.lump(j, M.brass, [x, y, -0.05], 0.028, { k: 0.01 }); c.run(j, M.enamel, [[0.02, 0.44, 0.03, 0.01], [0.13, 0.16, 0.14, 0.01], [0.2, -0.1, 0.2, 0.01]], { k: 0.002 }); },
};
export type Prop = 'bottle' | 'trap' | 'boot' | 'skull' | 'pan' | 'fish' | 'jar' | 'kettle' | 'lute';
/** What he throws when nothing better is to hand. */
export const JUNK: Prop[] = ['boot', 'skull', 'pan', 'fish', 'kettle', 'lute'];

export function prop(id: Prop): Model {
  const root = new Joint([0, 0.35, 0]), c = new Clay(root, id === 'trap' ? 0.024 : 0.022, 0.015);
  if (id === 'trap') {
    round(c, root, M.rust, [[-0.02, 0.16], [0.06, 0.14]]); c.run(root, M.iron, [[-0.44, 0.02, 0, 0.045], [0.44, 0.02, 0, 0.045]], { k: 0.01, firm: true }); for (let i = 0; i < 4; i++) c.lump(root, M.iron, [0.5 + i * 0.085, 0.03, i % 2 ? 0.03 : -0.03], [0.055, 0.035, 0.035], { k: 0.005 });
    const jaws = [1, -1].map((s) => { const jaw = root.joint([0, 0.03, 0]), at = (k: number, y = 0, r = 0.38): V => { const q = k * Math.PI; return [Math.cos(q) * r, y, Math.sin(q) * r * s]; }; c.run(jaw, M.iron, Array.from({ length: 9 }, (_, i) => [...at(i / 8), 0.036] as [number, number, number, number]), { k: 0.01 }); for (let i = 0; i < 7; i++) c.run(jaw, M.bone, [[...at((i + 0.5) / 7), 0.034], [...at((i + 0.5) / 7, 0.17, 0.35), 0.008]], { k: 0.01 }); return { jaw, s }; });
    // k is how far it has shut
    return { root, w: 1.5, h: 1.2, foe: true, pose({ t, anim, k }) {
      const fly = anim === 'fly'; root.position.y = fly ? 0.35 : 0.02; root.rotation.set(fly ? 0.5 : 0, fly ? t * 16 : 0.5, 0);
      for (const { jaw, s } of jaws) jaw.bend(-s * (fly ? 0.15 : 0.15 + 1.05 * k), 0, 0);
    } };
  }
  SMALL[id](c, root);
  return { root, w: 1.3, h: 1.3, foe: true, pose({ t }) { root.rotation.set(t * 13, 0.4 + Math.sin(t * 3) * 0.3, 0); } };
}

/** What he drags out when the lantern is full. All of it larger than the sack, which he does not discuss. */
export type Heavy = 'bell' | 'safe' | 'anvil' | 'bath' | 'anchor';
export const STOCK: Heavy[] = ['bell', 'safe', 'anvil', 'bath'];

/** The big ones, standing on the floor. A new one is another line, and its name in STOCK. */
const BIG: Record<Heavy, Make> = {
  bell: (c, j) => {
    round(c, j, M.bronze, [[0.0, 1.3], [0.12, 1.32], [0.3, 1.16], [0.6, 1.02], [1.1, 0.9], [1.4, 0.8], [1.62, 0.58], [1.74, 0.2]]); round(c, j, M.hole, [[-0.1, 1.12], [0.3, 0.98], [1.0, 0.76], [1.45, 0.4]], ID, { cut: true });
    for (const [y, r] of [[0.3, 1.18], [0.52, 1.07], [1.32, 0.87]]) round(c, j, M.brass, [[y, r], [y + 0.05, r + 0.05], [y + 0.1, r]]);
    c.run(j, M.iron, [[-0.28, 1.66, 0, 0.1], [-0.26, 1.98, 0, 0.1], [0.26, 1.98, 0, 0.1], [0.28, 1.66, 0, 0.1]], { k: 0.03 });
    // somebody's likeness on the front, and the crack that got it retired
    c.run(j, M.bone, [[0, 0.98, 0.94, 0.2], [0, 0.88, 1.0, 0.18], [0, 0.72, 1.08, 0.1]], { k: 0.04 }); for (const s of [1, -1]) c.lump(j, M.hole, [0.09 * s, 0.92, 1.16], [0.06, 0.07, 0.08], { cut: true, k: 0.02 });
    c.run(j, M.hole, [[0.6, 0.0, 1.2, 0.05], [0.68, 0.3, 0.98, 0.045], [0.56, 0.6, 0.88, 0.035], [0.62, 0.9, 0.72, 0.02]], { cut: true, k: 0.01 });
  },
  safe: (c, j) => {
    c.beam(j, M.dark, [0, 0.12, 0], [0, 1.86, 0], 0.95, 0.75, { seed: 2, k: 0.02 }).beam(j, M.iron, [0, 0.3, 0.76], [0, 1.68, 0.76], 0.76, 0.07, { seed: 4, k: 0.02 }); for (const y of [0.08, 1.9]) c.beam(j, M.brass, [-1.02, y, 0], [1.02, y, 0], 0.09, 0.82, { seed: 6 + y, k: 0.02 });
    round(c, j, M.brass, [[0.8, 0.26], [0.92, 0.24]], new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0.3, 1.0, 0)); round(c, j, M.dark, [[0.9, 0.13], [0.98, 0.1]], new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0.3, 1.0, 0)); c.run(j, M.brass, [[-0.4, 0.66, 0.92, 0.07], [-0.4, 1.34, 0.92, 0.07]], { k: 0.01, firm: true });
    for (const x of [-0.8, 0.8]) for (const y of [0.32, 1.66]) c.lump(j, M.brass, [x, y, 0.8], 0.08, { k: 0.01 });
    // a corner has been tried before, with something blunt
    c.rock(j, M.rust, [0.88, 1.5, 0.62], [0.2, 0.26, 0.2], 3, { cut: true, k: 0.03 }).lump(j, M.rust, [0.72, 1.42, 0.5], [0.2, 0.24, 0.2], { k: 0.02 });
  },
  anvil: (c, j) => {
    c.beam(j, M.dark, [-0.78, 0.18, 0], [0.78, 0.18, 0], 0.2, 0.52, { seed: 1, k: 0.12 }).beam(j, M.dark, [0, 0.2, 0], [0, 1.1, 0], 0.4, 0.32, { seed: 2, k: 0.22 }).beam(j, M.iron, [-0.95, 1.22, 0], [0.75, 1.22, 0], 0.28, 0.44, { seed: 3, k: 0.12 });
    c.run(j, M.iron, [[0.6, 1.24, 0, 0.36], [1.05, 1.28, 0, 0.24], [1.5, 1.38, 0, 0.13], [1.78, 1.48, 0, 0.04]], { k: 0.1 }).beam(j, M.enamel, [-0.95, 1.52, 0], [0.7, 1.52, 0], 0.035, 0.42, { seed: 5, k: 0.01 }).lump(j, M.hole, [-0.72, 1.56, 0], [0.09, 0.1, 0.09], { cut: true, k: 0.01 });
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
export function heavy(id: Heavy): Model {
  const root = new Joint([0, 0.05, 0]); BIG[id](new Clay(root, 0.05, 0.05), root);
  // k is how far it has toppled
  return { root, w: 4.2, h: 3.4, foe: true, pose({ k }) { root.rotation.set(0, 0.45, -k * 1.1); root.position.y = 0.05 + Math.abs(Math.sin(Math.min(1, k) * 1.6)) * 0.55; } };
}
