import type { FoeId } from '../sim/data';
import { Joint, mat, type Mat, type Model, type Pose } from './rig';

/* Every beast faces +z. Shapes overlap freely: at this size the pixels weld them together. */

const bone = mat('e8dcb4', 2), black = mat('0c080e'), iron = mat('5c6478', 4), glow = mat('ffb840', 5), wood = mat('5a3826', 3);
type V = [number, number, number];

/** Four swinging legs with claws or hooves. */
function legs(root: Joint, x: number, y: number, zs: [number, number], r: number, m: Mat, foot: Mat, claws = 3) {
  return [[1, 0], [-1, 0], [1, 1], [-1, 1]].map(([s, b]) => {
    const j = root.joint([x * s, y, zs[b]]), bend = b ? -0.09 : 0.07;
    j.limb([[0, 0, 0], [0.03 * s, -y * 0.45, bend], [0.03 * s, -y * 0.86, -bend * 0.3]], [r, r * 0.74, r * 0.62], m);
    j.ball([0.03 * s, -y * 0.92, 0.04], [r * 0.85, y * 0.09 + 0.02, r * 1.1], foot);
    for (let i = 0; i < claws; i++) j.bar([0.03 * s + (i - 1) * r * 0.5, -y * 0.92, r * 0.8], [0.03 * s + (i - 1) * r * 0.62, -y * 0.99, r * 1.55], r * 0.24, 0.004, bone);
    return j;
  });
}
const trot = (l: Joint[], p: Pose, amp = 0.5) => l.forEach((j, i) => j.bend(Math.sin(p.walk + (i === 0 || i === 3 ? 0 : Math.PI)) * amp * (p.anim === 'walk' ? 1 : 0)));
const eyes = (h: Joint, x: number, y: number, z: number, r: number, m: Mat, slit = true) => { for (const s of [1, -1]) { h.ball([x * s, y, z], [r * 1.05, r * 0.85, r * 0.8], m); if (slit) h.ball([x * s * 1.02, y, z + r * 0.72], [r * 0.22, r * 0.75, r * 0.3], black); } };

/** Cutpurse: small, quick, and wearing somebody else's satchel. */
function rat(): Model {
  const fur = mat('54443c', 1), dark = mat('34282a', 1), pink = mat('a06a58'), bald = mat('8c5c50'), strap = mat('6c4a2c', 3), bag = mat('7c3426', 3), paper = mat('d8c898', 3), eye = mat('ff9038', 5), gold = mat('d8a03c', 4);
  const root = new Joint(), body = root.joint([0, 0.5, 0]);
  body.ball([0, 0.06, -0.24], [0.34, 0.36, 0.42], fur).ball([0, 0.02, 0.16], [0.26, 0.27, 0.32], fur).ball([0, 0.26, -0.18], [0.24, 0.2, 0.34], dark);
  for (let i = 0; i < 14; i++) { const z = 0.34 - i * 0.07, x = Math.sin(i * 5.1) * 0.14; body.bar([x, 0.3 - Math.abs(z) * 0.1, z], [x * 1.7, 0.46 - Math.abs(z) * 0.1, z - 0.14], 0.05, 0.003, i % 3 ? dark : fur); }
  const tail = body.joint([0, 0, -0.6]), tip = tail.joint([0, -0.1, -0.42]);
  tail.limb([[0, 0, 0.06], [0.03, -0.12, -0.2], [0, -0.1, -0.42]], [0.085, 0.062, 0.05], bald); tip.limb([[0, 0, 0], [0.12, 0.1, -0.22], [0.02, 0.3, -0.34]], [0.05, 0.035, 0.006], bald);
  // satchel, ledger pages, a wax seal
  body.limb([[0.26, 0.2, -0.02], [0, 0.36, 0.06], [-0.27, 0.16, 0.1]], [0.04, 0.045, 0.04], strap).box([0.36, 0.06, -0.12], [0.14, 0.3, 0.38], bag, [0, 0, -0.12]).box([0.43, 0.14, -0.12], [0.05, 0.16, 0.4], strap, [0, 0, -0.12]).ball([0.465, 0.06, -0.12], 0.045, gold);
  for (const [y, z, a] of [[0.27, -0.2, 0.2], [0.3, -0.08, -0.15], [0.26, 0.02, 0.3]]) body.box([0.36, y, z], [0.03, 0.18, 0.12], paper, [a, 0, -0.1]);
  const head = body.joint([0, 0.1, 0.42], [0.12, 0, 0]);
  head.ball([0, 0.02, 0.04], [0.21, 0.2, 0.23], fur).bar([0, -0.01, 0.12], [0, -0.06, 0.46], 0.16, 0.055, fur).ball([0, -0.05, 0.47], [0.05, 0.045, 0.045], pink).ball([0, -0.13, 0.26], [0.075, 0.04, 0.14], dark);
  for (const s of [1, -1]) {
    head.bar([0.025 * s, -0.11, 0.4], [0.03 * s, -0.24, 0.42], 0.03, 0.016, bone); head.ball([0.17 * s, 0.2, -0.06], [0.13, 0.14, 0.035], bald, [0, 0.4 * s, 0]).ball([0.175 * s, 0.2, -0.035], [0.085, 0.1, 0.03], pink, [0, 0.4 * s, 0]);
    for (const k of [0, 1]) head.bar([0.05 * s, -0.06, 0.4], [0.27 * s, -0.02 - k * 0.09, 0.38], 0.009, 0.004, paper); head.ball([0.115 * s, 0.11, 0.19], [0.06, 0.03, 0.05], dark);
  }
  eyes(head, 0.115, 0.065, 0.2, 0.046, eye, false);
  const l = legs(root, 0.17, 0.32, [0.24, -0.34], 0.085, fur, pink);
  return { root, w: 2.7, h: 1.9, pose(p) {
    trot(l, p, 0.75); const br = Math.sin(p.t * 5), a = Math.sin(p.attack * Math.PI);
    body.shift(0, br * 0.008 + (p.anim === 'walk' ? Math.abs(Math.sin(p.walk)) * 0.04 : 0), a * 0.18).bend(-a * 0.3 - p.windup * 0.15, 0, p.stun * Math.sin(p.t * 8) * 0.12);
    head.bend(Math.sin(p.t * 9) * 0.04 + a * 0.45 + p.stun * 0.4, Math.sin(p.t * 1.3) * 0.25 * (1 - a), 0); tail.bend(0, Math.sin(p.t * 1.8) * 0.4, 0); tip.bend(0, Math.sin(p.t * 1.8 - 1) * 0.6, 0);
  } };
}

/** Spindle: a spider that took the plot and kept the stone. */
function spider(): Model {
  const shell = mat('4a3238', 2), dark = mat('2c1e28', 1), joint = mat('b0602c', 2), stone = mat('6c7074', 2, 0.3), cut = mat('2c2c34', 2), eye = mat('ff4c30', 5), wax = mat('d8c49a'), moss = mat('5c6830', 1);
  const root = new Joint(), body = root.joint([0, 0.56, 0]), rear = body.joint([0, 0.08, -0.26], [0.18, 0, 0]);
  body.ball([0, 0, 0.12], [0.26, 0.2, 0.28], shell); rear.ball([0, 0.08, -0.28], [0.42, 0.37, 0.46], dark);
  for (let i = 0; i < 16; i++) { const q = i * 2.4, u = 0.25 + ((i * 0.618) % 1) * 0.6, r = Math.sqrt(1 - u * u); rear.bar([Math.cos(q) * r * 0.36, 0.08 + u * 0.3, -0.28 + Math.sin(q) * r * 0.4], [Math.cos(q) * r * 0.5, 0.14 + u * 0.42, -0.34 + Math.sin(q) * r * 0.54], 0.035, 0.002, shell); }
  // somebody's headstone, leaning, with the candles still lit
  const grave = rear.joint([0, 0.36, -0.26], [-0.28, 0, 0.1]);
  grave.box([0, 0.28, 0], [0.48, 0.62, 0.15], stone).ball([0, 0.58, 0], [0.24, 0.22, 0.075], stone).ball([0, 0, 0], [0.4, 0.12, 0.26], moss);
  for (const z of [0.08, -0.08]) grave.box([0, 0.48, z], [0.05, 0.24, 0.02], cut).box([0, 0.52, z], [0.17, 0.05, 0.02], cut).box([0, 0.2, z], [0.28, 0.035, 0.02], cut).box([0, 0.12, z], [0.2, 0.035, 0.02], cut);
  for (const [x, z, h] of [[0.31, 0.06, 0.2], [-0.3, 0.1, 0.14], [0.24, -0.16, 0.12]]) grave.bar([x, 0, z], [x, h, z], 0.05, 0.042, wax).bar([x, h, z], [x, h + 0.11, z], 0.035, 0.003, glow);
  const head = body.joint([0, -0.01, 0.36]);
  head.ball([0, 0.03, 0.02], [0.2, 0.17, 0.16], shell);
  for (const [x, y, r] of [[0.06, 0.1, 0.042], [-0.06, 0.1, 0.042], [0.14, 0.08, 0.032], [-0.14, 0.08, 0.032], [0.04, 0.17, 0.024], [-0.04, 0.17, 0.024]]) head.ball([x, y, 0.15 - Math.abs(x) * 0.3], r, eye);
  const jaws = [1, -1].map((s) => { const j = head.joint([0.07 * s, -0.06, 0.12]); j.ball([0, -0.02, 0.03], [0.065, 0.09, 0.07], joint).limb([[0, -0.08, 0.06], [0.02 * s, -0.2, 0.1], [-0.03 * s, -0.29, 0.06]], [0.04, 0.03, 0.003], bone); return j; });
  const l: Joint[] = [];
  for (const s of [1, -1]) [0.95, 0.35, -0.3, -0.95].forEach((q, i) => {
    const j = body.joint([0.17 * s, 0.02, 0.14 - i * 0.08]), x = Math.cos(q) * s, z = Math.sin(q), k = i === 0 || i === 3 ? 1.12 : 1;
    j.limb([[0, 0, 0], [x * 0.44 * k, 0.36, z * 0.44 * k], [x * 0.76 * k, -0.06, z * 0.76 * k], [x * 0.9 * k, -0.56, z * 0.9 * k]], [0.075, 0.07, 0.055, 0.008], shell).ball([x * 0.44 * k, 0.37, z * 0.44 * k], 0.09, joint).ball([x * 0.76 * k, -0.06, z * 0.76 * k], 0.07, joint); l.push(j);
  });
  return { root, w: 2.9, h: 2.2, pose(p) {
    const br = Math.sin(p.t * 2.2), a = Math.sin(p.attack * Math.PI), on = p.anim === 'walk' ? 1 : 0;
    body.shift(0, br * 0.02 - p.windup * 0.1 + a * 0.16, a * 0.2 - p.windup * 0.14).bend(-a * 0.3 + p.windup * 0.12, 0, p.stun * Math.sin(p.t * 9) * 0.14); rear.bend(br * 0.03 + p.windup * 0.25);
    l.forEach((j, i) => { const s = i < 4 ? 1 : -1, f = i % 4 === 0; j.bend(f ? -a * 0.9 - p.windup * (0.8 + Math.sin(p.t * 18) * 0.12) : 0, Math.sin(p.walk + i * 2.2) * 0.35 * on, s * (Math.max(0, Math.cos(p.walk + i * 2.2)) * 0.25 * on + Math.sin(p.t * 1.7 + i * 1.9) * 0.025)); });
    jaws.forEach((j, i) => j.bend(-a * 0.5, 0, (i ? -1 : 1) * (Math.max(0, Math.sin(p.t * 6)) * 0.15 + p.windup * 0.4))); head.bend(p.stun * 0.4, Math.sin(p.t * 1.2) * 0.15, 0);
  } };
}

