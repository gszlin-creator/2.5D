import type { Stuff } from '../render/clay';
import { stuff } from '../render/clay';
import { eyes, Hand } from '../render/folk';
import { tallPerson } from '../render/frames/library';
import type { PersonWays } from '../render/frames/person';
import { limber } from '../render/limber';
import { Joint, mat, type Model } from '../render/rig';

/* The people of Gloomreach. Half of them dressed for a night at the opera and never took it off; the other half have been
   working since. All human, all about 2.5 tall, all facing +z, and each to be told from the rest by outline alone. */

type V = [number, number, number];
type P4 = [number, number, number, number];
const black = mat('0c0a0e'), iron = mat('6c7078', 4), steel = mat('a8b4bc', 4), brass = mat('b8883c', 4), gold = mat('e0a840', 4), wood = mat('6a4a34', 6), cream = mat('ece0c0', 6), flame = mat('ffc060', 5), wax = mat('e6d4a4', 5), red = mat('9c2c34', 5), blood = mat('5c1c1c', 4);

interface Build { size?: number; ways: PersonWays; cell?: number; skin: string; shade: string; hair: string; /** Hair cut short, or put up, or neither. */ crop?: 'short' | 'back' | 'none'; nose?: number; jaw?: number; brow?: number; lips?: string }
/** A body, a neck and a face. Clothes come after. */
function human(o: Build) {
  const root = new Joint(), s = o.size ?? 1, p = tallPerson(root, { size: s, ways: o.ways }), h = new Hand(p, o.cell ?? 0.03 * s), skin = stuff(o.skin, 'skin', { under: o.shade, amp: 0.5 }), hair = stuff(o.hair, 'fur', { amp: 0.7 }), q = (a: P4[]): P4[] => a.map((v) => v.map((x) => x * s) as P4), n = o.nose ?? 1, j = o.jaw ?? 1;
  h.run(p.neck, skin, q([[0, 2.02, 0.01, 0.075], [0, 2.2, 0.05, 0.068]]), 0.04 * s);
  h.run(p.head, skin, q([[0, 2.42, 0.03, 0.128], [0, 2.33, 0.065, 0.132], [0, 2.23, 0.09, 0.098]]), 0.05 * s).run(p.head, skin, q([[0, 2.37, 0.19, 0.022], [0, 2.31, 0.215 + 0.03 * n, 0.026 * n], [0, 2.285, 0.21 + 0.025 * n, 0.026 * n]]), 0.02 * s).run(p.head, skin, q([[-0.1, 2.385, 0.145, 0.02], [0, 2.38, 0.19, 0.018 + 0.008 * (o.brow ?? 1)], [0.1, 2.385, 0.145, 0.02]]), 0.02 * s);
  for (const e of [1, -1]) h.run(p.head, skin, q([[0.075 * e, 2.29, 0.14, 0.036], [0.05 * e, 2.24, 0.16, 0.03]]), 0.03 * s).run(p.head, skin, q([[0.135 * e, 2.35, 0.03, 0.022], [0.148 * e, 2.31, 0.03, 0.02], [0.136 * e, 2.275, 0.04, 0.012]]), 0.01 * s).run(p.head, hair, q([[0.105 * e, 2.405, 0.165, 0.011], [0.06 * e, 2.42, 0.195, 0.014], [0.025 * e, 2.405, 0.2, 0.011]]), 0.01 * s);
  h.run(p.jaw, skin, q([[-0.085, 2.23, 0.07, 0.045], [-0.05 * j, 2.165, 0.14, 0.042 * j], [0, 2.15, 0.16, 0.046 * j], [0.05 * j, 2.165, 0.14, 0.042 * j], [0.085, 2.23, 0.07, 0.045]]), 0.04 * s).run(p.jaw, stuff(o.lips ?? '8c4c44', 'skin'), q([[-0.04, 2.218, 0.186, 0.009], [0, 2.212, 0.202, 0.012], [0.04, 2.218, 0.186, 0.009]]), 0.006 * s); eyes(h, 0.053 * s, 2.35 * s, 0.186 * s, 0.021 * s);
  if (o.crop !== 'none') { h.run(p.head, hair, q([[0, 2.475, 0.05, 0.1], [0, 2.46, -0.03, 0.125], [0, 2.33, -0.055, 0.115]]), 0.03 * s).run(p.head, hair, q([[-0.115, 2.44, 0.08, 0.03], [-0.05, 2.505, 0.12, 0.034], [0.05, 2.505, 0.12, 0.034], [0.115, 2.44, 0.08, 0.03]]), 0.03 * s); if (o.crop === 'back') h.run(p.head, hair, q([[0, 2.36, -0.1, 0.09], [0, 2.22, -0.1, 0.075], [0, 2.1, -0.09, 0.05]]), 0.04 * s); }
  return { root, p, h, skin, hair, s, q };
}
type Body = ReturnType<typeof human>;
/** Chest, waist and hips in one cloth; wide is how broad the shoulders are, slim how small the waist. */
function trunk({ p, h, s }: Body, c: Stuff, wide = 1, slim = 1, low: Stuff = c) {
  const q = (a: [number, number, number, number, number][]) => a.map((v) => v.map((x) => x * s) as [number, number, number, number, number]);
  h.body(p.hips, low, q([[0, 1.16, 0, 0.185, 0.15], [0, 1.3, 0, 0.21, 0.165], [0, 1.44, 0, 0.18 * slim, 0.145 * slim]])).body(p.belly, c, q([[0, 1.38, 0, 0.18 * slim, 0.145 * slim], [0, 1.54, 0.01, 0.19 * slim, 0.15 * slim], [0, 1.72, 0, 0.22 * wide, 0.16]])).body(p.chest, c, q([[0, 1.66, 0, 0.225 * wide, 0.16], [0, 1.88, 0, 0.275 * wide, 0.168], [0, 2.03, 0.01, 0.14, 0.11]]), 0.12);
}
const sleeves = ({ p, h, skin, s }: Body, c: Stuff, r = 1, cuff?: { m: Stuff; from: number; r: number }, hand: Stuff = skin) => { for (const l of p.arms) { h.limb(l, c, [0.1 * r * s, 0.075 * r * s, 0.055 * r * s], cuff); h.fist(l, hand, 1.02 * s, 0.85); } };
const shoes = ({ p, h, s }: Body, c: Stuff, trousers: Stuff = c) => { for (const l of p.legs) { h.limb(l, trousers, [0.12 * s, 0.085 * s, 0.06 * s]); h.shoe(l, c, 1.1 * s); } };
/** A cloak: from the shoulders down the back, open in front. round is how far it comes round, 1 being all the way. */
const cloak = ({ p, h, s }: Body, c: Stuff, o: { top?: number; foot: number; wide: number; round?: number; seed: number; torn?: number; folds?: number }) => { const a0 = h.o(p.chest), top = o.top ?? 2.04; h.clay.cloth(p.chest, c, { nu: 40, nv: 20, folds: o.folds ?? 8, deep: 0.055 * s, seed: o.seed, torn: o.torn ?? 0, at: (u, v) => { const a = (u - 0.5) * 6.28 * (o.round ?? 0.62), sh = Math.min(1, v * 5), w = (0.11 + sh * 0.2 + v * o.wide) * s, d = (0.1 + sh * 0.1 + v * o.wide * 0.9) * s, y = (top - v * (top - o.foot) - (1 - Math.cos(a)) * 0.0) * s; return [Math.sin(a) * w - a0[0], y - a0[1], -Math.cos(a) * d - 0.02 * s - a0[2]]; }, bones: (_, v) => [[p.chest, 1 - v * 0.55], [p.hips, v * 0.55]] }); };
const lantern = (j: Joint) => { j.limb([[-0.06, -0.12, 0.02], [-0.05, 0, 0.02], [0.05, 0, 0.02], [0.06, -0.12, 0.02]], [0.012, 0.012, 0.012, 0.012], iron).bar([0, -0.18, 0.02], [0, -0.11, 0.02], 0.13, 0.05, iron, 1, 8).bar([0, -0.4, 0.02], [0, -0.18, 0.02], 0.085, 0.085, mat('ffa040', 5), 1, 8).bar([0, -0.45, 0.02], [0, -0.4, 0.02], 0.13, 0.12, iron, 1, 8); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; j.bar([Math.cos(a) * 0.1, -0.42, 0.02 + Math.sin(a) * 0.1], [Math.cos(a) * 0.1, -0.17, 0.02 + Math.sin(a) * 0.1], 0.011, 0.011, iron, 1, 4); } };
/** A closed ring, facing forward. */
const hoop = (j: Joint, [x, y, z]: V, rx: number, ry: number, r: number, m: typeof iron) => j.limb(Array.from({ length: 11 }, (_, i) => [x + Math.sin(i * 0.6283) * rx, y + Math.cos(i * 0.6283) * ry, z] as V), Array.from({ length: 11 }, () => r), m);
/** Keep a thing in the hand upright, whatever the hand does. */
const level = (root: Joint, j: Joint, more?: () => void) => { root.updateMatrixWorld(true); j.quaternion.copy(j.parent!.getWorldQuaternion(j.quaternion.clone()).invert()); const q = root.getWorldQuaternion(root.quaternion.clone()); j.quaternion.multiply(q); more?.(); };

