import * as THREE from 'three';
import type { ItemId } from '../sim/hoard';
import type { Beat, Cue } from '../sound/cues';
import type { Act } from './acts';
import type { Fx } from './fx';
import type { Prop } from './props';

/* What it looks like when a skill that comes from his gear goes off. The rules lend each of them some other skill's name to
   travel under (`like` in hoard.ts); what is seen and heard is its own, and is here. Gear not listed looks like what it borrows. */

/** What the stage lends one of these to work with. Places are fresh copies. */
export interface Scene {
  art: Fx; dir: { x: number; y: number }; high: number; /** Half the foe's height, or what can be reached of it. */ mid: number; pace: number;
  hero(): THREE.Vector3; mark(): THREE.Vector3; /** His left hand, and whatever is in it. */ palm(): THREE.Vector3;
  at(t: number, f: () => void): void; pulse(at: THREE.Vector3, c: number, k: number): void; shake(k: number): void; stop(s: number): void; /** In and back out: leap for the long way. */ lunge(k: number, leap?: boolean): void;
  toss(id: Prop, time: number, arc: number): void; paw(): void; flinch(): void;
}
interface Gift { act: Act; beats: readonly Beat[]; lands?: Cue; wind(s: Scene): void; hit(s: Scene, flare: boolean): void }

const C = (h: string, k = 1) => new THREE.Color(h).multiplyScalar(k);
const GOLD = C('#ffc050'), BLUE = C('#70c8ff'), ICE = C('#b8ecff'), EMBER = C('#ff7828'), STEEL = C('#c8d4e0'), BONE = C('#f0e4c8'), BLOOD = C('#a02018'), GLASS = C('#8cf0e0'), DIRT = C('#6a5038'), SAND = C('#d8b070');
const chest = (s: Scene) => { const m = s.mark(); m.x -= s.dir.x * 0.4; m.z -= s.dir.y * 0.4; m.y += s.mid; return m; };
/** Six punches: when each of them arrives. */
const PUNCHES = [0, 1, 2, 3, 4, 5].map((i) => 0.1 + i * 0.19), JAB = 0.19;