/** Cemetery Tortoise: the plots are on its back, and it moves when it likes. */
function cairn(): Model {
  const hide = mat('585848', 2, 0.05), stone = mat('565a50', 2, 0.32), slab = mat('767a80', 2, 0.16), belly = mat('8a7e5c', 2), rune = mat('58e8d8', 5);
  const root = new Joint(), body = root.joint([0, 0.52, 0]);
  body.ball([0, 0, 0], [0.52, 0.2, 0.62], belly).ball([0, 0.13, -0.02], [0.6, 0.36, 0.68], stone);
  for (let i = 0; i < 11; i++) { const q = (i / 11) * 6.283; body.ball([Math.sin(q) * 0.55, 0.07, Math.cos(q) * 0.62], [0.17, 0.12, 0.17], stone, [0, q, 0]); }
  const plot = (x: number, z: number, h: number, w: number, lean: number, back: number) => { const g = body.joint([x, 0.36, z], [back, x * 0.6, lean]); g.box([0, h / 2, 0], [w, h, 0.12], slab).ball([0, h, 0], [w / 2, w * 0.42, 0.06], slab).box([0, h * 0.75, 0.07], [0.04, 0.2, 0.02], rune).box([0, h * 0.8, 0.07], [0.13, 0.04, 0.02], rune).box([0, h * 0.75, -0.07], [0.04, 0.2, 0.02], black).box([0, h * 0.8, -0.07], [0.13, 0.04, 0.02], black); };
  plot(0.3, 0.14, 0.46, 0.3, -0.24, 0.1); plot(-0.32, 0.12, 0.54, 0.3, 0.2, -0.1); plot(0.32, -0.36, 0.4, 0.28, -0.32, -0.2); plot(-0.3, -0.4, 0.38, 0.28, 0.3, -0.25);
  // the family vault gets the good view
  body.box([0, 0.72, -0.12], [0.44, 0.6, 0.46], slab, [0, 0, 0.05]).box([0, 1.05, -0.12], [0.56, 0.07, 0.6], stone, [0, 0, 0.05]).box([-0.13, 1.17, -0.12], [0.36, 0.06, 0.58], slab, [0, 0, 0.75]).box([0.1, 1.18, -0.12], [0.36, 0.06, 0.58], slab, [0, 0, -0.65]).box([0, 0.68, 0.115], [0.2, 0.38, 0.03], black).ball([0, 0.87, 0.11], [0.1, 0.1, 0.02], black).box([0, 0.68, 0.125], [0.05, 0.3, 0.02], rune);
  body.bar([-0.02, 1.25, 0.1], [-0.03, 1.5, 0.1], 0.03, 0.03, slab).bar([-0.12, 1.42, 0.1], [0.07, 1.42, 0.1], 0.03, 0.03, slab);
  const neck = body.joint([0, 0.02, 0.55], [-0.2, 0, 0]);
  neck.limb([[0, 0, -0.1], [0, 0.03, 0.16], [0, 0.14, 0.34]], [0.19, 0.155, 0.15], hide);
  const head = neck.joint([0, 0.16, 0.38], [0.2, 0, 0]);
  head.ball([0, 0.02, 0.05], [0.18, 0.16, 0.22], hide).bar([0, 0, 0.18], [0, -0.06, 0.4], 0.13, 0.05, belly, 1).bar([0, -0.05, 0.36], [0, -0.17, 0.38], 0.055, 0.004, bone).ball([0, -0.1, 0.12], [0.13, 0.05, 0.17], belly);
  for (const s of [1, -1]) head.bar([0.06 * s, 0.14, 0.2], [0.2 * s, 0.13, 0.06], 0.05, 0.06, stone).bar([0.13 * s, 0.13, -0.05], [0.22 * s, 0.24, -0.16], 0.05, 0.005, stone);
  eyes(head, 0.13, 0.06, 0.18, 0.045, rune, false);
  const l = legs(root, 0.4, 0.42, [0.36, -0.38], 0.17, hide, hide);
  return { root, w: 3, h: 2.7, pose(p) {
    trot(l, p, 0.3); const br = Math.sin(p.t * 1.7), a = Math.sin(p.attack * Math.PI);
    body.shift(0, br * 0.014 + p.windup * 0.05, 0).bend(-p.windup * 0.26 + a * 0.2, 0, p.stun * Math.sin(p.t * 7) * 0.08); neck.bend(-a * 0.2 + p.windup * 0.2, Math.sin(p.t * 0.6) * 0.25 * (1 - p.windup), 0).shift(0, 0, a * 0.24 - p.windup * 0.16 - p.stun * 0.1); head.bend(br * 0.06 + p.stun * 0.4);
    if (p.windup) for (const j of [l[0], l[1]]) j.bend(-0.55);
  } };
}

/** Lantern Wisp: it knows the way. It does not say to where. */
function wisp(): Model {
  const cloak = mat('26383e', 3), pale = mat('3c5c5c', 3), claw = mat('78c8b0', 5), flame = mat('ffb040', 5), hot = mat('fff0a8', 5);
  const root = new Joint(), body = root.joint([0, 1.08, 0]);
  body.bar([0, 0.4, -0.03], [0, 0.62, -0.05], 0.29, 0.07, iron, 1, 8).bar([0, 0.6, -0.05], [0, 0.72, -0.05], 0.05, 0.04, iron).bar([0, 0.37, -0.03], [0, 0.41, -0.03], 0.32, 0.32, iron, 1, 8).bar([0, -0.27, 0], [0, -0.2, 0], 0.33, 0.33, iron, 1, 8);
  for (let i = 0; i < 6; i++) { const q = i * 1.047 + 0.5236; body.bar([Math.sin(q) * 0.3, -0.24, Math.cos(q) * 0.3], [Math.sin(q) * 0.3, 0.38, Math.cos(q) * 0.3 - 0.03], 0.017, 0.017, iron); }
  for (let i = 0; i < 4; i++) { const q = i * 1.57 + 0.78; body.bar([Math.sin(q) * 0.27, 0.42, Math.cos(q) * 0.27 - 0.03], [Math.sin(q) * 0.42, 0.55, Math.cos(q) * 0.42 - 0.03], 0.05, 0.004, iron); }
  const skull = body.joint([0, 0, 0]);
  const old = mat('b8a47c', 2);
  skull.ball([0, 0.06, 0], [0.165, 0.165, 0.185], old).ball([0, -0.06, 0.07], [0.1, 0.08, 0.1], old).ball([0, 0.01, 0.16], [0.02, 0.035, 0.03], black);
  for (const s of [1, -1]) skull.ball([0.066 * s, 0.045, 0.145], [0.05, 0.052, 0.05], black).ball([0.066 * s, 0.045, 0.18], 0.02, hot).ball([0.1 * s, -0.02, 0.1], [0.04, 0.03, 0.06], old);
  for (let i = -2; i <= 2; i++) skull.box([i * 0.028, -0.105, 0.155 - Math.abs(i) * 0.012], [0.02, 0.035, 0.02], bone).box([i * 0.027, -0.16, 0.14 - Math.abs(i) * 0.012], [0.02, 0.03, 0.02], bone);
  skull.ball([0, -0.185, 0.07], [0.08, 0.03, 0.09], old).bar([0, -0.2, -0.04], [0, -0.3, -0.03], 0.045, 0.05, old);
  // the candle was there first
  for (const [x, z, h] of [[0.02, -0.02, 0.1], [-0.07, -0.05, 0.05], [0.09, -0.06, 0.06]]) skull.bar([x, 0.2, z], [x, 0.22 + h, z], 0.035, 0.028, mat('d8c49a')).bar([x, 0.22 + h, z], [x, 0.32 + h, z], 0.032, 0.002, flame);
  const tails: Joint[] = [];
  body.ball([0, -0.33, 0], [0.31, 0.16, 0.27], cloak);
  for (let i = 0; i < 9; i++) { const q = i * 0.698, j = body.joint([Math.sin(q) * 0.2, -0.32, Math.cos(q) * 0.18]), l = 0.42 + 0.16 * ((i * 4) % 3); j.limb([[0, 0, 0], [Math.sin(q) * 0.1, -l * 0.55, Math.cos(q) * 0.08], [Math.sin(q) * 0.02, -l, Math.cos(q) * 0.02 - 0.08]], [0.14, 0.1, 0.004], i % 2 ? cloak : pale, 0.5); tails.push(j); }
  const chain = mat('8a6c34', 4); for (let i = 0; i < 9; i++) { const q = (i - 4) * 0.36; body.ball([Math.sin(q) * 0.3, -0.34 - Math.cos(q) * 0.12, 0.1 + Math.cos(q) * 0.2], [0.035, 0.045, 0.03], chain); } body.ball([0, -0.52, 0.3], [0.075, 0.085, 0.03], chain);
  const arms = [1, -1].map((s) => { const j = body.joint([0.26 * s, -0.3, 0.06]); j.limb([[0, 0, 0], [0.25 * s, -0.1, 0.06], [0.33 * s, 0.05, 0.3]], [0.075, 0.05, 0.05], cloak); for (const t of [-1, 0, 1]) j.limb([[0.33 * s, 0.05, 0.3], [(0.33 + t * 0.08) * s, 0.12, 0.43], [(0.32 + t * 0.09) * s, 0.02, 0.54]], [0.035, 0.026, 0.003], claw); return j; });
  return { root, w: 2.2, h: 2.4, pose(p) {
    const a = Math.sin(p.attack * Math.PI), f = Math.sin(p.t * 2.4);
    body.shift(0, f * 0.07, a * 0.1).bend(0.08 + a * 0.35 - p.windup * 0.2, 0, Math.sin(p.t * 1.7) * 0.08 + p.stun * Math.sin(p.t * 9) * 0.2); skull.bend(p.windup * -0.3, Math.sin(p.t * 0.8) * 0.3, 0);
    tails.forEach((j, i) => j.bend(Math.sin(p.t * 3 + i) * 0.2 - 0.12, 0, Math.sin(p.t * 2.3 + i * 1.7) * 0.18)); arms.forEach((j, i) => j.bend(-a * 1.1 - p.windup * 0.8 + Math.sin(p.t * 2 + i) * 0.12, (i ? -1 : 1) * -a * 0.4, 0));
  } };
}

/** Gibbet crow: man-sized, rope and all. */
function crow(): Model {
  const plume = mat('2e2c48', 1), sheen = mat('48588c', 1), ruff = mat('a8a094', 1), beak = mat('b89848', 2), leg = mat('8c7040', 2), red = mat('ff4838', 5), rope = mat('b08c54', 3);
  const root = new Joint(), body = root.joint([0, 0.78, 0], [0.32, 0, 0]);
  body.ball([0, 0, -0.04], [0.33, 0.31, 0.46], plume).ball([0, 0.1, 0.18], [0.3, 0.3, 0.3], plume);
  for (let i = 0; i < 16; i++) { const q = i * 0.393; body.bar([Math.sin(q) * 0.15, 0.26 + Math.cos(q) * 0.13, 0.3], [Math.sin(q) * 0.5, 0.2 + Math.cos(q) * 0.42, 0.16 - (i % 2) * 0.1], 0.1, 0.004, i % 3 ? ruff : plume, 0.5); }
  for (let i = -2; i <= 2; i++) body.bar([i * 0.05, 0, -0.38], [i * 0.17, -0.06 - Math.abs(i) * 0.02, -0.95 + Math.abs(i) * 0.08], 0.09, 0.03, i % 2 ? sheen : plume, 0.3);
  const head = body.joint([0, 0.32, 0.36], [-0.32, 0, 0]);
  head.bar([0, -0.1, -0.12], [0, 0.12, 0.02], 0.13, 0.13, mat('8c6860')).ball([0, 0.18, 0.06], [0.185, 0.18, 0.2], plume);
  head.limb([[0, 0.17, 0.2], [0, 0.15, 0.46], [0, 0.0, 0.62]], [0.105, 0.075, 0.004], beak).limb([[0, 0.08, 0.2], [0, 0.04, 0.44]], [0.06, 0.01], beak);
  for (let i = 0; i < 4; i++) head.bar([(i - 1.5) * 0.05, 0.3, 0.02], [(i - 1.5) * 0.12, 0.46 - (i % 2) * 0.05, -0.2], 0.05, 0.003, i % 2 ? sheen : plume, 0.5);
  eyes(head, 0.14, 0.22, 0.16, 0.062, red, false);
  for (let i = 0; i < 9; i++) { const q = i * 0.698; head.ball([Math.sin(q) * 0.15, -0.03 + Math.cos(q) * 0.03, -0.04 + Math.cos(q) * 0.14], [0.05, 0.04, 0.05], rope); }
  head.limb([[0.08, -0.05, 0.1], [0.12, -0.28, 0.16], [0.09, -0.5, 0.12]], [0.032, 0.03, 0.03], rope).ball([0.09, -0.5, 0.12], 0.05, rope);
  const wings = [1, -1].map((s) => {
    const j = body.joint([0.27 * s, 0.17, 0.1]);
    j.limb([[0, 0, 0], [0.34 * s, 0.13, -0.02], [0.68 * s, 0.06, -0.14]], [0.1, 0.075, 0.04], plume);
    for (let i = 0; i < 8; i++) { const k = i / 7; j.bar([(0.06 + k * 0.6) * s, 0.09 + Math.sin(k * 3) * 0.05, -0.06], [(0.1 + k * 1.0) * s, -0.06 - k * 0.02, -0.72 + k * 0.42], 0.09, 0.02, i % 2 ? sheen : plume, 0.25); }
    return j;
  });
  const l = [1, -1].map((s) => { const j = root.joint([0.16 * s, 0.6, -0.04]); j.ball([0, 0, 0], [0.12, 0.17, 0.14], plume).limb([[0, -0.08, 0], [0.02 * s, -0.3, -0.09], [0.02 * s, -0.56, 0.02]], [0.06, 0.038, 0.034], leg); for (const [x, z] of [[-0.12, 0.2], [0, 0.26], [0.12, 0.2], [0, -0.15]]) j.limb([[0.02 * s, -0.56, 0.02], [0.02 * s + x, -0.565, z]], [0.036, 0.008], leg); return j; });
  return { root, w: 3.4, h: 2.6, pose(p) {
    const a = Math.sin(p.attack * Math.PI), br = Math.sin(p.t * 2.2), up = Math.max(a, p.windup), hop = p.anim === 'walk' ? Math.abs(Math.sin(p.walk)) : 0;
    root.position.y = hop * 0.12; body.shift(0, br * 0.01, a * 0.2).bend(a * 0.5 - p.windup * 0.45, 0, p.stun * Math.sin(p.t * 8) * 0.15); head.bend(-a * 0.35 + p.windup * 0.3 + br * 0.04 + p.stun * 0.4, Math.round(Math.sin(p.t * 1.1) * 2) * 0.22 * (1 - up), Math.round(Math.sin(p.t * 0.7) * 1.4) * 0.2);
    wings.forEach((j, i) => { const s = i ? -1 : 1; j.bend(-0.1, s * (1.05 - up * 0.95), s * (-0.5 + up * (0.75 + Math.sin(p.t * 16) * 0.35) + br * 0.03)); }); l.forEach((j, i) => j.bend(Math.sin(p.walk + i * 3.14) * 0.5 * (hop ? 1 : 0)));
  } };
}