/** Countess Vane: eleven duels since the fall, over seats, mostly. The hat arrives first. */
export function vane(): Model {
  const b = human({ size: 1.03, ways: { heft: 1, calm: 1, main: -1, hands: { main: [0.42, -0.02, 0.62], off: [0.42, -0.62, 0.12] } }, skin: 'e0b498', shade: 'a87460', hair: '1c1418', crop: 'back', nose: 0.75, lips: 'a8283c' }), { root, p, h, s, q } = b;
  const gown = stuff('a02434', 'cloth', { under: '50101c' }), dark = stuff('1e1820', 'cloth', { under: '0e0a12' }), ruff = stuff('eadfc4', 'cloth', { amp: 0.6 }), felt = stuff('201a22', 'hide', { amp: 0.4 }), plume = stuff('eadcb4', 'fur', { under: 'b89a68', amp: 0.8 });
  trunk(b, gown, 1, 0.86); h.skirt(p.hips, gown, q([[1.5, 0.18, 0.15, 0], [1.1, 0.3, 0.25, -0.01], [0.06, 0.52, 0.44, -0.05]]), { folds: 11, deep: 0.06, seed: 3, legs: 0.4 }); shoes(b, dark);
  sleeves(b, gown, 1.1, { m: ruff, from: 0.82, r: 0.075 * s }, dark); for (const l of p.arms) h.lump(l.up, gown, l.limb.top as V, [0.15, 0.13, 0.13], 0.06);
  cloak(b, dark, { foot: 0.3, wide: 0.24, round: 0.56, seed: 5, folds: 7 });
  for (const [a, y] of [[-1.3, 2.05], [-0.8, 2.03], [-0.25, 2.01], [0.25, 2.01], [0.8, 2.03], [1.3, 2.05]] as const) h.run(p.chest, ruff, q([[Math.sin(a) * 0.09, y, Math.cos(a) * 0.09, 0.035], [Math.sin(a) * 0.17, y + 0.0, Math.cos(a) * 0.17, 0.042]]), 0.02);
  for (let i = 0; i < 5; i++) h.peg(p.belly, [0, (1.5 + i * 0.085) * s, 0.165 * s]).ball([0, 0, 0], [0.022, 0.022, 0.014], gold); h.run(p.hips, stuff('d6a038', 'hide'), q([[-0.17, 1.42, 0.05, 0.026], [0, 1.4, 0.14, 0.03], [0.17, 1.42, 0.05, 0.026]]), 0.01);
  const hat = h.peg(p.head, [0, 2.5 * s, 0.02 * s], [-0.08, 0.2, 0.2]); { const w = h.clay; w.lump(hat, felt, [0, 0, 0], [0.42 * s, 0.035, 0.36 * s], { k: 0.02 }); w.run(hat, felt, [[0, 0.02, 0, 0.15 * s], [0.02, 0.17, -0.02, 0.125 * s]], { k: 0.03, firm: true }); w.run(hat, plume, [[0.12, 0.08, 0.1, 0.03], [0.24, 0.24, -0.02, 0.075], [0.36, 0.28, -0.22, 0.1], [0.44, 0.16, -0.44, 0.08], [0.46, -0.04, -0.56, 0.02]], { k: 0.05 }); hat.bar([0, 0.05, 0], [0, 0.085, -0.004], 0.158 * s, 0.155 * s, gold, 1, 14); }
  const sword = h.peg(p.arms[1].end, p.arms[1].limb.tip as V); sword.bar([0, -0.1, 0], [0, 0.07, 0], 0.018, 0.018, black, 1, 6).ball([0, -0.12, 0], [0.03, 0.03, 0.03], gold).bar([0, 0.07, 0], [0, 0.09, 0], 0.08, 0.07, gold, 0.8, 10).bar([-0.12, 0.08, 0], [0.12, 0.08, 0], 0.012, 0.012, gold, 1, 5).bar([0, 0.09, 0], [0, 1.0, 0], 0.014, 0.004, steel, 0.6, 4);
  return p.model({ w: 3, h: 3.6 }, undefined, ({ t }) => level(root, sword, () => sword.rotateZ(0.5 + Math.sin(t * 0.8) * 0.06)));
}

