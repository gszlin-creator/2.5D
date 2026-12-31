import { Clay, stuff } from './clay';
import { BAGS } from './goblin-gear';
import { edge, leaf, tools } from './goblin';
import { face } from './goblin-face';
import { type Bones, FA, SH, skeleton, TH, UA, type V } from './goblin-bones';
import { type Kit, poser } from './goblin-moves';
import { rack, WHET } from './arms';
import { hide } from './hide';
import type { Ink } from './ink';
import { Joint, mat, type Model } from './rig';
import type { WeaponId } from '../sim/data';

/* What the Merchant can turn into. Each is new flesh over his own skeleton, so every move he has works at once. What stays
   the same whatever his size: amber eyes, the white grin, the ears, and what is left of the red coat and the gold
   neckerchief. His sack stays the size it was, which is how you can tell how big he has got. */

export type FormId = 'hobgoblin' | 'fomorian';
/** tall: to the crown, where he is 1.58. */
export const FORMS: Record<FormId, { name: string; tall: number; size: number }> = {
  hobgoblin: { name: 'Hobgoblin', tall: 2.3, size: 1.86 },
  fomorian: { name: 'Fomorian', tall: 3.8, size: 3.0 },
};

type Ring = [number, number, number, number, number];
interface Build { skin: string; under: string; knob: string; paw: string; head: number; /** Half the breadth of his shoulders. */ wide: number; hand: number; foot: number; arm: number; fore: number; leg: number; hips: Ring[]; waist: Ring[]; chest: Ring[] }
const BUILD: Record<FormId, Build> = {
  // a prize-fighter: all shoulders, no waist to speak of, light on his feet
  hobgoblin: { skin: '3a4e22', under: '4a5a2c', knob: '5f5a38', paw: '6e4230', head: 0.74, wide: 0.29, hand: 1.42, foot: 1.2, arm: 1.5, fore: 1.6, leg: 1.22,
    hips: [[0, -0.07, -0.01, 0.13, 0.11], [0, 0, -0.005, 0.156, 0.12], [0, 0.08, 0, 0.15, 0.112]], waist: [[0, -0.05, 0, 0.15, 0.112], [0, 0.05, 0.002, 0.168, 0.12], [0, 0.13, 0, 0.205, 0.138]], chest: [[0, -0.05, 0, 0.2, 0.138], [0, 0.05, -0.01, 0.288, 0.176], [0, 0.15, -0.03, 0.29, 0.172], [0, 0.22, -0.04, 0.16, 0.12]] },
  // out of the sea and not made to one pattern: a hill of a back, a belly, and fists that reach the floor before he does
  fomorian: { skin: '4e4f3e', under: '62624c', knob: '6e6a50', paw: '56503e', head: 0.6, wide: 0.33, hand: 1.7, foot: 1.42, arm: 1.75, fore: 2.15, leg: 1.6,
    hips: [[0, -0.08, -0.01, 0.17, 0.15], [0, 0, 0.01, 0.215, 0.185], [0, 0.08, 0.02, 0.235, 0.205]], waist: [[0, -0.05, 0.025, 0.235, 0.205], [0, 0.05, 0.03, 0.25, 0.215], [0, 0.13, 0.01, 0.262, 0.205]], chest: [[0, -0.05, 0.01, 0.262, 0.205], [0, 0.05, -0.02, 0.33, 0.215], [0, 0.16, -0.06, 0.34, 0.215], [0, 0.25, -0.09, 0.22, 0.16]] },
};

