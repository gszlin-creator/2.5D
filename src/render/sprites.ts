import type { FoeId, PassiveId, SkillId } from '../sim/data';
import { Paint, ramp, type Ramp } from './paint';

const SKIN = ramp('4a6a24', '7a9c30', 'aacb48', 'd4ea74');
const EAR = ramp('9c4c48', 'd07c5c');
const HAIR = ramp('1e1628', '38243e', '5a3854', '84566c');
const COAT = ramp('38142c', '5c2038', '8a3044', 'b84c50', 'de7c64');
const PATCH = ramp('1b4a55', '2a6e74', '46988f');
const SHIELD = ramp('10303c', '1b4a55', '2a6e74', '46988f', '78c0a4');
const SCARF = ramp('8a4a18', 'c87a20', 'f0ac34', 'ffd870');
const BOOT = ramp('2c1a1c', '4c2e28', '74483a', '9a6a4c');
const STEEL = ramp('4a5670', '8494ac', 'c4d2dc', 'ffffff');
const WOOD = ramp('3a2220', '5c3828', '86563a', 'b07c4c');
export const GLOW = ramp('d8761c', 'ffb43c', 'ffe07c', 'fffbd8');
const IRON = ramp('1c1c2a', '34364a', '565c74', '848ca0');
const INK = ramp('1a1220');

export interface Pose {
  bob?: number;
  /** Foot offsets: x forward, y lift. */
  a?: [number, number];
  b?: [number, number];
  /** Sword arm: hand position and blade angle, in degrees from straight up, clockwise. */
  hand?: [number, number];
  blade?: number;
  lean?: number;
  eyes?: 'open' | 'shut' | 'fierce';
  lamp?: [number, number];
  lid?: boolean;
  ears?: number;
}

