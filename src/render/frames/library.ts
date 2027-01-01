import type { Joint } from '../rig';
import { beast, type BeastPlan, type Ways } from './beast';
import { crawler, type CrawlerPlan } from './crawler';
import type { Limb, V } from './motion';
import { person, type PersonPlan, type PersonWays } from './person';
import { slime, type SlimePlan } from './slime';
import { snake, type SnakePlan } from './snake';

/* The library of bodies. Pick a type, say how big and how heavy, leave off what it has not got, and sculpt on its joints:

     const b = quadruped(root, { size: 1.2, heft: 2, tail: false });
     flesh(b.trunk, hide, [...]);           // the back bends by itself
     clay.run(b.fore[0].up, hide, [...]);   // upper arm, then .mid and .end
     return b.model({ w: 3, h: 2.4 });

   It then walks, strikes, reels, looks about and falls down without another line. A foe with odd proportions passes its
   own measurements to beast(), person(), crawler(), snake() or slime() instead; these are only good places to start. */

const by = (k: number) => (v: V): V => [v[0] * k, v[1] * k, v[2] * k];
const limbBy = (l: Limb, k: number): Limb => { const f = by(k); return { top: f(l.top), mid: f(l.mid), end: f(l.end), tip: f(l.tip), r: l.r?.map((x) => x * k) as Limb['r'] }; };
export interface Build { /** 1 is as listed below. */ size?: number; /** Left out, it goes with size: twice as big is eight times the weight, and nearly three times as slow to change its mind. */ heft?: number }
const weigh = (o: Build, own: number) => o.heft ?? own * (o.size ?? 1) ** 2;

export interface BeastBuild extends Build { fore?: boolean; hind?: boolean; wings?: boolean; tail?: boolean; ways?: Partial<Ways> }
const fit = (p: BeastPlan, o: BeastBuild, own: number): BeastPlan => { const k = o.size ?? 1, f = by(k), l = (x?: Limb, on = true) => (x && on ? limbBy(x, k) : undefined); return { at: f(p.at), hips: f(p.hips), chest: f(p.chest), neck: p.neck.map(f), head: f(p.head), jaw: p.jaw && f(p.jaw), fore: l(p.fore, o.fore), hind: l(p.hind, o.hind), wing: l(p.wing, o.wings), tail: o.tail === false ? undefined : p.tail?.map(f), ways: { ...p.ways, heft: weigh(o, own), ...o.ways } }; };