function body(b: Bones, id: FormId) {
  const B = BUILD[id], big = id === 'fomorian', skin = stuff(B.skin, 'skin', { under: B.under, amp: 0.12 }), knob = stuff(B.knob, 'skin', { amp: 0.4 }), paw = stuff(B.paw, 'skin', { amp: 0.5 }), nail = stuff('2c1c18', 'horn', { amp: 0.4 }), RED = '6c2424';
  const { hips, waist, chest, neck, head, jaw } = b;
  for (const a of [b.L, b.R]) { a.up.position.x = B.wide * a.s; a.hand.scale.setScalar(B.hand); a.foot.scale.setScalar(B.foot); a.thigh.position.x = (big ? 0.15 : 0.115) * a.s; }
  // a neck like that carries its head forward, not up
  head.scale.setScalar(B.head); neck.position.set(0, big ? 0.17 : 0.2, big ? 0.09 : 0.045); head.position.set(0, big ? 0.09 : 0.115, big ? 0.07 : 0.035);
  const clay = new Clay(b.root, 0.024, 0.008);
  clay.body(hips, skin, B.hips, { k: 0.06 }).body(waist, skin, B.waist, { k: 0.06 }).body(chest, skin, B.chest, { k: 0.06 });
  for (const s of [1, -1]) {
    clay.lump(chest, skin, [0.115 * s, 0.09, big ? 0.13 : 0.125], [0.135, 0.088, 0.066], { k: 0.024, turn: [-0.15, 0.25 * s, 0.12 * s] }).lump(chest, skin, [0.2 * s, 0.03, -0.06], [0.1, 0.16, 0.12], { k: 0.05, turn: [0, 0, -0.3 * s] });
    // no neck: two ropes of muscle from ear to shoulder
    clay.run(chest, skin, [[0.05 * s, 0.29, -0.02, 0.07], [0.15 * s, 0.24, -0.03, 0.085], [B.wide * 0.95 * s, 0.17, -0.01, 0.07]], { k: 0.05 });
  }
  if (big) clay.lump(chest, skin, [0.04, 0.17, -0.16], [0.25, 0.17, 0.13], { k: 0.09 }).lump(waist, skin, [0, -0.02, 0.13], [0.2, 0.17, 0.14], { k: 0.06 });
  else for (const s of [1, -1]) for (const [y, w] of [[0.1, 0.06], [0.03, 0.056], [-0.04, 0.05]]) clay.lump(waist, skin, [0.058 * s, y, 0.108], [w, 0.034, 0.038], { k: 0.012 });
  clay.run(neck, skin, [[0, -0.09, -0.03, 0.14], [0, 0, 0, 0.115], [0, 0.1, 0.03, 0.095]], { k: 0.06 });
  // the same skull as his, so the same face fits it
  clay.body(head, skin, [[0, 0.2, -0.17, 0.1, 0.1], [0, 0.205, -0.11, 0.158, 0.138], [0, 0.212, 0.0, 0.196, 0.15], [0, 0.212, 0.1, 0.188, 0.128], [0, 0.206, 0.158, 0.132, 0.08]], { k: 0.05 * B.head }).body(head, skin, [[0, 0.09, -0.06, 0.125, 0.1], [0, 0.09, 0.06, 0.134, 0.1], [0, 0.085, 0.155, 0.1, 0.078]], { k: 0.05 * B.head });
  for (const e of b.eyes) e.at.position.z += 0.012; face(b, big ? ['76785e', '8a8c6e', '949676'] : undefined); clay.body(jaw, skin, [[0, 0.03, 0.0, 0.13, 0.07], [0, 0.0, 0.09, 0.15, 0.07], [0, -0.03, 0.168, 0.1, 0.052]], { k: 0.05 });
  for (const s of [1, -1]) { const e = s > 0 ? b.earL : b.earR, k = big ? 0.8 : 0.95, cut = (g: ReturnType<typeof leaf>) => g.scale(k, k, k); e.put(cut(leaf(s, -1, 1, big && s < 0 ? 0.7 : 1, 0.05, 0)), mat(big ? '7a7a5e' : '74804e')).put(cut(leaf(s, -0.72, 0.62, big && s < 0 ? 0.6 : 0.86, 0.004, 0.011)), mat('a8452e')); if (s > 0) for (const [x, y] of [[0.09, -0.075], [0.135, -0.075]]) e.ball([x, y, 0.02], [0.018, 0.024, 0.016], mat('d8a848', 4)); clay.lump(head, skin, [0.17 * s, 0.17, -0.02], [0.05, 0.062, 0.05], { k: 0.04 }); }
  for (const a of [b.L, b.R]) {
    const s = a.s, m = B.arm, f = B.fore, l = B.leg;
    clay.lump(a.collar, skin, [B.wide * s, 0.01, -0.002], [0.088 * m, 0.092 * m, 0.092 * m], { k: 0.026 });
    clay.run(a.up, skin, [[0, 0, 0, 0.074 * m], [0, -UA * 0.28, 0.004, 0.072 * m], [0, -UA * 0.56, 0.008, 0.066 * m], [0, -UA, 0, 0.05 * m]], { k: 0.04 }).lump(a.up, skin, [0, -UA * 0.47, 0.03], [0.056 * m, 0.075, 0.058 * m], { k: 0.014 });
    clay.lump(a.fore, knob, [0, 0.004, -0.02], [0.05, 0.046, 0.044], { k: 0.03 }).run(a.fore, skin, [[0, 0, 0, 0.05 * m], [0, -FA * 0.3, 0.003, 0.068 * f], [0, -FA * 0.7, 0.002, 0.056 * f], [0, -FA, 0, 0.042 * f]], { k: 0.035 });
    // knuckles first and fingers second
    clay.body(a.hand, paw, [[0, 0.02, 0, 0.04, 0.036], [0, -0.04, 0.002, 0.062, 0.042], [0, -0.09, 0.006, 0.07, 0.04]], { k: 0.03, bend: 0.03 });
    for (const [i, x] of [-0.045, 0, 0.045].entries()) { const n = [0.115, 0.13, 0.11][i]; clay.run(a.fingers, paw, [[x, 0.01, 0, 0.032], [x * 1.25, -0.06, 0.018, 0.03]], { k: 0.012, bend: 0.016 }).run(a.tips, paw, [[x * 1.25, 0, 0, 0.029], [x * 1.3, 0.065 - n, -0.006, 0.024]], { k: 0.012, bend: 0.016 }).run(a.tips, nail, [[x * 1.3, 0.065 - n, -0.006, 0.019], [x * 1.35, 0.035 - n, 0.004, 0.008]], { k: 0.008, bend: 0.016 }); }
    clay.run(a.thumb, paw, [[0, 0, 0, 0.034], [0.035 * s, -0.045, 0.02, 0.03], [0.04 * s, -0.085, 0.04, 0.022]], { k: 0.02, bend: 0.016 });
    clay.run(a.thigh, skin, [[0, 0.02, -0.01, 0.1 * l], [0.014 * s, -TH * 0.35, 0.008, 0.102 * l], [0.004 * s, -TH * 0.72, 0.012, 0.078 * l], [0, -TH, 0, 0.056 * l]], { k: 0.05 });
    clay.lump(a.shin, knob, [0, 0.004, 0.026], [0.052 * l, 0.054, 0.046], { k: 0.03 }).run(a.shin, skin, [[0, 0, 0, 0.052 * l], [0.004 * s, -SH * 0.28, -0.024, 0.068 * l], [0, -SH * 0.65, -0.008, 0.044 * l], [0, -SH, 0, 0.038 * l]], { k: 0.035 });
    clay.run(a.foot, paw, [[0, 0, -0.045, 0.044], [0, -0.012, 0.03, 0.054], [0, -0.034, 0.12, 0.044]], { k: 0.03, flat: [[1, 0, 0], 1.3] });
    for (const x of [-0.055, 0, 0.055]) clay.run(a.toes, paw, [[x * 0.7, 0.012, -0.02, 0.03], [x * 1.15, 0.008, 0.05, 0.03], [x * 1.4, -0.006, 0.095, 0.024]], { k: 0.014 }).run(a.toes, nail, [[x * 1.4, -0.004, 0.1, 0.018], [x * 1.5, -0.012, 0.145, 0.006]], { k: 0.008 });
  }
  clay.build(hide, id); b.root.userData.clay = undefined;

  const gold = mat('d8a040', 4), red = mat(RED), dark = mat('521c20'), iron = mat('4a5260', 4), bone = mat('e8dcc0'), kerchief = mat('c08a30');
  /** A neckerchief, a collar or a rope: a ring of short bars. */
  const ring = (j: Joint, at: V, x: number, z: number, thick: number, m = gold, drop = 0, n = 14) => { const p = (i: number): V => { const q = (i / n) * 6.2832; return [at[0] + Math.sin(q) * x, at[1] - drop * Math.cos(q), at[2] + Math.cos(q) * z]; }; for (let i = 0; i < n; i++) j.bar(p(i), p(i + 1), thick, thick, m, 1, 6); };
  /** What is left of the coat, hanging from his belt. */
  const rags = (r: number, long: number, n: number) => { for (let i = 0; i < n; i++) { const q = (i / n) * 6.2832 + 0.2, front = Math.cos(q) > 0.75, l = long * (0.8 + 0.16 * ((i * 5) % 4)) * (front ? 0.85 : 1), j = hips.joint([Math.sin(q) * r, 0.01, Math.cos(q) * r * 0.86], [0, q, 0]), w = (r * 3.6) / n; b.flaps.push(j); j.plate([[-w, 0.04], [w, 0.04], [w * 1.15, -l * 0.7], [w * 0.4, -l], [-w * 0.2, -l * 0.78], [-w * 1.1, -l * 0.95]], 0.02, i % 3 ? red : dark, [0, 0, 0.02], [-0.12, 0, 0]); } };
  if (id === 'hobgoblin') {
    // the coat gave way at the seams: two torn shoulders, a waistcoat's worth of front, the tails
    ring(hips, [0, 0.035, 0], 0.172, 0.142, 0.034, mat('54402e', 1)); hips.box([0, 0.035, 0.15], [0.09, 0.075, 0.03], gold); rags(0.168, 0.25, 11);
    for (const a of [b.L, b.R]) {
      const s = a.s, c = a.collar.joint([B.wide * s, 0.035, 0], [0, 0, -0.28 * s]); c.ball([0, 0.045, 0], [0.15, 0.08, 0.152], red); for (let i = 0; i < 8; i++) { const q = i * 0.7854, x = Math.cos(q) * 0.135, z = Math.sin(q) * 0.135; c.bar([x, 0.05, z], [x * 1.18, -0.05 - 0.035 * (i % 3), z * 1.18], 0.05, 0.012, i % 2 ? red : dark, 1, 4); }
      // iron on the forearms, since he means to be hit there
      a.fore.bar([0, -0.075, 0], [0, -0.215, 0], 0.118, 0.092, iron, 1, 9).bar([0, -0.065, 0], [0, -0.095, 0], 0.126, 0.126, gold, 1, 9).bar([0, -0.2, 0], [0, -0.228, 0], 0.099, 0.099, gold, 1, 9);
      // his own tusks, from below, one of them chipped
      jaw.bar([0.13 * s, -0.045, 0.13], [0.165 * s, s > 0 ? 0.075 : 0.045, 0.165], 0.034, 0.008, bone, 1, 6);
    }
    for (const x of [-1, 1]) chest.limb([[0.1 * x, 0.235, 0.08], [0.215 * x, 0.12, 0.13], [0.2 * x, -0.02, 0.135]], [0.035, 0.05, 0.03], red);
    ring(neck, [0, -0.01, 0.02], 0.16, 0.155, 0.062, kerchief, 0.05); neck.ball([-0.11, -0.05, 0.15], [0.065, 0.065, 0.06], kerchief);
    // all the hair he never had, and proud of it: a stiff black crest tied with gold
    for (let i = 0; i < 6; i++) { const t = i / 5, y = 0.345 - 0.13 * t * t, z = 0.1 - 0.29 * t; head.bar([0, y, z], [0.01 * (i % 2 ? 1 : -1), y + 0.27 - 0.1 * t, z - 0.1 - 0.1 * t], 0.078, 0.02, mat(i % 2 ? '241c20' : '3a2a26'), 1, 5); }
  } else {
    ring(hips, [0, 0.03, 0.01], 0.235, 0.205, 0.045, mat('8a7a56', 3)); rags(0.23, 0.34, 11);
    // one sleeve is all that is left above the belt, worn as a sash, with the neckerchief tied where it will still go round
    chest.limb([[-0.31, 0.2, -0.06], [-0.2, 0.2, 0.12], [0, 0.08, 0.2], [0.2, -0.06, 0.2], [0.285, -0.13, 0.05]], [0.05, 0.055, 0.055, 0.055, 0.05], red); ring(b.L.fore, [0, -0.2, 0], 0.092, 0.092, 0.036, kerchief); b.L.fore.ball([0.09, -0.2, 0.05], [0.045, 0.045, 0.045], kerchief);
    // barnacles up one side, weed over the shoulders, and one good horn
    for (const [x, y, z, r] of [[0.2, 0.25, -0.18, 0.05], [0.12, 0.31, -0.17, 0.04], [0.27, 0.17, -0.18, 0.042], [0.05, 0.27, -0.25, 0.045], [0.19, 0.16, -0.25, 0.035]]) { const j = chest.joint([x, y, z], [-0.7, 0, -0.35]); j.bar([0, -0.03, 0], [0, 0.04, 0], r * 1.2, r * 0.66, bone, 1, 7).bar([0, 0.034, 0], [0, 0.045, 0], r * 0.42, r * 0.42, mat('2a2420'), 1, 6); }
    for (let i = 0; i < 9; i++) { const q = 1.75 + i * 0.35, l = 0.2 + 0.05 * ((i * 3) % 4); head.bar([Math.sin(q) * 0.15, 0.27, Math.cos(q) * 0.15 - 0.03], [Math.sin(q) * 0.23, 0.27 - l, Math.cos(q) * 0.22 - 0.04], 0.05, 0.016, mat(i % 2 ? '26382a' : '34482c'), 1, 5); }
    for (let i = 0; i < 7; i++) jaw.bar([-0.12 + i * 0.04, -0.085, 0.17 - 0.03 * Math.abs(i - 3)], [-0.15 + i * 0.05, -0.21 - 0.05 * (i % 2), 0.19 - 0.03 * Math.abs(i - 3)], 0.036, 0.01, mat(i % 2 ? '26382a' : '34482c'), 1, 5);
    head.limb([[-0.11, 0.31, 0.05], [-0.19, 0.42, 0.08], [-0.18, 0.55, 0.15], [-0.1, 0.62, 0.22]], [0.058, 0.046, 0.03, 0.008], bone).bar([0.1, 0.31, 0.05], [0.15, 0.385, 0.06], 0.056, 0.046, bone, 1, 7);
    // one great eye, which is the family's; the two he had are under it, shut
    for (const e of b.eyes) { e.at.visible = false; } const eye = b.plain;
    eye.ball([0, 0.215, 0.2], [0.15, 0.112, 0.07], mat('141c14', 0)).ball([0, 0.212, 0.232], [0.112, 0.08, 0.05], mat('ff9a1c', 5)).ball([0, 0.212, 0.27], [0.05, 0.046, 0.018], mat('ffe08a', 5)); b.plain.limb([[-0.18, 0.25, 0.16], [-0.09, 0.305, 0.235], [0, 0.288, 0.275], [0.09, 0.305, 0.235], [0.18, 0.25, 0.16]], [0.03, 0.04, 0.042, 0.04, 0.03], mat('5e604a', 18));
    for (const e of b.eyes) e.brow.visible = false;
  }
}

