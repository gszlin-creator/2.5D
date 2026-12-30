import type { PassiveId, SkillId } from '../sim/data';
import { Paint, ramp, type Ramp } from './paint';

const SKIN = ramp('4a6a24', '7a9c30', 'aacb48', 'd4ea74');
const SHIELD = ramp('10303c', '1b4a55', '2a6e74', '46988f', '78c0a4');
const SCARF = ramp('8a4a18', 'c87a20', 'f0ac34', 'ffd870');
const STEEL = ramp('4a5670', '8494ac', 'c4d2dc', 'ffffff');
const WOOD = ramp('3a2220', '5c3828', '86563a', 'b07c4c');
const GLOW = ramp('d8761c', 'ffb43c', 'ffe07c', 'fffbd8');
const IRON = ramp('1c1c2a', '34364a', '565c74', '848ca0');

const BELLY = ramp('8a7a4c', 'bcaa64', 'e2d48c', 'f8f0b8');

const VIOLET = ramp('3c2a70', '6a50b0', 'a48ce0', 'e4d8ff');
const ROSE = ramp('7c2c4c', 'c84c6c', 'f48c94', 'ffd4cc');
const icon = (f: (s: Paint) => void, bg: Ramp) => {
  const s = new Paint(24, 24);
  s.ell(12, 12, 12, 12, bg);
  const top = new Paint(24, 24);
  f(top); top.outline(0.2);
  top.d.forEach((c, i) => { if (c && s.d[i]) s.d[i] = c; });
  return s;
};
const BONE = ramp('6c5c48', 'a8946c', 'dcc898', 'fff4d0');
const TEAL = ramp('186068', '30a0a0', '78e8d8', 'e0fff8');
const RUST = ramp('4c2820', '844430', 'b46c40', 'dc9c60');
const DARK = ramp('14141f', '1c2030', '262c40', '303a50');

