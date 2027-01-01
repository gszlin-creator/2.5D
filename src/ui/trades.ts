import { act, but, flag, folders, front, head, make, note, parts, strip } from './book/book';
import { type Glyph, disc, find, piece, shot } from './kit';
import { FROM_SACK, ITEMS, type ItemId } from '../sim/hoard';
import { KEEPSAKES, TAKEN_APART, keepsakeOf } from '../sim/keepsakes';
import { FOES, type FoeId, GRIPS, type Grip, JOBS, MARKS, PERKS, REGIONS, type RegionId, SKILLS, SKILL_IDS, type WorkId, placeName, regionAt } from '../sim/data';
import { type State, isBroken, nameOf, rackOf, rackOpen, rackRoom, benchFor, canGet, canMake, clearedOf, crafted, findsOf, handOf, hasKept, hauledAt, alongOf, canUnlearn, jobMarks, jobOf, learn, lineOf, lineOpen, unlearn, metFind, nextFind, nextKept, ownedOf, priceOf, rule, setDone, spare, treeOpen, spotOf, spotOpen, unlocked, uproot } from '../sim/engine';
import { ALTERS, ALTER_IDS, type AlterId, FINDS, type FindId, GRIP_IDS, KEEPS, type KeepId, type Knot, type KnotId, MENDS, type Make, ROOTS, SETS, SPOTS, SPOT_IDS, type SpotId, SUPPERS, SUPPER_IDS, type SupperId, altersFor } from '../sim/work';

/* What "Go" opens. Every job has the same page: where to do it, what there is to collect and, once he has done enough of it, its
   tricks, always in that order and always in sight, and nothing lies deeper than that. Where he fights, and what, is under Places. Holds no rules. */
export interface Hands { get(): State; act(ok: boolean): void; redraw(way?: 'dive' | 'rise' | 'top'): void; /** Off to a place of work, or to a fight, behind the curtain. */ go(id: SpotId): void; fight(id: RegionId | null): void; want(m: Make): void; fit(id: AlterId): void; /** Where a weapon is kept. */ weapon(id: ItemId): void; sheet: HTMLElement }
/** Weapons waiting for the bench, and what one gives once it is mended. */
const brokenOf = (s: State) => ownedOf(s).filter((w) => isBroken(s, w)).reverse();
const gives = (w: ItemId) => `${ITEMS[w].rest ? 'Skill' : 'Effect'}: ${ITEMS[w].gives}. ${ITEMS[w].says}`;
export const mendedSay = (w: ItemId) => `${ITEMS[w].name}, mended. ${ITEMS[w].gives}: ${ITEMS[w].says}${KEEPSAKES[w] ? ` And inside it: ${KEEPSAKES[w].name}.` : ''}`;
/** One line on a weapon: its sort, and what its rack does for it. */
export const fitted = (s: State, w: ItemId) => { const g = ITEMS[w].grip!, on = rackOf(s, g); return isBroken(s, w) ? 'Broken. Mend it' : `${GRIPS[g]}, with ${on.length ? `${on.map((k) => ALTERS[k].name).join(' and ')} fitted` : 'nothing fitted'}`; };
export type Part = 'where' | 'kept' | 'tree';

