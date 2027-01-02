import * as THREE from 'three';
import type { WeaponId } from '../sim/data';
import { Clay, type Stuff, stuff } from './clay';
import type { Bar } from './dodge';
import { held, M, type Make } from './props';
import { stocked } from './larder';
import { Joint, mat, type Model } from './rig';

/* The weapons he finds. Each is drawn once, gripped at the origin and running out along z with its edge down, then used
   twice: in his hand, and five times the size when it leaves the sack. It was larger in there. He does not discuss it. */

type V = [number, number, number];
const KEEN = stuff('c8d0d4', 'metal', { amp: 0.4 }), PALE = stuff('9c7444', 'wood'), MUD = stuff('6a4a34', 'hide'), WOOL = stuff('9c4632', 'fur'), HEEL = stuff('c8b890', 'fur'), BACK = stuff('5a8a50', 'wet', { under: 'd0c890' }), FIN = stuff('a05c34', 'wet'), LEAF = stuff('6c9434', 'hide');
const BLUED = stuff('404e62', 'metal', { amp: 0 }), HONED = stuff('e2ecee', 'metal', { amp: 0 }), GOLD = stuff('d4a24c', 'metal', { amp: 0 }), OXBLOOD = stuff('8e2e26', 'hide', { amp: 0.3 });
/** A length of handle: [y, z, thickness]. */
const haft = (c: Clay, j: Joint, m: Stuff, pts: [number, number, number][]) => c.run(j, m, pts.map(([y, z, r]) => [0, y, z, r] as [number, number, number, number]), { k: 0.006, firm: true });
/** Something beaten flat, on edge: [z, middle, half its depth], and how thick. */
const flat = (c: Clay, j: Joint, m: Stuff, pts: [number, number, number][], thick = 0.013, cut = false) => c.body(j, m, pts.map(([z, y, h]) => [0, y, z, thick, h]), { k: 0.004, firm: true, cut });
const wrap = (c: Clay, j: Joint, m: Stuff, from: number, to: number, r: number, turns: number) => { for (let i = 0; i < turns; i++) { const z = from + ((to - from) * (i + 0.5)) / turns, w = (to - from) / turns / 2; c.run(j, m, [[0, 0, z - w * 0.4, r], [0, 0, z + w * 0.4, r + 0.002]], { k: 0.004, firm: true }); } };

/** What he can have in his hands: the racks' weapons, and three things that are on no rack of their own. The last two he wears on both. */
export type ArmId = WeaponId | 'jotunn' | (typeof WORN)[number];
const WORN = ['duster', 'wraps'] as const; type Shaped = Exclude<ArmId, (typeof WORN)[number]>;
const NAIL = stuff('d8caa0', 'horn', { under: 'b09a6c', amp: 0.5 }), FROST = stuff('b8e4f4', 'metal', { amp: 0.3 }), QUICK = stuff('a86a5c', 'hide', { amp: 0.4 });

