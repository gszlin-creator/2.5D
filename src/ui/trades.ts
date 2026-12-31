import { type Glyph, disc, find, shot, tally, thing } from './kit';
import { type Node, drawRoot } from './roots';
import { FOES, type FoeId, JOBS, type JobId, PERKS, REGIONS, type RegionId, SKILLS, SKILL_IDS, WEAPONS, WEAPON_IDS, type WeaponId, type WorkId, placeName, regionAt } from '../sim/data';
import { type State, alteredOf, benchFor, canGet, canMake, clearedOf, crafted, findsOf, handOf, hasKept, hauledAt, jobAimAt, jobMarks, jobOf, jobSteps, metFind, nextFind, nextKept, ownedOf, priceOf, rule, setDone, spare, spotOf, spotOpen, stepsTo, unlocked, uproot } from '../sim/engine';
import { ALTERS, ALTER_IDS, type AlterId, COOK, FINDS, type FindId, KEEPS, type KeepId, type Knot, type KnotId, type Make, ROOTS, SETS, SPOTS, SPOT_IDS, type SpotId, SUPPERS, SUPPER_IDS, type SupperId, altersFor, knotOf, wayTo } from '../sim/work';

/* What "Go" opens. Every job has the same page: where to do it, what there is to collect, and its tree, always in that order and always
   all three in sight. A weapon on the bench is one level further down. Holds no rules. */
const make = <T extends HTMLElement = HTMLElement>(html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as T; };
const button = (cls: string, html: string, f: () => void, off = false) => { const b = make<HTMLButtonElement>(`<button class="${cls}" ${off ? 'disabled' : ''}>${html}</button>`); b.onclick = f; return b; };
export interface Hands { get(): State; act(ok: boolean): void; redraw(way?: 'dive' | 'rise' | 'top'): void; /** Off to a place of work, or to a fight, behind the curtain. */ go(id: SpotId): void; fight(id: RegionId | null): void; want(m: Make): void; fit(id: AlterId): void; skills(): void; sheet: HTMLElement }
export type Part = 'where' | 'kept' | 'tree';