/** Bone Bailiff: dead some time, still serving notices. */
function bailiff(): Model {
  const rib = mat('c4b48c', 2), old = mat('8c7c60', 2), wig = mat('d0c8b4', 1), coat = mat('4c2420', 3), trim = mat('8a6030', 4), lining = mat('2a1c22', 3), page = mat('dccca0', 3), eye = mat('58e8c0', 5), seal = mat('b02c28');
  const root = new Joint(), hips = root.joint([0, 0.84, 0]);
  hips.ball([0, 0, 0], [0.17, 0.09, 0.11], rib);
  const l = [1, -1].map((s) => { const j = root.joint([0.12 * s, 0.82, 0]); j.limb([[0, 0, 0], [0.03 * s, -0.38, 0.06], [0.02 * s, -0.74, -0.02]], [0.05, 0.046, 0.036], rib).ball([0.03 * s, -0.38, 0.07], 0.062, old).bar([0.02 * s, -0.6, -0.01], [0.02 * s, -0.76, -0.01], 0.08, 0.075, lining).ball([0.02 * s, -0.78, 0.07], [0.075, 0.045, 0.16], lining).ball([0.02 * s, -0.74, 0.12], [0.045, 0.03, 0.02], trim); return j; });
  const body = hips.joint([0, 0.04, 0], [0.12, 0, 0]);
  body.bar([0, 0, -0.03], [0, 0.6, -0.06], 0.045, 0.045, old);
  for (let i = 0; i < 4; i++) body.ball([0, 0.24 + i * 0.1, 0.01], [0.14 + i * 0.022, 0.032, 0.13], i % 2 ? rib : old);
  for (const s of [1, -1]) {
    body.box([0.19 * s, 0.33, -0.02], [0.09, 0.6, 0.3], coat, [0, 0, -0.1 * s]).ball([0.24 * s, 0.6, -0.03], [0.14, 0.09, 0.15], coat).ball([0.27 * s, 0.63, -0.02], [0.12, 0.05, 0.14], trim).box([0.15 * s, 0.36, 0.14], [0.06, 0.56, 0.03], trim, [0, 0, -0.1 * s]);
    hips.bar([0.12 * s, 0.1, -0.1], [0.2 * s, -0.56, -0.24], 0.17, 0.12, coat, 0.45).bar([0.16 * s, -0.5, -0.24], [0.22 * s, -0.66, -0.27], 0.09, 0.01, coat, 0.45);
  }
  body.box([0, 0.34, -0.15], [0.4, 0.58, 0.07], coat).box([0, 0.12, 0], [0.36, 0.09, 0.28], lining).box([0, 0.12, 0.15], [0.1, 0.1, 0.03], trim).bar([0, 0.6, 0.1], [0, 0.4, 0.17], 0.05, 0.1, page, 0.4);
  const head = body.joint([0, 0.7, 0.03], [-0.08, 0, 0]);
  head.ball([0, 0.15, 0.01], [0.17, 0.17, 0.17], rib).ball([0, 0.05, 0.1], [0.11, 0.07, 0.1], rib);
  for (const s of [1, -1]) { head.ball([0.07 * s, 0.13, 0.15], [0.055, 0.06, 0.04], black).ball([0.07 * s, 0.13, 0.175], 0.026, eye); for (let i = 0; i < 5; i++) head.ball([0.18 * s, 0.22 - i * 0.085, -0.03 + (i % 2) * 0.02], [0.075, 0.055, 0.095], wig); }
  head.ball([0, 0.27, -0.03], [0.2, 0.1, 0.2], wig).ball([0, 0.1, -0.13], [0.17, 0.2, 0.09], wig).ball([0, 0.075, 0.175], [0.02, 0.03, 0.02], black);
  const jaw = head.joint([0, 0.02, 0.05]); jaw.ball([0, -0.035, 0.06], [0.09, 0.04, 0.08], rib); for (const x of [-0.05, -0.017, 0.017, 0.05]) { jaw.box([x, 0.005, 0.135], [0.022, 0.035, 0.02], bone); head.box([x, 0.035, 0.18], [0.022, 0.03, 0.02], bone); }
  // a hat with a great deal of authority
  head.bar([0, 0.33, -0.02], [0, 0.37, -0.02], 0.3, 0.3, lining, 1, 10).bar([0, 0.36, -0.02], [0, 0.62, -0.05], 0.18, 0.16, lining, 1, 9).bar([0, 0.36, -0.02], [0, 0.43, -0.02], 0.19, 0.185, seal, 1, 9).box([0, 0.4, 0.17], [0.09, 0.08, 0.02], trim);
  const arm = (s: number) => { const up = body.joint([0.27 * s, 0.56, -0.02]); up.limb([[0, 0, 0], [0.07 * s, -0.3, -0.02]], [0.085, 0.09], coat); const fore = up.joint([0.07 * s, -0.3, -0.02]); fore.limb([[0, 0, 0], [0, -0.27, 0.05]], [0.04, 0.032], rib).bar([0, 0.02, 0], [0, -0.09, 0.01], 0.11, 0.125, trim); const hand = fore.joint([0, -0.31, 0.06]); hand.ball([0, 0, 0], 0.055, rib); for (const t of [-1, 0, 1]) hand.bar([t * 0.03, -0.02, 0.02], [t * 0.045, -0.1, 0.06], 0.016, 0.006, rib); return { up, fore, hand }; };
  const L = arm(1), R = arm(-1);
  const book = L.hand.joint([0, 0.0, 0.1]);
  for (const s of [1, -1]) book.box([0.13 * s, 0, 0], [0.27, 0.36, 0.035], coat, [0, -0.3 * s, 0]).box([0.125 * s, 0.01, -0.03], [0.24, 0.32, 0.03], page, [0, -0.3 * s, 0]); book.bar([0.04, -0.16, -0.03], [0.05, -0.36, -0.02], 0.022, 0.015, seal);
  const mace = R.hand.joint([0, 0, 0.02]); mace.bar([0, 0, -0.5], [0, 0, 0.62], 0.028, 0.028, wood).bar([0, 0, 0.5], [0, 0, 0.8], 0.12, 0.12, trim, 1, 8).bar([0, 0, 0.56], [0, 0, 0.74], 0.14, 0.14, lining, 1, 8);
  return { root, w: 3, h: 2.6, pose(p) {
    const a = Math.sin(p.attack * Math.PI), br = Math.sin(p.t * 1.6), on = p.anim === 'walk' ? Math.sin(p.walk) : 0, read = p.windup;
    l.forEach((j, i) => j.bend(on * (i ? -0.6 : 0.6) - (i ? 0 : a * 0.4))); hips.shift(0, Math.abs(on) * 0.04 + br * 0.006, a * 0.12);
    body.bend(a * 0.4 - read * 0.12, a * 0.5, p.stun * Math.sin(p.t * 8) * 0.18); head.bend(read * 0.35 - a * 0.3 + p.stun * 0.5, Math.sin(p.t * 0.7) * 0.25 * (1 - read), Math.sin(p.t * 0.9) * 0.06); jaw.bend(Math.max(read * Math.abs(Math.sin(p.t * 11)) * 0.5, a * 0.5, Math.max(0, Math.sin(p.t * 1.1) - 0.93) * 4));
    L.up.bend(-0.55 - read * 0.65, 0, 0.12); L.fore.bend(-1.0 - read * 0.2, -0.4, 0); L.hand.bend(1.0 + read * 0.3); R.up.bend(-0.35 - a * 1.6 + on * 0.2, 0, -0.18); R.fore.bend(-0.5 + a * 0.4); R.hand.bend(-0.35 + a * 0.9);
  } };
}