export const SKILL_ART: Record<SkillId | 'core', Paint> = {
  bonk: icon((s) => s.poly([15, 2, 17, 8, 22, 6, 19, 11, 23, 14, 18, 15, 19, 21, 15, 17, 12, 20, 12, 5], GLOW, 1, 0.1).poly([1, 8, 7, 9, 5, 14], SKIN, 0.8, 0.1).ell(9, 13, 6.4, 7, SKIN).line(4, 7, 10, 6, 3, WOOD, 0.4).line(9, 11, 13, 13, 1, IRON, 0.1).set(11, 14, SCARF[3]), ramp('2a1418', '40202a', '583040', '6c4048')),
  guard: icon((s) => s.ell(12, 12, 8.6, 8.6, IRON).ell(12, 12, 6.6, 6.6, SHIELD).ell(12, 12, 2.4, 2.4, SCARF), DARK),
  kindle: icon((s) => s.poly([11, 1, 16, 6, 14, 9, 9, 9, 8, 5], ramp('b83420', 'f0662c', 'ffa038'), 0.9, 0.1).ell(12, 6, 1.6, 2, GLOW).line(12, 9, 12, 12, 3, STEEL, 0.7).ell(12, 17, 5.4, 5, SHIELD).line(9, 15, 9, 18, 1, STEEL, 1), ramp('2c1210', '441c18', '5c2820', '783828')),
  gale: icon((s) => s.poly([3, 7, 14, 11, 14, 14, 3, 18], ramp('5c1c1c', '8c3424', 'b85a38'), 0.8, 0.3).line(1, 6, 14, 10, 2, WOOD, 0.9).line(1, 19, 14, 14, 2, WOOD, 0.6).line(14, 12, 18, 12, 2, SCARF).line(20, 9, 22, 7, 1, STEEL, 1).line(20, 12, 23, 12, 1, STEEL, 1).line(20, 15, 22, 17, 1, STEEL, 1), ramp('0c2c2c', '14403c', '1c5450', '287064')),
  snack: icon((s) => s.poly([4, 9, 17, 6, 20, 17, 7, 20], SKIN, 0.7, 0.2).line(6, 14, 18, 12, 1, ROSE, 0.2).line(8, 11, 9, 16, 1, ROSE, 0.7).line(12, 10, 13, 15, 1, ROSE, 0.7).line(16, 9, 17, 14, 1, ROSE, 0.7).line(14, 9, 21, 2, 2, STEEL, 1), ramp('2a1424', '401c34', '542844', '6c3854')),
  sand: icon((s) => { s.poly([3, 20, 4, 13, 9, 11, 12, 15, 11, 20], SCARF, 0.6, 0); for (const [x, y] of [[12, 9], [15, 12], [17, 7], [19, 13], [14, 5], [20, 9], [17, 16]]) s.set(x, y, SCARF[3]).set(x + 1, y, SCARF[2]).set(x, y + 1, SCARF[2]); }, ramp('2a2018', '40301c', '584424', '705a30')),
  frenzy: icon((s) => s.poly([5, 9, 18, 8, 19, 17, 15, 21, 8, 21, 5, 16], SKIN, 0.8, 0.1).line(9, 8, 9, 13, 1, IRON, 0.1).line(12, 8, 12, 13, 1, IRON, 0.1).line(15, 8, 15, 13, 1, IRON, 0.1).line(5, 15, 12, 15, 3, SKIN, 0.9).line(4, 5, 2, 2, 2, GLOW).line(12, 5, 12, 1, 2, GLOW).line(20, 5, 22, 2, 2, GLOW), ramp('3c1014', '581820', '78242c', '94383c')),
  core: icon((s) => { for (let i = 0; i < 8; i++) { const q = (i * Math.PI) / 4, r = i % 2 ? 7 : 10; s.line(12, 12, 12 + Math.cos(q) * r, 12 + Math.sin(q) * r, 2, GLOW, 0.6); } s.ell(12, 12, 4.4, 4.4, GLOW.slice(2)); }, VIOLET.slice(0, 2)),
  frost: icon((s) => { s.line(2, 18, 22, 18, 2, IRON, 0.8); for (const q of [1, -1]) { s.line(12 + 9 * q, 17, 12 + 8 * q, 9, 2, STEEL, 0.6).line(12 + 8 * q, 9, 12 + 3 * q, 5, 2, STEEL, 0.8); for (const [x, y] of [[7, 14], [6, 11], [4, 8]]) s.line(12 + x * q, y, 12 + (x - 3) * q, y + 1, 1, BELLY, 1); } s.ell(12, 17, 3, 2, SCARF); }, ramp('1c1c24', '2a2c38', '3a3e4c', '4c5262')),
  jar: icon((s) => s.poly([12, 1, 16, 7, 14, 10, 10, 10, 8, 6], ramp('b83420', 'f0662c', 'ffa038'), 0.9, 0.1).ell(12, 7, 1.6, 2.2, GLOW).ell(12, 16, 6.4, 5.6, IRON).line(8, 11, 16, 11, 2, IRON, 1).poly([8, 14, 11, 13, 10, 18], GLOW, 1, 0.3).poly([13, 13, 17, 14, 15, 19], GLOW, 1, 0.3), ramp('301008', '541c0c', '742c10', '94441c')),
  skull: icon((s) => s.ell(12, 11, 7, 6.6, BONE).line(9, 18, 15, 18, 4, BONE, 0.6).ell(9, 12, 2, 2.2, IRON.slice(0, 2)).ell(15, 12, 2, 2.2, IRON.slice(0, 2)).set(9, 12, TEAL[3]).set(15, 12, TEAL[3]).line(12, 14, 12, 15, 1, IRON, 0).line(10, 18, 10, 20, 1, IRON, 0).line(12, 18, 12, 20, 1, IRON, 0).line(14, 18, 14, 20, 1, IRON, 0).poly([6, 6, 6, 1, 9, 4, 12, 0, 15, 4, 18, 1, 18, 6], SCARF, 0.9, 0.2), ramp('0c1c24', '143038', '1c444c', '285c60')),
  bell: icon((s) => s.poly([12, 3, 16, 6, 17, 14, 20, 18, 4, 18, 7, 14, 8, 6], SCARF, 0.8, 0.2).line(5, 18, 19, 18, 2, SCARF, 1).ell(12, 20, 2, 2, IRON).line(12, 1, 12, 4, 2, IRON, 1).line(2, 7, 1, 11, 1, VIOLET, 1).line(22, 7, 23, 11, 1, VIOLET, 1), ramp('1c1430', '2c2048', '3c2c60', '504080')),
  idol: icon((s) => s.poly([7, 4, 17, 4, 19, 12, 16, 21, 8, 21, 5, 12], IRON, 0.9, 0.2).ell(12, 12, 5, 5.4, ROSE).ell(12, 12, 2.4, 2.8, IRON.slice(0, 2)).set(12, 8, BONE[3]).set(8, 11, BONE[3]).set(16, 11, BONE[3]).set(9, 15, BONE[3]).set(15, 15, BONE[3]).set(12, 17, BONE[3]).ell(8, 5, 1.2, 1.2, GLOW).ell(16, 5, 1.2, 1.2, GLOW), ramp('300c14', '4c1420', '681c2c', '842c3c')),
  anchor: icon((s) => s.ell(12, 4, 3, 3, RUST).ell(12, 4, 1.2, 1.2, IRON.slice(0, 2)).line(12, 7, 12, 20, 3, RUST, 0.8).line(7, 9, 17, 9, 2, RUST, 1).line(3, 13, 6, 18, 3, RUST, 0.7).line(6, 18, 12, 21, 3, RUST, 0.5).line(21, 13, 18, 18, 3, RUST, 0.7).line(18, 18, 12, 21, 3, RUST, 0.5).poly([1, 15, 3, 10, 6, 14], RUST, 1, 0.3).poly([23, 15, 21, 10, 18, 14], RUST, 1, 0.3), ramp('0c2030', '143448', '1c4860', '2c607c')),
  soul: icon((s) => s.line(8, 4, 16, 4, 1, IRON, 1).line(8, 4, 7, 8, 1, IRON, 1).line(16, 4, 17, 8, 1, IRON, 1).poly([6, 9, 18, 9, 16, 6, 8, 6], IRON, 1, 0.3).poly([7, 10, 17, 10, 16, 19, 8, 19], TEAL, 1, 0.4).ell(12, 14, 2.6, 3, TEAL.slice(2)).set(11, 14, IRON[0]).set(13, 14, IRON[0]).line(7, 20, 17, 20, 2, IRON, 1), ramp('081c24', '0c3038', '14444c', '1c5c60')),
};