/** The goblin: great ears, one snaggle tooth, a patched coat and somebody else's lantern. Faces right. */
export function hero(p: Pose = {}): Paint {
  const { bob = 0, a = [0, 0], b = [0, 0], hand = [35, 41], blade = 60, lean = 0, eyes = 'open', lamp = [0, 0], lid = false, ears = 0 } = p;
  const s = new Paint(76, 64);
  const y = bob, L = lean;
  // crook and lantern: carried behind, or swung out in front to cast
  const lantern = () => {
    const lx = 13 + lamp[0], ly = 15 + lamp[1] + y;
    s.line(22 + L * 0.5, 46 + y, lx + 5, ly - 5, 2, WOOD).line(lx + 5, ly - 5, lx, ly - 6, 2, WOOD).line(lx, ly - 5, lx, ly - 3, 1, IRON);
    s.poly([lx - 4, ly - 2, lx + 5, ly - 2, lx + 3, ly - 5, lx - 2, ly - 5], IRON);
    s.poly([lx - 3, ly - 2, lx + 4, ly - 2, lx + 4, ly + 7, lx - 3, ly + 7], GLOW, 1, 0.45);
    s.line(lx, ly - 1, lx, ly + 6, 1, GLOW, 1).line(lx - 3, ly - 2, lx - 3, ly + 6, 1, IRON).line(lx + 3, ly - 2, lx + 3, ly + 6, 1, IRON, 0.3);
    s.line(lx - 4, ly + 7, lx + 4, ly + 7, 1, IRON, 0.8);
  };
  if (lamp[0] < 10) lantern();
  // scarf tail
  s.poly([26 + L, 34 + y, 17 + L * 0.3 - a[0] * 0.4, 37 + y, 14 - a[0] * 0.6, 43 + y, 19, 42 + y, 27 + L, 38 + y], SCARF, 0.7, 0.05);
  // legs
  const leg = (x: number, o: [number, number], far: boolean) => {
    s.line(x, 49 + y * 0.5, x + o[0], 56 - o[1], 4, far ? BOOT.slice(0, 2) : BOOT, 0.5);
    s.ell(x + o[0] + 1.5, 58 - o[1], 4.2, 2.6, far ? BOOT.slice(0, 3) : BOOT);
  };
  leg(35, b, true); leg(28, a, false);
  // far arm
  s.line(37 + L, 39 + y, 39 + L * 0.8, 45 + y, 3, COAT.slice(0, 3), 0.5);
  // coat
  s.poly([25 + L, 34 + y, 39 + L, 34 + y, 41 + L * 0.5, 44 + y, 43, 52 + y, 22, 52 + y, 23 + L * 0.5, 44 + y], COAT, 0.95, 0.15);
  s.line(23 + L * 0.4, 45 + y, 41 + L * 0.4, 45 + y, 2, BOOT, 0.7).set(36 + L * 0.4, 45 + y, SCARF[3]);
  s.set(36 + L * 0.4, 46 + y, SCARF[2]);
  s.line(35 + L * 0.7, 37 + y, 36, 51 + y, 1, COAT, 0);
  s.line(23, 51 + y, 42, 51 + y, 1, SCARF, 0.45);
  // patches on the coat
  s.poly([26 + L * 0.4, 47 + y, 31 + L * 0.4, 47 + y, 31, 51 + y, 26, 51 + y], PATCH, 0.9, 0.3);
  // head: wide and low, with ears that swing on every step
  const hx = 32 + L * 1.3, hy = 23 + y, e = ears;
  s.poly([hx + 9, hy - 3, hx + 24, hy - 9 + e, hx + 21, hy - 2 + e, hx + 10, hy + 5], SKIN.slice(0, 3), 0.8, 0.1);
  s.ell(hx, hy, 13, 10.5, SKIN);
  s.ell(hx + 2, hy + 5, 10.5, 6.5, SKIN);
  s.poly([hx - 8, hy - 4, hx - 27, hy - 11 + e, hx - 23, hy - 1 + e, hx - 9, hy + 6], SKIN, 1, 0.2);
  s.poly([hx - 10, hy - 2, hx - 22, hy - 7 + e, hx - 19, hy - 1 + e, hx - 10, hy + 3], EAR, 0.9, 0.1);
  s.line(hx - 18, hy + 1 + e, hx - 18, hy + 3 + e, 2, SCARF, 0.9);
  // topknot
  s.poly([hx - 7, hy - 8, hx - 1, hy - 11, hx + 6, hy - 9, hx + 2, hy - 6, hx - 4, hy - 5], HAIR, 0.9, 0.3);
  s.line(hx - 1, hy - 11, hx - 2, hy - 14, 3, HAIR, 0.6).line(hx - 3, hy - 12, hx + 1, hy - 12, 1, SCARF, 0.8);
  s.poly([hx - 4, hy - 14, hx - 11, hy - 20, hx - 5, hy - 19, hx - 3, hy - 23, hx + 1, hy - 19, hx + 6, hy - 20, hx + 2, hy - 14], HAIR, 1, 0.2);
  // face
  const eye = (x: number) => {
    if (eyes === 'shut') { s.line(x, hy + 2, x + 3, hy + 2, 1, INK, 0); return; }
    s.stamp(x, hy - 1, ['.33.', '3333', '3333', '.22.'], GLOW).stamp(x + 2, hy - 1, ['0', '0', '0', '0'], INK).stamp(x + 1, hy, ['0', '0'], INK);
    if (eyes === 'fierce') s.line(x - 1, hy - 3, x + 4, hy - 1, 2, HAIR, 0.1); else s.line(x, hy - 3, x + 3, hy - 3, 1, SKIN, 0);
  };
  eye(hx); eye(hx + 8);
  s.ell(hx + 7, hy + 4.5, 3.2, 2.4, SKIN).set(hx + 6, hy + 3, SKIN[3]); s.set(hx + 5, hy + 6, SKIN[0]); s.set(hx + 9, hy + 6, SKIN[0]);
  s.line(hx, hy + 8, hx + 9, hy + 8, 1, INK, 0).set(hx + 10, hy + 7, INK[0]);
  s.set(hx + 2, hy + 7, STEEL[3]); s.set(hx + 2, hy + 6, STEEL[3]); s.set(hx + 8, hy + 7, STEEL[2]);
  // scarf
  s.ell(32 + L, 35 + y, 9.5, 3.6, SCARF);
  if (lamp[0] >= 10) lantern();
  // blade, then near arm over it
  const [mx, my] = [hand[0] + L, hand[1] + y], q = (blade * Math.PI) / 180, dx = Math.sin(q), dy = -Math.cos(q);
  s.line(mx - dx * 2, my - dy * 2, mx + dx * 3, my + dy * 3, 2, WOOD);
  s.line(mx + dx * 3 - dy * 3, my + dy * 3 + dx * 3, mx + dx * 3 + dy * 3, my + dy * 3 - dx * 3, 2, SCARF, 0.6);
  s.line(mx + dx * 5, my + dy * 5, mx + dx * 19, my + dy * 19, 3, STEEL, 0.95);
  s.line(mx + dx * 19, my + dy * 19, mx + dx * 21, my + dy * 21, 1, STEEL, 1);
  s.line(27 + L, 38 + y, mx, my, 4, COAT, 0.75);
  s.ell(mx, my, 2.4, 2.4, SKIN);
  if (lid) s.ell(47 + L, 38 + y, 7, 11, IRON).ell(47 + L, 38 + y, 5, 8.6, STEEL.slice(0, 3)).ell(48 + L, 38 + y, 2, 2.4, WOOD);
  return s.outline();
}

