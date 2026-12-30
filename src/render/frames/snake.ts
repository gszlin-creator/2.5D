import { Joint, type Model, type Pose } from '../rig';
import { type Cue, ease, glance, mix, Motor, sinews, Spring, spread, type V, wander } from './motion';

/* Anything that is all back. The front stands up in a bend and strikes by straightening it; the rest lies along the ground
   in curves, and every part of it follows the way the head went. It can also be rooted: worms, tentacles, long necks. */

export interface SnakePlan {
  at: V; /** Up from the ground to the skull, joint by joint, from `at`. */ rise: V[]; head: V; jaw?: V;
  /** Lying behind, joint by joint. Leave it out for something that comes up through the floor. */ trail?: V[];
  ways: { heft: number; reach?: number; sway?: number; gape?: number; calm?: number; lie?: number; /** How widely the part on the ground curves. */ curve?: number };
}
export type Snake = ReturnType<typeof snake>;
export function snake(root: Joint, plan: SnakePlan) {
  const { at, ways: w } = plan, sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], O: V = [0, 0, 0], base = root.joint(at), rise: Joint[] = [base], trail: Joint[] = [];
  plan.rise.forEach((p, i, a) => rise.push(rise[i].joint(sub(p, a[i - 1] ?? O)))); const head = rise[rise.length - 1].joint(sub(plan.head, plan.rise[plan.rise.length - 1])), jaw = head.joint(plan.jaw ? sub(plan.jaw, plan.head) : O); (plan.trail ?? []).forEach((p, i, a) => trail.push((trail[i - 1] ?? base).joint(sub(p, a[i - 1] ?? O))));
  const pts: V[] = [O, ...plan.rise, plan.head], N = pts.length - 1, len = pts.reduce((s, p, i) => s + (i ? Math.hypot(...sub(p, pts[i - 1])) : 0), 0), motor = new Motor(w.heft), Z = new Spring(), Y = new Spring(), reach = w.reach ?? 1;
  /** How far each length leans from upright, forward being more. */
  const lean = pts.slice(1).map((p, i) => Math.atan2(p[2] - pts[i][2], p[1] - pts[i][1]));
  const loose = sinews(w.heft, [...rise.map((j, i) => [j, 22 - i * 0.7, 0.4] as [Joint, number, number]), [head, 21, 0.5], [jaw, 26, 0.5], ...trail.map((j, i) => [j, Math.max(8, 16 - i), 0.45] as [Joint, number, number])]);
  function pose(p: Pose, more?: (c: Cue) => void, after?: (c: Cue) => void) {
    const c = motor.read({ ...p, due: (p.due ?? 9) - 0.05 }), { t, coil: C, hit: H, heavy, chan, stun, hurt, low, fall, side } = c, slow = 1 / Math.sqrt(w.heft), quiet = (1 - C * 0.8) * (1 - H) * (1 - low) * (w.calm ?? 1), dead = fall * fall, sway = w.sway ?? 1, R = reach * (0.8 + heavy * 0.25);
    const y = -low * len * (w.lie ?? 0) + (trail.length ? -C * 0.05 * len : 0), z = (H * 0.12 - C * 0.07) * len * (trail.length ? 1 : 0.4); if (c.fresh) { Y.set(y); Z.set(z); } else { Y.to(y, 15 * slow, 0.4, c.dt); Z.to(z, 18 * slow, 0.35, c.dt); } base.shift(0, Y.x, Z.x);
    let was = 0, wy = 0, wz = 0;
    for (let i = 0; i < N; i++) {
      const u = (i + 1) / N, d = motor.late(0.02 + i * 0.012 * Math.sqrt(w.heft)), k = Math.max(0, -d), h = Math.max(0, d), l = lean[i];
      // drawn back it folds, low part back and high part forward; let go, every length of it points the same way
      const fold = l + Math.cos(u * Math.PI) * -0.75 * R + 0.28 * Math.sin(u * Math.PI) - 0.12, out = mix(0.75, 1.42, u), droop = mix(0.4, 2.5, u);
      const want = mix(mix(l, fold, ease(0, 1, k)), out, ease(0, 1, h) * Math.min(1, R)) + wander(t * 0.5 * slow - i * 0.2, 3) * 0.1 * sway * quiet - chan * 0.2 * u + stun * 0.4 * u + low * u * 0.9 + (droop - l) * dead * 0.8 - hurt * 0.3 * u - l;
      const yaw = (wander(t * 0.42 * slow - i * 0.16, 11) * 0.3 * sway + glance(t * slow, 21, 2.6) * 0.3 * u) * quiet + side * (k * 0.25 * Math.sin(u * Math.PI) - h * 0.1) + stun * Math.sin(t * 3 * slow - i * 0.5) * 0.35 * u + hurt * side * 0.3 * u, bank = wander(t * 0.36 * slow - i * 0.16, 15) * 0.16 * sway * quiet + side * k * 0.12 * u + dead * side * 0.8 * u;
      rise[i].bend(want - was, yaw - wy, bank - wz); was = want; wy = yaw; wz = bank;
    }
    // the last joint and the skull undo most of that, so it goes on looking
    const D = Math.max(0, motor.late(0.05)), kD = Math.max(0, -motor.late(0.05)); head.bend(-was * 0.75 + D * 0.15 - kD * 0.1 + stun * 0.4 + low * 0.7 + dead * 0.6 - chan * 0.4 + glance(t * slow, 23, 3.1) * 0.12 * quiet, -wy * 0.5 + glance(t * slow, 21, 2.6) * 0.3 * quiet, -wz * 0.6 + glance(t * slow, 27, 3.7) * 0.16 * quiet);
    const g = w.gape ?? 0.8; jaw.bend(0.03 + kD * g + (c.hit > 0 && Math.min(p.since ?? 9, p.after ?? 9) > 0.05 ? H * g * 0.3 : H * g) + chan * g + hurt * g * 0.6 + dead * g * 0.5, 0, 0);
    // on the ground: curves that stay where they are while it slides through them
    const A = (w.curve ?? 1) * mix(1, 0.62, H) * (1 + C * 0.2); let py = 0; trail.forEach((j, i) => { const s = i * 0.95 + (c.go / len) * 7 + t * 0.35 * slow, heading = Math.sin(s) * 0.85 * A * ease(-1, 1.5, i) * (1 - dead * 0.3); j.bend(0, heading - py, 0); py = heading; });
    more?.(c); loose(t); root.updateMatrixWorld(true); after?.(c);
  }
  const trunk = root.joint(at); if (N > 1) spread(trunk, 1, rise.slice(0, N).map((j, i) => [j, at[1] + (pts[i][1] + pts[i + 1][1]) / 2] as [Joint, number]));
  return { root, trunk, base, rise, trail, head, jaw, motor, plan, pose, len, model: (o: { w: number; h: number; solid?: boolean }, more?: (c: Cue) => void, after?: (c: Cue) => void): Model => ({ root, ...o, foe: true, heft: w.heft, pose: (p) => pose(p, more, after) }) };
}