/** Him, turned into this. Plays every move he has, and can hold what he holds, except that a Fomorian fights with his hands. */
export function form(id: FormId): Model & { bones: Bones; kit: Kit } {
  const b = skeleton(), { size } = FORMS[id], blade = b.slots.gripR.joint([0, 0, 0]); b.size = size; body(b, id);
  b.root.userData.ink = { wide: 0.012, not: new Set([b.mouth, b.grin, b.plain, ...b.eyes.flatMap((e) => [e.look, e.brow])]) } satisfies Ink;
  // what he carries has not grown. On a Fomorian it has not even kept its place
  const own = 1.14 / size; b.swing.scale.setScalar(own * 1.15); b.slots.bag.position.set(id === 'fomorian' ? -0.12 : 0, 0.12, id === 'fomorian' ? -0.27 : -0.19); b.slots.gripR.scale.setScalar((id === 'fomorian' ? 1.2 : 1.7) * own / BUILD[id].hand * 1.24); b.slots.gripL.scale.copy(b.slots.gripR.scale);
  const arms = rack(blade); blade.visible = true; const bulk = BAGS.sack(b); b.slots.bag.parts.length = 0; // his straps have burst
  const edges = new Map(arms.all.map(({ id: w, on }) => [w as string, edge(on)])), kit: Kit = { ...tools(b, blade), bulk, edge: edge(blade), whet: WHET.cleaver };
  const hold = (w: string) => { arms.hold(id === 'fomorian' ? '' : w); kit.edge = edges.get(w) ?? kit.edge; kit.whet = WHET[w as WeaponId] ?? kit.whet; }; hold('cleaver'); b.root.scale.setScalar(size);
  return { root: b.root, w: size * 2.9, h: size * 2.1, foe: true, hold, bones: b, kit, pose: poser(b, kit) };
}