const ICO: Record<KnotId, Glyph> = { patience: 'forage', wrists: 'fish', streak: 'frenzy', small: 'change', nose: 'bite', keepnet: 'sack', nights: 'lantern', elbow: 'dig', crack: 'pick', cart: 'junk', props: 'grave', gravel: 'sand', settled: 'snack', deeper: 'boss', taste: 'cook', stir: 'club', stock: 'skulls', same: 'reel', lunch: 'snack', seconds: 'coat', hot: 'kindle', fiddle: 'tinker', glow: 'kindle', offcuts: 'sock', two: 'rummage', measure: 'spade', start: 'gale', string: 'hook' };
const PARTS: Record<WorkId, [string, string, string]> = { forage: ['Where', 'Collection', 'Tricks'], dig: ['Where', 'Collection', 'Tricks'], cook: ['The pot', 'Collection', 'Tricks'], tinker: ['The bench', 'Collection', 'Tricks'] };
/** What he has to work with, for the strip. */
export const stock = (s: State, ...l: ('grub' | 'scrap')[]) => l.map((k) => ({ n: (s[k] ?? 0) < 1e4 ? s[k] ?? 0 : `${Math.floor((s[k] ?? 0) / 1000)}k`, word: k }));
const SAYS: Record<WorkId, string[]> = { forage: ['Every place gives grub. What else turns up depends on where he is.', 'One of everything. Two of the good ones.', 'Things his hands have learnt.'], dig: ['Every place gives scrap. What else turns up depends on where he is.', 'Dirt keeps the best things.', 'Things his back has learnt.'], cook: ['It is not burnt. It is finished.', 'Every supper he has cooked at least once.', 'Things his tongue has learnt.'], tinker: ['It was broken when I found it.', 'People leave things in their weapons. He takes them out.', 'Things his thumbs have learnt.'] };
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
  if (job === 'tinker') return [TAKEN_APART.filter((w) => keepsakeOf(s, w)).length, TAKEN_APART.length];
  const at = SPOT_IDS.filter((k) => SPOTS[k].job === job); return [at.reduce((n, k) => n + ownedAt(s, k), 0), at.length * 4];
};
const ownedAt = (s: State, id: SpotId) => +metFind(s, SPOTS[id].find!) + SETS[id]!.filter((_, i) => hasKept(s, id, i)).length;
/** How many kinds of foe he has beaten, and how many there are. */
export const foesMet = (s: State): [number, number] => { const all = foes(); return [all.filter((f) => s.beaten?.[f]).length, all.length]; };
const foes = () => [...new Set(REGIONS.flatMap((r) => [...r.foes, r.boss]))] as FoeId[];
const dish = (id: SupperId) => `<span class="dish n${SUPPERS[id].needs.length}">${SUPPERS[id].needs.map(find).join('')}</span>`;

export class Trades {
  job: WorkId | null = null; private part: Part = 'where'; private rack: Grip | null = null; private toRack = false; private was: WorkId | null = null; private side: Knot['side'] = 'trunk'; private fresh = -1; private seen: string | null = null; /** What the page is to open at, if not at the top. */ private aim: string | null = null;
  constructor(private h: Hands) {}
  /** 1 is the list of jobs. */
  get level() { return this.job ? 2 : 1; }
  open(job: WorkId | null, part: Part = 'where', rack: Grip | null = null, show: string | null = null) { this.job = job; this.part = part; this.rack = rack; if (job !== this.was) this.side = 'trunk'; this.was = job; this.toRack = !!rack && !show; this.fresh = -1; this.seen = part === 'kept' ? show : null; this.aim = part === 'kept' ? null : show; }
  back() { this.job = this.rack = null; this.fresh = -1; this.seen = null; this.h.redraw('rise'); }

  /** The whole sheet, below the first level. */
  page(s: State): HTMLElement[] {
    const job = this.job!, trail = strip({ level: 2, back: { to: 'All jobs', level: 1, go: () => this.back() }, title: JOBS[job].name, count: stock(s, job === 'forage' || job === 'cook' ? 'grub' : 'scrap') }), body = make('<div class="body"></div>');
    const all: Part[] = treeOpen(s, job) ? ['where', 'kept', 'tree'] : ['where', 'kept']; if (!all.includes(this.part)) this.part = 'where';
    const [n, of] = gathered(s, job), left = spare(s, job), noted = (p: Part) => p === 'kept' ? `${n} of ${of}` : p === 'tree' ? (left ? `<em>${count(left, 'mark')}</em>` : `${jobMarks(s, job)} of 10`) : this.brief(s, job);
    const tabs = parts(JOBS[job].name, all.map((p, i) => ({ name: PARTS[job][i], note: noted(p), on: this.part === p, go: () => { this.part = p; this.fresh = -1; this.seen = null; this.h.redraw('top'); } })), 2);
    body.append(front(JOBS[job].name, SAYS[job][all.indexOf(this.part)], job)); if (this.part === 'kept') this.shelf(body, s, job); else if (this.part === 'tree') this.tree(body, s, job); else if (job === 'cook') this.pot(body, s); else if (job === 'tinker') this.bench(body, s); else this.places(body, s, job);
    return [trail, tabs, body];
  }
  private brief(s: State, job: WorkId) { return job === 'cook' ? (s.suppers?.length ? 'Fed' : 'Nothing in him') : job === 'tinker' ? `${brokenOf(s).length} to mend` : count(SPOT_IDS.filter((k) => SPOTS[k].job === job && spotOpen(s, k)).length, 'place'); }

