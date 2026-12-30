import { Joint, type Model, type Pose } from '../rig';
import { clamp, type Cue, ease, Feet, fix, glance, type Limb, mirror, mix, Motor, placeOf, Reach, sinews, Spring, spread, twitch, type V, wander } from './motion';

/* Anything whose back lies along the ground: quadrupeds, amphibians, dragons, birds. One body, with parts that can be
   left off: no fore legs makes a wyvern, no fore legs and no weight makes a bird, no hind legs makes a seal. */

export interface BeastPlan {
  /** Everything below is measured from here, in the space of the root. */
  at: V;
  hips: V; chest: V; /** From where the neck leaves the ribs, joint by joint. */ neck: V[]; head: V; jaw?: V;
  /** The left one; the right is its mirror. */ fore?: Limb; hind?: Limb; wing?: Limb; tail?: V[];
  ways: Ways;
}
/** What makes one of these move unlike another. */
export interface Ways {
  /** Weight: 1 is a big dog. Everything slows with its square root. */ heft: number;
  /** How far it goes up on its hind legs to strike: for an ordinary blow, and for a huge one. */ rear?: [number, number];
  /** Legs out to the sides, and a back that swings from side to side instead of up and down. */ sprawl?: number;
  /** How far the neck draws back and shoots out. */ neck?: number; /** How wide the mouth goes. */ gape?: number;
  /** Goes along in hops. */ hop?: number; /** How far wings open for a blow. */ wing?: number; /** Beats of them. */ beat?: number;
  /** How busy the tail is; how still the rest is. */ tail?: number; calm?: number; pant?: number;
  /** How far down it lies before it gets up, as a share of its height, and how far it tucks its nose in. */ lie?: number; tuck?: number;
  /** Jerks its head from place to place, like a hen. */ peck?: number;
}
export type Beast = ReturnType<typeof beast>;