export const PASSIVE_ART: Record<PassiveId, Paint> = {
  cinder: icon((s) => s.poly([5, 5, 11, 5, 8, 14], STEEL, 1, 0.5).poly([13, 5, 19, 5, 16, 18], ramp('b83420', 'f0662c', 'ffa038'), 1, 0.2), DARK),
  hide: icon((s) => s.poly([6, 6, 12, 4, 18, 6, 19, 18, 5, 18], WOOD, 1, 0.1).line(12, 7, 12, 16, 1, SCARF, 0.9), DARK),
  scrounger: icon((s) => s.ell(9, 14, 5, 5, SCARF).ell(15, 9, 5, 5, SCARF).set(8, 12, GLOW[3]).set(14, 7, GLOW[3]), DARK),
  fingers: icon((s) => s.ell(11, 16, 5, 4.4, SKIN).line(7, 13, 5, 6, 2, SKIN).line(10, 12, 10, 4, 2, SKIN).line(14, 13, 16, 5, 2, SKIN).line(16, 15, 20, 11, 2, SKIN), DARK),
  showoff: icon((s) => s.poly([12, 3, 14, 9, 21, 9, 15, 13, 18, 20, 12, 16, 6, 20, 9, 13, 3, 9, 10, 9], GLOW, 1, 0.2), VIOLET.slice(0, 2)),
};
