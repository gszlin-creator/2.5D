import type { FoeId } from '../sim/data';
import { Clay, stuff, type Stuff } from './clay';
import { Hand } from './folk';
import * as L from './frames/library';
import type { Reach } from './frames/motion';
import { flame, type Giant } from './giants';
import { stockAll, stocked } from './larder';
import { Joint, mat, type Model } from './rig';
import { rnd } from './sculpt';

/* What the Penny Pit is owed, and what is holding it up. They stand on the library of bodies, and are measured from the ground
   between the feet, as people are. All face +z. */

type V = [number, number, number]; type P4 = [number, number, number, number];
const black = mat('0c0a0e'), iron = mat('5c606c', 4), brass = mat('a07c38', 4), oak = mat('5c4430', 9), paper = mat('d8ccb0', 3);
const R = () => new Joint();
const hand = (b: ConstructorParameters<typeof Hand>[0], cell = 0.034) => new Hand(b, cell);
const limb = (c: Clay, l: Reach, m: Stuff, k = 1) => { const { top, mid, end, tip, r = [0.1, 0.07, 0.05, 0.05] } = l.limb, d = (a: V, b: V): V => [b[0] - a[0], b[1] - a[1], b[2] - a[2]], h = (v: V, t: number, w: number): P4 => [v[0] * t, v[1] * t, v[2] * t, w * k], a = d(top, mid), b = d(mid, end), e = d(end, tip); c.run(l.up, m, [h(a, 0, r[0]), h(a, 0.45, (r[0] + r[1]) * 0.52), h(a, 1, r[1])], { k: 0.08 }).run(l.mid, m, [h(b, 0, r[1]), h(b, 0.35, r[1] * 0.95), h(b, 1, r[2])], { k: 0.05 }).run(l.end, m, [h(e, 0, r[2]), h(e, 1, r[3])], { k: 0.04 }); };
/** Petty Cash: a purse that has got used to being full. */
function purse(): Model {
  const b = L.blob(R(), { size: 1.05, heft: 1.3 }), c = new Clay(b.root, 0.036, 0.04), hide = stuff('5c2c5c', 'hide', { under: '84466c' }), dark = stuff('1c1014', 'hide');
  c.run(b.trunk, hide, [[0, 0.34, 0, 0.72], [0, 0.6, 0, 0.66], [0, 0.95, 0.02, 0.46]], { k: 0.25, flat: [[0, 0, 1], 0.85] }).lump(b.trunk, hide, [0, 0.16, 0], [0.86, 0.2, 0.74], { k: 0.3 });
  for (let i = 0; i < 9; i++) { const q = -1.3 + i * 0.325; c.run(b.trunk, hide, [[Math.sin(q) * 0.44, 1.0, Math.cos(q) * 0.38, 0.05], [Math.sin(q) * 0.66, 0.72, Math.cos(q) * 0.55, 0.06], [Math.sin(q) * 0.76, 0.4, Math.cos(q) * 0.62, 0.02]], { k: 0.05 }); }
  // the mouth is the clasp: a brass rim top and bottom, and the coins it has not swallowed for teeth
  const at = b.seg[3].joint([0, 0.12, 0.1], [0.35, 0, 0]), up = at.joint([0, 0, 0], [-0.75, 0, 0]), arc = (j: Joint, h: number, s: number) => { const P: V[] = []; for (let i = 0; i <= 14; i++) { const q = (i / 14 - 0.5) * 3.14; P.push([Math.sin(q) * 0.62, h * Math.cos(q) * s, Math.cos(q) * 0.52]); } j.limb(P, P.map(() => 0.085), brass); return P; };
  c.lump(at, dark, [0, 0.12, 0.34], [0.5, 0.26, 0.42], { cut: true, k: 0.04 }); at.ball([0, 0.1, 0.1], [0.46, 0.24, 0.34], black); c.run(up, hide, [[-0.5, 0.0, 0.05, 0.16], [0, 0.18, 0.2, 0.3], [0.5, 0.0, 0.05, 0.16]], { k: 0.1 });
  const A = arc(at, -0.06, 1), B = arc(up, 0.05, 1); const coin = mat('e0b048', 4), dull = mat('b0a8a0', 4);
  for (let i = 1; i < 14; i++) { const l = A[i], t = B[i], r = 0.085 + rnd(i) * 0.05; if (i !== 5) at.bar([l[0], l[1] + 0.1, l[2] - 0.01], [l[0] * 1.03, l[1] + 0.1, l[2] + 0.03], r, r, i % 3 ? coin : dull, 1, 9); if (i !== 9) up.bar([t[0], t[1] - 0.09, t[2] - 0.01], [t[0] * 1.03, t[1] - 0.09, t[2] + 0.03], r * 0.85, r * 0.85, i % 4 ? dull : coin, 1, 9); }
  for (const s of [1, -1]) up.ball([0.09 * s, 0.3, 0.55], 0.13, brass); const tongue = at.joint([0.06, 0, 0.5]); tongue.limb([[0, 0, 0], [0.02, -0.02, 0.14], [0.05, -0.34, 0.24], [0.0, -0.64, 0.2], [0.05, -0.78, 0.34]], [0.1, 0.1, 0.1, 0.1, 0.08], paper, 0.16); for (let i = 0; i < 4; i++) tongue.box([0.04, -0.2 - i * 0.1, 0.25 - i * 0.004], [0.12, 0.018, 0.02], black);
  for (const s of [1, -1]) up.ball([0.34 * s, 0.34, 0.3], 0.12, mat('e8dcc0', 3)).ball([0.36 * s, 0.35, 0.39], 0.06, black);
  // the clasp chatters when it is counting, gapes before a bite, and snaps shut on it
  return b.model({ w: 3, h: 2.4 }, ({ t, coil, hit, stun, hurt }) => {
    const idle = (1 - coil) * (1 - hit), open = idle * (0.6 + Math.max(0, Math.sin(t * 1.3)) * 0.12 * (1 + Math.sin(t * 9))) + coil * 1.15 + stun * 0.8 + hurt * 0.3;
    up.rotation.x = -0.15 - Math.min(1.3, open); tongue.rotation.x = -coil * 0.9 + hit * 0.3 + Math.sin(t * 2.3) * 0.08; tongue.rotation.z = Math.sin(t * 1.7) * 0.12 + stun * Math.sin(t * 5) * 0.3;
  });
}

