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

/** Bogsnout: a mire boar with a living mane. */
function boar(): Model {
  const fur = mat('6a4a34', 1, 0.12), dark = mat('3c2a28', 1), snout = mat('b87868'), moss = mat('6c9a2c', 1), red = mat('ff5a30', 5), cap = mat('c8402c'), pale = mat('e8d4a8');
  const root = new Joint(), body = root.joint([0, 0.58, 0]);
  body.ball([0, 0, -0.18], [0.32, 0.33, 0.44], fur).ball([0, 0.13, 0.2], [0.35, 0.38, 0.36], fur);
  for (let i = 0; i < 15; i++) { const z = 0.52 - i * 0.075, y = 0.4 + Math.sin((i / 14) * 2.6 + 0.35) * 0.12 - i * 0.012, l = 0.26 * Math.sin(((i + 2) / 17) * 3.1); for (const s of [-1, 0, 1]) { const w = Math.sin(i * 12.9 + s * 7.7); body.bar([s * 0.1, y - 0.08 - Math.abs(s) * 0.05, z], [s * 0.2 + w * 0.09, y + l * (0.95 + w * 0.3) - Math.abs(s) * 0.1, z - 0.15 + w * 0.08], 0.095, 0.004, w > -0.5 ? moss : dark); } }
  for (const [x, y, z, k] of [[0.2, 0.42, -0.12, 1], [0.27, 0.3, -0.3, 0.7], [-0.22, 0.4, 0.02, 0.8]]) body.bar([x, y - 0.1, z], [x * 1.2, y + 0.08 * k, z], 0.035, 0.03, pale).ball([x * 1.2, y + 0.1 * k, z], [0.12 * k, 0.065 * k, 0.12 * k], cap);
  const tail = body.joint([0, 0.08, -0.58]); tail.limb([[0, 0, 0], [0.05, 0.08, -0.1], [0, -0.02, -0.2]], [0.04, 0.03, 0.02], fur).ball([0, -0.05, -0.22], 0.055, dark);
  const head = body.joint([0, 0.08, 0.5], [0.22, 0, 0]);
  head.ball([0, 0, 0.06], [0.25, 0.25, 0.28], fur).bar([0, -0.05, 0.2], [0, -0.1, 0.5], 0.17, 0.115, fur).ball([0, -0.09, 0.5], [0.13, 0.105, 0.05], snout).ball([0.045, -0.09, 0.545], [0.025, 0.035, 0.02], black).ball([-0.045, -0.09, 0.545], [0.025, 0.035, 0.02], black);
  head.ball([0, -0.21, 0.28], [0.12, 0.07, 0.2], dark);
  for (const s of [1, -1]) {
    head.limb([[0.11 * s, -0.18, 0.34], [0.26 * s, -0.16, 0.44], [0.29 * s, 0.04, 0.5], [0.23 * s, 0.17, 0.48]], [0.052, 0.05, 0.032, 0.006], bone);
    head.limb([[0.1 * s, -0.14, 0.4], [0.17 * s, -0.06, 0.5], [0.15 * s, 0.03, 0.51]], [0.035, 0.026, 0.005], bone);
    head.bar([0.17 * s, 0.15, -0.02], [0.33 * s, 0.33, -0.08], 0.1, 0.01, dark, 0.45).bar([0.06 * s, 0.13, 0.27], [0.2 * s, 0.17, 0.2], 0.05, 0.05, dark);
  }
  eyes(head, 0.14, 0.07, 0.27, 0.045, red, false);
  const l = legs(root, 0.2, 0.42, [0.24, -0.38], 0.105, dark, black, 0);
  return { root, w: 2.4, h: 2.1, pose(p) {
    trot(l, p, 0.7); const br = Math.sin(p.t * 3), a = Math.sin(p.attack * Math.PI);
    body.shift(0, br * 0.012 + (p.anim === 'walk' ? Math.abs(Math.sin(p.walk)) * 0.05 : 0), 0).bend(a * 0.18 - p.windup * 0.12, 0, p.stun * Math.sin(p.t * 8) * 0.1);
    head.bend(br * 0.05 - a * 0.65 + p.windup * 0.4 + p.stun * 0.4, Math.sin(p.t * 0.9) * 0.15 * (1 - a), 0); tail.bend(0, Math.sin(p.t * 7) * 0.5, 0);
    if (p.windup) l[0].bend(-0.5 + Math.sin(p.t * 14) * 0.45);
  } };
}

