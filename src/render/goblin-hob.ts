import { FEATS } from './form-acts';
import { Clay, stuff } from './clay';
import { BAGS } from './goblin-gear';
import { edge, leaf, tools } from './goblin';
import { face } from './goblin-face';
import { type Bones, SH, skeleton, TH, type V } from './goblin-bones';
import { type Beat, type Bearing, type Kit, play, poser, REST, type Stance, stride } from './goblin-moves';
import { rack, WHET } from './arms';
import { hide } from './hide';
import { FORMS } from './goblin-forms';
import type { Ink } from './ink';
import { Joint, mat, type Model } from './rig';
import type { WeaponId } from '../sim/data';

/* The hobgoblin people are fighting as today: new flesh over the Merchant's own skeleton. His successor, on the creeps' skeletons, is in
   form-bodies.ts and goblin-forms.ts and waits for George. When he says yes this file goes, and so does `Bearing` in goblin-moves.ts. */
type Ring = [number, number, number, number, number];
interface Build { skin: string; under: string; /** Where a muscle or the belly catches the light. */ lit: string; paw: string; head: number; /** Half the breadth of his shoulders. */ wide: number; hand: number; foot: number; /** Upper arm and forearm, and how thick each is. */ long: [number, number]; arm: number; fore: number; leg: number; apart: number; hips: Ring[]; waist: Ring[]; chest: Ring[] }
// all belly: it goes in front and he comes along behind it
const B: Build = { skin: '34501f', under: '4c6a30', lit: '587236', paw: '5a5230', head: 0.66, wide: 0.35, hand: 1.45, foot: 1.45, long: [0.255, 0.25], arm: 1.75, fore: 1.7, leg: 1.75, apart: 0.17,
  hips: [[0, -0.09, 0, 0.21, 0.18], [0, 0, 0.03, 0.29, 0.25], [0, 0.08, 0.055, 0.335, 0.3]], waist: [[0, -0.05, 0.055, 0.33, 0.295], [0, 0.04, 0.07, 0.355, 0.325], [0, 0.13, 0.05, 0.34, 0.295]], chest: [[0, -0.05, 0.05, 0.345, 0.3], [0, 0.05, 0.01, 0.325, 0.235], [0, 0.15, -0.02, 0.31, 0.19], [0, 0.22, -0.03, 0.2, 0.14]] };