/** The Toll Toad: the gate grew into it, or it grew into the gate. */
function toad(): Model {
  const hide = mat('566034'), dark = mat('38452a'), belly = mat('a89468'), wart = mat('7c8448'), eye = mat('ffb428', 5), stone = mat('80807c', 2, 0.4), roof = mat('5c2c28', 3), chain = mat('4a4c5c', 4), gold = mat('e0a838', 4), gum = mat('7c3440');
  const root = new Joint(), body = root.joint([0, 0.95, 0]);
  body.ball([0, 0, -0.3], [1.05, 0.88, 1.12], hide, [-0.25, 0, 0]).ball([0, -0.2, 0.32], [0.9, 0.7, 0.75], belly).ball([0, 0.42, -0.5], [0.8, 0.5, 0.8], dark);
  for (let i = 0; i < 34; i++) { const q = i * 2.4, u = 0.15 + 0.8 * ((i * 0.618) % 1), r = Math.sqrt(1 - u * u); body.ball([Math.cos(q) * r * 1.0, u * 0.98 - Math.sin(q) * r * 0.22, -0.3 + Math.sin(q) * r * 1.05], 0.06 + 0.06 * ((i * 3) % 4) / 4, wart); }
  const head = body.joint([0, 0.36, 0.55]);
  head.ball([0, 0.06, 0.1], [0.86, 0.4, 0.62], hide).ball([0, -0.2, 0.2], [0.82, 0.25, 0.6], hide);
  const jaw = head.joint([0, -0.12, -0.1]);
  jaw.ball([0, -0.15, 0.32], [0.8, 0.2, 0.6], belly).ball([0, -0.02, 0.36], [0.72, 0.07, 0.54], gum).ball([0, -0.38, 0.18], [0.6, 0.28, 0.45], belly);
  for (const s of [1, -1]) jaw.limb([[0.52 * s, -0.05, 0.72], [0.6 * s, 0.14, 0.8], [0.56 * s, 0.34, 0.78]], [0.095, 0.07, 0.006], bone);
  for (let i = -3; i <= 3; i++) jaw.bar([i * 0.13, -0.02, 0.88 - i * i * 0.02], [i * 0.135, 0.1 + (i & 1) * 0.05, 0.91 - i * i * 0.02], 0.05, 0.004, bone);
  for (const s of [1, -1]) {
    head.ball([0.46 * s, 0.4, 0.22], [0.29, 0.29, 0.28], hide).ball([0.49 * s, 0.4, 0.35], [0.15, 0.13, 0.15], eye).ball([0.5 * s, 0.385, 0.485], [0.085, 0.032, 0.03], black).ball([0.47 * s, 0.27, 0.4], [0.22, 0.09, 0.14], dark, [0, 0, 0.15 * s]);
    head.ball([0.46 * s, 0.57, 0.34], [0.29, 0.12, 0.24], dark, [0.25, 0, 0.32 * s]).bar([0.4 * s, 0.6, 0.2], [0.58 * s, 0.98, 0.02], 0.1, 0.006, dark).bar([0.62 * s, 0.5, 0.15], [0.9 * s, 0.76, 0], 0.08, 0.006, dark).ball([0.13 * s, 0.17, 0.69], [0.05, 0.035, 0.03], black);
  }
  head.bar([0, 0.1, 0.72], [0, -0.02, 0.76], 0.02, 0.02, gold);
  const gate = body.joint([0, 0.62, -0.62], [-0.14, 0, 0.07]);
  for (const s of [1, -1]) { for (let i = 0; i < 4; i++) gate.box([0.5 * s + (i % 2) * 0.02, 0.14 + i * 0.27, 0], [0.3, 0.26, 0.32], stone, [0, i * 0.12, 0]); gate.box([0.5 * s, 1.17, 0], [0.4, 0.13, 0.42], stone); gate.limb([[0.42 * s, 0.75, 0.2], [0.2 * s, 0.5, 0.32], [0, 0.42, 0.34]], [0.035, 0.035, 0.035], chain); }
  gate.box([0, 1.31, 0], [1.55, 0.17, 0.34], wood);
  gate.box([0, 1.55, 0.2], [1.72, 0.08, 0.52], roof, [0.62, 0, 0]).box([0, 1.55, -0.2], [1.72, 0.08, 0.52], roof, [-0.62, 0, 0]).box([0, 1.7, 0], [1.8, 0.1, 0.12], wood);
  const lamp = gate.joint([0, 1.23, 0.02]); lamp.bar([0, 0, 0], [0, -0.16, 0], 0.02, 0.02, chain).bar([0, -0.26, 0], [0, -0.14, 0], 0.2, 0.05, chain, 1, 6).bar([0, -0.58, 0], [0, -0.26, 0], 0.15, 0.15, glow, 1, 6).bar([0, -0.64, 0], [0, -0.57, 0], 0.19, 0.19, chain, 1, 6);
  // chain of office
  for (let i = 0; i < 15; i++) { const q = (i - 7) * 0.2; body.ball([Math.sin(q) * 0.98, 0.14 - Math.cos(q) * 0.5, 0.3 + Math.cos(q) * 0.86], [0.085, 0.085, 0.05], gold, [0, q, 0]); }
  body.bar([0, -0.48, 1.14], [0, -0.48, 1.22], 0.22, 0.22, gold, 1, 12).box([0, -0.42, 1.23], [0.22, 0.03, 0.03], chain).box([0, -0.48, 1.23], [0.03, 0.18, 0.03], chain).box([-0.1, -0.49, 1.23], [0.1, 0.03, 0.03], chain).box([0.1, -0.49, 1.23], [0.1, 0.03, 0.03], chain);
  // the scales hang off the gate, and do not balance
  const scales = gate.joint([0.66, 1.3, 0.12]); scales.bar([0, 0, 0], [0, -0.2, 0], 0.025, 0.025, gold).bar([0, -0.2, -0.36], [0, -0.12, 0.36], 0.03, 0.03, gold);
  for (const [z, y] of [[-0.36, -0.2], [0.36, -0.12]]) { for (const d of [-0.13, 0.13]) scales.bar([0, y, z], [0, y - 0.32, z + d], 0.012, 0.012, gold); scales.bar([0, y - 0.38, z], [0, y - 0.32, z], 0.08, 0.17, gold, 1, 9); }
  const front = [1, -1].map((s) => { const j = body.joint([0.72 * s, -0.12, 0.34]); j.limb([[0, 0, 0], [0.24 * s, -0.36, 0.08], [0.1 * s, -0.78, 0.26]], [0.27, 0.19, 0.15], hide); for (const t of [-1, 0, 1]) j.limb([[0.1 * s, -0.84, 0.28], [0.1 * s + t * 0.24, -0.88, 0.62 - Math.abs(t) * 0.1]], [0.1, 0.085], dark); return j; });
  for (const s of [1, -1]) { root.ball([0.88 * s, 0.52, -0.45], [0.38, 0.5, 0.62], hide, [0, 0, 0.2 * s]).limb([[0.95 * s, 0.14, -0.5], [1.05 * s, 0.1, 0.15]], [0.17, 0.13], dark); for (const t of [-1, 0, 1]) root.limb([[1.05 * s, 0.09, 0.15], [1.05 * s + t * 0.2, 0.07, 0.42]], [0.085, 0.075], dark); }
  return { root, w: 4.4, h: 4.5, pose(p) {
    const a = Math.sin(p.attack * Math.PI), br = Math.sin(p.t * 1.9);
    body.shift(0, br * 0.02 + p.windup * 0.16 - a * 0.14, a * 0.25).bend(-p.windup * 0.24 + a * 0.2, 0, p.stun * Math.sin(p.t * 6) * 0.06); head.bend(br * 0.03 - p.windup * 0.12 + p.stun * 0.25, Math.sin(p.t * 0.5) * 0.12, 0);
    jaw.bend(0.03 + Math.max(p.windup * 0.42, a * 0.5, p.stun * 0.2) + br * 0.015); front[0].bend(-p.windup * 1.35 + a * 0.3); front[1].bend(-p.windup * 1.1 + a * 0.3); scales.bend(Math.sin(p.t * 1.5) * 0.12 + a * 0.4, 0, Math.sin(p.t * 1.9) * 0.1); lamp.bend(Math.sin(p.t * 2.3) * 0.16 + a * 0.6, 0, Math.sin(p.t * 1.7) * 0.2);
  } };
}

/** The Lamplighter Moth. */
function moth(): Model {
  const fur = mat('8c7860', 1), ruff = mat('c8b894', 1), dark = mat('30283c', 1), wing = mat('5c5a5c', 1), pale = mat('a89c84', 1), rim = mat('302c38', 1), eye = mat('ff9c3c', 5), spot = mat('ffc848', 5), shell = mat('4c3448', 2);
  const root = new Joint(), body = root.joint([0, 1.75, 0], [0.12, 0, 0]);
  body.ball([0, 0, 0], [0.3, 0.32, 0.3], fur);
  for (let i = 0; i < 26; i++) { const q = i * 0.483, y = 0.2 - Math.floor(i / 13) * 0.17; body.bar([Math.sin(q) * 0.16, y, Math.cos(q) * 0.16], [Math.sin(q) * 0.43, y - 0.13, Math.cos(q) * 0.43], 0.105, 0.004, i % 4 ? ruff : fur, 0.7); }
  const tail = body.joint([0, -0.26, -0.06], [0.1, 0, 0]);
  for (let i = 0; i < 6; i++) tail.ball([0, -i * 0.16, -Math.sin(i * 0.5) * 0.08], [0.24 - i * 0.024, 0.13, 0.23 - i * 0.022], i % 2 ? shell : fur);
  const lamp = tail.joint([0, -0.94, -0.03]); lamp.bar([0, -0.06, 0], [0, 0.04, 0], 0.15, 0.04, iron, 1, 6).bar([0, -0.34, 0], [0, -0.06, 0], 0.115, 0.115, glow, 1, 6).bar([0, -0.38, 0], [0, -0.33, 0], 0.15, 0.15, iron, 1, 6);
  const head = body.joint([0, 0.36, 0.13]);
  head.ball([0, 0.04, 0], [0.23, 0.21, 0.2], dark).limb([[0, -0.08, 0.16], [0, -0.24, 0.24], [0, -0.3, 0.12]], [0.045, 0.03, 0.012], shell);
  for (const s of [1, -1]) {
    head.ball([0.15 * s, 0.05, 0.1], [0.12, 0.145, 0.12], eye).ball([0.17 * s, 0.06, 0.205], [0.035, 0.05, 0.02], black).bar([0.08 * s, -0.09, 0.17], [0.05 * s, -0.24, 0.21], 0.04, 0.004, bone);
    const pts: V[] = [[0.07 * s, 0.2, 0.05], [0.22 * s, 0.5, 0.14], [0.46 * s, 0.68, 0.1]]; head.limb(pts, [0.032, 0.026, 0.008], dark);
    for (let i = 1; i < 8; i++) { const k = i / 8, x = 0.07 + 0.39 * k, y = 0.2 + 0.5 * Math.sin(k * 1.55); head.bar([x * s, y, 0.09], [(x + 0.13) * s, y - 0.1, 0.11], 0.024, 0.004, fur).bar([x * s, y, 0.09], [(x - 0.09) * s, y + 0.1, 0.07], 0.022, 0.004, fur); }
  }
  const wings = [1, -1].map((s) => {
    const o = (a: [number, number][]) => a.map(([x, y]) => [x * s, y] as [number, number]);
    const f = body.joint([0.14 * s, 0.12, -0.08]), b = body.joint([0.12 * s, -0.08, -0.12]);
    f.plate(o([[0, 0.1], [0.5, 0.72], [1.15, 1.08], [1.72, 1.02], [1.8, 0.8], [1.6, 0.66], [1.68, 0.42], [1.42, 0.34], [1.42, 0.08], [1.1, 0.06], [0.9, -0.14], [0.1, -0.12]]), 0.05, rim);
    f.plate(o([[0.08, 0.07], [0.56, 0.62], [1.15, 0.94], [1.58, 0.9], [1.42, 0.62], [1.2, 0.34], [0.86, 0.02], [0.1, -0.05]]), 0.07, wing);
    f.plate(o([[0.2, 0.08], [0.6, 0.5], [1.05, 0.72], [1.02, 0.42], [0.72, 0.1], [0.24, 0]]), 0.09, pale);
    f.ball([1.12 * s, 0.62, 0], [0.24, 0.24, 0.07], rim).ball([1.12 * s, 0.62, 0], [0.185, 0.185, 0.09], spot).ball([1.12 * s, 0.62, 0], [0.065, 0.13, 0.11], black);
    for (const [x, y] of [[1.6, 0.92], [0.62, 0.62], [1.36, 0.2]]) f.bar([0.1 * s, 0.04, 0.03], [x * s, y, 0.03], 0.028, 0.01, rim);
    b.plate(o([[0, 0.05], [0.7, 0.1], [1.14, -0.12], [1.2, -0.42], [1.0, -0.5], [1.02, -0.78], [0.78, -0.76], [0.7, -1.06], [0.5, -0.86], [0.2, -0.4]]), 0.045, rim);
    b.plate(o([[0.08, 0], [0.68, 0.02], [1.02, -0.16], [0.96, -0.42], [0.72, -0.64], [0.5, -0.68], [0.24, -0.34]]), 0.065, wing).ball([0.7 * s, -0.3, 0], [0.15, 0.15, 0.06], rim).ball([0.7 * s, -0.3, 0], [0.105, 0.105, 0.08], spot);
    return { f, b, s };
  });
  const arms: Joint[] = []; for (const s of [1, -1]) for (const y of [0, -0.18]) { const j = body.joint([0.2 * s, y, 0.16]); j.limb([[0, 0, 0], [0.24 * s, -0.12, 0.16], [0.16 * s, -0.36, 0.34]], [0.05, 0.036, 0.006], shell); arms.push(j); }
  return { root, w: 4.6, h: 4.3, pose(p) {
    const a = Math.sin(p.attack * Math.PI), f = Math.sin(p.t * (p.windup ? 13 : 5.5)), fold = p.stun * 0.7;
    body.shift(0, -f * 0.07 - p.stun * 0.35, a * 0.3).bend(a * 0.4 - p.windup * 0.2, 0, Math.sin(p.t * 1.1) * 0.05); head.bend(p.stun * 0.4, Math.sin(p.t * 0.9) * 0.2, 0); tail.bend(Math.sin(p.t * 1.6) * 0.15 - a * 0.7 - p.windup * 0.4); lamp.bend(Math.sin(p.t * 2.2) * 0.2);
    for (const w of wings) { w.f.bend(0, w.s * (f * 0.55 + 0.15 + fold), w.s * f * 0.08); w.b.bend(0, w.s * (f * 0.42 + 0.22 + fold), -w.s * f * 0.06); } arms.forEach((j, i) => j.bend(-a * 0.9 - p.windup * 0.7 + Math.sin(p.t * 3 + i) * 0.1));
  } };
}

/** Scales a finished model without touching its poses. */
function sized(m: Model, k: number, w: number, h: number): Model { const o = new Joint(); o.add(m.root); m.root.scale.setScalar(k); return { root: o, w, h, pose: m.pose }; }

