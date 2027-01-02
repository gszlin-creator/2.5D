import { type Hands } from './trades';
import { postcard } from './look/album';
import { flag, make, steps, ways } from './book/book';
import { FOES, PERKS, REGIONS, type RegionId, SKILLS, SKILL_IDS } from '../sim/data';
import { diveOf, foesAt, isLanding, openTo, winsFor } from '../sim/depth';
import { type State, jobOf, unlocked } from '../sim/engine';
import { FROM_SACK } from '../sim/hoard';

/* Everywhere he can fight, for the Places page: one card a place, with how deep he has been and his orders there. Holds no rules. */
const low = (name: string) => name.replace('The ', 'the ');

export class Dives {
  /** Orders picked on a card and not yet given: a depth to stay at, or null to push on. */
  private picked: Partial<Record<RegionId, number | null>> = {};
  constructor(private h: Hands) {}
  reset() { this.picked = {}; }
  draw(body: HTMLElement, s: State) {
    const places = openTo(s), shut = REGIONS[places.length];
    for (const r of places) body.append(this.card(s, r.id));
    if (shut) { const e = make(`<section class="bk-card card road no" data-for="${shut.id}"><div><b>${shut.name}</b><span>Beat ${low(FOES[REGIONS[places.length - 1].boss].name)} to open it</span></div></section>`); e.append(flag('Shut', () => {}, { off: true, label: `${shut.name} is shut` })); body.append(e); }
  }
  private card(s: State, id: RegionId) {
    const r = REGIONS.find((x) => x.id === id)!, d = diveOf(s, id), in_ = s.place === id, at = in_ && jobOf(s) === 'fight', now = d.stay ?? null, pick = this.picked[id] === undefined ? now : this.picked[id]!, on = at && pick === now;
    const lesson = SKILL_IDS.filter((k) => { const f = SKILLS[k].from; return f && foesAt(r, d.deep).includes(f) && !FROM_SACK.some((x) => x === k) && !unlocked(s, k); });
    const wins = winsFor(s, d.deep); let next = d.deep; while (!isLanding(next) || next <= d.land) next++;
    const e = make(`<section class="bk-card card road dive${at ? ' on' : ''}" data-for="${id}">${postcard(id)}<div><b>${r.name}</b><i>${d.deep > 1 ? `Deepest: ${d.deep}. ` : ''}${d.boss ? `${FOES[r.boss].name} is waiting` : `Next boss: depth ${next}`}</i><span>${PERKS[r.perk].text}</span>${lesson.map((k) => `<span>Still to learn: ${SKILLS[k].name}, from ${low(FOES[SKILLS[k].from!].name)}</span>`).join('')}</div></section>`);
    const go = (stay: number | null) => { this.reset(); this.h.fight(id, stay ?? undefined); }, set = (stay: number | null) => { this.picked[id] = stay; this.h.redraw(); };
    e.append(flag(on ? 'Here' : 'Go', () => go(pick), { here: on, label: on ? 'Fighting here now' : `Go to ${r.name}, ${pick ? `and stay at depth ${pick}` : `and push on from depth ${d.deep}`}` }));
    // where he already is, the switch is an order; anywhere else it waits for Go
    const turn = at ? go : set;
    e.append(ways(`In ${r.name}`, [
      { name: 'Push', note: d.boss ? 'on to the boss' : `deeper every ${wins > 1 ? `${wins} wins` : 'win'}`, on: pick === null, go: () => turn(null) },
      { name: 'Stay', note: pick ? `at depth ${pick}` : 'at one depth', on: pick !== null, go: () => turn(pick ?? (at ? s.mile : d.deep)) }]));
    if (pick !== null && d.deep > 1) e.append(steps('Depth', pick, d.deep, (n) => set(n)));
    return e;
  }
}