/** Ambrose Pell: has eleven years of fireworks saved up and nobody to stop him. */
export function pell(): Model {
  const b = human({ size: 0.93, ways: { heft: 1.1, calm: 1, main: -1, hands: { main: [0.25, -0.2, 0.7], off: [0.4, -0.72, 0.3] } }, skin: 'dca888', shade: 'a06c58', hair: 'd8602c', crop: 'none', nose: 1.45, jaw: 0.85 }), { root, p, h, s, q } = b;
  const coat = stuff('2f7470', 'cloth', { under: '143a3c' }), vest = stuff('dca23c', 'cloth', { under: '8a5820' }), hide = stuff('4a3428', 'hide');
  trunk(b, vest, 1.05, 1.25); shoes(b, stuff('2c2428', 'hide'), stuff('3a3a44', 'cloth')); sleeves(b, coat, 1.2, { m: hide, from: 0.62, r: 0.085 * s }, hide);
  h.run(p.chest, coat, q([[-0.07, 2.06, 0.08, 0.05], [-0.19, 1.92, 0.12, 0.07], [-0.2, 1.68, 0.1, 0.06]]), 0.03).run(p.chest, coat, q([[0.07, 2.06, 0.08, 0.05], [0.19, 1.92, 0.12, 0.07], [0.2, 1.68, 0.1, 0.06]]), 0.03); cloak(b, coat, { foot: 0.34, wide: 0.16, round: 0.74, seed: 9, folds: 6, torn: 0.1 });
  for (let i = 0; i < 4; i++) h.peg(p.belly, [0, (1.46 + i * 0.1) * s, 0.185 * s]).ball([0, 0, 0], [0.02, 0.02, 0.012], black);
  // his hair went up with the second batch and has not come down
  for (let i = 0; i < 11; i++) { const a = i * 2.4, up = 0.35 + (i % 4) * 0.2, x = Math.sin(a) * Math.cos(up), z = Math.cos(a) * Math.cos(up) * 0.8 - 0.25, y = Math.sin(up); h.run(p.head, b.hair, q([[x * 0.07, 2.45 + y * 0.03, z * 0.07, 0.085], [x * 0.2, 2.5 + y * 0.14, z * 0.19, 0.075], [x * 0.36, 2.53 + y * 0.32, z * 0.33, 0.012]]), 0.03 * s); }
  h.run(p.head, hide, q([[-0.14, 2.36, 0.06, 0.018], [0, 2.365, 0.185, 0.018], [0.14, 2.36, 0.06, 0.018]]), 0.01); for (const e of [1, -1]) { const g = h.peg(p.head, [0.06 * e * s, 2.355 * s, 0.2 * s], [0, 0.2 * e, 0]); g.bar([0, 0, -0.03], [0, 0, 0.03], 0.058, 0.062, brass, 1, 12).bar([0, 0, 0.026], [0, 0, 0.036], 0.05, 0.048, mat('14282c', 4), 1, 12).ball([0.018, 0.02, 0.036], [0.012, 0.012, 0.006], cream); }
  const pack: Joint[] = [], cs = [red, gold, mat('2c6a56', 5), cream, red]; for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42, j = h.peg(p.chest, [Math.sin(a) * 0.12, 1.7 * s, -0.24], [0, 0, -a]); j.bar([0, -0.1, 0], [0, 0.86, 0], 0.016, 0.014, wood, 1, 4).bar([0, 0.72, 0.02], [0, 1.08, 0.02], 0.066, 0.066, cs[i], 1, 8).bar([0, 1.08, 0.02], [0, 1.26, 0.02], 0.092, 0.004, cs[(i + 1) % 5], 1, 8).bar([0, 0.84, 0.02], [0, 0.89, 0.02], 0.071, 0.071, cs[(i + 3) % 5], 1, 8); pack.push(j); } h.peg(p.chest, [0, 1.74 * s, -0.24]).box([0, 0, 0], [0.42, 0.34, 0.16], mat('5a3c2a', 3));
  const fuse = h.peg(p.arms[1].end, p.arms[1].limb.tip as V), spark = fuse.joint([0, 0.36, 0]); fuse.bar([0, -0.06, 0], [0, 0.34, 0], 0.014, 0.012, wax, 1, 5); spark.ball([0, 0, 0], [0.05, 0.07, 0.05], flame).bar([-0.12, 0, 0], [0.12, 0, 0], 0.012, 0.012, flame, 1, 4).bar([0, -0.1, 0], [0, 0.13, 0], 0.012, 0.012, flame, 1, 4);
  const sway = limber(pack.map((j) => [j, 12, 0.5] as [Joint, number, number])); return p.model({ w: 3, h: 3.4 }, ({ t }) => sway(t), ({ t }) => { level(root, fuse); spark.rotation.z = Math.floor(t * 13) * 1.1; spark.scale.setScalar(0.8 + (Math.floor(t * 13) % 3) * 0.2); });
}

