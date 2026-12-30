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

/** Tithe Rat: large, employed, and carrying the paperwork. */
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

/** Graveback: a spider that took the plot and kept the stone. */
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

/** Lamp Usher: shows you to your seat. It is a coffin. */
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

export const BEASTS: Record<FoeId, () => Model> = { mossling: rat, hog: spider, cairn, wisp, crow, cap: bailiff, toad, moth };