const SHAPES: Record<Shaped, Make> = {
  /** A butcher's, and the one thing he looks after. Dark steel, an edge he hones nightly, two bites out of it that he will explain at length, and a gold eye to hang it by. */
  cleaver: (c, j) => {
    haft(c, j, M.wood, [[0, -0.115, 0.021], [0, -0.02, 0.019], [0, 0.07, 0.022]]); wrap(c, j, OXBLOOD, -0.085, 0.05, 0.0235, 5);
    c.lump(j, GOLD, [0, 0, -0.122], [0.029, 0.029, 0.021], { k: 0.003, firm: true }); haft(c, j, GOLD, [[0, 0.058, 0.031], [0, 0.084, 0.034]]);
    c.plate(j, BLUED, [[0.08, 0.03], [0.125, 0.052], [0.3, 0.054], [0.41, 0.068], [0.49, 0.096], [0.478, 0.02], [0.462, -0.075], [0.36, -0.092], [0.24, -0.09], [0.13, -0.075], [0.122, -0.034], [0.08, -0.03]], 0.0145);
    c.plate(j, HONED, [[0.128, -0.07], [0.122, -0.118], [0.2, -0.134], [0.3, -0.142], [0.4, -0.136], [0.462, -0.116], [0.49, -0.062], [0.499, 0.02], [0.505, 0.1], [0.478, 0.02], [0.456, -0.07], [0.36, -0.09], [0.24, -0.088]], 0.0105);
    c.plate(j, HONED, [[0.278, -0.165], [0.362, -0.165], [0.328, -0.064]], 0.04, { cut: true }).plate(j, HONED, [[0.176, -0.165], [0.236, -0.165], [0.204, -0.086]], 0.04, { cut: true });
    const eye = (r: number) => Array.from({ length: 10 }, (_, i): [number, number] => [0.416 + Math.cos(i * 0.6283) * r, 0.022 + Math.sin(i * 0.6283) * r]); c.plate(j, GOLD, eye(0.04), 0.021).plate(j, GOLD, eye(0.019), 0.06, { cut: true });
  },
  /** A gravedigger's: long blade, short step, clay still on it. */
  spade: (c, j) => {
    haft(c, j, PALE, [[0, -0.12, 0.018], [0.003, 0.08, 0.019], [0, 0.29, 0.02]]); c.run(j, M.wood, [[0, -0.05, -0.155, 0.016], [0, 0.05, -0.155, 0.016]], { k: 0.004 }); for (const s of [1, -1]) c.run(j, M.wood, [[0, 0.046 * s, -0.155, 0.013], [0, 0.036 * s, -0.115, 0.012], [0, 0, -0.09, 0.016]], { k: 0.008 });
    haft(c, j, M.dark, [[0, 0.22, 0.026], [0, 0.32, 0.026], [0, 0.4, 0.012]]); flat(c, j, M.iron, [[0.275, 0, 0.078], [0.35, 0, 0.08], [0.44, 0, 0.076], [0.49, 0, 0.05], [0.52, 0.002, 0.018]], 0.012); flat(c, j, KEEN, [[0.45, 0, 0.066], [0.495, 0, 0.044], [0.525, 0.003, 0.014]], 0.0145); c.run(j, M.dark, [[0, -0.08, 0.278, 0.016], [0, 0.08, 0.278, 0.016]], { k: 0.004 });
    c.lump(j, MUD, [0.01, 0.03, 0.4], [0.017, 0.036, 0.045], { k: 0.008 }).lump(j, MUD, [0.01, -0.038, 0.355], [0.015, 0.026, 0.034], { k: 0.008 }).lump(j, MUD, [-0.01, -0.01, 0.42], [0.015, 0.03, 0.03], { k: 0.008 });
  },
  hook: (c, j) => {
    haft(c, j, PALE, [[0, -0.16, 0.02], [0.006, 0.12, 0.019], [0, 0.4, 0.018]]); wrap(c, j, M.rag, 0.09, 0.19, 0.025, 4); haft(c, j, M.dark, [[0, 0.33, 0.027], [0, 0.43, 0.025]]); haft(c, j, KEEN, [[0, 0.42, 0.021], [0.004, 0.5, 0.013], [0.008, 0.57, 0.004]]);
    c.run(j, M.iron, [[0, -0.004, 0.41, 0.021], [0, -0.07, 0.452, 0.02], [0, -0.125, 0.42, 0.017], [0, -0.13, 0.355, 0.012], [0, -0.1, 0.31, 0.004]], { k: 0.006, firm: true }).lump(j, M.weed, [0.012, -0.09, 0.45], [0.016, 0.05, 0.022], { k: 0.01 });
  },
  /** Knotted at the ankle, and heavier than it has any right to be. */
  sock: (c, j) => {
    c.run(j, WOOL, [[0, 0.012, -0.08, 0.034], [0, 0.0, 0.0, 0.022], [0, 0, 0.08, 0.024], [0, -0.012, 0.2, 0.03], [0, -0.03, 0.3, 0.056]], { k: 0.02 }).lump(j, WOOL, [0, -0.045, 0.37], [0.078, 0.086, 0.09], { k: 0.03 }).lump(j, HEEL, [0, -0.06, 0.435], [0.056, 0.064, 0.042], { k: 0.012 });
    for (const [z, r] of [[0.11, 0.027], [0.18, 0.032], [0.25, 0.043]]) c.run(j, HEEL, [[0, -0.008, z, r], [0, -0.01, z + 0.016, r]], { k: 0.006 }); c.run(j, M.rag, [[-0.03, 0, 0.04, 0.012], [0, 0.028, 0.045, 0.014], [0.03, 0, 0.04, 0.012], [0.045, -0.04, 0.05, 0.007]], { k: 0.008 });
    // corners of what is in it
    for (const [x, y, z] of [[0.066, -0.02, 0.36], [-0.064, -0.065, 0.38], [0.045, -0.1, 0.36], [0.02, 0.026, 0.385]]) c.lump(j, M.brass, [x, y, z], [0.024, 0.024, 0.022], { k: 0.006 });
  },
  /** A length of root with every nail he could find in it. One twig has not been told. */
  club: (c, j) => {
    c.run(j, M.wood, [[0, 0, -0.1, 0.024], [0, 0, 0.13, 0.028], [0.01, -0.01, 0.32, 0.054], [0, 0, 0.44, 0.066], [0, 0, 0.5, 0.05]], { k: 0.01, firm: true }).lump(j, M.wood, [0.03, -0.035, 0.38], [0.044, 0.044, 0.05], { k: 0.02, firm: true }).lump(j, M.hole, [-0.05, 0.02, 0.41], [0.03, 0.022, 0.03], { cut: true, k: 0.01 }); wrap(c, j, M.hide, -0.06, 0.06, 0.03, 3); haft(c, j, M.dark, [[0, 0.195, 0.044], [0, 0.23, 0.048]]);
    c.run(j, M.wood, [[0.01, 0.02, 0.27, 0.02], [0.02, 0.1, 0.33, 0.009]], { k: 0.01, firm: true }).lump(j, LEAF, [0.02, 0.125, 0.35], [0.012, 0.034, 0.022], { k: 0.004 }); for (let i = 0; i < 7; i++) { const q = i * 2.4, z = 0.33 + (i % 3) * 0.065, x = Math.sin(q), y = Math.cos(q); c.run(j, KEEN, [[x * 0.04, y * 0.04, z, 0.015], [x * 0.09, y * 0.09, z + 0.005, 0.011], [x * 0.125, y * 0.125, z + 0.01, 0.004]], { k: 0.005, firm: true }); }
  },
  /** One giant's fingernail, lashed to a stick, with the quick still on it. It was cold where he found it and it has stayed cold. */
  jotunn: (c, j) => {
    haft(c, j, M.wood, [[0, -0.14, 0.022], [0.003, 0.08, 0.023], [0, 0.26, 0.03]]); wrap(c, j, M.hide, -0.05, 0.06, 0.028, 4);
    // a flat plate of nail, rounded at the root and broken straight across the end, which is how he came by it
    c.plate(j, QUICK, [[0.17, 0.045], [0.195, 0.09], [0.252, 0.117], [0.252, -0.117], [0.195, -0.09], [0.17, -0.045]], 0.05);
    c.plate(j, NAIL, [[0.223, 0.0], [0.236, 0.072], [0.277, 0.131], [0.359, 0.151], [0.465, 0.153], [0.486, 0.09], [0.465, 0.036], [0.498, -0.018], [0.482, -0.081], [0.502, -0.151], [0.359, -0.149], [0.277, -0.131], [0.236, -0.072]], 0.038);
    c.plate(j, FROST, [[0.408, 0.158], [0.482, 0.16], [0.523, 0.099], [0.494, 0.041], [0.543, -0.018], [0.518, -0.081], [0.555, -0.16], [0.441, -0.157], [0.465, -0.09], [0.424, -0.027], [0.441, 0.045], [0.4, 0.09]], 0.05); wrap(c, j, M.rag, 0.12, 0.2, 0.046, 3);
    for (const s of [1, -1]) c.run(j, FROST, [[0.036 * s, 0.063, 0.408, 0.016], [0.04 * s, 0.027, 0.342, 0.012], [0.038 * s, 0.045, 0.277, 0.005]], { k: 0.005 }).run(j, QUICK, [[0.045 * s, -0.054, 0.26, 0.01], [0.045 * s, -0.063, 0.383, 0.006]], { cut: true, k: 0.006 });
  },
  pick: (c, j) => {
    haft(c, j, PALE, [[0, -0.14, 0.021], [0.003, 0.1, 0.018], [0, 0.45, 0.022]]); wrap(c, j, M.hide, 0.01, 0.11, 0.024, 3); c.beam(j, M.dark, [-0.03, 0, 0.42], [0.03, 0, 0.42], 0.034, 0.036, { seed: 2, k: 0.008 });
    for (const s of [1, -1]) c.run(j, M.iron, [[0, 0, 0.424, 0.032], [0, 0.12 * s, 0.402, 0.024], [0, 0.19 * s, 0.366, 0.017]], { k: 0.008, firm: true }).run(j, KEEN, [[0, 0.17 * s, 0.38, 0.019], [0, 0.21 * s, 0.354, 0.012], [0, 0.243 * s, 0.328, 0.004]], { k: 0.004, firm: true });
  },
  /** Held by the tail. It has been dead for some time and still looks annoyed. */
  fish: (c, j) => {
    c.body(j, BACK, [[0, 0, -0.02, 0.014, 0.022], [0, 0, 0.08, 0.02, 0.034], [0, -0.006, 0.22, 0.042, 0.078], [0, -0.008, 0.36, 0.048, 0.08], [0, 0.002, 0.46, 0.036, 0.055], [0, 0.012, 0.545, 0.016, 0.02]], { k: 0.01 });
    const f = (a: [number, number], b: [number, number], r: number) => c.run(j, FIN, [[0, a[0], a[1], r], [0, b[0], b[1], r * 0.45]], { k: 0.012, flat: [[1, 0, 0], 0.35] }); f([0.0, 0.0], [0.09, -0.08], 0.028); f([0.0, 0.0], [-0.09, -0.08], 0.028); f([0.05, 0.25], [0.1, 0.14], 0.03); f([0.04, 0.19], [0.08, 0.11], 0.02); f([-0.07, 0.31], [-0.125, 0.24], 0.024);
    // the lower jaw hangs open
    c.run(j, stuff('d0c890', 'wet'), [[0, -0.035, 0.44, 0.024], [0, -0.054, 0.535, 0.01]], { k: 0.006 }).lump(j, M.hole, [0, -0.026, 0.52], [0.03, 0.012, 0.05], { cut: true, k: 0.004 }); for (const x of [1, -1]) c.lump(j, M.enamel, [0.034 * x, 0.024, 0.46], [0.016, 0.019, 0.019], { k: 0.003 }).lump(j, M.hole, [0.049 * x, 0.022, 0.462], [0.008, 0.01, 0.01], { k: 0.002 }).run(j, M.hole, [[0.04 * x, 0.03, 0.415, 0.007], [0.05 * x, -0.01, 0.4, 0.007], [0.042 * x, -0.045, 0.41, 0.006]], { cut: true, k: 0.004 }).run(j, M.hole, [[0.022 * x, 0.052, 0.45, 0.007], [0.036 * x, 0.043, 0.485, 0.006]], { k: 0.004 });
  },
};
/** Hangs one on a joint, for his hand. */
export const ARMS = Object.fromEntries((Object.keys(SHAPES) as Shaped[]).map((id) => [id, (on: Joint) => { held(`arm ${id}`, on, SHAPES[id], 0.0105); }])) as Record<Shaped, (on: Joint) => void>;

