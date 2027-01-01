import type { GearId, WeaponId } from '../sim/data';
import { Clay, stuff } from './clay';
import type { Bones } from './goblin-bones';
import type { Bar } from './dodge';
import { hide } from './hide';
import { Joint, mat } from './rig';

/* What he wears and carries. Each piece is hung from a slot on his skeleton, or bends with the same bones, and none of
   it is part of him: put any one on in place of another and every move still works. */

const strap = mat('54402e', 1), wood = mat('4c3626', 3), iron = mat('5a5c5e', 4), rag = mat('847a60', 3), cloth = mat('4e3a34', 3);

/** All that a bag needs of whoever carries it. */
type Carrier = { swing: Joint; lamp: Joint; slots: { bag: Joint } };
/** On his back. Each says how far his ears must keep off it. */
export const BAGS = {
  sack(b: Carrier): Bar[] {
    // the sack is a skin of its own, so another can be hung in its place
    const sack = new Joint(), clay = new Clay(sack, 0.034, 0.03), jute = stuff('5c4a36', 'jute', { under: '40301f', amp: 0.7 }), light = stuff('947a54', 'hide', { amp: 0.4 }), cord = rag;
    clay.lump(sack, jute, [0, -0.08, -0.33], [0.36, 0.36, 0.31], { k: 0.08 }).lump(sack, jute, [0.05, -0.24, -0.36], [0.37, 0.27, 0.31], { k: 0.1 });
    // what is in it is nobody's business, but some of it has corners
    clay.lump(sack, jute, [-0.22, 0.07, -0.38], [0.17, 0.16, 0.18], { k: 0.07, turn: [0.3, 0.4, 0.6] }).lump(sack, jute, [0.24, 0.02, -0.48], [0.16, 0.13, 0.17], { k: 0.06, turn: [0.2, 0, -0.5] }).lump(sack, jute, [-0.16, -0.28, -0.53], [0.16, 0.17, 0.14], { k: 0.06 });
    clay.run(sack, jute, [[0.06, 0.12, -0.26, 0.24], [0.22, 0.14, -0.14, 0.12], [0.305, 0.13, -0.01, 0.06], [0.345, 0.095, 0.08, 0.05], [0.365, 0.02, 0.14, 0.078], [0.375, -0.05, 0.165, 0.092]], { k: 0.06 }).run(sack, light, [[0.377, -0.085, 0.172, 0.062], [0.372, -0.04, 0.16, 0.045]], { cut: true, k: 0.02 });
    for (const q of [-1.1, -0.35, 0.45, 1.2]) clay.run(sack, jute, [[0.2 + 0.04 * Math.sin(q), 0.22, -0.14 - 0.08 * Math.cos(q), 0.012], [0.08 + 0.2 * Math.sin(q), 0.22, -0.3 - 0.2 * Math.cos(q), 0.022], [0.03 + 0.36 * Math.sin(q), -0.05, -0.34 - 0.3 * Math.cos(q), 0.01]], { cut: true, k: 0.04 });
    clay.build(hide, 'sack'); sack.ball([0.32, 0.122, 0.02], [0.068, 0.07, 0.03], cord).box([-0.2, -0.1, -0.645], [0.19, 0.17, 0.03], mat('505a56', 3), [0.1, 0.5, 0.12]).box([0.25, -0.26, -0.6], [0.17, 0.2, 0.03], mat('642e26', 3), [0.15, -0.6, -0.1]);
    sack.bar([-0.1, 0.2, -0.3], [-0.4, 0.3, -0.24], 0.022, 0.016, wood); b.swing.add(sack);
    b.lamp.position.set(-0.4, 0.3, -0.24); lantern(b);
    for (const x of [1, -1]) straps(b, x);
    return [[b.swing, [0, -0.08, -0.34], [0, 0, -0.34], 0.33], [b.swing, [0.2, 0.15, -0.18], [0.3, 0.13, -0.02], 0.09], [b.swing, [0.33, 0.1, 0.05], [0.36, 0.02, 0.13], 0.07], [b.lamp, [0, 0, 0], [0, -0.2, 0], 0.06], [b.swing, [-0.1, 0.2, -0.3], [-0.4, 0.3, -0.24], 0.03]];
  },
  /** Somebody's sea chest, with the lid roped down. */
  chest(b: Bones): Bar[] {
    const s = b.swing, plank = mat('6a4a30', 9), brass = mat('b08a48', 4);
    s.box([0, -0.1, -0.24], [0.62, 0.42, 0.34], plank).bar([-0.31, 0.11, -0.24], [0.31, 0.11, -0.24], 0.17, 0.17, plank, 1, 10);
    for (const x of [-0.24, 0.24]) s.box([x, -0.1, -0.24], [0.06, 0.44, 0.36], iron).bar([x - 0.03, 0.11, -0.24], [x + 0.03, 0.11, -0.24], 0.185, 0.185, iron, 1, 10);
    s.box([0, 0.08, -0.425], [0.1, 0.13, 0.03], brass); s.limb([[0.2, 0.2, -0.16], [0.28, 0.16, -0.02], [0.35, 0.09, 0.08], [0.37, -0.06, 0.1]], [0.03, 0.03, 0.035, 0.04], rag);
    b.lamp.position.set(-0.36, 0.2, -0.24); lantern(b);
    for (const x of [1, -1]) straps(b, x);
    return [[s, [-0.24, 0, -0.24], [0.24, 0, -0.24], 0.27], [b.lamp, [0, 0, 0], [0, -0.2, 0], 0.06]];
  },
};
function lantern(b: Carrier) {
  const glow = mat('ffb048', 5);
  b.lamp.bar([0, 0, 0], [0, -0.07, 0], 0.008, 0.008, iron).bar([0, -0.07, 0], [0, -0.1, 0], 0.03, 0.055, iron, 1, 6).bar([0, -0.1, 0], [0, -0.2, 0], 0.042, 0.042, glow, 1, 6).bar([0, -0.2, 0], [0, -0.225, 0], 0.056, 0.05, iron, 1, 6);
}
const straps = (b: Carrier, x: number) => b.slots.bag.limb([[0.13 * x, 0.12, -0.05], [0.14 * x, 0.14, 0.09], [0.14 * x, 0.075, 0.26], [0.15 * x, -0.05, 0.3], [0.2 * x, -0.15, 0.19], [0.2 * x, -0.13, 0.03]], [0.026, 0.026, 0.026, 0.026, 0.024, 0.022], strap);
/** On his body. */
export const CLOTHES = {
  rag(b: Bones) {
    const { hips } = b;
    const belt = hips.joint([0, 0.03, 0]); belt.bar([0, -0.02, 0], [0, 0.03, 0], 0.156, 0.15, strap, 0.78, 12);
    for (let i = 0; i < 11; i++) { const q = (i / 11) * 6.283, x = Math.sin(q), z = Math.cos(q), l = (z > 0.8 ? 0.3 : Math.abs(x) > 0.7 ? 0.1 : 0.17) + 0.03 * ((i * 7) % 3); const j = belt.joint([x * 0.14, 0, z * 0.108], [0, q, 0]); j.name = 'flap'; b.flaps.push(j); j.plate([[-0.052, 0.02], [0.052, 0.02], [0.06, -l * 0.75], [0.015, -l], [-0.03, -l * 0.86], [-0.06, -l * 0.8]], 0.014, i % 3 ? cloth : rag, [0, 0, 0.012], [-0.16, 0, 0]); }
  },
  /** What he sets out in: a gentleman's tailcoat, dyed merchant red and trimmed with brass he polished himself, worn open over the rag. Red and gold are his alone, so the eye finds him in any fight. */
  red(b: Bones) {
    CLOTHES.rag(b); const S = (c: string) => stuff(c, 'hide', { amp: 0.2 }), RED = '6c2424', wool = S(RED), { hips, waist, chest } = b, c = new Clay(b.root, 0.022, 0.006), brass = mat('d8a040', 4), trim = mat('c08c38');
    c.body(hips, wool, [[0, -0.06, 0, 0.185, 0.155], [0, 0.03, 0, 0.176, 0.142]], { k: 0.04 }).body(waist, wool, [[0, -0.05, 0, 0.16, 0.124], [0, 0.05, 0.002, 0.165, 0.128], [0, 0.13, 0, 0.19, 0.142]], { k: 0.04 }).body(chest, wool, [[0, -0.05, 0, 0.19, 0.142], [0, 0.05, -0.004, 0.25, 0.166], [0, 0.13, -0.01, 0.24, 0.148], [0, 0.19, -0.01, 0.13, 0.11]], { k: 0.04 });
    for (const a of [b.L, b.R]) c.lump(a.collar, wool, [0.216 * a.s, 0, 0], [0.112, 0.112, 0.112], { k: 0.02 }).run(a.up, wool, [[0, 0, 0, 0.1], [0, -0.12, 0.004, 0.092], [0, -0.22, 0.004, 0.088]], { k: 0.02 }).run(a.fore, wool, [[0, 0, 0, 0.08], [0, -0.1, 0.004, 0.09]], { k: 0.02 });
    // left open down the front
    c.run(chest, wool, [[0, 0.2, 0.17, 0.05], [0, 0.02, 0.2, 0.06]], { cut: true, k: 0.02 }).run(waist, wool, [[0, 0.14, 0.17, 0.058], [0, -0.06, 0.17, 0.062]], { cut: true, k: 0.02 }).run(hips, wool, [[0, 0.06, 0.18, 0.066], [0, -0.08, 0.19, 0.08]], { cut: true, k: 0.02 });
    c.build(hide, 'red'); b.root.userData.clay = undefined;
    for (const x of [-1, 1]) { chest.limb([[0.05 * x, 0.2, 0.09], [0.1 * x, 0.13, 0.15], [0.07 * x, 0.02, 0.17]], [0.03, 0.04, 0.018], trim); waist.ball([-0.1 * x, 0.06, 0.13], [0.024, 0.024, 0.014], brass); }
    [-2.5, -1.75, 1.75, 2.5, 3.14].forEach((q, i) => { const j = hips.joint([Math.sin(q) * 0.14, 0, Math.cos(q) * 0.108], [0, q, 0]), l = 0.72; b.flaps.push(j); j.plate([[-0.1, 0.03], [0.1, 0.03], [0.12, -0.3 * l], [0.03, -0.35 * l], [-0.05, -0.31 * l], [-0.12, -0.33 * l]], 0.018, mat(i % 3 ? RED : '521c20'), [0, 0, 0.05], [-0.1, 0, 0]); });
    kerchief(b, 'c08a30');
  },
  /** A night watchman's coat, cut down with a knife. It bends with his own bones, so it goes wherever he does. */
  coat(b: Bones) {
    CLOTHES.rag(b);
    const wool = stuff('3c4658', 'hide', { amp: 0.3 }), cuff = stuff('8a7a52', 'hide', { amp: 0.3 }), { hips, waist, chest } = b, c = new Clay(b.root, 0.022, 0.006), brass = mat('c89a3c', 4);
    c.body(hips, wool, [[0, -0.06, 0, 0.185, 0.155], [0, 0.03, 0, 0.176, 0.142]], { k: 0.04 }).body(waist, wool, [[0, -0.05, 0, 0.16, 0.124], [0, 0.05, 0.002, 0.165, 0.128], [0, 0.13, 0, 0.19, 0.142]], { k: 0.04 }).body(chest, wool, [[0, -0.05, 0, 0.19, 0.142], [0, 0.05, -0.004, 0.25, 0.166], [0, 0.13, -0.01, 0.24, 0.148], [0, 0.19, -0.01, 0.13, 0.11]], { k: 0.04 });
    for (const a of [b.L, b.R]) c.lump(a.collar, wool, [0.216 * a.s, 0, 0], [0.112, 0.112, 0.112], { k: 0.03 }).run(a.up, wool, [[0, 0, 0, 0.1], [0, -0.12, 0.004, 0.092], [0, -0.22, 0.004, 0.084]], { k: 0.03 }).run(a.up, cuff, [[0, -0.2, 0.004, 0.092], [0, -0.225, 0.004, 0.092]], { k: 0.01 });
    // open down the front, because the buttons were the first thing he sold
    c.run(chest, wool, [[0, 0.2, 0.17, 0.05], [0, 0.02, 0.2, 0.06]], { cut: true, k: 0.02 }).run(waist, wool, [[0, 0.14, 0.17, 0.058], [0, -0.06, 0.17, 0.062]], { cut: true, k: 0.02 }).run(hips, wool, [[0, 0.06, 0.18, 0.066], [0, -0.08, 0.19, 0.08]], { cut: true, k: 0.02 });
    c.build(hide, 'coat'); b.root.userData.clay = undefined;
    for (const x of [-1, 1]) chest.limb([[0.05 * x, 0.2, 0.09], [0.1 * x, 0.13, 0.15], [0.07 * x, 0.02, 0.17]], [0.026, 0.034, 0.012], mat('8a7a52')); waist.ball([-0.1, 0.06, 0.13], [0.018, 0.018, 0.012], brass);
    for (const q of [-2.5, -1.75, 1.75, 2.5, 3.14]) { const j = b.hips.joint([Math.sin(q) * 0.14, 0, Math.cos(q) * 0.108], [0, q, 0]); b.flaps.push(j); j.plate([[-0.1, 0.03], [0.1, 0.03], [0.12, -0.3], [0.03, -0.35], [-0.05, -0.31], [-0.12, -0.33]], 0.018, mat('3c4658'), [0, 0, 0.05], [-0.1, 0, 0]); }
  },
};
/** Knotted under his chin, clear of his jaw. */
function kerchief(b: Bones, c: string) { const m = mat(c), n = b.chest; for (let i = 0; i < 14; i++) { const q = i / 14 * 6.283, r = (i + 1) / 14 * 6.283; n.bar([Math.sin(q) * 0.15, 0.19 - 0.05 * Math.cos(q), Math.cos(q) * 0.13 + 0.03], [Math.sin(r) * 0.15, 0.19 - 0.05 * Math.cos(r), Math.cos(r) * 0.13 + 0.03], 0.055, 0.055, m, 1, 8); } n.ball([-0.09, 0.13, 0.18], [0.05, 0.05, 0.05], m); }
/** On his head, clear of his ears. */
export const HATS = {
  none() {},
  /** A dead undertaker's, and it fits badly. */
  topper(b: Bones) {
    const h = b.slots.crown, felt = mat('2c2a34'), band = mat('8a2c24'); h.rotation.set(-0.16, 0, 0.12);
    h.bar([0, -0.05, -0.01], [0, -0.025, -0.01], 0.235, 0.23, felt, 0.95, 14).bar([0, -0.03, -0.01], [0, 0.03, -0.01], 0.158, 0.156, band, 1, 14).bar([0, 0.02, -0.01], [0.02, 0.26, -0.03], 0.152, 0.176, felt, 1, 14).bar([0.02, 0.26, -0.03], [0.022, 0.275, -0.03], 0.176, 0.15, felt, 1, 14);
  },
};
export interface Outfit { weapon?: WeaponId | 'fists'; bag?: keyof typeof BAGS; clothes?: keyof typeof CLOTHES; hat?: keyof typeof HATS; looks?: Looks }
/** How many looks each slot has earned, from none to three (goblin-trim.ts). Given to the maker, he can wear only these; left out, `wear` can change them at any time. */
export type Looks = Partial<Record<GearId, number>>;
