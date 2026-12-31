import * as THREE from 'three';
import { Clay, stuff } from './clay';
import { BAGS } from './goblin-gear';
import { edge, leaf, tools } from './goblin';
import { face } from './goblin-face';
import { type Bones, SH, skeleton, TH, type V } from './goblin-bones';
import { type Beat, type Bearing, type Kit, play, poser, REST, type Stance, stride } from './goblin-moves';
import { rack, WHET } from './arms';
import { hide } from './hide';
import type { Ink } from './ink';
import { Joint, mat, type Model } from './rig';
import type { WeaponId } from '../sim/data';

/* What the Merchant can turn into. Each is new flesh over his own skeleton, with a way of standing and a set of blows of its
   own. What stays the same whatever his size: the face, the amber eyes, the white grin, the ears, and red and gold. His sack
   stays the size it was, which is how you can tell how big he has got. */

export type FormId = 'hobgoblin' | 'fomorelin';
/** tall: to the crown, where he is 1.58 and a person 2.6. A hob is a head taller than a person, a Fomorelin twice one. */
export const FORMS: Record<FormId, { name: string; tall: number; size: number; /** Seconds to a plain blow, where his own take 0.62. */ blow: number }> = {
  hobgoblin: { name: 'Hobgoblin', tall: 2.95, size: 2.2, blow: 0.95 },
  fomorelin: { name: 'Fomorelin', tall: 5.2, size: 3.75, blow: 1.15 },
};

type Ring = [number, number, number, number, number];
interface Build { skin: string; under: string; /** Where a muscle or the belly catches the light. */ lit: string; paw: string; head: number; /** Half the breadth of his shoulders. */ wide: number; hand: number; foot: number; /** Upper arm and forearm, and how thick each is. */ long: [number, number]; arm: number; fore: number; leg: number; apart: number; hips: Ring[]; waist: Ring[]; chest: Ring[] }
const BUILD: Record<FormId, Build> = {
  // all belly: it goes in front and he comes along behind it
  hobgoblin: { skin: '34501f', under: '4c6a30', lit: '587236', paw: '5a5230', head: 0.66, wide: 0.35, hand: 1.45, foot: 1.45, long: [0.255, 0.25], arm: 1.75, fore: 1.7, leg: 1.75, apart: 0.17,
    hips: [[0, -0.09, 0, 0.21, 0.18], [0, 0, 0.03, 0.29, 0.25], [0, 0.08, 0.055, 0.335, 0.3]], waist: [[0, -0.05, 0.055, 0.33, 0.295], [0, 0.04, 0.07, 0.355, 0.325], [0, 0.13, 0.05, 0.34, 0.295]], chest: [[0, -0.05, 0.05, 0.345, 0.3], [0, 0.05, 0.01, 0.325, 0.235], [0, 0.15, -0.02, 0.31, 0.19], [0, 0.22, -0.03, 0.2, 0.14]] },
  // a wall with a goblin's head on it: shoulders twice as wide as his hips, and fists to match
  fomorelin: { skin: '263a20', under: '334a2a', lit: '3e5830', paw: '4e4a2c', head: 0.62, wide: 0.42, hand: 1.95, foot: 1.5, long: [0.3, 0.3], arm: 2.1, fore: 2.35, leg: 1.55, apart: 0.145,
    hips: [[0, -0.09, 0, 0.16, 0.13], [0, 0, 0, 0.2, 0.16], [0, 0.08, 0, 0.2, 0.155]], waist: [[0, -0.05, 0, 0.2, 0.155], [0, 0.05, 0.002, 0.225, 0.165], [0, 0.13, 0, 0.28, 0.185]], chest: [[0, -0.05, 0, 0.29, 0.19], [0, 0.05, -0.02, 0.375, 0.225], [0, 0.16, -0.05, 0.4, 0.225], [0, 0.25, -0.07, 0.27, 0.17]] },
};