const penny = mat('e8b850', 4), worn = mat('8a5a24', 4), linen = mat('cec29c', 3), grime = mat('94845c', 3);
/** What he wears on both hands in place of a weapon, for one of them. The back of his hand is -z and his fingers go down -y. */
const MITTS: Record<(typeof WORN)[number], (h: Joint) => void> = {
  /** Pennies hammered onto a bar. Three to a hand, and he has checked that they are all still there. */
  duster(h) {
    h.bar([-0.09, -0.085, -0.014], [0.09, -0.085, -0.014], 0.028, 0.028, worn, 1, 6);
    for (let i = 0; i < 3; i++) { const x = -0.062 + i * 0.062; h.bar([x, -0.088, -0.03], [x * 1.1, -0.108, -0.062], 0.04, 0.036, penny, 1, 9).ball([x * 1.1, -0.11, -0.064], [0.014, 0.014, 0.01], worn); }
  },
  /** Round and round, and never once off. */
  wraps(h) {
    for (const [y, r, m] of [[0.107, 0.064, grime], [0.076, 0.06, linen], [0.045, 0.058, linen], [0.014, 0.062, grime], [-0.017, 0.07, linen], [-0.048, 0.077, linen], [-0.079, 0.08, grime]] as const) h.bar([0.004, y + 0.019, 0], [-0.004, y - 0.019, 0], r, r * 1.03, m, 0.72, 9);
    h.limb([[0.05, 0.03, -0.03], [0.09, -0.03, -0.075], [0.075, -0.11, -0.1], [0.1, -0.17, -0.085]], [0.02, 0.022, 0.02, 0.012], linen);
  },
};

