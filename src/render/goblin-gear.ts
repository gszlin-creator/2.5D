import type { ItemId } from '../sim/hoard';
import type { GearId } from '../sim/data';
import type { ArmId } from './arms';
import { Clay, stuff } from './clay';
import type { Bones } from './goblin-bones';
import type { Bar } from './dodge';
import { hide } from './hide';
import { Joint, mat } from './rig';
import type { SetId } from './wardrobe';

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
/** What is under everything else: a belt, and what hangs from it. */
export function rags(b: Bones) {
  const belt = b.hips.joint([0, 0.03, 0]); belt.bar([0, -0.02, 0], [0, 0.03, 0], 0.156, 0.15, strap, 0.78, 12);
  for (let i = 0; i < 11; i++) { const q = (i / 11) * 6.283, x = Math.sin(q), z = Math.cos(q), l = (z > 0.8 ? 0.3 : Math.abs(x) > 0.7 ? 0.1 : 0.17) + 0.03 * ((i * 7) % 3); const j = belt.joint([x * 0.14, 0, z * 0.108], [0, q, 0]); j.name = 'flap'; b.flaps.push(j); j.plate([[-0.052, 0.02], [0.052, 0.02], [0.06, -l * 0.75], [0.015, -l], [-0.03, -l * 0.86], [-0.06, -l * 0.8]], 0.014, i % 3 ? cloth : rag, [0, 0, 0.012], [-0.16, 0, 0]); }
}
export interface Outfit { weapon?: ArmId | 'fists'; bag?: keyof typeof BAGS; set?: SetId | null; looks?: Looks }
/** How many looks each slot has earned, from none to three (goblin-trim.ts), the set of clothes he has on: null for none, and the one he came in if it is not said, and the oddities tied to his sack (charms.ts). */
export type Looks = Partial<Record<GearId, number>> & { set?: SetId | null; packed?: readonly (ItemId | null)[] };