/** Final Notice: no face, just the envelope. */
function notice(): Model {
  const p = L.tallPerson(R(), { size: 1.1, heft: 1.3, ways: { hands: { main: [0.4, -0.3, 0.6], off: [0.3, -0.45, 0.5] } } }), H = hand(p, 0.032), c = H.clay, suit = stuff('5c586c', 'cloth', { under: '3c384c' }), skin = stuff('a89c8c', 'hide'), coatS = stuff('84809c', 'cloth', { under: '545068' });
  H.body(p.chest, suit, [[0, 1.75, 0, 0.19, 0.14], [0, 2.1, 0, 0.27, 0.17], [0, 2.26, 0, 0.12, 0.1]]).body(p.belly, suit, [[0, 1.5, 0, 0.17, 0.13], [0, 1.85, 0, 0.2, 0.14]]).body(p.hips, suit, [[0, 1.28, 0, 0.17, 0.13], [0, 1.55, 0, 0.18, 0.13]]).run(p.neck, skin, [[0, 2.2, 0, 0.07], [0, 2.46, 0.05, 0.06]]); for (const l of p.arms) limb(c, l, suit, 0.95); for (const l of p.legs) limb(c, l, stuff('6c6478', 'cloth', { under: '4c4454' }), 1.1); for (const l of p.arms) H.fist(l, skin, 1.5, 0.6); for (const l of p.legs) H.shoe(l, stuff('241c24', 'hide'), 1.25);
  H.skirt(p.chest, coatS, [[2.28, 0.13, 0.11, 0], [2.18, 0.34, 0.2, 0], [1.75, 0.27, 0.21, 0], [1.3, 0.34, 0.28, -0.02], [0.45, 0.52, 0.42, -0.08]], { folds: 7, deep: 0.08, seed: 6, torn: 0.2 });
  // everything anybody owes, pinned to him
  const owed: Joint[] = []; for (let i = 0; i < 30; i++) { const q = rnd(i * 3) * 6.283, v = rnd(i * 7), y = 2.1 - v * 1.4, w = 0.31 + v * 0.17, s = 0.11 + rnd(i) * 0.06, on = y > 1.6 ? p.chest : p.hips, j = H.peg(on, [Math.sin(q) * w, y, Math.cos(q) * w * 0.8 + 0.03], [0.1, q, (rnd(i * 11) - 0.5) * 0.7]); owed.push(j); j.box([0, -s * 0.6, 0.02], [s * 1.5, s * 2, 0.012], i % 4 ? paper : mat('b8a478', 3), [0.18, 0, 0]); j.box([0, -s * 0.3, 0.035], [s, 0.02, 0.012], black, [0.18, 0, 0]); j.box([0, -s * 0.8, 0.045], [s * 0.8, 0.02, 0.012], black, [0.18, 0, 0]); }
  // no face: an envelope, sealed
  const f = H.peg(p.head, [0, 2.62, 0.08], [0.05, 0, 0.06]); f.box([0, 0, 0], [0.66, 0.46, 0.13], paper); for (const s of [1, -1]) f.bar([0.31 * s, 0.21, 0.07], [0, -0.03, 0.085], 0.016, 0.016, mat('6c5c4c', 3), 1, 4).bar([0.31 * s, -0.21, 0.07], [0.06 * s, -0.02, 0.075], 0.011, 0.011, mat('8c7c68', 3), 1, 4); f.bar([0, -0.02, 0.06], [0, -0.02, 0.11], 0.12, 0.11, mat('a02c38', 7), 1, 11).bar([0, -0.02, 0.1], [0, -0.02, 0.125], 0.06, 0.06, mat('641820', 7), 1, 9);
  const hat = f.joint([0, 0.23, 0], [0, 0, 0.05]); hat.bar([0, 0, 0], [0, 0.04, 0], 0.36, 0.35, mat('302c3c', 3), 1, 16).bar([0, 0.03, 0], [0, 0.56, 0], 0.22, 0.25, mat('302c3c', 3), 1, 14).bar([0, 0.05, 0], [0, 0.13, 0], 0.23, 0.232, mat('a02c38', 3), 1, 14);
  const g = (l: Reach) => l.end.joint(l.foot.toArray() as V), st = g(p.arms[1]); c.beam(st, stuff('6c4630', 'wood'), [0, 0, -0.35], [0, 0, 0.95], 0.045, 0.045); const hd = st.joint([0, 0, 1.0]); hd.bar([0, 0.28, 0], [0, -0.2, 0], 0.13, 0.17, oak, 1, 10).bar([0, -0.2, 0], [0, -0.34, 0], 0.26, 0.26, iron, 1, 12).bar([0, -0.34, 0], [0, -0.38, 0], 0.24, 0.24, mat('a02c38', 7), 1, 12);
  const led = g(p.arms[0]).joint([-0.02, 0, 0.1], [0.3, 0.2, 0]); led.box([0, 0, 0], [0.13, 0.52, 0.42], mat('3c5048', 3)).box([0, 0.01, 0.02], [0.1, 0.48, 0.42], paper);
  // interest: he leans in and stamps, and stamps, and every bill on him lifts to see who is paying
  return p.model({ w: 3.6, h: 3.9 }, ({ t, chan, stun }) => {
    const beat = 0.5 - 0.5 * Math.cos(t * 12.566), arm = p.arms[1]; arm.up.rotation.x += chan * (0.75 - beat * 0.6); p.hips.rotation.x += chan * 0.3; p.chest.rotation.x += chan * 0.55; p.head.rotation.y += 0.3; p.head.rotation.x -= chan * 0.1;
    owed.forEach((j, i) => { j.rotation.x = 0.1 - chan * (0.75 + Math.sin(t * 9 + i) * 0.25) + Math.sin(t * 2 + i) * 0.05; }); hat.rotation.z = 0.05 + stun * Math.sin(t * 5) * 0.2;
  });
}

