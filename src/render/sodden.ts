import type { FoeId } from '../sim/data';
import { Clay, stuff, type Stuff } from './clay';
import { Hand } from './folk';
import * as L from './frames/library';
import type { Reach } from './frames/motion';
import { person } from './frames/person';
import { chain as links, type Giant } from './giants';
import { stockAll, stocked } from './larder';
import { Joint, mat, type Model } from './rig';
import { rnd } from './sculpt';

/* The soggy dead of the Undercroft. They stand on the library of bodies, and are measured from the ground between the feet,
   as people are. All face +z. */

type V = [number, number, number]; type P4 = [number, number, number, number]; type P5 = [number, number, number, number, number];
const black = mat('0c0a0e'), glow = mat('90e0d0', 5), rust = mat('7c4428', 4), brass = mat('a07c38', 4);
const R = () => new Joint();
const hand = (b: ConstructorParameters<typeof Hand>[0], cell = 0.034) => new Hand(b, cell);
const limb = (c: Clay, l: Reach, m: Stuff, k = 1) => { const { top, mid, end, tip, r = [0.1, 0.07, 0.05, 0.05] } = l.limb, d = (a: V, b: V): V => [b[0] - a[0], b[1] - a[1], b[2] - a[2]], h = (v: V, t: number, w: number): P4 => [v[0] * t, v[1] * t, v[2] * t, w * k], a = d(top, mid), b = d(mid, end), e = d(end, tip); c.run(l.up, m, [h(a, 0, r[0]), h(a, 0.45, (r[0] + r[1]) * 0.52), h(a, 1, r[1])], { k: 0.08 }).run(l.mid, m, [h(b, 0, r[1]), h(b, 0.35, r[1] * 0.95), h(b, 1, r[2])], { k: 0.05 }).run(l.end, m, [h(e, 0, r[2]), h(e, 1, r[3])], { k: 0.04 }); };
/** Long Soak: never got out, and has pruned. */
function soak(): Model {
  // his arms stand out from him, so the hands are not worked into the belly
  const p = person(R(), L.sized({ ...L.FAT, arm: { ...L.FAT.arm, mid: [0.84, 1.52, -0.02], end: [1.0, 1.18, 0.1], tip: [1.05, 1.02, 0.16] } }, { size: 1.08, heft: 3 }, 2.4)), H = hand(p, 0.036), k = 1.08, skin = stuff('5c7c7c', 'wet', { under: '7c9084' }), blue = stuff('3c5868', 'wet'), dark = stuff('2c2434', 'hide'), linen = stuff('9c9484', 'cloth', { under: '5c5850' }), c = H.clay, B = (a: P5[]) => a.map((q) => q.map((x) => x * k) as P5), A = (a: P4[]) => a.map((q) => q.map((x) => x * k) as P4);
  H.body(p.hips, skin, B([[0, 0.82, 0, 0.42, 0.36], [0, 1.02, 0, 0.54, 0.46], [0, 1.24, 0.04, 0.6, 0.5]])).body(p.belly, skin, B([[0, 1.2, 0.04, 0.6, 0.5], [0, 1.5, 0.02, 0.58, 0.46], [0, 1.68, 0, 0.52, 0.4]])).body(p.chest, skin, B([[0, 1.6, 0, 0.54, 0.42], [0, 1.85, -0.02, 0.5, 0.36], [0, 2.04, 0, 0.26, 0.24]])); c.lump(p.gut, skin, [0, -0.06, 0.24], [0.68, 0.58, 0.56], { k: 0.14 }); p.gut.ball([0, -0.14, 0.79], [0.05, 0.06, 0.04], black);
  H.run(p.neck, skin, A([[0, 1.98, 0, 0.26], [0, 2.1, 0.04, 0.25]]), 0.1).lump(p.head, skin, [0, 2.38, 0.1], [0.29, 0.29, 0.27], 0.1).lump(p.head, skin, [0, 2.24, 0.18], [0.31, 0.17, 0.22], 0.1); for (const s of [1, -1]) { H.lump(p.head, blue, [0.12 * s, 2.44, 0.32], [0.1, 0.09, 0.06], 0.03); H.peg(p.head, [0.125 * s, 2.44, 0.365]).ball([0, 0, 0], [0.075, 0.07, 0.04], black).ball([0, 0, 0.035], 0.028, glow); } H.lump(p.head, blue, [0, 2.36, 0.4], [0.07, 0.055, 0.07], 0.04).lump(p.head, dark, [0, 2.22, 0.4], [0.15, 0.05, 0.1], 0.03, true); H.peg(p.head, [0, 2.22, 0.33]).ball([0, 0, 0], [0.14, 0.05, 0.05], black);
  for (const l of [...p.arms, ...p.legs]) limb(c, l, skin, 1.15); for (const l of p.arms) H.fist(l, skin, 1.9, 0.5); for (const l of p.legs) H.shoe(l, skin, 1.5);
  H.skirt(p.hips, linen, A([[1.12, 0.64, 0.56, 0.1], [0.8, 0.6, 0.52, 0.05], [0.42, 0.6, 0.5, 0.02]]), { folds: 9, deep: 0.08, seed: 3, torn: 0.55 });
  // weed for hair, a wreath gone soft, and everything that has moved in
  const weed = [stuff('2c5428', 'fur'), stuff('5c7c2c', 'fur'), stuff('1c3c2c', 'fur')]; for (let i = 0; i < 17; i++) { const q = -2.6 + i * 0.325, l = 0.5 + rnd(i * 3) * 0.5, f = 1; if (Math.abs(q) < 0.95) continue; const S = Math.sin(q), C = Math.cos(q); H.run(p.head, weed[i % 3], [[S * 0.14, 2.64, 0.08 + C * 0.1, 0.06], [S * 0.32, 2.56 - 0.1 * f, 0.08 + C * 0.3, 0.06], [S * 0.37, 2.5 - l * f, 0.04 + C * 0.34, 0.02]], 0.04); }
  H.lump(p.head, weed[0], [0, 2.62, 0.05], [0.24, 0.1, 0.24], 0.04); for (let i = 0; i < 5; i++) H.run(p.chest, weed[i % 3], [[-0.34 + i * 0.13, 2.1, 0.2 + i * 0.01, 0.05], [-0.1 + i * 0.13, 1.92 - i * 0.05, 0.42, 0.055], [0.1 + i * 0.11, 1.6 - i * 0.06, 0.6, 0.02]], 0.03);
  const barn = stuff('b8b09c', 'horn'); for (let i = 0; i < 16; i++) { const q = 0.4 + rnd(i) * 1.3, y = 1.75 + rnd(i * 5) * 0.3, S = Math.sin(q), C = Math.cos(q), r = 0.05 + rnd(i * 7) * 0.05; H.run(p.chest, barn, [[S * 0.5, y, C * 0.36, r], [S * 0.6, y + 0.04, C * 0.46, r * 0.55]], 0.02, true); }
  const f = p.legs[1].end.joint([0, 0, 0]); links(f, [-0.16, 0.05, 0], [-0.55, -0.12, 0.25], 0.05, 6, rust, 0.036); c.rock(f, stuff('6c7478', 'stone', { moss: 0.3 }), [-0.72, 0.0, 0.3], [0.24, 0.2, 0.22], 5);
  // for a huge blow he throws up his arms, goes up on his toes, and lets go
  let was = 0, flop = false;
  return p.model({ w: 3.6, h: 3.2 }, ({ coil, hit, heavy }) => {
    if (was < 0.02) flop = heavy > 0.85; was = hit; const up = heavy * coil * (1 - hit), down = flop ? hit * hit * (3 - 2 * hit) : 0;
    p.root.rotation.x = down * 1.25 - up * 0.16; p.root.position.y = down * 0.5 + Math.sin(down * Math.PI) * 0.35 + up * 0.08; p.root.position.z = -down * 0.7; p.head.rotation.x -= down * 0.7; p.head.rotation.y += 0.3;
    for (const a of p.arms) { a.up.rotation.x += up * 0.5 - down * 0.4; a.up.rotation.z += a.s * (up * 0.5 + down * 0.2); } for (const l of p.legs) l.mid.rotation.x += down * 0.5;
  });
}