/** Doctor Marrow: twenty years sawing for the army. The hands are steady. Everything else has had a long day. */
export function doctor(): Model {
  const b = human({ size: 1.08, ways: { heft: 1.9, calm: 1, wide: 0.6, main: -1, hands: { main: [0.34, -0.84, 0.34], off: [0.26, -0.6, 0.55] } }, skin: 'cc9478', shade: '8a5848', hair: '9a9a96', crop: 'short', nose: 1.25, jaw: 1.3, brow: 1.8 }), { root, p, h, s, q } = b;
  const shirt = stuff('8a9078', 'cloth', { under: '4a5044' }), hide = stuff('7a4c30', 'hide', { under: '40261c' }), dark = stuff('342c2c', 'cloth');
  trunk(b, shirt, 1.18, 1.25, dark); shoes(b, stuff('2c2220', 'hide'), dark); for (const l of p.arms) { h.limb(l, b.skin, [0.12 * s, 0.09 * s, 0.066 * s]); const { top, mid } = l.limb; h.run(l.up, shirt, [[...(top as V), 0.135 * s], [mid[0], mid[1], mid[2], 0.112 * s]], 0.04).run(l.mid, shirt, [[...(mid as V), 0.115 * s], [mid[0] + (l.limb.end[0] - mid[0]) * 0.14, mid[1] + (l.limb.end[1] - mid[1]) * 0.14, mid[2] + (l.limb.end[2] - mid[2]) * 0.14, 0.11 * s]], 0.02); h.fist(l, b.skin, 1.25 * s, 0.9); }
  h.apron(p.belly, hide, [0, 1.6 * s, 0.24 * s, 0.24 * s], [0, 0.5 * s, 0.3 * s, 0.3 * s], { folds: 4, deep: 0.025, seed: 2, bow: 0.6 }).apron(p.chest, hide, [0, 1.96 * s, 0.185 * s, 0.13 * s], [0, 1.56 * s, 0.25 * s, 0.22 * s], { folds: 2, deep: 0.012, seed: 6, bow: 0.4 }); for (const e of [1, -1]) h.run(p.chest, hide, q([[0.11 * e, 1.95, 0.19, 0.022], [0.13 * e, 2.08, 0.04, 0.024], [0.06 * e, 1.98, -0.14, 0.02]]), 0.01); h.run(p.hips, stuff('2c201c', 'hide'), q([[-0.24, 1.42, 0.06, 0.028], [0, 1.41, 0.255, 0.03], [0.24, 1.42, 0.06, 0.028]]), 0.01);
  for (const [x, y, r] of [[-0.12, 1.14, 0.05], [0.02, 1.0, 0.065], [0.13, 1.2, 0.04], [-0.05, 0.78, 0.05], [0.12, 0.82, 0.035], [-0.15, 0.92, 0.03]] as const) h.peg(p.belly, [x, y * s, 0.315 * s]).ball([0, 0, 0], [r, r * 0.8, 0.03], blood);
  h.run(p.head, stuff('9c4438', 'skin'), q([[0.075, 2.45, 0.135, 0.01], [0.085, 2.36, 0.165, 0.011], [0.07, 2.26, 0.17, 0.01]]), 0.004).run(p.jaw, b.hair, q([[-0.08, 2.2, 0.12, 0.03], [0, 2.14, 0.165, 0.034], [0.08, 2.2, 0.12, 0.03]]), 0.02); h.peg(p.jaw, [-0.035 * s, 2.212 * s, 0.205 * s]).bar([0, 0, 0], [-0.05, 0.01, 0.12], 0.011, 0.009, wax, 1, 5).ball([-0.052, 0.01, 0.125], [0.014, 0.014, 0.014], flame);
  const saw = h.peg(p.arms[1].end, p.arms[1].limb.tip as V); saw.bar([0, 0.09, 0], [0, -0.1, 0], 0.036, 0.042, wood, 0.6, 6).box([0, -0.42, 0.0], [0.13, 0.66, 0.02], steel).box([-0.055, -0.42, 0], [0.03, 0.68, 0.036], iron); for (let i = 0; i < 9; i++) saw.box([0.075, -0.13 - i * 0.07, 0], [0.03, 0.03, 0.018], steel); for (const y of [-0.62, -0.5]) saw.ball([0.02, y, 0.006], [0.05, 0.05, 0.012], blood);
  return p.model({ w: 3, h: 3.2 }, undefined, ({ t }) => level(root, saw, () => saw.rotateZ(-0.12 + Math.sin(t * 0.9) * 0.03).rotateY(0.5)));
}