/** Knucklebone: all shoulder, wearing what is left of whoever came down here last. */
function knucklebone(): Model {
  const fur = mat('54402f', 1), dark = mat('302624', 1), scar = mat('a4705c'), pink = mat('b0705c'), eye = mat('ff7828', 5), cord = mat('8c6c40', 3);
  const root = new Joint(), body = root.joint([0, 0.86, 0]);
  body.ball([0, 0.16, 0.12], [0.62, 0.62, 0.6], fur).ball([0, -0.02, -0.55], [0.48, 0.48, 0.55], fur).ball([0, 0.46, 0.02], [0.46, 0.42, 0.5], dark).ball([0, 0.2, -0.48], [0.36, 0.34, 0.5], dark).ball([0, -0.22, 0.05], [0.44, 0.3, 0.6], scar);
  for (let i = 0; i < 34; i++) { const z = 0.5 - i * 0.045, x = Math.sin(i * 5.1) * 0.3, y = 0.78 - (z - 0.1) ** 2 * 0.55 - Math.abs(x) * 0.5; body.bar([x, y - 0.1, z], [x * 1.45, y + 0.16, z - 0.2], 0.085, 0.004, i % 3 ? dark : fur); }
  // knucklebones pushed through the hide, in rows, on purpose
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) { const z = 0.36 - i * 0.2, x = 0.36 * s, y = 0.52 - i * 0.07; body.bar([x, y, z], [x * 1.5, y + 0.16, z], 0.05, 0.035, bone).ball([x * 1.52, y + 0.17, z], [0.065, 0.055, 0.065], bone); }
  body.ball([0.5, 0.06, -0.3], [0.1, 0.16, 0.18], scar).ball([-0.42, -0.05, -0.7], [0.1, 0.15, 0.15], scar);
  const tail = body.joint([0, -0.1, -1.0]), tip = tail.joint([0, -0.3, -0.5]);
  tail.limb([[0, 0, 0.08], [0.04, -0.2, -0.22], [0, -0.3, -0.5]], [0.14, 0.1, 0.08], scar); tip.limb([[0, 0, 0], [0.14, -0.05, -0.3], [0.04, 0.12, -0.55]], [0.08, 0.055, 0.008], scar);
  const head = body.joint([0, 0.02, 0.62], [0.2, 0, 0]);
  head.ball([0, 0.04, 0.02], [0.33, 0.3, 0.32], fur).bar([0, 0, 0.16], [0, -0.08, 0.62], 0.25, 0.1, fur).ball([0, -0.06, 0.65], [0.085, 0.07, 0.06], pink);
  const jaw = head.joint([0, -0.13, 0.12]); jaw.ball([0, -0.05, 0.2], [0.14, 0.07, 0.27], dark).ball([0, -0.01, 0.2], [0.1, 0.03, 0.22], mat('7c3034')); for (const s of [1, -1]) jaw.bar([0.035 * s, 0, 0.42], [0.04 * s, 0.13, 0.46], 0.03, 0.014, bone);
  for (const s of [1, -1]) {
    head.bar([0.045 * s, -0.12, 0.56], [0.05 * s, -0.33, 0.58], 0.05, 0.022, bone).ball([0.27 * s, 0.26, -0.1], [0.15, 0.16, 0.04], scar, [0, 0.4 * s, 0.3 * s]).ball([0.275 * s, 0.26, -0.07], [0.09, 0.1, 0.03], pink, [0, 0.4 * s, 0.3 * s]).ball([0.17 * s, 0.19, 0.24], [0.11, 0.055, 0.09], dark, [0.2, 0, -0.35 * s]);
    for (const k of [0, 1, 2]) head.bar([0.08 * s, -0.08, 0.55], [0.42 * s, -0.02 - k * 0.1, 0.5], 0.01, 0.004, bone);
  }
  eyes(head, 0.17, 0.11, 0.29, 0.05, eye, false);
  for (let i = 0; i < 11; i++) { const q = (i - 5) * 0.27; body.ball([Math.sin(q) * 0.5, -0.12 - Math.cos(q) * 0.22, 0.42 + Math.cos(q) * 0.22], i % 2 ? [0.07, 0.05, 0.05] : [0.05, 0.075, 0.05], i % 2 ? bone : cord); }
  const front = legs(root, 0.42, 0.62, [0.34, 0.34], 0.2, fur, pink, 4).slice(0, 2), back = legs(root, 0.34, 0.5, [-0.62, -0.62], 0.17, fur, pink, 3).slice(0, 2);
  return { root, w: 4, h: 2.7, pose(p) {
    trot([front[0], front[1], back[0], back[1]], p, 0.6); const br = Math.sin(p.t * 2.6), a = Math.sin(p.attack * Math.PI), w = p.windup;
    body.shift(0, br * 0.02 - w * 0.12 + (p.anim === 'walk' ? Math.abs(Math.sin(p.walk)) * 0.07 : 0), a * 0.35 - w * 0.25).bend(-a * 0.15 + w * 0.12, 0, p.stun * Math.sin(p.t * 7) * 0.1);
    if (w > 0.05) front[1].bend(-Math.max(0, Math.sin(p.t * 10)) * 0.8 * w); // pawing the floor
    head.bend(br * 0.03 + w * 0.3 - a * 0.35 + p.stun * 0.35, Math.sin(p.t * 0.9) * 0.2 * (1 - w), 0); jaw.bend(0.05 + a * 0.6 + p.stun * 0.3 + w * 0.15); tail.bend(0, Math.sin(p.t * 1.4) * 0.35, 0); tip.bend(0, Math.sin(p.t * 1.4 - 1) * 0.5, 0);
  } };
}

/** Phial: what was in the bottle, and everything that has fallen into it since. */
function phial(): Model {
  const gel = mat('2c4a34', 4), deep = mat('18302c', 4), skin = mat('55703a', 4), core = mat('a8e058', 5), glass = mat('7c9c8c', 4), coin = mat('c8903c', 4), old = mat('b0a07c', 2), stain = mat('74683c', 2);
  const root = new Joint(), body = root.joint([0, 0, 0]);
  for (let i = 0; i < 15; i++) { const q = i * 0.419, r = 0.72 + 0.2 * Math.sin(i * 3.7); body.ball([Math.sin(q) * r, 0.06, Math.cos(q) * r * 0.9], [0.24, 0.08 + 0.03 * (i % 3), 0.24], i % 3 ? deep : gel); }
  body.ball([0, 0.24, -0.02], [0.78, 0.34, 0.7], deep).ball([0.2, 0.36, -0.18], [0.5, 0.36, 0.46], gel);
  const skull = (on: Joint, at: V, k: number, turn: V) => { const h = on.joint(at, turn); h.ball([0, 0.06 * k, 0], [0.2 * k, 0.21 * k, 0.21 * k], old).ball([0, 0.17 * k, -0.05 * k], [0.18 * k, 0.12 * k, 0.18 * k], stain).box([0, -0.12 * k, 0.09 * k], [0.21 * k, 0.12 * k, 0.17 * k], old).ball([0, -0.02 * k, 0.2 * k], [0.028 * k, 0.045 * k, 0.03 * k], black); for (const s of [1, -1]) h.ball([0.085 * s * k, 0.05 * k, 0.165 * k], [0.065 * k, 0.07 * k, 0.06 * k], black).ball([0.085 * s * k, 0.05 * k, 0.21 * k], 0.026 * k, core); for (let i = -2; i <= 2; i++) h.box([i * 0.04 * k, -0.16 * k, 0.18 * k], [0.012 * k, 0.07 * k, 0.02], black); return h; };
  const mid = body.joint([0, 0.42, 0]);
  mid.ball([0, 0.08, -0.06], [0.52, 0.46, 0.46], gel).limb([[-0.34, 0.3, 0.1], [-0.5, 0, 0.22], [-0.56, -0.32, 0.3]], [0.17, 0.13, 0.08], skin).limb([[0.3, 0.36, 0.12], [0.42, 0.02, 0.28], [0.44, -0.3, 0.42]], [0.15, 0.12, 0.07], skin);
  skull(mid, [0.17, -0.12, 0.42], 0.8, [0.25, 0.4, -0.7]);
  // ribs of the last person to get a refund
  for (let i = 0; i < 3; i++) mid.limb([[-0.06, 0.24 - i * 0.13, 0.36], [-0.3, 0.2 - i * 0.13, 0.4], [-0.44, 0.08 - i * 0.12, 0.28]], [0.035, 0.035, 0.01], old);
  const top = mid.joint([0.02, 0.44, 0.04]);
  top.ball([0, 0.08, -0.06], [0.33, 0.4, 0.32], gel).limb([[-0.22, 0.32, 0.05], [-0.28, 0.02, 0.16], [-0.24, -0.26, 0.22]], [0.12, 0.09, 0.03], skin).limb([[0.2, 0.36, 0.08], [0.27, 0.08, 0.16], [0.25, -0.12, 0.2]], [0.11, 0.08, 0.02], skin).ball([0, 0.34, 0.02], [0.27, 0.15, 0.25], skin);
  const face = skull(top, [0, 0.1, 0.2], 1.12, [0.1, 0, 0.12]);
  const jaw = face.joint([0, -0.2, 0.06]); jaw.box([0, -0.07, 0.09], [0.19, 0.08, 0.18], old); for (let i = -2; i <= 2; i++) jaw.bar([i * 0.04, -0.03, 0.17], [i * 0.042, 0.03, 0.18], 0.018, 0.012, bone);
  // the bottle broke first
  const neck = top.joint([0.05, 0.42, -0.04], [-0.18, 0, -0.3]); neck.bar([0, -0.06, 0], [0, 0.06, 0], 0.24, 0.12, glass, 1, 9).bar([0, 0.06, 0], [0, 0.22, 0], 0.1, 0.1, glass, 1, 9); for (let i = 0; i < 5; i++) { const q = i * 1.257; neck.bar([Math.sin(q) * 0.08, 0.2, Math.cos(q) * 0.08], [Math.sin(q) * 0.1, 0.32 + (i % 2) * 0.1, Math.cos(q) * 0.1], 0.05, 0.003, glass, 0.6); }
  for (const [x, y, z] of [[0.5, 0.12, 0.12], [-0.2, -0.22, 0.6], [0.42, -0.24, 0.52]]) mid.bar([x, y, z], [x * 1.08, y + 0.02, z * 1.12], 0.085, 0.085, coin, 1, 9);
  mid.bar([0.3, 0.3, -0.25], [0.62, 0.86, -0.4], 0.035, 0.03, iron).box([0.53, 0.72, -0.35], [0.3, 0.05, 0.06], iron, [0, 0, -0.5]).bar([-0.3, 0.2, -0.3], [-0.68, 0.5, -0.44], 0.045, 0.035, bone).ball([-0.7, 0.52, -0.45], [0.08, 0.06, 0.06], bone);
  const arms = [1, -1].map((s) => { const j = mid.joint([0.38 * s, 0.24, 0.1]); j.limb([[0, 0, 0], [0.34 * s, -0.02, 0.16], [0.44 * s, -0.24, 0.44]], [0.17, 0.12, 0.09], gel).limb([[0.2 * s, -0.06, 0.1], [0.22 * s, -0.36, 0.12]], [0.06, 0.008], skin).limb([[0.38 * s, -0.12, 0.3], [0.4 * s, -0.42, 0.32]], [0.05, 0.006], skin); for (const t of [-1, 0, 1]) j.limb([[0.44 * s, -0.24, 0.44], [(0.44 + t * 0.1) * s, -0.26, 0.58], [(0.42 + t * 0.09) * s, -0.4, 0.66]], [0.05, 0.035, 0.004], old); return j; });
  return { root, w: 2.9, h: 2.4, pose(p) {
    const a = Math.sin(p.attack * Math.PI), b = Math.sin(p.t * 2.2), on = p.anim === 'walk' ? Math.sin(p.walk) * 0.12 : 0, k = b * 0.035 + on - a * 0.1;
    body.scale.set(1 - k * 0.6, 1 + k, 1 - k * 0.6 + a * 0.25); mid.bend(0.06 + a * 0.35, 0, Math.sin(p.t * 1.3) * 0.06 + p.stun * Math.sin(p.t * 8) * 0.12); top.bend(0.08 + a * 0.3 + p.stun * 0.35, Math.sin(p.t * 0.7) * 0.3, Math.sin(p.t * 1.3 - 0.8) * 0.12);
    arms.forEach((j, i) => j.bend(-a * 1.1 + Math.sin(p.t * 1.6 + i * 2) * 0.12, 0, 0)); jaw.bend(0.12 + a * 0.7 + Math.max(0, Math.sin(p.t * 0.9) - 0.8) * 2);
  } };
}

