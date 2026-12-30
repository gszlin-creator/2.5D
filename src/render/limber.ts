import type { Joint } from './rig';

/** How a joint follows the pose it is asked for. quick: how fast it gets there. loose: 0 stops dead, 1 swings well past and back. */
export type Sinew = [joint: Joint, quick: number, loose: number];

/** Puts a little spring between the pose and the puppet. Each part arrives in its own time, runs past, and settles, so
    one move flows into the next and the hands trail the shoulders. A pose drawn on its own is left exactly as asked. */
export function limber(parts: Sinew[]) {
  const now = parts.map(() => new Float32Array(6)); let last = NaN;
  return (t: number) => {
    const dt = t - last, fresh = !(dt >= 0 && dt < 0.2); last = t;
    const steps = Math.max(1, Math.ceil(dt / 0.012)), h = dt / steps;
    parts.forEach(([j, quick, loose], i) => {
      const s = now[i], want = [j.rotation.x, j.rotation.y, j.rotation.z], drag = 2 * quick * (1 - loose * 0.65);
      if (fresh) { s.set(want); s.fill(0, 3); return; }
      for (let n = 0; n < steps; n++) for (let a = 0; a < 3; a++) { s[a + 3] += (quick * quick * (want[a] - s[a]) - drag * s[a + 3]) * h; s[a] += s[a + 3] * h; }
      j.rotation.set(s[0], s[1], s[2]);
    });
  };
}