/** Bramblehog: a thicket that learned to charge. */
function hog(): Model {
  const fur = mat('7a5238', 1), face = mat('c89a68', 1), thorn = mat('4a2c34', 1), tip = mat('d85a48', 1), leaf = mat('5c8a2c', 1), berry = mat('c42c4c'), eye = mat('ffd040', 5);
  const root = new Joint(), body = root.joint([0, 0.42, 0]), back = body.joint([0, 0.06, -0.06]);
  body.ball([0, 0, -0.05], [0.4, 0.32, 0.5], fur);
  for (let i = 0; i < 62; i++) {
    const v = 1 - (i + 0.5) / 62, q = i * 2.39996, up = 0.12 + v * 0.88, r = Math.sqrt(1 - up * up), x = Math.cos(q) * r, z = Math.sin(q) * r - 0.18;
    const len = 0.36 + 0.22 * ((i * 7) % 5) / 5, a: V = [x * 0.34, up * 0.27, z * 0.42], b: V = [x * (0.34 + len), up * (0.27 + len), z * (0.42 + len) - 0.16], m: V = [a[0] + (b[0] - a[0]) * 0.72, a[1] + (b[1] - a[1]) * 0.72, a[2] + (b[2] - a[2]) * 0.72];
    back.bar(a, m, 0.055, 0.026, thorn, 1, 5).bar(m, b, 0.026, 0.002, i % 3 ? mat('b88a5c', 1) : tip, 1, 5);
    if (i % 9 === 4) back.ball(m, 0.055, berry); if (i % 7 === 2) back.ball(m, [0.1, 0.035, 0.07], leaf, [x, q, z]);
  }
  const head = body.joint([0, 0.02, 0.42], [0.1, 0, 0]);
  head.ball([0, 0, 0.05], [0.24, 0.22, 0.24], face).bar([0, -0.03, 0.15], [0, -0.02, 0.48], 0.15, 0.05, face).ball([0, 0, 0.49], [0.062, 0.055, 0.05], black);
  head.ball([0, -0.13, 0.22], [0.1, 0.035, 0.16], black); for (const x of [-0.07, -0.025, 0.03, 0.075]) head.bar([x, -0.09, 0.32 - Math.abs(x)], [x, -0.17, 0.34 - Math.abs(x)], 0.022, 0.002, bone);
  for (const s of [1, -1]) { head.ball([0.18 * s, 0.16, 0.0], [0.09, 0.1, 0.04], thorn).bar([0.04 * s, 0.1, 0.24], [0.19 * s, 0.17, 0.17], 0.045, 0.045, thorn); }
  eyes(head, 0.125, 0.06, 0.235, 0.05, eye);
  const l = legs(root, 0.25, 0.3, [0.26, -0.32], 0.1, fur, face);
  return { root, w: 2.8, h: 2.2, pose(p) {
    trot(l, p); const br = Math.sin(p.t * 2.6), a = Math.sin(p.attack * Math.PI), bristle = 1 + br * 0.02 + p.windup * (0.16 + Math.sin(p.t * 40) * 0.03);
    back.scale.setScalar(bristle); body.bend(a * 0.3 - p.windup * 0.1, 0, p.stun * Math.sin(p.t * 8) * 0.12).shift(0, -p.windup * 0.06, a * 0.1); head.bend(p.windup * 0.45 + a * 0.2 + br * 0.04 + p.stun * 0.4, Math.sin(p.t * 1.1) * 0.2 * (1 - p.windup), 0);
  } };
}