/** The Watchman: died at his post, and has not been told he may leave it. */
function watchman(): Model {
  const rib = mat('d8c8a0', 2), old = mat('a08c68', 2), plate = mat('5c5c64', 4), dull = mat('3a3c48', 4), rust = mat('8c4c30', 4), gold = mat('d8a03c', 4), cloth = mat('6c1c20', 3), dark = mat('3a1218', 3), leather = mat('4a3024', 3), eye = mat('ffa030', 5), steel = mat('b0b4b8', 4);
  const root = new Joint(), hips = root.joint([0, 1.5, 0]);
  const l = [1, -1].map((s) => { const j = hips.joint([0.24 * s, -0.04, 0]); j.limb([[0, 0, 0], [0.05 * s, -0.66, 0.08]], [0.1, 0.075], rib).ball([0.05 * s, -0.68, 0.1], [0.14, 0.14, 0.13], plate).limb([[0.05 * s, -0.7, 0.06], [0.05 * s, -1.34, -0.02]], [0.075, 0.06], rib).bar([0.05 * s, -0.86, 0.04], [0.05 * s, -1.28, 0], 0.13, 0.11, dull).ball([0.05 * s, -1.42, 0.1], [0.12, 0.08, 0.22], plate); return j; });
  hips.ball([0, 0, 0], [0.3, 0.15, 0.2], old).bar([0, 0.1, 0], [0, 0.18, 0], 0.32, 0.33, leather, 0.8, 10).box([0, 0.13, 0.25], [0.17, 0.16, 0.05], gold);
  const skirt = [0, 1, 2, 3, 4, 5, 6].map((i) => { const q = i * 0.9 + 0.45, j = hips.joint([Math.sin(q) * 0.27, 0.08, Math.cos(q) * 0.2]); j.box([0, -0.3 - (i % 2) * 0.05, 0], [0.24, 0.6 + (i % 2) * 0.12, 0.04], i % 2 ? cloth : dark, [0, q, 0]); return j; });
  // the keys to everything, including one door that matters
  const keys = hips.joint([-0.34, 0.08, 0.14]); keys.bar([0, 0, -0.02], [0, 0, 0.02], 0.12, 0.12, gold, 1, 10).bar([0, 0, -0.03], [0, 0, 0.03], 0.075, 0.075, black, 1, 10); for (const [a, n] of [[-0.35, 0.34], [0, 0.46], [0.35, 0.3]]) keys.bar([a * 0.2, -0.1, 0.02], [a * 0.6, -0.1 - n, 0.04], 0.026, 0.026, n > 0.4 ? gold : iron).box([a * 0.6 + 0.05, -0.08 - n, 0.04], [0.11, 0.09, 0.03], n > 0.4 ? gold : iron);
  const body = hips.joint([0, 0.14, 0], [0.08, 0, 0]);
  body.limb([[0, 0, -0.04], [0, 0.4, -0.08], [0, 0.95, -0.02]], [0.075, 0.07, 0.07], old);
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) { const y = 0.34 + i * 0.15, w = 0.24 + i * 0.035; body.limb([[0, y, -0.12], [w * s, y - 0.02, -0.02], [w * 0.75 * s, y - 0.08, 0.2], [0.03 * s, y - 0.06, 0.25]], [0.035, 0.038, 0.035, 0.03], rib); }
  body.box([0, 0.62, 0.25], [0.08, 0.42, 0.04], old).ball([0, 0.55, 0.04], [0.09, 0.11, 0.09], eye);
  body.bar([-0.42, 0.93, 0], [0.42, 0.93, 0], 0.1, 0.1, dull).ball([0, 0.92, -0.06], [0.42, 0.13, 0.2], cloth);
  for (const s of [1, -1]) { body.ball([0.48 * s, 0.94, 0], [0.27, 0.19, 0.25], plate, [0, 0, -0.3 * s]).ball([0.53 * s, 0.84, 0], [0.24, 0.13, 0.23], dull, [0, 0, -0.35 * s]).bar([0.52 * s, 1.08, 0], [0.62 * s, 1.36, -0.03], 0.055, 0.004, rust); }
  const cape = body.joint([0, 0.92, -0.17]); for (let i = -2; i <= 2; i++) cape.box([i * 0.17, -0.62 - Math.abs(i % 2) * 0.09, -0.05 + Math.abs(i) * 0.03], [0.2, 1.26 + Math.abs(i % 2) * 0.18, 0.05], i % 2 ? dark : cloth, [0.1, 0, i * 0.03]);
  const head = body.joint([0, 1.06, 0.05]);
  head.ball([0, 0.17, 0.02], [0.2, 0.21, 0.21], rib).box([0, 0.02, 0.13], [0.2, 0.1, 0.16], rib).ball([0, 0.1, 0.225], [0.028, 0.04, 0.02], black);
  for (const s of [1, -1]) head.ball([0.082 * s, 0.17, 0.18], [0.062, 0.06, 0.05], black).ball([0.082 * s, 0.17, 0.215], 0.032, eye);
  // helmet: nasal, cheek plates, a crest of tally sticks
  head.ball([0, 0.26, 0], [0.26, 0.22, 0.27], plate).bar([0, 0.22, 0], [0, 0.27, 0], 0.285, 0.28, gold, 1, 14).box([0, 0.15, 0.265], [0.045, 0.19, 0.04], gold); for (const s of [1, -1]) head.box([0.22 * s, 0.06, 0.06], [0.05, 0.32, 0.2], plate, [0, 0, 0.1 * s]).limb([[0.24 * s, 0.3, 0], [0.44 * s, 0.38, 0], [0.5 * s, 0.6, 0.05]], [0.07, 0.055, 0.005], bone);
  for (let i = 0; i < 6; i++) head.bar([0, 0.42 + Math.sin(i * 0.6) * 0.04, 0.17 - i * 0.075], [0, 0.72 + Math.sin(i * 0.6) * 0.1, 0.12 - i * 0.1], 0.03, 0.026, i % 2 ? cloth : wood);
  const jaw = head.joint([0, -0.02, 0.06]); jaw.box([0, -0.06, 0.07], [0.17, 0.07, 0.15], rib); for (let i = -2; i <= 2; i++) { jaw.box([i * 0.034, -0.01, 0.145], [0.025, 0.04, 0.02], bone); head.box([i * 0.034, -0.025, 0.215], [0.025, 0.04, 0.02], bone); }
  const arm = (s: number) => { const up = body.joint([0.47 * s, 0.86, 0]); up.limb([[0, 0, 0], [0.09 * s, -0.46, 0]], [0.075, 0.065], rib); const fore = up.joint([0.09 * s, -0.46, 0]); fore.limb([[0, 0, 0], [0, -0.42, 0.06]], [0.065, 0.05], rib).bar([0, -0.12, 0.01], [0, -0.4, 0.05], 0.12, 0.095, plate).ball([0, 0, -0.01], 0.09, dull); const hand = fore.joint([0, -0.48, 0.07]); hand.ball([0, 0, 0], [0.085, 0.09, 0.085], rib); return { up, fore, hand }; };
  const L = arm(1), R = arm(-1);
  const shield = L.hand.joint([0.06, 0.12, 0.12]); shield.bar([0, 0, -0.02], [0, 0, 0.05], 0.68, 0.64, wood, 1, 18).bar([0, 0, 0.0], [0, 0, 0.03], 0.74, 0.74, rust, 1, 18).bar([0, 0, 0.05], [0, 0, 0.08], 0.5, 0.48, cloth, 1, 18).ball([0, 0, 0.09], [0.19, 0.19, 0.12], gold);
  for (let i = 0; i < 8; i++) { const q = i * 0.785; shield.ball([Math.cos(q) * 0.62, Math.sin(q) * 0.62, 0.07], 0.055, gold); } // the scales, painted on
  shield.box([0, 0.3, 0.09], [0.62, 0.05, 0.03], bone); for (const s of [1, -1]) shield.box([0.27 * s, 0.17, 0.09], [0.025, 0.24, 0.03], bone).box([0.27 * s, 0.04, 0.09], [0.2, 0.05, 0.03], bone);
  const blade = R.hand.joint([0, 0, 0.02]); blade.bar([0, 0, -0.2], [0, 0, 0.24], 0.04, 0.04, leather).ball([0, 0, -0.23], 0.07, gold).box([0, 0, 0.26], [0.09, 0.32, 0.07], gold);
  blade.plate([[0.28, -0.09], [1.25, -0.16], [1.5, 0.02], [1.42, 0.26], [0.7, 0.2], [0.28, 0.1]], 0.06, steel, [0, 0, 0], [0, -Math.PI / 2, 0]).plate([[0.3, -0.12], [1.22, -0.2], [1.5, 0], [1.3, -0.1], [0.3, -0.04]], 0.075, rust, [0, 0, 0], [0, -Math.PI / 2, 0]);
  return { root, w: 4.6, h: 4, pose(p) {
    const a = Math.sin(p.attack * Math.PI), br = Math.sin(p.t * 1.5), on = p.anim === 'walk' ? Math.sin(p.walk) : 0, w = p.windup;
    l.forEach((j, i) => j.bend(on * (i ? -0.5 : 0.5) + (i ? 0.14 + w * 0.2 : -0.16 - a * 0.35), 0, (i ? -1 : 1) * 0.1)); hips.shift(0, -Math.abs(on) * 0.04 + br * 0.008 - a * 0.1 - p.stun * 0.12, a * 0.25);
    body.bend(a * 0.45 - w * 0.2 + p.stun * 0.3, a * 0.6 - w * 0.55, p.stun * Math.sin(p.t * 7) * 0.12); head.bend(-a * 0.3 + p.stun * 0.35, w * 0.4 + Math.sin(p.t * 0.6) * 0.22 * (1 - w), 0); jaw.bend(Math.max(a * 0.5, p.stun * 0.3, w * 0.35, Math.max(0, Math.sin(p.t * 0.9) - 0.93) * 4));
    L.up.bend(-0.55 + w * 0.3 + p.stun * 0.4, 0, 0.2); L.fore.bend(-0.75 + a * 0.4, -0.2, 0); L.hand.bend(1.1); R.up.bend(-0.5 - w * 2.3 - a * 0.9 + p.stun * 0.5, 0, -0.25); R.fore.bend(-0.75 - w * 0.3 + a * 0.65); R.hand.bend(0.35 - w * 0.6 + a * 1.0);
    cape.bend(0.06 + a * 0.35 + Math.sin(p.t * 1.7) * 0.04); keys.bend(Math.sin(p.t * 2.1) * 0.12, 0, Math.sin(p.t * 1.7) * 0.14 + a * 0.5); skirt.forEach((j, i) => j.bend(Math.sin(p.t * 1.6 + i) * 0.05 + on * 0.1));
  } };
}

/** Leechling: small, patient, and full of somebody. */
function leechling(): Model {
  const hide = mat('4c2434', 4), dark = mat('2a1624', 4), belly = mat('a84c50'), gum = mat('7c2430'), wet = mat('784058', 4), full = mat('d83c38', 5);
  const root = new Joint(), segs: Joint[] = []; let j = root.joint([0, 0.2, -0.62]); segs.push(j);
  const R = [0.17, 0.25, 0.32, 0.35, 0.32, 0.28, 0.25];
  R.forEach((r, i) => { j.ball([0, 0, 0.04], [r, r * 0.86, 0.22], i % 2 ? dark : hide).ball([0, -r * 0.28, 0.05], [r * 0.84, r * 0.66, 0.2], belly).ball([0, r * 0.72, 0.04], [r * 0.35, r * 0.24, 0.13], wet); if (i > 1 && i < 6) for (const s of [1, -1]) j.ball([r * 0.93 * s, 0.02, 0.05], [0.05, 0.06, 0.06], full); if (i < R.length - 1) { j = j.joint([0, 0, 0.24]); segs.push(j); } });
  // the head is mostly an appetite
  const head = j.joint([0, 0.02, 0.2]);
  head.bar([0, 0, -0.06], [0, 0, 0.18], 0.25, 0.35, hide, 1, 12).bar([0, 0, 0.15], [0, 0, 0.2], 0.35, 0.33, belly, 1, 12).bar([0, 0, 0.19], [0, 0, 0.205], 0.29, 0.27, gum, 1, 12).ball([0, 0, 0.2], [0.14, 0.14, 0.03], black);
  for (let i = 0; i < 14; i++) { const q = i * 0.449; head.bar([Math.cos(q) * 0.28, Math.sin(q) * 0.28, 0.18], [Math.cos(q) * 0.17, Math.sin(q) * 0.17, 0.33], 0.035, 0.003, bone); if (i % 2) head.bar([Math.cos(q) * 0.17, Math.sin(q) * 0.17, 0.19], [Math.cos(q) * 0.1, Math.sin(q) * 0.1, 0.26], 0.025, 0.003, bone); }
  for (const s of [1, -1]) for (const k of [0, 1]) head.limb([[0.2 * s, 0.22 - k * 0.14, 0], [0.38 * s, 0.42 - k * 0.24, 0.04], [0.42 * s, 0.56 - k * 0.3, 0.14]], [0.035, 0.022, 0.012], wet).ball([0.42 * s, 0.57 - k * 0.3, 0.15], 0.032, full);
  return { root, w: 2.7, h: 2.1, pose(p) {
    const a = Math.sin(p.attack * Math.PI), rear = 0.3 + p.windup * 0.25 - a * 0.16 - p.stun * 0.12;
    segs.forEach((s, i) => { s.bend((i > 2 ? -rear : -0.02) + Math.sin(p.t * 3 - i * 0.7) * 0.05, Math.sin(p.t * 1.8 - i * 0.6) * 0.09 + p.stun * Math.sin(p.t * 7 + i) * 0.08, 0); const k = 1 + Math.sin(p.t * 4 - i * 0.9) * 0.05 + (p.attack ? Math.sin(p.attack * 9 + i * 0.8) * 0.06 : 0); if (!i) s.scale.setScalar(k); }); segs[0].shift(0, 0, a * 0.35);
    head.bend(rear * 2.6 + a * 0.2, Math.sin(p.t * 1.3) * 0.25 * (1 - a), 0);
  } };
}