/** Burial at Sea: a coffin that has decided to walk home. */
function coffin(): Model {
  const b = L.legged(R(), { size: 1.15, legs: 3, heft: 2.4 }), c = new Clay(b.root, 0.034, 0.03), wood = stuff('5e5148', 'wood', { moss: 0.25 }), pale = stuff('84705c', 'wood'), skin = stuff('5c8478', 'wet', { under: '7c9c84' }), drowned = stuff('a8b4a0', 'wet', { under: '7c8c84' }), sheet = stuff('b0aa9a', 'cloth', { under: '5c6868' });
  const box = b.body.joint([0, 0.08, 0], [-0.1, 0, 0.04]), out: [number, number][] = [[-1.15, 0.3], [0.45, 0.55], [1.1, 0.34]];
  for (const s of [1, -1]) for (let i = 0; i < 2; i++) for (const y of [-0.14, 0.14, 0.4]) { const [z0, x0] = out[i], [z1, x1] = out[i + 1]; c.beam(box, y > 0.3 ? pale : wood, [x0 * s, y, z0], [x1 * s, y, z1], 0.05, 0.145, { seed: i * 3 + y * 10 + s }); }
  for (const [z, x] of [out[0], out[2]]) for (const y of [-0.14, 0.14, 0.4]) c.beam(box, wood, [-x, y, z], [x, y, z], 0.05, 0.145, { roll: 0 }); c.lump(box, stuff('2c2c30', 'wood'), [0, -0.24, 0], [0.46, 0.12, 1.1], { k: 0.05, firm: true }); box.ball([0, 0.2, 0], [0.38, 0.1, 0.9], black);
  // the lid is hinged along the far side. The oar is nailed through it, so the sail goes over when it opens
  const hinge = box.joint([-0.46, 0.5, 0]), lid = hinge.joint([0.46, 0.02, 0]), flat = out.map(([z, x]) => [z, x * 1.1] as [number, number]).concat([...out].reverse().map(([z, x]) => [z, -x * 1.1] as [number, number]));
  c.plate(lid.joint([0, 0, 0], [0, 0, Math.PI / 2]), pale, flat, 0.06); for (const z of [-0.75, 0.05, 0.7]) c.beam(lid, wood, [-0.42, 0.07, z], [0.42, 0.07, z], 0.05, 0.05, { seed: z * 9 }); lid.box([0, 0.1, 0.38], [0.13, 0.05, 0.9], brass).box([0, 0.1, 0.52], [0.46, 0.05, 0.13], brass);
  c.plate(lid.joint([0, -0.07, 0], [0, 0, Math.PI / 2]), stuff('5c2848', 'cloth'), flat.map(([z, x]) => [z * 0.9, x * 0.82] as [number, number]), 0.03); for (let i = 0; i < 9; i++) lid.ball([(i % 2 ? 0.16 : -0.16) * (i % 3 ? 1 : 0), -0.11, -0.8 + i * 0.2], 0.035, brass);
  const mast = lid.joint([0, 0.05, -0.45], [-0.06, 0, -0.05]); c.beam(mast, pale, [0, -0.1, 0], [0, 1.7, 0], 0.045, 0.045).beam(mast, pale, [-0.05, 1.5, -0.7], [0.05, 1.4, 0.7], 0.035, 0.035); c.cloth(mast, sheet, { nu: 40, nv: 20, folds: 6, deep: 0.08, seed: 4, torn: 0.35, at: (u, v) => [0.06 + Math.sin(v * 3.1) * 0.3 * Math.sin(u * 3.14), 1.44 - v * 0.95, (u - 0.5) * 1.25], bones: () => [[mast, 1]] });
  const lamp = mast.joint([0, 1.7, 0]); lamp.bar([0, 0, 0], [0, 0.2, 0], 0.08, 0.08, glow, 1, 6).bar([0, 0.2, 0], [0, 0.28, 0], 0.12, 0.03, rust, 1, 6);
  // the deceased, who sits up when it opens
  const body = box.joint([0, 0.1, -0.05]), face = body.joint([0, 0.3, 0.3]); c.run(body, sheet, [[0, 0, -0.3, 0.2], [0, 0.1, 0.05, 0.26], [0, 0.18, 0.22, 0.14]], { k: 0.08 }).lump(face, drowned, [0, 0, 0], [0.25, 0.27, 0.26], { k: 0.06 }).lump(face, drowned, [0, -0.16, 0.1], [0.18, 0.12, 0.17], { k: 0.05 }); for (const s of [1, -1]) face.ball([0.11 * s, 0.05, 0.21], [0.08, 0.085, 0.06], black).ball([0.11 * s, 0.05, 0.26], 0.034, glow); face.ball([0, -0.17, 0.25], [0.1, 0.07, 0.05], black);
  // whoever is in there has hold of the side
  for (const [x, z, s] of [[0.5, 0.5, 1], [-0.5, 0.78, -1]]) { c.run(box, skin, [[x * 0.6, 0.34, z, 0.07], [x * 0.95, 0.6, z, 0.075], [x * 1.18, 0.54, z, 0.06]], { k: 0.03 }); for (let i = 0; i < 4; i++) c.run(box, skin, [[x * 1.12, 0.56, z - 0.1 + i * 0.066, 0.03], [x * 1.28, 0.44, z - 0.11 + i * 0.07, 0.027], [x * 1.27, 0.28, z - 0.11 + i * 0.07, 0.014]], { k: 0.015 }); void s; }
  for (const l of b.legs) { l.limb.r = [0.12, 0.1, 0.07, 0.08]; limb(c, l, skin, 1); const f = l.foot; for (let i = 0; i < 4; i++) { const q = (i - 1.5) * 0.45; c.run(l.end, skin, [[f.x, f.y + 0.05, f.z, 0.055], [f.x + (l.s > 0 ? 1 : -1) * Math.cos(q) * 0.14, f.y + 0.07, f.z + Math.sin(q) * 0.14, 0.036], [f.x + (l.s > 0 ? 1 : -1) * Math.cos(q) * 0.27, f.y + 0.01, f.z + Math.sin(q) * 0.27, 0.014]], { k: 0.02 }); } }
  links(box, [0.5, 0.1, -0.5], [0.3, -0.1, -1.2], 0.25, 9, rust, 0.034);
  // shut, it turns blows. It lifts a crack to see who is there, flies up before a huge blow and slams on it, and hangs open while it reels
  let gape = 0;
  return b.model({ w: 4, h: 3.4 }, ({ t, dt, coil, hit, heavy, stun, hurt, fall }) => {
    const peep = Math.max(0, Math.sin(t * 0.9) - 0.6) * 0.5 * (1 - coil) * (1 - hit) * (1 - hurt), want = Math.min(1.75, peep + Math.max(heavy * coil * 1.05, stun * 1.75, fall * 1.75) * (1 - hit)); gape += Math.max(-dt * 14, Math.min(dt * 9, want - gape)); if (!Number.isFinite(gape)) gape = want;
    hinge.rotation.z = gape + Math.sin(t * 9) * 0.05 * stun; const sit = Math.min(1, gape); box.rotation.z = -sit * 0.42; body.rotation.x = -sit * 0.35; body.position.y = body.home.y + sit * 0.62; face.rotation.y = 0.5 + Math.sin(t * 2.1) * 0.2 * gape; box.rotation.x = -0.1 - heavy * coil * (1 - hit) * 0.3 + heavy * hit * 0.25;
  });
}

export const SODDEN = (): Partial<Record<FoeId, () => Model>> => stockAll({ soak });
export const AFLOAT = (): Partial<Record<FoeId, Giant>> => ({ coffin: { make: stocked('coffin', coffin), size: 1.1, gap: 3.2, zoom: 1.3, look: 1.2 } });