  // ---- where
  private places(body: HTMLElement, s: State, job: 'forage' | 'dig') {
    const here = spotOf(s, job), at = jobOf(s) === job, haul = job === 'dig' ? 'load' : 'haul';
    for (const id of SPOT_IDS.filter((k) => SPOTS[k].job === job)) {
      const p = SPOTS[id], open = spotOpen(s, id), on = at && here === id, f = p.find!, next = nextKept(s, id);
      const e = make(`<section class="bk-card card place${on ? ' on' : ''}${open ? '' : ' no'}" data-for="${id}">${shot(id)}<div><b>${p.name}</b><i>${p.doing}</i>${open ? `<span>${find(f)}${FINDS[f].name} in ${count(nextFind(s, id), haul)}</span><span>${next ? `Something new in ${count(next, haul)}` : `Collection finished: 1 more ${job === 'dig' ? 'scrap' : 'grub'} a ${haul}`}</span>` : `<span>Beat ${low(FOES[p.after!].name)} to open it</span>`}</div></section>`);
      e.append(flag(on ? 'Here' : open ? 'Go' : 'Shut', () => this.h.go(id), { here: on, off: !open, label: on ? `Working at ${p.name} now` : `Go to ${p.name}` })); body.append(e);
    }
  }
  /** Everywhere he can fight, for the Places page. */
  roads(body: HTMLElement, s: State) {
    const fighting = jobOf(s) === 'fight';
    body.append(note('A place he has cleared stays beaten: the foes are weaker there and pay less. Only pushing on clears rooms.'));
    [regionAt(s.mile), ...clearedOf(s)].forEach((r, i) => {
      const id = i ? r.id : null, on = fighting && (s.place ?? null) === id, lesson = SKILL_IDS.filter((k) => { const f = SKILLS[k].from; return f && r.foes.includes(f) && !FROM_SACK.some((x) => x === k) && !unlocked(s, k); });
      const e = make(`<section class="bk-card card road${on ? ' on' : ''}" data-for="${id ?? 'on'}"><div><b>${id ? r.name : 'Push on'}</b><i>${id ? 'Cleared' : placeName(s.mile)}</i><span>${PERKS[r.perk].text}</span>${lesson.map((k) => `<span>Still to learn: ${SKILLS[k].name}, from ${low(FOES[SKILLS[k].from!].name)}</span>`).join('')}</div></section>`);
      e.append(flag(on ? 'Here' : 'Go', () => this.h.fight(id), { here: on, label: on ? 'Fighting here now' : `Go to ${id ? r.name : placeName(s.mile)}` })); body.append(e);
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
    const e = make(`<section class="bk-card card made${busy || done?.on ? ' his on' : open || done ? '' : ' no'}" data-for="${m.id}"><span class="pic">${pic}</span><div><b>${nameOf(m)}</b><p>${text}</p><span class="takes">${note}</span></div></section>`);
    const off = busy ? jobOf(s) === benchFor(m) : done ? !done.f : !open, say = busy && !off ? 'Go on' : word;
    e.append(act(done || busy ? 'line' : can ? 'gold' : 'plain', say, () => (busy ? this.h.want(m) : done?.f ? done.f() : this.h.want(m)), { off, label: `${say}: ${nameOf(m)}` })); return e;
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
    body.append(head('Repairs', todo.length ? `${todo.length} waiting` : 'None waiting'));
    if (!todo.length) body.append(note('Everything he has found works. The next weapon he brings home will be here.'));
    for (const w of todo) { const e = this.thing(s, { what: 'mend', id: w }, piece(w), gives(w)); if (handOf(s) === w) e.querySelector('b')!.append(make('<em>In his hand</em>')); body.append(e); }
    body.append(head('Racks', 'Upgrades for good'), note('An upgrade on a rack works on every weapon of that sort, now and later.'));
    // three racks side by side, the one for what he is holding laid open unless another was asked for
    const held = ITEMS[handOf(s)].grip!, g = this.rack ?? held, on = rackOf(s, g), room = rackRoom(s), open = rackOpen(s, g);
    const row = folders('Racks', GRIP_IDS.map((k) => ({ name: GRIPS[k], note: rackOpen(s, k) ? `${rackOf(s, k).length} of ${room} fitted` : 'Shut', ready: rackOpen(s, k) && altersFor(k).some((id) => !crafted(s, id) && canMake(s, { what: 'alter', id })), on: k === g, go: () => { this.rack = k; this.h.redraw(); } })));
    body.append(row, note(`${!open ? 'Opens with the first thing he finds to wear on his fists. What it will hold:' : `${on.length} of ${room} fitted. ${g === held ? 'At work now, with what is in his hand.' : 'Waiting until he holds one.'} Once made, an upgrade is his for good, and changing them over is free.${on.length >= room ? ' The rack is full, so the next one takes the place of the oldest.' : ''}`}`));
    const sort = (id: AlterId) => (on.includes(id) ? 0 : crafted(s, id) ? 1 : 2);
    for (const id of altersFor(g).sort((a, b) => sort(a) - sort(b))) {
      if (!open) { body.append(make(`<section class="bk-card card arm no"><span class="pic">${find(ALTERS[id].find)}</span><div><b>${ALTERS[id].name}</b><span>${ALTERS[id].text}</span></div></section>`)); continue; }
      const have = crafted(s, id), is = on.includes(id);
      body.append(this.thing(s, { what: 'alter', id }, find(ALTERS[id].find), ALTERS[id].text, have ? { note: is ? 'Fitted' : 'Made. Not fitted', word: is ? 'Take off' : 'Fit', on: is, f: () => this.h.fit(id) } : undefined));
    }
  }

  // ---- what there is to collect
  private tile(id: string, pic: string, name: string, note: string, has: boolean, f?: () => void) { const b = but(`bk-tile tile${has ? ' has' : ''}`, `<span class="pic">${pic}</span><b>${name}</b><small>${note}</small>`, f ?? (() => { this.seen = this.seen === id ? null : id; this.h.redraw(); }), this.seen === id); b.disabled = !has && !f; return b; }
  private shelf(body: HTMLElement, s: State, job: WorkId) {
    if (job === 'cook') {
      const g = make('<div class="tiles three"></div>');
      for (const id of SUPPER_IDS) { const n = s.cooked?.[id] ?? 0; g.append(this.tile(id, dish(id), SUPPERS[id].name, n ? `Cooked ${count(n, 'time')}` : 'Not yet', !!n)); } body.append(g);
    } else if (job === 'tinker') {
      // what was inside each weapon that came home broken. The weapons themselves are in the Sack
      const t = make('<div class="tiles three"></div>'), got = TAKEN_APART.filter((w) => keepsakeOf(s, w)), waiting = TAKEN_APART.filter((w) => isBroken(s, w));
      for (const w of got) { const k = KEEPSAKES[w]!; t.append(this.tile(w, find(k.id), k.name, ITEMS[w].name, true)); }
      for (const w of waiting) t.append(this.tile(w, piece(w), 'Something inside', `Mend the ${ITEMS[w].name}`, false, () => { this.open('tinker', 'where', null, w); this.h.redraw('top'); }));
      for (const w of TAKEN_APART) if (!got.includes(w) && !waiting.includes(w)) t.append(this.tile(w, piece(w), 'Unknown', 'In a weapon he has not found', false)); body.append(t);
      const w = got.find((k) => k === this.seen), k = w && KEEPSAKES[w];
      if (k) { const e = make(`<div class="bk-card his about">${find(k.id)}<p><b>${k.name}</b>${k.owner} <q>${k.quip}</q></p></div>`); e.append(act('line', 'Weapon', () => this.h.weapon(w), { label: `See the ${ITEMS[w].name} in the Sack` })); body.append(e); }
      body.append(make('<p class="prize">Every weapon that comes home broken has something inside it. Mending it gets it out.</p>'));
    } else for (const id of SPOT_IDS.filter((k) => SPOTS[k].job === job)) {
      const open = spotOpen(s, id), haul = job === 'dig' ? 'load' : 'haul', f = SPOTS[id].find!, met = metFind(s, f), g = make('<div class="tiles four"></div>'), done = setDone(s, id), next = nextKept(s, id), set = SETS[id]!, first = set.findIndex((_, i) => !hasKept(s, id, i));
      body.append(head(SPOTS[id].name, `${ownedAt(s, id)} of 4`));
      g.append(this.tile(f, find(f), met ? FINDS[f].name : 'Rare', met ? `${findsOf(s, f)} in the sack` : open ? `In ${count(nextFind(s, id), haul)}` : 'Later', met));
      set.forEach((k, i) => { const has = hasKept(s, id, i); g.append(this.tile(k, find(k), has ? KEEPS[k].name : 'Unknown', has ? 'His' : open && i === first ? `In ${count(next, haul)}` : 'Later', has)); }); body.append(g);
      const last = this.seen && (this.seen === f || (set as string[]).includes(this.seen)) ? this.seen : null; if (last) body.append(this.about(s, last, id));
      body.append(make(`<p class="prize${done ? ' has' : ''}">${done ? 'All four found:' : open ? 'Find all four:' : `Beat ${low(FOES[SPOTS[id].after!].name)} to look here. All four:`} every ${haul} here brings 1 more ${job === 'dig' ? 'scrap' : 'grub'}.${open && !done ? ` ${count(Math.floor(hauledAt(s, id)), haul)} so far.` : ''}</p>`));
    }
    if (job === 'cook' && this.seen) body.append(make(`<div class="bk-card his about">${dish(this.seen as SupperId)}<p><b>${SUPPERS[this.seen as SupperId].name}</b>${SUPPERS[this.seen as SupperId].text} <q>${SUPPERS[this.seen as SupperId].quip}</q></p></div>`));
  }
  /** What he has to say about one of them, and what it is good for if it is good for anything. */
  private about(s: State, id: string, at: SpotId) {
    const f = FINDS[id as FindId]; if (!f) { const k = KEEPS[id as KeepId]; return make(`<div class="bk-card his about">${find(id as KeepId)}<p><b>${k.name}</b><q>${k.quip}</q></p></div>`); }
    const pot = SPOTS[at].job === 'forage', uses = pot ? SUPPER_IDS.filter((k) => SUPPERS[k].needs.includes(id as FindId)).map((k) => SUPPERS[k].name) : [...brokenOf(s).filter((w) => MENDS[w]?.finds[id as FindId]).map((w) => `mending the ${ITEMS[w].name}`), ...ALTER_IDS.filter((k) => ALTERS[k].find === id && !crafted(s, k) && rackOpen(s, ALTERS[k].grip)).slice(0, 3).map((k) => ALTERS[k].name)];
    const e = make(`<div class="bk-card his about">${find(id as FindId)}<p><b>${f.name}</b><q>${f.quip}</q>${uses.length ? ` For ${uses.join(', ')}.` : ''}</p></div>`); e.append(act('line', pot ? 'Cook' : 'Repair', () => { this.open(pot ? 'cook' : 'tinker'); this.h.redraw('top'); })); return e;
  }
  /** Everything he has fought, for the Places page, filed by where it lives. */
  foes(body: HTMLElement, s: State) {
    const met = new Set<FoeId>();
    for (const r of REGIONS) {
      const all = ([...r.foes, r.boss] as FoeId[]).filter((f) => !met.has(f)); all.forEach((f) => met.add(f)); if (!all.length) continue;
      body.append(head(r.name, `${all.filter((f) => s.beaten?.[f]).length} of ${all.length}`)); const g = make('<div class="tiles two foes"></div>');
      for (const f of all) { const n = s.beaten?.[f] ?? 0, k = SKILL_IDS.find((x) => SKILLS[x].from === f), knows = !!k && unlocked(s, k); g.append(make(`<div class="bk-tile tile${n ? ' has' : ''}" data-for="${f}">${k && n ? disc(k, knows ? 'on' : 'cool') : disc(f === r.boss ? 'boss' : 'fight', n ? 'on' : 'cool')}<b>${n ? FOES[f].name : 'Not met'}</b><small>${!n ? (f === r.boss ? 'A boss' : 'Somewhere here') : k ? (knows ? `Taught him ${SKILLS[k].name}` : `${SKILLS[k].name}: ${n} of ${SKILLS[k].wins ?? 1}`) : `Beaten ${count(n, 'time')}`}</small></div>`)); } body.append(g);
    }
  }

  // ---- what the job has taught him
  private tree(body: HTMLElement, s: State, job: WorkId) {
    const R = ROOTS[job], left = spare(s, job), n = jobMarks(s, job), sides = (['trunk', 'hand', 'idle'] as const), name = (k: Knot['side']) => (k === 'trunk' ? 'Basics' : R[k]), line = lineOf(job, this.side), at = alongOf(s, job, this.side), open = lineOpen(s, job, this.side);
    const top = make(`<div class="purseline"><p><b>${left}</b>${left === 1 ? 'mark' : 'marks'} to spend<small>${n < 10 ? `${JOBS[job].name} earns the next at ${MARKS[n]} ${job === 'cook' ? 'stirs' : job === 'tinker' ? 'blows' : job === 'dig' ? 'loads' : 'hauls'}. ${s.worked?.[job] ?? 0} so far.` : 'All ten earned.'}</small></p></div>`);
    if (n > left) top.append(act('plain', 'Take all back', () => this.h.act(uproot(s, job)), { off: s.bossRun })); body.append(top);
    body.append(folders('Sides', sides.map((k) => ({ name: name(k), note: `${alongOf(s, job, k)} of ${lineOf(job, k).length}`, ready: left > 0 && lineOpen(s, job, k) && alongOf(s, job, k) < lineOf(job, k).length, on: k === this.side, go: () => { this.side = k; this.fresh = -1; this.h.redraw(); } }))));
    body.append(note(`${this.side === 'trunk' ? 'These come first. After them he can go either way, and ten marks reach the end of one.' : `This side ${R.hint[this.side === 'hand' ? 0 : 1]}.${open ? '' : ' It opens when all the Basics are his.'}`}`));
    line.forEach(({ knot: k, step, text }, i) => {
      const his = i < at, next = i === at && open, last = step === k.steps.length - 1, title = last ? k.rule : step ? `${k.name} ${step + 1}` : k.name, before = i ? line[i - 1] : null, why = his ? 'He has it' : next ? 'Next' : i ? `After ${before!.step === before!.knot.steps.length - 1 ? before!.knot.rule : before!.step ? `${before!.knot.name} ${before!.step + 1}` : before!.knot.name}` : 'After the Basics';
      const e = make(`<article class="bk-card mc ${his ? 'his' : next ? 'next' : 'no'}${this.fresh === i ? ' bk-landed' : ''}">${disc(ICO[k.id], his ? 'on' : 'cool')}<div><b>${title}</b><small class="bk-state">${last && !k.price ? 'Rule. ' : k.price ? 'End of the line. ' : ''}${why}</small><p>${text}</p>${k.price ? `<p class="bk-bad">But: ${k.price}</p>` : ''}</div></article>`);
      if (next) e.append(act('gold', left ? 'Learn' : 'Locked', () => { this.fresh = i; this.h.act(learn(s, job, this.side)); }, { note: left ? '1 mark' : 'Needs 1 mark', off: !left, label: `${left ? 'Learn' : 'Needs 1 mark'}: ${title}` }));
      else if (his && i === at - 1 && canUnlearn(s, job, this.side)) e.append(act('text', 'Give back', () => { this.fresh = -1; this.h.act(unlearn(s, job, this.side)); }));
      body.append(e);
    });
  }
  /** Things that can only be put up once the page is in place. */
  after() { if (this.fresh >= 0) requestAnimationFrame(() => this.to('.mc.next')); if (this.toRack) { this.toRack = false; requestAnimationFrame(() => this.to('.bk-folders', true)); } if (this.seen) requestAnimationFrame(() => this.to('.about')); if (this.aim) { const q = `[data-for="${this.aim}"]`; this.aim = null; requestAnimationFrame(() => this.to(q, true)); } }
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
