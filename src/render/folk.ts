/** The first six people of the city. Gloomreach's passers-by still borrow their bodies. */
export type PersonId = 'dray' | 'tallow' | 'marrow' | 'latch' | 'peep' | 'hob';
import { Clay, stuff, type Stuff } from './clay';
import { bigPerson, fatPerson, smallPerson, tallPerson } from './frames/library';
import { placeOf, type Reach } from './frames/motion';
import type { Person } from './frames/person';
import { candle, chain } from './giants';
import { limber } from './limber';
import { Joint, mat, type Model } from './rig';
import { rnd } from './sculpt';

/* The people. Unlike foes they are glad to be looked at, so each is one big plain shape and one thing in the hands that
   says what they do all day. All face +z; a person is 2.6 tall and the Merchant comes up to their belt. */

type V = [number, number, number];
type P4 = [number, number, number, number];
type P5 = [number, number, number, number, number];
const black = mat('0c0a0e'), white = mat('f0e8d0', 8), iron = mat('6c7078', 4), steel = mat('9aa4ac', 4), brass = mat('b8883c', 4), gold = mat('e0a840', 4), wood = mat('6a4a34', 9), pale = mat('d8c8a0', 8), string = mat('8a7048', 3), flame = mat('ffb050', 5);

/** Sculpting by where a thing is on the whole person, whichever joint has to carry it. */
export class Hand {
  readonly clay: Clay; private at = new Map<Joint, V>();
  constructor(readonly p: Person, cell: number) { this.clay = new Clay(p.root, cell, 0.03); }
  o(j: Joint): V { let v = this.at.get(j); if (!v) { const q = placeOf(this.p.root, j); this.at.set(j, v = [q.x, q.y, q.z]); } return v; }
  body(j: Joint, m: Stuff, s: P5[], k = 0.1) { const o = this.o(j); this.clay.body(j, m, s.map(([x, y, z, w, h]) => [x - o[0], y - o[1], z - o[2], w, h]), { k }); return this; }
  run(j: Joint, m: Stuff, s: P4[], k = 0.05, firm = false) { const o = this.o(j); this.clay.run(j, m, s.map(([x, y, z, r]) => [x - o[0], y - o[1], z - o[2], r]), { k, firm }); return this; }
  lump(j: Joint, m: Stuff, [x, y, z]: V, r: V, k = 0.05, cut = false) { const o = this.o(j); this.clay.lump(j, m, [x - o[0], y - o[1], z - o[2]], r, { k, cut }); return this; }
  /** A joint standing at a place on the person. */
  peg(j: Joint, [x, y, z]: V, turn: V = [0, 0, 0]) { const o = this.o(j); return j.joint([x - o[0], y - o[1], z - o[2]], turn); }
  limb(l: Reach, m: Stuff, r: [number, number, number], cuff?: { m: Stuff; from: number; r: number }) {
    const { top, mid, end } = l.limb; this.run(l.up, m, [[...top, r[0]], [...mid, r[1]]], 0.07).run(l.mid, m, [[...mid, r[1]], [(mid[0] + end[0]) / 2, (mid[1] + end[1]) / 2, (mid[2] + end[2]) / 2, (r[1] + r[2]) * 0.54], [...end, r[2]]], 0.05);
    if (cuff) { const a = mid.map((x, i) => x + (end[i] - x) * cuff.from) as V; this.run(l.mid, cuff.m, [[...a, r[1] * 1.12], [...end, cuff.r]], 0.02); }
  }
  /** Four fingers and a thumb, curled by so much. */
  fist(l: Reach, m: Stuff, s: number, curl = 0.7) { const { end, tip } = l.limb; this.run(l.end, m, [[...end, 0.042 * s], [(end[0] + tip[0]) / 2, (end[1] + tip[1]) / 2, (end[2] + tip[2]) / 2, 0.06 * s]], 0.03); for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 0.034 * s, x = tip[0], y = tip[1] + 0.02 * s, d = l.s; this.run(l.end, m, [[x, y + 0.03 * s, tip[2] + z, 0.024 * s], [x + 0.012 * d * s, y - 0.045 * s, tip[2] + z, 0.022 * s], [x - 0.05 * curl * d * s, y - 0.07 * s, tip[2] + z, 0.018 * s]], 0.012); } this.run(l.end, m, [[end[0] - 0.01 * l.s, end[1] - 0.03 * s, end[2] + 0.04 * s, 0.024 * s], [tip[0] - 0.05 * l.s * s, tip[1], tip[2] + 0.07 * s, 0.018 * s]], 0.02); }
  shoe(l: Reach, m: Stuff, s: number) { const { end, tip } = l.limb; this.run(l.end, m, [[end[0], 0.075 * s, end[2] - 0.05 * s, 0.075 * s], [tip[0], 0.06 * s, tip[2] + 0.02 * s, 0.075 * s], [tip[0] * 1.06, 0.05 * s, tip[2] + 0.15 * s, 0.06 * s]], 0.04).run(l.mid, m, [[(l.limb.mid[0] + end[0] * 2) / 3, end[1] + 0.2 * s, end[2], 0.075 * s], [end[0], end[1], end[2], 0.07 * s]], 0.03); }
  /** Cloth right round, from one ring down to a wider one. Each ring: height, half width, half depth, how far forward. */
  skirt(j: Joint, m: Stuff, rings: P4[], o: { folds: number; deep: number; seed?: number; torn?: number; legs?: number; held?: number }) {
    const at = this.o(j), n = rings.length - 1, [L, R] = this.p.legs;
    this.clay.cloth(j, m, { nu: 60, nv: 18, closed: true, folds: o.folds, deep: o.deep, seed: o.seed, torn: o.torn, held: o.held, at: (u, v) => { const f = Math.min(n - 1e-6, v * n), i = Math.floor(f), t = f - i, [y, w, d, z] = rings[i].map((x, q) => x + (rings[i + 1][q] - x) * t), a = u * 6.28318; return [Math.sin(a) * w - at[0], y - at[1], z + Math.cos(a) * d - at[2]]; },
      bones: (u, v) => { const s = Math.sin(u * 6.28318), k = (o.legs ?? 0.4) * v; return [[j, 1 - k], [(s > 0 ? L : R).up, k * 0.6], [(s > 0 ? L : R).mid, k * 0.4]]; } }); return this;
  }
  /** Cloth in front, hung from a line. */
  apron(j: Joint, m: Stuff, top: P4, foot: P4, o: { folds: number; deep: number; seed?: number; torn?: number; bow?: number }) {
    const at = this.o(j), bow = o.bow ?? 0.5; this.clay.cloth(j, m, { nu: 24, nv: 16, folds: o.folds, deep: o.deep, seed: o.seed, torn: o.torn, at: (u, v) => { const e = u * 2 - 1, q = (i: number) => top[i] + (foot[i] - top[i]) * v, w = q(3), belly = Math.sin(v * 3.1) * 0.02; return [q(0) + Math.sin(e * bow * 1.6) / Math.sin(bow * 1.6) * w - at[0], q(1) - at[1], q(2) + belly - (1 - Math.cos(e * bow * 1.6)) * w * 0.8 - at[2]]; }, bones: (u, v) => [[j, 1 - v * 0.35], [this.p.legs[u > 0.5 ? 0 : 1].up, v * 0.35]] }); return this;
  }
}
export const eyes = (h: Hand, x: number, y: number, z: number, r: number, m = black, glint = true) => { for (const s of [1, -1]) { const j = h.peg(h.p.head, [x * s, y, z]); j.ball([0, 0, 0], [r, r * 1.05, r * 0.7], m); if (glint) j.ball([r * 0.3, r * 0.4, r * 0.62], [r * 0.3, r * 0.3, r * 0.2], white); } };