/** Drowned Hound: it was tied up. The rope gave out before the dog did. */
function hound(): Model {
  const hide = mat('4c5c60', 1), wet = mat('28363e', 1), flesh = mat('8c5c5c'), rib = mat('c4b890', 2), weed = mat('3c6c48', 1), rope = mat('8c7448', 3), eye = mat('78f0e0', 5), gum = mat('6c2c38');
  const root = new Joint(), body = root.joint([0, 0.92, 0]);
  body.ball([0, 0, 0.28], [0.32, 0.4, 0.42], hide).ball([0, 0.06, -0.18], [0.23, 0.25, 0.4], wet).ball([0, 0.02, -0.5], [0.24, 0.28, 0.27], hide).ball([0, 0.26, 0.22], [0.2, 0.2, 0.36], wet);
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) body.limb([[0.1 * s, 0.22, 0.12 - i * 0.12], [0.29 * s - i * 0.012 * s, 0.03, 0.12 - i * 0.12], [0.12 * s, -0.22, 0.14 - i * 0.12]], [0.03, 0.035, 0.025], rib);
  for (let i = 0; i < 16; i++) { const z = 0.52 - i * 0.075, x = Math.sin(i * 4.3) * 0.09; body.bar([x, 0.36 - Math.abs(z) * 0.12, z], [x * 2.4, 0.56 - Math.abs(z) * 0.12, z - 0.17], 0.055, 0.003, i % 4 ? wet : weed); }
  for (const [x, z, n] of [[0.24, 0.3, 0.4], [-0.27, 0.12, 0.5], [0.2, -0.42, 0.34], [-0.2, 0.5, 0.3]]) body.limb([[x, 0.12, z], [x * 1.3, -0.16, z], [x * 1.15, -0.1 - n, z - 0.04]], [0.05, 0.04, 0.005], weed, 0.4);
  const neck = body.joint([0, 0.18, 0.56], [-0.3, 0, 0]); neck.limb([[0, -0.08, -0.12], [0, 0.04, 0.3]], [0.25, 0.18], hide).bar([0, 0, 0.1], [0, 0.02, 0.19], 0.25, 0.245, rope, 1, 10).ball([0, -0.23, 0.17], [0.07, 0.07, 0.07], rope);
  const cord = neck.joint([0, -0.24, 0.18]); cord.limb([[0, 0, 0], [0.05, -0.25, -0.02], [0.02, -0.5, 0.05]], [0.04, 0.04, 0.035], rope); for (const x of [-0.03, 0.02, 0.05]) cord.bar([0.02, -0.5, 0.05], [0.02 + x, -0.62, 0.06], 0.016, 0.004, rope);
  const head = neck.joint([0, 0.08, 0.36], [0.45, 0, 0]);
  head.ball([0, 0.03, 0.02], [0.19, 0.17, 0.2], hide).bar([0, 0.02, 0.1], [0, -0.03, 0.5], 0.13, 0.075, rib, 1).ball([0, 0.0, 0.5], [0.06, 0.045, 0.05], black);
  const jaw = head.joint([0, -0.08, 0.06]); jaw.bar([0, -0.03, 0], [0, -0.06, 0.4], 0.1, 0.05, rib).ball([0, 0, 0.18], [0.06, 0.02, 0.18], gum);
  for (const s of [1, -1]) { for (let i = 0; i < 5; i++) { head.bar([0.075 * s - i * 0.006 * s, -0.04, 0.2 + i * 0.07], [0.08 * s - i * 0.006 * s, -0.13 - (i === 4 ? 0.06 : 0), 0.21 + i * 0.07], 0.022, 0.003, bone); jaw.bar([0.055 * s, 0, 0.14 + i * 0.06], [0.06 * s, 0.07, 0.15 + i * 0.06], 0.018, 0.003, bone); } head.bar([0.13 * s, 0.13, -0.03], [0.24 * s, 0.14 + (s > 0 ? 0.16 : -0.1), -0.16], 0.075, 0.008, wet, 0.5).ball([0.12 * s, 0.0, 0.05], [0.09, 0.09, 0.1], flesh); }
  eyes(head, 0.095, 0.08, 0.15, 0.042, eye, false);
  const l = legs(root, 0.2, 0.86, [0.34, -0.5], 0.095, hide, wet, 3), tail = body.joint([0, 0.08, -0.7]); tail.limb([[0, 0, 0], [0.03, -0.1, -0.28], [0, -0.34, -0.42]], [0.07, 0.05, 0.006], wet);
  return { root, w: 3.2, h: 2.5, pose(p) {
    trot(l, p, 0.8); const br = Math.sin(p.t * 6), a = Math.sin(p.attack * Math.PI);
    body.shift(0, br * 0.012 - a * 0.06 + (p.anim === 'walk' ? Math.abs(Math.sin(p.walk)) * 0.08 : 0), a * 0.42).bend(a * 0.12, 0, p.stun * Math.sin(p.t * 8) * 0.12); if (a) { l[0].bend(-a * 0.7); l[1].bend(-a * 0.7); l[2].bend(a * 0.5); l[3].bend(a * 0.5); }
    neck.bend(-a * 0.15 + p.stun * 0.4 + Math.sin(p.t * 1.1) * 0.06, Math.sin(p.t * 0.8) * 0.2 * (1 - a), 0); head.bend(-a * 0.2 + br * 0.02); jaw.bend(0.12 + a * 0.75 + Math.max(0, br) * 0.12 + p.stun * 0.2); cord.bend(Math.sin(p.t * 2.2) * 0.15 - a * 0.6); tail.bend(0, Math.sin(p.t * 3) * 0.3);
  } };
}

/** Mire Crab: outgrew three shells, then found the cemetery. */
function crab(): Model {
  const shell = mat('5c3c34', 2, 0.02), dark = mat('38262a', 2), pale = mat('a07c5c', 2), stone = mat('747c80', 2, 0.35), cut = mat('343840', 2), moss = mat('4c6838', 1), eye = mat('ffc040', 5), wax = mat('d8c49a');
  const root = new Joint(), body = root.joint([0, 0.6, 0]);
  body.ball([0, 0, 0], [0.7, 0.3, 0.52], shell).ball([0, -0.1, 0.12], [0.58, 0.22, 0.44], pale).ball([0, 0.12, -0.06], [0.62, 0.26, 0.46], dark); for (let i = 0; i < 9; i++) { const q = (i - 4) * 0.36; body.bar([Math.sin(q) * 0.62, 0.02, Math.cos(q) * 0.44], [Math.sin(q) * 0.82, 0.05, Math.cos(q) * 0.6], 0.06, 0.005, shell); }
  // somebody's plot, still tended
  const plot = body.joint([0, 0.26, -0.1]); plot.ball([0, 0, 0], [0.56, 0.16, 0.4], moss);
  const slab = (x: number, z: number, h: number, w: number, lean: number) => { const g = plot.joint([x, 0.04, z], [-0.1, x * -0.4, lean]); g.box([0, h / 2, 0], [w, h, 0.13], stone).ball([0, h, 0], [w / 2, w * 0.42, 0.065], stone); for (const f of [0.075, -0.075]) g.box([0, h * 0.82, f], [0.05, 0.26, 0.02], cut).box([0, h * 0.88, f], [0.17, 0.05, 0.02], cut).box([0, h * 0.42, f], [w * 0.6, 0.035, 0.02], cut).box([0, h * 0.28, f], [w * 0.45, 0.035, 0.02], cut); };
  slab(0, -0.06, 0.78, 0.5, 0.05); slab(0.42, 0.02, 0.48, 0.32, -0.3); slab(-0.42, -0.02, 0.56, 0.32, 0.26);
  for (const [x, z, h] of [[0.2, 0.22, 0.16], [-0.18, 0.24, 0.11], [-0.28, 0.2, 0.18]]) plot.bar([x, 0.08, z], [x, 0.1 + h, z], 0.045, 0.04, wax).bar([x, 0.1 + h, z], [x, 0.2 + h, z], 0.032, 0.003, glow);
  const stalks = [1, -1].map((s) => { const j = body.joint([0.15 * s, 0.1, 0.46]); j.limb([[0, 0, 0], [0.03 * s, 0.2, 0.08]], [0.04, 0.035], pale).ball([0.03 * s, 0.24, 0.09], 0.072, eye).ball([0.03 * s, 0.24, 0.155], [0.045, 0.018, 0.02], black); return j; });
  for (const s of [1, -1]) body.limb([[0.06 * s, -0.1, 0.52], [0.1 * s, -0.2, 0.6], [0.03 * s, -0.27, 0.6]], [0.05, 0.04, 0.008], shell);
  const claw = (s: number, k: number) => { const j = body.joint([0.56 * s, 0, 0.3]); j.limb([[0, 0, 0], [0.32 * s, 0.1, 0.14], [0.3 * s, 0.1, 0.46]], [0.13 * k, 0.12 * k, 0.1 * k], shell); const h = j.joint([0.29 * s, 0.12, 0.54]); h.ball([0, 0.04 * k, 0.12 * k], [0.2 * k, 0.24 * k, 0.27 * k], shell).ball([0, 0.1 * k, 0.08 * k], [0.14 * k, 0.2 * k, 0.2 * k], pale).limb([[0, -0.08 * k, 0.26 * k], [0, -0.1 * k, 0.5 * k], [0, 0.04 * k, 0.66 * k]], [0.1 * k, 0.075 * k, 0.005], shell); const up = h.joint([0, 0.14 * k, 0.24 * k]); up.limb([[0, 0, 0], [0, 0.14 * k, 0.24 * k], [0, 0.02 * k, 0.46 * k]], [0.1 * k, 0.085 * k, 0.005], shell); for (let i = 0; i < 3; i++) up.bar([0, 0.02 * k, (0.12 + i * 0.09) * k], [0, -0.06 * k, (0.13 + i * 0.09) * k], 0.03 * k, 0.004, bone); return { j, h, up }; };
  const big = claw(-1, 1.55), small = claw(1, 0.95), l: Joint[] = [];
  for (const s of [1, -1]) [0.5, 0, -0.55].forEach((q, i) => { const j = body.joint([0.5 * s, -0.04, 0.1 - i * 0.16]), x = Math.cos(q) * s, z = Math.sin(q); j.limb([[0, 0, 0], [x * 0.42, 0.2, z * 0.42], [x * 0.68, -0.2, z * 0.68], [x * 0.74, -0.55, z * 0.76]], [0.095, 0.085, 0.06, 0.008], i % 2 ? dark : shell).ball([x * 0.42, 0.2, z * 0.42], 0.1, pale); l.push(j); });
  return { root, w: 4.4, h: 2.6, pose(p) {
    const br = Math.sin(p.t * 2), a = Math.sin(p.attack * Math.PI), on = p.anim === 'walk' ? 1 : 0, w = p.windup;
    body.shift(Math.sin(p.t * 1.1) * 0.05, br * 0.02 + w * 0.06 - p.stun * 0.12, a * 0.25).bend(-w * 0.16 + a * 0.12, 0, p.stun * Math.sin(p.t * 8) * 0.08);
    l.forEach((j, i) => j.bend(0, Math.sin(p.walk + i * 2.1) * 0.3 * on, (i < 3 ? 1 : -1) * Math.max(0, Math.cos(p.walk + i * 2.1)) * 0.25 * on));
    big.j.bend(-w * 0.75 + a * 0.35 + br * 0.03, a * 0.35, 0); big.up.bend(-0.12 - w * 0.55 + a * 0.4 - Math.max(0, Math.sin(p.t * 3)) * 0.1); small.j.bend(-w * 0.3 - a * 0.2 - br * 0.04, 0, 0); small.up.bend(-0.15 - Math.max(0, Math.sin(p.t * 5)) * 0.25); stalks.forEach((j, i) => j.bend(p.stun * 0.8 + Math.sin(p.t * 1.4 + i * 2) * 0.15, 0, Math.sin(p.t * 1.1 + i) * 0.12));
  } };
}

