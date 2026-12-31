// @ts-expect-error the game itself never sees node, so its types are not installed
import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SKILL_IDS } from '../src/sim/data';
import { ACTS } from '../src/render/acts';
import { clickAt, cue, sound } from '../src/sound';
import { CUES, heard, landing, ROOM, TAKES, taken, WIND } from '../src/sound/cues';
import LOOPS from '../src/sound/loops.json';
import { touched } from '../src/ui/ears';

const FILE = (n: string) => `public/sound/${n}.mp3`;
/** Seconds in one of our mp3s, which all have a constant rate. */
const secs = (n: string, kbps: number) => (statSync(FILE(n)).size * 8) / kbps / 1000;

describe('sound', () => {
  it('does nothing, and breaks nothing, where there is no sound', () => {
    expect(() => { sound.open(); cue('chop'); sound.play('road'); sound.beats(heard({ t: 'broken' })); }).not.toThrow();
    expect(sound.state.ctx).toBe('none');
  });
  it('has every recording inside the file, one after another', () => {
    let end = 0.2; for (const n of CUES) for (const [at, long] of TAKES[n]) { expect(at).toBeGreaterThanOrEqual(end); expect(long).toBeGreaterThan(0.05); end = at + long; }
    expect(end).toBeLessThan(secs('effects', 96));
  });
  it('gives every skill something to hear, both on the way and when it lands', () => {
    for (const id of [...SKILL_IDS, 'core' as const]) {
      const wind = WIND[id] ?? [], land = landing(id, 'cut', true, 'junk'); expect(wind.length + land.length, id).toBeGreaterThan(0);
      for (const [at, c, how] of [...wind, ...land]) { expect(CUES, id).toContain(c); expect(at, id).toBeLessThan(ACTS[id].end); if (how?.take !== undefined) expect(how.take).toBeLessThan(TAKES[c].length); }
    }
  });
  it('tells a red cast from a violet one, and a block from a blow', () => {
    expect(heard({ t: 'foeCast', name: '', kind: 'heavy' })[0][1]).not.toBe(heard({ t: 'foeCast', name: '', kind: 'channel' })[0][1]);
    expect(new Set([taken(false, false), taken(true, false), taken(false, true), taken(true, true)].map((b) => b[1])).size).toBe(4);
  });
  it('has loops that lie within their tunes, which are small enough to send', () => {
    let all = statSync(FILE('effects')).size;
    for (const [n, { from, to }] of Object.entries(LOOPS)) { expect(existsSync(FILE(n))).toBe(true); expect(from).toBeLessThan(to); expect(to).toBeLessThan(secs(n, 112)); all += statSync(FILE(n)).size; }
    expect(all).toBeLessThan(7e6);
  });
  it('uses every sound it sends', () => {
    const src = ['src/sound/cues.ts', 'src/render/stage.ts', 'src/ui/kit.ts', 'src/ui/card.ts', 'src/ui/ears.ts'].map((f) => readFileSync(f, 'utf8')).join('');
    for (const c of CUES) expect(src.replace(/ROOM: [^\n]*/, ''), c).toContain(`'${c}'`); for (const c of Object.keys(ROOM)) expect(CUES).toContain(c);
  });
  it('finds the click at the front of the effects', () => { const d = new Float32Array(20000); d[5000] = -0.9; d[15000] = 1; expect(clickAt(d, 48000)).toBeCloseTo(5000 / 48000, 6); });
  it('knows what a finger has touched', () => {
    const at = (...has: string[]) => ({ closest: (q: string) => (q.split(', ').some((x) => has.includes(x)) ? {} : null) }) as unknown as Element;
    expect(touched(at('.gear .price', 'button'))).toBe('coins'); expect(touched(at('.row', '[role=button]'))).toBe('parchment'); expect(touched(at('button'))).toBe('tap'); expect(touched(at())).toBe(null);
  });
});
