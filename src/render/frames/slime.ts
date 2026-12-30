import { Joint, type Model, type Pose } from '../rig';
import { clamp, type Cue, ease, glance, mix, Motor, sinews, Spring, spread, type V, wander } from './motion';

/* Anything with no bones: slimes, jellies, slugs. It never loses any of itself, so what it gives up in height it gains in
   width. A push goes in at the bottom and arrives at the top late. It goes along by hops, or by a wave through the foot. */

export interface SlimePlan { /** Half width, height and half length at rest. */ size: V; /** 'hop' for a blob, 'creep' for a slug. */ gait: 'hop' | 'creep'; /** Up from the front, for one with a head: joint by joint. */ neck?: V[]; head?: V; ways: { heft: number; soft?: number; calm?: number; lie?: number } }
export type Slime = ReturnType<typeof slime>;
export function slime(root: Joint, plan: SlimePlan) {
  const { size: [W, H0, D], ways: w } = plan, creep = plan.gait === 'creep', N = 5, soft = w.soft ?? 1, sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  // a blob is layers, floor to crown; a slug is lengths, tail to throat
  const seg = Array.from({ length: N }, (_, i) => root.joint(creep ? [0, 0, mix(-D, D, i / (N - 1))] : [0, (H0 * i) / (N - 1), 0])), trunk = root.joint([0, 0, 0]); spread(trunk, creep ? 2 : 1, seg.map((j, i) => [j, creep ? mix(-D, D, i / (N - 1)) : (H0 * i) / (N - 1)]));
  const neck: Joint[] = []; (plan.neck ?? []).forEach((p, i, a) => neck.push(i ? neck[i - 1].joint(sub(p, a[i - 1])) : seg[N - 1].joint(sub(p, [0, 0, D])))); const last = plan.neck?.[plan.neck.length - 1], head = last && plan.head ? neck[neck.length - 1].joint(sub(plan.head, last)) : seg[N - 1].joint([0, 0, 0]), load = root.joint([0, 0, 0]);
  const motor = new Motor(w.heft), tall = seg.map(() => new Spring(1)), fwd = seg.map(() => new Spring()), aside = seg.map(() => new Spring()), up = new Spring(), ly = new Spring(), lz = new Spring(), loose = sinews(w.heft, [...neck.map((j, i) => [j, 15 - i, 0.55] as [Joint, number, number]), [head, 15, 0.6], [load, 9, 0.7]]);
  function pose(p: Pose, more?: (c: Cue) => void, after?: (c: Cue) => void) {
    const c = motor.read(p), { t, coil: C, hit: H, heavy, chan, stun, hurt, low, fall, side } = c, slow = 1 / Math.sqrt(w.heft), quiet = (1 - C) * (1 - H) * (1 - low) * (w.calm ?? 1), dead = fall * fall, big = 0.8 + heavy * 0.4, run = clamp(Math.abs(c.v) / (3 * H0));
    // hopping: gather, go up long and thin, come down wide
    const ph = (c.dist / (D * 3.2)) % 1, hop = !creep && run > 0.05 ? run : 0, air = hop * Math.max(0, Math.sin(ph * 6.283 - 0.9)), sq = hop * Math.sin(ph * 6.283 - 1.5) * 0.32, y = air * H0 * 0.75 + (creep ? 0 : ease(0.02, 0.5, H) * (1 - ease(0.5, 0.95, H)) * H0 * 0.5 * big); if (c.fresh) up.set(y); else up.to(y, 26 * slow, 0.1, c.dt);
    seg.forEach((j, i) => {
      const u = i / (N - 1), d = motor.late(0.012 + (creep ? 1 - u : u) * 0.09 * Math.sqrt(w.heft)), k = Math.max(0, -d), h = Math.max(0, d);
      const crawl = creep ? Math.sin(t * 2.5 * slow - i * 1.35 + (c.go / D) * 3) * 0.055 * (1 - low) : Math.sin(t * 2.1 * slow - i * 0.55) * 0.045 * quiet, jig = stun * Math.sin(t * 9 * slow - i) * 0.07;
      const goal = 1 + crawl + sq + jig - k * 0.36 * big * (creep ? 0.5 : 1) + h * (creep ? -0.06 : 0.12) - low * (w.lie ?? 0.45) - dead * 0.72 - hurt * 0.2, lx = (wander(t * 0.5 * slow - u * 0.3, 7) * 0.1 * quiet + stun * Math.sin(t * 4 * slow - u) * 0.2 + side * (k * 0.07 - h * 0.05) + hurt * side * 0.16) * W * (creep ? 0.6 : u), lz_ = creep ? (h * (0.12 + 0.34 * u) * big - k * (0.08 + 0.26 * u)) * D + crawl * D * 0.6 : (h * 0.95 * big - k * 0.4 - hurt * 0.3) * D * u ** 1.3 + wander(t * 0.44 * slow - u * 0.3, 17) * 0.1 * D * u * quiet;
      if (c.fresh) { tall[i].set(goal); fwd[i].set(lz_); aside[i].set(lx); } else { tall[i].to(goal, (15 - u * 3) * slow, 0.55 + 0.25 * soft, c.dt); fwd[i].to(lz_, (19 - u * 4) * slow, 0.45 + 0.25 * soft, c.dt); aside[i].to(lx, 12 * slow, 0.5 + 0.25 * soft, c.dt); }
      const s = clamp(tall[i].x, 0.16, 1.8), wide = 1 / Math.sqrt(s); j.position.set(j.home.x + aside[i].x, creep ? up.x : j.home.y * (tall.slice(0, i + 1).reduce((a, q) => a + clamp(q.x, 0.16, 1.8), 0) / (i + 1)) + up.x, j.home.z + fwd[i].x); j.scale.set(wide, s, creep ? 1 + (wide - 1) * 0.4 : wide);
    });
    let was = 0, wy = 0; const M = neck.length; neck.forEach((j, i) => { const u = (i + 1) / M, d = motor.late(0.05 + i * 0.03), k = Math.max(0, -d), h = Math.max(0, d), a = -k * 0.75 * Math.cos(u * 2.6) * big + h * mix(0.35, 0.95, u) * big + low * 1.5 * u + stun * 0.6 * u + dead * 1.5 * u - chan * 0.3 + wander(t * 0.5 * slow - i * 0.3, 31) * 0.14 * quiet, b = (wander(t * 0.4 * slow - i * 0.3, 41) * 0.35 + glance(t * slow, 21, 3) * 0.4 * u) * quiet; j.bend(a - was, b - wy, 0); was = a; wy = b; }); if (M) head.bend(-was * 0.7 + low * 0.5 + dead * 0.4, -wy * 0.4 + glance(t * slow, 21, 3) * 0.3 * quiet, glance(t * slow, 27, 3.9) * 0.16 * quiet);
    // whatever it carries rides on its back and is late
    const m = seg[creep ? 2 : N - 1], my = (tall[creep ? 2 : N - 1].x - 1) * H0, mz = fwd[creep ? 2 : N - 1].x; if (c.fresh) { ly.set(my); lz.set(mz); } else { ly.to(my, 13 * slow, 0.5, c.dt); lz.to(mz, 11 * slow, 0.45, c.dt); } load.shift(aside[2].x, ly.x + up.x, lz.x).bend((lz.x - mz) * -0.5 - C * 0.1 + H * 0.12 + low * 0.08, 0, aside[2].x * -0.6 + wander(t * 0.6 * slow, 51) * 0.03); void m;
    more?.(c); loose(t); root.updateMatrixWorld(true); after?.(c);
  }
  return { root, trunk, seg, neck, head, load, motor, plan, pose, model: (o: { w: number; h: number; solid?: boolean }, more?: (c: Cue) => void, after?: (c: Cue) => void): Model => ({ root, ...o, foe: true, heft: w.heft, pose: (p) => pose(p, more, after) }) };
}