function body(b: Bones, id: FormId) {
  const B = BUILD[id], big = id === 'fomorelin', skin = stuff(B.skin, 'skin', { under: B.under, amp: 0.12 }), lit = stuff(B.lit, 'skin', { amp: 0.12 }), paw = stuff(B.paw, 'skin', { amp: 0.5 }), nail = stuff('2c1c18', 'horn', { amp: 0.4 }), brow = stuff(big ? '34522a' : '3c5a26', 'skin', { amp: 0.12 }), { hips, waist, chest, neck, head, jaw } = b, [U, F] = b.arm = B.long;
  for (const a of [b.L, b.R]) { a.up.position.x = B.wide * a.s; a.fore.position.y = -U; a.hand.position.y = -F; a.hand.scale.setScalar(B.hand); a.foot.scale.setScalar(B.foot); a.thigh.position.x = B.apart * a.s; }
  if (big) { waist.position.y = 0.12; chest.position.y = 0.195; }
  // a neck like that carries its head forward, not up
  head.scale.setScalar(B.head); neck.position.set(0, big ? 0.19 : 0.2, big ? 0.075 : 0.05); head.position.set(0, big ? 0.095 : 0.11, big ? 0.06 : 0.03);
  const clay = new Clay(b.root, 0.024, 0.008);
  clay.body(hips, skin, B.hips, { k: 0.06 }).body(waist, skin, B.waist, { k: 0.06 }).body(chest, skin, B.chest, { k: 0.06 });
  if (big) {
    for (const s of [1, -1]) {
      // each muscle a slab with an edge to it, or he is only a large smooth boy
      clay.lump(chest, lit, [0.17 * s, 0.1, 0.15], [0.168, 0.112, 0.1], { k: 0.008, turn: [-0.2, 0.3 * s, 0.14 * s] }).lump(chest, skin, [0.29 * s, 0.02, -0.07], [0.12, 0.21, 0.15], { k: 0.03, turn: [0, 0, -0.35 * s] });
      clay.run(chest, skin, [[0.06 * s, 0.34, -0.05, 0.085], [0.19 * s, 0.29, -0.06, 0.11], [B.wide * 0.95 * s, 0.2, -0.02, 0.08]], { k: 0.04 });
      for (const [y, w] of [[0.115, 0.082], [0.035, 0.078], [-0.045, 0.07]]) clay.lump(waist, lit, [0.078 * s, y, 0.145], [w * 0.92, 0.037, 0.055], { k: 0.005 });
      for (const y of [0.09, 0.02]) clay.lump(waist, skin, [0.2 * s, y, 0.07], [0.05, 0.03, 0.07], { k: 0.012, turn: [0, 0, 0.5 * s] });
    }
  } else {
    // the belly, hung over the belt, with a chest resting on it and a navel you could lose a coin in
    clay.lump(waist, lit, [0, -0.01, 0.17], [0.345, 0.27, 0.3], { k: 0.03 });
    for (const s of [1, -1]) clay.lump(chest, lit, [0.16 * s, 0.085, 0.18], [0.16, 0.1, 0.13], { k: 0.006, turn: [0.25, 0.25 * s, -0.12 * s] }).lump(waist, skin, [0.27 * s, -0.04, 0.02], [0.12, 0.1, 0.17], { k: 0.02 }).run(chest, skin, [[0.05 * s, 0.29, -0.03, 0.09], [0.17 * s, 0.24, -0.04, 0.1], [B.wide * 0.95 * s, 0.17, -0.01, 0.08]], { k: 0.05 });
    clay.lump(waist, skin, [0.01, -0.03, 0.475], [0.04, 0.028, 0.05], { cut: true, k: 0.02 });
  }
  clay.run(neck, skin, [[0, -0.09, -0.03, 0.16], [0, 0, 0, 0.13], [0, 0.1, 0.03, 0.1]], { k: 0.06 });
  // the same skull as his, so the same face fits it, with the jowls of a man who finishes other people's dinners or the jaw of one who bends their doors
  clay.body(head, brow, [[0, 0.2, -0.17, 0.1, 0.1], [0, 0.205, -0.11, 0.158, 0.138], [0, 0.212, 0.0, 0.196, 0.15], [0, 0.212, 0.1, 0.188, 0.128], [0, 0.206, 0.158, 0.132, 0.08]], { k: 0.05 * B.head }).body(head, brow, [[0, 0.09, -0.06, 0.125, 0.1], [0, 0.09, 0.06, 0.134, 0.1], [0, 0.085, 0.155, 0.1, 0.078]], { k: 0.05 * B.head });
  for (const e of b.eyes) e.at.position.z += 0.012; face(b);
  if (big) clay.body(jaw, brow, [[0, 0.02, 0.0, 0.15, 0.07], [0, -0.01, 0.08, 0.16, 0.075], [0, -0.045, 0.16, 0.105, 0.05]], { k: 0.03 });
  else { clay.body(jaw, brow, [[0, 0.02, -0.02, 0.15, 0.09], [0, -0.02, 0.07, 0.17, 0.09], [0, -0.05, 0.15, 0.12, 0.055]], { k: 0.04 }); for (const s of [1, -1]) clay.lump(jaw, brow, [0.125 * s, 0.025, 0.09], [0.07, 0.085, 0.08], { k: 0.03 }); }
  for (const s of [1, -1]) { const e = s > 0 ? b.earL : b.earR, k = big ? 1.22 : 1.15, cut = (g: ReturnType<typeof leaf>) => g.scale(k, k, k); e.put(cut(leaf(s, -1, 1, 1, 0.05, 0)), mat('74804e')).put(cut(leaf(s, -0.72, 0.62, 0.86, 0.004, 0.011)), mat('a8452e')); if (s > 0) for (const [x, y] of [[0.09, -0.085], [0.14, -0.085]]) e.ball([x, y, 0.02], [0.022, 0.028, 0.02], mat('d8a848', 4)); clay.lump(head, skin, [0.17 * s, 0.17, -0.02], [0.05, 0.062, 0.05], { k: 0.03 }); }
  for (const a of [b.L, b.R]) {
    const s = a.s, m = B.arm, f = B.fore, l = B.leg;
    clay.lump(a.collar, big ? lit : skin, [B.wide * s, 0.01, -0.002], [0.09 * m, (big ? 0.088 : 0.092) * m, 0.092 * m], { k: big ? 0.008 : 0.03 });
    if (big) clay.run(a.up, skin, [[0, 0, 0, 0.12], [0, -U * 0.4, 0, 0.115], [0, -U, 0, 0.095]], { k: 0.03 }).lump(a.up, lit, [0, -U * 0.52, 0.07], [0.105, 0.11, 0.09], { k: 0.008 }).lump(a.up, skin, [0, -U * 0.48, -0.07], [0.1, 0.13, 0.08], { k: 0.012 });
    else clay.run(a.up, skin, [[0, 0, 0, 0.074 * m], [0, -U * 0.3, 0.004, 0.078 * m], [0, -U * 0.65, 0.004, 0.07 * m], [0, -U, 0, 0.055 * m]], { k: 0.05 });
    clay.run(a.fore, skin, [[0, 0, 0, 0.05 * m], [0, -F * 0.3, 0.003, 0.07 * f], [0, -F * 0.7, 0.002, 0.056 * f], [0, -F, 0, 0.042 * f]], { k: 0.035 }); if (big) clay.lump(a.fore, lit, [0.055 * s, -F * 0.28, 0.02], [0.11, 0.1, 0.1], { k: 0.008 });
    // knuckles first and fingers second
    clay.body(a.hand, paw, [[0, 0.02, 0, 0.044, 0.04], [0, -0.04, 0.002, 0.066, 0.046], [0, -0.09, 0.006, 0.074, 0.044]], { k: 0.03, bend: 0.03 });
    for (const [i, x] of [-0.045, 0, 0.045].entries()) { const n = [0.112, 0.125, 0.108][i]; clay.run(a.fingers, paw, [[x, 0.01, 0, 0.034], [x * 1.25, -0.06, 0.018, 0.032]], { k: 0.01, bend: 0.016 }).run(a.tips, paw, [[x * 1.25, 0, 0, 0.031], [x * 1.3, 0.065 - n, -0.006, 0.026]], { k: 0.01, bend: 0.016 }).run(a.tips, nail, [[x * 1.3, 0.065 - n, -0.006, 0.02], [x * 1.35, 0.038 - n, 0.004, 0.008]], { k: 0.008, bend: 0.016 }); }
    clay.run(a.thumb, paw, [[0, 0, 0, 0.036], [0.035 * s, -0.045, 0.02, 0.032], [0.04 * s, -0.085, 0.04, 0.024]], { k: 0.02, bend: 0.016 });
    clay.run(a.thigh, skin, [[0, 0.02, -0.01, 0.094 * l], [0.014 * s, -TH * 0.35, 0.008, 0.096 * l], [0.004 * s, -TH * 0.72, 0.012, 0.078 * l], [0, -TH, 0, 0.056 * l]], { k: 0.05 });
    clay.run(a.shin, skin, [[0, 0, 0, 0.054 * l], [0.004 * s, -SH * 0.28, -0.024, 0.068 * l], [0, -SH * 0.65, -0.008, 0.044 * l], [0, -SH, 0, 0.038 * l]], { k: 0.035 });
    if (big) { clay.run(a.foot, paw, [[0, 0, -0.045, 0.046], [0, -0.012, 0.03, 0.056], [0, -0.034, 0.12, 0.046]], { k: 0.03, flat: [[1, 0, 0], 1.3] }); for (const x of [-0.055, 0, 0.055]) clay.run(a.toes, paw, [[x * 0.7, 0.012, -0.02, 0.032], [x * 1.15, 0.008, 0.05, 0.032], [x * 1.4, -0.006, 0.09, 0.026]], { k: 0.014 }).run(a.toes, nail, [[x * 1.4, -0.004, 0.095, 0.02], [x * 1.5, -0.012, 0.135, 0.007]], { k: 0.008 }); }
  }
  clay.build(hide, id); b.root.userData.clay = undefined;

  const gold = mat('d8a040', 4), red = mat('6c2424'), dark = mat('521c20'), kerchief = mat('c08a30');
  /** A neckerchief, a belt or a rope: a ring of short bars. */
  const ring = (j: Joint, at: V, x: number, z: number, thick: number, m = gold, drop = 0, n = 16) => { const p = (i: number): V => { const q = (i / n) * 6.2832; return [at[0] + Math.sin(q) * x, at[1] - drop * Math.cos(q), at[2] + Math.cos(q) * z]; }; for (let i = 0; i < n; i++) j.bar(p(i), p(i + 1), thick, thick, m, 1, 6); };
  /** Rags hanging from his belt. from, to: which way round, 0 being the front. */
  const rags = (x: number, z: number, long: number, n: number, from = 0, to = 6.2832) => { for (let i = 0; i < n; i++) { const q = from + ((i + 0.5) / n) * (to - from), l = long * (0.76 + 0.12 * ((i * 5) % 4)), j = hips.joint([Math.sin(q) * x, 0, Math.cos(q) * z], [0, q, 0]), w = (x * (to - from) * 0.58) / n; b.flaps.push(j); j.plate([[-w, 0.05], [w, 0.05], [w * 1.12, -l * 0.7], [w * 0.4, -l], [-w * 0.2, -l * 0.78], [-w * 1.1, -l * 0.95]], 0.02, i % 3 ? red : dark, [0, 0, 0.02], [-0.12, 0, 0]); } };
  const cloth = new Clay(b.root, 0.026, 0.008);
  if (big) {
    // his own coat, let out as far as it would go and then a good deal further: breeches now, split at the thigh
    const wool = stuff('6c2424', 'hide', { amp: 0.2 }); cloth.body(hips, wool, [[0, -0.1, 0, 0.18, 0.15], [0, 0, 0, 0.222, 0.182], [0, 0.05, 0, 0.222, 0.177]], { k: 0.04 });
    for (const a of [b.L, b.R]) cloth.run(a.thigh, wool, [[0, 0.02, -0.01, 0.158], [0.014 * a.s, -TH * 0.35, 0.008, 0.166], [0.004 * a.s, -TH * 0.78, 0.012, 0.142]], { k: 0.03 });
    cloth.build(hide, 'breeches'); b.root.userData.clay = undefined;
    for (const a of [b.L, b.R]) for (let i = 0; i < 8; i++) { const q = i * 0.7854, x = Math.sin(q) * 0.136, z = Math.cos(q) * 0.136; a.thigh.bar([x, -TH * 0.7, z + 0.01], [x * 1.12, -TH * (1.02 + 0.13 * (i % 3)), z * 1.12 + 0.01], 0.07, 0.012, i % 2 ? red : dark, 1, 4); }
    ring(hips, [0, 0.055, 0], 0.222, 0.18, 0.036, kerchief); hips.ball([0.05, 0.05, 0.2], [0.06, 0.055, 0.05], kerchief).bar([0.05, 0.03, 0.21], [0.1, -0.11, 0.24], 0.034, 0.05, kerchief, 0.5, 5);
    rags(0.215, 0.175, 0.26, 5, 1.9, 4.4);
    // what is left of a prison
    for (const a of [b.L, b.R]) { a.fore.bar([0, -F * 0.62, 0], [0, -F * 0.94, 0], 0.162, 0.134, mat('4a5260', 4), 1, 9).bar([0, -F * 0.58, 0], [0, -F * 0.66, 0], 0.172, 0.168, gold, 1, 9).bar([0, -F * 0.88, 0], [0, -F * 0.97, 0], 0.146, 0.14, gold, 1, 9); }
    for (let i = 0; i < 3; i++) ring(b.L.fore.joint([0.13, -F * 0.86 - i * 0.075, 0.03], [i % 2 ? 1.571 : 0, 0, 1.4]), [0, 0, 0], 0.04, 0.028, 0.013, mat('8c98a4', 4), 0, 8);
  } else {
    // breeches from a bigger thief, a red sash doing its best, and boots
    const wool = stuff('34303c', 'hide', { amp: 0.2 }), hideM = stuff('5a3a28', 'hide', { amp: 0.4 }); cloth.body(hips, wool, [[0, -0.12, 0, 0.21, 0.19], [0, -0.03, 0.02, 0.3, 0.265], [0, 0.02, 0.03, 0.32, 0.285]], { k: 0.04 });
    for (const a of [b.L, b.R]) { cloth.run(a.thigh, wool, [[0, 0.02, 0, 0.178], [0.014 * a.s, -TH * 0.4, 0.008, 0.19], [0, -TH, 0.01, 0.142]], { k: 0.03 }).run(a.shin, wool, [[0, 0, 0, 0.14], [0, -SH * 0.3, -0.01, 0.142], [0, -SH * 0.55, -0.005, 0.12]], { k: 0.02 }); cloth.run(a.shin, hideM, [[0, -SH * 0.6, -0.004, 0.105], [0, -SH, 0, 0.088]], { k: 0.01 }).run(a.foot, hideM, [[0, 0.01, -0.045, 0.056], [0, -0.008, 0.04, 0.064], [0, -0.02, 0.14, 0.06], [0, -0.012, 0.2, 0.044]], { k: 0.02, flat: [[1, 0, 0], 1.35] }); }
    cloth.build(hide, 'hob-breeches'); b.root.userData.clay = undefined;
    ring(hips, [0, 0.01, 0.05], 0.345, 0.345, 0.056, red, 0.1, 20); hips.box([0, -0.095, 0.425], [0.16, 0.13, 0.05], gold, [0.25, 0, 0]).box([0, -0.095, 0.45], [0.07, 0.055, 0.03], dark, [0.25, 0, 0]); rags(0.31, 0.28, 0.3, 7, 1.7, 4.58);
    // the coat's collar and what came away with it
    for (const a of [b.L, b.R]) { const s = a.s, c = a.collar.joint([(B.wide - 0.015) * s, 0.03, 0], [0, 0, -0.3 * s]); c.ball([0, 0.075, 0], [0.18, 0.1, 0.185], red); for (let i = 0; i < 9; i++) { const q = i * 0.698, x = Math.cos(q) * 0.165, z = Math.sin(q) * 0.165; c.bar([x, 0.055, z], [x * 1.16, -0.05 - 0.04 * (i % 3), z * 1.16], 0.055, 0.012, i % 2 ? red : dark, 1, 4); } }
    ring(chest, [0, 0.235, 0.05], 0.2, 0.2, 0.062, kerchief, 0.07); chest.ball([-0.1, 0.165, 0.245], [0.075, 0.07, 0.06], kerchief);
    for (const a of [b.L, b.R]) a.fore.bar([0, -F * 0.6, 0], [0, -F * 0.95, 0], 0.112, 0.092, mat('5a3a28', 1), 1, 9).bar([0, -F * 0.74, 0], [0, -F * 0.82, 0], 0.112, 0.107, gold, 1, 9);
  }
}

