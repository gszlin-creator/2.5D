import { Joint, type Model, type Pose } from '../rig';
import { clamp, type Cue, ease, Feet, glance, type Limb, mirror, mix, Motor, placeOf, Reach, sinews, Spring, twitch, type V, wander } from './motion';

/* Anything carried on many legs: spiders, crabs, beetles. The feet hardly move and the body rides about between them,
   which is most of what makes them unpleasant. They step in fours, or threes, never two neighbours at once. */

export interface CrawlerPlan { /** Everything else is measured from here, in the space of the root. */ at: V; /** The left legs, front to back. */ legs: Limb[]; head?: V; back?: V; ways: { heft: number; /** How many front pairs go up to strike. */ stab?: number; rear?: number; ride?: number; lie?: number; /** Sideways, like a crab. */ aside?: number; gape?: number; calm?: number } }
export type Crawler = ReturnType<typeof crawler>;
export function crawler(root: Joint, plan: CrawlerPlan) {
  const { at, ways: w } = plan, body = root.joint(at), head = body.joint(plan.head ?? [0, 0, 0]), back = body.joint(plan.back ?? [0, 0, 0]);
  const legs = plan.legs.flatMap((l) => [1, -1].map((s) => new Reach(root, body, [0, 0, 0], mirror(l, s), s, [0.5 * s, 1, 0]))), n = plan.legs.length, feet = new Feet(legs, w.heft * 0.7, (i) => [i ^ 1, i - 2, i + 2].filter((k) => k >= 0 && k < n * 2), 0.24), motor = new Motor(w.heft), tall = at[1], X = new Spring(), Y = new Spring(), Z = new Spring();
  const loose = sinews(w.heft, [[body, 18, 0.4], [head, 20, 0.45], [back, 11, 0.7]]), stab = w.stab ?? 1;
  function pose(p: Pose, more?: (c: Cue) => void, after?: (c: Cue) => void) {
    const c = motor.read(p), { t, coil: C, hit: H, chan, stun, hurt, low, fall, side } = c, slow = 1 / Math.sqrt(w.heft), quiet = (1 - C) * (1 - H) * (1 - low) * (w.calm ?? 1), ride = w.ride ?? 1, R = (w.rear ?? 1) * mix(0.75, 1.15, c.heavy), run = clamp(Math.abs(c.v) / (3 * tall)), dead = fall * fall;
    const a = wander(t * 0.62 * slow, 3), b = wander(t * 0.5 * slow, 13), y0 = wander(t * 0.8 * slow, 17), breath = Math.sin(t * 1.6 * slow);
    const x = (a * 0.13 * ride * quiet + stun * Math.sin(t * 3.6 * slow) * 0.12 + side * (C * 0.08 - H * 0.05)) * tall, y = (y0 * 0.06 * ride * quiet + breath * 0.012 - C * 0.12 * (1 - R * 0.6) - H * 0.16 - low * (w.lie ?? 0.7) - dead * 0.85 - stun * 0.14 - hurt * 0.1 + Math.sin((c.dist / tall) * 9) * run * 0.05 * (1 - feet.fly) + feet.fly * 0.3) * tall, z = (b * 0.1 * ride * quiet - C * 0.3 + H * 0.42 - hurt * 0.2) * tall;
    if (c.fresh) { X.set(x); Y.set(y); Z.set(z); } else { X.to(x, 10 * slow, 0.35, c.dt); Y.to(y, 17 * slow, 0.45, c.dt); Z.to(z, 19 * slow, 0.35, c.dt); } body.shift(X.x, Y.x, Z.x);
    body.bend((b * 0.05 * ride * quiet - C * 0.42 * R + H * 0.26 + low * 0.05 + stun * 0.1 - hurt * 0.12), glance(t * slow, 21, 2.8) * 0.2 * quiet * ride + side * (C * 0.12 - H * 0.16), -a * 0.06 * ride * quiet + stun * Math.sin(t * 3.6 * slow + 1) * 0.12 + dead * 0.3 * side + hurt * side * 0.12);
    const D = motor.late(0.06), dk = Math.max(0, -D), dh = Math.max(0, D); head.bend(-body.rotation.x * 0.6 + dk * 0.1 + dh * 0.16 + low * 0.3 + stun * 0.2 - chan * 0.3 + dead * 0.4, glance(t * slow, 23, 2) * 0.24 * quiet - body.rotation.y * 0.5, glance(t * slow, 25, 3.2) * 0.1 * quiet); back.bend(-body.rotation.x * 0.45 + breath * 0.015 + dk * 0.1 - dh * 0.12, -body.rotation.y * 0.4, 0);
    more?.(c); loose(t); root.updateMatrixWorld(true);
    legs.forEach((l, i) => { const f = feet.all[i], pair = i >> 1, up = pair < stab, late = l.s === side ? 0 : 0.16, k = up ? ease(0.08 + late, 0.6 + late, C) : 0; f.air = H > 0.35 ? 0 : k; f.want.set(l.s * (low * 0.1 - dead * 0.35 + stun * 0.08) * tall, 0, up ? H * tall * (0.42 + 0.2 * c.heavy) * (l.s === side ? 1 : 0.7) : 0);
      if (k > 0) f.airAt.copy(l.home).add(placeOf(root, l.up)).multiplyScalar(0.5).setX(l.home.x * 0.62).setY(tall * (1.35 + 0.35 * R) + Math.sin(t * 13 * slow + i) * 0.03 * tall).setZ(l.home.z * 0.75 + tall * 0.35);
      // now and then one is lifted, thought about, and put back
      const tap = quiet > 0.6 && f.k >= 1 ? twitch(t * slow, i * 3 + 2, 4.7) : 0; f.high = 0; if (tap > 0) { f.airAt.copy(f.at).setZ(f.at.z - c.go + tall * 0.05); f.airAt.y += tall * 0.2 * tap; f.air = 0.45 * tap; } });
    feet.step(c); feet.plant(c); after?.(c);
  }
  return { root, body, head, back, legs, feet, motor, plan, pose, model: (o: { w: number; h: number; solid?: boolean }, more?: (c: Cue) => void, after?: (c: Cue) => void): Model => ({ root, ...o, foe: true, heft: w.heft, pose: (p) => pose(p, more, after) }) };
}