export const HERO_FRAMES = {
  idle: [hero(), hero({ bob: 1, hand: [35, 41], ears: 1 })],
  walk: [
    hero({ a: [5, 0], b: [-6, 1], bob: 1, lamp: [-1, 0], ears: -3 }), hero({ a: [1, 0], b: [0, 4], lamp: [0, 0], ears: 2 }),
    hero({ a: [-6, 1], b: [5, 0], bob: 1, lamp: [1, 0], ears: -3 }), hero({ a: [0, 4], b: [-1, 0], lamp: [0, 0], ears: 2 }),
  ],
  ready: [hero({ lean: -3, hand: [22, 33], blade: -40, eyes: 'fierce', a: [-3, 0], b: [2, 0] })],
  cut: [hero({ lean: 4, hand: [44, 42], blade: 100, eyes: 'fierce', a: [-6, 0], b: [6, 0], bob: 1 })],
  cutUp: [hero({ lean: 3, hand: [43, 32], blade: 45, eyes: 'fierce', a: [-5, 0], b: [5, 0] })],
  guard: [hero({ lean: -2, hand: [24, 40], blade: -70, lid: true, ears: 3, eyes: 'fierce', a: [-4, 0], b: [3, 0], bob: 1 })],
  cast: [hero({ lean: 1, hand: [24, 43], blade: 200, lamp: [44, 12], a: [-2, 0], b: [3, 0] })],
  mend: [hero({ eyes: 'shut', bob: 1, hand: [33, 43], blade: 180 })],
  hurt: [hero({ lean: -5, hand: [30, 45], blade: 130, eyes: 'shut', ears: 6, a: [3, 0], b: [4, 1], bob: 1 })],
};
export type HeroAnim = keyof typeof HERO_FRAMES;

const MOSS = ramp('14301e', '24502a', '3f7a34', '6aa83e', 'a8d45a');
const BARK = ramp('2a1a1c', '4a2e28', '70493a', '9a6c4c');
const STONE = ramp('2e3040', '4c5262', '747c86', 'a2a8a4', 'ced0bc');
const BELLY = ramp('8a7a4c', 'bcaa64', 'e2d48c', 'f8f0b8');
const PETAL = ramp('8a2a58', 'cc4a78', 'f484a0', 'ffc4cc');
const QUILL = ramp('32202a', '5a3438', '8c5444', 'c08858');
const GHOST = ramp('2c4a7c', '4a86b4', '88ccd8', 'd8fcf0');
const WING = ramp('2c1c44', '503070', '80509c', 'b884c0', 'e8bcd8');