/** Cairnback: a tortoise old enough to be a landmark. */
function cairn(): Model {
  const hide = mat('6c7060', 2, 0.1), stone = mat('80848a', 2, 0.55), slab = mat('8c9092', 2, 0.42), belly = mat('a89a74', 2), rune = mat('58e8d8', 5);
  const root = new Joint(), body = root.joint([0, 0.52, 0]);
  body.ball([0, 0, 0], [0.52, 0.2, 0.62], belly).ball([0, 0.13, -0.02], [0.6, 0.36, 0.68], stone);
  for (let i = 0; i < 11; i++) { const q = (i / 11) * 6.283; body.ball([Math.sin(q) * 0.55, 0.07, Math.cos(q) * 0.62], [0.17, 0.12, 0.17], stone, [0, q, 0]); }
  for (const [x, z, h, r, tx, tz] of [[0, -0.02, 0.86, 0.17, 0.08, -0.1], [0.3, 0.12, 0.52, 0.13, -0.32, 0.2], [-0.31, 0.06, 0.6, 0.13, 0.28, 0.12], [0.2, -0.34, 0.5, 0.12, -0.22, -0.35], [-0.2, -0.36, 0.42, 0.13, 0.2, -0.3]]) {
    const at: V = [x, 0.36 + h * 0.36, z]; body.box(at, [r * 1.7, h, r * 1.15], slab, [tz, x * 2, tx]).box([at[0] - tx * h * 0.5, at[1] + h * 0.47, at[2] + tz * h * 0.5], [r * 1.3, r * 0.7, r * 1.2], slab, [tz + 0.3, x, tx + 0.35]);
  }
  body.box([0.02, 0.78, 0.09], [0.035, 0.24, 0.04], rune, [-0.1, 0, 0.08]).box([0.06, 0.82, 0.09], [0.13, 0.035, 0.04], rune, [-0.1, 0, 0.7]).box([-0.3, 0.66, 0.15], [0.1, 0.035, 0.04], rune, [0.1, 0, 0.6]).box([0.29, 0.62, 0.22], [0.03, 0.14, 0.04], rune, [0.2, 0, -0.3]);
  const neck = body.joint([0, 0.02, 0.55], [-0.2, 0, 0]);
  neck.limb([[0, 0, -0.1], [0, 0.03, 0.16], [0, 0.14, 0.34]], [0.19, 0.155, 0.15], hide);
  const head = neck.joint([0, 0.16, 0.38], [0.2, 0, 0]);
  head.ball([0, 0.02, 0.05], [0.18, 0.16, 0.22], hide).bar([0, 0, 0.18], [0, -0.06, 0.4], 0.13, 0.05, belly, 1).bar([0, -0.05, 0.36], [0, -0.17, 0.38], 0.055, 0.004, bone).ball([0, -0.1, 0.12], [0.13, 0.05, 0.17], belly);
  for (const s of [1, -1]) head.bar([0.06 * s, 0.14, 0.2], [0.2 * s, 0.13, 0.06], 0.05, 0.06, stone).bar([0.13 * s, 0.13, -0.05], [0.22 * s, 0.24, -0.16], 0.05, 0.005, stone);
  eyes(head, 0.13, 0.06, 0.18, 0.045, rune, false);
  const l = legs(root, 0.4, 0.42, [0.36, -0.38], 0.17, hide, hide);
  return { root, w: 3, h: 2.5, pose(p) {
    trot(l, p, 0.3); const br = Math.sin(p.t * 1.7), a = Math.sin(p.attack * Math.PI);
    body.shift(0, br * 0.014 + p.windup * 0.05, 0).bend(-p.windup * 0.26 + a * 0.2, 0, p.stun * Math.sin(p.t * 7) * 0.08); neck.bend(-a * 0.2 + p.windup * 0.2, Math.sin(p.t * 0.6) * 0.25 * (1 - p.windup), 0).shift(0, 0, a * 0.24 - p.windup * 0.16 - p.stun * 0.1); head.bend(br * 0.06 + p.stun * 0.4);
    if (p.windup) for (const j of [l[0], l[1]]) j.bend(-0.55);
  } };
}

