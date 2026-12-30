import * as THREE from 'three';
import { Clay, stuff } from './clay';
import { bellows as pair, bottle, hammer as sledge, jar, lamp as light, lid as cover, pick as mattock, scrap as patch, skull, stone as whet, trap } from './props';
import { hide } from './hide';
import { type Bones, SIZE, TH, SH, UA, FA, skeleton } from './goblin-bones';
import type { Bar } from './dodge';
import { BAGS, CLOTHES, HATS, type Outfit } from './goblin-gear';
import { rack, WHET } from './arms';
import type { WeaponId } from '../sim/data';
import type { Ink } from './ink';
import { EDGE, type Kit, poser, STONE } from './goblin-moves';
import { Joint, mat, type Model, shapes } from './rig';

/* The Merchant, second make. One skin over a full skeleton, and nothing he owns is part of him: whatever he wears or
   carries hangs from a named place in `slots`, so it can be swapped without touching a pose. Faces +z. */

const EARS = 0.74;
/** One leaf of an ear: a stiff blade of gristle, widest a third of the way out, then a long straight taper to a point. `from` and `to` run across it, lower edge -1 to upper edge 1. */
function leaf(s: number, from: number, to: number, end: number, thick: number, lift: number) {
  const spine = new THREE.CatmullRomCurve3([[0, 0, 0], [0.16, 0.02, 0.02], [0.33, 0.07, 0], [0.49, 0.145, -0.06], [0.63, 0.235, -0.14]].map((v) => new THREE.Vector3(...v).multiplyScalar(EARS)));
  // the lower edge is nicked twice on one side and once on the other, from arguments
  const nick = (u: number) => (Math.abs(u - 0.5) < 0.04 || (s > 0 && Math.abs(u - 0.7) < 0.03) ? 0.34 : 0);
  const wide = (u: number, v: number) => (u < 0.3 ? 0.068 + 0.2 * u : 0.128 * (1 - (u - 0.3) / 0.7)) * (v < 0 ? 1.12 - nick(u) : 0.66) * EARS;
  const N = 18, M = 6, at = (i: number, j: number, back: number) => {
    const u = (i / N) * end, v = from + ((to - from) * j) / M, c = spine.getPoint(u), t = spine.getTangent(u), l = Math.hypot(t.x, t.y) || 1, w = wide(u, v);
    // the edges curl forward round a hollow
    return [(c.x - (t.y / l) * w * v) * s, c.y + (t.x / l) * w * v, c.z + w * (0.6 * Math.abs(v) - 0.25) + lift - back];
  };
  const out: number[] = [], quad = (a: number[], b: number[], c: number[], d: number[]) => { out.push(...(s > 0 ? [...a, ...b, ...c, ...a, ...c, ...d] : [...a, ...c, ...b, ...a, ...d, ...c])); };
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) { quad(at(i, j, 0), at(i + 1, j, 0), at(i + 1, j + 1, 0), at(i, j + 1, 0)); quad(at(i, j + 1, thick), at(i + 1, j + 1, thick), at(i + 1, j, thick), at(i, j, thick)); }
    quad(at(i, 0, thick), at(i + 1, 0, thick), at(i + 1, 0, 0), at(i, 0, 0)); quad(at(i, M, 0), at(i + 1, M, 0), at(i + 1, M, thick), at(i, M, thick));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); g.computeVertexNormals(); return g;
}

