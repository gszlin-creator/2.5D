import * as THREE from 'three';
import { Joint, type Model, type Pose } from '../rig';
import { clamp, type Cue, ease, Feet, glance, type Limb, mirror, mix, Motor, placeOf, Reach, sinews, Spring, twitch, type V, wander } from './motion';

/* Anything that stands up: goblins, men, ogres, giants, bones. All the weight is on one leg at a time, the hips tip away
   from it, the ribs lean back over it, and the head stays level. Build and weight decide the rest. */

export interface PersonPlan {
  /** All measured from the ground between the feet. */
  hips: V; waist: V; chest: V; neck: V; head: V; jaw?: V;
  /** The left ones. */ arm: Limb; leg: Limb;
  ways: PersonWays;
  /** For a body that works a tool with both hands. The tool goes where it goes, and each hand, left before right, is told where its tip is and how it is turned from the way it was sculpted. */
  holds?: (c: Cue, i: number) => { to: THREE.Vector3; turn: THREE.Quaternion; elbow?: THREE.Vector3 };
}
export interface PersonWays {
  /** 1 is a man. */ heft: number;
  /** How it hits: over the head, round from the side, or both arms together. For an ordinary blow, and for a huge one. */ blow?: ['chop' | 'swipe' | 'both', 'chop' | 'swipe' | 'both'];
  /** How bent its back is, in the plan already; and how far it bends its knees. */ crouch?: number;
  /** How far apart it plants its feet, and how much it rolls from foot to foot. */ wide?: number; waddle?: number;
  /** A belly that goes on moving. */ gut?: number;
  /** Nothing holding it together but habit: bones that jerk, knock and hang loose. */ rattle?: number;
  calm?: number; lie?: number; gape?: number; /** However fast it goes it walks there, one foot after the other. */ plod?: boolean;
  /** Where the hands are when nothing is happening, from the shoulder, as a share of the arm: [out, up, forward]. */ hands?: { main?: V; off?: V };
  /** Main hand: 1 left, -1 right. */ main?: 1 | -1;
}
/** A move drawn by hand, for a body that has to do something no other does: lift a foe, sit on it. It says where things are; the weight, the
    lateness and the belly are still the body's own. All of it is measured from the ground between the feet, left before right. */
export interface Act { /** How far the hips are from where they rest. */ hips: V; lean: number; turn: number; roll: number; hands: [V, V]; feet: [V, V]; heels: [number, number]; /** Nod, turn and tilt of the head. */ face: V; gape: number }
export type Person = ReturnType<typeof person>;
const dir = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), UP = new THREE.Vector3(0, 0, 1);
/** From one hand place to another round the shoulder, never through the chest. */
const swing = (a: V, b: V, k: number): THREE.Vector3 => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), la = A.length(), lb = B.length(); qa.setFromUnitVectors(UP, A.normalize()); qb.setFromUnitVectors(UP, B.normalize()); return dir.copy(UP).applyQuaternion(qa.slerp(qb, k)).multiplyScalar(mix(la, lb, k)).clone(); };