export const GIFTS: Partial<Record<ItemId, Gift>> = {
  // held up to his eye, and it looks back; what the foe was going to do comes to him early
  orb: {
    act: { pose: [['peer', 0, 1.1]], hit: 0.5, end: 1.1 }, beats: [[0.1, 'light']], lands: 'keen',
    wind(s) { s.at(0.18, () => s.art.gather(s.palm(), BLUE, 0.3, 16, 1.5)); },
    hit(s) { const a = s.palm(), b = chest(s); s.art.star(a, 1.2, BLUE, 0.25); s.pulse(a, 0x70c8ff, 16); for (let i = 0; i < 3; i++) { const c = a.clone().lerp(b, 0.5); c.y += 0.9 - i * 0.5; s.art.trail(b, a, BLUE, { c, time: 0.5, wait: i * 0.06, fat: true }); } s.art.seal('ward', s.mark(), 2.6, BLUE, 1.2, 1); },
  },
  // lit, a moment to be seen, and then over his shoulder at them
  candle: {
    act: { pose: [['taper', 0, 1.3]], hit: 0.92, end: 1.25 }, beats: [[0.1, 'light'], [0.53, 'lob']], lands: 'coals',
    wind(s) { for (let i = 0; i < 8; i++) s.at(0.12 + i * 0.05, () => { const q = s.palm(); q.y += 0.45 * s.high; s.art.ember(q, 0, 1, 0, EMBER, 1.8, 0.4); }); s.at(0.55, () => s.toss('candle', 0.37 * s.pace, 1.1)); },
    hit(s) { const p = s.mark(), m = chest(s); s.art.star(m, 1, EMBER, 0.16); s.art.shards(m, 12, 3, 0.05, BONE, { life: 0.8 }); s.art.ring(p, EMBER, 34, 5, 0.5); s.art.blaze(p, 0.8, 34, 0.9, 0.4); s.art.smoulder(p, 1.5, 46, 3); s.pulse(p, 0xff7020, 20); s.art.punch(0.1); },
  },
  // over his head, three swings of the arm, and the third one is the one that counts
  bell: {
    act: { pose: [['chime', 0, 1.35]], hit: 0.95, end: 1.35 }, beats: [[0.35, 'jingle', { vol: 0.5 }], [0.65, 'jingle', { vol: 0.8 }]], lands: 'toll',
    wind(s) { for (const [t, k] of [[0.35, 0.3], [0.65, 0.5]]) s.at(t, () => { const q = s.palm(); s.art.star(q, k, GOLD, 0.12); s.art.ring(s.hero(), GOLD, 14, 2, 0.4); }); },
    hit(s) { const q = s.palm(), p = s.mark(); s.art.star(q, 1.2, GOLD, 0.25); s.pulse(q, 0xffd080, 18); for (let i = 0; i < 3; i++) s.at(i * 0.1, () => { s.art.ring(s.hero(), GOLD, 40, 5 + i * 2, 0.6); s.art.ring(s.mark(), GOLD, 26, 3 + i * 1.5, 0.5); }); s.art.seal('crack', p, 3, SAND, 1.8, 0.3); s.art.dust(p, 14, 2.6, 0.2, DIRT, 0.8); s.shake(0.45); s.stop(0.06); s.art.punch(0.16); },
  },
  // the club itself, both feet off the floor, and everything it touches goes white
  jotunn: {
    act: { pose: [['cut', 0, 1.9]], hit: 0.8, end: 1.5 }, beats: [[0.45, 'swish']], lands: 'slam',
    wind(s) { s.at(0.1, s.paw); s.at(0.2, () => { const q = s.hero(); q.y += 1.8 * s.high; s.art.gather(q, ICE, 0.5, 20, 1.5); }); s.at(0.65, () => s.lunge(1, true)); },
    hit(s) { const p = s.mark(), m = chest(s); s.art.slash(m, 1.6, -1.2, ICE); s.art.star(m, 1.3, ICE, 0.22); s.art.seal('crack', p, 4.2, ICE, 3, 0.5); s.art.shards(m, 34, 4.4, 0.065, ICE, { glow: true, boost: 0.8, g: 9, life: 1 }); s.art.ring(p, ICE, 40, 6, 0.5); for (let i = 0; i < 9; i++) s.art.puff(p, Math.cos(i * 0.7) * 1.8, 0.4, Math.sin(i * 0.7) * 1.8, 0.2, 0.9, ICE); s.pulse(m, 0xb0e8ff, 20); s.shake(0.6); s.stop(0.08); s.art.punch(0.2); },
  },
  // left, left, left
  duster: {
    act: { pose: PUNCHES.map((t) => ['jab', t - 0.08, t - 0.08 + JAB] as const), hit: PUNCHES[5], end: 1.35 }, beats: PUNCHES.slice(0, 5).map((t): Beat => [t, 'thump', { vol: 0.8 }]), lands: 'slap',
    wind(s) { for (const t of PUNCHES) { s.at(Math.max(0, t - 0.08), () => s.lunge(0.75)); if (t < PUNCHES[5]) s.at(t, () => { const m = chest(s); m.y += (Math.random() - 0.5) * 0.5; s.art.star(m, 0.5, GOLD, 0.11); s.art.shards(m, 4, 2.6, 0.04, GOLD, { life: 0.4 }); s.shake(0.14); s.flinch(); }); } },
    hit(s) { const m = chest(s), p = s.mark(); s.art.star(m, 1.3, GOLD, 0.2); s.art.spit(m, s.dir.x, s.dir.y, 50, 5.5, GOLD); s.art.dust(p, 10, 2.6, 0.18, DIRT, 0.7); s.pulse(m, 0xffd080, 14); s.shake(0.45); s.stop(0.07); s.art.punch(0.16); },
  },
  // arms out, all the way in, and hold on
  knight: {
    act: { pose: [['charge', 0, 0.5], ['hug', 0.5, 1.45]], hit: 0.8, end: 1.45 }, beats: [[0.05, 'scurry'], [0.25, 'scurry'], [0.4, 'scurry']], lands: 'chomp',
    wind(s) { for (const t of [0.05, 0.2, 0.35]) s.at(t, s.paw); s.at(0.62, () => s.lunge(1, true)); },
    hit(s) { const m = chest(s); s.art.star(m, 0.8, STEEL, 0.15); for (let i = 0; i < 3; i++) s.at(i * 0.09, () => { s.art.shards(m, 12, 3.2, 0.05, i % 2 ? STEEL : BLOOD, { life: 0.7 }); s.shake(0.25); }); s.pulse(m, 0xffe0b0, 9); s.stop(0.05); },
  },
  // the goggles come down, and for once he has a good look
  smoke: {
    act: { pose: [['ogle', 0, 1.15]], hit: 0.6, end: 1.15 }, beats: [[0.25, 'lid', { vol: 0.5 }]], lands: 'keen',
    wind(s) { s.at(0.25, () => s.art.gather(eyes(s), GLASS, 0.32, 14, 1)); },
    hit(s) { const a = eyes(s), b = chest(s); s.art.star(a, 1, GLASS, 0.3); s.pulse(a, 0x80ffe8, 10); for (const u of [-0.07, 0.07]) { const c = a.clone(); c.y += u; s.art.trail(c, b, GLASS, { time: 0.5, fat: true }); } s.art.star(b, 0.6, GLASS, 0.3); },
  },
};
const eyes = (s: Scene) => { const q = s.hero(); q.x += s.dir.x * 0.4 * s.high; q.z += s.dir.y * 0.4 * s.high; q.y += 1.15 * s.high; return q; };
export const actFor = (usual: Act, gift?: ItemId) => (gift && GIFTS[gift]?.act) || usual;