/** The rough shape of each, for his ears to keep clear of. */
const REACH: Record<Shaped, [a: V, b: V, r: number][]> = {
  jotunn: [[[0, 0, 0.05], [0, 0, 0.2], 0.04], [[0, 0.06, 0.28], [0, 0.06, 0.46], 0.125], [[0, -0.06, 0.28], [0, -0.06, 0.46], 0.125]],
  cleaver: [[[0, -0.02, 0.12], [0, -0.03, 0.43], 0.105]],
  spade: [[[0, 0, 0.05], [0, 0, 0.3], 0.03], [[0, 0, 0.34], [0, 0, 0.47], 0.09]],
  hook: [[[0, 0, 0.05], [0, 0, 0.56], 0.03], [[0, -0.1, 0.36], [0, -0.06, 0.44], 0.05]],
  sock: [[[0, 0, 0.05], [0, 0, 0.25], 0.04], [[0, -0.03, 0.32], [0, -0.05, 0.42], 0.09]],
  club: [[[0, 0, 0.05], [0, 0, 0.25], 0.04], [[0, 0, 0.32], [0, 0, 0.49], 0.12]],
  pick: [[[0, 0, 0.05], [0, 0, 0.42], 0.04], [[0, -0.22, 0.35], [0, 0, 0.42], 0.04], [[0, 0.22, 0.35], [0, 0, 0.42], 0.04]],
  fish: [[[0, 0, 0.05], [0, 0, 0.5], 0.08], [[0, 0.06, 0.12], [0, 0.06, 0.2], 0.05]],
};