/** Hounds, boars, bears, rats. */
export const QUADRUPED: BeastPlan = {
  at: [0, 1, 0], hips: [0, 0.02, -0.55], chest: [0, 0, 0.42], neck: [[0, 0.1, 0.6], [0, 0.3, 0.78]], head: [0, 0.46, 0.94], jaw: [0, 0.38, 1.02],
  fore: { top: [0.17, -0.06, 0.44], mid: [0.2, -0.42, 0.3], end: [0.19, -0.86, 0.4], tip: [0.19, -1, 0.48], r: [0.13, 0.08, 0.05, 0.06] }, hind: { top: [0.16, -0.02, -0.54], mid: [0.2, -0.38, -0.34], end: [0.19, -0.7, -0.7], tip: [0.19, -1, -0.6], r: [0.17, 0.1, 0.045, 0.06] },
  tail: [[0, 0.06, -0.7], [0, -0.02, -0.95], [0, -0.12, -1.18], [0, -0.16, -1.4]], ways: { heft: 1, rear: [0.25, 0.75], gape: 0.6 },
};
/** Newts, toads, crocodiles: legs out to the side and a back that swings. */
export const AMPHIBIAN: BeastPlan = {
  at: [0, 0.5, 0], hips: [0, -0.04, -0.6], chest: [0, 0, 0.45], neck: [[0, 0.02, 0.66]], head: [0, 0.05, 0.84], jaw: [0, -0.06, 0.82],
  fore: { top: [0.24, -0.06, 0.42], mid: [0.6, 0.02, 0.36], end: [0.66, -0.4, 0.5], tip: [0.68, -0.5, 0.62], r: [0.13, 0.09, 0.07, 0.08] }, hind: { top: [0.22, -0.08, -0.58], mid: [0.6, 0.06, -0.42], end: [0.64, -0.38, -0.66], tip: [0.68, -0.5, -0.5], r: [0.16, 0.1, 0.07, 0.09] },
  tail: [[0, -0.08, -0.82], [0, -0.14, -1.12], [0, -0.2, -1.42], [0, -0.26, -1.72], [0, -0.28, -1.98]], ways: { heft: 2, sprawl: 1, rear: [0.3, 0.7], gape: 0.8, tail: 0.8 },
};
/** The whole of it. Without the fore legs it is a wyvern; without the wings, a drake; without any legs, use a snake. */
export const DRAGON: BeastPlan = {
  at: [0, 1.5, 0], hips: [0, 0, -0.75], chest: [0, 0.1, 0.65], neck: [[0, 0.3, 0.95], [0, 0.66, 1.18], [0, 1.04, 1.3], [0, 1.4, 1.42]], head: [0, 1.62, 1.64], jaw: [0, 1.52, 1.68],
  fore: { top: [0.32, -0.1, 0.66], mid: [0.42, -0.66, 0.44], end: [0.4, -1.3, 0.62], tip: [0.4, -1.5, 0.82], r: [0.22, 0.14, 0.1, 0.12] }, hind: { top: [0.32, -0.04, -0.74], mid: [0.44, -0.62, -0.4], end: [0.4, -1.08, -0.92], tip: [0.42, -1.5, -0.72], r: [0.32, 0.18, 0.1, 0.13] },
  wing: { top: [0.24, 0.36, 0.5], mid: [0.86, 0.74, 0.1], end: [1.24, 0.6, -0.62], tip: [1.5, 0.2, -1.6], r: [0.12, 0.08, 0.06, 0.02] },
  tail: [[0, 0, -1.02], [0, -0.14, -1.46], [0, -0.32, -1.9], [0, -0.5, -2.32], [0, -0.64, -2.72], [0, -0.7, -3.1]], ways: { heft: 5, rear: [0.35, 0.95], neck: 1.1, gape: 0.8, wing: 1, beat: 9 },
};
/** Crows, hens, ostriches. */
export const BIRD: BeastPlan = {
  at: [0, 0.9, 0], hips: [0, -0.04, -0.2], chest: [0, 0.08, 0.2], neck: [[0, 0.2, 0.32], [0, 0.42, 0.42]], head: [0, 0.6, 0.46], jaw: [0, 0.56, 0.52],
  hind: { top: [0.13, -0.1, -0.08], mid: [0.16, -0.36, 0.1], end: [0.15, -0.62, -0.12], tip: [0.15, -0.9, 0.04], r: [0.12, 0.05, 0.03, 0.03] }, wing: { top: [0.2, 0.14, 0.18], mid: [0.42, 0.08, -0.06], end: [0.44, 0.0, -0.36], tip: [0.36, -0.1, -0.78], r: [0.07, 0.05, 0.03, 0.01] },
  tail: [[0, -0.02, -0.42]], ways: { heft: 0.5, hop: 1, peck: 1, wing: 1, beat: 16, neck: 0.8, gape: 0.7, rear: [0.1, 0.35], tail: 0.5 },
};
export const quadruped = (root: Joint, o: BeastBuild = {}) => beast(root, fit(QUADRUPED, { wings: false, ...o }, 1));
export const amphibian = (root: Joint, o: BeastBuild = {}) => beast(root, fit(AMPHIBIAN, o, 2));
export const dragon = (root: Joint, o: BeastBuild = {}) => beast(root, fit(DRAGON, o, 5));
export const wyvern = (root: Joint, o: BeastBuild = {}) => { const p: BeastPlan = { ...DRAGON, hips: [0, -0.02, -0.3], chest: [0, 0.22, 0.72], neck: DRAGON.neck.map(([x, y, z]) => [x, y + 0.12, z + 0.04]), head: [0, 1.74, 1.68], jaw: [0, 1.64, 1.72], hind: { top: [0.34, -0.06, -0.24], mid: [0.48, -0.6, 0.18], end: [0.44, -1.08, -0.36], tip: [0.46, -1.5, -0.06], r: [0.34, 0.19, 0.11, 0.14] }, tail: DRAGON.tail!.map(([x, y, z]) => [x, y, z + 0.42]) }; return beast(root, fit(p, { fore: false, ...o }, 4)); };
export const bird = (root: Joint, o: BeastBuild = {}) => beast(root, fit(BIRD, o, 0.5));

