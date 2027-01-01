import { type Glyph, disc, find, piece, shot } from './kit';
import { FROM_SACK, ITEMS, ITEM_IDS, type ItemId } from '../sim/hoard';
import { FOES, type FoeId, GRIPS, type Grip, JOBS, type JobId, MARKS, PERKS, REGIONS, type RegionId, SKILLS, SKILL_IDS, WEAPONS, type WeaponId, type WorkId, placeName, regionAt } from '../sim/data';
import { type State, isBroken, nameOf, rackOf, rackOpen, rackRoom, benchFor, canGet, canMake, clearedOf, crafted, findsOf, handOf, hasKept, hauledAt, alongOf, canUnlearn, jobMarks, jobOf, learn, lineOf, lineOpen, unlearn, metFind, nextFind, nextKept, ownedOf, priceOf, rule, setDone, spare, treeOpen, spotOf, spotOpen, unlocked, uproot } from '../sim/engine';
import { ALTERS, ALTER_IDS, type AlterId, FINDS, type FindId, GRIP_IDS, KEEPS, type KeepId, type Knot, type KnotId, MENDS, type Make, ROOTS, SETS, SPOTS, SPOT_IDS, type SpotId, SUPPERS, SUPPER_IDS, type SupperId, altersFor } from '../sim/work';

/* What "Go" opens. Every job has the same page: where to do it, what there is to collect and, once he has done enough of it, its
   tricks, always in that order and always in sight, and nothing lies deeper than that. Where he fights is under Places. Holds no rules. */
const make = <T extends HTMLElement = HTMLElement>(html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as T; };
const button = (cls: string, html: string, f: () => void, off = false) => { const b = make<HTMLButtonElement>(`<button class="${cls}" ${off ? 'disabled' : ''}>${html}</button>`); b.onclick = f; return b; };
export interface Hands { get(): State; act(ok: boolean): void; redraw(way?: 'dive' | 'rise' | 'top'): void; /** Off to a place of work, or to a fight, behind the curtain. */ go(id: SpotId): void; fight(id: RegionId | null): void; want(m: Make): void; fit(id: AlterId): void; sheet: HTMLElement }
/** Weapons waiting for the bench, and what one gives once it is mended. */
const brokenOf = (s: State) => ownedOf(s).filter((w) => isBroken(s, w)).reverse();
const gives = (w: ItemId) => `${ITEMS[w].rest ? 'Skill' : 'Effect'}: ${ITEMS[w].gives}. ${ITEMS[w].says}`;
export const mendedSay = (w: ItemId) => `${ITEMS[w].name}, mended. ${ITEMS[w].gives}: ${ITEMS[w].says}`;
/** One line on a weapon: its sort, and what its rack does for it. */
export const fitted = (s: State, w: ItemId) => { const g = ITEMS[w].grip!, on = rackOf(s, g); return isBroken(s, w) ? 'Broken. Mend it' : `${GRIPS[g]}, with ${on.length ? `${on.map((k) => ALTERS[k].name).join(' and ')} fitted` : 'nothing fitted'}`; };
/** Folders side by side, as in his skill drawers. A gold stud means there is something to be had in one. */
export function dividers(list: { name: string; note: string; ready?: boolean; on: boolean; go: () => void }[]) {
  const e = make('<div class="dividers" role="tablist"></div>');
  for (const x of list) { const b = button('', `<b>${x.name}</b><small>${x.note}</small>${x.ready ? '<i></i>' : ''}`, x.go); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(x.on)); if (x.ready) b.setAttribute('aria-label', `${x.name}, ${x.note}, something to be had`); e.append(b); }
  return e;
}
export type Part = 'where' | 'kept' | 'tree';