/* How they carry it. The goblin darts; these two have to start early and cannot stop. Every blow is a long lift, a drop that
   gathers speed, and a wait while the floor settles. They land at the same moment his do: LANDS in goblin-moves.ts. */
const HOB: Stance = { ...REST, hip: [0, 0.555, 0], lean: 0.06, turn: -0.32, footL: [0.25, 0, 0.09], footR: [-0.24, 0, -0.07], splay: 0.55, handL: [0.6, 0.6, 0.12], gripL: 1.1, handR: [-0.6, 0.58, 0.14], aim: [0.02, 0.1, 1], face: [-0.02, 0.2, 0], sack: [-0.05, 0, 0] };
const FOM: Stance = { ...REST, hip: [0, 0.55, -0.03], lean: 0.12, turn: -0.5, footL: [0.27, 0, 0.12], footR: [-0.27, 0, -0.1], splay: 0.5, handL: [0.6, 0.6, 0.5], gripL: 2.1, handR: [-0.78, 0.66, -0.2], face: [0, 0.3, 0], sack: [-0.2, 0, 0] };
const H = (o: Partial<Stance>): Stance => ({ ...HOB, ...o }), M = (o: Partial<Stance>): Stance => ({ ...FOM, ...o });
/** via: a place his fists go through on the way, so that they come round in front of his face and not through it. */
const blow = (rest: Stance, up: Stance, down: Stance, via?: Stance): Beat[] => [[0, rest], ...(via && up.handL[1] > 1.3 ? [[0.12, WIDE]] as Beat[] : []), [0.24, up], [0.31, up], ...(via ? [[0.37, via, 1.6], [0.42, down, 1]] as Beat[] : [[0.42, down, 2.4]] as Beat[]), [0.7, down], [1, rest]];
/** On the way up they go round the outside of his ears. */
const WIDE = M({ lean: 0, turn: -0.1, handL: [0.78, 1.0, 0.24], handR: [-0.78, 1.0, 0.24], jaw: 0.3 });
/** Both fists half way down from over his head, out at the end of his arms. */
const ROUND = M({ lean: 0.1, turn: 0, hip: [0, 0.53, 0], handL: [0.2, 1.24, 0.8], handR: [-0.2, 1.24, 0.8], face: [0.1, 0, 0], jaw: 0.55 });
const stomp = (of: (o: Partial<Stance>) => Stance): Beat[] => blow(of({}), of({ lean: -0.06, roll: 0.16, hip: [0.09, 0.56, -0.05], footR: [-0.24, 0.3, 0.22], heelR: -0.3, handL: [0.72, 0.95, 0.1], handR: [-0.7, 0.85, 0], jaw: 0.3 }), of({ lean: 0.42, roll: -0.08, hip: [-0.05, 0.42, 0.1], footR: [-0.22, 0, 0.36], handL: [0.7, 0.5, 0.05], handR: [-0.66, 0.5, 0.2], jaw: 0.5, face: [0.1, 0, 0] }));
const BLOWS: Record<FormId, Record<string, Beat[]>> = {
  hobgoblin: {
    ready: [[0, HOB], [0.4, H({ lean: -0.14, turn: -0.5, hip: [-0.04, 0.55, -0.08], handR: [-0.58, 1.3, 0.02], aim: [-0.2, 0.8, -0.5], handL: [0.6, 0.86, 0.36], face: [0, 0.3, 0], jaw: 0.25 })]],
    // the whole weight of him goes up with the cleaver and comes down on top of it
    cut: blow(HOB, H({ lean: -0.18, turn: -0.55, hip: [-0.05, 0.56, -0.1], heelR: 0.1, handR: [-0.56, 1.36, -0.02], aim: [-0.2, 0.75, -0.6], handL: [0.62, 0.88, 0.34], face: [0.04, 0.35, 0], jaw: 0.25 }), H({ lean: 0.72, turn: 0.06, hip: [0, 0.41, 0.12], footL: [0.26, 0, 0.36], heelR: 0.5, handR: [-0.3, 0.44, 0.84], aim: [0.02, -0.35, 1], handL: [0.68, 0.72, -0.1], face: [0, 0.05, 0], jaw: 0.55, ears: -0.1, sack: [0.12, 0, 0] })),
    // round the side, belly and all
    cutUp: blow(HOB, H({ lean: 0.1, turn: -0.95, hip: [-0.06, 0.53, -0.06], handR: [-0.7, 0.66, -0.2], aim: [-0.6, 0.1, -0.8], handL: [0.5, 0.72, 0.46], face: [0, 0.7, 0], jaw: 0.2 }), H({ lean: 0.26, turn: 0.75, hip: [0.06, 0.5, 0.08], footR: [-0.24, 0, 0.12], heelR: 0.4, handR: [-0.06, 0.8, 0.8], aim: [0.75, 0.05, 0.65], handL: [0.68, 0.66, -0.24], face: [0, -0.5, 0], jaw: 0.5, sack: [-0.05, 0, 0.25] })),
    // he simply arrives
    jab: blow(HOB, H({ lean: 0.24, turn: -0.1, hip: [0, 0.5, -0.17], handL: [0.68, 0.66, -0.1], handR: [-0.68, 0.64, -0.1], face: [0.1, 0, 0], jaw: 0.1 }), H({ lean: -0.32, turn: 0, hip: [0, 0.555, 0.22], footL: [0.26, 0, 0.34], footR: [-0.25, 0, 0.06], heelR: 0.6, handL: [0.72, 0.82, -0.14], handR: [-0.72, 0.8, -0.14], face: [-0.1, 0, 0], jaw: 0.55, sack: [0.15, 0, 0] })),
    kick: stomp(H),
  },
  fomorelin: {
    ready: [[0, FOM], [0.4, M({ lean: -0.2, hip: [0, 0.57, -0.1], handL: [0.25, 1.5, 0.02], handR: [-0.25, 1.5, 0.02], jaw: 0.4, face: [0.1, 0, 0] })]],
    // both fists, from as high as the roof allows
    cut: blow(FOM, M({ lean: -0.24, turn: -0.3, hip: [0, 0.57, -0.12], heelL: 0.1, handL: [0.25, 1.52, 0], handR: [-0.25, 1.52, 0], face: [0.12, 0, 0], jaw: 0.5, sack: [0.1, 0, 0] }), M({ lean: 0.98, turn: -0.1, hip: [0, 0.4, 0.06], footL: [0.28, 0, 0.26], handL: [0.15, 0.28, 0.92], handR: [-0.15, 0.28, 0.92], face: [-0.1, 0, 0], jaw: 0.6, ears: -0.12, sack: [0.2, 0, 0] }), ROUND),
    // from the floor up, and whatever is in the way goes with it
    cutUp: blow(FOM, M({ lean: 0.74, turn: -0.6, hip: [-0.04, 0.42, -0.06], handR: [-0.62, 0.3, -0.12], handL: [0.52, 0.74, 0.5], face: [0, 0.4, 0] }), M({ lean: 0.02, turn: 0.4, hip: [0.02, 0.56, 0.1], footR: [-0.26, 0, 0.06], heelR: 0.5, handR: [-0.3, 1.3, 0.72], handL: [0.68, 0.6, -0.16], face: [-0.15, -0.2, 0], jaw: 0.6 }), M({ lean: 0.3, turn: -0.1, hip: [0, 0.5, 0.04], handR: [-0.42, 0.66, 0.86], handL: [0.64, 0.66, 0.1], face: [-0.05, 0.1, 0], jaw: 0.4 })),
    jab: blow(FOM, M({ lean: 0.2, turn: 0.85, hip: [0, 0.52, -0.1], handL: [0.7, 0.92, -0.3], handR: [-0.5, 0.74, 0.5], face: [0, -0.55, 0] }), M({ lean: 0.56, turn: -0.8, hip: [0, 0.48, 0.14], footL: [0.27, 0, 0.36], heelR: 0.6, handL: [0.08, 0.86, 1.06], handR: [-0.7, 0.62, -0.12], face: [0, 0.5, 0], jaw: 0.6, ears: -0.1 })),
    kick: stomp(M),
  },
};
/** His skills and throws, done by somebody this size: a long gather, the whole body behind it, and nothing left in reserve. The times are the ones acts.ts and the stage go by. */
function heavies(of: (o: Partial<Stance>) => Stance, big: boolean): Record<string, Beat[]> {
  const rest = of({}), x = big ? 0.56 : 0.5, high = big ? 1.42 : 1.3, step: Partial<Stance> = { footL: [0.27, 0, 0.34], heelR: 0.55 };
  const low = of({ lean: big ? 0.7 : 0.46, turn: -0.2, hip: [0, 0.44, -0.16], footR: [-0.27, 0, -0.2], heelR: 0.5, handL: [0.74, 0.62, -0.1], handR: [-0.74, 0.62, -0.14], gripL: 1.8, face: [0.1, 0.1, 0], ears: -0.12, jaw: 0.15, sack: [-0.4, 0, 0] });
  // both fists come down with the rest of a Fomorelin behind them; a hobgoblin leads with his belly
  const up = big ? of({ lean: -0.2, turn: 0, hip: [0, 0.57, 0], handL: [0.25, 1.5, 0.02], handR: [-0.25, 1.5, 0.02], jaw: 0.6, lift: 0.16 }) : of({ lean: -0.3, turn: 0, hip: [0, 0.57, 0.05], heelL: 0.7, heelR: 0.8, handL: [0.72, 1.1, -0.1], handR: [-0.72, 1.08, -0.1], aim: [-0.5, 0.8, -0.2], jaw: 0.6, lift: 0.14 });
  const slam = big ? of({ ...step, lean: 0.98, turn: 0, hip: [0, 0.4, 0.08], handL: [0.15, 0.28, 0.92], handR: [-0.15, 0.28, 0.92], face: [-0.1, 0, 0], jaw: 0.6, ears: -0.12, sack: [0.2, 0, 0] }) : of({ ...step, lean: -0.12, turn: 0, hip: [0, 0.5, 0.24], handL: [0.76, 0.8, -0.2], handR: [-0.76, 0.78, -0.2], aim: [-0.5, 0.4, -0.4], face: [0.05, 0, 0], jaw: 0.6, sack: [0.2, 0, 0] });
  const load = of({ lean: 0.3, turn: 0.35, hip: [0.04, 0.5, -0.1], handL: [0.72, 0.62, -0.12], face: [0, -0.1, 0] }), over = of({ lean: -0.26, turn: 0.6, hip: [0.04, 0.56, -0.14], heelL: -0.2, handL: [x, high, -0.12], gripL: 0.9, handR: [-0.56, 0.86, 0.4], face: [0.05, -0.35, 0], jaw: 0.3, ears: 0.06, sack: [0, 0, -0.1] });
  const loose = of({ ...step, lean: 0.62, turn: -0.55, hip: [0, 0.48, 0.12], handL: [0.2, 0.98, 0.9], gripL: 0, handR: [-0.74, 0.7, -0.24], face: [0, 0.3, 0], jaw: 0.6, ears: -0.08, sack: [0.1, 0, 0] }), after = of({ ...loose, lean: 0.86, hip: [0, 0.42, 0.12], handL: [0.02, 0.42, 0.84] });
  const lob = (go: number): Beat[] => [[0, rest], [go * 0.3, load], [go * 0.72, over], [go, over], [go + 0.13, loose, 1.6], [go + 0.3, after], [go + 0.38, after], [1, rest]];
  // the back of the hand, all the way round
  const side = of({ lean: 0.2, turn: 0.75, hip: [0.03, 0.52, -0.06], handL: [0.8, 0.8, -0.1], gripL: 0.9, face: [0, -0.4, 0] }), fling: Beat[] = [[0, side], [0.18, side], [0.37, loose, 1.6], [0.62, loose], [1, rest]];
  const rummage = of({ lean: 0.14, turn: 0.15, hold: big ? 0 : 1, handL: big ? [0.62, 1.16, -0.2] : [0.9, 1.0, 0.1], gripL: 0.9, handR: [-0.66, 0.72, 0.24], face: [0.05, 0.35, -0.1], jaw: 0.4, sack: [-0.1, 0, 0.12] }), lifted = of({ lean: -0.24, turn: 0, hip: [0, 0.57, -0.1], handL: [big ? 0.24 : 0.46, high + 0.06, 0], handR: [big ? -0.24 : -0.46, high + 0.06, 0], gripL: 0.5, gripR: 0.5, jaw: 0.5, face: [0.05, 0, 0] });
  const wide = of({ lean: 0, turn: 0, hip: [0, 0.55, -0.06], handL: [0.78, 1.04, 0.2], handR: [-0.78, 1.04, 0.2], gripL: 0.6, gripR: 0.6, jaw: 0.4 }); // up and round the outside of his ears
  const heave = of({ ...step, lean: 0.95, turn: 0, hip: [0, 0.42, 0.1], handL: [0.26, 0.36, 0.88], handR: [-0.26, 0.36, 0.88], gripL: 0.3, gripR: 0.3, face: [-0.1, 0, 0], jaw: 0.6, sack: [0.2, 0, 0] });
  const wall = of({ lean: 0.34, turn: -0.1, hip: [0, 0.44, -0.06], footR: [-0.27, 0, -0.22], handL: [0.12, 0.98, 0.62], gripL: 1.6, handR: big ? [-0.12, 0.84, 0.62] : [-0.66, 0.6, 0.0], face: [0.12, 0, 0], ears: -0.12, jaw: 0.05 });
  // it takes more than that to move him: his feet stay where they were
  const rocked = of({ lean: -0.1, turn: -0.1, roll: 0.08, hip: [0, 0.54, -0.1], handL: [0.74, 0.76, 0.16], handR: [-0.74, 0.7, 0.1], face: [-0.15, 0, 0.14], jaw: 0.4, ears: -0.12, sack: [-0.4, 0, 0] });
  return {
    charge: [[0, rest], [0.4, low]], butt: [[0, low], ...(big ? [[0.08, M({ lean: 0.2, turn: 0, handL: [0.78, 1.04, 0.24], handR: [-0.78, 1.04, 0.24] })], [0.16, up], [0.24, ROUND, 1.6], [0.3, slam, 1]] as Beat[] : [[0.15, up], [0.3, slam, 1.8]] as Beat[]), [0.62, slam], [1, rest]],
    lob: lob(0.42), lobJar: lob(0.42), lobTrap: lob(0.6), fling, hurl: fling,
    haul: [[0, rest], [0.15, rummage], [0.32, rummage], [0.4, wide], [0.5, lifted], [0.78, lifted], [0.85, { ...ROUND, handL: [0.28, 1.2, 0.76], handR: [-0.28, 1.2, 0.76], gripL: 0.5, gripR: 0.5 }, 1.6], [0.9, heave, 1], [1, heave]],
    guard: [[0, rest], [0.1, wall], [0.85, wall], [1, rest]], hurt: [[0, rest], [0.2, rocked], [0.5, rocked], [1, rest]],
  };
}
const HEAVY: Record<FormId, Record<string, Beat[]>> = { hobgoblin: { ...heavies(H, false), ...BLOWS.hobgoblin }, fomorelin: { ...heavies(M, true), ...BLOWS.fomorelin } };
/** Everything he does that has no version of its own is done standing up straighter, with his arms held out round what is in the way. */
const bearing = (id: FormId): Bearing => {
  const at = id === 'hobgoblin' ? HOB : FOM, big = id === 'fomorelin', of = big ? M : H, beats = HEAVY[id], out = id === 'hobgoblin' ? 0.17 : 0.14, straight = id === 'hobgoblin' ? 0.4 : 0.75;
  return {
    bare: big,
    moves({ anim, k, t, walk }) {
      if (beats[anim]) {
        const o = play(k, beats[anim]), shake = Math.min(1, k * 2.5);
        if (anim === 'charge') { const paw = Math.sin(t * 13) * shake; return { ...o, footR: [o.footR[0], Math.max(0, paw) * 0.08, o.footR[2] - paw * 0.1] }; }
        if (anim === 'haul' && k < 0.34) return { ...o, sack: [o.sack[0] + Math.sin(t * 34) * 0.05 * shake, 0, o.sack[2] + Math.sin(t * 27) * 0.05 * shake] };
        return o;
      }
      if (anim === 'tantrum') {
        // a Fomorelin beats his chest. A hobgoblin stamps, and all of him follows the foot down
        const q = Math.sin(t * (big ? 22 : 15)), a = Math.max(0, q), z = Math.max(0, -q);
        if (big) return of({ lean: -0.16 + 0.04 * Math.abs(q), turn: 0.16 * q - 0.12, hip: [0, 0.56, -0.02], handL: [0.2 + 0.34 * a, 0.92 + 0.1 * a, 0.44 + 0.16 * a], handR: [-0.2 - 0.34 * z, 0.92 + 0.1 * z, 0.44 + 0.16 * z], gripL: 2.1, face: [-0.2, 0, 0.06 * q], jaw: 0.7, ears: 0.1 });
        return of({ lean: 0.12, turn: -0.1, roll: 0.16 * q, hip: [0.05 * -q, 0.53, 0], footL: [0.25, 0.16 * a, 0.09], footR: [-0.25, 0.16 * z, 0], handL: [0.68, 0.98 + 0.12 * q, 0.2], handR: [-0.68, 0.98 - 0.12 * q, 0.2], gripL: 1.8, aim: [-0.6, 1, 0], face: [-0.15, 0, -0.12 * q], jaw: 0.6, ears: 0.1 });
      }
      // no blade to sharpen, so he knocks his fists together until they spark, in time with the strokes of the stone
      if (anim === 'hone' && big) { const f = Math.abs(Math.sin((k * 1.15 - 0.2) / 0.245 * Math.PI)), w = f ** 0.6; return of({ lean: 0.2, turn: -0.3, hip: [0, 0.53, -0.02], handL: [0.14 + 0.36 * w, 0.88, 0.62 - 0.14 * w], handR: [-0.14 - 0.36 * w, 0.88, 0.62 - 0.14 * w], gripL: 2.1, face: [0.12, 0.2, 0], jaw: 0.3 }); }
      const br = Math.sin(t * 1.3), sway = Math.sin(t * 0.7);
      if (anim === 'idle' || anim === 'stand') { const calm = anim === 'stand' ? 0.35 : 1; return { ...at, hip: [at.hip[0] + 0.03 * sway * calm, at.hip[1] + 0.008 * br, at.hip[2]], roll: 0.05 * sway * calm, lean: at.lean + 0.02 * br, handL: [at.handL[0], at.handL[1] + 0.014 * br, at.handL[2]], handR: [at.handR[0], at.handR[1] + 0.014 * br, at.handR[2]], face: [at.face[0], at.face[1] + 0.25 * Math.sin(t * 0.45) * calm, 0], jaw: 0.04 + 0.04 * Math.max(0, br) }; }
      if (anim === 'walk' || anim === 'scuttle') {
        // all of him goes over each foot before the next one can leave the floor
        const u = walk / 6.2832, c = Math.cos(walk), s = Math.sin(walk), f1 = stride(u, 0.62, 0.2, 0.09), f2 = stride(u + 0.5, 0.62, 0.2, 0.09), drop = Math.cos(walk * 2 - 0.5);
        return { ...at, hip: [0.055 * s, at.hip[1] - 0.012 - 0.022 * drop, at.hip[2]], lean: at.lean + 0.08 + 0.03 * drop, turn: at.turn * 0.4 + 0.24 * c, roll: 0.15 * s, footL: [at.footL[0] * 0.9, f1[1], f1[0]], footR: [at.footR[0] * 0.9, f2[1], f2[0]], heelL: f1[2] * 0.4, heelR: f2[2] * 0.4, handL: [at.handL[0], at.handL[1] + 0.03 * c, at.handL[2] - 0.16 * c], handR: [at.handR[0], at.handR[1] - 0.03 * c, at.handR[2] + 0.16 * c], face: [0.02, -0.14 * c, -0.08 * s], sack: [at.sack[0], 0, 0.12 * Math.sin(walk - 0.6)] };
      }
      return null;
    },
    carry: (o) => ({ ...o, lean: o.lean * straight, hip: [o.hip[0], Math.min(0.57, o.hip[1] + 0.07), o.hip[2]], footL: [o.footL[0] * 1.35, o.footL[1], o.footL[2]], footR: [o.footR[0] * 1.35, o.footR[1], o.footR[2]], handL: [o.handL[0] + out, o.handL[1] + 0.06, o.handL[2] + 0.1], handR: [o.handR[0] - out, o.handR[1] + 0.06, o.handR[2] + 0.1], hold: 0 }),
  };
};