/** Where the whetstone runs on each, from and to, in steps of 0.02 from the grip. He scales the pike with it, and buffs the pennies. */
export const WHET: Record<Shaped, [from: number, to: number]> = { jotunn: [14, 22], cleaver: [9, 18], spade: [17, 24], hook: [16, 23], sock: [15, 22], club: [9, 24], pick: [14, 20.2], fish: [17, 25] };

/** Every weapon hung from one grip, and what goes on both hands instead, with only the one in use to be seen. They must all exist from the start: a model's shapes are welded once. */
export function rack(grip: Joint, hands: Joint[], size = 1) {
  const all = (Object.keys(ARMS) as Shaped[]).map((id) => { const on = grip.joint([0, 0, 0]); on.scale.setScalar(size); ARMS[id](on); on.visible = id === 'cleaver'; return { id, on }; });
  const mitts = WORN.flatMap((id) => hands.map((h) => { const on = h.joint([0, 0, 0]); MITTS[id](on); on.visible = false; return { id, on }; }));
  return { all, hold(id: string) { for (const a of [...all, ...mitts]) a.on.visible = a.id === id; }, bars: all.flatMap(({ id, on }) => REACH[id].map(([a, b, r]): Bar => [on, a, b, r])) };
}

/** The same thing coming out of the sack, business end down. k is how far it has toppled. */
export function heavyArm(id: WeaponId): Model {
  const root = new Joint([0, 0.05, 0]), size = id === 'fish' ? 5.4 : 5, on = root.joint([0, 0.55 * size, 0], [Math.PI / 2, 0, 0]); ARMS[id](on);
  // the skin itself is made bigger, not the joint it hangs on, so that its paint stays the size of everybody else's
  on.traverse((o) => { if (o instanceof THREE.SkinnedMesh) o.geometry = o.geometry.clone().scale(size, size, size); });
  return { root, w: 4.6, h: 4.2, pose({ k }) { root.rotation.set(0, 0.95, -k * 1.35); root.position.y = 0.05 + Math.abs(Math.sin(Math.min(1, k) * 1.6)) * 0.35; } };
}

/** A hole with the spoil heaped round it, for whatever is standing in it. */
export const pit = stocked('prop-pit', (): Model => {
  const root = new Joint(), c = new Clay(root, 0.05, 0.05), soil = stuff('5c4230', 'hide'), wet = stuff('3c2c24', 'hide'), stone = stuff('7c7870', 'stone');
  c.lathe(root, M.hole, [[-0.05, 0.62, 0.62, -0.62], [0.03, 0.6, 0.6, -0.6]], new THREE.Matrix4(), 20, 0.03, { k: 0.02 });
  for (let i = 0; i < 13; i++) { const q = i * 0.483 + 0.2, s = 0.15 + ((i * 7) % 5) * 0.026, d = 0.7 + ((i * 3) % 4) * 0.035; c.rock(root, i % 3 ? soil : wet, [Math.cos(q) * d, 0.02, Math.sin(q) * d], [s * 1.45, s, s * 1.2], i + 2, { turn: [0, -q, 0], k: 0.07 }); if (i % 4 === 1) c.rock(root, stone, [Math.cos(q) * d, s, Math.sin(q) * d], [0.09, 0.07, 0.08], i, { k: 0.02 }); }
  return { root, w: 2.2, h: 1.4, pose() {} };
});