/** Dray: nineteen years in the pits, and she still sits with her back to the wall. Shoulders like a door; hair up on two needles. */
function dray(): Model {
  const root = new Joint(), p = bigPerson(root, { ways: { heft: 3, calm: 1, hands: { main: [-0.06, -0.52, 0.62], off: [-0.02, -0.55, 0.6] } } }), h = new Hand(p, 0.04);
  const skin = stuff('7f8f86', 'hide', { under: '5c6c68', amp: 0.8 }), wool = stuff('d9c49a', 'cloth', { under: '8a744e' }), band = stuff('41708c', 'cloth', { under: '243c50' }), skirt = stuff('5a4238', 'cloth', { under: '2c2024' }), wrap = stuff('cfc0a0', 'cloth', { amp: 0.6 }), hair = stuff('b9b4a8', 'fur', { amp: 0.8 }), lip = stuff('6a7470', 'hide', { amp: 0.4 });
  h.body(p.hips, skirt, [[0, 1.42, -0.06, 0.4, 0.34], [0, 1.66, -0.08, 0.46, 0.38], [0, 1.88, -0.04, 0.44, 0.36]]).body(p.belly, wool, [[0, 1.8, -0.03, 0.47, 0.4], [0, 2.1, 0, 0.56, 0.44], [0, 2.34, 0.04, 0.64, 0.46]]).body(p.chest, wool, [[0, 2.24, 0.02, 0.62, 0.45], [0, 2.56, 0.04, 0.74, 0.46], [0, 2.82, 0.08, 0.5, 0.36]], 0.14);
  for (const y of [2.02, 2.26]) h.body(p.belly, band, [[0, y, 0.0, 0.57 + (y - 2) * 0.24, 0.45], [0, y + 0.09, 0.01, 0.59 + (y - 2) * 0.24, 0.455]], 0.01);
  h.run(p.neck, skin, [[0, 2.74, 0.1, 0.25], [0, 2.92, 0.26, 0.21]], 0.1);
  // the shawl collar, thick as a rope
  h.run(p.chest, band, [[-0.56, 2.84, -0.04, 0.09], [-0.36, 2.78, 0.3, 0.1], [0, 2.56, 0.48, 0.1], [0.36, 2.78, 0.3, 0.1], [0.56, 2.84, -0.04, 0.09]], 0.04);
  // a face that has been hit in most places and come out kind
  h.run(p.head, skin, [[0, 3.22, 0.3, 0.2], [0, 3.1, 0.4, 0.235], [0, 2.94, 0.46, 0.2]], 0.06).run(p.head, skin, [[-0.2, 3.17, 0.56, 0.05], [0, 3.15, 0.64, 0.062], [0.2, 3.17, 0.56, 0.05]], 0.03).run(p.head, skin, [[0.01, 3.12, 0.62, 0.05], [-0.035, 3.05, 0.7, 0.062], [0.03, 2.99, 0.71, 0.078]], 0.03).lump(p.head, skin, [0.15, 2.99, 0.55], [0.09, 0.075, 0.08], 0.05).lump(p.head, skin, [-0.15, 2.99, 0.55], [0.09, 0.075, 0.08], 0.05);
  h.run(p.jaw, skin, [[-0.2, 2.92, 0.42, 0.09], [-0.12, 2.82, 0.6, 0.095], [0, 2.8, 0.65, 0.1], [0.12, 2.82, 0.6, 0.095], [0.2, 2.92, 0.42, 0.09]], 0.05).run(p.jaw, lip, [[-0.11, 2.895, 0.66, 0.02], [0, 2.875, 0.71, 0.026], [0.11, 2.9, 0.66, 0.02]], 0.02); for (const s of [1, -1]) { h.peg(p.jaw, [0.12 * s, 2.86, 0.66]).bar([0, 0, 0], [0.012 * s, 0.12, 0.015], 0.032, 0.006, pale, 1, 6); h.run(p.head, skin, [[0.22 * s, 3.1, 0.36, 0.05], [0.34 * s, 3.12, 0.3, 0.035], [0.42 * s, 3.2, 0.26, 0.012]], 0.03); }
  eyes(h, 0.1, 3.1, 0.63, 0.032); h.run(p.head, hair, [[-0.16, 3.2, 0.62, 0.022], [-0.1, 3.215, 0.66, 0.024], [-0.045, 3.19, 0.67, 0.018]], 0.02).run(p.head, hair, [[0.16, 3.21, 0.62, 0.022], [0.1, 3.235, 0.655, 0.024], [0.045, 3.21, 0.67, 0.018]], 0.02);
  h.run(p.head, hair, [[0, 3.3, 0.42, 0.18], [0, 3.32, 0.24, 0.22], [0, 3.2, 0.1, 0.18]], 0.05).lump(p.head, hair, [0, 3.52, 0.2], [0.17, 0.15, 0.17], 0.04); for (const s of [1, -1]) { const n = h.peg(p.head, [0, 3.52, 0.2], [0.1, 0, 0.95 * s]); n.bar([0, -0.34, 0], [0, 0.4, 0], 0.018, 0.012, pale, 1, 5).ball([0, 0.4, 0], [0.04, 0.04, 0.04], brass); }
  h.skirt(p.hips, skirt, [[1.82, 0.46, 0.4, -0.04], [1.2, 0.56, 0.46, -0.04], [0.42, 0.68, 0.52, -0.03]], { folds: 11, deep: 0.07, seed: 2, torn: 0.05, legs: 0.5 });
  for (const l of p.arms) { h.limb(l, skin, [0.27, 0.18, 0.125]); h.run(l.up, wool, [[...l.limb.top, 0.3], [l.limb.top[0] + (l.limb.mid[0] - l.limb.top[0]) * 0.7, l.limb.top[1] + (l.limb.mid[1] - l.limb.top[1]) * 0.7, l.limb.top[2] - 0.06, 0.235]], 0.06); const { mid, end } = l.limb; h.run(l.mid, wrap, [[(mid[0] + end[0]) / 2, (mid[1] + end[1]) / 2, (mid[2] + end[2]) / 2, 0.165], [...end, 0.145]], 0.02); h.fist(l, skin, 2.1, 0.9); }
  for (const l of p.legs) { h.limb(l, skirt, [0.24, 0.18, 0.13]); h.shoe(l, stuff('4a3a30', 'hide'), 2); }
  // what she is making. It has been three feet long for six years, and is now nine
  const [a, b] = p.arms.map((l) => h.peg(l.end, l.limb.tip)), knit = h.peg(p.chest, [0, 2.2, 0.98]); a.bar([0.12, -0.02, 0.12], [-0.42, 0.18, 0.2], 0.022, 0.014, pale, 1, 5); b.bar([-0.12, -0.02, 0.12], [0.42, 0.2, 0.14], 0.022, 0.014, pale, 1, 5);
  const scarf: Joint[] = []; let j: Joint = knit; for (let i = 0; i < 9; i++) { const c = i % 2 ? mat('41708c', 3) : mat('d9c49a', 3); j = j.joint([0, i ? -0.2 : 0, 0]); j.box([0, -0.1, 0], [0.4, 0.21, 0.075], c); scarf.push(j); }
  const sway = limber(scarf.slice(1).map((s) => [s, 9, 0.6] as [Joint, number, number]));
  return p.model({ w: 4.2, h: 4.1 }, ({ t }) => { const k = Math.sin(t * 3.4), q = Math.sin(t * 0.5) > -0.6 ? 1 : 0; a.rotation.z = k * 0.13 * q; b.rotation.z = -k * 0.13 * q; knit.rotation.x = -0.05; sway(t); });
}

