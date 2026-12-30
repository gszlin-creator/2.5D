import { Joint, mat, type Model } from './rig';

/* Things that come out of the sack and leave it at speed. */
export type Prop = 'bottle' | 'trap' | 'boot' | 'skull' | 'pan' | 'fish';
/** What he throws when nothing better is to hand. */
export const JUNK: Prop[] = ['boot', 'skull', 'pan', 'fish'];

const iron = mat('5c6068', 4), rust = mat('8a5a40', 4), bone = mat('c8b890', 2), black = mat('0a080a'), leather = mat('5c4430', 1), glass = mat('4c7a5c', 4), rag = mat('9a8c6c', 3), flame = mat('ffa838', 5), scale = mat('7c98a0', 4);

export function bottle(on: Joint) {
  on.bar([0, -0.15, 0], [0, 0.06, 0], 0.1, 0.1, glass, 1, 8).bar([0, 0.06, 0], [0, 0.13, 0], 0.1, 0.035, glass, 1, 8).bar([0, 0.13, 0], [0, 0.21, 0], 0.035, 0.035, glass, 1, 6);
  return on.limb([[0, 0.2, 0], [0.03, 0.27, 0]], [0.035, 0.03], rag).ball([0.03, 0.33, 0], [0.065, 0.1, 0.065], flame);
}
/** Two toothed jaws on a plate. Returns the jaws, so they can snap. */
export function trap(on: Joint) {
  on.bar([0, 0, 0], [0, 0.04, 0], 0.13, 0.13, rust, 1, 8).bar([-0.4, 0.02, 0], [0.4, 0.02, 0], 0.03, 0.03, iron);
  for (let i = 0; i < 4; i++) on.ball([0.46 + i * 0.07, 0.03, i % 2 ? 0.03 : -0.02], 0.04, iron);
  return [1, -1].map((s) => {
    const jaw = on.joint([0, 0.03, 0]);
    for (let i = 0; i < 8; i++) {
      const p = (k: number): [number, number, number] => { const q = (k / 8) * Math.PI; return [Math.cos(q) * 0.36, 0, Math.sin(q) * 0.36 * s]; }, a = p(i), b = p(i + 1), m = p(i + 0.5);
      jaw.bar(a, b, 0.034, 0.034, iron).bar(m, [m[0] * 0.95, 0.13, m[2] * 0.95], 0.032, 0.002, bone);
    }
    return { jaw, s };
  });
}

export function prop(id: Prop): Model {
  const root = new Joint([0, 0.35, 0]);
  if (id === 'trap') {
    const jaws = trap(root);
    // k is how far it has shut
    return { root, w: 1.5, h: 1.2, pose({ t, anim, k }) {
      const fly = anim === 'fly'; root.position.y = fly ? 0.35 : 0.02; root.rotation.set(fly ? 0.5 : 0, fly ? t * 16 : 0.5, 0);
      for (const { jaw, s } of jaws) jaw.bend(-s * (fly ? 0.15 : 0.15 + 1.05 * k), 0, 0);
    } };
  }
  switch (id) {
    case 'bottle': bottle(root); break;
    case 'boot': root.bar([0, 0.2, -0.05], [0, -0.08, -0.05], 0.1, 0.09, leather).limb([[0, -0.1, -0.04], [0, -0.12, 0.16]], [0.1, 0.075], leather).box([0, -0.2, 0.05], [0.17, 0.05, 0.36], black).bar([0, 0.2, -0.05], [0, 0.24, -0.05], 0.115, 0.115, rag); break;
    case 'skull': root.ball([0, 0.04, 0], [0.16, 0.16, 0.18], bone).box([0, -0.12, 0.08], [0.17, 0.1, 0.14], bone).ball([0.065, 0.02, 0.155], 0.045, black).ball([-0.065, 0.02, 0.155], 0.045, black); break;
    case 'pan': root.bar([0, 0, -0.03], [0, 0, 0.03], 0.2, 0.22, iron, 1, 10).bar([0, 0, 0.032], [0, 0, 0.036], 0.17, 0.17, black, 1, 10).bar([0, -0.2, 0], [0, -0.48, 0], 0.03, 0.035, iron); break;
    case 'fish': root.ball([0, 0, 0], [0.09, 0.12, 0.26], scale).plate([[0, 0], [-0.12, 0.14], [-0.12, -0.14]], 0.03, scale, [0, 0, -0.22], [0, -Math.PI / 2, 0]).ball([0.07, 0.03, 0.17], 0.03, bone).ball([-0.07, 0.03, 0.17], 0.03, bone); break;
  }
  return { root, w: 1.3, h: 1.3, pose({ t }) { root.rotation.set(t * 15, 0.4, 0); } };
}
