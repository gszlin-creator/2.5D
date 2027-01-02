import * as THREE from 'three';
import { rack } from './arms';
import { Clay, stuff } from './clay';
import { ease, type V } from './frames/motion';
import { person } from './frames/person';
import { BIG, PERSON, sized } from './frames/library';
import { leaf } from './goblin';
import { headOn } from './goblin-bones';
import { face } from './goblin-face';
import { BAGS } from './goblin-gear';
import { hide } from './hide';
import { Joint, mat } from './rig';

/* The flesh of what the Merchant turns into. The bones are the library's, the same ones every foe that stands up has: a hobgoblin is the
   ordinary tall person with his arms and legs set wider and a great deal of dinner hung on the front; a Fomorelin is the giant. What is
   his own goes on top: the head, the eyes, the grin, the ears, red and gold, and a sack that has not grown. */

type Ring = [number, number, number, number, number];
const T = Math.PI * 2, gold = mat('d8a040', 4), red = mat('6c2424', 3), dark = mat('3c1418', 3), kerchief = mat('c08a30', 3), steel = mat('4a5260', 4);

const HOBGOBLIN = (() => { const p = sized(PERSON, { size: 1.06, heft: 2.4, ways: { gut: 0.55, waddle: 0.8, wide: 0.5, plod: true, calm: 0.8, hands: { main: [0.66, -0.62, 0.34], off: [0.7, -0.6, 0.26] }, blow: ['chop', 'both'] } }, 1); return { ...p, hips: [0, 1.24, -0.04] as V, waist: [0, 1.38, -0.01] as V, chest: [0, 1.73, 0.05] as V, neck: [0, 2.23, 0.2] as V, head: [0, 2.38, 0.34] as V, arm: { top: [0.49, 2.08, 0.08] as V, mid: [0.95, 1.8, 0.02] as V, end: [1.28, 1.5, 0.12] as V, tip: [1.28, 1.24, 0.15] as V }, leg: { top: [0.42, 1.2, -0.03] as V, mid: [0.67, 0.7, 0.1] as V, end: [0.79, 0.18, 0.09] as V, tip: [0.82, 0, 0.24] as V } }; })();
const FOMORELIN = (() => { const p = sized(BIG, { size: 1.5, heft: 4, ways: { plod: true, calm: 0.8, wide: 0.7, hands: { main: [0.5, -0.66, 0.3], off: [0.42, -0.5, 0.56] }, blow: ['both', 'both'] } }, 4); return { ...p, neck: [0, 4.22, 0.36] as V, head: [0, 4.42, 0.6] as V, arm: { top: [1.28, 4.02, 0.02] as V, mid: [1.76, 2.98, -0.16] as V, end: [2.04, 1.94, 0.12] as V, tip: [2.04, 1.3, 0.16] as V } }; })();

/** Clay measures how thick a thing is in the world's units, even on a joint that has been made bigger. */
const fat = <R extends number[]>(rows: R[], k: number) => rows.map((r) => r.map((v, i) => (i < 3 ? v : v * k)) as R);