/** Tallow: seven foot of him and none of it wide. He has been dripped on for so long that he is mostly his own work. */
function tallow(): Model {
  const root = new Joint(), p = tallPerson(root, { size: 1.16, ways: { heft: 1.2, crouch: 0.2, calm: 1, hands: { main: [0.3, -0.12, 0.72], off: [0.12, -0.72, 0.42] } } }), h = new Hand(p, 0.032);
  const skin = stuff('d8b48c', 'skin', { under: 'a8806a' }), coat = stuff('5c5a4e', 'cloth', { under: '2c2a2c' }), vest = stuff('8c5a34', 'cloth', { under: '4a2c20' }), wax = stuff('e6d4a4', 'wet', { amp: 0.4 }), hair = stuff('c89a4c', 'fur', { amp: 0.6 }), boot = stuff('3c3030', 'hide');
  h.body(p.hips, coat, [[0, 1.4, 0, 0.17, 0.13], [0, 1.56, 0, 0.16, 0.12], [0, 1.72, 0.01, 0.145, 0.11]]).body(p.belly, vest, [[0, 1.66, 0.01, 0.14, 0.115], [0, 1.86, 0, 0.165, 0.125], [0, 2.02, 0, 0.19, 0.135]]).body(p.chest, vest, [[0, 1.96, 0, 0.19, 0.135], [0, 2.18, -0.01, 0.235, 0.15], [0, 2.36, 0.01, 0.12, 0.1]]);
  // the coat, worn open
  h.run(p.chest, coat, [[-0.1, 2.38, 0.06, 0.06], [-0.2, 2.24, 0.1, 0.075], [-0.2, 1.98, 0.09, 0.07]], 0.03).run(p.chest, coat, [[0.1, 2.38, 0.06, 0.06], [0.2, 2.24, 0.1, 0.075], [0.2, 1.98, 0.09, 0.07]], 0.03).body(p.chest, coat, [[0, 2.0, -0.07, 0.22, 0.12], [0, 2.2, -0.08, 0.27, 0.13], [0, 2.36, -0.05, 0.16, 0.1]]);
  h.skirt(p.hips, coat, [[1.86, 0.2, 0.16, -0.02], [1.3, 0.27, 0.2, -0.03], [0.42, 0.38, 0.29, -0.06]], { folds: 9, deep: 0.05, seed: 5, torn: 0.12, legs: 0.6 });
  h.run(p.neck, skin, [[0, 2.34, 0.02, 0.07], [0, 2.56, 0.05, 0.058]], 0.04);
  // a long face going downhill: brow, nose, chin, each trying to get there first
  h.run(p.head, skin, [[0, 2.78, 0.05, 0.128], [0, 2.66, 0.09, 0.125], [0, 2.52, 0.12, 0.085]], 0.05).run(p.head, skin, [[0, 2.72, 0.2, 0.036], [0.005, 2.62, 0.3, 0.04], [0, 2.5, 0.35, 0.045], [0, 2.455, 0.345, 0.03]], 0.03).run(p.head, skin, [[-0.1, 2.735, 0.16, 0.026], [0, 2.73, 0.205, 0.03], [0.1, 2.735, 0.16, 0.026]], 0.02).lump(p.head, skin, [0.08, 2.6, 0.15], [0.045, 0.04, 0.05], 0.04).lump(p.head, skin, [-0.08, 2.6, 0.15], [0.045, 0.04, 0.05], 0.04);
  h.run(p.jaw, skin, [[-0.075, 2.55, 0.1, 0.045], [-0.045, 2.42, 0.18, 0.045], [0, 2.375, 0.22, 0.05], [0.045, 2.42, 0.18, 0.045], [0.075, 2.55, 0.1, 0.045]], 0.04); eyes(h, 0.058, 2.68, 0.212, 0.026); for (const s of [1, -1]) h.run(p.head, skin, [[0.12 * s, 2.66, 0.05, 0.03], [0.17 * s, 2.68, 0.02, 0.03], [0.17 * s, 2.76, 0, 0.012]], 0.02).run(p.head, hair, [[0.12 * s, 2.72, 0.02, 0.05], [0.16 * s, 2.58, -0.02, 0.05], [0.15 * s, 2.44, 0, 0.022]], 0.03); h.lump(p.head, hair, [0, 2.74, -0.05], [0.13, 0.13, 0.1], 0.05);
  h.run(p.head, hair, [[-0.05, 2.47, 0.27, 0.022], [-0.13, 2.45, 0.24, 0.02], [-0.19, 2.5, 0.2, 0.008]], 0.02).run(p.head, hair, [[0.05, 2.47, 0.27, 0.022], [0.13, 2.45, 0.24, 0.02], [0.19, 2.5, 0.2, 0.008]], 0.02);
  // the hat was a hat. Then somebody needed somewhere to stand a candle
  h.lump(p.head, wax, [0, 2.88, 0.05], [0.24, 0.035, 0.24], 0.02).run(p.head, wax, [[0, 2.88, 0.05, 0.15], [0.01, 3.06, 0.04, 0.135], [0, 3.2, 0.035, 0.12]], 0.03, true); for (const [q, l] of [[1.05, 0.2], [1.9, 0.12], [2.9, 0.24], [4.1, 0.14], [4.95, 0.24]] as const) h.run(p.head, wax, [[Math.sin(q) * 0.2, 2.89, 0.05 + Math.cos(q) * 0.2, 0.034], [Math.sin(q) * 0.235, 2.87 - l * 0.6, 0.05 + Math.cos(q) * 0.235, 0.02], [Math.sin(q) * 0.235, 2.87 - l, 0.05 + Math.cos(q) * 0.235, 0.028]], 0.02);
  const hat = h.peg(p.head, [0, 3.24, 0.035]); candle(hat, 0, 0, 0, 0.16, 0.06); candle(hat, 0.11, -0.12, 0.05, 0.12, 0.04); candle(hat, -0.12, -0.18, 0.02, 0.18, 0.04);
  for (const [x, z, l] of [[0.27, 0.02, 0.24], [-0.27, 0.0, 0.3]] as const) { const s = h.peg(p.chest, [x, 2.32, z]); candle(s, 0, 0, 0, l, 0.05); candle(s, 0.07 * Math.sign(x), -0.03, 0.05, l * 0.55, 0.038); h.lump(p.chest, wax, [x, 2.31, z], [0.13, 0.06, 0.11], 0.04).run(p.chest, wax, [[x * 1.1, 2.3, 0.07, 0.04], [x * 1.16, 2.12, 0.09, 0.024], [x * 1.16, 2.02, 0.09, 0.034]], 0.03); }
  // dips for sale, tied at the belt by their wicks
  const dips: Joint[] = []; for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.062, d = h.peg(p.hips, [x, 1.64, 0.16 - Math.abs(x) * 0.25]); d.bar([0, 0, 0], [0, -0.09, 0], 0.008, 0.008, string, 1, 3).bar([0, -0.09, 0], [0, -0.34 - rnd(i) * 0.08, 0.01], 0.02, 0.031, mat(i % 3 ? 'e6d4a4' : 'c8743c', 7), 1, 6); dips.push(d); } h.run(p.hips, stuff('4a3020', 'hide'), [[-0.19, 1.65, 0.06, 0.026], [0, 1.65, 0.16, 0.026], [0.19, 1.65, 0.06, 0.026]], 0.01);
  for (const l of p.arms) { h.limb(l, coat, [0.085, 0.07, 0.062], { m: coat, from: 0.55, r: 0.088 }); h.fist(l, skin, 1.12, 0.8); } for (const l of p.legs) { h.limb(l, boot, [0.12, 0.085, 0.06]); h.shoe(l, boot, 1.2); }
  // the one he is working by: chamber stick, held out so as not to drip on himself. It does not help
  const stick = h.peg(p.arms[1].end, p.arms[1].limb.tip); stick.bar([0, 0.02, 0.05], [0, 0.05, 0.05], 0.14, 0.15, brass, 1, 12).bar([0, 0.05, 0.05], [0, 0.11, 0.05], 0.05, 0.05, brass, 1, 8); candle(stick, 0, 0.1, 0.05, 0.2, 0.042);
  const loose = limber(dips.map((d) => [d, 13, 0.7] as [Joint, number, number]));
  return p.model({ w: 3.2, h: 3.9 }, ({ t }) => { stick.rotation.set(0, 0, 0); loose(t); }, () => { root.updateMatrixWorld(true); const e = stick.parent!, q = e.getWorldQuaternion(stick.quaternion.clone()).invert(); stick.quaternion.copy(q); });
}

