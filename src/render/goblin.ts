import { Joint, mat, type Model, type Pose } from './rig';

/* Faces +z. All limbs too long, all posture terrible. */
export function goblin(): Model {
  const skin = mat('6f9a35'), dark = mat('4c7328'), pale = mat('9db552'), pink = mat('a8605a'), bone = mat('e8dcb4', 2), hide = mat('7a4a2c', 1), cloth = mat('8c2f34', 3), rag = mat('5a3a52', 3),
    iron = mat('6c7488', 4), rust = mat('9aa0a8', 4), wood = mat('5c3a26', 3), hair = mat('2a1c2c', 1), black = mat('0c080e'), gold = mat('d8a03c', 4), eye = mat('ffd23c', 5), glow = mat('ffc04a', 5);
  const root = new Joint(), hips = root.joint([0, 0.56, 0]);

  const leg = (s: number) => {
    const j = root.joint([0.17 * s, 0.56, -0.02]);
    j.limb([[0, 0, 0], [0.1 * s, -0.24, 0.13], [0.04 * s, -0.47, -0.03]], [0.115, 0.075, 0.055], skin);
    j.ball([0.05 * s, -0.51, 0.08], [0.1, 0.055, 0.19], skin).bar([0.03 * s, -0.36, 0.03], [0.04 * s, -0.46, -0.03], 0.085, 0.075, rag);
    for (const t of [-1, 0, 1]) j.bar([0.05 * s + t * 0.06, -0.51, 0.2], [0.05 * s + t * 0.085, -0.54, 0.34], 0.045, 0.004, t ? dark : dark);
    return j;
  };
  const legL = leg(1), legR = leg(-1);

  const body = hips.joint([0, 0, 0], [0.38, 0, 0]);
  body.ball([0, 0.17, 0.06], [0.29, 0.27, 0.27], pale).ball([0, 0.3, -0.06], [0.28, 0.32, 0.22], skin).ball([0, 0.5, -0.09], [0.3, 0.2, 0.21], hide);
  body.ball([0.19, 0.35, 0.05], [0.13, 0.26, 0.2], hide, [0, 0, 0.15]).ball([-0.19, 0.35, 0.05], [0.13, 0.26, 0.2], hide, [0, 0, -0.15]);
  for (let i = 0; i < 5; i++) body.bar([(i - 2) * 0.1, 0.62, -0.18], [(i - 2) * 0.15, 0.7 + (i % 2) * 0.05, -0.32], 0.05, 0.004, hide);
  body.bar([0, -0.02, 0], [0, 0.06, 0], 0.3, 0.3, wood).ball([0, 0.03, 0.29], [0.085, 0.08, 0.05], bone).ball([0.035, 0.04, 0.335], 0.02, black).ball([-0.035, 0.04, 0.335], 0.02, black);
  // rags hang straight down whatever the back does
  const skirt = hips.joint([0, 0, 0]);
  for (let i = 0; i < 9; i++) { const q = (i / 9) * 6.283, x = Math.sin(q), z = Math.cos(q), len = 0.24 + 0.09 * ((i * 5) % 3); skirt.bar([x * 0.23, 0.02, z * 0.22], [x * 0.31, -len, z * 0.29], 0.13, 0.05, i % 3 ? cloth : rag, 0.4); }
  // teeth on a string
  for (let i = 0; i < 7; i++) { const q = (i - 3) * 0.34; body.bar([Math.sin(q) * 0.24, 0.5 - Math.cos(q) * 0.05, 0.12 + Math.cos(q) * 0.11], [Math.sin(q) * 0.26, 0.38 - Math.cos(q) * 0.05, 0.16 + Math.cos(q) * 0.13], 0.03, 0.004, bone); }
  // somebody's skull for a shoulder plate
  body.ball([-0.33, 0.56, 0], [0.14, 0.13, 0.15], bone).ball([-0.41, 0.55, 0.09], 0.035, black).ball([-0.33, 0.53, 0.15], 0.035, black).bar([-0.33, 0.64, 0.02], [-0.42, 0.82, 0.06], 0.045, 0.005, bone);

  // the head juts forward from the chest, lower than the hunch
  const head = body.joint([0, 0.58, 0.24], [-0.3, 0, 0]);
  head.bar([0, -0.1, -0.16], [0, 0.02, -0.02], 0.12, 0.12, dark);
  head.ball([0, 0.07, 0.03], [0.27, 0.21, 0.26], skin).ball([0, -0.07, 0.11], [0.235, 0.13, 0.21], skin).ball([0, -0.15, 0.2], [0.11, 0.07, 0.1], skin);
  head.ball([0.1, 0.13, 0.22], [0.13, 0.05, 0.1], dark, [0, 0, 0.35]).ball([-0.1, 0.13, 0.22], [0.13, 0.05, 0.1], dark, [0, 0, -0.35]);
  for (const s of [1, -1]) {
    head.ball([0.115 * s, 0.05, 0.245], [0.07, 0.055, 0.05], eye).ball([0.105 * s, 0.05, 0.29], [0.016, 0.045, 0.02], black);
    head.ball([0.19 * s, -0.05, 0.18], [0.08, 0.06, 0.09], skin);
  }
  head.limb([[0, 0.05, 0.24], [0, 0.03, 0.44], [0, -0.09, 0.55]], [0.07, 0.066, 0.03], skin).ball([0, -0.01, 0.46], [0.09, 0.05, 0.07], dark).ball([0.05, 0.06, 0.4], 0.026, pale);
  // a grin with far too much in it
  head.ball([0, -0.095, 0.265], [0.17, 0.048, 0.07], black);
  for (const [x, up, l] of [[-0.14, 0, 0.09], [-0.085, 1, 0.06], [-0.04, 0, 0.05], [0.03, 1, 0.05], [0.08, 0, 0.12], [0.14, 1, 0.06]]) { const z = 0.335 - x * x * 2.2; head.bar([x, up ? -0.06 : -0.135, z], [x * 1.05, up ? -0.06 - l : -0.135 + l, z + 0.01], 0.024, 0.003, bone); }
  const ear = (s: number) => {
    const e = head.joint([0.22 * s, 0.08, -0.02], [0, 0.42 * s, 0.12 * s]);
    const o = (k: number, a: [number, number][]) => a.map(([x, y]) => [x * s * k, y * k] as [number, number]);
    e.plate(o(1, [[0, -0.13], [0.24, -0.15], [0.33, -0.09], [0.36, -0.13], [0.74, 0.12], [0.44, 0.13], [0.4, 0.08], [0.32, 0.17], [0.02, 0.14]]), 0.06, skin);
    e.plate(o(1, [[0.03, -0.08], [0.24, -0.09], [0.55, 0.075], [0.3, 0.1], [0.04, 0.08]]), 0.03, pink, [0, 0, 0.032]);
    if (s > 0) e.ball([0.27, -0.16, 0.02], 0.045, gold).ball([0.34, -0.15, 0.02], 0.035, gold);
    return e;
  };
  const earL = ear(1), earR = ear(-1);
  for (const [x, z, a, b] of [[0, 0, 0.02, 0.3], [0.06, -0.06, 0.16, 0.24], [-0.06, -0.06, -0.14, 0.26], [0.02, -0.12, 0.06, 0.2], [-0.02, 0.07, -0.05, 0.2]]) head.bar([x, 0.24, z], [x + a, 0.24 + b, z - 0.17], 0.055, 0.004, hair);

  const arm = (s: number) => {
    const up = body.joint([0.3 * s, 0.5, 0.02]);
    up.limb([[0, 0, 0], [0.12 * s, -0.31, -0.02]], [0.085, 0.06], skin);
    const fore = up.joint([0.12 * s, -0.31, -0.02]);
    fore.limb([[0, 0, 0], [0, -0.31, 0.06]], [0.07, 0.06], skin).bar([0, -0.12, 0.02], [0, -0.25, 0.05], 0.082, 0.078, wood);
    const hand = fore.joint([0, -0.36, 0.07]);
    hand.ball([0, 0, 0], [0.095, 0.1, 0.09], skin);
    for (const t of [-1, 0, 1]) hand.bar([t * 0.05, -0.05, 0.04], [t * 0.07, -0.15, 0.09], 0.032, 0.006, dark);
    return { up, fore, hand };
  };
  const L = arm(1), R = arm(-1);

  // a butcher's cleaver with bites out of it
  const blade = R.hand.joint([0, -0.02, 0.04]);
  blade.bar([0, 0, -0.12], [0, 0, 0.16], 0.034, 0.034, wood).ball([0, 0, -0.13], 0.045, iron);
  blade.plate([[0.14, -0.07], [0.78, -0.12], [0.88, 0.04], [0.8, 0.2], [0.68, 0.17], [0.62, 0.23], [0.5, 0.17], [0.44, 0.22], [0.3, 0.19], [0.14, 0.1]], 0.05, rust, [0, 0, 0], [0, -Math.PI / 2, 0]);
  blade.plate([[0.2, 0.12], [0.3, 0.15], [0.44, 0.17], [0.5, 0.12], [0.62, 0.18], [0.68, 0.12], [0.8, 0.15], [0.8, 0.09], [0.2, 0.06]], 0.058, mat('b4c0cc', 4), [0, 0, 0], [0, -Math.PI / 2, 0]);

  const lamp = L.hand.joint([0, -0.1, 0.06]);
  lamp.bar([0, 0.02, 0], [0, -0.06, 0], 0.012, 0.012, iron).bar([0, -0.14, 0], [0, -0.05, 0], 0.14, 0.03, iron, 1, 6).bar([0, -0.4, 0], [0, -0.14, 0], 0.105, 0.105, glow, 1, 6).bar([0, -0.44, 0], [0, -0.39, 0], 0.14, 0.14, iron, 1, 6);
  for (let i = 0; i < 3; i++) { const q = i * 2.09; lamp.bar([Math.sin(q) * 0.115, -0.4, Math.cos(q) * 0.115], [Math.sin(q) * 0.115, -0.14, Math.cos(q) * 0.115], 0.018, 0.018, iron); }
  const lid = L.hand.joint([0.02, 0.05, 0.12]);
  lid.bar([0, 0, 0], [0, 0, 0.05], 0.36, 0.34, iron, 1, 12).bar([0, 0, 0.05], [0, 0, 0.1], 0.29, 0.12, rust, 1, 12).ball([0, 0, 0.13], 0.06, wood);

  return {
    root, w: 3, h: 2.7,
    pose({ t, anim, k, walk }: Pose) {
      const s = Math.sin(walk), c = Math.cos(walk), on = anim === 'walk' ? 1 : 0, br = Math.sin(t * 2.6);
      lid.visible = anim === 'guard'; lamp.visible = !lid.visible;
      root.position.set(0, on ? Math.abs(s) * 0.05 : 0, 0); root.rotation.set(0, 0, 0);
      legL.bend(s * 0.75 * on); legR.bend(-s * 0.75 * on);
      hips.shift(0, on ? 0 : br * 0.012);
      body.bend(br * 0.02 * (1 - on), c * 0.12 * on, 0);
      head.bend(-br * 0.03, Math.sin(t * 0.7) * 0.25 * (1 - on) - c * 0.1 * on, on ? s * 0.05 : 0);
      const flop = on ? Math.abs(c) * 0.32 - 0.12 : br * 0.05 + (Math.sin(t * 1.3) > 0.94 ? 0.35 : 0);
      earL.bend(0, 0, flop); earR.bend(0, 0, -flop);
      L.up.bend(-0.75 + s * 0.3 * on, 0, 0.2); L.fore.bend(-0.95, 0, 0); L.hand.bend(1.3); lamp.bend(-0.05 - s * 0.35 * on, 0, br * 0.08);
      R.up.bend(0.1 - s * 0.5 * on, 0, -0.34); R.fore.bend(-0.75, 0, 0); R.hand.bend(0.3); blade.bend();
      skirt.bend(on * 0.08 * s, 0, 0);
      // k runs 0..1 through each action; strikes land early and settle late
      const e = Math.min(1, k * 2.6), hold = 1 - Math.max(0, k - 0.6) * 1.2;
      const lunge = (d: number) => { root.position.z = d * e * hold; legL.bend(-0.7 * e * hold); legR.bend(0.6 * e * hold); };
      switch (anim) {
        case 'ready': body.bend(-0.35 * e, -0.55 * e, 0); R.up.bend(-2.9 * e, 0, -0.35); R.fore.bend(-0.7); R.hand.bend(-0.6); head.bend(0.15, 0.4 * e, 0); legL.bend(-0.4); legR.bend(0.35); break;
        case 'cut': lunge(0.2); body.bend(0.35 * hold, 0.6 * e * hold, 0); R.up.bend(-2.5 + 1.7 * e, 0, 0.25 * e); R.fore.bend(-0.25); R.hand.bend(-1.1 + 0.8 * e); head.bend(-0.35 * hold, -0.4 * hold, 0); earL.bend(0, 0, 0.45); earR.bend(0, 0, -0.45); break;
        case 'cutUp': lunge(0.16); body.bend(0.05, 0.7 - 1.3 * e, 0); R.up.bend(-0.5 - 1.5 * e, 0, 0.5 - 1.1 * e); R.fore.bend(-0.2); R.hand.bend(-0.9); head.bend(-0.1, -0.2 + 0.5 * e, 0); break;
        case 'guard': body.bend(0.2, -0.3, 0); L.up.bend(-1.35, -0.3, -0.1); L.fore.bend(-0.35); L.hand.bend(1.3); R.up.bend(0.7, 0, -0.5); R.hand.bend(-0.2); head.bend(0.1, 0.2, 0); earL.bend(0, 0, -0.35); earR.bend(0, 0, 0.35); legL.bend(-0.45); legR.bend(0.4); break;
        case 'cast': body.bend(-0.25, 0.35, 0); L.up.bend(-2.3 * e, 0, -0.1); L.fore.bend(-0.2); L.hand.bend(2.1 * e); R.up.bend(0.5, 0, -0.6); R.hand.bend(-0.2); head.bend(-0.25, -0.2, 0); break;
        case 'mend': R.up.bend(-1.3, 0, 0.45); R.fore.bend(-1.5); R.hand.bend(0.6); body.bend(-0.2); head.bend(-0.3 + Math.sin(t * 16) * 0.1); break;
        case 'hurt': body.bend(-0.55 * hold, 0.3, 0.15); head.bend(-0.4, 0, 0.3); L.up.bend(-1.3, 0, 0.9); R.up.bend(-1.1, 0, -1); root.position.z = -0.14 * hold; earL.bend(0, 0, -0.6); earR.bend(0, 0, 0.6); break;
        case 'down': root.rotation.x = -1.45 * Math.min(1, k * 5); root.position.set(0, 0.16, 0.5 * Math.min(1, k * 5)); L.up.bend(-0.4, 0, 1.4); R.up.bend(-0.4, 0, -1.4); break;
      }
    },
  };
}