const ICO: Record<KnotId, Glyph> = { patience: 'forage', wrists: 'fish', streak: 'frenzy', small: 'change', nose: 'bite', keepnet: 'sack', nights: 'lantern', elbow: 'dig', crack: 'pick', cart: 'junk', props: 'grave', gravel: 'sand', settled: 'snack', deeper: 'boss', taste: 'cook', stir: 'club', stock: 'skulls', same: 'reel', lunch: 'snack', seconds: 'coat', hot: 'kindle', fiddle: 'tinker', glow: 'kindle', offcuts: 'sock', two: 'rummage', measure: 'spade', start: 'gale', string: 'hook' };
const PARTS: Record<WorkId, [string, string, string]> = { forage: ['Where', 'Collection', 'Tricks'], dig: ['Where', 'Collection', 'Tricks'], cook: ['The pot', 'Collection', 'Tricks'], tinker: ['The bench', 'Weapons', 'Tricks'] };
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`, low = (name: string) => name.replace('The ', 'the ');
export { nameOf };
export const plural = (id: FindId) => (id === 'penny' ? 'Old Pennies' : `${FINDS[id].name}s`);
const needsOf = (s: State, m: Make) => Object.entries(priceOf(s, m).finds) as [FindId, number][];
/** What still has to be got for something. */
export function lacks(s: State, m: Make) {
  const p = priceOf(s, m), out: string[] = [], grub = p.grub - (s.grub ?? 0), scrap = p.scrap - (s.scrap ?? 0);
  for (const [k, n] of needsOf(s, m)) { const x = n - findsOf(s, k); if (x > 0) out.push(x === 1 ? `1 ${FINDS[k].name}` : `${x} ${plural(k)}`); }
  if (grub > 0) out.push(`${grub} grub`); if (scrap > 0) out.push(`${scrap} scrap`);
  return out.length > 1 ? `${out.slice(0, -1).join(', ')} and ${out.at(-1)}` : out.join('');
}
/** How far along each collection is. */
const gathered = (s: State, job: WorkId): [number, number] => {
  if (job === 'cook') return [SUPPER_IDS.filter((k) => s.cooked?.[k]).length, SUPPER_IDS.length];
  if (job === 'tinker') return [ownedOf(s).filter((k) => ITEMS[k].place === 'hand').length, HANDS.length];
  const at = SPOT_IDS.filter((k) => SPOTS[k].job === job); return [at.reduce((n, k) => n + ownedAt(s, k), 0), at.length * 4];
};
const HANDS = ITEM_IDS.filter((k) => ITEMS[k].place === 'hand');
const ownedAt = (s: State, id: SpotId) => +metFind(s, SPOTS[id].find!) + SETS[id]!.filter((_, i) => hasKept(s, id, i)).length;
const foes = () => [...new Set(REGIONS.flatMap((r) => [...r.foes, r.boss]))] as FoeId[];
const dish = (id: SupperId) => `<span class="dish n${SUPPERS[id].needs.length}">${SUPPERS[id].needs.map(find).join('')}</span>`;

export class Trades {
  job: JobId | null = null; private part: Part = 'where'; private rack: Grip | null = null; private toRack = false; private was: JobId | null = null; private side: Knot['side'] = 'trunk'; private fresh = -1; private seen: string | null = null;
  constructor(private h: Hands) {}
  /** 1 is the list of jobs. */
  get level() { return this.job ? 2 : 1; }
  open(job: JobId | null, part: Part = 'where', rack: Grip | null = null) { this.job = job; this.part = job === 'fight' ? 'kept' : part; this.rack = rack; if (job !== this.was) this.side = 'trunk'; this.was = job; this.toRack = !!rack; this.fresh = -1; this.seen = null; }
  back() { this.job = this.rack = null; this.fresh = -1; this.seen = null; this.h.redraw('rise'); }

  /** The whole sheet, below the first level. */
  page(s: State): HTMLElement[] {
    const job = this.job!, trail = make(`<nav class="trail"><h2>${JOBS[job].name}</h2></nav>`), body = make('<div class="body"></div>');
    trail.prepend(button('goback lv1', '<i></i><span>All jobs</span>', () => this.back()));
    if (job === 'fight') { this.foes(body, s); return [trail, body]; }
    const all: Part[] = treeOpen(s, job) ? ['where', 'kept', 'tree'] : ['where', 'kept']; if (!all.includes(this.part)) this.part = 'where';
    const tabs = make(`<div class="parts" role="tablist" style="grid-template-columns: repeat(${all.length}, minmax(0, 1fr))"></div>`), [n, of] = gathered(s, job), left = spare(s, job);
    all.forEach((p, i) => {
      const note = p === 'kept' ? `${n} of ${of}` : p === 'tree' ? (left ? `<em>${count(left, 'mark')}</em>` : `${jobMarks(s, job)} of 10`) : this.brief(s, job);
      const b = button('', `<b>${PARTS[job][i]}</b><small>${note}</small>`, () => { this.part = p; this.fresh = -1; this.seen = null; this.h.redraw('top'); });
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(this.part === p)); tabs.append(b);
    });
    if (this.part === 'kept') this.shelf(body, s, job); else if (this.part === 'tree') this.tree(body, s, job); else if (job === 'cook') this.pot(body, s); else if (job === 'tinker') this.bench(body, s); else this.places(body, s, job);
    return [trail, tabs, body];
  }
  private brief(s: State, job: WorkId) { return job === 'cook' ? `${s.grub ?? 0} grub` : job === 'tinker' ? `${s.scrap ?? 0} scrap` : count(SPOT_IDS.filter((k) => SPOTS[k].job === job && spotOpen(s, k)).length, 'place'); }

  // ---- where
  private places(body: HTMLElement, s: State, job: 'forage' | 'dig') {
    const here = spotOf(s, job), at = jobOf(s) === job, haul = job === 'dig' ? 'load' : 'haul';
    body.append(make(`<p class="note">${job === 'dig' ? `Every place gives scrap. He has ${s.scrap ?? 0}.` : `Every place gives grub. He has ${s.grub ?? 0}.`} What else turns up depends on where he is.</p>`));
    for (const id of SPOT_IDS.filter((k) => SPOTS[k].job === job)) {
      const p = SPOTS[id], open = spotOpen(s, id), on = at && here === id, f = p.find!, next = nextKept(s, id);
      const e = make(`<section class="card place${on ? ' on' : ''}${open ? '' : ' shut-off'}">${shot(id)}<div><b>${p.name}</b><i>${p.doing}</i>${open ? `<span>${find(f)}${FINDS[f].name} in ${count(nextFind(s, id), haul)}</span><span>${next ? `Something new in ${count(next, haul)}` : `Collection finished: 1 more ${job === 'dig' ? 'scrap' : 'grub'} a ${haul}`}</span>` : `<span>Beat ${low(FOES[p.after!].name)} to open it</span>`}</div></section>`);
      const b = button('do', on ? 'Here' : open ? 'Go' : 'Shut', () => this.h.go(id), on || !open); b.setAttribute('aria-label', on ? `Working at ${p.name} now` : `Go to ${p.name}`); e.append(b); body.append(e);
    }
  }
  /** Everywhere he can fight, for the Places page. */
  roads(body: HTMLElement, s: State) {
    const fighting = jobOf(s) === 'fight';
    body.append(make('<p class="note">Foes are as tough everywhere as in his deepest room, and pay as well. Only pushing on clears rooms.</p>'));
    [regionAt(s.mile), ...clearedOf(s)].forEach((r, i) => {
      const id = i ? r.id : null, on = fighting && (s.place ?? null) === id, lesson = SKILL_IDS.filter((k) => { const f = SKILLS[k].from; return f && r.foes.includes(f) && !FROM_SACK.some((x) => x === k) && !unlocked(s, k); });
      const e = make(`<section class="card road${on ? ' on' : ''}"><div><b>${id ? r.name : 'Push on'}</b><i>${id ? 'Cleared' : placeName(s.mile)}</i><span>${PERKS[r.perk].text}</span>${lesson.map((k) => `<span>Still to learn: ${SKILLS[k].name}, from ${low(FOES[SKILLS[k].from!].name)}</span>`).join('')}</div></section>`);
      const b = button('do', on ? 'Here' : 'Go', () => this.h.fight(id), on); b.setAttribute('aria-label', on ? 'Fighting here now' : `Go to ${id ? r.name : placeName(s.mile)}`); e.append(b); body.append(e);
    });
  }
  /** What something takes, with what is missing in red. */
  private takes(s: State, m: Make) {
    const p = priceOf(s, m), bit = (have: number, n: number, what: string) => (have < n ? `<u>${have} of ${n}</u> ${what}` : `${n} ${what}`);
    return [...needsOf(s, m).map(([k, n]) => bit(findsOf(s, k), n, n === 1 ? FINDS[k].name : plural(k))), ...(p.grub ? [bit(s.grub ?? 0, p.grub, 'grub')] : []), ...(p.scrap ? [bit(s.scrap ?? 0, p.scrap, 'scrap')] : [])].join(', ');
  }
  private later(s: State, m: Make) { const k = needsOf(s, m).find(([f]) => !spotOpen(s, FINDS[f].from))![0]; return `Beat ${low(FOES[SPOTS[FINDS[k].from].after!].name)} first, for the ${FINDS[k].name}`; }
  /** One thing that can be made: what it does, what it takes, and the one button that gets it done. */
  private thing(s: State, m: Make, pic: string, text: string, done?: { note: string; word: string; f?: () => void; on: boolean }) {
    const busy = !!s.making && s.making.what === m.what && s.making.id === m.id, open = canGet(s, m) || canMake(s, m), can = canMake(s, m);
    const note = busy ? `${Math.floor(s.making!.done)} of ${s.making!.paid.blows} ${m.what === 'supper' ? 'stirs' : 'blows'}` : done?.note ?? (open ? this.takes(s, m) : this.later(s, m));
    const word = busy ? 'Busy' : done ? done.word : !open ? 'Later' : can ? (m.what === 'supper' ? 'Cook' : m.what === 'mend' ? 'Mend' : 'Make') : 'Get it';
    const e = make(`<section class="card made${busy || done?.on ? ' on' : ''}${open || done ? '' : ' shut-off'}" data-for="${m.id}"><span class="pic">${pic}</span><div><b>${nameOf(m)}</b><p>${text}</p><span class="takes">${note}</span></div></section>`);
    const b = button('do', word, () => (busy ? this.h.want(m) : done?.f ? done.f() : this.h.want(m)), busy ? jobOf(s) === benchFor(m) : done ? !done.f : !open); if (busy && !b.disabled) b.textContent = 'Go on'; b.setAttribute('aria-label', `${b.textContent}: ${nameOf(m)}`); e.append(b); return e;
  }
  private pot(body: HTMLElement, s: State) {
    const eat = s.suppers ?? [];
    body.append(make(`<div class="lead">${shot('bell')}<p><b>${eat.length ? eat.map((m) => SUPPERS[m.id].name).join(' and ') : 'Nothing in him yet'}</b>${eat.length ? `${lasting(eat.map((m) => m.bosses))}.` : 'A supper lasts until he next beats a boss.'} ${rule(s, 'seconds') ? 'Room for two at once.' : 'One at a time.'}</p></div>`));
    for (const id of SUPPER_IDS) { const left = eat.some((x) => x.id === id), m: Make = { what: 'supper', id }, e = this.thing(s, m, dish(id), SUPPERS[id].text); if (left) e.querySelector('b')!.append(make(`<em>Eaten</em>`)); body.append(e); }
  }
  /** What is waiting to be mended, and then the three racks. However many weapons he finds, this page stays this long. */
  private bench(body: HTMLElement, s: State) {
    const todo = brokenOf(s);
    body.append(make(`<div class="lead">${shot('den')}<p><b>Weapons only</b>A weapon comes home broken. He can hold it, but it does nothing special until he mends it. Nothing else he wears or carries needs the bench.</p></div>`));
    body.append(make(`<h3>Repairs<span>${todo.length ? `${todo.length} waiting` : 'None waiting'}</span></h3>`));
    if (!todo.length) body.append(make('<p class="note">Everything he has found works. The next weapon he brings home will be here.</p>'));
    for (const w of todo) { const e = this.thing(s, { what: 'mend', id: w }, piece(w), gives(w)); if (handOf(s) === w) e.querySelector('b')!.append(make('<em>In his hand</em>')); body.append(e); }
    body.append(make('<h3>Racks<span>Upgrades for good</span></h3>'), make('<p class="note">An upgrade on a rack works on every weapon of that sort, now and later.</p>'));
    // three racks side by side, the one for what he is holding laid open unless another was asked for
    const held = ITEMS[handOf(s)].grip!, g = this.rack ?? held, on = rackOf(s, g), room = rackRoom(s), open = rackOpen(s, g);
    const row = dividers(GRIP_IDS.map((k) => ({ name: GRIPS[k], note: rackOpen(s, k) ? `${rackOf(s, k).length} of ${room} fitted` : 'Shut', ready: rackOpen(s, k) && altersFor(k).some((id) => !crafted(s, id) && canMake(s, { what: 'alter', id })), on: k === g, go: () => { this.rack = k; this.h.redraw(); } })));
    body.append(row, make(`<p class="note">${!open ? 'Opens with the first thing he finds to wear on his fists. What it will hold:' : `${on.length} of ${room} fitted. ${g === held ? 'At work now, with what is in his hand.' : 'Waiting until he holds one.'} Once made, an upgrade is his for good, and changing them over is free.${on.length >= room ? ' The rack is full, so the next one takes the place of the oldest.' : ''}`}</p>`));
    const sort = (id: AlterId) => (on.includes(id) ? 0 : crafted(s, id) ? 1 : 2);
    for (const id of altersFor(g).sort((a, b) => sort(a) - sort(b))) {
      if (!open) { body.append(make(`<section class="card arm shut-off"><span class="pic">${find(ALTERS[id].find)}</span><div><b>${ALTERS[id].name}</b><span>${ALTERS[id].text}</span></div></section>`)); continue; }
      const have = crafted(s, id), is = on.includes(id);
      body.append(this.thing(s, { what: 'alter', id }, find(ALTERS[id].find), ALTERS[id].text, have ? { note: is ? 'Fitted' : 'Made. Not fitted', word: is ? 'Take off' : 'Fit', on: is, f: () => this.h.fit(id) } : undefined));
    }
  }

  // ---- what there is to collect
  private tile(id: string, pic: string, name: string, note: string, has: boolean, f?: () => void) { const b = button(`tile${has ? ' has' : ''}`, `<span class="pic">${pic}</span><b>${name}</b><small>${note}</small>`, f ?? (() => { this.seen = this.seen === id ? null : id; this.h.redraw(); }), !has && !f); b.setAttribute('aria-pressed', String(this.seen === id)); return b; }
  private shelf(body: HTMLElement, s: State, job: WorkId) {
    if (job === 'cook') {
      body.append(make('<p class="note">Every supper he has cooked at least once.</p>')); const g = make('<div class="tiles three"></div>');
      for (const id of SUPPER_IDS) { const n = s.cooked?.[id] ?? 0; g.append(this.tile(id, dish(id), SUPPERS[id].name, n ? `Cooked ${count(n, 'time')}` : 'Not yet', !!n)); } body.append(g);
    } else if (job === 'tinker') {
      body.append(make('<p class="note">Every weapon he has found. Tap one to see what it does.</p>'));
      for (const g of GRIP_IDS) {
        const all = ITEM_IDS.filter((w) => ITEMS[w].grip === g); if (!all.length) continue; const own = all.filter((w) => ownedOf(s).includes(w)), t = make('<div class="tiles three"></div>');
        body.append(make(`<h3>${GRIPS[g]}<span>${own.length} of ${all.length}</span></h3>`));
        for (const w of [...own, ...all.filter((k) => !own.includes(k))]) { const W = ITEMS[w], has = own.includes(w), bad = isBroken(s, w); t.append(this.tile(w, piece(w), has ? W.name : 'Unknown', !has ? (W.foe ? `Beat ${low(FOES[W.foe].name)}` : W.job ? `${JOBS[W.job].name}: ${WEAPONS[w as WeaponId].hauls} hauls` : W.price ? 'Sold in Gloomreach' : low(REGIONS.find((r) => r.id === W.land)?.name ?? '')) : bad ? 'Broken' : w === handOf(s) ? 'In his hand' : 'Mended', has)); } body.append(t);
        const w = own.find((k) => k === this.seen); if (w) { const bad = isBroken(s, w), e = make(`<div class="about">${piece(w)}<p><b>${ITEMS[w].name}</b>${gives(w)} ${bad ? 'Broken, so not yet.' : `${fitted(s, w)}.`}</p></div>`); e.append(button('do', bad ? 'Mend' : 'Rack', () => { this.open('tinker', 'where', bad ? null : g); this.h.redraw('top'); })); body.append(e); }
      }
    } else for (const id of SPOT_IDS.filter((k) => SPOTS[k].job === job)) {
      const open = spotOpen(s, id), haul = job === 'dig' ? 'load' : 'haul', f = SPOTS[id].find!, met = metFind(s, f), g = make('<div class="tiles four"></div>'), done = setDone(s, id), next = nextKept(s, id), set = SETS[id]!, first = set.findIndex((_, i) => !hasKept(s, id, i));
      body.append(make(`<h3 class="${open ? '' : 'far'}">${SPOTS[id].name}<span>${ownedAt(s, id)} of 4</span></h3>`));
      g.append(this.tile(f, find(f), met ? FINDS[f].name : 'Rare', met ? `${findsOf(s, f)} in the sack` : open ? `In ${count(nextFind(s, id), haul)}` : 'Later', met));
      set.forEach((k, i) => { const has = hasKept(s, id, i); g.append(this.tile(k, find(k), has ? KEEPS[k].name : 'Unknown', has ? 'His' : open && i === first ? `In ${count(next, haul)}` : 'Later', has)); }); body.append(g);
      const last = this.seen && (this.seen === f || (set as string[]).includes(this.seen)) ? this.seen : null; if (last) body.append(this.about(s, last, id));
      body.append(make(`<p class="prize${done ? ' has' : ''}">${done ? 'All four found:' : open ? 'Find all four:' : `Beat ${low(FOES[SPOTS[id].after!].name)} to look here. All four:`} every ${haul} here brings 1 more ${job === 'dig' ? 'scrap' : 'grub'}.${open && !done ? ` ${count(Math.floor(hauledAt(s, id)), haul)} so far.` : ''}</p>`));
    }
    if (job === 'cook' && this.seen) body.append(make(`<div class="about">${dish(this.seen as SupperId)}<p><b>${SUPPERS[this.seen as SupperId].name}</b>${SUPPERS[this.seen as SupperId].text} <q>${SUPPERS[this.seen as SupperId].quip}</q></p></div>`));
  }
  /** What he has to say about one of them, and what it is good for if it is good for anything. */
  private about(s: State, id: string, at: SpotId) {
    const f = FINDS[id as FindId]; if (!f) { const k = KEEPS[id as KeepId]; return make(`<div class="about">${find(id as KeepId)}<p><b>${k.name}</b><q>${k.quip}</q></p></div>`); }
    const pot = SPOTS[at].job === 'forage', uses = pot ? SUPPER_IDS.filter((k) => SUPPERS[k].needs.includes(id as FindId)).map((k) => SUPPERS[k].name) : [...brokenOf(s).filter((w) => MENDS[w]?.finds[id as FindId]).map((w) => `mending the ${ITEMS[w].name}`), ...ALTER_IDS.filter((k) => ALTERS[k].find === id && !crafted(s, k) && rackOpen(s, ALTERS[k].grip)).slice(0, 3).map((k) => ALTERS[k].name)];
    const e = make(`<div class="about">${find(id as FindId)}<p><b>${f.name}</b><q>${f.quip}</q>${uses.length ? ` For ${uses.join(', ')}.` : ''}</p></div>`); e.append(button('do', pot ? 'Cook' : 'Repair', () => { this.open(pot ? 'cook' : 'tinker'); this.h.redraw('top'); })); return e;
  }
  private foes(body: HTMLElement, s: State) {
    const met = new Set<FoeId>(), all = foes(); body.append(make(`<p class="note">Everything he has beaten, ${all.filter((f) => s.beaten?.[f]).length} of ${all.length}. Some of them teach him something.</p>`));
    for (const r of REGIONS) {
      const all = ([...r.foes, r.boss] as FoeId[]).filter((f) => !met.has(f)); all.forEach((f) => met.add(f)); if (!all.length) continue;
      body.append(make(`<h3>${r.name}<span>${all.filter((f) => s.beaten?.[f]).length} of ${all.length}</span></h3>`)); const g = make('<div class="tiles two foes"></div>');
      for (const f of all) { const n = s.beaten?.[f] ?? 0, k = SKILL_IDS.find((x) => SKILLS[x].from === f), knows = !!k && unlocked(s, k); g.append(make(`<div class="tile${n ? ' has' : ''}">${k && n ? disc(k, knows ? 'on' : 'cool') : disc(f === r.boss ? 'boss' : 'fight', n ? 'on' : 'cool')}<b>${n ? FOES[f].name : 'Not met'}</b><small>${!n ? (f === r.boss ? 'A boss' : 'Somewhere here') : k ? (knows ? `Taught him ${SKILLS[k].name}` : `${SKILLS[k].name}: ${n} of ${SKILLS[k].wins ?? 1}`) : `Beaten ${count(n, 'time')}`}</small></div>`)); } body.append(g);
    }
  }

  // ---- what the job has taught him
  private tree(body: HTMLElement, s: State, job: WorkId) {
    const R = ROOTS[job], left = spare(s, job), n = jobMarks(s, job), sides = (['trunk', 'hand', 'idle'] as const), name = (k: Knot['side']) => (k === 'trunk' ? 'Basics' : R[k]), line = lineOf(job, this.side), at = alongOf(s, job, this.side), open = lineOpen(s, job, this.side);
    const top = make(`<div class="purseline"><p><b class="pts">${left}</b>${left === 1 ? 'mark' : 'marks'} to spend<small>${n < 10 ? `${JOBS[job].name} earns the next at ${MARKS[n]} ${job === 'cook' ? 'stirs' : job === 'tinker' ? 'blows' : job === 'dig' ? 'loads' : 'hauls'}. ${s.worked?.[job] ?? 0} so far.` : 'All ten earned.'}</small></p></div>`);
    if (n > left) top.append(button('aimed', 'Take all back', () => this.h.act(uproot(s, job)), s.bossRun)); body.append(top);
    body.append(dividers(sides.map((k) => ({ name: name(k), note: `${alongOf(s, job, k)} of ${lineOf(job, k).length}`, ready: left > 0 && lineOpen(s, job, k) && alongOf(s, job, k) < lineOf(job, k).length, on: k === this.side, go: () => { this.side = k; this.fresh = -1; this.h.redraw(); } }))));
    body.append(make(`<p class="note">${this.side === 'trunk' ? 'These come first. After them he can go either way, and ten marks reach the end of one.' : `This side ${R.hint[this.side === 'hand' ? 0 : 1]}.${open ? '' : ' It opens when all the Basics are his.'}`}</p>`));
    line.forEach(({ knot: k, step, text }, i) => {
      const his = i < at, next = i === at && open, last = step === k.steps.length - 1, title = last ? k.rule : step ? `${k.name} ${step + 1}` : k.name, before = i ? line[i - 1] : null, why = his ? 'He has it' : next ? 'Next' : i ? `After ${before!.step === before!.knot.steps.length - 1 ? before!.knot.rule : before!.step ? `${before!.knot.name} ${before!.step + 1}` : before!.knot.name}` : 'After the Basics';
      const e = make(`<article class="mc ${his ? 'his' : next ? 'next' : 'no'}${this.fresh === i ? ' landed' : ''}">${disc(ICO[k.id], his ? 'on' : 'cool')}<div><b>${title}</b><small class="st">${last && !k.price ? 'Rule. ' : k.price ? 'End of the line. ' : ''}${why}</small><p>${text}</p>${k.price ? `<p class="cost">But: ${k.price}</p>` : ''}</div></article>`);
      if (next) { const b = button(`unlock${left ? '' : ' poor'}`, left ? 'Learn<small>1 mark</small>' : 'Locked<small>Needs 1 mark</small>', () => { this.fresh = i; this.h.act(learn(s, job, this.side)); }, !left); b.setAttribute('aria-label', `${left ? 'Learn' : 'Needs 1 mark'}: ${title}`); e.append(b); }
      else if (his && i === at - 1 && canUnlearn(s, job, this.side)) e.append(button('give', 'Give back', () => { this.fresh = -1; this.h.act(unlearn(s, job, this.side)); }));
      body.append(e);
    });
  }
  /** Things that can only be put up once the page is in place. */
  after() { if (this.fresh >= 0) requestAnimationFrame(() => this.to('.mc.next')); if (this.toRack) { this.toRack = false; requestAnimationFrame(() => this.to('.dividers', true)); } if (this.seen) requestAnimationFrame(() => this.to('.about')); }
  /** Scrolls the page and nothing round it, which the browser's own way would shift too. */
  private to(what: string, top = false) { const b = this.h.sheet.querySelector<HTMLElement>('.body'), e = b?.querySelector<HTMLElement>(what); if (!b || !e) return; const y = e.getBoundingClientRect(), r = b.getBoundingClientRect(), foot = r.bottom - 100; if (top) b.scrollTop += y.top - r.top - 6; else if (y.bottom > foot) b.scrollTop += y.bottom - foot; }
}
/** How long what he has eaten will last. */
export const lasting = (n: number[]) => { const most = Math.max(...n); return most > 1 ? `Lasts until he has beaten ${most} more bosses` : 'Lasts until he beats a boss'; };
/** What the Jobs list says a job is up to. */
export const standing = (s: State, job: WorkId) => {
  if (job === 'forage' || job === 'dig') { const id = spotOf(s, job); return `${SPOTS[id].name}. ${FINDS[SPOTS[id].find!].name} in ${count(nextFind(s, id), job === 'dig' ? 'load' : 'haul')}`; }
  const m = s.making; if (m && benchFor(m) === job) return `${nameOf(m)}, ${Math.floor(m.done)} of ${m.paid.blows} done`;
  if (job === 'cook') return s.suppers?.length ? `${s.suppers.map((x) => SUPPERS[x.id].name).join(' and ')}, ${lasting(s.suppers.map((x) => x.bosses)).replace('Lasts ', '')}` : 'Nothing in him yet';
  const n = brokenOf(s).length; return n ? `${count(n, 'weapon')} to mend` : fitted(s, handOf(s));
};