/** Latch: eleven years into a sentence when the gaol fell. Out now, with everybody's keys, and in no hurry. */
export function gaolbird(): Model {
  const b = human({ size: 0.98, ways: { heft: 0.95, calm: 1, crouch: 0.5, main: -1, hands: { main: [0.3, -0.5, 0.6], off: [0.05, -0.62, 0.5] } }, skin: 'cc9c80', shade: '7c5850', hair: '2c2424', crop: 'short', nose: 1.1, brow: 1.4 }), { root, p, h, s, q } = b;
  const coat = stuff('5c5044', 'cloth', { under: '2a2424' }), hood = stuff('453d3a', 'cloth', { under: '1c1a1c' }), dark = stuff('2c2a30', 'cloth'), hide = stuff('30241e', 'hide');
  trunk(b, coat, 1, 1.1); shoes(b, hide, dark); sleeves(b, coat, 1.15, { m: hood, from: 0.72, r: 0.076 * s }); h.skirt(p.hips, coat, q([[1.46, 0.21, 0.17, 0], [1.1, 0.27, 0.22, -0.01], [0.66, 0.33, 0.27, -0.03]]), { folds: 7, deep: 0.045, seed: 14, torn: 0.22, legs: 0.7 });
  // the hood stands off the face, so there is a dark place for the eyes to be in
  h.run(p.head, hood, q([[0, 2.54, 0.02, 0.15], [0, 2.46, -0.07, 0.185], [0, 2.26, -0.1, 0.165]]), 0.05); for (const e of [1, -1]) h.run(p.head, hood, q([[0, 2.655, 0.19, 0.055], [0.1 * e, 2.585, 0.2, 0.055], [0.165 * e, 2.44, 0.2, 0.05], [0.18 * e, 2.28, 0.17, 0.05], [0.13 * e, 2.13, 0.15, 0.055]]), 0.04).run(p.head, hood, q([[0.12 * e, 2.53, 0.08, 0.075], [0.17 * e, 2.38, 0.08, 0.06], [0.16 * e, 2.2, 0.06, 0.06]]), 0.04); h.body(p.chest, hood, [[0, 1.88 * s, 0, 0.29 * s, 0.2 * s], [0, 2.0 * s, 0.01, 0.235 * s, 0.185 * s], [0, 2.12 * s, 0.0, 0.14 * s, 0.13 * s]], 0.06);
  h.run(p.head, stuff('9c4438', 'skin'), q([[-0.075, 2.44, 0.14, 0.009], [-0.06, 2.35, 0.178, 0.01], [-0.035, 2.26, 0.182, 0.009]]), 0.004); h.run(p.hips, hide, q([[-0.21, 1.42, 0.03, 0.028], [0, 1.4, 0.175, 0.03], [0.21, 1.42, 0.03, 0.028]]), 0.01); h.peg(p.hips, [0, 1.4 * s, 0.2 * s]).box([0, 0, 0], [0.075, 0.065, 0.02], steel); const patch = h.peg(p.chest, [0.11 * s, 1.78 * s, 0.175 * s], [-0.1, 0.3, 0.1]); patch.box([0, 0, 0], [0.14, 0.14, 0.02], mat('7c7668', 4)).box([0, 0, 0.012], [0.16, 0.012, 0.01], cream);
  // one cuff still on. He says it is jewellery
  { const l = p.arms[0], w = h.peg(l.end, l.limb.end as V); w.bar([0, -0.03, 0], [0, 0.03, 0], 0.075, 0.075, iron, 1, 10); let c: Joint = w; for (let i = 0; i < 3; i++) { c = c.joint([i ? 0 : 0.05, i ? -0.075 : -0.06, 0]); hoop(c, [0, 0, 0], 0.026, 0.045, 0.009, iron); } }
  const ring = h.peg(p.arms[1].end, p.arms[1].limb.tip as V), keys: Joint[] = []; hoop(ring, [0, -0.13, 0], 0.13, 0.13, 0.018, iron); for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.36, k = ring.joint([Math.sin(a) * 0.13, -0.13 - Math.cos(a) * 0.13, 0.02 * (i % 2)]), m = [brass, steel, iron][i % 3], l = 0.2 + (i % 3) * 0.05; hoop(k.bar([0, -0.02, 0], [0, -l, 0], 0.013, 0.013, m, 1, 4), [0, -0.03, 0], 0.034, 0.034, 0.011, m).box([0.028, -l + 0.02, 0], [0.05, 0.045, 0.014], m); keys.push(k); }
  const loose = limber(keys.map((k) => [k, 15, 0.75] as [Joint, number, number])); return p.model({ w: 2.8, h: 3 }, ({ t }) => loose(t), ({ t }) => level(root, ring, () => ring.rotateZ(Math.sin(t * 1.6) * 0.06)));
}