/** Everything a form is made of that its moves have to get hold of. */
export function formBody(big: boolean) {
  const root = new Joint(), man = person(root, big ? FOMORELIN : HOBGOBLIN), { hips, belly, chest, neck, gut } = man, skull = man.head.joint([0, 0, 0]), b = headOn(skull), K = big ? 2.25 : 1.46; skull.scale.setScalar(K);
  const skin = stuff(big ? '263a20' : '34501f', 'skin', { under: big ? '334a2a' : '4c6a30', amp: 0.12 }), lit = stuff(big ? '3e5830' : '587236', 'skin', { amp: 0.12 }), flab = stuff('3d5a24', 'skin', { under: '506c30', amp: 0.16 }), paw = stuff(big ? '4e4a2c' : '5a5230', 'skin', { amp: 0.5 }), nail = stuff('2c1c18', 'horn', { amp: 0.4 }), brow = stuff(big ? '34522a' : '3c5a26', 'skin', { amp: 0.12 });
  const clay = new Clay(root, big ? 0.075 : 0.046, 0.02), ring = (...r: Ring[]) => r;

  if (big) {
    clay.body(hips, skin, ring([0, -0.4, 0, 0.56, 0.48], [0, 0, 0, 0.74, 0.6], [0, 0.28, 0.02, 0.76, 0.56]), { k: 0.2 }).body(belly, skin, ring([0, -0.1, 0, 0.76, 0.58], [0, 0.24, 0.02, 0.82, 0.6], [0, 0.56, 0, 1.0, 0.68]), { k: 0.2 }).body(chest, skin, ring([0, -0.2, 0, 1.02, 0.7], [0, 0.1, -0.06, 1.26, 0.82], [0, 0.44, -0.16, 1.34, 0.82], [0, 0.72, -0.16, 0.95, 0.62]), { k: 0.2 });
    for (const s of [1, -1]) {
      // a few slabs with an edge to each, or he is only a large smooth boy
      clay.lump(chest, lit, [0.52 * s, 0.32, 0.48], [0.58, 0.42, 0.34], { k: 0.03, turn: [-0.15, 0.3 * s, 0.12 * s] }).lump(chest, skin, [0.98 * s, -0.02, -0.18], [0.42, 0.78, 0.52], { k: 0.1, turn: [0, 0, -0.34 * s] });
      clay.run(chest, skin, [[0.16 * s, 0.98, -0.1, 0.32], [0.62 * s, 0.84, -0.18, 0.4], [1.2 * s, 0.5, -0.08, 0.32]], { k: 0.15 });
      for (const [y, w] of [[0.5, 0.3], [0.2, 0.29], [-0.08, 0.26]]) clay.lump(belly, lit, [0.27 * s, y, 0.52], [w, 0.15, 0.2], { k: 0.02 });
      clay.lump(belly, skin, [0.72 * s, 0.3, 0.2], [0.2, 0.34, 0.3], { k: 0.05, turn: [0, 0, 0.35 * s] });
    }
    clay.run(neck, skin, [[0, -0.3, -0.2, 0.56], [0, 0, 0, 0.5], [0, 0.26, 0.2, 0.4]], { k: 0.2 });
  } else {
    // a pear, not a ball: a long narrow barrel of ribs leaning into it, and all the weight slung underneath, in rolls that lie on one another
    clay.body(hips, skin, ring([0, -0.24, 0.02, 0.56, 0.42], [0, 0, 0.03, 0.73, 0.53], [0, 0.16, 0.05, 0.72, 0.54]), { k: 0.13 }).body(belly, skin, ring([0, -0.08, 0.04, 0.72, 0.54], [0, 0.12, 0.04, 0.64, 0.49], [0, 0.28, 0.03, 0.55, 0.42]), { k: 0.13 }).body(chest, skin, ring([0, -0.06, 0.01, 0.53, 0.41], [0, 0.18, 0, 0.53, 0.4], [0, 0.37, 0.03, 0.45, 0.33], [0, 0.52, 0.08, 0.28, 0.23]), { k: 0.13 });
    // the belly goes in front and he comes along behind it. It is hung on a joint of its own, which is always late
    clay.lump(gut, flab, [0, 0.16, 0.26], [0.57, 0.24, 0.36], { k: 0.03 }).lump(gut, flab, [0, -0.08, 0.37], [0.71, 0.31, 0.55], { k: 0.022 }).lump(gut, flab, [0, -0.3, 0.42], [0.69, 0.28, 0.54], { k: 0.05 }).lump(gut, lit, [0.02, -0.1, 0.84], [0.34, 0.15, 0.11], { k: 0.03 }).lump(gut, skin, [0.015, -0.27, 0.97], [0.08, 0.035, 0.08], { cut: true, k: 0.03 });
    for (const s of [1, -1]) clay.lump(belly, skin, [0.57 * s, 0.0, 0.0], [0.24, 0.15, 0.42], { k: 0.03 }).lump(chest, lit, [0.24 * s, 0.17, 0.27], [0.26, 0.19, 0.18], { k: 0.012, turn: [0.1, 0.3 * s, -0.22 * s] }).run(chest, skin, [[0.06 * s, 0.62, 0.08, 0.17], [0.26 * s, 0.5, 0.03, 0.17], [0.47 * s, 0.37, 0.03, 0.16]], { k: 0.12 });
    clay.run(neck, skin, [[0, -0.14, -0.05, 0.27], [0, 0, 0, 0.25], [0, 0.18, 0.08, 0.23]], { k: 0.12 });
  }

  // the same skull as his, so the same face fits it, with the jowls of a man who finishes other people's dinners or the jaw of one who bends their doors
  clay.body(skull, brow, fat([[0, 0.2, -0.17, 0.1, 0.1], [0, 0.205, -0.11, 0.158, 0.138], [0, 0.212, 0.0, 0.196, 0.15], [0, 0.212, 0.1, 0.188, 0.128], [0, 0.206, 0.158, 0.132, 0.08]], K / 0.84), { k: 0.05 * K }).body(skull, brow, [[0, 0.09, -0.06, 0.125, 0.1], [0, 0.09, 0.06, 0.134, 0.1], [0, 0.085, 0.155, 0.1, 0.078]], { k: 0.05 * K });
  for (const e of b.eyes) e.at.position.z += 0.012; face(b);
  if (big) clay.body(b.jaw, brow, fat([[0, 0.02, 0.0, 0.15, 0.07], [0, -0.01, 0.08, 0.165, 0.08], [0, -0.05, 0.16, 0.115, 0.06]], K / 0.84), { k: 0.06 });
  else { clay.body(b.jaw, brow, fat([[0, 0.02, -0.02, 0.15, 0.09], [0, -0.02, 0.07, 0.17, 0.09], [0, -0.05, 0.15, 0.12, 0.055]], K / 0.84), { k: 0.06 }); for (const s of [1, -1]) clay.lump(b.jaw, brow, [0.125 * s, 0.025, 0.09], [0.07, 0.085, 0.08], { k: 0.04 }); }
  for (const s of [1, -1]) { const e = s > 0 ? b.earL : b.earR, k = big ? 1.22 : 1.15, cut = (g: ReturnType<typeof leaf>) => g.scale(k, k, k); e.put(cut(leaf(s, -1, 1, 1, 0.05, 0)), mat('74804e')).put(cut(leaf(s, -0.72, 0.62, 0.86, 0.004, 0.011)), mat('a8452e')); if (s > 0) for (const [x, y] of [[0.09, -0.085], [0.14, -0.085]]) e.ball([x, y, 0.02], [0.022, 0.028, 0.02], gold); clay.lump(skull, skin, [0.17 * s, 0.17, -0.02], [0.05, 0.062, 0.05], { k: 0.04 }); }

  const H = big ? 6.2 : 2.45, sides = man.arms.map((arm, i) => {
    const s = arm.s, { up, mid: fore, end: wrist } = arm, leg = man.legs[i], u = fore.position, f = wrist.position, at = (v: THREE.Vector3, k: number, r: number, x = 0, z = 0): [number, number, number, number] => [v.x * k + x * s, v.y * k, v.z * k + z, r];
    if (big) {
      clay.lump(up, lit, [0.06 * s, 0.02, 0], [0.52, 0.5, 0.52], { k: 0.04, turn: [0, 0, 0.4 * s] }).run(up, skin, [at(u, 0, 0.42), at(u, 0.45, 0.43), at(u, 1, 0.33)], { k: 0.12 }).lump(up, lit, [u.x * 0.55, u.y * 0.55, u.z * 0.5 + 0.24], [0.34, 0.42, 0.3], { k: 0.03 }).lump(up, skin, [u.x * 0.5, u.y * 0.5, -0.3], [0.34, 0.48, 0.28], { k: 0.05 });
      clay.run(fore, skin, [at(f, 0, 0.33), at(f, 0.28, 0.46, 0.04), at(f, 0.68, 0.37), at(f, 1, 0.27)], { k: 0.13 }).lump(fore, lit, [f.x * 0.28 + 0.16 * s, f.y * 0.28, 0.1], [0.36, 0.42, 0.34], { k: 0.03 });
    } else {
      // strong, but the strength starts below the shoulder and gets bigger all the way to the wrist, so he still goes outwards from the neck
      clay.lump(up, skin, [0, -0.01, 0], [0.19, 0.18, 0.18], { k: 0.07 }).run(up, skin, [at(u, 0, 0.165), at(u, 0.5, 0.2, 0, -0.01), at(u, 1, 0.165)], { k: 0.05 }).lump(up, lit, [u.x * 0.56, u.y * 0.56 + 0.05, u.z * 0.5 + 0.09], [0.21, 0.15, 0.15], { k: 0.025, turn: [0, 0, -0.5 * s] });
      clay.run(fore, skin, [at(f, 0, 0.165), at(f, 0.3, 0.215, 0.015), at(f, 0.7, 0.165), at(f, 1, 0.12)], { k: 0.07 }).lump(fore, lit, [f.x * 0.26 + 0.09 * s, f.y * 0.26 + 0.02, 0.06], [0.17, 0.2, 0.16], { k: 0.025 });
    }
    // knuckles first and fingers second. The palm faces his thigh and the thumb goes in front
    const hand = wrist.joint([0, 0, 0], [0, -1.571 * s, 0]), fingers = hand.joint([0, -0.085, 0.01]), tips = fingers.joint([0, -0.065, 0.018]), thumb = hand.joint([0.045 * s, -0.03, 0.02]), grip = hand.joint([0, -0.1, 0.045], [0, 1.571 * s, 0]); hand.scale.setScalar(H);
    clay.body(hand, paw, fat([[0, 0.02, 0, 0.044, 0.04], [0, -0.04, 0.002, 0.066, 0.046], [0, -0.09, 0.006, 0.074, 0.044]], H * 0.84), { k: 0.07, bend: 0.06 });
    for (const [n, x] of [-0.045, 0, 0.045].entries()) { const l = [0.112, 0.125, 0.108][n]; clay.run(fingers, paw, fat([[x, 0.01, 0, 0.034], [x * 1.25, -0.06, 0.018, 0.032]], H * 0.84), { k: 0.022, bend: 0.04 }).run(tips, paw, fat([[x * 1.25, 0, 0, 0.031], [x * 1.3, 0.065 - l, -0.006, 0.026]], H * 0.84), { k: 0.022, bend: 0.04 }).run(tips, nail, fat([[x * 1.3, 0.065 - l, -0.006, 0.02], [x * 1.35, 0.038 - l, 0.004, 0.008]], H * 0.84), { k: 0.018, bend: 0.04 }); }
    clay.run(thumb, paw, fat([[0, 0, 0, 0.036], [0.035 * s, -0.045, 0.02, 0.032], [0.04 * s, -0.085, 0.04, 0.024]], H * 0.84), { k: 0.04, bend: 0.04 });
    // legs made for carrying it about
    const t = leg.mid.position, c = leg.end.position, g = leg.end;
    if (big) {
      clay.run(leg.up, skin, [at(t, -0.04, 0.46), at(t, 0.35, 0.5, 0.04, 0.06), at(t, 0.75, 0.4, 0, 0.06), at(t, 1, 0.31)], { k: 0.16 }).lump(leg.up, lit, [t.x * 0.6 + 0.06 * s, t.y * 0.66, 0.34], [0.32, 0.36, 0.2], { k: 0.04 }).run(leg.mid, skin, [at(c, 0, 0.3, 0, 0.04), at(c, 0.3, 0.37, 0.02, -0.1), at(c, 0.66, 0.25, 0, -0.04), at(c, 1, 0.21)], { k: 0.13 });
      clay.run(g, paw, [[0, 0.02, -0.16, 0.2], [0.01 * s, -0.04, 0.16, 0.23], [0.04 * s, -0.1, 0.44, 0.17]], { k: 0.1, flat: [[1, 0, 0], 1.3] }); for (const [n, x] of [-0.22, 0.01, 0.24].entries()) { const l = [0.95, 1, 0.84][s > 0 ? n : 2 - n]; clay.run(g, paw, [[x * 0.8 + 0.03 * s, -0.12, 0.42, 0.14], [x * 1.2 + 0.05 * s, -0.16, 0.72 * l, 0.13], [x * 1.35 + 0.06 * s, -0.2, 0.88 * l, 0.09]], { k: 0.05 }).run(g, nail, [[x * 1.35 + 0.06 * s, -0.19, 0.9 * l, 0.07], [x * 1.45 + 0.07 * s, -0.24, 1.04 * l, 0.025]], { k: 0.02 }); }
    } else {
      // as thick as what stands on them: a ham, a calf like a keg, hardly any ankle, and a broad bare foot with three toes
      clay.run(leg.up, skin, [at(t, 0, 0.3), at(t, 1, 0.25)], { k: 0.1 }).run(leg.mid, skin, [at(c, 0, 0.27), at(c, 0.4, 0.29, 0.01, -0.04), at(c, 0.85, 0.2), at(c, 1, 0.18)], { k: 0.1 });
      clay.run(g, skin, [[0, -0.03, -0.12, 0.135], [0, -0.02, 0.06, 0.165], [0.02 * s, -0.07, 0.25, 0.125]], { k: 0.07, flat: [[1, 0, 0], 1.4] });
      for (const [n, x] of [-0.15, 0.01, 0.17].entries()) { const l = [0.96, 1, 0.9][s > 0 ? n : 2 - n]; clay.run(g, paw, [[x * 0.9 + 0.02 * s, -0.08, 0.24, 0.095], [x * 1.15 + 0.03 * s, -0.095, 0.44 * l, 0.085]], { k: 0.03 }).run(g, nail, [[x * 1.17 + 0.03 * s, -0.09, 0.49 * l, 0.05], [x * 1.25 + 0.03 * s, -0.15, 0.62 * l, 0.018]], { k: 0.015 }); }
    }
    return { s, up, fore, hand, fingers, tips, thumb, grip, thigh: leg.up, shin: leg.mid, foot: leg.end };
  }), [L, R] = sides;
  clay.build(hide, big ? 'fomorelin' : 'hobgoblin'); root.userData.clay = undefined;

  /** A neckerchief, a belt or a rope: a ring of short bars, lower in front by `drop`. */
  const hoop = (j: Joint, at: V, x: number, z: number, thick: number, m = gold, drop = 0, n = 20) => { const p = (i: number): V => { const q = (i / n) * T; return [at[0] + Math.sin(q) * x, at[1] - drop * Math.cos(q), at[2] + Math.cos(q) * z]; }; for (let i = 0; i < n; i++) j.bar(p(i), p(i + 1), thick, thick, m, 1, 6); };
  const wear = new Clay(root, big ? 0.06 : 0.042, 0.015), W = (hex: string, under?: string) => stuff(hex, 'cloth', { amp: 0.35, under }), wool = W('6c2424', '3c1418');
  // everything that hangs, hangs from one of these and is late
  const tail = hips.joint(big ? [0, 0.1, -0.5] : [0, 0.05, -0.5]), apron = hips.joint(big ? [0, 0.1, 0.5] : [0, -0.1, 0.5]), cape = chest.joint(big ? [0, 0.6, -0.4] : [0, 0.46, -0.25]);
  if (big) {
    // his own coat, let out as far as it would go and then a good deal further: breeches now, split at the thigh
    const cut = stuff('6c2424', 'hide', { amp: 0.2, under: '4c1a1c' }); wear.body(hips, cut, [[0, -0.36, 0.02, 0.74, 0.68], [0, 0, 0.02, 0.84, 0.74], [0, 0.2, 0.02, 0.83, 0.65]], { k: 0.14 });
    for (const a of sides) {
      const t = a.shin.position; wear.run(a.thigh, cut, [[0, 0.06, 0, 0.52], [t.x * 0.4, t.y * 0.45, 0.07, 0.62]], { k: 0.12 });
      wear.cloth(a.thigh, wool, { nu: 56, nv: 12, closed: true, folds: 9, deep: 0.1, seed: 4 + a.s, torn: 0.42, at: (u, v) => { const q = u * T; return [Math.sin(q) * (0.66 + v * 0.05) + t.x * (0.3 + v * 0.5), t.y * (0.24 + v * (a.s > 0 ? 0.92 : 0.74)), Math.cos(q) * (0.68 + v * 0.03) + 0.07]; }, bones: () => [[a.thigh, 1]] });
    }
    // and one tail of it left, down the back
    wear.cloth(hips, wool, { nu: 50, nv: 18, folds: 6, deep: 0.13, seed: 12, torn: 0.4, at: (u, v) => { const q = Math.PI + (u - 0.5) * 2.1; return [Math.sin(q) * (0.84 + v * 0.18) + 0.1 * v, 0.22 - v * 1.75, Math.cos(q) * (0.68 + v * 0.3)]; }, bones: (_u, v) => { const d = ease(0.1, 0.8, v); return [[hips, 1 - d], [tail, d]]; } });
    wear.build(hide, 'breeches'); root.userData.clay = undefined;
    hoop(hips, [0, 0.2, 0.02], 0.86, 0.7, 0.13, kerchief, 0.05); hips.ball([0.24, 0.14, 0.76], [0.23, 0.2, 0.18], kerchief).bar([0.2, 0.06, 0.8], [0.34, -0.62, 0.92], 0.12, 0.17, kerchief, 0.5, 6).bar([0.3, 0.06, 0.78], [0.6, -0.36, 0.84], 0.1, 0.14, kerchief, 0.5, 6);
    // what is left of a prison
    for (const a of sides) { const f = man.arms[a.s > 0 ? 0 : 1].end.position, p = (k: number): V => [f.x * k, f.y * k, f.z * k]; a.fore.bar(p(0.62), p(0.92), 0.48, 0.4, steel, 1, 10).bar(p(0.57), p(0.66), 0.51, 0.5, gold, 1, 10).bar(p(0.87), p(0.96), 0.43, 0.41, gold, 1, 10); }
    { const f = man.arms[0].end.position, c = L.fore.joint([f.x * 0.9 + 0.36, f.y * 0.9, 0.1]); c.name = 'chain'; for (let i = 0; i < 4; i++) hoop(c.joint([0.02 * i, -0.06 - i * 0.21, 0], [i % 2 ? 1.571 : 0, 0, 1.45]), [0, 0, 0], 0.13, 0.085, 0.04, mat('8c98a4', 4), 0, 8); }
  } else {
    // breeches from a bigger thief, cut off and tied under the knee, and a red sash doing its best
    const breech = stuff('34303c', 'hide', { amp: 0.3, under: '242028' }), hem = mat('4c3626', 3);
    wear.body(hips, breech, [[0, -0.36, 0.01, 0.6, 0.46], [0, -0.12, 0.02, 0.78, 0.57], [0, 0.06, 0.03, 0.78, 0.57]], { k: 0.12 });
    for (const a of sides) {
      const t = a.shin.position, c = a.foot.position, p = (v: THREE.Vector3, k: number, r: number): [number, number, number, number] => [v.x * k, v.y * k, v.z * k, r]; wear.run(a.thigh, breech, [p(t, 0, 0.42), p(t, 0.5, 0.48), p(t, 1, 0.38)], { k: 0.12 }).run(a.shin, breech, [p(c, 0, 0.38), p(c, 0.22, 0.34)], { k: 0.08 });
      a.shin.bar([c.x * 0.3, c.y * 0.3, c.z * 0.3], [c.x * 0.46, c.y * 0.46, c.z * 0.46], 0.405, 0.375, hem, 1, 14);
    }
    // and the front of it, hanging down between his knees
    wear.cloth(hips, wool, { nu: 30, nv: 20, folds: 4, deep: 0.07, seed: 5, torn: 0.3, at: (u, v) => [(u - 0.5) * (0.56 + v * 0.1), -0.26 - v * 0.62, 0.5 + v * 0.1], bones: (_u, v) => { const d = ease(0.05, 0.7, v); return [[hips, 1 - d], [apron, d]]; } });
    // a sash, wound twice and flat, that goes under the belly and not round it
    wear.body(hips, wool, [[0, -0.22, 0.02, 0.74, 0.55], [0, -0.14, 0.02, 0.79, 0.59], [0, -0.06, 0.02, 0.77, 0.57]], { k: 0.03 }).body(hips, wool, [[0, -0.07, 0.0, 0.79, 0.58], [0, 0.0, 0.0, 0.81, 0.59], [0, 0.07, 0.0, 0.77, 0.56]], { k: 0.03 });
    // what is left of the coat is tied round his middle
    wear.cloth(hips, wool, { nu: 70, nv: 20, folds: 8, deep: 0.1, seed: 12, torn: 0.35, at: (u, v) => { const q = Math.PI + (u - 0.5) * 1.9; return [Math.sin(q) * (0.76 + v * 0.08) + 0.05 * v, -0.08 - v * (0.66 + 0.14 * Math.cos(u * 5)), Math.cos(q) * (0.56 + v * 0.08)]; }, bones: (_u, v) => { const d = ease(0.1, 0.8, v); return [[hips, 1 - d], [tail, d]]; } });
    wear.build(hide, 'hob-breeches'); root.userData.clay = undefined;
    // tied at the side, where he can reach it
    hips.ball([-0.64, -0.1, 0.44], [0.17, 0.15, 0.14], red); apron.plate([[-0.1, 0.04], [0.1, 0.06], [0.13, -0.3], [0.05, -0.56], [-0.02, -0.42], [-0.12, -0.5]], 0.04, red, [-0.64, 0, 0.07], [-0.05, -0.7, 0.05]).plate([[-0.08, 0.04], [0.08, 0.04], [0.02, -0.36], [-0.12, -0.3]], 0.04, dark, [-0.7, 0, 0.01], [-0.05, -0.9, -0.15]);
    hoop(chest, [0, 0.56, 0.16], 0.3, 0.31, 0.1, kerchief, 0.11); chest.ball([-0.13, 0.42, 0.47], [0.15, 0.13, 0.11], kerchief).plate([[-0.05, 0.02], [0.1, 0], [0.13, -0.26], [0.02, -0.33]], 0.035, kerchief, [-0.13, 0.39, 0.51], [-0.25, 0, -0.1]).plate([[-0.08, 0.02], [0.05, 0], [0, -0.24], [-0.14, -0.2]], 0.035, kerchief, [-0.17, 0.39, 0.5], [-0.25, 0, -0.35]);
    { const f = man.arms[1].end.position, p = (k: number): V => [f.x * k, f.y * k, f.z * k]; R.fore.bar(p(0.56), p(0.94), 0.207, 0.153, mat('5a3a28', 1), 1, 10).bar(p(0.62), p(0.7), 0.212, 0.2, gold, 1, 10).bar(p(0.82), p(0.89), 0.183, 0.173, gold, 1, 10); } { const f = man.arms[0].end.position; L.fore.bar([f.x * 0.84, f.y * 0.84, f.z * 0.84], [f.x * 0.95, f.y * 0.95, f.z * 0.95], 0.162, 0.15, gold, 1, 10); }
  }

  // his sack has not grown, which is how you can tell how big he has got
  const bag = chest.joint(big ? [-0.3, 0.5, -0.78] : [-0.08, 0.3, -0.38]), swing = bag.joint([0, 0, 0]), lamp = swing.joint([-0.3, 0.34, -0.1]); swing.scale.setScalar(1.31); BAGS.sack({ swing, lamp, slots: { bag } }); bag.parts.length = 0; // his straps have burst
  const blade = R.grip.joint([0, 0, 0]), arms = rack(blade, sides.map((a) => a.hand)); for (const a of sides) a.grip.scale.setScalar((big ? 1.7 : 2.7) / H);
  return { ...b, head: skull, man, root, L, R, slots: { gripL: L.grip, gripR: R.grip }, swing, tail, apron, cape, blade, arms, K };
}