/** Marrow: the cook. The ladle has been in the family longer than the family has. */
function marrow(): Model {
  const root = new Joint(), p = fatPerson(root, { size: 1.06, ways: { heft: 2.6, calm: 1, gut: 1, hands: { main: [0.5, -0.05, 0.62], off: [0.72, -0.62, 0.3] } } }), h = new Hand(p, 0.036);
  const skin = stuff('c88c74', 'skin', { under: '945c54' }), dress = stuff('5f7a58', 'cloth', { under: '2c3c34' }), cloth = stuff('e8dcb8', 'cloth', { under: '9a8a68' }), scarf = stuff('b0607a', 'cloth', { under: '5c2c44' }), hair = stuff('5a3a30', 'fur');
  h.body(p.hips, dress, [[0, 0.86, -0.02, 0.4, 0.34], [0, 1.08, 0.0, 0.5, 0.42], [0, 1.3, 0.04, 0.54, 0.46]], 0.14).body(p.belly, dress, [[0, 1.2, 0.06, 0.54, 0.48], [0, 1.48, 0.08, 0.55, 0.47], [0, 1.72, 0.03, 0.48, 0.38]], 0.14).body(p.chest, dress, [[0, 1.62, 0.02, 0.48, 0.38], [0, 1.88, 0.02, 0.46, 0.34], [0, 2.08, 0.02, 0.26, 0.22]], 0.14).lump(p.gut, dress, [0, 1.36, 0.24], [0.5, 0.42, 0.36], 0.14).lump(p.chest, dress, [0, 1.82, 0.24], [0.4, 0.2, 0.2], 0.1);
  h.skirt(p.hips, dress, [[1.24, 0.57, 0.52, 0.06], [0.8, 0.64, 0.58, 0.05], [0.26, 0.7, 0.62, 0.03]], { folds: 12, deep: 0.06, seed: 8, legs: 0.35 });
  h.apron(p.gut, cloth, [0, 1.64, 0.62, 0.34], [0, 0.44, 0.76, 0.44], { folds: 5, deep: 0.035, seed: 4, bow: 0.55 }); h.apron(p.chest, cloth, [0, 2.0, 0.45, 0.17], [0, 1.6, 0.645, 0.27], { folds: 3, deep: 0.02, seed: 6, bow: 0.4 });
  h.run(p.neck, skin, [[0, 2.08, 0.04, 0.17], [0, 2.22, 0.08, 0.16]], 0.08);
  // cheeks first, then the rest of the face where it could find room
  h.run(p.head, skin, [[0, 2.48, 0.08, 0.17], [0, 2.38, 0.13, 0.195], [0, 2.26, 0.15, 0.18]], 0.06).lump(p.head, skin, [0.13, 2.31, 0.24], [0.1, 0.085, 0.09], 0.05).lump(p.head, skin, [-0.13, 2.31, 0.24], [0.1, 0.085, 0.09], 0.05).run(p.head, skin, [[0, 2.42, 0.3, 0.03], [0, 2.35, 0.35, 0.05], [0, 2.335, 0.345, 0.05]], 0.03).run(p.jaw, skin, [[-0.17, 2.24, 0.14, 0.08], [-0.09, 2.17, 0.26, 0.075], [0, 2.15, 0.29, 0.08], [0.09, 2.17, 0.26, 0.075], [0.17, 2.24, 0.14, 0.08]], 0.05).lump(p.jaw, skin, [0, 2.1, 0.2], [0.17, 0.08, 0.13], 0.05);
  eyes(h, 0.075, 2.42, 0.302, 0.026); const lips = stuff('8c3c38', 'skin'); h.run(p.jaw, lips, [[-0.08, 2.245, 0.31, 0.014], [0, 2.225, 0.345, 0.024], [0.08, 2.25, 0.31, 0.014]], 0.01); h.peg(p.jaw, [0.035, 2.25, 0.35]).box([0, 0, 0], [0.03, 0.036, 0.016], gold);
  for (const s of [1, -1]) h.run(p.head, skin, [[0.13 * s, 2.44, 0.27, 0.022], [0.075 * s, 2.452, 0.318, 0.022], [0.03 * s, 2.435, 0.31, 0.018]], 0.012).run(p.head, hair, [[0.14 * s, 2.485, 0.27, 0.014], [0.08 * s, 2.51, 0.305, 0.017], [0.035 * s, 2.495, 0.31, 0.012]], 0.01);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 2.56 + (i % 3) * 0.05; h.peg(p.head, [Math.sin(a) * 0.17, y, 0.06 + Math.cos(a) * 0.17]).ball([0, 0, 0], [0.026, 0.026, 0.026], pale); }
  h.run(p.head, hair, [[-0.15, 2.5, 0.2, 0.035], [-0.05, 2.545, 0.265, 0.035], [0.05, 2.535, 0.265, 0.035], [0.16, 2.48, 0.2, 0.035]], 0.03).run(p.head, scarf, [[0, 2.6, 0.12, 0.17], [0, 2.56, -0.02, 0.2], [0, 2.4, -0.07, 0.17]], 0.05).run(p.head, scarf, [[-0.18, 2.5, 0.12, 0.05], [0, 2.63, 0.235, 0.05], [0.18, 2.5, 0.12, 0.05]], 0.03); for (const s of [1, -1]) h.run(p.head, scarf, [[0, 2.66, 0.22, 0.05], [0.12 * s, 2.77, 0.22, 0.05], [0.2 * s, 2.72, 0.2, 0.024]], 0.03).peg(p.head, [0.2 * s, 2.26, 0.12]).ball([0, 0, 0], [0.035, 0.035, 0.035], gold);
  for (const l of p.arms) { h.limb(l, skin, [0.18, 0.13, 0.085]); const { top, mid } = l.limb; h.run(l.up, dress, [[...top, 0.2], [(top[0] + mid[0]) / 2, (top[1] + mid[1]) / 2, (top[2] + mid[2]) / 2, 0.19]], 0.05).run(l.up, cloth, [[(top[0] + mid[0] * 1.4) / 2.4, (top[1] + mid[1] * 1.4) / 2.4, (top[2] + mid[2] * 1.4) / 2.4, 0.19], [(top[0] + mid[0] * 2) / 3, (top[1] + mid[1] * 2) / 3, (top[2] + mid[2] * 2) / 3, 0.17]], 0.02); h.fist(l, skin, 1.35, 0.9); }
  for (const l of p.legs) { h.limb(l, dress, [0.22, 0.16, 0.1]); h.shoe(l, stuff('5a3a2c', 'wood'), 1.5); }
  const ladle = h.peg(p.arms[1].end, p.arms[1].limb.tip); ladle.bar([0, -0.3, 0], [0, 0.56, 0.03], 0.024, 0.02, iron, 1, 6).limb([[0, 0.54, 0.03], [0, 0.66, 0.08], [0, 0.68, 0.18]], [0.02, 0.024, 0.02], iron).ball([0, 0.61, 0.27], [0.135, 0.1, 0.135], steel).ball([0, 0.655, 0.27], [0.11, 0.06, 0.11], mat('b4683a', 6));
  // a string of things that go in: garlic, a fish, something with a face
  const line = h.peg(p.hips, [0.42, 1.28, 0.42]), hung = [0, 1, 2].map((i) => { const j = line.joint([i * 0.06, -0.02 * i, -0.09 * i]); j.bar([0, 0, 0], [0, -0.12, 0], 0.01, 0.01, string, 1, 3); if (i === 1) j.ball([0, -0.28, 0], [0.05, 0.17, 0.035], mat('8aa0a6', 6)).bar([0, -0.42, 0], [0, -0.52, 0], 0.01, 0.07, mat('8aa0a6', 6), 0.3, 6); else for (let q = 0; q < 3; q++) j.ball([(q - 1) * 0.05, -0.16 - q * 0.05, 0.02], [0.05, 0.055, 0.05], pale); return j; });
  const loose = limber(hung.map((d) => [d, 12, 0.7] as [Joint, number, number]));
  return p.model({ w: 3.6, h: 3.2 }, ({ t }) => { const k = Math.max(0, Math.sin(t * 0.7)) ** 6; ladle.rotation.set(0.1 + k * 0.4, 0, -0.35 + Math.sin(t * 1.3) * 0.05); loose(t); });
}