/** Madame Peep: sells faces. Nobody in Gloomreach has seen hers, and several have paid for that. */
export function madame(): Model {
  const b = human({ size: 1.0, ways: { heft: 0.85, calm: 1, main: -1, hands: { main: [0.12, 0.2, 0.62], off: [0.44, -0.6, 0.1] } }, skin: 'ecc8ac', shade: 'b0806c', hair: '7c2850', crop: 'short', nose: 0.8, lips: 'b82c44' }), { root, p, h, s, q } = b;
  const gown = stuff('2f8468', 'cloth', { under: '12402f' }), glove = stuff('ece0c4', 'cloth', { under: 'a89470', amp: 0.4 }), trim = stuff('d6a038', 'hide');
  trunk(b, gown, 0.88, 0.8); h.body(p.chest, b.skin, [[0, 1.9 * s, 0.015, 0.215 * s, 0.13 * s], [0, 2.0 * s, 0.015, 0.16 * s, 0.11 * s], [0, 2.06 * s, 0.02, 0.09 * s, 0.08 * s]], 0.05); h.skirt(p.hips, gown, q([[1.48, 0.16, 0.135, 0], [1.2, 0.3, 0.25, -0.01], [0.6, 0.48, 0.4, -0.03], [0.05, 0.6, 0.5, -0.06]]), { folds: 13, deep: 0.055, seed: 21, legs: 0.35 }); shoes(b, gown); h.run(p.hips, trim, q([[-0.16, 1.45, 0.03, 0.022], [0, 1.43, 0.13, 0.026], [0.16, 1.45, 0.03, 0.022]]), 0.01);
  for (const l of p.arms) { h.limb(l, glove, [0.062 * s, 0.056 * s, 0.045 * s]); h.run(l.up, b.skin, [[...(l.limb.top as V), 0.074 * s], [(l.limb.top[0] * 1.4 + l.limb.mid[0]) / 2.4, (l.limb.top[1] * 1.4 + l.limb.mid[1]) / 2.4, (l.limb.top[2] * 1.4 + l.limb.mid[2]) / 2.4, 0.066 * s]], 0.03); h.fist(l, glove, 0.92 * s, 0.7); }
  h.lump(p.head, b.hair, [0, 2.62 * s, -0.02 * s], [0.13, 0.12, 0.13], 0.03).lump(p.head, b.hair, [0, 2.8 * s, -0.04 * s], [0.1, 0.1, 0.1], 0.02); h.peg(p.head, [0, 2.71 * s, -0.02]).bar([0, -0.02, 0], [0, 0.02, 0], 0.095, 0.095, gold, 1, 12);
  const face = (j: Joint, m: typeof cream, k: number, sad: boolean) => { j.ball([0, 0, 0], [0.105 * k, 0.15 * k, 0.04 * k], m).ball([0, -0.075 * k, 0.004], [0.07 * k, 0.09 * k, 0.036 * k], m).bar([0, 0.03 * k, 0.03 * k], [0, -0.03 * k, 0.055 * k], 0.012 * k, 0.018 * k, m, 1, 5); for (const e of [1, -1]) j.ball([0.043 * e * k, 0.03 * k, 0.036 * k], [0.026 * k, 0.017 * k, 0.012 * k], black).ball([0.028 * e * k, (sad ? -0.092 : -0.078) * k, 0.036 * k], [0.022 * k, 0.012 * k, 0.012 * k], red); j.ball([0, -0.085 * k, 0.04 * k], [0.022 * k, 0.013 * k, 0.012 * k], red); };
  // her stock, worn as a peacock wears his
  const fan: Joint[] = []; for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.36, j = h.peg(p.chest, [Math.sin(a) * 0.05, 1.78 * s, -0.2], [-0.12, 0, -a]), l = 1.18 - Math.abs(i - 3) * 0.05; j.bar([0, 0, 0], [0, l, 0], 0.014, 0.011, wood, 1, 4); const m = j.joint([0, l + 0.06, 0.04]); m.rotation.z = a * 0.65; m.rest = [m.rotation.x, m.rotation.y, m.rotation.z]; face(m, i % 2 ? cream : gold, 1.12, i % 3 === 0); fan.push(j); }
  // the lorgnette, which has a face on it
  const own = h.peg(p.head, [0, 2.352 * s, 0.225 * s]); own.box([0, 0, 0], [0.24, 0.088, 0.014], cream); for (const e of [1, -1]) own.ball([0.054 * e, 0, 0.006], [0.031, 0.021, 0.009], black).ball([0.13 * e, 0.034, 0], [0.034, 0.045, 0.012], cream); own.bar([-0.115, -0.03, 0], [-0.19, -0.3, 0.05], 0.011, 0.01, gold, 1, 5);
  const sway = limber(fan.map((j) => [j, 8, 0.45] as [Joint, number, number])); void root; return p.model({ w: 3.6, h: 3.9 }, ({ t }) => sway(t));
}