export interface PersonBuild extends Build { ways?: Partial<PersonWays> }
/** A person of 2.6, which is what everything else is measured against. */
export const PERSON: PersonPlan = {
  hips: [0, 1.28, 0], waist: [0, 1.46, 0.01], chest: [0, 1.76, 0.0], neck: [0, 2.06, 0.02], head: [0, 2.24, 0.06], jaw: [0, 2.2, 0.1],
  arm: { top: [0.29, 1.98, 0], mid: [0.36, 1.56, -0.04], end: [0.38, 1.18, 0.06], tip: [0.38, 1.02, 0.09], r: [0.085, 0.06, 0.04, 0.05] }, leg: { top: [0.14, 1.24, 0], mid: [0.16, 0.68, 0.05], end: [0.16, 0.12, -0.03], tip: [0.17, 0, 0.06], r: [0.13, 0.08, 0.05, 0.06] }, ways: { heft: 1 },
};
/** One of these at another size, for a body that then moves a few of its bones. */
export const sized = (p: PersonPlan, o: PersonBuild, own: number): PersonPlan => { const k = o.size ?? 1, f = by(k); return { hips: f(p.hips), waist: f(p.waist), chest: f(p.chest), neck: f(p.neck), head: f(p.head), jaw: p.jaw && f(p.jaw), arm: limbBy(p.arm, k), leg: limbBy(p.leg, k), ways: { ...p.ways, heft: weigh(o, own), ...o.ways } }; };
/** Goblins, imps, children of the wrong sort: short legs, long arms, big head, never still. */
export const SMALL: PersonPlan = {
  hips: [0, 0.56, -0.04], waist: [0, 0.68, -0.02], chest: [0, 0.9, 0.04], neck: [0, 1.08, 0.12], head: [0, 1.18, 0.2], jaw: [0, 1.14, 0.26],
  arm: { top: [0.24, 1.04, 0.04], mid: [0.36, 0.74, -0.06], end: [0.36, 0.44, 0.08], tip: [0.36, 0.3, 0.14], r: [0.075, 0.05, 0.05, 0.06] }, leg: { top: [0.13, 0.54, -0.04], mid: [0.18, 0.32, 0.1], end: [0.16, 0.09, -0.08], tip: [0.18, 0, 0.06], r: [0.1, 0.07, 0.045, 0.06] }, ways: { heft: 0.45, crouch: 1, wide: 0.6, blow: ['swipe', 'both'], gape: 0.5, hands: { main: [0.35, -0.75, 0.3], off: [0.4, -0.7, 0.35] } },
};
/** Ogres, giants, jotunns: everything above the belt, and arms to the knee. */
export const BIG: PersonPlan = {
  hips: [0, 1.6, -0.08], waist: [0, 1.86, -0.04], chest: [0, 2.36, 0.04], neck: [0, 2.8, 0.22], head: [0, 2.94, 0.38], jaw: [0, 2.86, 0.46],
  arm: { top: [0.66, 2.72, 0.06], mid: [0.88, 1.96, -0.06], end: [0.9, 1.2, 0.16], tip: [0.9, 0.86, 0.24], r: [0.27, 0.19, 0.16, 0.2] }, leg: { top: [0.28, 1.54, -0.06], mid: [0.34, 0.86, 0.06], end: [0.34, 0.18, -0.08], tip: [0.36, 0, 0.12], r: [0.28, 0.2, 0.14, 0.17] }, ways: { heft: 4, wide: 0.6, waddle: 0.3, blow: ['swipe', 'both'], hands: { main: [0.24, -0.88, 0.16], off: [0.28, -0.86, 0.2] } },
};
/** Butchers, abbots, innkeepers. The belly arrives after he does. */
export const FAT: PersonPlan = {
  hips: [0, 1.0, -0.02], waist: [0, 1.24, 0.04], chest: [0, 1.66, 0.0], neck: [0, 2.0, 0.04], head: [0, 2.14, 0.1], jaw: [0, 2.08, 0.16],
  arm: { top: [0.46, 1.86, 0], mid: [0.68, 1.46, -0.04], end: [0.72, 1.08, 0.12], tip: [0.72, 0.92, 0.18], r: [0.18, 0.13, 0.09, 0.1] }, leg: { top: [0.24, 0.96, 0], mid: [0.28, 0.54, 0.05], end: [0.27, 0.12, -0.03], tip: [0.3, 0, 0.1], r: [0.24, 0.17, 0.11, 0.12] }, ways: { heft: 2.4, wide: 1, waddle: 1, gut: 1, blow: ['swipe', 'both'], hands: { main: [0.55, -0.7, 0.2], off: [0.55, -0.7, 0.2] } },
};
export const smallPerson = (root: Joint, o: PersonBuild = {}) => person(root, sized(SMALL, o, 0.45));
export const tallPerson = (root: Joint, o: PersonBuild = {}) => person(root, sized(PERSON, o, 1));
export const bigPerson = (root: Joint, o: PersonBuild = {}) => person(root, sized(BIG, o, 4));
export const fatPerson = (root: Joint, o: PersonBuild = {}) => person(root, sized(FAT, o, 2.4));
/** Bones: a person with nothing to hold him together and nothing to weigh him down. */
export const undead = (root: Joint, o: PersonBuild = {}) => person(root, sized({ ...PERSON, ways: { heft: 0.6, rattle: 1, crouch: 0.8, blow: ['chop', 'both'], gape: 0.6, hands: { main: [0.2, -0.85, 0.3], off: [0.26, -0.72, 0.42] } } }, o, 0.6));