/** Latch: more hands than eyes, he says, and he has made up the difference in glass. */
function latch(): Model {
  const root = new Joint(), p = smallPerson(root, { size: 1.16, ways: { heft: 0.6, calm: 1, wide: 0.5, hands: { main: [0.12, -0.5, 0.62], off: [0.05, -0.55, 0.66] } } }), h = new Hand(p, 0.026);
  const fur = stuff('6a5a58', 'fur', { under: '4a3c40', amp: 0.7 }), pink = stuff('d49a90', 'skin', { under: 'a86c68' }), hide = stuff('8a5a34', 'hide', { under: '4c3020', amp: 0.6 }), shirt = stuff('4f7c84', 'cloth', { under: '28424c' });
  h.body(p.hips, shirt, [[0, 0.52, -0.05, 0.2, 0.18], [0, 0.66, -0.04, 0.25, 0.21], [0, 0.8, 0, 0.24, 0.2]], 0.1).body(p.belly, shirt, [[0, 0.74, 0, 0.245, 0.21], [0, 0.92, 0.02, 0.24, 0.2], [0, 1.08, 0.05, 0.22, 0.18]], 0.1).body(p.chest, shirt, [[0, 1.0, 0.03, 0.24, 0.19], [0, 1.16, 0.05, 0.25, 0.18], [0, 1.27, 0.1, 0.15, 0.13]], 0.1);
  // a mole's face: all of it goes to the nose
  h.run(p.head, fur, [[0, 1.5, 0.12, 0.2], [0, 1.44, 0.25, 0.21], [0, 1.36, 0.4, 0.15]], 0.07).run(p.head, fur, [[0, 1.36, 0.38, 0.13], [0, 1.31, 0.52, 0.08], [0, 1.3, 0.6, 0.055]], 0.05).lump(p.head, pink, [0, 1.31, 0.66], [0.06, 0.05, 0.045], 0.02).run(p.jaw, pink, [[-0.09, 1.27, 0.3, 0.05], [0, 1.22, 0.47, 0.04], [0.09, 1.27, 0.3, 0.05]], 0.03); for (const s of [1, -1]) { h.peg(p.head, [0.02 * s, 1.235, 0.53]).box([0, -0.025, 0], [0.03, 0.06, 0.016], white); for (let i = 0; i < 3; i++) { const w = h.peg(p.head, [0.05 * s, 1.31, 0.58]); w.bar([0, 0, 0], [0.22 * s, 0.05 - i * 0.05, 0.03], 0.006, 0.002, pale, 1, 3); } h.run(p.head, pink, [[0.19 * s, 1.56, 0.12, 0.05], [0.25 * s, 1.63, 0.08, 0.045], [0.26 * s, 1.68, 0.06, 0.02]], 0.03); }
  // goggles, and goggles for the goggles
  h.run(p.head, hide, [[-0.21, 1.47, 0.2, 0.03], [-0.1, 1.48, 0.42, 0.03], [0.1, 1.48, 0.42, 0.03], [0.21, 1.47, 0.2, 0.03]], 0.01); const lens = (x: number, y: number, z: number, r: number, c: string, turn = 0) => { const j = h.peg(p.head, [x, y, z], [-0.12, turn, 0]); j.bar([0, 0, -0.05], [0, 0, 0.07], r, r * 1.08, brass, 1, 12).bar([0, 0, 0.066], [0, 0, 0.078], r * 0.86, r * 0.82, mat(c, 5), 1, 12).ball([r * 0.3, r * 0.35, 0.08], [r * 0.18, r * 0.18, 0.01], white); return j; };
  lens(0.105, 1.48, 0.42, 0.095, '3f9c8c', 0.16); lens(-0.105, 1.48, 0.42, 0.105, '3f9c8c', -0.16); const arm = lens(-0.2, 1.64, 0.44, 0.062, 'd89038', -0.3); arm.bar([0.02, -0.06, -0.02], [0.07, -0.14, -0.05], 0.012, 0.012, iron, 1, 4); const second = lens(0.2, 1.66, 0.4, 0.05, 'b8503c', 0.3); second.bar([-0.02, -0.05, -0.02], [-0.07, -0.14, -0.02], 0.012, 0.012, iron, 1, 4);
  h.apron(p.belly, hide, [0, 1.12, 0.25, 0.17], [0, 0.3, 0.27, 0.23], { folds: 3, deep: 0.02, seed: 3, bow: 0.5 }); const pocket = h.peg(p.belly, [0.02, 0.72, 0.3]); for (const [x, l, m] of [[-0.09, 0.12, steel], [-0.03, 0.17, iron], [0.04, 0.1, brass], [0.1, 0.15, steel]] as const) pocket.bar([x, 0, 0], [x * 1.1, l, 0.02], 0.014, 0.01, m, 1, 4).box([x * 1.1, l, 0.02], [0.034, 0.03, 0.014], m); pocket.box([0, -0.05, 0], [0.27, 0.12, 0.035], mat('6a4228', 3));
  // every key he has ever been asked not to copy
  const ring: Joint[] = []; for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 3.3, k = h.peg(p.chest, [Math.sin(a) * 0.25, 1.26 - Math.cos(a) * 0.12, 0.08 + Math.cos(a) * 0.2]), m = [brass, iron, steel][i % 3], l = 0.15 + rnd(i) * 0.09; k.bar([0, 0, 0], [0, -0.05, 0.01], 0.028, 0.028, m, 0.4, 7).bar([0, -0.05, 0.01], [0, -l, 0.015], 0.011, 0.011, m, 1, 4).box([0.02, -l + 0.02, 0.015], [0.04, 0.03, 0.012], m); ring.push(k); } chain(p.chest, (() => { const o = h.o(p.chest); return [-0.25 - o[0], 1.3 - o[1], 0.06 - o[2]] as V; })(), (() => { const o = h.o(p.chest); return [0.25 - o[0], 1.3 - o[1], 0.06 - o[2]] as V; })(), -0.02, 10, iron, 0.012);
  for (const l of p.arms) { h.limb(l, shirt, [0.09, 0.07, 0.055]); h.fist(l, pink, 1.45, 0.5); } for (const l of p.legs) { h.limb(l, hide, [0.11, 0.085, 0.055]); h.shoe(l, stuff('3c302c', 'hide'), 1.15); }
  // a padlock, and the pick that is just about to win
  const lock = h.peg(p.arms[0].end, p.arms[0].limb.tip); lock.box([-0.04, 0.03, 0.08], [0.2, 0.17, 0.09], brass).limb([[-0.1, 0.1, 0.08], [-0.1, 0.22, 0.08], [0.02, 0.22, 0.08], [0.02, 0.1, 0.08]], [0.017, 0.017, 0.017, 0.017], steel).box([-0.04, 0.02, 0.13], [0.03, 0.05, 0.01], black); const pick = h.peg(p.arms[1].end, p.arms[1].limb.tip); pick.bar([0, 0, 0.02], [0.18, 0.06, 0.12], 0.012, 0.006, steel, 1, 4);
  const loose = limber(ring.map((d) => [d, 18, 0.7] as [Joint, number, number]));
  return p.model({ w: 2.6, h: 2.2 }, ({ t }) => { pick.rotation.z = Math.sin(t * 7) * 0.12 * (Math.sin(t * 0.9) > 0 ? 1 : 0); p.head.rotation.x += 0.12; loose(t); });
}