/** The Widow Hob: lights the lamps, digs the graves. Four husbands, one buried twice. */
export function widow(): Model {
  const b = human({ size: 1.02, ways: { heft: 1.6, calm: 1, wide: 0.4, main: -1, hands: { main: [0.42, -0.42, 0.6], off: [0.5, -0.44, 0.42] } }, skin: 'c4907a', shade: '7c5448', hair: 'b8bab8', crop: 'back', nose: 1.4, jaw: 1.15, brow: 1.3 }), { root, p, h, s, q } = b;
  const coat = stuff('36404e', 'cloth', { under: '181c26' }), scarf = stuff('7c5a48', 'cloth', { under: '44302a', amp: 1 }), felt = stuff('24201e', 'hide', { amp: 0.7 }), hide = stuff('3c2a20', 'hide');
  trunk(b, coat, 1.16, 1.36); h.skirt(p.hips, coat, q([[1.46, 0.27, 0.22, 0], [1.0, 0.33, 0.28, -0.01], [0.3, 0.42, 0.35, -0.03]]), { folds: 9, deep: 0.05, seed: 31, torn: 0.16, legs: 0.6 }); shoes(b, hide); sleeves(b, coat, 1.35, { m: hide, from: 0.78, r: 0.09 * s });
  h.run(p.chest, scarf, q([[-0.13, 2.1, -0.06, 0.07], [-0.14, 2.06, 0.08, 0.078], [0, 2.02, 0.17, 0.085], [0.14, 2.06, 0.08, 0.078], [0.13, 2.1, -0.06, 0.07]]), 0.04).run(p.chest, scarf, q([[0.08, 2.0, 0.19, 0.06], [0.11, 1.8, 0.21, 0.055], [0.1, 1.6, 0.2, 0.04]]), 0.03); h.run(p.hips, hide, q([[-0.27, 1.42, 0.03, 0.03], [0, 1.4, 0.23, 0.032], [0.27, 1.42, 0.03, 0.03]]), 0.01); h.peg(p.hips, [0, 1.4 * s, 0.255 * s]).box([0, 0, 0], [0.09, 0.08, 0.02], brass);
  for (const [x, y, z, c] of [[-0.24, 0.6, 0.27, '5c5444'], [0.2, 0.78, 0.29, '4c5c54'], [0.08, 0.46, 0.35, '6a5a48']] as const) h.peg(p.hips, [x, y, z], [0, x * 1.4, 0.2]).box([0, 0, 0], [0.13, 0.13, 0.018], mat(c, 4));
  const hat = h.peg(p.head, [0, 2.5 * s, 0.02 * s], [-0.03, 0, -0.07]); h.clay.lump(hat, felt, [0, 0, 0], [0.31, 0.03, 0.29], { k: 0.02 }); h.clay.run(hat, felt, [[0, 0.03, 0, 0.145], [0.01, 0.2, -0.01, 0.15]], { k: 0.02, firm: true }); hat.bar([0, 0.045, 0], [0, 0.095, 0], 0.153, 0.153, mat('6a5a40', 4), 1, 14).limb([[0.12, 0.08, 0.09], [0.17, 0.2, 0.09]], [0.02, 0.014], wax).ball([0.175, 0.235, 0.09], [0.018, 0.032, 0.018], flame);
  const spade = h.peg(p.arms[0].end, p.arms[0].limb.tip as V), lamp = h.peg(p.arms[1].end, p.arms[1].limb.tip as V); spade.bar([0, -0.95, 0], [0, 0.6, 0], 0.024, 0.022, wood, 1, 6).bar([-0.1, 0.6, 0], [0.1, 0.6, 0], 0.024, 0.024, wood, 1, 6).box([0, -1.08, 0], [0.24, 0.3, 0.03], iron).box([0, -1.24, 0.004], [0.2, 0.06, 0.03], steel); lantern(lamp);
  return p.model({ w: 3, h: 3.4 }, undefined, ({ t }) => { level(root, spade); level(root, lamp, () => lamp.rotateZ(Math.sin(t * 1.5) * 0.07)); });
}