/** The Ferryman: the boat is part of the uniform. */
function ferryman(): Model {
  const cloak = mat('2c3840', 3), deep = mat('161e28', 3), hem = mat('48605c', 3), old = mat('a8987c', 2), hull = mat('4a3428', 3), plank = mat('6c4e38', 3), rope = mat('8c7448', 3), eye = mat('70f0e0', 5), soul = mat('8cf4e4', 5), coin = mat('d8a03c', 4), weed = mat('3c6448', 1), brass = mat('9c7434', 4);
  const root = new Joint(), boat = root.joint([0, 0.42, 0]);
  // hull, laid on ribs, with a carved stern
  for (let i = 0; i < 9; i++) { const z = (i - 4) * 0.36, w = Math.sqrt(1 - ((i - 4) / 4.7) ** 2), up = ((i - 4) / 4) ** 2 * 0.42; for (const s of [1, -1]) boat.box([0.62 * w * s, 0.08 + up, z], [0.1, 0.3, 0.4], i % 2 ? plank : hull, [0, 0, -0.35 * s]).box([0.4 * w * s, -0.1 + up, z], [0.42 * w + 0.05, 0.1, 0.4], hull, [0, 0, 0.35 * s]).box([0.68 * w * s, 0.24 + up, z], [0.13, 0.07, 0.4], plank); }
  boat.limb([[0, 0.3, 1.5], [0, 0.75, 1.72], [0, 1.2, 1.62], [0, 1.24, 1.42]], [0.13, 0.11, 0.09, 0.05], plank).limb([[0, 0.3, -1.5], [0, 0.7, -1.75], [0, 0.95, -1.7]], [0.13, 0.1, 0.04], plank);
  for (const [x, z] of [[0.66, 0.5], [-0.64, -0.3], [0.58, -0.8]]) boat.limb([[x, 0.3, z], [x * 1.15, 0.02, z], [x * 1.1, -0.28, z + 0.05]], [0.06, 0.05, 0.01], weed, 0.5);
  for (let i = 0; i < 15; i++) boat.bar([Math.sin(i * 5) * 0.28, 0.02 + (i % 3) * 0.035, 0.55 + Math.sin(i * 2.3) * 0.32], [Math.sin(i * 5) * 0.28, 0.05 + (i % 3) * 0.035, 0.55 + Math.sin(i * 2.3) * 0.32], 0.09, 0.09, coin, 1, 8);
  const lamp = boat.joint([0, 1.2, 1.42]); lamp.bar([0, 0, 0], [0, -0.12, 0], 0.015, 0.015, brass).bar([0, -0.22, 0], [0, -0.1, 0], 0.16, 0.04, brass, 1, 6).bar([0, -0.5, 0], [0, -0.22, 0], 0.13, 0.13, soul, 1, 6).bar([0, -0.56, 0], [0, -0.49, 0], 0.16, 0.16, brass, 1, 6);
  const body = boat.joint([0, 0.1, -0.3], [0.12, 0, 0]);
  body.bar([0, -0.05, 0], [0, 1.2, 0], 0.52, 0.34, cloak, 0.85, 11).ball([0, 1.35, 0.0], [0.5, 0.34, 0.36], cloak).ball([0, 1.52, -0.12], [0.4, 0.28, 0.32], deep);
  for (let i = 0; i < 12; i++) { const q = i * 0.5236; body.box([Math.sin(q) * 0.47, 0.35, Math.cos(q) * 0.4], [0.2, 0.85 + (i % 3) * 0.1, 0.05], i % 2 ? deep : cloak, [0.12, q, 0]); body.bar([Math.sin(q) * 0.5, 0.02, Math.cos(q) * 0.43], [Math.sin(q) * 0.56, -0.16 - (i % 3) * 0.06, Math.cos(q) * 0.48], 0.09, 0.01, hem, 0.5); }
  for (let i = 0; i < 9; i++) { const q = (i - 4) * 0.33; body.bar([Math.sin(q) * 0.42, 1.12 - Math.cos(q) * 0.2, 0.12 + Math.cos(q) * 0.27], [Math.sin(q) * 0.44, 1.12 - Math.cos(q) * 0.2, 0.15 + Math.cos(q) * 0.29], 0.055, 0.055, coin, 1, 8); }
  const head = body.joint([0, 1.62, 0.2], [0.18, 0, 0]);
  head.ball([0, 0.1, -0.06], [0.3, 0.33, 0.32], cloak).bar([0, 0.26, -0.18], [0, 0.42, -0.5], 0.2, 0.02, cloak).bar([0, 0.02, 0.1], [0, 0.04, 0.27], 0.27, 0.23, deep, 1, 11).bar([0, 0.02, 0.26], [0, 0.02, 0.275], 0.18, 0.18, black, 1, 11);
  head.ball([0, 0.05, 0.22], [0.13, 0.15, 0.11], old).bar([0, 0, 0.28], [0, -0.17, 0.3], 0.08, 0.05, old).ball([0, 0.02, 0.335], [0.018, 0.032, 0.015], black);
  for (const s of [1, -1]) head.ball([0.055 * s, 0.07, 0.315], [0.04, 0.04, 0.03], black).ball([0.055 * s, 0.07, 0.338], 0.022, eye);
  for (let i = -2; i <= 2; i++) head.limb([[i * 0.045, -0.13, 0.28], [i * 0.06, -0.34, 0.31], [i * 0.045, -0.52 + Math.abs(i) * 0.07, 0.25]], [0.03, 0.025, 0.004], weed);
  const arm = (s: number) => { const up = body.joint([0.42 * s, 1.36, 0.06]); up.limb([[0, 0, 0], [0.12 * s, -0.4, 0.12]], [0.17, 0.15], cloak); const fore = up.joint([0.12 * s, -0.4, 0.12]); fore.bar([0, 0.04, 0], [0, -0.36, 0.08], 0.13, 0.2, cloak, 1, 9).limb([[0, -0.3, 0.07], [0, -0.52, 0.12]], [0.04, 0.035], old); const hand = fore.joint([0, -0.55, 0.13]); hand.ball([0, 0, 0], 0.065, old); for (const t of [-1, 0, 1]) hand.limb([[t * 0.03, -0.03, 0.02], [t * 0.05, -0.13, 0.06], [t * 0.045, -0.2, 0.03]], [0.022, 0.018, 0.004], old); return { up, fore, hand }; };
  const L = arm(1), R = arm(-1);
  const oar = R.hand.joint([0, 0, 0.02]); oar.bar([0, -1.0, 0], [0, 1.7, 0], 0.045, 0.045, plank).box([0, 1.9, 0], [0.36, 0.75, 0.06], hull).box([0, 2.0, 0.035], [0.05, 0.4, 0.02], rope).bar([0, 0.35, 0], [0, 0.6, 0], 0.06, 0.06, rope).ball([0, -1.0, 0], 0.08, brass);
  // passengers who have paid
  const souls = [0, 1, 2].map((i) => { const j = body.joint([0, 1.25, 0]); j.ball([0, 0, 0.95], [0.13, 0.15, 0.12], soul).limb([[0, 0, 0.9], [-0.18, -0.06, 0.86], [-0.36, 0.02, 0.74]], [0.1, 0.06, 0.004], soul); for (const s of [1, -1]) j.ball([0.05 * s, 0.02, 1.06], [0.03, 0.045, 0.03], black); j.ball([0, -0.07, 1.06], [0.025, 0.045, 0.02], black); return { j, i }; });
  return { root, w: 5, h: 4.6, pose(p) {
    const a = Math.sin(p.attack * Math.PI), br = Math.sin(p.t * 1.3), w = p.windup;
    boat.shift(0, br * 0.06 + 0.05, a * 0.25).bend(Math.sin(p.t * 0.9) * 0.05 + a * 0.12 + p.stun * Math.sin(p.t * 6) * 0.05, 0, Math.sin(p.t * 1.1) * 0.05); body.bend(a * 0.4 - w * 0.16 + p.stun * 0.35, a * 0.4, 0); head.bend(-w * 0.2 + p.stun * 0.35, Math.sin(p.t * 0.5) * 0.22 * (1 - w), 0);
    L.up.bend(-0.5 - w * 1.4, 0, 0.12 + w * 0.3); L.fore.bend(-0.7 + w * 0.4); L.hand.bend(-w * 0.8 + Math.sin(p.t * 6) * 0.1 * w); R.up.bend(-0.75 - a * 1.5 - w * 0.4, 0, -0.2); R.fore.bend(-0.55 + a * 0.4); R.hand.bend(1.15 + a * 1.5 - w * 0.2); lamp.bend(Math.sin(p.t * 1.9) * 0.2, 0, Math.sin(p.t * 1.4) * 0.2);
    souls.forEach(({ j, i }) => { j.bend(0, p.t * (0.9 + w * 2.4) + i * 2.09, 0).shift(0, Math.sin(p.t * 1.7 + i * 2) * 0.22, 0); });
  } };
}

/** One of the Lich Skull's former employees. Works for whoever is holding the skull. */
export function recruit(): Model {
  const rib = mat('dccca0', 2), old = mat('a08c68', 2), rag = mat('5c2c30', 3), blade = mat('8c7c74', 4), eye = mat('78f0e0', 5);
  const root = new Joint(), hips = root.joint([0, 0.72, 0]); hips.ball([0, 0, 0], [0.15, 0.08, 0.1], old).box([0, -0.1, 0.06], [0.22, 0.26, 0.05], rag).box([0, -0.12, -0.08], [0.2, 0.3, 0.05], rag);
  const l = [1, -1].map((s) => { const j = hips.joint([0.1 * s, -0.03, 0]); j.limb([[0, 0, 0], [0.02 * s, -0.33, 0.06], [0.02 * s, -0.64, -0.02]], [0.055, 0.045, 0.035], rib).ball([0.02 * s, -0.67, 0.05], [0.05, 0.035, 0.11], rib); return j; });
  const body = hips.joint([0, 0.08, 0], [0.15, 0, 0]); body.limb([[0, 0, -0.03], [0, 0.48, -0.03]], [0.045, 0.04], old); for (let i = 0; i < 3; i++) for (const s of [1, -1]) body.limb([[0, 0.18 + i * 0.11, -0.06], [0.16 * s, 0.17 + i * 0.11, 0], [0.02 * s, 0.14 + i * 0.11, 0.14]], [0.026, 0.028, 0.022], rib); body.bar([-0.22, 0.48, 0], [0.22, 0.48, 0], 0.045, 0.045, rib);
  const head = body.joint([0, 0.55, 0.03]); head.ball([0, 0.13, 0], [0.15, 0.15, 0.16], rib).box([0, 0, 0.08], [0.14, 0.09, 0.12], rib); for (const s of [1, -1]) head.ball([0.06 * s, 0.12, 0.125], [0.045, 0.048, 0.04], black).ball([0.06 * s, 0.12, 0.155], 0.022, eye);
  const arm = (s: number) => { const j = body.joint([0.23 * s, 0.47, 0]); j.limb([[0, 0, 0], [0.05 * s, -0.27, 0.02], [0.03 * s, -0.45, 0.2]], [0.045, 0.036, 0.035], rib); return j; }, L = arm(1), R = arm(-1);
  R.limb([[-0.03, -0.45, 0.14], [-0.03, -0.42, 0.3]], [0.03, 0.03], old).plate([[0, -0.05], [0.75, -0.07], [0.86, 0.04], [0, 0.05]], 0.04, blade, [-0.03, -0.41, 0.28], [0, -Math.PI / 2, 0]);
  return { root, w: 2.4, h: 2.1, pose(p) { const a = Math.sin(p.attack * Math.PI), on = p.anim === 'walk' ? Math.sin(p.walk) : 0; l.forEach((j, i) => j.bend(on * (i ? -0.95 : 0.95))); hips.shift(0, Math.abs(on) * 0.09, 0); body.bend(0.1 + a * 0.5, a * 0.4, 0); head.bend(-0.1 + Math.sin(p.t * 11) * 0.1); L.bend(-0.4 - on * 0.7); R.bend(-2.2 * (1 - a) + a * 0.3, 0, -0.1); } };
}

export const BEASTS: Record<FoeId, () => Model> = {
  cutpurse: () => sized(rat(), 0.86, 2.4, 1.7), spindle: spider, phial, knucklebone, watchman: () => sized(watchman(), 1.12, 5.2, 4.6), leechling, hound, crab, wisp, ferryman: () => sized(ferryman(), 1.12, 5.6, 5.1), cairn, crow, cap: bailiff, toad, moth,
};