const LEG = (q: number, r: number, h: number): Limb => { const x = Math.cos(q), z = Math.sin(q); return { top: [0.24 * x, -0.04, 0.24 * z], mid: [0.8 * x * r, 0.5, 0.8 * z * r], end: [1.2 * x * r, -h * 0.55, 1.2 * z * r], tip: [1.3 * x * r, -h, 1.3 * z * r], r: [0.07, 0.055, 0.035, 0.012] }; };
export const CRAWLER: CrawlerPlan = { at: [0, 0.8, 0], head: [0, 0, 0.3], back: [0, 0.06, -0.3], legs: [1.05, 0.4, -0.3, -0.95].map((q) => LEG(q, 1, 0.8)), ways: { heft: 1 } };
/** Spiders, crabs, beetles. legs: how many of the pairs to keep, from the front. */
export const legged = (root: Joint, o: Build & { legs?: number; ways?: Partial<CrawlerPlan['ways']> } = {}) => { const k = o.size ?? 1, f = by(k), p = CRAWLER; return crawler(root, { at: f(p.at), head: f(p.head!), back: f(p.back!), legs: p.legs.slice(0, o.legs ?? 4).map((l) => limbBy(l, k)), ways: { ...p.ways, heft: weigh(o, 1), ...o.ways } }); };

export const SNAKE: SnakePlan = {
  at: [0, 0.2, 0], rise: [[0, 0.22, 0.2], [0, 0.56, 0.24], [0, 0.94, 0.12], [0, 1.28, 0.1], [0, 1.54, 0.26]], head: [0, 1.66, 0.46], jaw: [0, 1.6, 0.48],
  trail: Array.from({ length: 9 }, (_, i): V => [0, 0, -0.3 - i * 0.3]), ways: { heft: 1.4 },
};
/** Snakes, worms, eels. trail: false roots it to the floor, like something out of a pipe. */
export const serpent = (root: Joint, o: Build & { trail?: boolean; ways?: Partial<SnakePlan['ways']> } = {}) => { const k = o.size ?? 1, f = by(k), p = SNAKE; return snake(root, { at: f(p.at), rise: p.rise.map(f), head: f(p.head), jaw: f(p.jaw!), trail: o.trail === false ? undefined : p.trail!.map(f), ways: { ...p.ways, heft: weigh(o, 1.4), ...o.ways } }); };
export const SLIME: SlimePlan = { size: [0.75, 1.1, 0.75], gait: 'hop', ways: { heft: 1.2 } };
export const blob = (root: Joint, o: Build & { ways?: Partial<SlimePlan['ways']> } = {}) => slime(root, { ...SLIME, size: by(o.size ?? 1)(SLIME.size), ways: { ...SLIME.ways, heft: weigh(o, 1.2), ...o.ways } });