/** Everybody else: out for the evening, and has been since it stopped being evening. */
export function citizen(n: number): Model {
  const lady = n % 2 === 1, c = [['3c3448', '1c1826'], ['a87c3c', '5c3c1c'], ['4c5a3c', '242c20'], ['6c4c78', '32203c']][n % 4], b = human({ size: lady ? 0.97 : 1.05, ways: { heft: 1, calm: 1, main: -1, hands: { main: [0.36, -0.55, 0.5], off: [0.3, -0.75, 0.25] } }, skin: ['d8a88c', 'a87458', 'e4bca0', '8c5c48'][n % 4], shade: '7c5044', hair: ['5a3a2c', '1c1618', 'b8a07c', '3c2c30'][n % 4], crop: lady ? 'back' : 'short', nose: 1 + (n % 3) * 0.2 }), { root, p, h, s, q } = b;
  const coat = stuff(c[0], 'cloth', { under: c[1] }), pale = stuff('dccfb0', 'cloth'), dark = stuff('221e24', 'hide'); trunk(b, coat, lady ? 0.92 : 1.05, lady ? 0.85 : 1.05); shoes(b, dark, stuff('2c2a30', 'cloth')); sleeves(b, coat, 1.05, { m: pale, from: 0.86, r: 0.066 * s }, pale);
  if (lady) { h.skirt(p.hips, coat, q([[1.48, 0.17, 0.14, 0], [1.15, 0.31, 0.27, -0.01], [0.06, 0.52, 0.45, -0.04]]), { folds: 10, deep: 0.05, seed: 40 + n, legs: 0.4 }); h.lump(p.head, b.hair, [0.02, 2.6 * s, -0.04], [0.13, 0.12, 0.13], 0.04); h.run(p.chest, pale, q([[-0.13, 2.04, 0.05, 0.04], [0, 1.98, 0.15, 0.045], [0.13, 2.04, 0.05, 0.04]]), 0.02); const m = h.peg(p.head, [0, 2.352 * s, 0.215 * s]); m.box([0, 0, 0], [0.22, 0.08, 0.014], n % 4 === 1 ? gold : black); }
  else { cloak(b, coat, { foot: 0.55, wide: 0.08, round: 0.62, seed: 50 + n, folds: 5 }); h.run(p.chest, pale, q([[0, 2.05, 0.1, 0.05], [0, 1.9, 0.155, 0.05], [0, 1.76, 0.155, 0.02]]), 0.02); const hat = h.peg(p.head, [0, 2.49 * s, 0.02], [-0.06, 0, 0.06]); hat.bar([0, 0, 0], [0, 0.02, 0], 0.22, 0.22, mat('221e24', 3), 1, 14).bar([0, 0.02, 0], [0, 0.34, 0], 0.135, 0.15, mat('221e24', 3), 1, 14).bar([0, 0.03, 0], [0, 0.075, 0], 0.14, 0.142, red, 1, 14); }
  const cane = h.peg(p.arms[1].end, p.arms[1].limb.tip as V); if (!lady) cane.bar([0, -0.85, 0], [0, 0.05, 0], 0.016, 0.02, black, 1, 5).ball([0, 0.07, 0], [0.035, 0.035, 0.035], gold); else cane.bar([0, 0, 0], [0, 0.05, 0], 0.02, 0.02, gold, 1, 6).box([0, 0.17, 0], [0.24, 0.22, 0.014], cream);
  return p.model({ w: 2.8, h: 3.3 }, undefined, () => level(root, cane));
}