const ICO: Record<KnotId, Glyph> = { patience: 'forage', wrists: 'fish', streak: 'frenzy', small: 'change', nose: 'bite', keepnet: 'sack', nights: 'lantern', elbow: 'dig', crack: 'pick', cart: 'junk', props: 'grave', gravel: 'sand', settled: 'snack', deeper: 'boss', taste: 'cook', stir: 'club', stock: 'skulls', same: 'reel', lunch: 'snack', seconds: 'coat', hot: 'kindle', fiddle: 'tinker', glow: 'kindle', offcuts: 'sock', two: 'rummage', measure: 'spade', start: 'gale', string: 'hook' };
const PARTS: Record<JobId, [string, string, string]> = { fight: ['Where', 'Foes', 'Skills'], forage: ['Where', 'Collection', 'Skill tree'], dig: ['Where', 'Collection', 'Skill tree'], cook: ['The pot', 'Collection', 'Skill tree'], tinker: ['The bench', 'Collection', 'Skill tree'] };
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`, low = (name: string) => name.replace('The ', 'the ');
export const nameOf = (m: Make) => (m.what === 'supper' ? SUPPERS[m.id].name : ALTERS[m.id].name);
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
const gathered = (s: State, job: JobId): [number, number] => {
  if (job === 'fight') { const all = foes(); return [all.filter((f) => s.beaten?.[f]).length, all.length]; }
  if (job === 'cook') return [SUPPER_IDS.filter((k) => s.cooked?.[k]).length, SUPPER_IDS.length];
  if (job === 'tinker') return [ALTER_IDS.filter((k) => crafted(s, k)).length, ALTER_IDS.length];
  const at = SPOT_IDS.filter((k) => SPOTS[k].job === job); return [at.reduce((n, k) => n + ownedAt(s, k), 0), at.length * 4];
};
const ownedAt = (s: State, id: SpotId) => +metFind(s, SPOTS[id].find!) + SETS[id]!.filter((_, i) => hasKept(s, id, i)).length;
const foes = () => [...new Set(REGIONS.flatMap((r) => [...r.foes, r.boss]))] as FoeId[];
const dish = (id: SupperId) => `<span class="dish n${SUPPERS[id].needs.length}">${SUPPERS[id].needs.map(find).join('')}</span>`;

export class Trades {
  job: JobId | null = null; private part: Part = 'where'; private weapon: WeaponId | null = null; private knot: KnotId | null = null; private seen: string | null = null;
  constructor(private h: Hands) {}
  /** 1 is the list of jobs. */
  get level() { return !this.job ? 1 : this.weapon ? 3 : 2; }
  open(job: JobId | null, part: Part = 'where', weapon: WeaponId | null = null) { this.job = job; this.part = part; this.weapon = weapon; this.knot = this.seen = null; }
  back() { if (this.weapon) this.weapon = null; else this.job = null; this.knot = this.seen = null; this.h.redraw('rise'); }

  /** The whole sheet, below the first level. */
  page(s: State): HTMLElement[] {
    const job = this.job!, J = JOBS[job], w = this.weapon, trail = make('<nav class="trail" aria-label="Where this is"></nav>'), ways = make('<div></div>');
    const back = button(`goback lv${this.level - 1}`, '<i></i><span>Back</span>', () => this.back()); back.setAttribute('aria-label', `Go back to ${w ? J.name : 'Jobs'}`);
    ways.append(button('lv1', 'Jobs', () => { this.open(null); this.h.redraw('rise'); })); if (w) ways.append(button('lv2', J.name, () => this.back())); ways.append(make(`<b aria-current="page">${w ? WEAPONS[w].name : J.name}</b>`));
    trail.append(back, ways); const body = make('<div class="body"></div>');
    if (w) { this.arm(body, s, w); return [trail, body]; }
    const tabs = make('<div class="parts" role="tablist"></div>'), [n, all] = gathered(s, job), left = job === 'fight' ? 0 : spare(s, job);
    (['where', 'kept', 'tree'] as Part[]).forEach((p, i) => {
      const note = p === 'kept' ? `${n} of ${all}` : p === 'tree' ? (job === 'fight' ? 'His four' : left ? `<em>${count(left, 'mark')}</em>` : `${jobMarks(s, job)} of 10`) : this.brief(s, job);
      const b = button('', `<b>${PARTS[job][i]}</b><small>${note}</small>`, () => { if (job === 'fight' && p === 'tree') return this.h.skills(); this.part = p; this.knot = this.seen = null; this.h.redraw('top'); });
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(this.part === p)); tabs.append(b);
    });
    if (this.part === 'kept') this.shelf(body, s, job); else if (this.part === 'tree' && job !== 'fight') this.tree(body, s, job); else if (job === 'fight') this.roads(body, s); else if (job === 'cook') this.pot(body, s); else if (job === 'tinker') this.bench(body, s); else this.places(body, s, job);
    return [trail, tabs, body];
  }
  private brief(s: State, job: JobId) { return job === 'cook' ? `${s.grub ?? 0} grub` : job === 'tinker' ? `${s.scrap ?? 0} scrap` : job === 'fight' ? count(clearedOf(s).length + 1, 'place') : count(SPOT_IDS.filter((k) => SPOTS[k].job === job && spotOpen(s, k)).length, 'place'); }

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
  private roads(body: HTMLElement, s: State) {
    const fighting = jobOf(s) === 'fight';
    body.append(make('<p class="note">Foes are as tough everywhere as in his deepest room, and pay as well. Only pushing on clears rooms.</p>'));
    [regionAt(s.mile), ...clearedOf(s)].forEach((r, i) => {
      const id = i ? r.id : null, on = fighting && (s.place ?? null) === id, lesson = SKILL_IDS.filter((k) => { const f = SKILLS[k].from; return f && r.foes.includes(f) && !unlocked(s, k); });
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
    const word = busy ? 'Busy' : done ? done.word : !open ? 'Later' : can ? (m.what === 'supper' ? 'Cook' : 'Make') : 'Get it';
    const e = make(`<section class="card made${busy || done?.on ? ' on' : ''}${open || done ? '' : ' shut-off'}" data-for="${m.id}"><span class="pic">${pic}</span><div><b>${nameOf(m)}</b><p>${text}</p><span class="takes">${note}</span></div></section>`);
    const b = button('do', word, () => (busy ? this.h.want(m) : done?.f ? done.f() : this.h.want(m)), busy ? jobOf(s) === benchFor(m) : done ? !done.f : !open); if (busy && !b.disabled) b.textContent = 'Go on'; b.setAttribute('aria-label', `${b.textContent}: ${nameOf(m)}`); e.append(b); return e;
  }
  private pot(body: HTMLElement, s: State) {
    const eat = s.suppers ?? [];
    body.append(make(`<div class="lead">${shot('bell')}<p><b>${eat.length ? eat.map((m) => SUPPERS[m.id].name).join(' and ') : 'Nothing in him yet'}</b>${eat.length ? `${eat.map((m) => m.left).join(' and ')} fights left.` : `A supper lasts ${COOK.lasts} fights.`} ${rule(s, 'seconds') ? 'Room for two at once.' : 'One at a time.'}</p></div>`));
    for (const id of SUPPER_IDS) { const left = eat.find((x) => x.id === id)?.left, m: Make = { what: 'supper', id }, e = this.thing(s, m, dish(id), SUPPERS[id].text); if (left) e.querySelector('b')!.append(make(`<em>Eaten</em>`)); body.append(e); }
  }
  /** Every weapon, and what has been done to it. What can be done is one level down, on the weapon itself. */
  private bench(body: HTMLElement, s: State) {
    body.append(make(`<div class="lead">${shot('den')}<p><b>Weapons only</b>Each weapon has two upgrades of its own. They work while he holds that weapon, and change nothing else: not his coat, not the things in his sack.</p></div>`));
    const mine = ownedOf(s), hand = handOf(s); for (const w of [hand, ...WEAPON_IDS.filter((k) => k !== hand && mine.includes(k)), ...WEAPON_IDS.filter((k) => !mine.includes(k))]) {
      const W = WEAPONS[w], own = mine.includes(w), on = alteredOf(s, w), two = altersFor(w), got = two.filter((k) => crafted(s, k)).length, busy = s.making?.what === 'alter' && ALTERS[s.making.id].weapon === w, ready = own && two.some((id) => !crafted(s, id) && canMake(s, { what: 'alter', id }));
      if (!own) { body.append(make(`<section class="card arm shut-off"><span class="pic">${thing(w)}</span><div><b>${W.name}</b><span>${W.foe ? `Beat ${low(FOES[W.foe].name)} to find it` : `Turns up after ${W.hauls} hauls at ${JOBS[W.job!].name}`}</span></div></section>`)); continue; }
      const e = button(`card arm lv3${w === hand ? ' mine' : ''}`, `<span class="pic">${thing(w)}</span><div><b>${W.name}${w === hand ? '<em>In his hand</em>' : ''}</b><span>${busy ? `Making ${ALTERS[(s.making as { id: AlterId }).id].name}` : on.length ? `Fitted: ${on.map((k) => ALTERS[k].name).join(' and ')}` : got ? 'Nothing fitted' : 'Nothing done to it yet'}</span></div><span class="pips2">${two.map((k) => `<i class="${on.includes(k) ? 'on' : crafted(s, k) ? 'got' : ''}"></i>`).join('')}${ready ? '<em>Ready</em>' : ''}</span>`, () => { this.weapon = w; this.h.redraw('dive'); }); body.append(e);
    }
  }
  /** One weapon: what it does by itself, and its two upgrades. */
  private arm(body: HTMLElement, s: State, w: WeaponId) {
    const W = WEAPONS[w], held = handOf(s) === w, own = ownedOf(s).includes(w), both = rule(s, 'two');
    body.append(make(`<div class="lead arm"><span class="pic big">${thing(w)}</span><p><b>${W.name}${held ? '<em>In his hand</em>' : ''}</b>${W.held} <q>${W.quip}</q></p></div>`));
    body.append(make(`<p class="note">These two are for the ${W.name} and nothing else. ${both ? 'Both can be fitted at once.' : 'One is fitted at a time. Once made it is his for good, and changing over is free.'}${held ? '' : ' They wait until he picks it up.'}</p>`));
    for (const id of altersFor(w)) {
      const have = crafted(s, id), on = alteredOf(s, w).includes(id);
      body.append(this.thing(s, { what: 'alter', id }, find(ALTERS[id].find), ALTERS[id].text, have ? { note: on ? (held ? 'Fitted, and at work' : 'Fitted') : 'Made. Not fitted', word: on ? 'Fitted' : 'Fit', on, f: on || !own ? undefined : () => this.h.fit(id) } : undefined));
    }
  }

  // ---- what there is to collect
  private tile(id: string, pic: string, name: string, note: string, has: boolean, f?: () => void) { const b = button(`tile${has ? ' has' : ''}`, `<span class="pic">${pic}</span><b>${name}</b><small>${note}</small>`, f ?? (() => { this.seen = this.seen === id ? null : id; this.h.redraw(); }), !has && !f); b.setAttribute('aria-pressed', String(this.seen === id)); return b; }
  private shelf(body: HTMLElement, s: State, job: JobId) {
    if (job === 'fight') return this.foes(body, s);
    if (job === 'cook') {
      body.append(make('<p class="note">Every supper he has cooked at least once.</p>')); const g = make('<div class="tiles three"></div>');
      for (const id of SUPPER_IDS) { const n = s.cooked?.[id] ?? 0; g.append(this.tile(id, dish(id), SUPPERS[id].name, n ? `Cooked ${count(n, 'time')}` : 'Not yet', !!n)); } body.append(g);
    } else if (job === 'tinker') {
      body.append(make('<p class="note">Two upgrades for every weapon. Tap one to see that weapon.</p>'));
      for (const w of WEAPON_IDS) { const own = ownedOf(s).includes(w), g = make('<div class="tiles two"></div>'); body.append(make(`<h3 class="${own ? '' : 'far'}">${thing(w)}${WEAPONS[w].name}</h3>`)); for (const id of altersFor(w)) { const has = crafted(s, id); g.append(this.tile(id, find(ALTERS[id].find), own ? ALTERS[id].name : 'Unknown', has ? (alteredOf(s, w).includes(id) ? 'Fitted' : 'Made') : own ? 'Not made yet' : 'Find the weapon first', has, own ? () => { this.weapon = w; this.h.redraw('dive'); } : undefined)); } body.append(g); }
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
    const pot = SPOTS[at].job === 'forage', uses = pot ? SUPPER_IDS.filter((k) => SUPPERS[k].needs.includes(id as FindId)).map((k) => SUPPERS[k].name) : ALTER_IDS.filter((k) => ALTERS[k].find === id && ownedOf(s).includes(ALTERS[k].weapon)).map((k) => ALTERS[k].name);
    const e = make(`<div class="about">${find(id as FindId)}<p><b>${f.name}</b><q>${f.quip}</q>${uses.length ? ` For ${uses.join(', ')}.` : ''}</p></div>`); e.append(button('do', pot ? 'Cook' : 'Tinker', () => { this.open(pot ? 'cook' : 'tinker'); this.h.redraw('top'); })); return e;
  }
  private foes(body: HTMLElement, s: State) {
    const met = new Set<FoeId>();
    for (const r of REGIONS) {
      const all = ([...r.foes, r.boss] as FoeId[]).filter((f) => !met.has(f)); all.forEach((f) => met.add(f)); if (!all.length) continue;
      body.append(make(`<h3>${r.name}<span>${all.filter((f) => s.beaten?.[f]).length} of ${all.length}</span></h3>`)); const g = make('<div class="tiles two foes"></div>');
      for (const f of all) { const n = s.beaten?.[f] ?? 0, k = SKILL_IDS.find((x) => SKILLS[x].from === f), knows = !!k && unlocked(s, k); g.append(make(`<div class="tile${n ? ' has' : ''}">${k && n ? disc(k, knows ? 'on' : 'cool') : disc(f === r.boss ? 'boss' : 'fight', n ? 'on' : 'cool')}<b>${n ? FOES[f].name : 'Not met'}</b><small>${!n ? (f === r.boss ? 'A boss' : 'Somewhere here') : k ? (knows ? `Taught him ${SKILLS[k].name}` : `${SKILLS[k].name}: ${n} of ${SKILLS[k].wins ?? 1}`) : `Beaten ${count(n, 'time')}`}</small></div>`)); } body.append(g);
    }
  }

  // ---- what the job has taught him
  private tree(body: HTMLElement, s: State, job: WorkId) {
    const R = ROOTS[job], left = spare(s, job), aim = s.jobAim?.[job], way = new Set(aim ? wayTo(aim).map((k) => k.id) : []), full = (k: Knot) => jobSteps(s, k.id) >= k.steps.length, any = R.knots.some((k) => jobSteps(s, k.id));
    const top = make(`<div class="purseline"><p>${tally(jobMarks(s, job))}<span><b class="pts">${left}</b> ${left === 1 ? 'mark' : 'marks'} to spend</span></p></div>`);
    if (aim) top.append(button('aimed', `Growing towards <u>${knotOf(aim)!.knot.name}</u>`, () => this.choose(aim))); else if (any) top.append(button('aimed', 'Take it all back', () => this.h.act(uproot(s, job)), s.bossRun));
    body.append(top);
    const X = { trunk: 0, hand: -0.82, idle: 0.82 }, deep = (k: Knot): number => (k.needs ? deep(knotOf(k.needs)!.knot) + 1 : 0);
    const nodes: Node[] = R.knots.map((k) => ({ id: k.id, name: k.name, ico: ICO[k.id], x: X[k.side], y: deep(k), needs: k.needs ? [k.needs] : [], steps: k.steps.length, taken: jobSteps(s, k.id), big: !!k.price, open: !full(k) && (!k.needs || full(knotOf(k.needs)!.knot)), way: way.has(k.id), aim: aim === k.id }));
    const st = getComputedStyle(body), wide = (body.clientWidth || this.h.sheet.clientWidth) - (parseFloat(st.paddingLeft) || 16) - (parseFloat(st.paddingRight) || 16), e = drawRoot(Math.floor(wide), nodes, this.knot, (id) => this.choose(this.knot === id ? null : id));
    e.append(make(`<span class="side l">${R.hand}<small>${R.hint[0]}</small></span>`), make(`<span class="side r">${R.idle}<small>${R.hint[1]}</small></span>`)); body.append(e);
  }
  /** Things that can only be put up once the page is in place. */
  after(s: State) { if (this.seen) requestAnimationFrame(() => this.h.sheet.querySelector('.about')?.scrollIntoView({ block: 'nearest' })); if (this.knot && this.part === 'tree') { this.h.sheet.append(this.card(s, knotOf(this.knot)!.knot)); requestAnimationFrame(() => this.show()); } }
  private choose(id: KnotId | null) { this.knot = id; this.h.redraw(); }
  /** Bring the chosen knot clear of its card. */
  private show() { const b = this.h.sheet.querySelector<HTMLElement>('.body'), k = b?.querySelector<HTMLElement>('.knot[aria-pressed=true]'), c = this.h.sheet.querySelector<HTMLElement>('.knotcard'); if (!b || !k || !c) return; const y = k.getBoundingClientRect(), room = c.getBoundingClientRect().top - 14, high = b.getBoundingClientRect().top + 20; if (y.bottom > room) b.scrollTop += y.bottom - room; else if (y.top < high) b.scrollTop -= high - y.top; }
  private card(s: State, k: Knot) {
    const n = jobSteps(s, k.id), done = n >= k.steps.length, need = stepsTo(s, k.id), job = knotOf(k.id)!.job, left = spare(s, job), aim = s.jobAim?.[job] === k.id;
    const e = make(`<section class="knotcard lv3"><button class="shut" aria-label="Close">Close</button><b>${k.name}</b><ol>${k.steps.map((t, i) => `<li class="${i < n ? 'has' : ''}">${t}</li>`).join('')}</ol>${k.price ? `<p class="cost">The price: ${k.price}</p>` : ''}<div class="acts"></div></section>`);
    e.querySelector<HTMLButtonElement>('.shut')!.onclick = () => this.choose(null);
    const row = e.querySelector('.acts')!;
    if (done) row.append(make('<span class="stat">All his.</span>'));
    else if (aim) row.append(make(`<span class="stat">He is growing towards this. ${count(need - left, 'more mark')} to go.</span>`));
    else row.append(button('loud', left >= need ? `Take it: ${count(need, 'mark')}` : left > 0 ? `Grow this way: ${count(need, 'mark')}, he has ${left}` : `Grow this way: ${count(need, 'mark')}`, () => this.h.act(jobAimAt(s, k.id))));
    return e;
  }
}
/** What the Jobs list says a job is up to. */
export const standing = (s: State, job: WorkId) => {
  if (job === 'forage' || job === 'dig') { const id = spotOf(s, job); return `${SPOTS[id].name}. ${FINDS[SPOTS[id].find!].name} in ${count(nextFind(s, id), job === 'dig' ? 'load' : 'haul')}`; }
  const m = s.making; if (m && benchFor(m) === job) return `${nameOf(m)}, ${Math.floor(m.done)} of ${m.paid.blows} done`;
  if (job === 'cook') return s.suppers?.length ? `${s.suppers.map((x) => SUPPERS[x.id].name).join(' and ')}, ${s.suppers.map((x) => x.left).join(' and ')} fights left` : 'Nothing in him yet';
  const on = alteredOf(s, handOf(s)); return on.length ? `${WEAPONS[handOf(s)].name}: ${on.map((k) => ALTERS[k].name).join(' and ')}` : `${WEAPONS[handOf(s)].name}: nothing done to it`;
};