/** Temporary Support: it was told to hold this until somebody came back. */
function prop(): Model {
  const p = L.bigPerson(R(), { size: 0.86, heft: 4, ways: { hands: { main: [0.3, 0.8, 0.12], off: [0.3, 0.8, 0.12] }, blow: ['both', 'both'] } }), H = hand(p, 0.04), c = H.clay, wood = stuff('84603c', 'wood'), old = stuff('5c4030', 'wood'), rock = stuff('6c6468', 'stone'), dust = stuff('857468', 'stone');
  const bm = (j: Joint, m: Stuff, a: V, b: V, w: number, h = w, snap = 0) => { const o = H.o(j); c.beam(j, m, [a[0] - o[0], a[1] - o[1], a[2] - o[2]], [b[0] - o[0], b[1] - o[1], b[2] - o[2]], w, h, { snap, seed: a[0] * 9 + b[1] }); };
  const rk = (j: Joint, m: Stuff, at: V, r: V, s: number) => { const o = H.o(j); c.rock(j, m, [at[0] - o[0], at[1] - o[1], at[2] - o[2]], r, s); };
  // a mine frame that got up: two posts, a cross, and rubble packed into the middle
  for (const s of [1, -1]) { bm(p.chest, wood, [0.44 * s, 1.5, 0.05], [0.56 * s, 2.5, 0], 0.12); bm(p.chest, old, [-0.5 * s, 1.55, 0.2], [0.52 * s, 2.4, 0.18], 0.075); } bm(p.chest, wood, [-0.78, 2.38, 0.02], [0.78, 2.34, 0.02], 0.13); bm(p.hips, wood, [-0.44, 1.38, 0], [0.44, 1.38, 0], 0.14); rk(p.chest, rock, [0, 1.95, -0.05], [0.42, 0.44, 0.34], 3); rk(p.belly, dust, [0.02, 1.55, 0], [0.36, 0.3, 0.3], 7); rk(p.chest, dust, [0.24, 2.16, -0.22], [0.26, 0.24, 0.26], 11);
  for (const l of p.legs) { const { top, mid, end } = l.limb; bm(l.up, wood, top, mid, 0.15); bm(l.mid, old, [mid[0], mid[1] + 0.08, mid[2]], end, 0.13); rk(l.end, rock, [end[0], 0.1, end[2] + 0.08], [0.24, 0.14, 0.3], 5 + l.s); rk(l.mid, dust, mid, [0.17, 0.16, 0.17], 2 + l.s); }
  for (const l of p.arms) { const { top, mid, end, tip } = l.limb; bm(l.up, wood, top, mid, 0.12); bm(l.mid, old, mid, end, 0.11); rk(l.mid, dust, mid, [0.15, 0.15, 0.15], 8 + l.s); rk(l.end, rock, tip, [0.2, 0.2, 0.2], 4 + l.s); rk(l.up, rock, top, [0.23, 0.22, 0.23], 9 + l.s); }
  // a lamp for a face, and the one length of roof it was told to look after
  const q = H.o(p.head), h = p.head.joint([0, 0.1, 0.1]); h.bar([0, -0.2, 0], [0, -0.13, 0], 0.17, 0.19, iron, 1, 8).bar([0, -0.13, 0], [0, 0.16, 0], 0.13, 0.13, flame, 1, 8).bar([0, 0.16, 0], [0, 0.3, 0], 0.22, 0.08, iron, 1, 8); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; h.bar([Math.sin(a) * 0.17, -0.14, Math.cos(a) * 0.17], [Math.sin(a) * 0.17, 0.17, Math.cos(a) * 0.17], 0.02, 0.02, iron, 1, 4); } void q;
  const roof = H.peg(p.chest, [0, 3.35, 0.1], [0, 0, 0.05]); c.beam(roof, wood, [-1.3, 0, 0], [1.3, 0, 0], 0.17, 0.17, { seed: 2, snap: 0.15 }); for (const [x, y, z, r, s] of [[-0.75, 0.32, 0, 0.36, 1], [-0.1, 0.4, -0.05, 0.44, 2], [0.62, 0.34, 0.04, 0.38, 3], [0.2, 0.7, 0, 0.26, 4], [-0.45, 0.66, 0.05, 0.22, 6]]) c.rock(roof, s % 2 ? rock : dust, [x, y, z], [r, r * 0.75, r], s);
  const note = H.peg(p.chest, [-0.1, 2.0, 0.34], [0, 0, 0.12]); note.box([0, 0, 0], [0.36, 0.44, 0.02], paper); for (let i = 0; i < 4; i++) note.box([0, 0.12 - i * 0.08, 0.014], [0.24 - (i % 2) * 0.06, 0.03, 0.01], black); note.ball([0, 0.2, 0.02], 0.03, iron);
  // it lets go of the roof, looks at what it has done, and picks it up again
  let was = 0, drop = false;
  return p.model({ w: 4.4, h: 4.3 }, ({ t, coil, hit, heavy, stun }) => {
    if (was < 0.02) drop = heavy > 0.85; was = hit; const up = heavy * coil * (1 - hit), down = drop ? hit : 0, k = down * down * (3 - 2 * down);
    const rest = (1 - heavy) * Math.max(coil, hit) * 0.5 * (1 - down); // it carries the roof on its head while it uses its hands
    roof.shift(Math.sin(t * 17) * 0.02 * up, up * 0.28 - k * 1.95 - rest, k * 1.75 - up * 0.1); roof.rotation.z = 0.05 + Math.sin(t * 1.1) * 0.03 * (1 - k) + up * Math.sin(t * 12) * 0.04 + stun * Math.sin(t * 4) * 0.12; roof.rotation.x = k * 0.35; note.rotation.x = Math.sin(t * 2) * 0.05; h.rotation.x = k * 0.4;
  });
}

export const DEBTS = (): Partial<Record<FoeId, () => Model>> => stockAll({ purse, notice });
export const PROPS = (): Partial<Record<FoeId, Giant>> => ({ prop: { make: stocked('prop', prop), size: 1.05, gap: 3.3, zoom: 1.35, look: 1.3 } });
