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

export const PASSIVE_ART: Record<PassiveId, Paint> = {
  cinder: icon((s) => s.poly([5, 5, 11, 5, 8, 14], STEEL, 1, 0.5).poly([13, 5, 19, 5, 16, 18], ramp('b83420', 'f0662c', 'ffa038'), 1, 0.2), DARK),
  hide: icon((s) => s.poly([6, 6, 12, 4, 18, 6, 19, 18, 5, 18], WOOD, 1, 0.1).line(12, 7, 12, 16, 1, SCARF, 0.9), DARK),
  scrounger: icon((s) => s.ell(9, 14, 5, 5, SCARF).ell(15, 9, 5, 5, SCARF).set(8, 12, GLOW[3]).set(14, 7, GLOW[3]), DARK),
  fingers: icon((s) => s.ell(11, 16, 5, 4.4, SKIN).line(7, 13, 5, 6, 2, SKIN).line(10, 12, 10, 4, 2, SKIN).line(14, 13, 16, 5, 2, SKIN).line(16, 15, 20, 11, 2, SKIN), DARK),
  showoff: icon((s) => s.poly([12, 3, 14, 9, 21, 9, 15, 13, 18, 20, 12, 16, 6, 20, 9, 13, 3, 9, 10, 9], GLOW, 1, 0.2), VIOLET.slice(0, 2)),
};
