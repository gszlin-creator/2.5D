import { placeOf } from './depth';
import { type State, makeEnemy, maxHp, step } from './engine';
import type { Kit } from './hoard';

/** What he is worth in a fight, a second: how hard he hits, and how much he loses. */
export interface Fought { hits: number; hurt: number }
const SECONDS = 100, SOFT = 0.1;
/** A long fight against the next boss with this on him. Nothing about it reaches the real game. Weapons still broken stay broken. */
export function fought(s: State, kit: Kit, foe = placeOf(s).boss): Fought {
  const t = structuredClone(s), f = t.party[0], e = makeEnemy(foe, s.mile);
  Object.assign(t, { kit, mode: 'fight', enemy: e, bossRun: true, job: 'fight', seed: 7, bossReady: false }); e.hp = e.maxHp = 1e12; e.dmg *= SOFT; // too soft to kill him, and scaled back up below
  Object.assign(f, { cds: {}, rests: {}, casting: null, queued: null, asked: null, pause: 0, coins: 0, beats: 0, frenzy: 0, sharp: 0, keen: 0, guard: 0, fury: 0, turned: 0, begun: [] });
  const at = maxHp(t) * 0.6; let hurt = 0, hits = 0;
  // he is kept at a little over half his health throughout, so that what helps when he is hurt counts for some of it
  for (let i = 0; i < SECONDS * 10; i++) { f.hp = at; const was = e.hp; step(t); const lost = at - f.hp; hurt += lost > 0 ? lost / SOFT : lost; hits += Math.max(0, was - e.hp); if (t.mode !== 'fight') break; }
  return { hits: hits / SECONDS, hurt: hurt / SECONDS };
}
/** One set held up against another, in hundredths. Anything under two is no difference. */
export function against(a: Fought, b: Fought) {
  const pc = (x: number, y: number) => { const n = Math.round((x / Math.max(1e-9, y) - 1) * 100); return Math.abs(n) < 2 ? 0 : n; };
  return { hits: pc(a.hits, b.hits), hurt: b.hurt > 0 ? pc(a.hurt, b.hurt) : 0 };
}