import { F } from './face-mock';
import { mask } from './face-cut';
/** Big quiet shapes; the small ones are kept for the face, the hands and the feet. */
function flesh(b: Bones) {
  const skin = stuff('4a6c38', 'skin', { under: '688648', amp: 0.12 }), knob = stuff('5f5a38', 'skin', { amp: 0.4 }), paw = stuff('6e4230', 'skin', { amp: 0.5 }), nail = stuff('2c1c18', 'horn', { amp: 0.4 }), snout = stuff(F().nhex, 'skin', { amp: 0.4 });
  const clay = new Clay(b.root, 0.024, 0.006), { hips, waist, chest, neck, head, jaw } = b;
  // drum-tight at the waist, opening into a wide flat back
  clay.body(hips, skin, [[0, -0.07, -0.01, 0.12, 0.1], [0, 0.0, -0.005, 0.145, 0.108], [0, 0.08, 0, 0.128, 0.094]], { k: 0.06 });
  clay.body(waist, skin, [[0, -0.05, 0, 0.126, 0.092], [0, 0.05, 0.002, 0.132, 0.096], [0, 0.13, 0, 0.158, 0.112]], { k: 0.06 });
  clay.body(chest, skin, [[0, -0.05, 0, 0.158, 0.112], [0, 0.05, -0.008, 0.216, 0.132], [0, 0.13, -0.014, 0.21, 0.12], [0, 0.19, -0.01, 0.1, 0.08]], { k: 0.06 });
  for (const s of [1, -1]) {
    clay.lump(chest, skin, [0.092 * s, 0.088, 0.098], [0.1, 0.064, 0.046], { k: 0.026, turn: [-0.15, 0.25 * s, 0.15 * s] }).lump(chest, skin, [0.16 * s, 0.035, -0.045], [0.07, 0.13, 0.085], { k: 0.05, turn: [0, 0, -0.3 * s] });
    clay.run(chest, skin, [[0.02 * s, 0.17, 0.075, 0.018], [0.1 * s, 0.185, 0.05, 0.022], [0.19 * s, 0.165, 0.0, 0.03]], { k: 0.03 });
  }
  for (const s of [1, -1]) for (const [y, w] of [[0.095, 0.05], [0.03, 0.047], [-0.035, 0.042]]) clay.lump(waist, skin, [0.05 * s, y, 0.088], [w, 0.031, 0.034], { k: 0.012 });
  clay.run(waist, knob, [[0, 0.13, 0.13, 0.006], [0, 0.0, 0.112, 0.007], [0, -0.06, 0.112, 0.005]], { cut: true, k: 0.025 });
  clay.run(neck, skin, [[0, -0.09, -0.03, 0.1], [0, 0.0, 0, 0.082], [0, 0.12, 0.03, 0.09]], { k: 0.06 });
  // a big sloping slab of forehead, widest at the temples, over a wedge of a face and a small chin
  clay.body(head, skin, [[0, 0.2, -0.17, 0.1, 0.1], [0, 0.205, -0.11, 0.158, 0.138], [0, 0.212, 0.0, 0.196, 0.15], [0, 0.212, 0.1, 0.188, 0.128], [0, 0.206, 0.17, 0.138, 0.085]], { k: 0.05 });
  clay.body(head, skin, [[0, 0.09, -0.06, 0.125, 0.1], [0, 0.09, 0.06, 0.168 * F().face, 0.1], [0, 0.085, 0.155, 0.126 * F().face, 0.078]], { k: 0.07 });
  const f = F();
  if (f.cut) mask(b, f.cut); else for (const { s, at: sit, look, top, low, brow } of b.eyes) { sit.position.x += f.eyeX * s; sit.position.y += f.eyeY; const EYE = 0.058 * f.r; sit.scale.set(f.wide, f.tall, 1);
    // cheekbones pushed up by the grin
    clay.lump(head, skin, [0.122 * s, 0.082 + f.cheekY, 0.142], [0.056 * f.cheek, 0.04 * f.cheek, 0.05 * f.cheek], { k: 0.035 });
    clay.lump(head, skin, [0.088 * s, 0.146, 0.222], [0.066 * f.r * f.sock, 0.05 * f.r * f.sock, 0.05 * f.sock], { cut: true, k: 0.02, turn: [0, 0.3 * s, 0.12 * s] });
    if (f.hollow) sit.ball([0, -0.002, 0.012], [0.062 * f.hollow, 0.046 * f.hollow, 0.045], mat(f.hollowHex)); look.ball([0, 0, f.out], EYE, mat(f.hex, f.kind)); if (f.pupil) look.ball([0, 0, EYE * 0.72], EYE * f.pr, mat(f.pupil));
    const lid = (up: number) => new THREE.SphereGeometry(EYE + 0.007, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, up, 1);
    if (!f.hollow) { top.put(lid(1), mat(f.lidHex)); low.put(lid(-1).toNonIndexed(), mat(f.lidHex)); } if (f.bag) sit.ball([0.004 * s, -EYE * 1.0, 0.012], [EYE * 1.15, 0.03 * f.bag, 0.04], mat(f.bagHex));
    if (f.ridge) clay.run(head, skin, [[0.012 * s, 0.188 + f.ridgeY - f.ridgeV, 0.215, f.ridge * 0.9], [0.085 * s, 0.2 + f.ridgeY, 0.215, f.ridge], [0.165 * s, 0.195 + f.ridgeY + f.ridgeV * 0.4, 0.13, f.ridge * 0.6]], { k: 0.025 });
    if (f.fold) { clay.run(head, skin, [[0.06 * s * f.foldW, 0.1, 0.235, f.fold], [0.115 * s * f.foldW, 0.06, 0.2, f.fold * 1.1], [0.125 * s * f.foldW, 0.01, 0.17, f.fold * 0.6]], { cut: true, k: 0.012 }); }
    if (f.browK > 0) brow.limb([[-0.062 * s, -0.02 + f.brow, 0.004], [-0.01 * s, 0.002 + f.brow * 0.5, 0.009], [0.07 * s, 0.028 - f.brow, -0.044]], [0.015 * f.browK, 0.021 * f.browK, 0.008 * f.browK], mat(f.browHex));
  }
  clay.body(jaw, skin, [[0, 0.03, 0.0, 0.128 * f.face, 0.06], [0, 0.008 + f.chinY * 0.4, 0.09, 0.116 * f.chinW, 0.056], [0, -0.012 + f.chinY, 0.168, 0.07 * f.chinW, 0.042]], { k: 0.05 }).lump(jaw, skin, [0, -0.04 + f.chinY, 0.18], [0.04, 0.03, 0.03], { k: 0.028 });
  // spots from the damp, and creases from thinking about money
  const spot = mat('4c5a34'); for (const [x, y, z, w] of [[-0.09, 0.335, 0.07, 0.02], [-0.045, 0.352, 0.03, 0.013], [-0.13, 0.3, 0.02, 0.016], [0.1, 0.338, 0.0, 0.017]]) head.ball([x, y, z], [w, 0.012, w], spot);
  // the smirk: one closed dark line, hooked up into one cheek. No teeth, by request: at sixty pixels they never read
  const grin = (u: number): [number, number] => [f.mx + u * f.sw, f.sy + f.curve * u * u + f.skew * u], face = (x: number, y: number) => { const a = new THREE.Vector3(x * 1.25, y, 0.5), c = new THREE.Vector3(x * 0.7, y, 0); b.root.updateMatrixWorld(true); return head.worldToLocal(new THREE.Vector3(...clay.meet(head.localToWorld(a).toArray(), head.localToWorld(c).toArray()))).toArray(); };
  const N = 40, M = 6, tall = (u: number) => (0.012 + 0.004 * (1 - u * u)) * f.st, spots = new Map<string, number[]>();
  const spot3 = (u: number, k: number) => { const id = `${u.toFixed(3)} ${k.toFixed(3)}`, [x, y] = grin(u); let p = spots.get(id); if (!p) spots.set(id, (p = face(x, y + tall(u) * (1 - 2 * k)))); return p; };
  const lips: number[] = [], lip = (i: number, m: number) => { const [x, y, z] = spot3((i / N) * 2 - 1, m / M), r = 1 + (F().hollow ? 0.014 : 0.036) / Math.hypot(x, z); return [x * r, y, z * r]; }, dark = new THREE.Color('#0c0406'), slit = new THREE.BufferGeometry();
  for (let i = 0; i < N; i++) for (let m = 0; m < M; m++) { const p = lip(i, m), q = lip(i, m + 1), r = lip(i + 1, m), w = lip(i + 1, m + 1); lips.push(...p, ...q, ...r, ...r, ...q, ...w); }
  // turned away from the light whatever way he holds his head, so it stays dark
  slit.setAttribute('position', new THREE.Float32BufferAttribute(lips, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(lips.map((_, i) => [0, -0.6, -0.8][i % 3]), 3)).setAttribute('color', new THREE.Float32BufferAttribute(lips.map((_, i) => dark.toArray()[i % 3]), 3)); if (!f.cut) b.mouth.put(slit, mat('0c0406', 10));
  // the nose goes on after the mouth, or the mouth would be drawn over it
  if (!f.cut) clay.run(head, snout, [[0, 0.165, 0.2, 0.018 * f.nr], [0, 0.128 - f.nd * 0.3, 0.2 + 0.042 * f.nl, 0.026 * f.nr], [0, 0.1 - f.nd * 0.7, 0.2 + 0.08 * f.nl, 0.029 * f.nr * f.bulb], [0, 0.085 - f.nd + f.tip, 0.2 + 0.1 * f.nl, 0.013 * f.nr * f.bulb]], { k: 0.02 });
  if (!f.cut) for (const s of [1, -1]) clay.run(head, snout, [[0.012 * s, 0.106 + f.wing * 0.4 - f.nd * 0.5, 0.2 + 0.058 * f.nl, 0.021 * f.nw], [0.046 * s * f.nw, 0.092 + f.wing * 0.7 - f.nd * 0.5, 0.2 + 0.03 * f.nl, 0.019 * f.nw], [0.064 * s * f.nw, 0.09 + f.wing - f.nd * 0.3, 0.205, 0.008 * f.nw]], { k: 0.014 });
  for (const s of [1, -1]) { const e = s > 0 ? b.earL : b.earR; const cut = (g: ReturnType<typeof leaf>) => g.scale(0.88, 0.88, 0.88); e.put(cut(leaf(s, -1, 1, 1, 0.05, 0)), mat('74804e')).put(cut(leaf(s, -0.72, 0.62, 0.86, 0.004, 0.011)), mat('a8452e')); if (s > 0) for (const [x, y] of [[0.09, -0.075], [0.135, -0.075]]) e.ball([x, y, 0.02], [0.018, 0.024, 0.016], mat('d8a848', 4)); clay.lump(head, skin, [0.17 * s, 0.17, -0.02], [0.05, 0.062, 0.05], { k: 0.04 }); }
  for (const a of [b.L, b.R]) {
    const s = a.s;
    clay.lump(a.collar, skin, [0.216 * s, -0.004, -0.002], [0.088, 0.09, 0.09], { k: 0.026 }).run(a.collar, skin, [[0, 0.02, -0.03, 0.05], [0.15 * s, 0.01, -0.01, 0.055]], { k: 0.05 });
    clay.run(a.up, skin, [[0, 0, 0, 0.074], [0, -UA * 0.28, 0.004, 0.07], [0, -UA * 0.56, 0.008, 0.062], [0, -UA, 0, 0.044]], { k: 0.04 }).lump(a.up, skin, [0, -UA * 0.47, 0.026], [0.054, 0.07, 0.054], { k: 0.014 });
    clay.lump(a.fore, knob, [0, 0.004, -0.018], [0.04, 0.042, 0.038], { k: 0.03 }).run(a.fore, skin, [[0, 0, 0, 0.04], [0, -FA * 0.26, 0.003, 0.07], [0, -FA * 0.66, 0.002, 0.05], [0, -FA, 0, 0.038]], { k: 0.035 });
    // hands made for other people's property
    clay.body(a.hand, paw, [[0, 0.02, 0, 0.035, 0.032], [0, -0.04, 0.002, 0.056, 0.034], [0, -0.09, 0.006, 0.062, 0.03]], { k: 0.03, bend: 0.03 });
    for (const [i, x] of [-0.045, 0, 0.045].entries()) { const l = [0.125, 0.145, 0.12][i]; clay.run(a.fingers, paw, [[x, 0.01, 0, 0.024], [x * 1.25, -0.065, 0.018, 0.022]], { k: 0.012, bend: 0.016 }).run(a.tips, paw, [[x * 1.25, 0, 0, 0.022], [x * 1.3, 0.065 - l, -0.008, 0.018]], { k: 0.012, bend: 0.016 }).run(a.tips, nail, [[x * 1.3, 0.065 - l, -0.008, 0.015], [x * 1.35, 0.03 - l, -0.002, 0.011], [x * 1.35, -0.005 - l, 0.016, 0.005]], { k: 0.008, bend: 0.016 }); }
    clay.run(a.thumb, paw, [[0, 0, 0, 0.027], [0.035 * s, -0.045, 0.02, 0.023], [0.04 * s, -0.085, 0.04, 0.017]], { k: 0.02, bend: 0.016 }).run(a.thumb, nail, [[0.04 * s, -0.085, 0.04, 0.014], [0.036 * s, -0.13, 0.06, 0.005]], { k: 0.008, bend: 0.016 });
    // thighs that can jump, long bare shins, and feet you could hear coming if he let you
    clay.run(a.thigh, skin, [[0, 0.02, -0.01, 0.098], [0.014 * s, -TH * 0.35, 0.008, 0.104], [0.004 * s, -TH * 0.72, 0.012, 0.078], [0, -TH, 0, 0.056]], { k: 0.05 });
    clay.lump(a.shin, knob, [0, 0.004, 0.022], [0.046, 0.052, 0.042], { k: 0.03 }).run(a.shin, skin, [[0, 0, 0, 0.05], [0.004 * s, -SH * 0.28, -0.024, 0.068], [0, -SH * 0.65, -0.008, 0.038], [0, -SH, 0, 0.034]], { k: 0.035 });
    clay.run(a.foot, paw, [[0, 0.0, -0.045, 0.04], [0, -0.012, 0.03, 0.05], [0, -0.034, 0.12, 0.042]], { k: 0.03, flat: [[1, 0, 0], 1.3] });
    for (const x of [-0.055, 0, 0.055]) clay.run(a.toes, paw, [[x * 0.7, 0.012, -0.02, 0.03], [x * 1.15, 0.008, 0.05, 0.028], [x * 1.4, -0.006, 0.105, 0.022]], { k: 0.014 }).run(a.toes, nail, [[x * 1.4, -0.004, 0.105, 0.018], [x * 1.5, -0.004, 0.145, 0.013], [x * 1.55, -0.02, 0.18, 0.005]], { k: 0.008 });
  }
}

/** The tools of his trades. They live in the sack and come out for one job each, sized to be told apart at sprite size. */
function tools(b: Bones, blade: Joint): Omit<Kit, 'bulk' | 'edge' | 'whet'> {
  const { slots } = b, U = 1 / SIZE, iron = mat('5c6068', 4), brass = mat('c8923c', 4), wood = mat('6a4a30', 9), rag = mat('9a8c6c', 3), ivory = mat('e8dcc0');
  const left = (at: [number, number, number], size = 1) => { const j = b.L.hand.joint(at); j.scale.setScalar(size * U); return j; }, right = (size = 1) => { const j = slots.gripR.joint([0, 0, 0]); j.scale.setScalar(size * U); return j; };
  const flask = bottle(left([0, -0.12, 0.08], 1.15)), jaws = left([0, -0.24, 0.1], 0.95); trap(jaws);
  const pot = jar(left([0, -0.26, 0.08], 0.95)), bonce = skull(left([0, -0.2, 0.08], 0.95));
  const stone = whet(b.root.joint([0, 0, 0]), STONE);
  const lamp = light(left([0, -0.12, 0.05])), lid = cover(left([0, -0.08, 0.06], 1.3));
  const rod = slots.gripR.joint([0, 0, 0]).limb([[0, -0.01, -0.24], [0, 0.02, 0.3], [0, 0.03, 0.56], [0, -0.005, 0.84], [0, -0.07, 1.04]], [0.028, 0.024, 0.017, 0.011, 0.007], wood).limb([[0, -0.005, -0.12], [0, 0.003, 0.04]], [0.035, 0.033], rag);
  // a cotton reel, a bent nail to turn it with, and three rings for the line, none of them round
  rod.bar([0.018, 0.012, 0.13], [0.062, 0.012, 0.13], 0.028, 0.028, rag, 1, 8).bar([0.012, 0.012, 0.13], [0.022, 0.012, 0.13], 0.046, 0.046, brass, 1, 9).bar([0.058, 0.012, 0.13], [0.068, 0.012, 0.13], 0.046, 0.046, brass, 1, 9).limb([[0.066, 0.012, 0.13], [0.078, -0.022, 0.13], [0.092, -0.024, 0.13]], [0.008, 0.008, 0.013], iron);
  for (const [y, z] of [[0.012, 0.4], [0.008, 0.66], [-0.04, 0.88]]) rod.limb([[0, y, z - 0.02], [0, y - 0.045, z], [0, y, z + 0.02]], [0.006, 0.007, 0.006], brass);
  // the fishing line looks for this by name
  rod.joint([0, -0.07, 1.04]).name = 'tip';
  const pick = mattock(right()), hammer = sledge(right());
  const needle = right(1.05).bar([0, 0, -0.08], [0, 0, 0.36], 0.024, 0.008, ivory);
  const tongs = b.L.hand.joint([0, -0.12, 0.03]); for (const x of [-1, 1]) tongs.limb([[0.035 * x, 0, -0.16], [0.022 * x, 0, 0.1], [-0.02 * x, 0, 0.26], [-0.012 * x, 0, 0.44]], [0.014, 0.014, 0.016, 0.012], iron);
  const scrap = b.L.hand.joint([0, -0.13, 0.06]); scrap.scale.setScalar(U); patch(scrap);
  const thread = b.root.joint([0, 0, 0]).bar([0, 0, 0], [0, 0, 1], 0.015, 0.015, mat('d8504a'));
  const bellows = b.root.joint([0, 0.6, 0.86]); bellows.scale.setScalar(1.05 * U); const { puff, boards } = pair(bellows);
  return { blade, lid, lamp, hung: b.lamp, flask, jaws, pot, bonce, stone, rod, pick, hammer, tongs, needle, scrap, thread, bellows, puff, boards };
}

/** How far down the working side of a weapon reaches, all along it, so the whetstone runs over it and never through it. */
function edge(blade: Joint) {
  const low = new Array<number>(EDGE).fill(0), a = new THREE.Vector3(), c = new THREE.Vector3();
  for (const g of shapes(blade)) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); c.fromBufferAttribute(p, i % 3 === 2 ? i - 2 : i + 1); const S = Math.ceil(Math.abs(c.z - a.z) / 0.012) || 1; for (let k = 0; k <= S; k++) { const z = a.z + ((c.z - a.z) * k) / S, n = Math.round(z / 0.02); if (n >= 0 && n < EDGE) low[n] = Math.min(low[n], a.y + ((c.y - a.y) * k) / S); } } }
  return low;
}

