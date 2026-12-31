import { BOSS_EVERY, type Grip, FOES, JOBS, JOBS_LEVEL, REGIONS, type JobId } from '../sim/data';
import { type State, keepFor, wear } from '../sim/engine';
import { type ItemId, type Spot, ITEMS, ITEM_IDS, SPOTS4, placeOfSpot } from '../sim/hoard';
import { SUPPERS } from '../sim/work';
import { find, piece, thing } from './kit';
import type { Part } from './trades';

/* The Sack: the four things he has on him, and everything else he has found. */
const make = <T extends HTMLElement = HTMLElement>(html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as T; };
export const PLACE_NAMES: Record<Spot, string> = { hand: 'In his hand', wear: 'On his back', sack1: 'In the sack', sack2: 'In the sack' };

export interface Hands { get(): State; /** After a change: save it, and draw again. */ act(ok: boolean): void; trade(job: JobId, part?: Part, weapon?: Grip): void }

export class Sack {
  /** What has turned up since he last looked. */ newly: ItemId[] = [];
  private at: Spot | null = null;
  constructor(private h: Hands) {}

  draw(body: HTMLElement, s: State) {
    if (s.level >= JOBS_LEVEL) {
      const eat = s.suppers ?? [], e = make(`<div class="slab item gear" data-cut="a" data-wedge="112" data-alt="var(--soot2)" data-x="#f1e6cc"><span class="ico">${eat.length ? find(SUPPERS[eat[0].id].needs[0]) : thing('cook')}</span><div><b>${eat.map((m) => SUPPERS[m.id]!.name).join(' and ') || 'No supper'}</b><span class="stat">${eat.length ? `${eat.map((m) => m.left).join(' and ')} fights left` : 'He is running on nothing'}</span><span class="uses">${eat.map((m) => SUPPERS[m.id]!.text).join(' ') || 'A supper helps in every fight for a while.'}</span></div><button class="price word">Cook</button></div>`);
      e.querySelector<HTMLButtonElement>('.price')!.onclick = () => this.h.trade('cook'); body.append(e);
    }
    SPOTS4.forEach((spot, i) => {
      const id = s.kit[spot], it = id ? ITEMS[id] : null, off = !!id && !!s.broken?.includes(id), open = this.at === spot;
      const e = make(`<div class="slab item gear" style="--n:${i}" data-cut="${'abca'[i]}" data-wedge="112" data-alt="var(--soot2)" data-x="#f1e6cc"><span class="ico">${id ? piece(id) : thing('junk')}</span><div><small class="spot">${PLACE_NAMES[spot]}</small><b>${it?.name ?? 'Nothing yet'}</b><span class="stat">${off ? 'Broken' : it ? `${it.rest ? 'Skill' : 'Effect'}: ${it.gives}` : ''}</span><span class="uses">${it?.says ?? 'There is room here for something odd.'}${it?.rest ? ` Rests ${it.rest} seconds.` : ''}</span></div><button class="price word" aria-expanded="${open}">${open ? 'Close' : 'Change'}</button></div>`);
      e.querySelector<HTMLButtonElement>('.price')!.onclick = () => { this.at = open ? null : spot; this.h.act(true); }; body.append(e);
      if (open) this.choose(body, s, spot);
    });
    const have = s.things.length, near = ITEM_IDS.filter((k) => !s.things.includes(k)).map((k) => this.where(s, k)).filter(Boolean).slice(0, 4);
    body.append(make(`<h3>His collection, ${have} of ${ITEM_IDS.length}</h3>`)); const all = make('<div class="hoard"></div>'); for (const k of s.things) all.append(make(`<span${this.newly.includes(k) ? ' class="new"' : ''} title="${ITEMS[k].name}">${piece(k)}</span>`)); body.append(all);
    for (const t of new Set(near)) body.append(make(`<div class="later">${t}</div>`));
  }
  private choose(body: HTMLElement, s: State, spot: Spot) {
    const id = s.kit[spot], it = id ? ITEMS[id] : null;
    if (id && s.broken?.includes(id)) { const b = make<HTMLButtonElement>('<button class="slab learn" data-cut="b" data-fill="var(--green)" data-key="var(--bone)" data-point="14">Broken. Mend it at the bench</button>'); b.onclick = () => this.h.trade('tinker'); body.append(b); }
    if (it?.rest) { const on = !!s.keeps?.[spot], b = make<HTMLButtonElement>(`<button class="slab learn keep" aria-pressed="${on}" data-cut="b" data-fill="var(--soot2)">${on ? 'Kept for bosses. Use it whenever' : 'Used whenever. Keep it for bosses'}</button>`); b.onclick = () => this.h.act(keepFor(s, spot, !on)); body.append(b); }
    const box = make('<div class="twists things" role="group"></div>'); box.setAttribute('aria-label', PLACE_NAMES[spot]);
    s.things.filter((k) => ITEMS[k].place === placeOfSpot(spot)).forEach((k, i) => {
      const x = ITEMS[k], on = k === id, there = !on && SPOTS4.some((p) => s.kit[p] === k), b = make<HTMLButtonElement>(`<button class="slab twist" aria-pressed="${on}" data-cut="${'ac'[i % 2]}" ${on ? 'data-fill="var(--green)" data-key="var(--bone)"' : 'data-fill="var(--soot2)"'}><b>${piece(k)}${x.name}</b><span><strong>${x.gives}.</strong> ${x.says}</span>${there ? '<small>He has it on him. They would trade places.</small>' : s.broken?.includes(k) ? '<small>Broken until he mends it</small>' : this.newly.includes(k) ? '<small>New</small>' : ''}</button>`);
      b.onclick = () => { if (!on) this.h.act(wear(s, spot, k)); }; box.append(b);
    });
    if (!box.children.length) box.append(make('<div class="later">He has found nothing for this yet.</div>')); body.append(box);
  }
  /** Where something he lacks can be had, if he could go and get it now. */
  private where(s: State, k: ItemId) {
    const w = ITEMS[k], land = REGIONS.findIndex((r) => r.id === w.land);
    if (w.job) return s.level < JOBS_LEVEL ? '' : `${JOBS[w.job].name}: something will turn up. ${s.worked?.[w.job] ?? 0} hauls so far`;
    if (w.foe) return s.beaten?.[w.foe] || REGIONS.some((r, i) => i * BOSS_EVERY < s.mile && (r.boss === w.foe || r.foes.includes(w.foe!))) ? `Beat ${FOES[w.foe].name.replace('The ', 'the ')}${w.wins ? ` ${w.wins} times. ${s.beaten?.[w.foe] ?? 0} so far` : ' for something new'}` : '';
    return land >= 0 && land * BOSS_EVERY < s.mile ? `Something is still lying about in ${REGIONS[land].name}` : '';
  }
}