/** Peep: folded up in her own wings like a coat somebody will want back. She does not look at things, she listens to what they are worth. */
function peep(): Model {
  const root = new Joint(), p = tallPerson(root, { size: 0.78, ways: { heft: 0.7, crouch: 0.4, calm: 1, hands: { main: [0.2, -0.16, 0.66], off: [0.1, -0.78, 0.3] } } }), h = new Hand(p, 0.026);
  const fur = stuff('9a6a4c', 'fur', { under: '6a4438', amp: 0.7 }), ruff = stuff('e2c49a', 'fur', { amp: 0.9 }), wing = stuff('54384a', 'cloth', { under: '2c1c2c' }), inner = stuff('c8808a', 'skin', { under: '8c4c5c' }), waist = stuff('3f6a58', 'cloth', { under: '203830' });
  h.body(p.hips, waist, [[0, 0.92, 0, 0.13, 0.11], [0, 1.04, 0, 0.15, 0.12], [0, 1.15, 0.01, 0.14, 0.11]], 0.07).body(p.belly, waist, [[0, 1.1, 0.01, 0.14, 0.115], [0, 1.24, 0, 0.16, 0.125], [0, 1.36, 0, 0.17, 0.13]], 0.07).body(p.chest, waist, [[0, 1.32, 0, 0.17, 0.13], [0, 1.46, 0, 0.19, 0.14], [0, 1.58, 0.01, 0.11, 0.1]], 0.07); for (let i = 0; i < 4; i++) h.peg(p.belly, [0, 1.14 + i * 0.075, 0.135]).ball([0, 0, 0], [0.018, 0.018, 0.012], gold);
  for (const [q, y, r] of [[-1.1, 1.58, 0.09], [-0.55, 1.55, 0.1], [0, 1.54, 0.11], [0.55, 1.55, 0.1], [1.1, 1.58, 0.09]] as const) h.run(p.chest, ruff, [[Math.sin(q) * 0.12, y + 0.06, Math.cos(q) * 0.09, r * 0.9], [Math.sin(q) * 0.2, y - 0.04, Math.cos(q) * 0.16, r * 0.8], [Math.sin(q) * 0.21, y - 0.14, Math.cos(q) * 0.18, 0.02]], 0.05);
  // the ears are the furniture; the face is just what is left between them
  h.run(p.head, fur, [[0, 1.85, 0.02, 0.135], [0, 1.77, 0.07, 0.15], [0, 1.69, 0.12, 0.11]], 0.05).lump(p.head, fur, [0.09, 1.72, 0.13], [0.07, 0.06, 0.06], 0.04).lump(p.head, fur, [-0.09, 1.72, 0.13], [0.07, 0.06, 0.06], 0.04).run(p.head, inner, [[-0.045, 1.735, 0.225, 0.026], [0, 1.775, 0.225, 0.032], [0.045, 1.735, 0.225, 0.026]], 0.02).run(p.head, inner, [[0, 1.76, 0.235, 0.04], [0, 1.83, 0.24, 0.034], [0, 1.92, 0.225, 0.008]], 0.02).lump(p.head, stuff('3a2430', 'skin'), [0.022, 1.742, 0.25], [0.014, 0.012, 0.014], 0.01).lump(p.head, stuff('3a2430', 'skin'), [-0.022, 1.742, 0.25], [0.014, 0.012, 0.014], 0.01).run(p.jaw, fur, [[-0.06, 1.67, 0.1, 0.04], [0, 1.635, 0.18, 0.042], [0.06, 1.67, 0.1, 0.04]], 0.03);
  for (const s of [1, -1]) h.peg(p.head, [0.032 * s, 1.68, 0.215]).bar([0, 0, 0], [0, -0.05, 0.008], 0.014, 0.003, white, 1, 5);
  const ears = [1, -1].map((s) => { const e = h.peg(p.head, [0.1 * s, 1.9, 0.02], [-0.12, 0.42 * s, -0.72 * s]), Y = (y: number) => y; h.clay.run(e, fur, [[0, -0.07, 0, 0.1], [0.02 * s, Y(0.08), -0.01, 0.16], [0.03 * s, 0.22, -0.02, 0.115], [-0.01 * s, 0.4, -0.03, 0.01]], { k: 0.03, flat: [[0, 0, 1], 0.4] }); h.clay.run(e, inner, [[0, -0.03, 0.045, 0.05], [0.02 * s, 0.08, 0.05, 0.115], [0.03 * s, 0.2, 0.03, 0.075], [0, 0.32, 0.0, 0.01]], { k: 0.01, flat: [[0, 0, 1], 0.3] }); return e; });
  eyes(h, 0.075, 1.805, 0.195, 0.022, mat('d8903c', 5), false); const eye = h.peg(p.head, [-0.075, 1.805, 0.215]); eye.bar([0, 0, 0], [0, 0, 0.02], 0.055, 0.055, brass, 0.9, 12).bar([0, 0, 0.018], [0, 0, 0.024], 0.044, 0.044, mat('d8e8d8', 5), 1, 12); for (let i = 0; i < 6; i++) eye.ball([-0.03 - i * 0.012, -0.05 - i * 0.045, -0.01 - i * 0.008], [0.009, 0.013, 0.009], gold);
  // wings worn as a coat: long finger bones down the front edges, and the hem in points
  h.skirt(p.chest, wing, [[1.6, 0.17, 0.13, -0.02], [1.38, 0.3, 0.2, -0.07], [0.9, 0.36, 0.25, -0.09], [0.24, 0.42, 0.3, -0.08]], { folds: 8, deep: 0.05, seed: 7, torn: 0.3, legs: 0.35 }); for (const s of [1, -1]) { const w = stuff('7a5060', 'horn', { amp: 0.4 }); h.run(p.chest, w, [[0.16 * s, 1.62, 0.08, 0.032], [0.24 * s, 1.4, 0.15, 0.026], [0.24 * s, 0.96, 0.2, 0.02], [0.27 * s, 0.4, 0.21, 0.012]], 0.015).run(p.chest, w, [[0.17 * s, 1.63, 0.06, 0.03], [0.2 * s, 1.73, 0.07, 0.02], [0.18 * s, 1.79, 0.11, 0.007]], 0.015); }
  for (const l of p.arms) { h.limb(l, fur, [0.06, 0.045, 0.035], { m: waist, from: 0.4, r: 0.05 }); h.fist(l, fur, 0.95, 0.8); } for (const l of p.legs) { h.limb(l, waist, [0.09, 0.06, 0.045]); h.shoe(l, stuff('3a2c30', 'hide'), 0.85); }
  const scale = h.peg(p.arms[1].end, p.arms[1].limb.tip); const beam = scale.joint([0, 0.02, 0.03]); beam.bar([-0.24, 0, 0], [0.24, 0, 0], 0.014, 0.014, brass, 1, 5).ball([0, 0.02, 0], [0.025, 0.035, 0.025], gold); const pans = [1, -1].map((s) => { const j = beam.joint([0.23 * s, 0, 0]); for (const x of [-0.07, 0.07]) j.bar([0, 0, 0], [x, -0.22, 0], 0.006, 0.006, brass, 1, 3); j.bar([0, -0.24, 0], [0, -0.215, 0], 0.05, 0.09, gold, 1, 10); if (s > 0) for (let i = 0; i < 4; i++) j.bar([0.01 * i - 0.02, -0.215 + i * 0.016, 0], [0.01 * i - 0.02, -0.2 + i * 0.016, 0], 0.035, 0.035, gold, 1, 8); else j.ball([0, -0.18, 0], [0.04, 0.045, 0.035], mat('58b89c', 5)); return j; });
  return p.model({ w: 2.4, h: 2.9 }, ({ t }) => { ears.forEach((e, i) => { const k = Math.max(0, Math.sin(t * 0.9 + i * 2.1)) ** 12; e.bend(k * 0.25, k * 0.5 * (i ? -1 : 1), 0); }); beam.rotation.z = Math.sin(t * 1.4) * 0.12; }, () => { root.updateMatrixWorld(true); scale.quaternion.copy(scale.parent!.getWorldQuaternion(scale.quaternion.clone()).invert()); pans.forEach((q) => { q.rotation.z = -beam.rotation.z; }); });
}