function eyes(s: Paint, x: number, y: number, gap: number, big = false) {
  for (const e of [x, x + gap]) {
    s.stamp(e, y, big ? ['000', '000', '000', '000'] : ['00', '00', '00'], INK).set(e, y, STEEL[3]);
  }
}

/** Foes face left, toward the hero. */
export const FOE_ART: Record<FoeId, Paint> = {
  mossling: (() => {
    const s = new Paint(48, 44);
    s.line(25, 14, 27, 6, 2, BARK).ell(22, 6, 5, 2.6, MOSS).ell(32, 4, 5.5, 2.8, MOSS);
    s.ell(17, 39, 5, 3, BARK).ell(31, 39, 5, 3, BARK);
    s.ell(24, 26, 16, 13.5, MOSS);
    for (const [x, y] of [[13, 18], [20, 13], [30, 14], [36, 21], [38, 28], [10, 27]]) s.ell(x, y, 4.2, 3.4, MOSS);
    s.ell(19, 30, 9, 6.5, BELLY);
    eyes(s, 13, 27, 9, true);
    s.line(17, 33, 20, 33, 1, INK, 0).set(16, 32, INK[0]);
    s.ell(33, 17, 2, 2, PETAL).set(33, 17, GLOW[2]);
    return s.outline();
  })(),
  wisp: (() => {
    const s = new Paint(44, 52);
    s.poly([14, 26, 32, 26, 36, 38, 31, 46, 28, 40, 23, 50, 19, 41, 13, 47, 10, 37], GHOST, 0.95, 0.05);
    s.ell(23, 21, 12, 13, GHOST);
    s.poly([13, 10, 33, 10, 28, 4, 18, 4], IRON).line(23, 4, 23, 1, 2, IRON);
    s.line(11, 11, 35, 11, 2, IRON, 0.8);
    s.ell(20, 22, 8, 7.5, GLOW);
    eyes(s, 15, 20, 8);
    s.ell(19, 27, 1.6, 1.6, INK);
    s.line(32, 12, 32, 30, 1, IRON, 0.5).line(10, 13, 11, 28, 1, IRON, 0.7).line(11, 30, 34, 30, 2, IRON, 0.6);
    return s.outline();
  })(),
  hog: (() => {
    const s = new Paint(60, 46);
    for (let i = 0; i < 15; i++) {
      const q = Math.PI * (0.86 - i * 0.068), x = 34 + Math.cos(q) * 25, y = 32 - Math.sin(q) * 27;
      s.poly([34 + Math.cos(q + 0.22) * 14, 32 - Math.sin(q + 0.22) * 15, x, y, 34 + Math.cos(q - 0.22) * 14, 32 - Math.sin(q - 0.22) * 15], QUILL, 1, 0.1);
    }
    s.ell(35, 30, 19, 14, QUILL);
    for (const [x, y] of [[28, 20], [38, 17], [46, 24], [35, 28], [45, 34], [26, 30]]) s.line(x, y, x + 3, y - 5, 2, QUILL, 0.95);
    s.ell(19, 32, 11, 9, BELLY).ell(8, 34, 3, 2.6, BARK);
    s.ell(24, 23, 3, 3.4, QUILL);
    eyes(s, 13, 28, 7);
    s.line(11, 38, 16, 38, 1, INK, 0);
    s.ell(22, 43, 4, 2.4, BARK).ell(34, 44, 4, 2.4, BARK).ell(46, 43, 4, 2.4, BARK);
    for (const [x, y] of [[33, 12], [44, 16], [51, 27]]) s.ell(x, y, 3, 2.8, PETAL).set(x, y, GLOW[3]);
    s.line(37, 9, 40, 4, 1, MOSS).ell(41, 4, 3, 1.8, MOSS);
    return s.outline();
  })(),
  cairn: (() => {
    const s = new Paint(64, 60);
    s.ell(30, 52, 26, 6, BELLY).ell(10, 44, 7, 9, BELLY);
    s.line(7, 37, 4, 28, 2, BELLY).line(12, 36, 13, 27, 2, BELLY).ell(4, 27, 2.4, 2.4, BELLY).ell(13, 26, 2.4, 2.4, BELLY);
    s.set(3, 27, INK[0]); s.set(12, 26, INK[0]); s.set(4, 27, INK[0]); s.set(13, 26, INK[0]);
    s.line(5, 48, 9, 49, 1, INK, 0);
    s.ell(38, 42, 20, 11, STONE).ell(36, 28, 15, 8, STONE).ell(39, 17, 10.5, 6.5, STONE).ell(37, 8, 6, 4.5, STONE);
    s.line(28, 41, 34, 45, 1, STONE, 0).line(34, 45, 33, 49, 1, STONE, 0).line(42, 27, 45, 31, 1, STONE, 0);
    s.ell(48, 34, 6, 2.4, MOSS).ell(27, 22, 5, 2, MOSS).ell(46, 13, 4, 1.8, MOSS).ell(22, 36, 5, 2, MOSS);
    s.stamp(37, 39, ['.33.', '3..3', '3.33', '3...', '.333'], GLOW);
    return s.outline();
  })(),
  toad: (() => {
    const s = new Paint(120, 100);
    s.ell(88, 80, 24, 17, MOSS).ell(98, 94, 17, 5, MOSS.slice(0, 4));
    s.ell(62, 62, 46, 35, MOSS);
    s.ell(44, 72, 33, 23, BELLY);
    s.ell(40, 46, 33, 21, MOSS);
    // brows and eyes
    s.ell(22, 28, 11, 11, MOSS).ell(54, 26, 12, 12, MOSS);
    s.ell(20, 29, 7, 7, GLOW).ell(51, 28, 8, 7.6, GLOW);
    s.stamp(15, 28, ['0000000', '0000000', '.00000.'], INK).stamp(46, 27, ['00000000', '00000000', '.000000.'], INK);
    s.line(12, 22, 29, 25, 3, MOSS, 0.25).line(42, 23, 63, 19, 3, MOSS, 0.25);
    // the wide mouth
    s.line(8, 50, 24, 55, 2, INK, 0).line(24, 55, 52, 55, 2, INK, 0).line(52, 55, 71, 47, 2, INK, 0);
    s.ell(28, 45, 1.4, 1.2, INK).ell(36, 45, 1.4, 1.2, INK);
    // arms
    s.ell(22, 84, 11, 12, MOSS).ell(17, 95, 13, 4, MOSS).ell(66, 86, 12, 11, MOSS).ell(63, 96, 14, 4, MOSS);
    // a ruined tollgate grown into its back, bell lantern lit
    s.poly([72, 44, 80, 42, 78, 12, 71, 13], STONE).poly([98, 48, 107, 52, 104, 18, 97, 17], STONE);
    s.poly([66, 15, 110, 20, 112, 13, 90, 5, 67, 8], STONE).poly([64, 9, 90, 1, 116, 13, 114, 16, 90, 6, 65, 12], ramp('4a2024', '7a3430', 'a8503c', 'd47c50'));
    s.line(88, 13, 88, 20, 1, IRON).poly([83, 20, 94, 20, 94, 33, 83, 33], GLOW, 1, 0.4).line(82, 20, 94, 20, 2, IRON).line(82, 33, 94, 33, 2, IRON).line(88, 21, 88, 32, 1, IRON, 0.4);
    for (const [x, y, w] of [[74, 42, 9], [101, 50, 9], [60, 32, 8], [88, 44, 12], [70, 13, 5], [106, 18, 5]]) s.ell(x, y, w, 3.4, MOSS);
    for (const [x, y] of [[62, 30], [92, 42], [106, 48], [70, 40]]) s.ell(x, y, 2.4, 2.2, PETAL).set(x, y, GLOW[3]);
    for (const [x, y] of [[80, 62], [92, 70], [84, 76], [98, 62]]) s.ell(x, y, 3.4, 3, MOSS);
    return s.outline();
  })(),
  moth: (() => {
    const s = new Paint(128, 100);
    const wing = (f: 1 | -1) => {
      const X = (x: number) => 62 + f * x;
      s.poly([X(4), 40, X(20), 10, X(46), 2, X(60), 10, X(56), 34, X(40), 50, X(12), 54], WING, f < 0 ? 1 : 0.8, 0.1);
      s.poly([X(5), 52, X(34), 52, X(46), 66, X(38), 84, X(24), 92, X(10), 72], WING, 0.8, 0.05);
      s.ell(X(40), 24, 9, 9, IRON).ell(X(40), 24, 7, 7, GLOW).ell(X(40), 24, 2.6, 3.6, INK);
      s.ell(X(28), 68, 5.5, 5.5, IRON).ell(X(28), 68, 3.8, 3.8, GLOW);
      s.line(X(6), 42, X(28), 12, 1, WING, 1).line(X(8), 46, X(52), 32, 1, WING, 1);
    };
    wing(1); wing(-1);
    s.ell(62, 62, 9, 23, BELLY).line(55, 62, 69, 62, 2, BARK).line(55, 70, 69, 70, 2, BARK).line(57, 78, 67, 78, 2, BARK);
    s.ell(62, 42, 13, 9, STONE.slice(1)).ell(60, 31, 10.5, 9.5, STONE.slice(1));
    s.line(55, 24, 44, 9, 2, BARK).line(65, 24, 74, 8, 2, BARK);
    for (let i = 0; i < 4; i++) { s.line(52 - i * 3, 20 - i * 4, 47 - i * 3, 21 - i * 4, 1, BARK, 0.9); s.line(67 + i * 2, 20 - i * 4, 72 + i * 2, 21 - i * 4, 1, BARK, 0.9); }
    s.ell(54, 32, 4.4, 5, GLOW).ell(65, 32, 4.4, 5, GLOW);
    s.line(62, 86, 62, 90, 1, IRON).poly([57, 90, 67, 90, 67, 98, 57, 98], GLOW, 1, 0.5).line(56, 90, 67, 90, 1, IRON).line(56, 98, 67, 98, 1, IRON);
    return s.outline();
  })(),
};