/** Lampwisp: a lost lantern, and what moved in. */
function wisp(): Model {
  const cloak = mat('38508c', 3), pale = mat('6c9cc8', 3), claw = mat('a8e0e8', 5), flame = mat('ffb040', 5), hot = mat('fff0a8', 5);
  const root = new Joint(), body = root.joint([0, 1.08, 0]);
  body.bar([0, 0.4, -0.03], [0, 0.62, -0.05], 0.29, 0.07, iron, 1, 8).bar([0, 0.6, -0.05], [0, 0.72, -0.05], 0.05, 0.04, iron).bar([0, 0.37, -0.03], [0, 0.41, -0.03], 0.32, 0.32, iron, 1, 8).bar([0, -0.27, 0], [0, -0.2, 0], 0.33, 0.33, iron, 1, 8);
  for (let i = 0; i < 6; i++) { const q = i * 1.047 + 0.5236; body.bar([Math.sin(q) * 0.3, -0.24, Math.cos(q) * 0.3], [Math.sin(q) * 0.3, 0.38, Math.cos(q) * 0.3 - 0.03], 0.017, 0.017, iron); }
  for (let i = 0; i < 4; i++) { const q = i * 1.57 + 0.78; body.bar([Math.sin(q) * 0.27, 0.42, Math.cos(q) * 0.27 - 0.03], [Math.sin(q) * 0.42, 0.55, Math.cos(q) * 0.42 - 0.03], 0.05, 0.004, iron); }
  const skull = body.joint([0, 0, 0]);
  skull.ball([0, 0.05, 0.02], [0.25, 0.23, 0.22], flame).ball([0, -0.13, 0.08], [0.16, 0.11, 0.14], hot).bar([0, 0.18, -0.02], [0, 0.36, -0.05], 0.14, 0.01, hot);
  for (const s of [1, -1]) skull.ball([0.105 * s, 0.05, 0.215], [0.075, 0.09, 0.05], black, [0, 0, -0.4 * s]);
  skull.ball([0, -0.13, 0.215], [0.1, 0.05, 0.03], black).bar([0, 0, 0.21], [0, 0.03, 0.19], 0.025, 0.005, black);
  const tails: Joint[] = [];
  body.ball([0, -0.33, 0], [0.31, 0.16, 0.27], cloak);
  for (let i = 0; i < 9; i++) { const q = i * 0.698, j = body.joint([Math.sin(q) * 0.2, -0.32, Math.cos(q) * 0.18]), l = 0.42 + 0.16 * ((i * 4) % 3); j.limb([[0, 0, 0], [Math.sin(q) * 0.1, -l * 0.55, Math.cos(q) * 0.08], [Math.sin(q) * 0.02, -l, Math.cos(q) * 0.02 - 0.08]], [0.14, 0.1, 0.004], i % 2 ? cloak : pale, 0.5); tails.push(j); }
  const arms = [1, -1].map((s) => { const j = body.joint([0.26 * s, -0.3, 0.06]); j.limb([[0, 0, 0], [0.25 * s, -0.1, 0.06], [0.33 * s, 0.05, 0.3]], [0.075, 0.05, 0.05], cloak); for (const t of [-1, 0, 1]) j.limb([[0.33 * s, 0.05, 0.3], [(0.33 + t * 0.08) * s, 0.12, 0.43], [(0.32 + t * 0.09) * s, 0.02, 0.54]], [0.035, 0.026, 0.003], claw); return j; });
  return { root, w: 2.2, h: 2.4, pose(p) {
    const a = Math.sin(p.attack * Math.PI), f = Math.sin(p.t * 2.4);
    body.shift(0, f * 0.07, a * 0.1).bend(0.08 + a * 0.35 - p.windup * 0.2, 0, Math.sin(p.t * 1.7) * 0.08 + p.stun * Math.sin(p.t * 9) * 0.2); skull.scale.setScalar(1 + Math.sin(p.t * 17) * 0.025 + p.windup * 0.12); skull.bend(0, Math.sin(p.t * 0.8) * 0.3, 0);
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

/** Gulpcap: a toadstool with an appetite. */
function cap(): Model {
  const red = mat('9c2c4c'), top = mat('c84858'), spot = mat('f0dca8'), gill = mat('4c2438'), stem = mat('d8c498'), shade = mat('a88c6c'), eye = mat('c8f048', 5), tongue = mat('c85878');
  const root = new Joint(), body = root.joint([0, 0.52, 0]);
  body.ball([0, 0, 0], [0.42, 0.42, 0.38], stem).ball([0, -0.17, 0], [0.45, 0.25, 0.4], shade).ball([0, -0.06, 0.27], [0.32, 0.2, 0.16], black).ball([0, -0.15, 0.33], [0.16, 0.07, 0.13], tongue).limb([[0, -0.15, 0.4], [0.04, -0.24, 0.52], [0.06, -0.38, 0.5]], [0.1, 0.09, 0.04], tongue);
  for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.072, z = 0.43 - x * x * 0.9; body.bar([x, 0.13 - x * x * 0.9, z - 0.02], [x * 0.96, (i % 2 ? 0.02 : -0.05) - x * x * 0.4, z + 0.03], 0.042, 0.003, bone); if (i % 2) body.bar([x, -0.25 + x * x * 0.6, z - 0.01], [x, -0.14 + x * x * 0.5, z + 0.03], 0.04, 0.003, bone); }
  const hat = body.joint([0, 0.45, -0.1], [-0.36, 0, 0]);
  hat.ball([0, 0, 0], [0.66, 0.13, 0.64], gill);
  for (let i = 0; i < 18; i++) { const q = i * 0.349; hat.ball([Math.sin(q) * 0.6, 0.03, Math.cos(q) * 0.58], [0.14, 0.1, 0.14], red); }
  hat.ball([0, 0.08, 0], [0.7, 0.42, 0.68], red).ball([0, 0.26, -0.03], [0.5, 0.32, 0.48], top).ball([0.04, 0.5, -0.08], [0.2, 0.16, 0.2], top);
  for (const [q, y, r] of [[0.3, 0.3, 0.13], [1.5, 0.2, 0.11], [2.6, 0.34, 0.12], [3.7, 0.22, 0.14], [4.7, 0.36, 0.1], [5.6, 0.2, 0.12], [0.9, 0.49, 0.07], [3.2, 0.5, 0.09]]) { const k = Math.sqrt(1 - Math.min(0.96, ((y - 0.08) / 0.46) ** 2)); hat.ball([Math.sin(q) * 0.67 * k, y, Math.cos(q) * 0.65 * k], [r, r * 0.55, r], spot, [Math.cos(q) * 0.9, 0, -Math.sin(q) * 0.9]); }
  for (const s of [1, -1]) body.ball([0.17 * s, 0.25, 0.3], [0.125, 0.1, 0.07], black);
  eyes(body, 0.165, 0.25, 0.355, 0.075, eye);
  const arms = [1, -1].map((s) => { const j = body.joint([0.38 * s, 0.05, 0.02]); j.limb([[0, 0, 0], [0.24 * s, -0.16, 0.02], [0.26 * s, -0.42, 0.14]], [0.085, 0.065, 0.1], shade); for (const t of [-1, 0, 1]) j.bar([(0.26 + t * 0.05) * s, -0.46, 0.18], [(0.26 + t * 0.09) * s, -0.58, 0.29], 0.036, 0.004, gill); return j; });
  const l = [1, -1].map((s) => { const j = root.joint([0.19 * s, 0.26, 0]); j.bar([0, 0.04, 0], [0.03 * s, -0.18, 0.02], 0.13, 0.11, shade).ball([0.03 * s, -0.2, 0.07], [0.14, 0.075, 0.2], shade); return j; });
  return { root, w: 2.5, h: 2.3, pose(p) {
    const a = Math.sin(p.attack * Math.PI), br = Math.sin(p.t * 2.8);
    body.scale.set(1 - br * 0.018 + p.windup * 0.1, 1 + br * 0.025 - p.windup * 0.1, 1 - br * 0.018 + p.windup * 0.1); body.shift(0, p.anim === 'walk' ? Math.abs(Math.sin(p.walk)) * 0.07 : 0, a * 0.18).bend(a * 0.42 - p.windup * 0.25, 0, p.stun * Math.sin(p.t * 8) * 0.15 + (p.anim === 'walk' ? Math.sin(p.walk) * 0.12 : 0));
    hat.bend(-a * 0.35 - p.windup * 0.3 + br * 0.03, 0, Math.sin(p.t * 1.4) * 0.05); arms.forEach((j, i) => j.bend(-a * 1.6 - p.windup * 1.9 + br * 0.1, 0, (i ? -1 : 1) * p.windup * 0.5)); l.forEach((j, i) => j.bend(p.anim === 'walk' ? Math.sin(p.walk + i * 3.14) * 0.6 : 0));
  } };
}

/** The Toll Toad: the gate grew into it, or it grew into the gate. */
function toad(): Model {
  const hide = mat('5c7a30', 0, 0.15), dark = mat('3a5428', 0, 0.3), belly = mat('c8b070'), wart = mat('90a848'), eye = mat('ffb428', 5), stone = mat('80807c', 2, 0.4), roof = mat('8c3c30', 3), chain = mat('4a4c5c', 4), gold = mat('e0a838', 4), gum = mat('7c3440');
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
    head.ball([0.46 * s, 0.4, 0.22], [0.29, 0.29, 0.28], hide).ball([0.49 * s, 0.4, 0.35], [0.21, 0.2, 0.18], eye).ball([0.5 * s, 0.39, 0.52], [0.13, 0.05, 0.04], black);
    head.ball([0.46 * s, 0.57, 0.34], [0.29, 0.12, 0.24], dark, [0.25, 0, 0.32 * s]).bar([0.4 * s, 0.6, 0.2], [0.58 * s, 0.98, 0.02], 0.1, 0.006, dark).bar([0.62 * s, 0.5, 0.15], [0.9 * s, 0.76, 0], 0.08, 0.006, dark).ball([0.13 * s, 0.17, 0.69], [0.05, 0.035, 0.03], black);
  }
  head.bar([0, 0.1, 0.72], [0, -0.02, 0.76], 0.02, 0.02, gold);
  const gate = body.joint([0, 0.62, -0.62], [-0.14, 0, 0.07]);
  for (const s of [1, -1]) { for (let i = 0; i < 4; i++) gate.box([0.5 * s + (i % 2) * 0.02, 0.14 + i * 0.27, 0], [0.3, 0.26, 0.32], stone, [0, i * 0.12, 0]); gate.box([0.5 * s, 1.17, 0], [0.4, 0.13, 0.42], stone); gate.limb([[0.42 * s, 0.75, 0.2], [0.2 * s, 0.5, 0.32], [0, 0.42, 0.34]], [0.035, 0.035, 0.035], chain); }
  gate.box([0, 1.31, 0], [1.55, 0.17, 0.34], wood);
  gate.box([0, 1.55, 0.2], [1.72, 0.08, 0.52], roof, [0.62, 0, 0]).box([0, 1.55, -0.2], [1.72, 0.08, 0.52], roof, [-0.62, 0, 0]).box([0, 1.7, 0], [1.8, 0.1, 0.12], wood);
  const lamp = gate.joint([0, 1.23, 0.02]); lamp.bar([0, 0, 0], [0, -0.16, 0], 0.02, 0.02, chain).bar([0, -0.26, 0], [0, -0.14, 0], 0.2, 0.05, chain, 1, 6).bar([0, -0.58, 0], [0, -0.26, 0], 0.15, 0.15, glow, 1, 6).bar([0, -0.64, 0], [0, -0.57, 0], 0.19, 0.19, chain, 1, 6);
  const front = [1, -1].map((s) => { const j = body.joint([0.72 * s, -0.12, 0.34]); j.limb([[0, 0, 0], [0.24 * s, -0.36, 0.08], [0.1 * s, -0.78, 0.26]], [0.27, 0.19, 0.15], hide); for (const t of [-1, 0, 1]) j.limb([[0.1 * s, -0.84, 0.28], [0.1 * s + t * 0.24, -0.88, 0.62 - Math.abs(t) * 0.1]], [0.1, 0.085], dark); return j; });
  for (const s of [1, -1]) { root.ball([0.88 * s, 0.52, -0.45], [0.38, 0.5, 0.62], hide, [0, 0, 0.2 * s]).limb([[0.95 * s, 0.14, -0.5], [1.05 * s, 0.1, 0.15]], [0.17, 0.13], dark); for (const t of [-1, 0, 1]) root.limb([[1.05 * s, 0.09, 0.15], [1.05 * s + t * 0.2, 0.07, 0.42]], [0.085, 0.075], dark); }
  return { root, w: 4.4, h: 4.5, pose(p) {
    const a = Math.sin(p.attack * Math.PI), br = Math.sin(p.t * 1.9);
    body.shift(0, br * 0.02 + p.windup * 0.16 - a * 0.14, a * 0.25).bend(-p.windup * 0.24 + a * 0.2, 0, p.stun * Math.sin(p.t * 6) * 0.06); head.bend(br * 0.03 - p.windup * 0.12 + p.stun * 0.25, Math.sin(p.t * 0.5) * 0.12, 0);
    jaw.bend(0.03 + Math.max(p.windup * 0.42, a * 0.5, p.stun * 0.2) + br * 0.015); front[0].bend(-p.windup * 1.35 + a * 0.3); front[1].bend(-p.windup * 1.1 + a * 0.3); lamp.bend(Math.sin(p.t * 2.3) * 0.16 + a * 0.6, 0, Math.sin(p.t * 1.7) * 0.2);
  } };
}

/** The Lamplighter Moth. */
function moth(): Model {
  const fur = mat('c8a880', 1), ruff = mat('ecdcb4', 1), dark = mat('3c2848', 1), wing = mat('8c4c9c', 1), pale = mat('d090c0', 1), rim = mat('4c2c64', 1), eye = mat('ff9c3c', 5), spot = mat('ffc848', 5), shell = mat('4c3448', 2);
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

export const BEASTS: Record<FoeId, () => Model> = { mossling: boar, hog, cairn, wisp, crow, cap, toad, moth };