/** How many times their usual size the things he throws are. */
export const heft = (id: FormId) => Math.max(1.1, FORMS[id].size * 0.53);

/** Him, turned into this. Plays every move he has, and can hold what he holds, except that a Fomorelin fights with his hands. */
export function form(id: FormId): Model & { bones: Bones; kit: Kit } {
  const b = skeleton(), { size } = FORMS[id], big = id === 'fomorelin', blade = b.slots.gripR.joint([0, 0, 0]); b.size = size; body(b, id);
  b.root.userData.panes = big ? 3.2 : 2.6; b.root.userData.ink = { wide: 0.012, not: new Set([b.mouth, b.grin, b.plain, ...b.eyes.flatMap((e) => [e.look, e.brow])]) } satisfies Ink;
  // what he carries has not grown
  const own = 1.14 / size; b.swing.scale.setScalar(own * 1.15); b.slots.bag.position.set(big ? -0.1 : 0, big ? 0.16 : 0.13, big ? -0.17 : -0.17); b.slots.gripR.scale.setScalar((big ? 1.2 : 1.9) * own / BUILD[id].hand * 1.24); b.slots.gripL.scale.copy(b.slots.gripR.scale);
  const arms = rack(blade); blade.visible = true; const bulk = BAGS.sack(b); b.slots.bag.parts.length = 0; // his straps have burst
  const edges = new Map(arms.all.map(({ id: w, on }) => [w as string, edge(on)])), kit: Kit = { ...tools(b, blade), bulk, edge: edge(blade), whet: WHET.cleaver };
  const hold = (w: string) => { arms.hold(big ? '' : w); kit.edge = edges.get(w) ?? kit.edge; kit.whet = WHET[w as WeaponId] ?? kit.whet; }; hold('cleaver'); b.root.scale.setScalar(size);
  if (big) kit.stone.position.set(0, 0.88, 0.66); kit.lid.scale.multiplyScalar(big ? 0.55 : 0.75);
  // what he is about to throw is as big in his hand as it will be in the air
  b.root.updateMatrixWorld(true); for (const j of [kit.flask, kit.jaws, kit.pot, kit.bonce]) j.scale.multiplyScalar((1.35 * heft(id)) / j.getWorldScale(new THREE.Vector3()).x);
  return { root: b.root, w: size * 2.9, h: size * 2.1, foe: true, hold, bones: b, kit, pose: poser(b, kit, bearing(id)) };
}