const VIOLET = ramp('3c2a70', '6a50b0', 'a48ce0', 'e4d8ff');
const ICE = ramp('2c6a9c', '5cb0d8', 'a8e4f4', 'ffffff');
const ROSE = ramp('7c2c4c', 'c84c6c', 'f48c94', 'ffd4cc');
const icon = (f: (s: Paint) => void, bg: Ramp) => {
  const s = new Paint(24, 24);
  s.ell(12, 12, 12, 12, bg);
  const top = new Paint(24, 24);
  f(top); top.outline(0.2);
  top.d.forEach((c, i) => { if (c && s.d[i]) s.d[i] = c; });
  return s;
};
const DARK = ramp('14141f', '1c2030', '262c40', '303a50');

export const SKILL_ART: Record<SkillId | 'core', Paint> = {
  bonk: icon((s) => s.line(6, 18, 9, 15, 2, WOOD).line(6, 13, 11, 18, 2, SCARF).line(10, 14, 18, 6, 4, STEEL, 0.95), ramp('2a1418', '40202a', '583040', '6c4048')),
  guard: icon((s) => s.ell(12, 12, 8.6, 8.6, IRON).ell(12, 12, 6.6, 6.6, SHIELD).ell(12, 12, 2.4, 2.4, SCARF), DARK),
  kindle: icon((s) => s.poly([12, 3, 18, 11, 17, 18, 12, 21, 7, 18, 6, 12, 9, 13], ramp('b83420', 'f0662c', 'ffa038'), 0.9, 0.1).ell(12, 16, 3, 4, GLOW), ramp('2c1210', '441c18', '5c2820', '783828')),
  gale: icon((s) => { for (const [y, w] of [[7, 13], [12, 15], [17, 9]]) s.line(4, y, 3 + w, y, 2, ramp('4aa890', 'a0e8c0', 'f0fff0'), 0.8).line(3 + w, y, 4 + w, y - 3, 2, ramp('4aa890', 'a0e8c0', 'f0fff0'), 0.8); }, ramp('0c2c2c', '14403c', '1c5450', '287064')),
  snack: icon((s) => s.poly([9, 11, 15, 11, 16, 20, 8, 20], BELLY, 1, 0.4).ell(12, 9.5, 8.6, 5.6, ROSE).set(8, 8, STEEL[3]).set(12, 6, STEEL[3]).set(16, 9, STEEL[3]).set(9, 8, STEEL[3]).set(13, 6, STEEL[3]), ramp('2a1424', '401c34', '542844', '6c3854')),
  sand: icon((s) => { s.poly([3, 20, 4, 13, 9, 11, 12, 15, 11, 20], SCARF, 0.6, 0); for (const [x, y] of [[12, 9], [15, 12], [17, 7], [19, 13], [14, 5], [20, 9], [17, 16]]) s.set(x, y, SCARF[3]).set(x + 1, y, SCARF[2]).set(x, y + 1, SCARF[2]); }, ramp('2a2018', '40301c', '584424', '705a30')),
  frenzy: icon((s) => s.poly([13, 2, 5, 13, 11, 13, 8, 22, 19, 9, 13, 9, 17, 2], GLOW, 1, 0.2), ramp('3c1014', '581820', '78242c', '94383c')),
  core: icon((s) => { for (let i = 0; i < 8; i++) { const q = (i * Math.PI) / 4, r = i % 2 ? 7 : 10; s.line(12, 12, 12 + Math.cos(q) * r, 12 + Math.sin(q) * r, 2, GLOW, 0.6); } s.ell(12, 12, 4.4, 4.4, GLOW.slice(2)); }, VIOLET.slice(0, 2)),
  frost: icon((s) => s.poly([4, 20, 7, 9, 10, 20], ICE, 1, 0.2).poly([8, 20, 13, 3, 17, 20], ICE, 1, 0.1).poly([15, 20, 18, 11, 21, 20], ICE, 1, 0.2), ramp('0c1c3c', '142c54', '1c3c6c', '2c5488')),
};

