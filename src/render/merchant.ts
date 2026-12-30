import { dodger, type Bar } from './dodge';
import { limber } from './limber';
import { bottle, jar, skull, trap } from './props';
import * as THREE from 'three';
import { Joint, mat, type Model, type Pose } from './rig';
import { ACTS, STROKE } from './acts';

/** How far his arms reach, 1 being ordinary. Everything he does with his hands follows it. */
const REACH = 1.2;
/** How much of an ear gesture gets through: they are gristle, not sails. */
const STIFF = 0.45;
/** Ear length and breadth, 1 being nearly a head and a half wide. */
const EARS = 0.74;
/** Big hands, for lifting other people's property. */
const HANDS = 1.16;

/** A carved solid from rings of [height, half width, front, back], bottom to top: flat planes and corners, where balls would look inflated. */
function carved(rings: [number, number, number, number][]) {
  // where the corners fall round a ring: broad across the front, cut at the temples
  const round: [number, number][] = [[0, 1], [0.55, 0.94], [0.92, 0.55], [1, 0], [0.86, -0.6], [0.45, -0.96], [0, -1], [-0.45, -0.96], [-0.86, -0.6], [-1, 0], [-0.92, 0.55], [-0.55, 0.94]];
  const at = ([y, w, f, b]: [number, number, number, number], i: number) => { const [x, z] = round[i % round.length]; return [x * w, y, (f + b) / 2 + (z * (f - b)) / 2]; };
  const v: number[] = [];
  for (let r = 1; r < rings.length; r++) for (let i = 0; i < round.length; i++) { const a = at(rings[r - 1], i), b = at(rings[r - 1], i + 1), c = at(rings[r], i + 1), d = at(rings[r], i); v.push(...a, ...b, ...c, ...a, ...c, ...d); }
  for (const [k, up] of [[0, false], [rings.length - 1, true]] as const) { const [y, , f, b] = rings[k]; for (let i = 0; i < round.length; i++) { const p = at(rings[k], i), q = at(rings[k], i + 1), m = [0, y, (f + b) / 2]; v.push(...(up ? [...p, ...q, ...m] : [...q, ...p, ...m])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}

/** Facets out from a ridge: bridge, barbs either side, tip. */
function arrowhead() {
  const top = [0, 0.066, 0.13], ridge = [0, 0.002, 0.24], tip = [0, -0.088, 0.262], under = [0, -0.04, 0.16], v: number[] = [];
  for (const s of [1, -1]) {
    const brow = [0.02 * s, 0.056, 0.118], barb = [0.074 * s, -0.034, 0.15];
    const tri = (a: number[], b: number[], c: number[]) => v.push(...(s > 0 ? [...a, ...b, ...c] : [...a, ...c, ...b]));
    tri(top, ridge, brow); tri(brow, ridge, barb); tri(ridge, tip, barb); tri(tip, under, barb); tri(under, brow, barb);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}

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

const FWD = new THREE.Vector3(0, 0, 1), QA = new THREE.Quaternion(), QB = new THREE.Quaternion();
/* The Merchant. Faces +z. Small and tight as a tumbler: narrow waist, wide back, every muscle drawn and none of it bulk, under a head too big for him. */
export function merchant(): Model {
  const skin = mat('74804e'), dark = mat('4b5634'), pale = mat('97a068'), raw = mat('8c5444'), bone = mat('c8b890', 2), leather = mat('54402e', 1), hide = mat('3c3028', 1), cloth = mat('4e3a34', 3), rag = mat('847a60', 3),
    iron = mat('5c6068', 4), rust = mat('8c8a86', 4), wood = mat('4c3626', 3), brow = mat('39422a'), lining = mat('9c4632'), snout = mat('3d5a3c'), claw = mat('6e4230'), nail = mat('2c1c18'), black = mat('0a080a'), gold = mat('b8863c', 4), eye = mat('ffc848', 5), glow = mat('ffc04a', 5);
  const root = new Joint(), hips = root.joint([0, 0.43, 0]);

  // short bowed legs, wrapped shins, broad flat feet
  const leg = (s: number) => {
    const j = root.joint([0.145 * s, 0.43, -0.02]); j.scale.setScalar(0.935);
    // the shin hangs from its own joint; the numbers below are still measured from the hip
    const shin = j.joint([0.1 * s, -0.2, 0.06]), low = shin.joint([-0.1 * s, 0.2, -0.06]);
    j.limb([[0, 0.02, 0], [0.1 * s, -0.2, 0.08]], [0.128, 0.088], hide);
    low.ball([0.1 * s, -0.2, 0.1], 0.086, dark).limb([[0.1 * s, -0.2, 0.08], [0.05 * s, -0.4, 0]], [0.082, 0.062], skin).ball([0.085 * s, -0.27, -0.01], [0.082, 0.098, 0.085], skin);
    low.bar([0.09 * s, -0.24, 0.065], [0.055 * s, -0.37, 0.01], 0.096, 0.086, rag);
    // ankles, so that a foot can lie flat whatever the knee is doing
    const ankle = low.joint([0.06 * s, -0.39, 0.01]), foot = ankle.joint([-0.06 * s, 0.39, -0.01]);
    foot.ball([0.07 * s, -0.41, 0.07], [0.1, 0.055, 0.17], dark);
    for (const t of [-1, 0, 1]) foot.bar([0.075 * s + t * 0.06, -0.42, 0.18], [0.075 * s + t * 0.085, -0.44, 0.3], 0.046, 0.026, claw).bar([0.075 * s + t * 0.085, -0.43, 0.29], [0.075 * s + t * 0.1, -0.455, 0.37], 0.024, 0.004, nail);
    return { hip: j, shin, foot, ankle };
  };
  const left = leg(1), right = leg(-1), legL = left.hip, legR = right.hip;

  hips.scale.set(0.94, 0.95, 0.93);
  const body = hips.joint([0, 0, 0], [0.2, 0, 0]);
  // the ribs turn on the waist, so he can wring himself out like a cloth; measured, like everything above the belt, from the hips
  const chest = body.joint([0, 0.2, 0]), ribs = chest.joint([0, -0.2, 0]);
  // built like a gymnast: a drum-tight waist flaring to a wide back, flat hard chest, round caps on the shoulders
  body.ball([0, 0.02, -0.01], [0.205, 0.13, 0.165], hide).bar([0, 0.04, 0], [0, 0.34, -0.02], 0.178, 0.262, skin, 0.78, 10).ball([0, 0.2, 0.005], [0.19, 0.13, 0.15], skin);
  ribs.ball([0, 0.4, -0.04], [0.325, 0.185, 0.185], skin);
  for (const s of [1, -1]) {
    ribs.limb([[0.08 * s, 0.59, -0.05], [0.33 * s, 0.48, -0.02]], [0.115, 0.105], skin).ball([0.238 * s, 0.31, -0.015], [0.09, 0.175, 0.13], skin, [0, 0, -0.42 * s]);
    ribs.ball([0.138 * s, 0.425, 0.098], [0.146, 0.092, 0.088], pale, [0.15, 0.25 * s, 0.14 * s]).ball([0.138 * s, 0.412, 0.092], [0.148, 0.092, 0.088], skin, [0.15, 0.25 * s, 0.14 * s]).limb([[0.03 * s, 0.342, 0.162], [0.13 * s, 0.322, 0.158], [0.225 * s, 0.36, 0.108]], [0.014, 0.018, 0.01], dark);
    for (const [y, z] of [[0.265, 0.15], [0.19, 0.144], [0.115, 0.138]]) body.ball([0.058 * s, y, z], [0.051, 0.034, 0.034], skin);
  }
  ribs.bar([0, 0.48, 0.16], [0, 0.34, 0.168], 0.01, 0.012, dark).limb([[0.08, 0.485, 0.172], [0.135, 0.425, 0.19], [0.175, 0.36, 0.168]], [0.008, 0.014, 0.008], raw);
  body.ball([0, 0.078, 0.166], [0.018, 0.022, 0.016], dark);
  // a jerkin with no hope of closing, so it has stopped trying
  ribs.ball([0, 0.38, -0.09], [0.335, 0.225, 0.175], leather);
  for (const s of [1, -1]) ribs.ball([0.272 * s, 0.28, -0.04], [0.058, 0.22, 0.125], leather, [0, 0, -0.34 * s]);
  body.bar([0, -0.02, 0], [0, 0.06, 0], 0.225, 0.218, wood).box([0, 0.02, 0.232], [0.13, 0.11, 0.04], gold).box([0, 0.02, 0.254], [0.07, 0.05, 0.02], black);
  // belt stock: a coin purse, a fat pouch, a ring of keys to doors it has not found yet
  body.ball([0.2, -0.05, 0.16], [0.08, 0.1, 0.07], leather).bar([0.2, 0.02, 0.16], [0.2, 0.06, 0.16], 0.04, 0.06, hide).ball([-0.24, -0.03, 0.08], [0.075, 0.09, 0.08], hide).ball([-0.25, 0.02, 0.09], [0.07, 0.035, 0.075], leather);
  for (const t of [-1, 0, 1]) body.bar([-0.13, -0.03, 0.23], [-0.13 + t * 0.045, -0.17, 0.25], 0.014, 0.02, t ? rust : gold);
  // one pauldron, dented, from a larger and unluckier owner
  ribs.ball([-0.385, 0.51, -0.01], [0.15, 0.1, 0.16], iron, [0, 0, 0.5]).ball([-0.435, 0.43, 0], [0.133, 0.056, 0.147], rust, [0, 0, 0.7]).bar([-0.4, 0.56, 0], [-0.5, 0.69, 0.01], 0.038, 0.004, iron);
  const skirt = hips.joint([0, 0, 0]);
  for (let i = 0; i < 12; i++) { const q = (i / 12) * 6.283, x = Math.sin(q), z = Math.cos(q), len = 0.14 + 0.05 * ((i * 7) % 4); skirt.bar([x * 0.21, 0.02, z * 0.19], [x * 0.3, -len, z * 0.27], 0.1, 0.045, i % 3 ? cloth : rag, 0.4); }

  // everything it owns, and several things it does not
  const sack = ribs.joint([0, 0.44, -0.22], [-0.12, 0, 0]), jute = mat('74604a', 2), seam = mat('443628', 2), light = mat('947a54', 2), grey = mat('505a56', 3), red = mat('642e26', 3);
  // lumpy, because the things inside have corners
  sack.ball([0, 0.1, -0.34], [0.58, 0.5, 0.5], jute).ball([0.14, -0.06, -0.44], [0.46, 0.4, 0.42], jute).ball([-0.2, 0.36, -0.3], [0.38, 0.36, 0.34], jute).ball([0.24, 0.34, -0.3], [0.3, 0.34, 0.32], jute).ball([-0.36, 0.02, -0.36], [0.3, 0.32, 0.36], jute);
  sack.bar([0, 0.4, -0.24], [0, 0.8, -0.1], 0.4, 0.15, jute, 1, 10);
  for (let i = 0; i < 9; i++) { const q = (i - 4) * 0.5, x = Math.sin(q), z = -Math.cos(q); sack.limb([[x * 0.13, 0.82, -0.1 + z * 0.1], [x * 0.38, 0.56, -0.24 + z * 0.24], [x * 0.58, 0.22, -0.33 + z * 0.5]], [0.03, 0.05, 0.01], i % 2 ? light : seam); }
  sack.bar([0, 0.74, -0.11], [0, 0.84, -0.06], 0.18, 0.14, rag).bar([0, 0.84, -0.06], [0.04, 1.0, 0], 0.12, 0.22, jute);
  const patch = (at: [number, number, number], turn: [number, number, number], m: typeof grey, w = 0.3) => { sack.box(at, [w, w * 0.85, 0.05], m, turn); for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) sack.ball([at[0] + x * w * 0.4 * Math.cos(turn[1]), at[1] + y * w * 0.36, at[2] - x * w * 0.4 * Math.sin(turn[1])], 0.03, bone); };
  patch([0.57, 0.12, -0.42], [0, 1.75, 0.2], grey); patch([-0.63, 0.06, -0.4], [0, -1.8, -0.15], red, 0.34); patch([0.12, 0.1, -0.86], [0.1, 3.0, 0.2], grey, 0.32); patch([-0.24, 0.56, -0.68], [0.6, 3.5, 0], red, 0.24);
  // the stock: a scroll, a candlestick, a sword hilt that is not for sale, a bell
  sack.bar([-0.12, 0.8, -0.05], [-0.34, 1.16, -0.12], 0.06, 0.06, bone).bar([0.06, 0.85, -0.1], [0.1, 1.24, -0.26], 0.028, 0.028, gold).ball([0.1, 1.24, -0.26], [0.075, 0.03, 0.075], gold).bar([0.1, 1.25, -0.26], [0.105, 1.38, -0.28], 0.035, 0.035, bone);
  sack.bar([-0.02, 0.8, -0.16], [-0.14, 1.22, -0.42], 0.035, 0.03, wood).bar([-0.2, 1.0, -0.3], [0.02, 1.06, -0.3], 0.035, 0.035, iron);
  sack.bar([0.6, 0.02, -0.12], [0.63, -0.14, -0.08], 0.05, 0.11, gold).ball([0.63, -0.16, -0.08], 0.035, iron);
  sack.scale.setScalar(0.86);
  for (const x of [1, -1]) ribs.limb([[0.17 * x, 0.66, -0.14], [0.24 * x, 0.6, 0.06], [0.265 * x, 0.46, 0.135], [0.268 * x, 0.3, 0.1], [0.2 * x, 0.14, 0]], [0.034, 0.034, 0.03, 0.028, 0.026], rag);
  const lantern = (on: Joint, at: [number, number, number]) => {
    const l = on.joint(at);
    l.bar([0, 0.02, 0], [0, -0.06, 0], 0.012, 0.012, iron).bar([0, -0.14, 0], [0, -0.05, 0], 0.14, 0.03, iron, 1, 6).bar([0, -0.4, 0], [0, -0.14, 0], 0.105, 0.105, glow, 1, 6).bar([0, -0.44, 0], [0, -0.39, 0], 0.14, 0.14, iron, 1, 6);
    for (let i = 0; i < 3; i++) { const q = i * 2.09; l.bar([Math.sin(q) * 0.115, -0.4, Math.cos(q) * 0.115], [Math.sin(q) * 0.115, -0.14, Math.cos(q) * 0.115], 0.018, 0.018, iron); }
    return l;
  };
  sack.limb([[0.3, 0.5, -0.1], [0.46, 1.0, 0.12], [0.5, 1.12, 0.4]], [0.035, 0.03, 0.025], wood);
  const hung = lantern(sack, [0.5, 1.1, 0.4]);

  // hardly any neck: the head is set low and forward, straight into the shoulders
  const neck = ribs.joint([0, 0.56, 0.07], [0.2, 0, 0]);
  neck.limb([[0, -0.08, -0.06], [0, 0.12, 0.05]], [0.165, 0.128], skin).limb([[0.08, -0.05, 0.1], [0.05, 0.08, 0.17]], [0.03, 0.025], dark).limb([[-0.08, -0.05, 0.1], [-0.05, 0.08, 0.17]], [0.03, 0.025], dark);
  const head = neck.joint([0, 0.225, 0.11], [-0.42, 0, 0]); head.scale.set(2.02, 1.62, 1.72);
  // sly rather than wicked: a broad flat slab of forehead, widest at the temples, running straight down to a small chin
  head.put(carved([[-0.115, 0.062, 0.1, -0.02], [-0.055, 0.092, 0.116, -0.07], [0.005, 0.12, 0.12, -0.115], [0.06, 0.143, 0.128, -0.15], [0.125, 0.16, 0.124, -0.168], [0.196, 0.156, 0.106, -0.165], [0.228, 0.132, 0.074, -0.145], [0.24, 0.08, 0.02, -0.1]]), skin);
  // creases from thinking about money, and some spots from the damp
  head.bar([-0.06, 0.142, 0.117], [0.05, 0.148, 0.117], 0.007, 0.005, dark).bar([-0.035, 0.176, 0.1], [0.06, 0.178, 0.099], 0.005, 0.004, dark).ball([0.04, 0.236, 0.02], [0.034, 0.008, 0.03], pale);
  for (const [x, y, z] of [[-0.075, 0.226, 0.01], [-0.12, 0.19, -0.03], [-0.04, 0.244, -0.05], [0.115, 0.196, -0.05]]) head.ball([x, y, z], [0.014, 0.01, 0.014], dark);
  for (const s of [1, -1]) {
    // one side of the brow always a little higher, as if quoting a price
    const up = s > 0 ? 0.02 : 0;
    head.ball([0.054 * s, 0.026, 0.116], [0.038, 0.03, 0.018], claw).ball([0.052 * s, 0.024, 0.13], [0.027, 0.021, 0.012], eye).ball([0.044 * s, 0.024, 0.142], [0.009, 0.017, 0.006], black);
    head.limb([[0.016 * s, 0.054, 0.143], [0.07 * s, 0.084 + up, 0.128], [0.136 * s, 0.116 + up, 0.076]], [0.015, 0.016, 0.006], brow).limb([[0.112 * s, -0.004, 0.078], [0.074 * s, -0.036, 0.108]], [0.02, 0.014], pale);
  }
  // the nose is an arrowhead: a narrow bridge, two barbs for nostrils, and a point that turns down
  head.put(arrowhead(), snout).ball([0.03, -0.04, 0.168], [0.012, 0.007, 0.014], dark).ball([-0.03, -0.04, 0.168], [0.012, 0.007, 0.014], dark);
  const jaw = head.joint([0, -0.07, 0.03]);
  jaw.put(carved([[-0.122, 0.026, 0.112, 0.045], [-0.085, 0.056, 0.124, 0.0], [-0.03, 0.09, 0.118, -0.04], [0.02, 0.098, 0.1, -0.05]]), skin).ball([0, -0.1, 0.112], [0.026, 0.018, 0.016], pale);
  // a shut mouth, pleased with itself, climbing one cheek; one fang and one gold tooth get out anyway
  jaw.limb([[-0.108, 0.024, 0.076], [-0.05, -0.014, 0.126], [0.04, -0.014, 0.131], [0.116, 0.05, 0.072]], [0.008, 0.012, 0.012, 0.009], black).bar([-0.05, -0.024, 0.136], [-0.053, 0.012, 0.143], 0.012, 0.004, bone).ball([0.046, -0.006, 0.144], [0.011, 0.012, 0.006], gold);
  const ear = (s: number) => {
    const e = head.joint([0.125 * s, 0.05, -0.03], [0.1, 0.3 * s, 0.2 * s]); e.name = 'ear';
    e.put(leaf(s, -1, 1, 1, 0.032, 0), skin).put(leaf(s, -0.72, 0.62, 0.86, 0.004, 0.011), lining);
    if (s > 0) e.ball([0.105, -0.1, 0.018], [0.024, 0.03, 0.02], gold).ball([0.155, -0.095, 0.018], [0.02, 0.025, 0.02], gold);
    return e;
  };
  const earL = ear(1), earR = ear(-1);
  // thick arms and hands made for lifting other people's property
  const arm = (s: number) => {
    const up = ribs.joint([0.375 * s, 0.455, 0.0]), l = REACH;
    up.limb([[0, 0, 0], [0.07 * s, -0.25 * l, -0.01]], [0.086, 0.06], skin).ball([0.012 * s, -0.012, 0], [0.118, 0.118, 0.118], skin).ball([0.04 * s, -0.15 * l, 0.028], [0.07, 0.082, 0.074], skin).ball([0.045 * s, -0.12 * l, -0.036], [0.066, 0.1, 0.062], skin);
    const fore = up.joint([0.07 * s, -0.25 * l, -0.01]);
    fore.ball([0, 0, -0.01], 0.066, dark).limb([[0, 0, 0], [0, -0.09 * l, 0.015], [0, -0.26 * l, 0.03]], [0.066, 0.09, 0.05], skin).bar([0, -0.12 * l, 0.015], [0, -0.22 * l, 0.03], 0.088, 0.072, s > 0 ? rag : leather);
    const hand = fore.joint([0, -0.3 * l, 0.04]), paw = hand.joint([0, 0, 0]); paw.scale.setScalar(HANDS);
    paw.ball([0, 0, 0], [0.082, 0.08, 0.08], skin);
    for (const t of [-1, 0, 1]) paw.ball([t * 0.05, -0.04, 0.05], 0.032, skin).limb([[t * 0.052, -0.04, 0.04], [t * 0.066, -0.115, 0.08], [t * 0.066, -0.165, 0.06]], [0.03, 0.026, 0.018], claw).bar([t * 0.066, -0.16, 0.063], [t * 0.066, -0.225, 0.03], 0.017, 0.003, nail);
    paw.limb([[-0.07 * s, 0, 0.03], [-0.11 * s, -0.06, 0.08]], [0.034, 0.018], claw).bar([-0.108 * s, -0.056, 0.076], [-0.118 * s, -0.11, 0.09], 0.016, 0.003, nail);
    return { up, fore, hand };
  };
  const L = arm(1), R = arm(-1);

  // a butcher's cleaver with bites out of it
  const blade = R.hand.joint([0, -0.02, 0.04]); blade.scale.setScalar(0.8);
  blade.bar([0, 0, -0.12], [0, 0, 0.16], 0.034, 0.034, wood).ball([0, 0, -0.13], 0.045, iron);
  blade.plate([[0.14, -0.07], [0.78, -0.12], [0.88, 0.04], [0.8, 0.2], [0.68, 0.17], [0.62, 0.23], [0.5, 0.17], [0.44, 0.22], [0.3, 0.19], [0.14, 0.1]], 0.05, rust, [0, 0, 0], [0, -Math.PI / 2, 0]);
  blade.plate([[0.2, 0.12], [0.3, 0.15], [0.44, 0.17], [0.5, 0.12], [0.62, 0.18], [0.68, 0.12], [0.8, 0.15], [0.8, 0.09], [0.2, 0.06]], 0.058, mat('98a0a4', 4), [0, 0, 0], [0, -Math.PI / 2, 0]);

  const lamp = lantern(L.hand, [0, -0.1, 0.04]);
  const lid = L.hand.joint([0.02, 0.02, 0.08]); lid.scale.setScalar(1.35);
  lid.bar([0, 0, 0], [0, 0, 0.05], 0.34, 0.32, iron, 1, 12).bar([0, 0, 0.05], [0, 0, 0.1], 0.27, 0.11, rust, 1, 12).ball([0, 0, 0.13], 0.055, wood);

  // tools of the trade, each out of the sack only while it is wanted
  const flask = bottle(L.hand.joint([0, -0.1, 0.08])), jaws = L.hand.joint([0.05, -0.24, 0.12], [1.2, 0, 0]); trap(jaws); jaws.scale.setScalar(1.05); flask.scale.setScalar(1.3);
  const rod = R.hand.joint([0, -0.06, 0.05]); rod.joint([0, 0.62, 1.12]).name = 'tip'; rod.limb([[0, -0.05, -0.3], [0, 0.1, 0.35], [0, 0.42, 0.85], [0, 0.62, 1.12]], [0.032, 0.028, 0.018, 0.01], wood).ball([0.05, 0.02, 0.02], [0.03, 0.07, 0.07], iron);
  const pick = R.hand.joint([0, -0.06, 0.04]); pick.bar([0, 0, -0.25], [0, 0, 0.85], 0.034, 0.04, wood).limb([[0, 0.42, 0.62], [0, 0.18, 0.8], [0, 0, 0.84], [0, -0.18, 0.8], [0, -0.42, 0.62]], [0.012, 0.045, 0.06, 0.045, 0.012], iron);
  const hammer = R.hand.joint([0, -0.06, 0.04]); hammer.bar([0, 0, -0.12], [0, 0, 0.46], 0.03, 0.03, wood).box([0, 0, 0.5], [0.15, 0.34, 0.16], iron);
  const needle = R.hand.joint([0, -0.08, 0.08]); const ivory = mat('e8dcc0'); needle.bar([0, 0, -0.08], [0, 0, 0.36], 0.024, 0.008, ivory); needle.scale.setScalar(1.05);
  // the patch he is sewing on, and the thread between it and the needle
  const scrap = ribs.joint([0.02, 0.2, 0.33]); scrap.box([0, 0, 0], [0.34, 0.3, 0.05], red); for (const [x, y] of [[-0.17, 0.08], [-0.17, -0.06], [0.17, 0.08], [0.17, -0.06], [-0.06, 0.15], [0.07, 0.15]]) scrap.bar([x - 0.035, y, 0.03], [x + 0.035, y, 0.03], 0.014, 0.014, ivory);
  const thread = ribs.joint([0.02, 0.24, 0.37]); thread.bar([0, 0, 0], [0, 0, 1], 0.017, 0.017, mat('d8504a'));
  const stone = L.hand.joint([0, -0.12, 0.08]); stone.box([0, 0, 0.06], [0.13, 0.1, 0.4], mat('8f9aa0', 4));
  const bonce = skull(L.hand.joint([0, -0.2, 0.06])), pot = jar(L.hand.joint([0, -0.24, 0.08]));
  const bellows = ribs.joint([0, 0.24, 0.62]), puff = bellows.joint([0, 0, 0]);
  bellows.scale.setScalar(1.4); bellows.bar([0, 0, 0.28], [0, 0, 0.52], 0.06, 0.03, gold);
  puff.ball([0, 0, 0.08], [0.17, 0.13, 0.24], red).box([0.1, 0.03, 0.02], [0.13, 0.13, 0.16], red);
  const pine = mat('b88c54'); const boards = [1, -1].map((s) => bellows.joint([0, 0.13 * s, 0.26]).box([0, 0, -0.24], [0.34, 0.05, 0.46], pine).bar([0, 0, -0.46], [0, 0, -0.62], 0.035, 0.035, pine));

  Object.entries({ hips, body, ribs, sack, neck, head, skirt, hung, blade, lid, lamp, armL: L.up, foreL: L.fore, handL: L.hand, armR: R.up, foreR: R.fore, handR: R.hand }).forEach(([n, j]) => { j.name = n; });
  const armBars = ([[L, 1], [R, -1]] as const).flatMap(([a, s]): Bar[] => [[a.up, [0, 0, 0], [0.07 * s, -0.28, -0.01], 0.15], [a.fore, [0, 0, 0], [0, -0.29, 0.03], 0.12], [a.hand, [0, 0, 0.02], [0, -0.17, 0.08], 0.14]]);
  const dodge = dodger([earL, earR], [...armBars, [blade, [0, 0, 0.1], [0, 0.06, 0.8], 0.1], [lamp, [0, -0.02, 0], [0, -0.42, 0], 0.15], [hung, [0, -0.02, 0], [0, -0.42, 0], 0.15], [ribs, [-0.375, 0.5, 0], [-0.43, 0.43, 0], 0.16], [ribs, [-0.4, 0.55, 0], [-0.5, 0.69, 0.01], 0.07], [ribs, [0.1, 0.56, -0.04], [0.35, 0.47, -0.02], 0.13], [ribs, [-0.1, 0.56, -0.04], [-0.35, 0.47, -0.02], 0.13],
    [hammer, [0, -0.15, 0.5], [0, 0.15, 0.5], 0.13], [pick, [0, 0, -0.1], [0, 0, 0.85], 0.07], [rod, [0, 0, 0], [0, 0.42, 0.85], 0.05], [sack, [-0.2, 0.36, -0.3], [0.24, 0.34, -0.3], 0.41], [sack, [-0.1, 0.8, -0.05], [-0.34, 1.16, -0.12], 0.12], [sack, [-0.2, 1, -0.3], [0.02, 1.06, -0.3], 0.08], [sack, [0.05, 0.75, -0.1], [0, 0.4, -0.2], 0.2],
    [sack, [0, 0.1, -0.36], [0, 0.3, -0.33], 0.5], [sack, [0.3, 0.5, -0.1], [0.46, 1, 0.12], 0.08], [sack, [0.46, 1, 0.12], [0.5, 1.12, 0.4], 0.08]]);
  // a third of any bend happens at the waist and the rest in the ribs; the hips turn a little the other way to pay for it
  const spine = (x = 0, y = 0, z = 0) => { body.bend(x * 0.5, y * 0.35, z * 0.4); chest.bend(x * 0.62, y * 0.85, z * 0.8); hips.bend(0, -y * 0.16, 0); };
  const settle = limber([[hips, 34, 0.5], [body, 36, 0.55], [chest, 30, 0.65], [neck, 30, 0.6], [head, 26, 0.6], [jaw, 34, 0.5], [legL, 38, 0.4], [legR, 38, 0.4], [left.shin, 32, 0.5], [right.shin, 32, 0.5], [L.up, 34, 0.55], [R.up, 34, 0.55], [L.fore, 28, 0.65], [R.fore, 28, 0.65], [L.hand, 24, 0.75], [R.hand, 24, 0.75], [sack, 15, 0.8], [hung, 9, 0.95], [skirt, 13, 0.85]]);
  // whatever is lowest is what he is standing on: the ball of a foot, a heel, or his knuckles when he is down on them
  const soles = [left, right].flatMap(({ foot }, i) => [[-0.02, -0.455], [0.34, -0.475]].map(([z, y]) => [foot, new THREE.Vector3(0.07 * (i ? -1 : 1), y, z)] as const)).concat([L, R].map((a) => [a.hand, new THREE.Vector3(0, -0.2, 0.06)] as const)), at = new THREE.Vector3();
  const lowest = (paws = false) => { root.updateMatrixWorld(true); let y = 9; for (const [j, p] of paws ? soles : soles.slice(0, 4)) y = Math.min(y, at.copy(p).applyMatrix4(j.matrixWorld).y); return y; };
  const floor = lowest();
  return {
    root, w: 3.3, h: 2.95,
    pose({ t, anim, k, walk }: Pose) {
      // He goes like something that lives in a wall: scuttles low between hiding places, lopes on his knuckles when the
      // way is clear, and stops to listen. Standing, he never quite stands. Only in his portraits does he straighten up.
      const s = Math.sin(walk), c = Math.cos(walk), br = Math.sin(t * 1.9), scut = anim === 'scuttle', lope = anim === 'walk', still = anim === 'stand', sway = Math.sin(t * 0.85) + Math.sin(t * 0.37) * 0.5;
      lid.visible = anim === 'guard'; flask.visible = anim === 'lob' && k < 0.42; jaws.visible = anim === 'lobTrap' && k < 0.6; needle.visible = scrap.visible = thread.visible = anim === 'mend'; stone.visible = anim === 'hone'; bonce.visible = anim === 'hurl' && k < 0.4; pot.visible = anim === 'lobJar' && k < 0.42; bellows.visible = anim === 'pump'; rod.visible = anim === 'fish' || anim === 'hook'; pick.visible = anim === 'dig'; hammer.visible = anim === 'hammer'; blade.visible = !needle.visible && !bellows.visible && anim !== 'haul' && !rod.visible && !pick.visible && !hammer.visible; lamp.visible = anim === 'cast'; hung.visible = !lamp.visible;
      root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); hips.shift(); blade.bend(); skirt.bend();
      let kneeL = NaN, kneeR = NaN, flop = br * 0.008;
      if (lope) {
        // hind feet land one after the other, then the long arms reach out and take the weight
        const late = Math.sin(walk - 0.8), lc = Math.cos(walk - 0.8), air = Math.max(0, Math.sin(walk + 0.7));
        root.position.y = 0.13 * air;
        legL.bend(-0.5 + 0.95 * s); legR.bend(-0.5 + 0.95 * late); kneeL = 0.35 + 1.1 * Math.max(0, -c); kneeR = 0.35 + 1.1 * Math.max(0, -lc);
        spine(0.7 - 0.26 * s, 0.14 * c, 0.05 * c);
        neck.bend(-0.1 + 0.1 * s); head.bend(-0.5 + 0.14 * s, -0.1 * c, 0.05 * s); jaw.bend(0.1 + 0.12 * air);
        L.up.bend(-0.85 - 0.8 * s, 0, 0.16); L.fore.bend(-0.2 - 0.75 * Math.max(0, c)); L.hand.bend(0.5 * s);
        R.up.bend(-0.8 - 0.75 * late, 0, -0.2); R.fore.bend(-0.25 - 0.7 * Math.max(0, lc)); R.hand.bend(-0.15 + 0.2 * late);
        sack.bend(-0.14 + 0.16 * Math.sin(walk - 1), 0, 0.04 * c); hung.bend(-0.3 - 0.35 * Math.sin(walk - 1.2), 0, 0.12 * c); skirt.bend(0.2 * s);
        flop = -0.12 + 0.03 * s;
      } else if (scut) {
        // a flat back, quick little feet, hands held in close
        legL.bend(-0.72 + 0.42 * s); legR.bend(-0.72 - 0.42 * s); kneeL = 1.12 + 0.35 * Math.max(0, -c); kneeR = 1.12 + 0.35 * Math.max(0, c);
        spine(0.72, 0.12 * c, 0.07 * s); hips.bend(0, -0.1 * c, 0.05 * s);
        neck.bend(-0.08); head.bend(-0.36, -0.12 * c + 0.28 * Math.sin(t * 2.3), -0.05 * s); jaw.bend(0.03);
        L.up.bend(-0.75 + 0.14 * s, 0, 0.05); L.fore.bend(-1.55 - 0.12 * s, 0, -0.35); L.hand.bend(0.9 + 0.2 * s);
        R.up.bend(-0.35 - 0.14 * s, 0, -0.35); R.fore.bend(-1.15 + 0.12 * s, 0, 0.1); R.hand.bend(0.5);
        sack.bend(-0.05 + 0.03 * Math.abs(c), 0, 0.06 * Math.sin(walk - 0.7)); hung.bend(0.2, 0, 0.2 * Math.sin(walk - 0.9));
        flop = -0.16;
      } else {
        // where he is looking: a place, held, then all at once another
        const at = (n: number) => { const r = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return r - Math.floor(r); };
        const n = Math.floor(t / 0.9), held = at(n) < 0.42 ? n - 1 : n, eyes = still ? 0 : at(held + 0.5) * 2 - 1, wild = at(held + 0.2);
        // now and then something moves in the dark, and he is halfway to the floor before he has thought about it
        const spell = t % 7.3, fright = anim === 'startle' ? Math.min(1, k * 5) * (1 - Math.max(0, k - 0.6) * 1.6) : still || spell > 0.75 || t < 2 ? 0 : 1 - Math.max(0, spell - 0.45) / 0.3;
        const sniff = !still && !fright && wild > 0.62 ? 1 : 0, low = still ? 0 : 0.68 + 0.32 * fright;
        legL.bend(-0.34 - sway * 0.05 - 0.42 * low, 0, 0.1 * low - sway * 0.05); legR.bend(0.1 - sway * 0.05 - 0.38 * low, 0, -0.12 * low - sway * 0.05);
        kneeL = 0.37 + 0.72 * low; kneeR = 0.15 + 0.85 * low;
        hips.shift(sway * 0.035, br * 0.01, -0.05 * low);
        spine(-0.14 + br * 0.045 + 0.52 * low - 0.1 * sniff, sway * 0.07 + eyes * 0.22, -sway * 0.1);
        neck.bend(-br * 0.015 - 0.1 * low + 0.1 * fright); head.bend(-0.22 * low + 0.12 * fright - sniff * (0.16 + 0.05 * Math.sin(t * 17)), eyes * 0.55 * (1 - 0.6 * fright), sway * 0.05 + (wild - 0.5) * 0.3 * (still ? 0 : 1));
        jaw.bend(0.04 + Math.max(0, br) * 0.05 * (1 - low));
        if (still) { L.up.bend(0.25 + br * 0.05, 0, 0.32 + br * 0.03); L.fore.bend(-1.75 + br * 0.05, 0, -0.75); L.hand.bend(0.2); }
        // the free hand hangs to the floor, ready to be a foot, and the fingers are never still
        else { L.up.bend(-0.45 + br * 0.04 - 0.5 * fright, 0, 0.2 + 0.25 * fright); L.fore.bend(-0.42 - 0.8 * fright + sniff * -0.5, 0, -0.15); L.hand.bend(0.35 + 0.18 * Math.sin(t * 6.1) * (wild > 0.4 ? 1 : 0)); }
        R.up.bend(-0.35 + br * 0.04 - 0.1 * low + 0.35 * fright, 0, -0.2 - br * 0.03 - 0.15 * low); R.fore.bend(-0.5 - br * 0.06 - 0.35 * low, 0, 0); R.hand.bend(0.2 + Math.sin(t * 1.9 - 0.8) * 0.08);
        hung.bend(0.42 - 0.2 * low, 0, br * 0.1); sack.bend(br * 0.012, 0, 0);
        root.position.z = -0.1 * fright;
        flop = br * 0.008 - 0.3 * fright * STIFF + 0.05 * sniff;
      }
      earL.bend(0, 0, flop); earR.bend(0, 0, -flop);
      // k runs 0..1 through each action; strikes land early and settle late
      const e = Math.min(1, k * 2.6), hold = 1 - Math.max(0, k - 0.6) * 1.2;
      const lunge = (d: number) => { root.position.z = d * e * hold; legL.bend(-0.95 * e * hold); legR.bend(0.62 * e * hold); kneeL = 0.85 * e * hold; kneeR = 0.3; };
      switch (anim) {
        case 'ready': spine(-0.38 * e, -0.95 * e, 0.12 * e); R.up.bend(-2.9 * e, 0, -0.7); R.fore.bend(-0.7); R.hand.bend(-0.6); head.bend(0.1, 0.8 * e, 0); legL.bend(-0.6); legR.bend(0.4); jaw.bend(0.2 * e); break;
        case 'cut': lunge(0.26); spine(-0.2 + 0.68 * e * hold, -0.5 + 1.25 * e * hold, 0.16 * e * hold); R.up.bend(-2.6 + 1.6 * e, 0, 0.65 * e - 0.4); R.fore.bend(-0.2); R.hand.bend(-1.1 + 0.8 * e); head.bend(-0.3 * hold, (0.4 - 1.05 * e) * hold, 0); jaw.bend(0.4 * hold); earL.bend(0, 0, (0.3) * STIFF); earR.bend(0, 0, (-0.3) * STIFF); break;
        case 'cutUp': lunge(0.2); spine(0.35 - 0.6 * e * hold, 0.85 - 1.75 * e, -0.18 * e * hold); R.up.bend(-0.6 - 1.5 * e, 0, 0.3 - 1.1 * e); R.fore.bend(-0.2); R.hand.bend(-0.9); head.bend(-0.1, -0.45 + 1.1 * e, 0); jaw.bend(0.3); break;
        case 'jab': lunge(0.3); spine(0.1 + 0.25 * e * hold, 0.4 - 1.35 * e * hold, 0); L.up.bend(-1.5 * e * hold, 0, -0.1); L.fore.bend(-0.15 - 1.3 * (1 - e)); L.hand.bend(-0.2); R.up.bend(0.5, 0, -0.4); R.fore.bend(-1.2); head.bend(-0.05, -0.2 + 0.85 * e * hold, 0); jaw.bend(0.3 * hold); break;
        case 'kick': root.position.z = 0.22 * e * hold; spine(0.25 - 0.85 * e * hold, 0.45 - 0.7 * e * hold, 0.1); legR.bend(-1.75 * e * hold); legL.bend(-0.1); kneeR = 1.5 * (1 - e) + 0.1; kneeL = 0.35; L.up.bend(-0.5, 0, 0.9); R.up.bend(0.4, 0, -0.9); head.bend(0.2, -0.2, 0); jaw.bend(0.3 * hold); break;
        // chin down, one foot pawing the road
        case 'charge': spine(0.55 * e + Math.sin(t * 30) * 0.02, 0, 0); head.bend(0.45 * e); legR.bend(0.35 + Math.sin(t * 22) * 0.4); legL.bend(-0.3); L.up.bend(0.9, 0, 0.5); R.up.bend(0.9, 0, -0.5); L.fore.bend(-0.4); R.fore.bend(-0.4); root.position.z = -0.25 * e; earL.bend(0, 0, (-0.5) * STIFF); earR.bend(0, 0, (0.5) * STIFF); break;
        case 'butt': { const up = Math.sin(Math.min(1, k * 1.9) * Math.PI); root.position.set(0, 0.42 * up, 0.35 * hold); spine(0.95 * hold, 0, 0); head.bend(0.35 * hold); legL.bend(0.8 * up); legR.bend(1.0 * up); L.up.bend(1.3 * hold, 0, 0.5); R.up.bend(1.3 * hold, 0, -0.5); L.fore.bend(-0.2); R.fore.bend(-0.2); earL.bend(0, 0, (-0.6 * hold) * STIFF); earR.bend(0, 0, (0.6 * hold) * STIFF); break; }
        case 'lob': case 'lobJar': case 'lobTrap': { const go = anim === 'lobTrap' ? 0.6 : 0.42, back = Math.min(1, k / go), out = Math.max(0, Math.min(1, (k - go) * 6)); spine(-0.42 * back + 0.9 * out, 0.85 * back - 1.6 * out, -0.14 * back + 0.2 * out); L.up.bend(-2.7 * back + 1.5 * out, 0, (anim === 'lob' ? 0.95 : 1.12) - 0.5 * out); L.fore.bend(-0.9 * back + 0.75 * out); L.hand.bend(0.3); R.up.bend(0.4, 0, -0.5); legL.bend(-0.4); legR.bend(0.4); head.bend(-0.1, -0.6 * back + 1.1 * out, 0); jaw.bend(0.35 * out); break; }
        case 'fling': case 'hurl': spine(-0.25 + 0.7 * e * hold, 0.75 - 1.7 * e, 0.1 - 0.25 * e); L.up.bend(0.5 - 2.1 * e, 0, 0.3); L.fore.bend(-0.3); L.hand.bend(-0.6 * e); legL.bend(-0.35); legR.bend(0.35); head.bend(-0.1, -0.35 + 1.1 * e, 0); jaw.bend(0.4 * hold); break;
        // pulled wide, held a moment so it can be seen, then squeezed shut with his whole weight
        case 'pump': { const c = (k * ACTS.gale.end) / STROKE, f = c % 1, p = f < 0.7 ? Math.sin((f / 0.7) * 1.571) : 1 - (f - 0.7) / 0.3, shut = 1 - p; spine(-0.08 + shut * 0.34, 0, 0); root.position.z = shut * 0.1; for (const [a, s] of [[L, 1], [R, -1]] as const) { a.up.bend(-0.85, 0, (-0.3 + 0.62 * p) * s); a.fore.bend(-0.8, 0, (-0.55 - 0.2 * p) * s); a.hand.bend(0.1); } boards.forEach((b, i) => b.bend((i ? -1 : 1) * (0.05 + 0.55 * p))); puff.scale.y = 0.5 + 1.5 * p; legL.bend(-0.55); legR.bend(0.45); head.bend(-0.1 - 0.15 * p); jaw.bend(0.1 + 0.35 * shut);
          // held level whatever his back is doing, so that it points at what it is blowing on
          root.updateMatrixWorld(true); bellows.quaternion.copy(ribs.getWorldQuaternion(QA)).invert().multiply(root.getWorldQuaternion(QB)); bellows.rotateX(-0.12); break; }
        case 'tantrum': { const q = Math.sin(t * 34); root.position.y = Math.abs(q) * 0.16; legL.bend(-0.5 * Math.max(0, q)); legR.bend(-0.5 * Math.max(0, -q)); spine(-0.1, q * 0.2, q * 0.12); L.up.bend(-2.4 + q * 0.6, 0, 0.95); R.up.bend(-2.4 - q * 0.6, 0, -0.95); L.fore.bend(-0.7); R.fore.bend(-0.7); head.bend(-0.35, 0, -q * 0.2); jaw.bend(0.6); earL.bend(0, 0, (0.35) * STIFF); earR.bend(0, 0, (-0.35) * STIFF); break; }
        case 'guard': spine(0.3, -0.4, 0.06); L.up.bend(-1.5, -0.2, -0.1); L.fore.bend(-0.4); L.hand.bend(1.35); R.up.bend(0.5, 0, -0.5); R.hand.bend(-0.2); head.bend(0.1, 0.2, 0); earL.bend(0, 0, (-0.4) * STIFF); earR.bend(0, 0, (0.4) * STIFF); legL.bend(-0.8); legR.bend(0.35); kneeL = 1; kneeR = 0.6; break;
        case 'cast': spine(0.2 - 0.62 * e, 0.45, -0.12 * e); L.up.bend(-2.4 * e, 0, -0.1); L.fore.bend(-0.2); L.hand.bend(2.1 * e); R.up.bend(0.4, 0, -0.6); R.hand.bend(-0.2); head.bend(-0.15, -0.2, 0); jaw.bend(0.35 * e); break;
        // both arms back over his head and into the sack, then the whole of him forward
        case 'haul': { const back = Math.min(1, k * 2.4), out = Math.max(0, Math.min(1, (k - 0.5) * 7)); spine(-0.42 * back + 1.05 * out, 0, Math.sin(t * 40) * 0.03 * (1 - out)); for (const [a, s] of [[L, 1], [R, -1]] as const) { a.up.bend(-3.0 * back + 1.9 * out, 0, (0.9 - 0.3 * out) * s); a.fore.bend(-0.95 * back + 0.85 * out); a.hand.bend(0.2); } legL.bend(-0.5); legR.bend(0.45); head.bend(-0.1 * out, 0, 0); jaw.bend(0.5 * back); root.position.z = 0.2 * out; earL.bend(0, 0, (-0.5 * back + 0.9 * out) * STIFF); earR.bend(0, 0, (0.5 * back - 0.9 * out) * STIFF); break; }
        case 'hone': { const q = Math.sin(t * 19); spine(0.02, -0.25, 0); R.up.bend(-1.2, 0, 0.02); R.fore.bend(-0.5, 0, 0.2); R.hand.bend(-0.35); L.up.bend(-1.35 + q * 0.2, 0, -0.25); L.fore.bend(-0.55 - q * 0.3, 0, -0.4); L.hand.bend(0.3); head.bend(0.15, q * 0.05, 0.12); jaw.bend(0.12); break; }
        // sat on the end of the jetty, feet over the water, in no hurry
        case 'fish': case 'hook': {
          const pull = anim === 'hook' ? Math.sin(Math.min(1, k * 1.6) * Math.PI) : 0, nib = anim === 'fish' ? Math.max(0, (k - 0.86) / 0.14) * Math.sin(t * 30) * 0.05 : 0;
          root.position.y = -0.3; kneeL = kneeR = 1.15; legL.bend(-1.35 + Math.sin(t * 1.3) * 0.14); legR.bend(-1.35 - Math.sin(t * 1.3) * 0.14); spine(0.1 + br * 0.02 - pull * 0.5, 0, 0);
          R.up.bend(-0.75 - pull * 0.9 + nib, 0, 0.12); R.fore.bend(-0.75 - pull * 0.4); R.hand.bend(0.95 + nib); L.up.bend(-0.6 - pull * 0.9, 0, -0.12); L.fore.bend(-0.95, 0, -0.35); L.hand.bend(0.3);
          head.bend(0.05 - pull * 0.25, (Math.sin(t * 0.63) + Math.sin(t * 0.41) * 0.6) * 0.16, Math.sin(t * 0.5) * 0.08); jaw.bend(pull * 0.5); earL.bend(0, 0, flop + pull * 0.4); earR.bend(0, 0, -flop - pull * 0.4); break;
        }
        // up slowly, a moment at the top, and down all at once as k comes round
        case 'dig': case 'hammer': {
          const heavy = anim === 'dig' ? 1 : 0.72, up = k < 0.12 ? 0 : Math.min(1, (k - 0.12) / 0.5), down = Math.max(0, (k - 0.86) / 0.14) ** 2, q = (up * up * (3 - 2 * up)) * (1 - down), jolt = Math.max(0, 1 - k / 0.12);
          spine((0.42 - 0.62 * q) * heavy, 0.25 * q * heavy, 0); legL.bend(-0.45 - 0.35 * (1 - q)); legR.bend(0.3 - 0.2 * (1 - q)); kneeL = 0.35 + 0.6 * (1 - q) + jolt * 0.15; kneeR = 0.3 + 0.35 * (1 - q) + jolt * 0.15;
          R.up.bend(-0.75 - 1.85 * q * heavy, 0, -0.16 - 0.85 * q); R.fore.bend(-0.35 - 0.4 * q); R.hand.bend(anim === 'dig' ? 0.45 - 0.9 * q : 0.2 - 0.66 * q);
          if (anim === 'dig') { L.up.bend(-0.85 - 1.7 * q, 0, -0.25 + 0.75 * q); L.fore.bend(-0.4 - 0.5 * q, 0, -0.2); L.hand.bend(0.4); } else { L.up.bend(-0.7, 0, -0.1); L.fore.bend(-0.7, 0, -0.2); L.hand.bend(0.2); }
          head.bend(-0.18 * (1 - q) + 0.1 * q + jolt * 0.1, 0, 0); jaw.bend(0.12 + q * 0.25); earL.bend(0, 0, (-0.25 * q + jolt * 0.35) * STIFF); earR.bend(0, 0, (0.25 * q - jolt * 0.35) * STIFF); break;
        }
        // in at the patch, and out at arm's length until the thread is tight
        case 'mend': { const f = (k * 3.6) % 1, p = f < 0.3 ? 1 - f / 0.3 : Math.sin(Math.min(1, (f - 0.3) / 0.45) * 1.571); spine(-0.12 * p, 0.1 - 0.25 * p, 0); R.up.bend(-0.75 - 1.2 * p, 0, 0.3 - 0.4 * p); R.fore.bend(-1.35 + 1.15 * p, 0, 0.35 - 0.3 * p); R.hand.bend(0.4 + 0.75 * p); L.up.bend(-0.55, 0, -0.2); L.fore.bend(-1.2, 0, -0.5); L.hand.bend(0.4); head.bend(0.28 - 0.3 * p, -0.1 * p, 0.08); jaw.bend(0.1 + 0.15 * p);
          root.updateMatrixWorld(true); const to = thread.position.clone(); ribs.worldToLocal(needle.getWorldPosition(at)); thread.scale.z = Math.max(0.05, at.distanceTo(to)); thread.quaternion.setFromUnitVectors(FWD, at.sub(to).normalize()); break; }
        case 'hurt': spine(-0.6 * hold, 0.45 * hold, 0.25 * hold); head.bend(-0.3, 0, 0.3); L.up.bend(-1.3, 0, 0.9); R.up.bend(-1.1, 0, -1); root.position.z = -0.14 * hold; jaw.bend(0.5); earL.bend(0, 0, (-0.5) * STIFF); earR.bend(0, 0, (0.5) * STIFF); break;
        case 'down': { const f = Math.min(1, k * 5); root.rotation.x = 1.3 * f; root.position.set(0, 0.2 * f, -0.75 * f); L.up.bend(-2.0, 0, 1.25); L.fore.bend(-0.3); R.up.bend(-1.9, 0, -1.25); R.fore.bend(-0.2); neck.bend(-0.4 * f); break; }
      }
      // knees give unless the move says otherwise: forward legs fold, trailing ones lift the heel
      const give = (hip: Joint) => (hip.rotation.x < 0 ? 0.08 - hip.rotation.x * 0.85 : 0.08 + hip.rotation.x * 0.7);
      left.shin.bend(Number.isNaN(kneeL) ? give(legL) : kneeL); right.shin.bend(Number.isNaN(kneeR) ? give(legR) : kneeR);
      settle(t);
      const flat = lope ? 0.55 : scut ? 0.75 : anim === 'butt' || anim === 'down' || anim === 'fish' || anim === 'hook' ? 0.3 : 1;
      for (const { hip, shin, ankle } of [left, right]) ankle.bend(-(hip.rotation.x + shin.rotation.x) * flat);
      if (anim !== 'fish' && anim !== 'hook' && anim !== 'down') { const lift = Math.max(0, root.position.y); root.position.y = 0; root.position.y = lift + floor - lowest(lope || scut || anim === 'idle' || anim === 'startle'); }
      dodge(root);
    },
  };
}