/** What he sets out with: a rag, more sack than goblin, a lamp and a cleaver. */
const FIRST: Required<Outfit> = { weapon: 'cleaver', bag: 'sack', clothes: 'rag', hat: 'none' };

/** bare: nothing on him at all, for looking at. */
export function goblin(wearing: Outfit | 'bare' = {}): Model & { bones: Bones; kit: Kit } {
  const b = skeleton(), blade = b.slots.gripR.joint([0, 0, 0]); let bulk: Bar[] = [];
  flesh(b); (b.root.userData.clay as Clay).build(hide, 'goblin'); b.root.userData.clay = undefined;
  // black lines between his parts, but none inside his face
  b.root.userData.ink = { wide: 0.012, not: new Set([b.mouth, ...b.eyes.flatMap((e) => [e.look, e.top, e.low])]) } satisfies Ink;
  const arms = wearing === 'bare' ? null : rack(blade); let first: WeaponId = 'cleaver';
  if (wearing !== 'bare') { const g = { ...FIRST, ...wearing }; first = g.weapon; CLOTHES[g.clothes](b); HATS[g.hat](b); bulk = [...BAGS[g.bag](b), ...arms!.bars]; }
  const edges = new Map(arms?.all.map(({ id, on }) => [id as string, edge(on)])), kit: Kit = { ...tools(b, blade), bulk, edge: edge(blade), whet: WHET.cleaver };
  const hold = (id: string) => { arms?.hold(id); kit.edge = edges.get(id) ?? kit.edge; kit.whet = WHET[id as WeaponId] ?? kit.whet; }; hold(first); b.root.scale.setScalar(SIZE);
  return { root: b.root, w: 3.3, h: 2.95, foe: true, hold, bones: b, kit, pose: poser(b, kit) };
}