function body(b: Bones) {
  const skin = stuff(B.skin, 'skin', { under: B.under, amp: 0.12 }), lit = stuff(B.lit, 'skin', { amp: 0.12 }), paw = stuff(B.paw, 'skin', { amp: 0.5 }), nail = stuff('2c1c18', 'horn', { amp: 0.4 }), brow = stuff('3c5a26', 'skin', { amp: 0.12 }), { hips, waist, chest, neck, head, jaw } = b, [U, F] = b.arm = B.long;
  for (const a of [b.L, b.R]) { a.up.position.x = B.wide * a.s; a.fore.position.y = -U; a.hand.position.y = -F; a.hand.scale.setScalar(B.hand); a.foot.scale.setScalar(B.foot); a.thigh.position.x = B.apart * a.s; }
  // a neck like that carries its head forward, not up
  head.scale.setScalar(B.head); neck.position.set(0, 0.2, 0.05); head.position.set(0, 0.11, 0.03);
  const clay = new Clay(b.root, 0.024, 0.008);
  clay.body(hips, skin, B.hips, { k: 0.06 }).body(waist, skin, B.waist, { k: 0.06 }).body(chest, skin, B.chest, { k: 0.06 });
  // the belly, hung over the belt, with a chest resting on it and a navel you could lose a coin in
  clay.lump(waist, lit, [0, -0.01, 0.17], [0.345, 0.27, 0.3], { k: 0.03 });
  for (const s of [1, -1]) clay.lump(chest, lit, [0.16 * s, 0.085, 0.18], [0.16, 0.1, 0.13], { k: 0.006, turn: [0.25, 0.25 * s, -0.12 * s] }).lump(waist, skin, [0.27 * s, -0.04, 0.02], [0.12, 0.1, 0.17], { k: 0.02 }).run(chest, skin, [[0.05 * s, 0.29, -0.03, 0.09], [0.17 * s, 0.24, -0.04, 0.1], [B.wide * 0.95 * s, 0.17, -0.01, 0.08]], { k: 0.05 });
  clay.lump(waist, skin, [0.01, -0.03, 0.475], [0.04, 0.028, 0.05], { cut: true, k: 0.02 });
  clay.run(neck, skin, [[0, -0.09, -0.03, 0.16], [0, 0, 0, 0.13], [0, 0.1, 0.03, 0.1]], { k: 0.06 });
  // the same skull as his, so the same face fits it, with the jowls of a man who finishes other people's dinners or the jaw of one who bends their doors
  clay.body(head, brow, [[0, 0.2, -0.17, 0.1, 0.1], [0, 0.205, -0.11, 0.158, 0.138], [0, 0.212, 0.0, 0.196, 0.15], [0, 0.212, 0.1, 0.188, 0.128], [0, 0.206, 0.158, 0.132, 0.08]], { k: 0.05 * B.head }).body(head, brow, [[0, 0.09, -0.06, 0.125, 0.1], [0, 0.09, 0.06, 0.134, 0.1], [0, 0.085, 0.155, 0.1, 0.078]], { k: 0.05 * B.head });
  for (const e of b.eyes) e.at.position.z += 0.012; face(b);
  clay.body(jaw, brow, [[0, 0.02, -0.02, 0.15, 0.09], [0, -0.02, 0.07, 0.17, 0.09], [0, -0.05, 0.15, 0.12, 0.055]], { k: 0.04 }); for (const s of [1, -1]) clay.lump(jaw, brow, [0.125 * s, 0.025, 0.09], [0.07, 0.085, 0.08], { k: 0.03 });
  for (const s of [1, -1]) { const e = s > 0 ? b.earL : b.earR, k = 1.15, cut = (g: ReturnType<typeof leaf>) => g.scale(k, k, k); e.put(cut(leaf(s, -1, 1, 1, 0.05, 0)), mat('74804e')).put(cut(leaf(s, -0.72, 0.62, 0.86, 0.004, 0.011)), mat('a8452e')); if (s > 0) for (const [x, y] of [[0.09, -0.085], [0.14, -0.085]]) e.ball([x, y, 0.02], [0.022, 0.028, 0.02], mat('d8a848', 4)); clay.lump(head, skin, [0.17 * s, 0.17, -0.02], [0.05, 0.062, 0.05], { k: 0.03 }); }
  for (const a of [b.L, b.R]) {
    const s = a.s, m = B.arm, f = B.fore, l = B.leg;
    clay.lump(a.collar, skin, [B.wide * s, 0.01, -0.002], [0.09 * m, 0.092 * m, 0.092 * m], { k: 0.03 });
    clay.run(a.up, skin, [[0, 0, 0, 0.074 * m], [0, -U * 0.3, 0.004, 0.078 * m], [0, -U * 0.65, 0.004, 0.07 * m], [0, -U, 0, 0.055 * m]], { k: 0.05 });
    clay.run(a.fore, skin, [[0, 0, 0, 0.05 * m], [0, -F * 0.3, 0.003, 0.07 * f], [0, -F * 0.7, 0.002, 0.056 * f], [0, -F, 0, 0.042 * f]], { k: 0.035 });
    // knuckles first and fingers second
    clay.body(a.hand, paw, [[0, 0.02, 0, 0.044, 0.04], [0, -0.04, 0.002, 0.066, 0.046], [0, -0.09, 0.006, 0.074, 0.044]], { k: 0.03, bend: 0.03 });
    for (const [i, x] of [-0.045, 0, 0.045].entries()) { const n = [0.112, 0.125, 0.108][i]; clay.run(a.fingers, paw, [[x, 0.01, 0, 0.034], [x * 1.25, -0.06, 0.018, 0.032]], { k: 0.01, bend: 0.016 }).run(a.tips, paw, [[x * 1.25, 0, 0, 0.031], [x * 1.3, 0.065 - n, -0.006, 0.026]], { k: 0.01, bend: 0.016 }).run(a.tips, nail, [[x * 1.3, 0.065 - n, -0.006, 0.02], [x * 1.35, 0.038 - n, 0.004, 0.008]], { k: 0.008, bend: 0.016 }); }
    clay.run(a.thumb, paw, [[0, 0, 0, 0.036], [0.035 * s, -0.045, 0.02, 0.032], [0.04 * s, -0.085, 0.04, 0.024]], { k: 0.02, bend: 0.016 });
    clay.run(a.thigh, skin, [[0, 0.02, -0.01, 0.094 * l], [0.014 * s, -TH * 0.35, 0.008, 0.096 * l], [0.004 * s, -TH * 0.72, 0.012, 0.078 * l], [0, -TH, 0, 0.056 * l]], { k: 0.05 });
    clay.run(a.shin, skin, [[0, 0, 0, 0.054 * l], [0.004 * s, -SH * 0.28, -0.024, 0.068 * l], [0, -SH * 0.65, -0.008, 0.044 * l], [0, -SH, 0, 0.038 * l]], { k: 0.035 });
  }
  clay.build(hide, 'hobgoblin'); b.root.userData.clay = undefined;

  const gold = mat('d8a040', 4), red = mat('6c2424'), dark = mat('521c20'), kerchief = mat('c08a30');
  /** A neckerchief, a belt or a rope: a ring of short bars. */
  const ring = (j: Joint, at: V, x: number, z: number, thick: number, m = gold, drop = 0, n = 16) => { const p = (i: number): V => { const q = (i / n) * 6.2832; return [at[0] + Math.sin(q) * x, at[1] - drop * Math.cos(q), at[2] + Math.cos(q) * z]; }; for (let i = 0; i < n; i++) j.bar(p(i), p(i + 1), thick, thick, m, 1, 6); };
  /** Rags hanging from his belt. from, to: which way round, 0 being the front. */
  const rags = (x: number, z: number, long: number, n: number, from = 0, to = 6.2832) => { for (let i = 0; i < n; i++) { const q = from + ((i + 0.5) / n) * (to - from), l = long * (0.76 + 0.12 * ((i * 5) % 4)), j = hips.joint([Math.sin(q) * x, 0, Math.cos(q) * z], [0, q, 0]), w = (x * (to - from) * 0.58) / n; b.flaps.push(j); j.plate([[-w, 0.05], [w, 0.05], [w * 1.12, -l * 0.7], [w * 0.4, -l], [-w * 0.2, -l * 0.78], [-w * 1.1, -l * 0.95]], 0.02, i % 3 ? red : dark, [0, 0, 0.02], [-0.12, 0, 0]); } };
  const cloth = new Clay(b.root, 0.026, 0.008);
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

/* How they carry it. The goblin darts; these two have to start early and cannot stop. Every blow is a long lift, a drop that
   gathers speed, and a wait while the floor settles. They land at the same moment his do: LANDS in goblin-moves.ts. */
const HOB: Stance = { ...REST, hip: [0, 0.555, 0], lean: 0.06, turn: -0.32, footL: [0.25, 0, 0.09], footR: [-0.24, 0, -0.07], splay: 0.55, handL: [0.6, 0.6, 0.12], gripL: 1.1, handR: [-0.6, 0.58, 0.14], aim: [0.02, 0.1, 1], face: [-0.02, 0.2, 0], sack: [-0.05, 0, 0] };
const H = (o: Partial<Stance>): Stance => ({ ...HOB, ...o });
const blow = (rest: Stance, up: Stance, down: Stance): Beat[] => [[0, rest], [0.24, up], [0.31, up], [0.42, down, 2.4], [0.7, down], [1, rest]];
const stomp = (): Beat[] => blow(HOB, H({ lean: -0.06, roll: 0.16, hip: [0.09, 0.56, -0.05], footR: [-0.24, 0.3, 0.22], heelR: -0.3, handL: [0.72, 0.95, 0.1], handR: [-0.7, 0.85, 0], jaw: 0.3 }), H({ lean: 0.42, roll: -0.08, hip: [-0.05, 0.42, 0.1], footR: [-0.22, 0, 0.36], handL: [0.7, 0.5, 0.05], handR: [-0.66, 0.5, 0.2], jaw: 0.5, face: [0.1, 0, 0] }));
const BLOWS: Record<string, Beat[]> = {
  ready: [[0, HOB], [0.4, H({ lean: -0.14, turn: -0.5, hip: [-0.04, 0.55, -0.08], handR: [-0.58, 1.3, 0.02], aim: [-0.2, 0.8, -0.5], handL: [0.6, 0.86, 0.36], face: [0, 0.3, 0], jaw: 0.25 })]],
  // the whole weight of him goes up with the cleaver and comes down on top of it
  cut: blow(HOB, H({ lean: -0.18, turn: -0.55, hip: [-0.05, 0.56, -0.1], heelR: 0.1, handR: [-0.56, 1.36, -0.02], aim: [-0.2, 0.75, -0.6], handL: [0.62, 0.88, 0.34], face: [0.04, 0.35, 0], jaw: 0.25 }), H({ lean: 0.72, turn: 0.06, hip: [0, 0.41, 0.12], footL: [0.26, 0, 0.36], heelR: 0.5, handR: [-0.3, 0.44, 0.84], aim: [0.02, -0.35, 1], handL: [0.68, 0.72, -0.1], face: [0, 0.05, 0], jaw: 0.55, ears: -0.1, sack: [0.12, 0, 0] })),
  // round the side, belly and all
  cutUp: blow(HOB, H({ lean: 0.1, turn: -0.95, hip: [-0.06, 0.53, -0.06], handR: [-0.7, 0.66, -0.2], aim: [-0.6, 0.1, -0.8], handL: [0.5, 0.72, 0.46], face: [0, 0.7, 0], jaw: 0.2 }), H({ lean: 0.26, turn: 0.75, hip: [0.06, 0.5, 0.08], footR: [-0.24, 0, 0.12], heelR: 0.4, handR: [-0.06, 0.8, 0.8], aim: [0.75, 0.05, 0.65], handL: [0.68, 0.66, -0.24], face: [0, -0.5, 0], jaw: 0.5, sack: [-0.05, 0, 0.25] })),
  // he simply arrives
  jab: blow(HOB, H({ lean: 0.24, turn: -0.1, hip: [0, 0.5, -0.17], handL: [0.68, 0.66, -0.1], handR: [-0.68, 0.64, -0.1], face: [0.1, 0, 0], jaw: 0.1 }), H({ lean: -0.32, turn: 0, hip: [0, 0.555, 0.22], footL: [0.26, 0, 0.34], footR: [-0.25, 0, 0.06], heelR: 0.6, handL: [0.72, 0.82, -0.14], handR: [-0.72, 0.8, -0.14], face: [-0.1, 0, 0], jaw: 0.55, sack: [0.15, 0, 0] })),
  kick: stomp(),
};
/** It takes more than that to move him: his feet stay where they were. */
const rocked = ((): Beat[] => { const o = H({ lean: -0.1, turn: -0.1, roll: 0.08, hip: [0, 0.54, -0.1], handL: [0.74, 0.76, 0.16], handR: [-0.74, 0.7, 0.1], face: [-0.15, 0, 0.14], jaw: 0.4, ears: -0.12, sack: [-0.4, 0, 0] }); return [[0, HOB], [0.2, o], [0.5, o], [1, HOB]]; })();
/** What only the forms do (form-acts.ts). */
const FEAT: Record<string, Beat[]> = (() => {
  const high = BLOWS.cut[2][1], down = BLOWS.cut[3][1], low = H({ lean: 0.4, turn: 0, hip: [0, 0.42, -0.06], handL: [0.72, 0.6, -0.14], handR: [-0.72, 0.6, -0.14], jaw: 0.2 });
  const air = H({ lean: 0.1, turn: 0, hip: [0, 0.5, -0.06], footL: [0.27, 0.06, 0.3], footR: [-0.27, 0.06, 0.28], handL: [0.72, 1.05, 0.1], handR: [-0.72, 1.02, 0.1], aim: [-0.5, 0.8, 0.2], jaw: 0.6 });
  // back on his behind with his legs out, one hand on his knee, very pleased
  const sat = H({ lean: -0.06, turn: 0, hip: [0, 0.2, 0], footL: [0.3, 0, 0.46], footR: [-0.3, 0, 0.44], heelL: -0.3, heelR: -0.3, splay: 0.6, handL: [0.52, 0.46, 0.36], gripL: 1.0, handR: [-0.66, 0.5, 0.16], aim: [-0.3, 0.3, 0.9], face: [-0.05, 0, 0], jaw: 0.4 });
  const ready = H({ lean: -0.3, turn: 0, hip: [0, 0.545, 0.14], footL: [0.28, 0, 0.16], footR: [-0.27, 0, -0.14], handL: [0.76, 0.86, -0.16], handR: [-0.76, 0.84, -0.16], aim: [-0.6, 0.5, -0.3], face: [0.12, 0, 0], jaw: 0.1 });
  return {
    raise: [[0, HOB], [0.12, high], [1, { ...high, lean: high.lean - 0.12, hip: [-0.05, 0.57, -0.14], handR: [-0.55, 1.4, -0.12], jaw: 0.45 }]], fell: [[0, { ...high, lean: high.lean - 0.12 }], [0.17, down, 2.4], [0.62, down], [1, HOB]],
    // in it goes, and out it comes again
    belly: [[0, HOB], [0.16, ready], [0.24, ready], [0.32, { ...ready, lean: 0.14, hip: [0, 0.5, -0.12], jaw: 0.3 }], [0.42, { ...ready, lean: -0.42, hip: [0, 0.56, 0.3], heelR: 0.6, jaw: 0.6, sack: [0.2, 0, 0] }, 1.4], [0.66, { ...ready, hip: [0, 0.555, 0.22], jaw: 0.5 }], [1, HOB]],
    stamp: stomp(), sit: [[0, HOB], [0.08, low], [0.14, air], [0.2, sat, 1.6], [0.82, sat], [0.86, low], [0.91, air], [0.95, low], [1, HOB]],
  };
})();
const HEAVY: Record<string, Beat[]> = { hurt: rocked, ...BLOWS, ...FEAT };
/** Everything he does that has no version of its own is done standing up straighter, with his arms held out round what is in the way. */
const bearing: Bearing = {
  moves({ anim, k, t, walk }) {
    if (HEAVY[anim]) {
      const o = play(k, HEAVY[anim]);
      // the longer he holds it the more of him shakes
      if (anim === 'raise') { const s = Math.sin(t * 41) * 0.03 * k; return { ...o, roll: o.roll + s, handR: [o.handR[0] + s, o.handR[1] + s * 0.6, o.handR[2]], face: [o.face[0], o.face[1], s] }; }
      if (anim === 'sit' && k > 0.2 && k < 0.82) { const b = Math.min(...FEATS.sit.hits.map((h) => { const u = (h - k * FEATS.sit.end) / 0.16; return u > -0.6 && u < 1 ? (u > 0 ? -Math.sin(u * Math.PI) : 0.35) : 0; })); return { ...o, hip: [0, o.hip[1] - b * 0.13, 0], handL: [o.handL[0], o.handL[1] - b * 0.12, o.handL[2]], handR: [o.handR[0], o.handR[1] - b * 0.2, o.handR[2]], roll: 0.06 * Math.sin(t * 5), face: [o.face[0], 0.3 * Math.sin(t * 2.2), 0] }; }
      return o;
    }
    if (anim === 'tantrum') {
      // he stamps, and all of him follows the foot down
      const q = Math.sin(t * 15), a = Math.max(0, q), z = Math.max(0, -q);
      return H({ lean: 0.12, turn: -0.1, roll: 0.16 * q, hip: [0.05 * -q, 0.53, 0], footL: [0.25, 0.16 * a, 0.09], footR: [-0.25, 0.16 * z, 0], handL: [0.68, 0.98 + 0.12 * q, 0.2], handR: [-0.68, 0.98 - 0.12 * q, 0.2], gripL: 1.8, aim: [-0.6, 1, 0], face: [-0.15, 0, -0.12 * q], jaw: 0.6, ears: 0.1 });
    }
    const br = Math.sin(t * 1.3), sway = Math.sin(t * 0.7);
    if (anim === 'idle' || anim === 'stand') { const calm = anim === 'stand' ? 0.35 : 1; return { ...HOB, hip: [HOB.hip[0] + 0.03 * sway * calm, HOB.hip[1] + 0.008 * br, HOB.hip[2]], roll: 0.05 * sway * calm, lean: HOB.lean + 0.02 * br, handL: [HOB.handL[0], HOB.handL[1] + 0.014 * br, HOB.handL[2]], handR: [HOB.handR[0], HOB.handR[1] + 0.014 * br, HOB.handR[2]], face: [HOB.face[0], HOB.face[1] + 0.25 * Math.sin(t * 0.45) * calm, 0], jaw: 0.04 + 0.04 * Math.max(0, br) }; }
    if (anim === 'walk' || anim === 'scuttle') {
      // all of him goes over each foot before the next one can leave the floor
      const u = walk / 6.2832, c = Math.cos(walk), s = Math.sin(walk), f1 = stride(u, 0.62, 0.2, 0.09), f2 = stride(u + 0.5, 0.62, 0.2, 0.09), drop = Math.cos(walk * 2 - 0.5);
      return { ...HOB, hip: [0.055 * s, HOB.hip[1] - 0.012 - 0.022 * drop, HOB.hip[2]], lean: HOB.lean + 0.08 + 0.03 * drop, turn: HOB.turn * 0.4 + 0.24 * c, roll: 0.15 * s, footL: [HOB.footL[0] * 0.9, f1[1], f1[0]], footR: [HOB.footR[0] * 0.9, f2[1], f2[0]], heelL: f1[2] * 0.4, heelR: f2[2] * 0.4, handL: [HOB.handL[0], HOB.handL[1] + 0.03 * c, HOB.handL[2] - 0.16 * c], handR: [HOB.handR[0], HOB.handR[1] - 0.03 * c, HOB.handR[2] + 0.16 * c], face: [0.02, -0.14 * c, -0.08 * s], sack: [HOB.sack[0], 0, 0.12 * Math.sin(walk - 0.6)] };
    }
    return null;
  },
  carry: (o) => ({ ...o, lean: o.lean * 0.4, hip: [o.hip[0], Math.min(0.57, o.hip[1] + 0.07), o.hip[2]], footL: [o.footL[0] * 1.35, o.footL[1], o.footL[2]], footR: [o.footR[0] * 1.35, o.footR[1], o.footR[2]], handL: [o.handL[0] + 0.17, o.handL[1] + 0.06, o.handL[2] + 0.1], handR: [o.handR[0] - 0.17, o.handR[1] + 0.06, o.handR[2] + 0.1], hold: 0 }),
};

/** Him, turned into a hobgoblin. */
export function hob(): Model & { bones: Bones; kit: Kit } {
  const b = skeleton(), { size } = FORMS.hobgoblin, blade = b.slots.gripR.joint([0, 0, 0]); b.size = size; body(b);
  b.root.userData.panes = 2.6; b.root.userData.ink = { wide: 0.012, not: new Set([b.mouth, b.grin, b.plain, ...b.eyes.flatMap((e) => [e.look, e.brow])]) } satisfies Ink;
  // what he carries has not grown
  const own = 1.14 / size; b.swing.scale.setScalar(own * 1.15); b.slots.bag.position.set(0, 0.13, -0.17); b.slots.gripR.scale.setScalar(1.9 * own / B.hand * 1.24); b.slots.gripL.scale.copy(b.slots.gripR.scale);
  const arms = rack(blade); blade.visible = true; const bulk = BAGS.sack(b); b.slots.bag.parts.length = 0; // his straps have burst
  const edges = new Map(arms.all.map(({ id: w, on }) => [w as string, edge(on)])), kit: Kit = { ...tools(b, blade), bulk, edge: edge(blade), whet: WHET.cleaver };
  const hold = (w: string) => { arms.hold(w); kit.edge = edges.get(w) ?? kit.edge; kit.whet = WHET[w as WeaponId] ?? kit.whet; }; hold('cleaver'); b.root.scale.setScalar(size);
  kit.lid.scale.multiplyScalar(0.75);
  // what he is about to throw is as big in his hand as it will be in the air
  return { root: b.root, w: size * 2.9, h: size * 2.1, foe: true, hold, bones: b, kit, pose: poser(b, kit, bearing) };
}