export function beast(root: Joint, plan: BeastPlan) {
  const { at, ways: w } = plan, add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], h = plan.hips, c = plan.chest, mid = (k: number): V => [mix(h[0], c[0], k), mix(h[1], c[1], k), mix(h[2], c[2], k)];
  const trunk = root.joint(at), hips = root.joint(add(at, h)), loin = hips.joint(sub(mid(0.34), h)), ribs = loin.joint(sub(mid(0.7), mid(0.34))), chest = ribs.joint(sub(c, mid(0.7)));
  spread(trunk, 2, [[hips, at[2] + mix(h[2], c[2], 0.08)], [loin, at[2] + mix(h[2], c[2], 0.46)], [ribs, at[2] + mix(h[2], c[2], 0.76)], [chest, at[2] + c[2]]]);
  const neck: Joint[] = []; plan.neck.forEach((p, i) => neck.push((neck[i - 1] ?? chest).joint(sub(p, plan.neck[i - 1] ?? c)))); const last = plan.neck[plan.neck.length - 1] ?? c, head = (neck[neck.length - 1] ?? chest).joint(sub(plan.head, last)), jaw = head.joint(plan.jaw ? sub(plan.jaw, plan.head) : [0, 0, 0]);
  const tail: Joint[] = []; (plan.tail ?? []).forEach((p, i, a) => tail.push((tail[i - 1] ?? hips).joint(sub(p, a[i - 1] ?? h))));
  const pair = (l: Limb | undefined, on: Joint, o: V, bend?: V) => (l ? [1, -1].map((s) => new Reach(root, on, o, mirror(l, s), s, bend && [bend[0] * s, bend[1], bend[2]])) : []);
  const fore = pair(plan.fore, chest, c), hind = pair(plan.hind, hips, h), wings = pair(plan.wing, chest, c), legs = [...hind, ...fore], n = hind.length;
  // hind foot, fore foot of that side, then the other side: each waits for its partner across the body
  const feet = new Feet(legs, w.heft, (i) => [i ^ 1], w.hop ? 0.3 : 0.2), motor = new Motor(w.heft), tall = legs.length ? Math.max(...legs.map((l) => l.len)) : at[1], long = Math.hypot(...sub(c, h)), Y = new Spring(), Z = new Spring(), S = new Spring();
  const sw = w.sprawl ?? 0, all = [hips, loin, ribs, chest, ...neck, head];
  const loose = sinews(w.heft, [[hips, 24, 0.25], [loin, 22, 0.3], [ribs, 21, 0.35], [chest, 20, 0.35], ...neck.map((j, i) => [j, 19 - i * 0.8, 0.45] as [Joint, number, number]), [head, 20, 0.45], [jaw, 26, 0.5], ...tail.map((j, i) => [j, Math.max(6, 13 - i * 1.4), 0.62] as [Joint, number, number])]);

  /** more: whatever only this one does, before the joints settle. after: once the feet are down. */
  function pose(p: Pose, more?: (c: Cue) => void, after?: (c: Cue) => void) {
    const c = motor.read(p), { t, coil: C, hit: H, chan, stun, hurt, low, fall, side } = c, R = mix(w.rear?.[0] ?? 0, w.rear?.[1] ?? 0, c.heavy), P = 1 - Math.min(1, R), slow = 1 / Math.sqrt(w.heft), quiet = (1 - C) * (1 - H) * (1 - low) * (w.calm ?? 1), run = clamp(Math.abs(c.v) / (3.2 * tall)), ph = (c.dist / (tall * 2.1)) * 6.283, breath = Math.sin(t * 2 * slow * (w.pant ? 3.2 : 1)), dead = fall * fall, early = motor.late(0.035 * Math.sqrt(w.heft)), k0 = Math.max(0, -early), h0 = Math.max(0, early);
    // weight goes from one side to the other, and the feet stay where they are
    const lean = wander(t * 0.42 * slow, 3) * quiet + stun * Math.sin(t * 4.2 * slow) * 0.8, turn = wander(t * 0.3 * slow, 8) * quiet, gather = Math.sin(ph) * run;
    const x = lean * tall * 0.085 + side * (C * 0.05 - H * 0.03) * tall;
    const y = breath * 0.008 * tall - C * (P * 0.2 + R * 0.06) * tall + H * (P * 0.03 - R * 0.1) * tall - Math.abs(lean) * 0.02 * tall - low * (w.lie ?? 0.62) * tall - dead * 0.72 * tall - stun * 0.1 * tall + (w.hop ? Math.abs(Math.sin(ph * 0.5)) * 0.42 : (0.5 + 0.5 * Math.cos(ph)) * 0.12) * run * tall - hurt * 0.05 * tall + feet.fly * tall * 0.22;
    const z = (-C * 0.17 + H * 0.16 * P + H * 0.08 * R - hurt * 0.12) * long + wander(t * 0.33 * slow, 5) * 0.02 * long * quiet;
    if (c.fresh) { Y.set(y); Z.set(z); S.set(x); } else { Y.v -= feet.thud * tall * 0.35 * run; Y.to(y, 17 * slow, 0.45, c.dt); Z.to(z, 19 * slow, 0.35, c.dt); S.to(x, 11 * slow, 0.3, c.dt); } hips.shift(S.x, Y.x, Z.x);
    const wave = (o: number) => sw * (Math.sin(ph * 0.5 + o) * run * 0.34 + Math.sin(t * 1.1 * slow + o) * 0.05 * quiet);
    hips.bend(C * (P * 0.13 - R * 0.52) + H * (R * 0.12 - P * 0.26) - gather * 0.16 * (1 - sw) + dead * 0.12, turn * 0.07 + side * (C * 0.13 - H * 0.16) * (0.4 + P) + wave(0), -lean * 0.07 + dead * 0.45 * side + stun * Math.sin(t * 5.1 * slow) * 0.06);
    loin.bend(k0 * (P * 0.08 - R * 0.16) + h0 * (R * 0.12 - P * 0.05) + gather * 0.24 * (1 - sw), -turn * 0.05 - side * (k0 * 0.12 - h0 * 0.14) * (0.4 + P) - wave(0.6) * 1.2, lean * 0.03);
    ribs.bend(k0 * (P * 0.06 - R * 0.14) + h0 * R * 0.1 + gather * 0.12 * (1 - sw) + breath * 0.012, -side * (k0 * 0.1 - h0 * 0.12) - wave(1.1), lean * 0.03 + hurt * side * 0.14);
    chest.bend(k0 * (P * 0.05 - R * 0.1) + h0 * R * 0.08 + breath * 0.012 - hurt * 0.12 + stun * 0.12, wave(1.7) * 0.9, lean * 0.03 + hurt * side * 0.16);
    // the head keeps to its mark while the back goes about under it
    const D = motor.late(0.06 * Math.sqrt(w.heft)), dk = Math.max(0, -D), dh = Math.max(0, D), nk = w.neck ?? 1, N = neck.length, backP = hips.rotation.x + loin.rotation.x + ribs.rotation.x + chest.rotation.x, backY = hips.rotation.y + loin.rotation.y + ribs.rotation.y + chest.rotation.y, backZ = hips.rotation.z + loin.rotation.z + ribs.rotation.z + chest.rotation.z, look = glance(t * slow, 21, w.peck ? 0.85 : 2.4) * (w.peck ? 0.5 : 0.42) * quiet + wander(t * 0.8 * slow, 31) * 0.07 * quiet, nod = glance(t * slow, 23, w.peck ? 0.7 : 3.1) * (w.peck ? 0.22 : 0.14) * quiet;
    let np = 0, ny = 0; neck.forEach((j, i) => { const u = N > 1 ? i / (N - 1) : 0.5, s1 = Math.cos(u * Math.PI), a = (-backP * 0.5) / N + nk * ((dk * (-0.62 * s1 - 0.1) + dh * (0.62 * s1 + 0.12)) * (N > 1 ? 1.4 / Math.sqrt(N) : 0.35)) + (low * (w.tuck ?? 0.8) + dead * 0.7 + stun * 0.35 - chan * 0.3) / N + breath * 0.012, b = (look * 0.5 - backY * 0.5) / N + stun * Math.sin(t * 3.4 * slow - i * 0.5) * 0.12 + (N > 2 ? wander(t * 0.5 * slow - i * 0.16, 41) * 0.09 * quiet : 0); np += a; ny += b; j.bend(a, b, -backZ * 0.4 / N); });
    head.bend(-(backP + np) * 0.72 + nod + dk * (0.12 - R * 0.1) - dh * 0.14 * nk + (low * (w.tuck ?? 0.8) + dead * 0.5) * 0.6 + stun * 0.25 - chan * 0.35 - hurt * 0.25, look * 0.62 - (backY + ny * 0.4) * 0.5 + hurt * side * 0.3, -backZ * 0.6 + glance(t * slow, 27, w.peck ? 0.95 : 3.7) * (w.peck ? 0.4 : 0.12) * quiet + stun * Math.sin(t * 3.4 * slow - 1) * 0.2);
    // the mouth opens on the way in and shuts on whatever is there
    const bite = c.hit > 0 && p.since !== undefined && Math.min(p.since, p.after ?? 9) < 0.05 ? 0 : 1, g = w.gape ?? 0.5; jaw.bend(0.04 + (w.pant ? (breath * 0.5 + 0.5) * w.pant : Math.max(0, breath) * 0.02) + C * g * 0.75 + H * bite * g * 0.35 + chan * g * 1.1 + hurt * g * 0.5 + stun * 0.2 + dead * 0.3, 0, 0);
    const T = tail.length, busy = w.tail ?? 1; tail.forEach((j, i) => { const o = t * 1.5 * slow - i * 0.62, u = (i + 1) / T, d = motor.late(0.05 + 0.05 * i); j.bend((Math.max(0, -d) * 0.42 * R - Math.max(0, d) * 0.3 + (i ? 0 : -backP * 0.3)) / Math.sqrt(T) + Math.sin(o * 0.7 + 2) * 0.05 * busy - gather * 0.12, (Math.sin(o) * 0.2 * busy + wander(t * 0.6 - i * 0.2, 51) * 0.16 * busy) * (0.5 + u) * (1 - dead) - (i ? 0 : hips.rotation.y * 0.6) + low * 0.55 * side + wave(-0.6 - i * 0.6) * 1.1, 0); });
    more?.(c); loose(t); root.updateMatrixWorld(true);
    // fore feet go up with the chest, one a little after the other, and come down ahead of where they left. Where to is measured from the chest,
    // never from the leg itself: a leg that aims for a place it carries with it goes round and round
    fore.forEach((l, i) => { const f = feet.all[n + i], late = (l.s === side ? 0 : 0.14), up = l.s === side ? 1 : 0.55 + 0.45 * R, a = ease(0.1 + late, 0.55 + late, C) * Math.min(1, R * 1.4) * up; f.air = H > 0.35 ? 0 : a; f.high = 0; if (a > 0) f.airAt.copy(placeOf(root, l.from, [l.up.position.x + l.len * (0.16 * l.s), l.up.position.y - l.len * (0.34 - 0.3 * R), l.up.position.z + l.len * (0.62 + (l.s === side ? 0.1 : 0))])); f.want.set(0, 0, H * tall * (0.2 + 0.34 * R) * (l.s === side ? 1 : 0.55) + stun * 0.1 * tall); f.want.x = l.s * (C * 0.04 + H * 0.08 + stun * 0.14 + dead * 0.35) * tall; });
    hind.forEach((l, i) => { const f = feet.all[i]; f.want.set(l.s * (R * C * 0.1 + stun * 0.12 + dead * 0.3) * tall, 0, (C * R * 0.12 - dead * 0.2) * tall); if (!fore.length) f.want.z += H * 0.12 * tall * (l.s === side ? 1 : -0.4); });
    feet.step(c); feet.plant(c);
    // wings: folded, or up and beating
    wings.forEach((l) => { const was = [l.up, l.mid, l.end].map((j) => j.quaternion.clone()); const o = clamp(Math.max(C * (w.wing ?? 1), run * 0.8, stun * 0.35, hurt * 0.4)), dn = H * (w.wing ?? 1), fl = Math.sin(t * (w.beat ?? 9) * slow + (l.s > 0 ? 0 : 0.25)) * (run * 0.5 + C * 0.13 + 0.015); l.up.rotation.set(-o * 0.25 + dn * 0.35, l.s * (o * 0.25 - dn * 0.35), l.s * (o * 0.95 + fl - dn * 0.25 + breath * 0.01 + 0.02)); l.mid.rotation.set(-o * 0.2 + dn * 0.25, l.s * -o * 0.3, l.s * (o * 0.7 + fl * 0.7)); l.end.rotation.set(0, l.s * -o * 0.15, l.s * (o * 0.45 + Math.sin(t * (w.beat ?? 9) * slow - 0.9) * (run * 0.4 + C * 0.12))); if (c.dt > 0) [l.up, l.mid, l.end].forEach((j, i) => { const to = j.quaternion.clone(); const far = was[i].angleTo(to); j.quaternion.copy(was[i].rotateTowards(to, Math.min(c.dt * 16, far * (1 - Math.exp(-c.dt * 24))))); }); });
    after?.(c);
  }
  return { root, trunk, hips, loin, ribs, chest, neck, head, jaw, tail, fore, hind, wings, feet, motor, plan, spine: all, ears: twitch, pose, fix: (p: V, turn?: V) => fix(trunk, p, turn), model: (o: { w: number; h: number; solid?: boolean }, more?: (c: Cue) => void, after?: (c: Cue) => void): Model => ({ root, ...o, foe: true, heft: w.heft, pose: (p) => pose(p, more, after) }) };
}