export const PORTRAIT = (() => {
  const full = hero(), s = new Paint(30, 30);
  for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) s.set(x, y, full.get(x + 17, y + 6) ?? DARK[1]);
  return s;
})();

export const PASSIVE_ART: Record<PassiveId, Paint> = {
  cinder: icon((s) => s.poly([5, 5, 11, 5, 8, 14], STEEL, 1, 0.5).poly([13, 5, 19, 5, 16, 18], ramp('b83420', 'f0662c', 'ffa038'), 1, 0.2), DARK),
  hide: icon((s) => s.poly([6, 6, 12, 4, 18, 6, 19, 18, 5, 18], WOOD, 1, 0.1).line(12, 7, 12, 16, 1, SCARF, 0.9), DARK),
  scrounger: icon((s) => s.ell(9, 14, 5, 5, SCARF).ell(15, 9, 5, 5, SCARF).set(8, 12, GLOW[3]).set(14, 7, GLOW[3]), DARK),
  fingers: icon((s) => s.ell(11, 16, 5, 4.4, SKIN).line(7, 13, 5, 6, 2, SKIN).line(10, 12, 10, 4, 2, SKIN).line(14, 13, 16, 5, 2, SKIN).line(16, 15, 20, 11, 2, SKIN), DARK),
  showoff: icon((s) => s.poly([12, 3, 14, 9, 21, 9, 15, 13, 18, 20, 12, 16, 6, 20, 9, 13, 3, 9, 10, 9], GLOW, 1, 0.2), VIOLET.slice(0, 2)),
};