/** Widow Hob: a hobgoblin, and what he might be one day. Upright as a poker, veil back, and somebody's good lantern. */
function hob(): Model {
  const root = new Joint(), p = tallPerson(root, { size: 1.0, ways: { heft: 1.4, calm: 1, wide: 0.6, hands: { main: [0.3, -0.34, 0.6], off: [0.2, -0.86, 0.3] } } }), h = new Hand(p, 0.032);
  const skin = stuff('7c8a4c', 'skin', { under: '50602e' }), dress = stuff('38323e', 'cloth', { under: '1c1822' }), lace = stuff('8a8494', 'cloth', { under: '54505e' }), hair = stuff('d8d4c8', 'fur', { amp: 0.8 }), hide = stuff('4a3a34', 'hide');
  h.body(p.hips, dress, [[0, 1.16, 0, 0.2, 0.17], [0, 1.32, 0, 0.23, 0.18], [0, 1.48, 0.01, 0.2, 0.16]]).body(p.belly, dress, [[0, 1.4, 0.01, 0.2, 0.165], [0, 1.6, 0.01, 0.23, 0.18], [0, 1.78, 0, 0.28, 0.19]]).body(p.chest, dress, [[0, 1.7, 0, 0.28, 0.19], [0, 1.92, 0, 0.35, 0.2], [0, 2.06, 0.02, 0.2, 0.15]], 0.12);
  h.skirt(p.hips, dress, [[1.5, 0.23, 0.2, 0], [1.1, 0.34, 0.29, -0.02], [0.1, 0.52, 0.44, -0.06]], { folds: 12, deep: 0.06, seed: 11, legs: 0.35 });
  h.run(p.neck, skin, [[0, 2.04, 0.02, 0.1], [0, 2.2, 0.06, 0.09]], 0.05).run(p.chest, lace, [[-0.13, 2.13, 0.0, 0.05], [0, 2.08, 0.15, 0.055], [0.13, 2.13, 0.0, 0.05]], 0.03); h.peg(p.chest, [0, 2.05, 0.215]).ball([0, 0, 0], [0.04, 0.05, 0.02], brass).ball([0, 0, 0.012], [0.026, 0.034, 0.016], mat('58b89c', 5));
  // his jaw, his ears and his nose, sixty years on and better behaved
  h.run(p.head, skin, [[0, 2.44, 0.03, 0.135], [0, 2.34, 0.08, 0.145], [0, 2.22, 0.12, 0.11]], 0.05).run(p.head, skin, [[-0.125, 2.42, 0.16, 0.022], [0, 2.39, 0.22, 0.03], [0.125, 2.42, 0.16, 0.022]], 0.02).run(p.head, skin, [[0, 2.36, 0.22, 0.034], [0, 2.29, 0.3, 0.042], [0, 2.25, 0.315, 0.036]], 0.03).lump(p.head, skin, [0.09, 2.265, 0.16], [0.055, 0.045, 0.055], 0.04).lump(p.head, skin, [-0.09, 2.265, 0.16], [0.055, 0.045, 0.055], 0.04).run(p.jaw, skin, [[-0.12, 2.21, 0.1, 0.055], [-0.07, 2.135, 0.18, 0.06], [0, 2.115, 0.2, 0.07], [0.07, 2.135, 0.18, 0.06], [0.12, 2.21, 0.1, 0.055]], 0.04).run(p.jaw, stuff('4c5028', 'skin'), [[-0.08, 2.185, 0.215, 0.012], [0, 2.175, 0.255, 0.016], [0.08, 2.185, 0.215, 0.012]], 0.01);
  for (const s of [1, -1]) { h.peg(p.jaw, [0.06 * s, 2.165, 0.23]).bar([0, 0, 0], [0.008 * s, 0.075, 0.01], 0.018, 0.004, pale, 1, 5); h.run(p.head, skin, [[0.13 * s, 2.34, 0.05, 0.05], [0.27 * s, 2.37, 0.0, 0.045], [0.42 * s, 2.44, -0.06, 0.012]], 0.03); const r = h.peg(p.head, [0.3 * s, 2.33, 0.0]); for (const y of [-0.03, -0.075]) r.ball([0, y, 0], [0.022, 0.025, 0.022], gold); }
  eyes(h, 0.066, 2.345, 0.218, 0.028, mat('ffc050', 5), false); h.run(p.head, hair, [[-0.13, 2.47, 0.09, 0.035], [-0.06, 2.56, 0.13, 0.036], [0.06, 2.56, 0.13, 0.036], [0.13, 2.47, 0.09, 0.035]], 0.03).run(p.head, hair, [[0, 2.55, 0.04, 0.12], [0, 2.52, -0.1, 0.13], [0, 2.36, -0.13, 0.1]], 0.04);
  // the veil, thrown back for the time being
  { const o = h.o(p.head); h.clay.cloth(p.head, lace, { nu: 34, nv: 16, folds: 7, deep: 0.05, seed: 13, torn: 0.08, at: (u, v) => { const a = (u - 0.5) * 3.9, w = 0.175 + v * 0.2, y = 2.62 - Math.max(0, v - 0.06) * 1.05 - (1 - Math.cos(a * 0.5)) * 0.03; return [Math.sin(a) * w - o[0], y - o[1] + 0.02, 0.02 - Math.cos(a) * w * (0.95 + v * 0.25) - o[2]]; }, bones: (_, v) => [[p.head, 1 - v * 0.7], [p.chest, v * 0.7]] }); h.run(p.head, dress, [[-0.15, 2.52, 0.08, 0.04], [0, 2.65, 0.08, 0.055], [0.15, 2.52, 0.08, 0.04]], 0.03); }
  for (const l of p.arms) { h.limb(l, dress, [0.12, 0.085, 0.06], { m: lace, from: 0.72, r: 0.08 }); h.fist(l, skin, 1.12, 0.8); } for (const l of p.legs) { h.limb(l, hide, [0.13, 0.085, 0.06]); h.shoe(l, hide, 1.1); }
  const lamp = h.peg(p.arms[1].end, p.arms[1].limb.tip); lamp.limb([[-0.06, -0.12, 0.02], [-0.05, 0.0, 0.02], [0.05, 0.0, 0.02], [0.06, -0.12, 0.02]], [0.012, 0.012, 0.012, 0.012], iron).bar([0, -0.18, 0.02], [0, -0.11, 0.02], 0.13, 0.05, iron, 1, 8).bar([0, -0.42, 0.02], [0, -0.18, 0.02], 0.085, 0.085, mat('ffa040', 5), 1, 8).ball([0, -0.3, 0.02], [0.05, 0.08, 0.05], flame).bar([0, -0.47, 0.02], [0, -0.42, 0.02], 0.13, 0.12, iron, 1, 8); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; lamp.bar([Math.cos(a) * 0.1, -0.43, 0.02 + Math.sin(a) * 0.1], [Math.cos(a) * 0.1, -0.17, 0.02 + Math.sin(a) * 0.1], 0.012, 0.012, iron, 1, 4); }
  return p.model({ w: 2.8, h: 3.3 }, undefined, ({ t }) => { root.updateMatrixWorld(true); lamp.quaternion.copy(lamp.parent!.getWorldQuaternion(lamp.quaternion.clone()).invert()); lamp.rotateZ(Math.sin(t * 1.5) * 0.07); });
}
void wood;

export const FOLK: Record<PersonId, () => Model> = { dray, tallow, marrow, latch, peep, hob };