export function person(root: Joint, plan: PersonPlan) {
  const w = plan.ways, sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const hips = root.joint(plan.hips), belly = hips.joint(sub(plan.waist, plan.hips)), chest = belly.joint(sub(plan.chest, plan.waist)), neck = chest.joint(sub(plan.neck, plan.chest)), head = neck.joint(sub(plan.head, plan.neck)), jaw = head.joint(plan.jaw ? sub(plan.jaw, plan.head) : [0, 0, 0]), gut = belly.joint([0, 0, 0]);
  const arms = [1, -1].map((s) => new Reach(root, chest, plan.chest, mirror(plan.arm, s), s, [0.45 * s, -0.25, -1])), legs = [1, -1].map((s) => new Reach(root, hips, plan.hips, mirror(plan.leg, s), s, [0.25 * s, 0, 1]));
  const feet = new Feet(legs, w.heft, (i) => [i ^ 1], 0.16, w.plod), motor = new Motor(w.heft), L = legs[0].len, A = arms[0].len + arms[0].foot.length() * 0.92, main = w.main ?? -1, rat = w.rattle ?? 0, X = new Spring(), Y = new Spring(), Z = new Spring(), G = new Spring(), W = new Spring();
  const hand = arms.map((a) => ({ x: new Spring(), y: new Spring(), z: new Spring(), a }));
  const loose = sinews(w.heft * (1 - rat * 0.5), [[hips, 24, 0.25], [belly, 21, 0.35 + rat * 0.4], [chest, 19, 0.4 + rat * 0.4], [neck, 17, 0.5 + rat * 0.4], [head, 17, 0.5 + rat * 0.42], [jaw, 22, 0.6 + rat * 0.3]]);
  const IDLE: V = [0.22, -0.9, 0.16], restMain = w.hands?.main ?? IDLE, restOff = w.hands?.off ?? IDLE;
  const BACK: Record<string, V> = { chop: [0.35, 0.72, -0.42], swipe: [0.85, 0.1, -0.5], both: [0.25, 0.86, -0.2] }, DOWN: Record<string, V> = { chop: [-0.12, -0.55, 0.8], swipe: [-0.62, -0.28, 0.7], both: [-0.05, -0.62, 0.76] };

  const foot = legs.map(() => new THREE.Vector3()), was = legs.map(() => new THREE.Vector3()); let acting = false;
  function pose(p: Pose, more?: (c: Cue) => void, after?: (c: Cue) => void, act?: Act | null) {
    const c = motor.read(p), { coil: C, hit: H, heavy, chan, stun, hurt, low, fall } = c, slow = 1 / Math.sqrt(w.heft), t = rat ? mix(c.t, Math.floor(c.t * 9) / 9, rat * 0.6) : c.t, quiet = (1 - C) * (1 - H) * (1 - low) * (1 - stun * 0.6) * (w.calm ?? 1) * (act ? 0.15 : 1), run = act ? 0 : clamp(Math.abs(c.v) / (3 * L)), ph = (c.dist / (L * 1.5)) * 3.1416, tread = w.plod ? feet.gait.weight : Math.sin(ph), swung = w.plod ? feet.gait.ahead : Math.sin(ph), rises = w.plod ? Math.abs(tread) : Math.abs(Math.cos(ph)), breath = Math.sin(t * 1.7 * slow) * (1 - rat), dead = fall * fall, kind = w.blow?.[heavy > 0.5 ? 1 : 0] ?? (heavy > 0.5 ? 'both' : 'chop'), both = kind === 'both' ? 1 : 0, big = 0.7 + heavy * 0.45;
    // which leg has the weight: a few seconds on each, and never quite still
    const side = Math.tanh(Math.sin(t * 0.55 * slow + 0.9) * 3.2), stand = side * quiet * (1 - run), roll = tread * run * (1 + (w.waddle ?? 0) * 1.5) + stun * Math.sin(t * 3.1 * slow);
    const x = (stand * 0.075 + roll * 0.05 + (w.waddle ?? 0) * Math.sin(t * 0.9 * slow) * 0.02 * quiet) * L - main * (C * 0.05 - H * 0.04) * L, y = -(w.crouch ?? 0) * L * 0.12 + breath * 0.004 * L - Math.abs(stand) * 0.022 * L - C * 0.07 * big * L - H * 0.17 * big * L - low * (w.lie ?? 0.6) * L - dead * 0.86 * L - stun * 0.06 * L + (rises * 0.07 - (w.plod ? 0.085 : 0)) * run * L - hurt * 0.05 * L + feet.fly * L * 0.14, z = (-C * 0.13 + H * 0.24 * big - hurt * 0.13) * L + wander(t * 0.4 * slow, 5) * 0.015 * L, a = act?.hips ?? [0, 0, 0], sx = act ? 26 : 9 * slow, sy = act ? 34 : 16 * slow, sz = act ? 30 : 17 * slow;
    if (c.fresh) { X.set(x + a[0]); Y.set(y + a[1]); Z.set(z + a[2]); } else { Y.v -= feet.thud * L * 0.4 * (0.3 + run); X.to(x + a[0], sx, 0.3, c.dt); Y.to(y + a[1], sy, 0.35, c.dt); Z.to(z + a[2], sz, 0.3, c.dt); } hips.shift(X.x, Y.x, Z.x);
    const E = motor.late(0.03 * Math.sqrt(w.heft)), k = Math.max(0, -E), h = Math.max(0, E), F = motor.late(0.065 * Math.sqrt(w.heft)), k2 = Math.max(0, -F), h2 = Math.max(0, F), spin = both ? 0.25 : kind === 'swipe' ? 1.25 : 0.8;
    hips.bend(H * 0.2 * big - C * 0.1 + low * 0.35 + dead * 0.5 + run * 0.1, main * (C * 0.42 - H * 0.4) * spin + roll * 0.18 + stand * 0.12, stand * 0.12 + roll * 0.06 + dead * 0.3);
    belly.bend(h * 0.24 * big - k * 0.16 * big + low * 0.35 + breath * 0.008, main * (k * 0.22 - h * 0.24) * spin - roll * 0.12 - stand * 0.05, -stand * 0.085 - roll * 0.05);
    chest.bend(h * 0.36 * big - k * 0.3 * big + low * 0.35 + breath * 0.02 + stun * 0.3 - chan * 0.4 - hurt * 0.2 + dead * 0.3, main * (k * 0.34 - h * 0.38) * spin - roll * 0.24 - stand * 0.13 + hurt * main * 0.3, -stand * 0.12 - roll * 0.04 + stun * Math.sin(t * 2.6 * slow) * 0.08 + main * (k * 0.08 - h * 0.1) * (1 - both));
    if (act) for (const [j, k] of [[hips, 0.34], [belly, 0.3], [chest, 0.36]] as const) { j.rotation.x += act.lean * k; j.rotation.y += act.turn * k; j.rotation.z += act.roll * k; }
    const sum = (a: 'x' | 'y' | 'z') => hips.rotation[a] - hips.rest['xyz'.indexOf(a)] + belly.rotation[a] - belly.rest['xyz'.indexOf(a)] + chest.rotation[a] - chest.rest['xyz'.indexOf(a)], look = glance(t * slow, 21, 2.7) * 0.5 * quiet + wander(t * 0.7 * slow, 33) * 0.06 * quiet, nod = glance(t * slow, 25, 3.4) * 0.14 * quiet, up = 1 - low * 0.6 - dead;
    neck.bend(-sum('x') * 0.42 * up + k2 * 0.05 + h2 * 0.08 + low * 0.35 + dead * 0.4 + nod * 0.4 - chan * 0.4 + stun * 0.25, look * 0.45 - sum('y') * 0.42, -sum('z') * 0.45);
    head.bend(-sum('x') * 0.42 * up + nod + low * 0.3 + dead * 0.4 + stun * 0.35 - chan * 0.3 - hurt * 0.3, look * 0.6 - sum('y') * 0.42 + hurt * main * 0.35 + rat * wander(t * 5, 61) * 0.06, -sum('z') * 0.5 + glance(t * slow, 29, 4.1) * 0.12 * quiet + stun * Math.sin(t * 2.6 * slow - 0.9) * 0.25 + rat * twitch(c.t, 5, 2.3) * 0.35);
    const g = w.gape ?? 0.35; jaw.bend(0.03 + C * g + H * g * 0.4 + chan * g * 1.6 + hurt * g + stun * g * 0.5 + dead * g + rat * Math.max(0, twitch(c.t, 11, 1.1)) * 0.3, 0, 0);
    if (act) { neck.rotation.y += act.face[1] * 0.4; head.rotation.x += act.face[0]; head.rotation.y += act.face[1] * 0.6; head.rotation.z += act.face[2]; jaw.rotation.x += act.gape; }
    // the belly is late for everything
    if (w.gut) { const want = Y.x, side2 = X.x; if (c.fresh) { G.set(want); W.set(side2); } else { G.to(want, 9 * slow, 0.85, c.dt); W.to(side2, 7 * slow, 0.85, c.dt); } const d = clamp((G.x - want) / L, -0.25, 0.25) * w.gut, e = clamp((W.x - side2) / L, -0.2, 0.2) * w.gut; gut.shift(e * L, d * L, 0).bend(-d * 1.2, 0, e * 0.9); gut.scale.set(1 + d * 0.7, 1 - d * 0.7 + breath * 0.012, 1 + d * 0.5 + breath * 0.015); }
    more?.(c); loose(c.t); root.updateMatrixWorld(true);
    // he steps into it with the other foot, and stands with the free one a little out in front
    legs.forEach((l, i) => { const f = feet.all[i], lead = l.s === -main, free = Math.max(0, -stand * l.s); f.want.set(l.s * ((w.wide ?? 0) * 0.12 + free * 0.05 + C * 0.05 + H * 0.05 + stun * 0.12 + dead * 0.2) * L, 0, (free * 0.12 + (lead ? 0.09 - C * 0.05 + H * 0.36 * big : -0.07 - H * 0.12)) * L); f.high = lead ? 0 : H * 0.55; f.yaw = l.s * (0.12 + free * 0.25); });
    // a foot that is told where to go still has to be picked up to get there
    legs.forEach((_, i) => { const f = feet.all[i]; if (!act) { f.held = null; return; } const to = foot[i].set(...act.feet[i]), far = acting && c.dt ? Math.hypot(to.x - was[i].x, to.z - was[i].z) / c.dt : 0; was[i].copy(to); to.y += clamp(far * 0.045, 0, L * 0.14); f.held = to; f.high = act.heels[i]; }); acting = !!act;
    feet.step(c); feet.plant(c);
    arms.forEach((l, i) => {
      const held = plan.holds?.(c, i); if (held) { l.solve(held.to, c.dt, 0, 0, held.turn, held.elbow); return; }
      const lead = l.s === main || both, q = lead ? 1 : 0, o = motor.late(0.02 + (l.s === main ? 0 : 0.05)), kk = Math.max(0, -o), hh = Math.max(0, o), rest = l.s === main ? restMain : restOff;
      // the arm that does not strike goes out in front, and is pulled back as the other comes through
      const back = q ? BACK[kind] : ([0.35, -0.35, 0.72] as V), down = q ? DOWN[kind] : ([0.55, -0.55, -0.42] as V), idle = new THREE.Vector3(...rest); idle.z += (swung * l.s * run * 0.5 - quiet * l.s * stand * 0.05) + wander(t * 0.5 * slow + i * 7, 71) * 0.045; idle.x += breath * 0.012 + stun * 0.2; idle.y += low * 0.1 + hurt * 0.12;
      const e = hh > 0.01 ? swing(back, down, ease(0, 0.85, hh)) : new THREE.Vector3(...back), use = clamp(Math.max(kk * 1.15, hh * 1.3)), v = c.hit > 0.001 && hh < 0.8 && p.since !== undefined && c.coil < 0.01 ? idle.clone().lerp(new THREE.Vector3(...down), ease(0, 1, hh)) : idle.clone().applyQuaternion(qa.identity()).lerp(e, ease(0, 1, use));
      if (chan) v.lerp(new THREE.Vector3(0.6, 0.35, 0.55), ease(0, 1, chan)); if (dead) v.lerp(new THREE.Vector3(0.6, -0.3, 0.5), dead);
      v.multiplyScalar(A); v.x *= l.s; v.applyQuaternion(chest.getWorldQuaternion(qb).premultiply(root.getWorldQuaternion(qa).invert())).add(placeOf(root, l.up));
      if (act) v.set(...act.hands[i]);
      const { x: hx, y: hy, z: hz } = hand[i], fast = act ? 44 : mix(13, 40, Math.max(H, C * 0.3)) * slow, lo = 0.4 + rat * 0.4; if (c.fresh) { hx.set(v.x); hy.set(v.y); hz.set(v.z); } else { hx.to(v.x, fast, lo, c.dt); hy.to(v.y, fast, lo, c.dt); hz.to(v.z, fast, lo, c.dt); }
      // the hand hangs off the forearm and trails it
      const S = placeOf(root, l.up), to = new THREE.Vector3(hx.x, Math.max(0.03, hy.x), hz.x), n = to.clone().sub(S).normalize(), drag = clamp((v.y - hy.x) / A, -0.5, 0.5) * 0.8; l.solve(to, c.dt, 0, 0, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), n).slerp(new THREE.Quaternion(), 0.25).premultiply(qa.setFromAxisAngle(new THREE.Vector3(1, 0, 0), drag)));
    });
    after?.(c);
  }
  return { root, hips, belly, chest, neck, head, jaw, gut, arms, legs, feet, motor, plan, pose, model: (o: { w: number; h: number; solid?: boolean }, more?: (c: Cue) => void, after?: (c: Cue) => void): Model => ({ root, ...o, foe: true, heft: w.heft, pose: (p) => pose(p, more, after) }) };
}
