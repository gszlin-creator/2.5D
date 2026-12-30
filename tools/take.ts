import type { Pose } from '../src/render/rig';
import { ease } from '../src/render/frames/motion';

/** One take, for films and tests: gets up and comes over (0 to 1.4 s), idles, an ordinary blow lands at 3, is hit at 3.9, a huge one lands at 6, reels from 7.2 to 8.4, dies at 9. */
export const START: Record<string, number> = { idle: 1.2, come: 0, blow: 2.3, hurt: 3.7, smash: 4.6, reel: 7.1, die: 8.6, all: 0 };
export function take(t: number, heft = 1): Pose {
  const since = t >= 3 ? t - 3 : 9, after = t >= 6 ? t - 6 : 9, cast = t > 4.8 && t < 6;
  return { t, anim: t < 1.4 ? 'walk' : 'idle', k: 0, walk: t * 15, windup: cast ? ease(4.8, 5.3, t) : 0, stun: ease(7.2, 7.4, t) * (1 - ease(8.2, 8.5, t)), attack: 0, ready: t < 3 ? ease(2.55, 2.95, t) : 0, due: cast ? 6 - t : t < 3 ? 3 - t : 9, since, after, rise: ease(0, 0.5, t),
    go: -2.6 * (1 - ease(0.2, 1.4, t)) + ease(0, 0.05, since) * (1 - ease(0.3, 0.8, since)) * 0.5 + ease(0, 0.06, after) * (1 - ease(0.6, 1.5, after)) * 0.7, hurt: t > 3.9 && t < 4.5 ? 1 - ease(3.9, 4.5, t) : 0, fall: ease(9, 9 + 0.45 * Math.sqrt(heft), t) };
}
