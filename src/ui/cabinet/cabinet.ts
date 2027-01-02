import { chips } from '../kit';
import { doesNow } from '../../sim/advice';
import { act, but, folders, front, head as group, hushed, level as deep, make, note, plate, plunge, seal, still, strip, stud, tell, ways } from '../book/book';
import { ASKS, BREAKS, BRIEFS, type BossId, type Entry, FILES, FILE_IDS, type FileId, FORMS, FORM_IDS, FROMS, GRIPS, KEPT, KINDS, LIMBS, LINE, PAGE, PAGES, PLACE_TOP, type Page, SEALS, type Seal, type Shelf, TIES, type TemperId, awake, canTurn, entryName, folderName, folderOf, foldersOf, giveBack, gripHeld, gripOf, handFor, hisForm, inFile, keep, kindOf, learn, leaves, meets, needs, open, placeCost, playedBy, raise, sealedIn, shown, siteOf, spare, standing, stepsLeft, stops, stuck, takenIn, treeOf, unlock, upNext, want, wants, withIn, working, works } from '../../sim/library';
import { type Item, type ItemId, type Kit, ITEMS, SPOTS4, placeOfSpot, putOn } from '../../sim/hoard';
import { type Against, BOSS_IDS, type Worth, asked, measure } from '../../sim/measure';
import { MARKS, REGIONS, SKILLS, TWISTS, TWIST_AT, markOf } from '../../sim/data';
import { KNACK_AT, knackOf } from '../../sim/cards';
import { placeOf } from '../../sim/depth';
import type { State } from '../../sim/engine';

/* One cabinet, two levels deep: the cabinet, and a drawer. A drawer for each sort of goblin he is, folders side by side in the drawer, and in each folder a shelf
   of skills and a shelf of habits. His four are on a belt along the bottom of every page, and a skill is swapped from where it lies: press it and then a
   slot, or a slot and then a skill. Nothing opens a page of its own but a drawer. Loadouts sit beside the cabinet.
   The way back is always the top left corner, and says where it goes. This file only shows things: the rules are in sim/library.ts, and what four
   skills are worth comes from sim/measure.ts. */
type Lit = 'ready' | 'cool' | 'on';
const medal = (ico: string, state: Lit = 'ready') => `<span class="medal"><canvas class="chip" data-id="${ico}" data-state="${state}"></canvas></span>`;
/** A skill's medal, on the plate that says what kind it is. Gilded once it has every mark. */
const worn = (p: Page, state: Lit, uses = 0) => plate(kindOf(p), medal(p.ico, state), markOf(uses) >= MARKS.length);
const ORD = ['First', 'Second', 'Third', 'Fourth'];
const and = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l[0] ?? '');
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

/** A price, said as one. */
const butHe = (t: string) => `But ${t[0].toLowerCase()}${t.slice(1)}`;
type Tab = 'use' | 'sets';
type Four = (string | null)[];
/** Four skills and the weapon they go with. */
export interface Set4 { four: Four; /** What he has on him. */ kit: Kit; /** What he turns into. */ form: TemperId | null; /** The drawers kept open. */ kept?: FileId[] }
const like = (a: Set4, b: Set4) => a.form === b.form && (!a.kept || !b.kept || [...a.kept].sort().join() === [...b.kept].sort().join()) && SPOTS4.every((p) => a.kit[p] === b.kit[p]) && a.four.every((x, i) => x === b.four[i]);
/** The four places his gear goes. */
const PLACES = ['His weapon', 'His clothes', 'Oddity', 'Oddity'];
const FOR = { hand: 'fight', wear: 'coat', sack: 'junk' };
/** Its picture, and the picture of what it does. */
const itsIco = (x: Item) => x.like ?? x.shape ?? FOR[x.place];
/** The four things he has on him: what each is called, its picture and what it brings. */
const carried = (x: Set4) => SPOTS4.map((p) => { const id = x.kit[p], it = id ? ITEMS[id] : null; return { id, it, name: it?.name ?? 'Nothing', ico: it ? itsIco(it)  : '', skill: !!it?.rest }; });
type Spot = { at: 'files' } | { at: 'file'; id: FileId } | { at: 'places' } | { at: 'form' } | { at: 'sets' } | { at: 'brief'; id: BossId } | { at: 'compare' } | { at: 'choose'; side: 0 | 1; /** Below nothing for what he carries: -1 the weapon, then the coat and the sack, and -5 what he turns into. */ slot: number };
const ROOT: Record<Tab, Spot> = { use: { at: 'files' }, sets: { at: 'sets' } };
const TABS: Record<Tab, string> = { use: 'Skills', sets: 'Loadouts' };
/** What the way back to a page says. */
const called = (at: Spot): string => at.at === 'files' ? 'Skills' : at.at === 'sets' ? 'Loadouts' : at.at === 'file' ? FILES[at.id].name : at.at === 'places' ? 'His slots' : at.at === 'form' ? 'His form' : at.at === 'brief' ? BRIEFS[at.id].name : at.at === 'compare' ? 'Side by side' : 'Pick one';
const AUTO: Record<Shelf['auto'], string> = { tap: 'Wait for me', every: 'On every foe', boss: 'Only on bosses' };
const PARTS = ['damage', 'defence', 'sustain'] as const, PART = { power: 'Power', damage: 'Damage', defence: 'Defence', sustain: 'Sustain' };
const num = (k: keyof Worth, v: number) => (k === 'sustain' && v < 100 && v >= 0.05 ? v.toFixed(1) : Math.round(v).toLocaleString('en-GB'));
/** Two fights are never quite alike, so anything under two parts in a hundred is no difference. */
const same = (a: number, b: number) => Math.abs(a - b) <= Math.max(a, b) * 0.02;
export interface Loadout { name: string; four: Four | null; kit: Kit; form: TemperId | null; kept?: FileId[]; boss?: BossId }
export interface Hands { get(): Shelf; /** Him, as strong as he is now. */ body(): State; keep(): void; sets: Loadout[]; /** He shuts it. */ out(): void; /** When he uses a skill, and its twists. */ more(skill: string): HTMLElement[]; /** A picture of him. */ him(): HTMLElement; /** Whether this boss is waiting for him now, and off to meet it. */ waiting(id: BossId): boolean; meet(): void; /** The one search, for anything. */ seek(): void }

export class Cabinet {
  open = false; tab: Tab = 'use'; private stacks: Record<Tab, Spot[]> = { use: [ROOT.use], sets: [ROOT.sets] }; /** The folder each drawer was left at. */ private left = new Map<FileId, string>(); private just: string | null = null; /** The skill he has only just been given. */ private won: string | null = null;
  private mock: [Set4, Set4] | null = null; private against: Against = 'all'; private cache = new Map<string, Worth>(); private run = 0;
  private picked: string | null = null; /** The slot he is filling, and the seal he is looking through: both are shown where he is, not on a page of their own. */ private slot = -1; private seal: Seal | null = null; /** His four as they were when he opened it. */ private base: Set4 | null = null; private beside: Spot = { at: 'file', id: 'unarmed' }; private slid = 0; private skip = false; private scrolls = new Map<Spot, number>();
  /** How many presses since it was opened, for measuring. */ taps = 0;
  private press = { x: innerWidth / 2, y: innerHeight / 2 }; private doors = new Map<Spot, { x: number; y: number }>(); private eye = this.press;
  constructor(private root: HTMLElement, private h: Hands) {
    root.addEventListener('click', (e) => { const r = (e.target as HTMLElement).closest('button')?.getBoundingClientRect(); if (r) this.press = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, true);
    root.addEventListener('click', () => this.taps++, true);
    let x = 0, y = 0; root.addEventListener('touchstart', (e) => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    root.addEventListener('touchend', (e) => { const t = e.changedTouches[0]; if (this.open && x > 28 && t.clientX - x > 80 && Math.abs(t.clientY - y) < 44) this.back(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.open && this.root.isConnected) this.back(); }); addEventListener('resize', () => this.draw());
  }
  private hush() { hushed(); }
  private get stack() { return this.stacks[this.tab]; }
  private get here() { return this.stack[this.stack.length - 1]; }
  private get wide() { return this.root.clientWidth >= 800 && this.root.clientWidth > this.root.clientHeight; }
  go(spot: Spot, tab = this.tab) { this.mark(); this.hush(); if (this.open) this.tab = tab; else { this.open = true; this.tab = tab; } this.picked = null; this.slot = -1; this.seal = null; const was = this.stack.length, from = this.root.className; this.reach(spot); if (!this.doors.has(this.here)) this.doors.set(this.here, this.press); this.eye = this.press; this.draw(!from.includes(`in-${this.tab}`) || this.stack.length <= was ? 'swap' : 'dive'); }
  /** Up to a page above, back out through the door he came in by. */
  private rise(n: number) { this.eye = this.doors.get(this.stack[n]) ?? this.press; this.stack.length = n; this.draw('rise'); }
  /** A drawer always sits under the cabinet, however he got there, so that going back goes up. */
  private reach(spot: Spot) {
    if (spot.at === 'file') this.tab = 'use'; const was = this.stack; if (spot.at === ROOT[this.tab].at) was.length = 1; else if (spot.at === 'file') this.stacks.use = [was[0], was.find((y) => JSON.stringify(y) === JSON.stringify(spot)) ?? spot]; else was.push(spot);
  }
  /** Opens a drawer at one folder. */
  folder(limb: string) { const id = treeOf(limb); this.left.set(id, limb); this.stacks.use.forEach((x) => { if (x.at === 'file' && x.id === id) this.scrolls.delete(x); }); this.go({ at: 'file', id }, 'use'); }
  /** Opens on one skill, held up and ready to be learnt or swapped in, whatever was open before. */
  lead(id: string) { this.stacks.use.length = 1; this.folder(folderOf(id)); this.picked = id; this.draw(); }
  /** Opens on the sets he has kept. */
  lay() { this.stacks.sets.length = 1; this.go(ROOT.sets, 'sets'); }
  private home() { this.mark(); this.hush(); this.picked = null; this.slot = -1; this.seal = null; this.base = null; this.h.out(); }
  back() { this.hush(); if (this.picked) { this.picked = null; this.draw(); return; } if (this.slot >= 0 || this.seal) { this.slot = -1; this.seal = null; this.skip = true; this.draw(); return; } if (this.stack.length > 1) { this.mark(); this.rise(this.stack.length - 1); } else this.home(); }
  private turn(tab: Tab) { this.mark(); this.hush(); this.picked = null; this.slot = -1; this.seal = null; if (this.open && this.tab === tab) this.stack.length = 1; this.tab = tab; this.open = true; this.draw('swap'); }
  private get during_() { return this.tab === 'use' && (this.slot >= 0 || !!this.seal); }
  private mark() { const b = this.root.querySelector<HTMLElement>('.page:last-of-type .leafs'); if (!b || !this.open) return; if (this.during_) this.slid = b.scrollTop; else this.scrolls.set(this.wide && this.stack.length < 2 && this.tab === 'use' ? this.beside : this.here, b.scrollTop); }

  /** What four skills are worth to him as he stands. Remembered, since the answer never changes until he does. */
  private worth(set: Set4, against: Against = 'all', uses?: (k: string, i: number) => number): Worth {
    const s = this.h.get(), four = working(set.four, set.kit.hand), body = this.h.body(), play = playedBy(four); body.broken = s.broken; body.kept = set.kept ?? s.kept; body.form = hisForm(s, set.form); const ins = four.map((k, i) => k && play[i] && { skill: play[i]!, uses: uses ? uses(k, i) : s.uses[k] ?? 0, level: s.places[i] }).map((x) => x || null);
    const key = [against, body.form ?? '', ...(body.kept ?? []), ...SPOTS4.map((p) => set.kit[p]), ...s.broken, body.level, body.mile, ...(body.cards ?? []), ...ins.map((x) => (x ? `${x.skill}${markOf(x.uses)}/${x.level}` : '-'))].join('|'); let w = this.cache.get(key); if (!w) { if (this.cache.size > 900) this.cache.clear(); this.cache.set(key, w = measure(body, ins, against, set.kit)); } return w;
  }

  private get now(): Set4 { const s = this.h.get(); return { four: [...s.slots], kit: { ...s.kit }, form: s.form, kept: [...s.kept] }; }
  /** A set with a skill put in it, and whatever that skill has to be held with. Null when he owns nothing that will do. */
  private into(set: Set4, id: string, slot: number): Set4 | null { const hand = handFor(this.h.get().things, set.kit.hand, id); return hand && { ...set, four: withIn(set.four, id, slot), kit: { ...set.kit, hand } }; }
  /** What stops working on the way from one set to another. */
  private lost(a: Set4, b: Set4) { return b.four.filter((k) => k && a.four.includes(k) && works(k, a.kit.hand) && !works(k, b.kit.hand)).map((k) => PAGE[k!].name); }
  private wearing(a: Set4, b: Set4) { const l = this.lost(a, b); return a.kit.hand === b.kit.hand ? '' : `Takes up the ${ITEMS[b.kit.hand].name}${l.length ? `, so ${l.join(' and ')} ${l.length > 1 ? 'do' : 'does'} nothing` : ''}.`; }
  private set(to: Set4, told: string) { const s = this.h.get(), was = this.now, before = this.worth(was).power; s.slots = [...to.four]; s.kit = { ...to.kit }; s.form = hisForm(s, to.form); if (to.kept) s.kept = to.kept.filter((f) => open(s, f)); this.h.keep(); this.draw(); this.say(`${told}${was.form !== to.form && was.four.every((k, n) => k === to.four[n]) ? '' : ` Power ${num('power', before)} to ${num('power', this.worth(to).power)}.`}`, () => { s.slots = was.four; s.kit = was.kit; s.form = was.form; s.kept = was.kept!; this.h.keep(); this.draw(); }); }

  draw(how?: 'dive' | 'rise' | 'swap') {
    const s = this.h.get(), r = this.root; if (!r.isConnected || !this.open) return; const old = how && how !== 'swap' && !still() ? r.querySelector<HTMLElement>('.page:last-of-type') : null, box = old?.getBoundingClientRect(), slid = old?.querySelector('.leafs')?.scrollTop ?? 0; this.run++; if (!how && !this.skip) this.mark(); this.skip = false; this.base ??= this.now;
    r.className = `${this.wide ? 'wide ' : ''}in-${this.tab}${this.here.at === 'file' ? ' in-drawer' : ''}`; r.replaceChildren();
    const rack = make('<div class="racks"></div>'); rack.append(this.belt(s));
    const pages = make('<div class="pages"></div>'), top = this.wide ? this.trail(s, this.here) : null, show = this.wide && this.stack.length > 1 ? [this.stack[0], this.here] : [this.here];
    const two = this.wide && show.length < 2; for (const spot of show) { const p = this.page(s, spot, !two && spot === this.here); if (how === 'swap' && spot === this.here) p.classList.add('bk-swap'); p.classList.add(deep(this.stack.indexOf(spot) + 1)); if (!top) p.prepend(this.trail(s, spot)); pages.append(p); } if (top) { top.classList.add(deep(this.stack.length)); pages.prepend(top); }
    if (two) { const use = this.tab === 'use', p = this.page(s, use ? this.side(s) : { at: 'compare' }, use); p.classList.add(use ? 'lv2' : 'lv1'); if (use) p.classList.add('drawn'); pages.append(p); }
    r.append(pages, rack); chips(r);
    // measured only once everything is in place
    r.style.setProperty('--foot', `${rack.offsetHeight + 8}px`);
    show.forEach((spot, i) => { const b = pages.querySelectorAll(':scope > .page')[i].querySelector<HTMLElement>('.leafs'); if (b) b.scrollTop = this.scrolls.get(spot) ?? 0; }); if (this.during_) { const b = pages.querySelector<HTMLElement>(':scope > .page:last-of-type .leafs'); if (b) b.scrollTop = this.slid; } else if (two && this.tab === 'use') { const b = pages.querySelector<HTMLElement>(':scope > .page:last-of-type .leafs'); if (b) b.scrollTop = this.scrolls.get(this.beside) ?? 0; }
    if (old && box && (how === 'dive' || how === 'rise')) { // the page he leaves rushes past, or shrinks back into the thing it came out of
      const o = pages.getBoundingClientRect(); Object.assign(old.style, { left: `${box.left - o.left}px`, top: `${box.top - o.top}px`, width: `${box.width}px`, height: `${box.height}px` }); pages.prepend(old); old.querySelector('.leafs')!.scrollTop = slid; plunge(pages, [pages.lastElementChild as HTMLElement], old, how, this.eye);
    }
    if (this.picked) { const c = r.querySelector<HTMLElement>('.mc.open'), b = c?.closest<HTMLElement>('.leafs'); if (c && b) { const box = b.getBoundingClientRect(), at = c.getBoundingClientRect(), over = at.bottom - box.bottom + 8; if (at.height > box.height || at.top < box.top) b.scrollTop += at.top - box.top - 8; else if (over > 0) b.scrollTop += over; } }
    if (this.just) { r.querySelector(`[data-card="${this.just}"]`)?.classList.add('bk-landed'); this.just = null; }
  }
  say(text: string, undo?: () => void) { tell(this.root.parentElement!, text, undo); }

  // ---- always there
  /** The top of a page: the way back in the corner, and what he has to spend. On a first page the way back is to the fight, and the cabinet and the loadouts sit beside it. */
  private trail(s: Shelf, spot: Spot) {
    const at = this.stack.indexOf(spot), n = spare(s);
    return strip({ level: at + 1, title: at < 1 ? undefined : called(spot), here: at > 0, back: at < 1 ? { to: 'Fight', level: 0, go: () => this.home() } : { to: called(this.stack[at - 1]), level: at, go: () => this.back() }, parts: at < 1 ? { label: 'Goblin', list: (Object.keys(TABS) as Tab[]).map((k) => ({ name: TABS[k], on: this.tab === k, go: () => this.turn(k) })) } : undefined, count: this.tab === 'use' ? [{ n, word: n === 1 ? 'point' : 'points' }] : undefined, seek: at < 1 ? () => this.h.seek() : undefined });
  }
  /** The drawer shown beside the cabinet where there is room for both: the one he left last. */
  private side(s: Shelf): Spot { const b = this.beside; if (b.at === 'file' && !open(s, b.id)) b.id = s.kept.find((f) => open(s, f)) ?? FILE_IDS.find((f) => open(s, f))!; return b; }
  /** His four, on every page. Each slot says what it held when he came in; with a skill held up, what putting it there would do to his power. Above them his power, what he carries, and the way to put it all back. */
  private belt(s: Shelf) {
    const p = this.tab === 'use' && this.picked && s.known.includes(this.picked) ? this.picked : null, now = this.now, base = this.base ?? now, changed = !like(base, now), w = this.worth(now).power, was = changed ? this.worth(base).power : w;
    const e = make(`<div class="belt${p ? ' ask' : ''}" role="group" aria-label="His four"><div class="belt-top"><b>His four</b><p><small>Power</small> <b>${num('power', w)}</b>${changed && !same(w, was) ? ` <u class="${w > was ? 'up' : 'down'}">${w > was ? '+' : '−'}${Math.round(Math.abs(w - was))}</u>` : ''}</p><span class="gear" aria-label="He carries ${and(carried(now).map((c) => c.name))}${now.form ? `, and turns into ${FORMS[now.form].name}` : ''}">${carried(now).map((c) => medal(c.ico, c.skill ? 'ready' : 'cool')).join('')}${now.form ? medal(FORMS[now.form].ico) : ''}</span></div><div class="rack"></div></div>`), rack = e.lastElementChild!;
    if (changed) e.firstElementChild!.append(act('plain', 'Undo', () => this.set(base, 'All as it was when he came in.'), { label: 'Put his four, gear and drawers back as they were' }));
    s.slots.forEach((k, i) => { const q = k ? PAGE[k] : null, idle = !!k && !works(k, s.kit.hand), to = p && p !== k ? this.into(now, p, i) : null, then = to ? this.worth(to).power : 0, d = then - w, old = base.four[i], tag = then ? `<u class="${same(then, w) ? '' : d > 0 ? 'up' : 'down'}">${same(then, w) ? 'Same' : `${d > 0 ? '+' : '−'}${Math.round(Math.abs(d))}`}</u>` : idle ? `<u class="down">${GRIPS[needs(k!)!].name}</u>` : old !== k ? `<small class="was">was ${old ? PAGE[old].name : 'empty'}</small>` : '';
      const lit: Lit = !q ? 'cool' : p === k || this.slot === i ? 'on' : idle ? 'cool' : 'ready', b = but(this.slot === i ? 'at' : '', `${q ? worn(q, lit, s.uses[k!]) : medal('', 'cool')}<span>${q?.name ?? 'Empty'}</span>${tag}${s.places[i] > 1 ? `<sup>${s.places[i]}</sup>` : ''}`, () => (p ? this.put(p, i) : this.ask(i)), p ? undefined : this.slot === i); b.setAttribute('aria-label', p ? `Put ${PAGE[p].name} in place of ${q?.name ?? 'nothing'}, power ${Math.round(then || w)}` : `${ORD[i]} slot, ${q?.name ?? 'empty'}: change it`); rack.append(b); });
    return e;
  }
  /** Pressing a slot asks what could go there, on the page he is on. Pressing it again puts the page back. */
  private ask(i: number) { this.hush(); this.mark(); this.tab = 'use'; this.open = true; this.picked = null; this.seal = null; this.slot = this.slot === i ? -1 : i; this.slid = 0; this.skip = true; this.draw(); }
  /** Pressing a seal gathers everything that leaves it or wants it, on the page he is on. */
  private through(t: Seal) { this.hush(); this.mark(); this.picked = null; this.slot = -1; this.seal = this.seal === t ? null : t; this.slid = 0; this.skip = true; this.draw(); }
  /** Power, and what it is made of. A bar is full when it is enough for the boss ahead. was: what to hold it up against. */
  private meters(w: Worth, was?: Worth, small = false) {
    const need = asked(this.h.body()), top = (k: keyof typeof need) => Math.max(need[k], was ? Math.max(w[k], was[k]) : 0);
    const d = (k: keyof Worth) => (!was ? '' : same(w[k], was[k]) ? '<u>same</u>' : `<u class="${w[k] > was[k] ? 'up' : 'down'}">${w[k] > was[k] ? '+' : '−'}${num(k, Math.abs(w[k] - was[k]))}</u>`);
    return `<div class="worth${small ? ' small' : ''}"><p class="power"><small>Power</small><b>${num('power', w.power)}</b>${d('power')}</p><dl>${PARTS.map((k) => `<div><dt>${PART[k]}</dt><dd><i><s style="width:${Math.min(100, (w[k] / top(k)) * 100)}%"></s>${was ? `<q style="left:${Math.min(100, (was[k] / top(k)) * 100)}%"></q>` : ''}</i><b>${num(k, w[k])}</b>${d(k)}</dd></div>`).join('')}</dl></div>`;
  }
  private put(id: string, slot: number) {
    const s = this.h.get(), was = this.now, out = s.slots[slot]; if (out === id) { this.picked = null; this.draw(); return; }
    const to = this.into(was, id, slot); if (!to) { this.say(`${PAGE[id].name} needs ${GRIPS[needs(id)!].needs}, and he has none.`); return; }
    s.fresh = s.fresh.filter((k) => k !== id); this.picked = null; this.slot = -1; this.set(to, `${PAGE[id].name} in${out && !to.four.includes(out) ? `, ${PAGE[out].name} out` : ''}. ${this.wearing(was, to)}`);
    this.root.querySelectorAll('.rack button')[slot]?.classList.add('landed');
  }
  private pick = (id: string) => { this.won = null; if (this.here.at === 'choose') { this.chosen(id); return; } this.picked = this.picked === id ? null : id; this.draw(); };

  // ---- pages
  private page(s: Shelf, at: Spot, last = false): HTMLElement {
    const p = make('<section class="page bk-page"><div class="leafs"></div></section>'), b = p.firstElementChild as HTMLElement;
    const head = (t: string, note: string, ico: string) => b.append(front(t, note, ico));
    if (last && this.tab === 'use' && this.slot >= 0) this.filling(b, s, this.slot);
    else if (last && this.tab === 'use' && this.seal) this.sealed(b, s, this.seal);
    else if (at.at === 'files') this.files(b, s);
    else if (at.at === 'file') this.drawer(p, b, s, at.id);
    else if (at.at === 'places') { head('His slots', 'Two steps each, and they stay with the slot, whatever is in it.', 'sharpen'); b.append(this.studied(s)); s.slots.forEach((_, i) => b.append(this.place(s, i, true))); }
    else if (at.at === 'form') { head('His form', 'One at a time. It fills up in a fight.', s.form ? FORMS[s.form].ico : 'hob'); this.forms(b, s, this.now, (to) => this.set(to, to.form ? `He turns into ${FORMS[to.form].name} now.` : 'He stays small.')); }
    else if (at.at === 'sets') this.sets(b, s);
    else if (at.at === 'brief') this.brief(b, s, at.id);
    else if (at.at === 'compare') this.compare(b, s);
    else if (at.slot === -5) { head('His form', `For ${at.side ? 'the second' : 'the first'} set. Nothing changes in the fight.`, 'hob'); this.forms(b, s, this.mock![at.side], (to) => { this.mock![at.side] = to; this.back(); }); }
    else if (at.slot < 0) { head(PLACES[-1 - at.slot], `For ${at.side ? 'the second' : 'the first'} set. Nothing changes in the fight.`, carried(this.mock![at.side])[-1 - at.slot].ico); this.arms(b, s, this.mock![at.side], -1 - at.slot, (to) => { this.mock![at.side] = to; this.back(); }); }
    else { head('Pick one', `For ${at.side ? 'the second' : 'the first'} set. Nothing changes in the fight.`, 'goblin'); const four = this.mock![at.side].four.filter((x, i) => x && i !== at.slot) as string[]; this.cards(b, s, s.known.map((x) => PAGE[x]).filter((q) => !this.mock![at.side].four.includes(q.id)).sort((a, c) => this.suits(c, four) - this.suits(a, four)), four); }
    return p;
  }
  /** How many of a set of skills this one sets up, or is set up by. */
  private suits(p: Page, four: (string | null)[]) { return new Set([...leaves(p).flatMap((t) => meets(p, t, 'leaves', four)), ...wants(p).flatMap((t) => meets(p, t, 'wants', four))]).size; }
  /** What is shown in place of a page while he looks at one slot or through one seal: its name, and the way out of it. */
  private during(title: string, text: string) { const e = make(`<div class="during"><div><b>${title}</b><small>${text}</small></div></div>`); e.append(act('plain', 'Done', () => this.back())); return e; }
  /** One slot: what is in it, what the slot itself has, and everything of his that could go there, each with what it would do to his power. */
  private filling(b: HTMLElement, s: Shelf, i: number) {
    const k = s.slots[i], others = s.slots.filter((x, n) => x && n !== i) as string[];
    b.append(this.during(`${ORD[i]} slot`, k ? `${PAGE[k].name} is in it. Press another to put it there instead.` : 'Empty. Press a skill to put it here.')); if (k) { const l = make('<div class="line-up"></div>'); l.append(this.tile(s, PAGE[k])); b.append(l); }
    b.append(group(k ? 'Put here instead' : 'Put here')); const l = s.known.filter((x) => !s.slots.includes(x)).map((x) => PAGE[x]).sort((a, c) => this.suits(c, others) - this.suits(a, others)); if (l.length) this.cards(b, s, l, others, i); else b.append(note('All he has is on his belt.'));
    b.append(group('The slot itself'), this.place(s, i));
  }
  /** One seal: everything that leaves a foe that way, and everything that hits harder for it. His own first. */
  private sealed(b: HTMLElement, s: Shelf, t: Seal) {
    const name = TIES[t].name, all = PAGES.filter((q) => s.known.includes(q.id) || shown(s, q)), mine = (l: Page[]) => [...l.filter((q) => s.known.includes(q.id)), ...l.filter((q) => !s.known.includes(q.id))];
    b.append(this.during(name, 'Everything that leaves a foe this way, and everything that wants one.'), ways('Seals', SEALS.map((x) => ({ name: TIES[x].name, on: x === t, go: () => this.through(x) }))));
    for (const [title, l] of [[`Leaves it ${name.toLowerCase()}`, all.filter((q) => leaves(q).includes(t))], [`Hits harder when it is ${name.toLowerCase()}`, all.filter((q) => wants(q).includes(t))]] as const) { b.append(group(title)); if (l.length) this.cards(b, s, mine(l)); else b.append(note('Nothing he knows of yet.')); }
  }
  /** What his four do for one another, in a line or two. */
  private reads(s: Shelf) {
    const four = s.slots.filter((k): k is string => !!k && works(k, s.kit.hand)).map((k) => PAGE[k]), names = (l: Page[]) => and(l.map((q) => q.name)), l: string[] = [];
    for (const t of SEALS) { const a = four.filter((q) => leaves(q).includes(t)), w = four.filter((q) => wants(q).includes(t) && !(a.length === 1 && a[0] === q)); if (a.length && w.length) l.push(`<li class="ok"><strong>${TIES[t].name}.</strong> ${names(a)} ${a.length > 1 ? 'set' : 'sets'} it up, ${names(w)} ${w.length > 1 ? 'cash' : 'cashes'} in.</li>`); else if (w.length) l.push(`<li><strong>${TIES[t].name}.</strong> ${names(w)} ${w.length > 1 ? 'want' : 'wants'} it, and nothing on his belt leaves it.</li>`); }
    const st = [...new Set(four.map(stops).filter(Boolean))]; l.push(st.length ? `<li class="ok"><strong>Big moves.</strong> He can stop a ${st.join(' cast and a ')} cast.</li>` : '<li><strong>Big moves.</strong> Nothing on his belt stops one.</li>'); return make(`<ul class="reads">${l.join('')}</ul>`);
  }
  private files(b: HTMLElement, s: Shelf) {
    b.append(front('Goblin', s.fresh.length ? 'He has learnt something. I was there.' : 'All I know, and where I put it.', this.h.him()), make(this.meters(this.worth(this.now)))); const top = make('<div class="cab-top"></div>'), w = s.wanted ? PAGE[s.wanted] : null, pin = s.pinned ? PAGE[s.pinned] : null;
    top.append(b.querySelector('.worth')!); b.append(top);
    if (pin) { const at = siteOf(pin)!; b.append(but('bk-card cross lv2', `<span class="medal wax"></span><span><small>He is after</small><b>${REGIONS.find((r) => r.id === at.place)!.name}, depth ${at.depth}</b><small class="bk-quip">${SKILLS[pin.skill].rumour}</small></span>`, () => this.lead(pin.id))); }
    if (w) b.append(but('bk-card cross lv2', `${worn(w, 'on')}<span><small>Working towards</small><b>${w.name}</b><small>${many(stepsLeft(s, w.id), 'point')} to go</small></span>`, () => this.lead(w.id)));
    const g = make('<div class="chest"></div>'); b.append(group('Drawers', `${s.kept.length} of ${KEPT} kept open`));
    for (const f of FILE_IDS.filter((k) => open(s, k))) { const own = inFile(f).filter((p) => s.known.includes(p.id)), fresh = own.filter((p) => s.fresh.includes(p.id)).length, side = this.side(s), here = this.wide && side.at === 'file' && side.id === f && this.here.at === 'files' || (this.here.at === 'file' && this.here.id === f), up = awake(s, f); g.append(but(`bk-card drawer lv2${own.length ? '' : ' no'}${here ? ' next' : ''}${up ? ' up' : ''}`, `${medal(FILES[f].ico, here ? 'on' : own.length ? 'ready' : 'cool')}<span><b>${FILES[f].name}</b><small>${own.length ? many(own.length, 'skill') : f === 'hob' ? 'For when he turns' : 'None yet'}${up ? ', kept open' : ''}</small></span>${fresh ? `<em>${fresh} new</em>` : ''}${foldersOf(f).some((l) => this.can(s, l.id)) ? stud : ''}`, () => { if (this.wide && this.here.at === 'files') { this.beside = { at: 'file', id: f }; this.picked = null; this.slot = -1; this.seal = null; this.draw(); } else this.go({ at: 'file', id: f }); })); }
    b.append(g, group('How his four work together'), this.reads(s), group('What else makes him stronger')); const h = make('<div class="chest"></div>'); const ready = s.places.some((n) => s.notes >= placeCost(n) && n < PLACE_TOP); h.append(but('bk-card drawer lv2', `${medal('sharpen')}<span><b>His slots</b><small>${s.places.every((n) => n === PLACE_TOP) ? 'As good as they get' : `${s.places.reduce((a, n) => a + n - 1, 0)} of ${4 * (PLACE_TOP - 1)} steps, ${many(s.notes, 'note')}`}</small></span>${ready ? '<em class="pt">Ready</em>' : ''}`, () => this.go({ at: 'places' }))); if (FORM_IDS.length) h.append(but('bk-card drawer lv2', `${medal(s.form ? FORMS[s.form].ico : 'hob', s.form ? 'ready' : 'cool')}<span><b>His form</b><small>${s.form ? FORMS[s.form].name : 'None yet'}</small></span>`, () => this.go({ at: 'form' }))); b.append(h);
  }

  /** Whether a point would unlock something in a folder now. */
  private can(s: Shelf, limb: string) { const n = upNext(s, limb); return spare(s) > 0 && n < LINE[limb].length && standing(s, limb, n) === 'next'; }
  /** Tabs along the top of a drawer, one to a folder. */
  private dividers(b: HTMLElement, list: { name: string; small?: string; open?: boolean; on: boolean; go: () => void }[]) {
    const n = list.length, per = this.wide ? n : this.root.clientWidth < 330 ? (n === 4 ? 2 : Math.min(n, 3)) : n > 4 ? 3 : Math.max(2, n); b.append(folders('Folders', list.map((x) => ({ name: x.name, note: x.small, ready: x.open, on: x.on, go: x.go })), per));
  }
  /** One drawer: its folders side by side, and the open one's cards from top to bottom. */
  private drawer(p: HTMLElement, b: HTMLElement, s: Shelf, id: FileId) {
    const F = FILES[id], list = foldersOf(id), at = LIMBS[this.left.get(id) ?? list[0].id], line = LINE[at.id], n = upNext(s, at.id), filed = inFile(id).filter((q) => folderOf(q.id) === at.id && q.from !== 'tree'), born = filed.filter((q) => q.from === 'always'), did = filed.filter((q) => q.from !== 'always' && s.known.includes(q.id)), asked = filed.filter((q) => ASKS[q.id] && !s.known.includes(q.id)), more = filed.length - born.length - did.length - asked.length;
    p.classList.add('drawn'); b.append(front(F.name, F.about, F.ico)); this.dividers(b, list.map((l) => ({ name: folderName(l.id), small: LINE[l.id].length ? `${takenIn(s, { ...l, limbs: [] })} of ${LINE[l.id].length}` : many(inFile(id).filter((q) => folderOf(q.id) === l.id && (q.level || s.known.includes(q.id))).length, 'skill'), open: this.can(s, l.id), on: l === at, go: () => { this.left.set(id, l.id); this.picked = null; this.hush(); this.scrolls.delete(this.here); this.root.querySelector('.page:last-of-type .leafs')!.scrollTop = 0; this.draw(); } })));
    const about = at.about;
    const grip = gripOf(at.id); if (about || grip) { const fits = !grip || gripHeld(s.kit.hand) === grip, w = grip && s.things.find((h) => ITEMS[h].place === 'hand' && gripHeld(h) === grip), e = make(`<div class="instead"><p>${[about, grip ? `Works with ${GRIPS[grip].needs}${fits ? ', as he has now' : ''}.${!fits && !w ? ' He has none yet.' : ''}` : ''].filter(Boolean).join(' ')}</p></div>`); if (!fits && w) e.append(act('plain', `Take up the ${ITEMS[w].name}`, () => { const to = { ...this.now, kit: { ...s.kit, hand: w } }; this.set(to, this.wearing(this.now, to)); })); b.append(e); }
    const rungs = line.some((e) => 'rung' in e), up = awake(s, id);
    if (Object.values(LINE).some((l, n) => treeOf(Object.keys(LINE)[n]) === id && l.some((e) => 'rung' in e))) { const full = !up && s.kept.length >= KEPT, k = make(`<div class="instead keep"><p>${up ? 'Kept open: its habits are at work.' : `Shut: its habits sleep, its skills work all the same.${full ? ` ${and(s.kept.map((f) => FILES[f].name))} are open, and ${KEPT} is all he can keep.` : ''}`}</p></div>`); k.append(act(up ? 'text' : 'plain', up ? 'Shut it' : 'Keep it open', () => { const was = [...s.kept]; if (!keep(s, id)) return; this.h.keep(); this.draw(); this.say(up ? `${F.name} shut. Its habits sleep.` : `${F.name} kept open. Its habits are at work.`, () => { s.kept = was; this.h.keep(); this.draw(); }); }, { off: full })); b.append(k); }
    const g = make('<div class="line-up"></div>'), rumours = sealedIn(s, at.id); for (const q of born) g.append(s.known.includes(q.id) ? this.tile(s, q, q.level! > 1 ? 'He has it' : 'Born with it') : this.tile(s, q)); line.forEach((e, i) => { if ('skill' in e) g.append(this.entry(s, at.id, e, i, n)); }); for (const q of did) g.append(this.tile(s, q, q.where)); for (const q of asked) g.append(this.tile(s, q)); for (const q of rumours) g.append(this.rumour(s, q));
    if (g.children.length) b.append(group('Skills', 'He wears four'), g); const hidden = more - rumours.length; if (hidden > 0) b.append(make(`<p class="bk-note">${hidden} more in here, further off.</p>`));
    if (rungs) { const h = make(`<div class="line-up habits${up ? '' : ' asleep'}"></div>`); line.forEach((e, i) => { if ('rung' in e) h.append(this.entry(s, at.id, e, i, n)); }); b.append(group('Habits', up ? 'Always on, while this drawer is open' : 'Asleep: drawer shut'), h); }
  }
  /** A skill he has not got and cannot buy, known only by where it is and what is said of it. He can pin one, to keep it in sight. */
  private rumour(s: Shelf, p: Page) {
    const at = siteOf(p)!, on = s.pinned === p.id, e = make(`<article class="bk-card mc no sealed" data-card="${p.id}"><div class="face"><span class="medal wax"></span><span><b>Sealed</b><small class="bk-state">Skill. ${REGIONS.find((r) => r.id === at.place)!.name}, depth ${at.depth}</small><small class="bk-quip">${SKILLS[p.skill].rumour}</small></span></div></article>`);
    e.append(act(on ? 'text' : 'plain', on ? 'Unpin' : 'Pin it', () => { s.pinned = on ? null : p.id; this.h.keep(); this.draw(); if (!on) this.say('Pinned. It is on the first page of the cabinet now.'); })); return e;
  }
  /** The seals on a skill, lit where something on his belt answers them. */
  private seals(s: Shelf, p: Page, go = false) {
    const l = [...leaves(p).map((t) => [t, 'leaves'] as const), ...wants(p).map((t) => [t, 'wants'] as const)], e = make('<span class="seals"></span>');
    for (const [t, way] of l) e.append(seal(`${way === 'leaves' ? 'Leaves' : 'Wants'} ${TIES[t].name.toLowerCase()}`, meets(p, t, way, s.slots).length > 0, go ? () => this.through(t) : undefined)); const c = stops(p); if (c) e.append(seal(`Stops ${c}`, false)); return e;
  }
  /** A card for a skill, his or not. Pressed, it opens where it lies and says everything about itself. In a slot's list, pressing it puts it there. */
  private tile(s: Shelf, p: Page, how = '', slot = -1) {
    const own = s.known.includes(p.id), on = s.slots.includes(p.id), idle = own && !works(p.id, s.kit.hand), wide = this.picked === p.id, left = own || p.from !== 'tree' ? 0 : stepsLeft(s, p.id);
    const e = make(`<article class="bk-card mc ${own ? 'his' : 'no'}${on ? ' on' : ''}${wide ? ' open' : ''}" data-skill="${p.id}" data-card="${p.id}"></article>`), state = [KINDS[kindOf(p)].name, on ? 'On his belt' : own ? how : s.wanted === p.id ? 'Wanted' : left ? `${many(left, 'point')} away` : ASKS[p.id] ? `To learn it: ${ASKS[p.id]}` : p.where].filter(Boolean).join('. ');
    const face = but('face', `${worn(p, on ? 'on' : own ? 'ready' : 'cool', s.uses[p.id])}<span><b>${p.name}</b>${s.fresh.includes(p.id) ? '<em>new</em>' : ''}<small class="bk-state">${state}</small><small>${p.text}</small>${idle ? `<small class="bk-bad">Needs ${GRIPS[needs(p.id)!].needs}</small>` : ''}</span>`, () => (slot >= 0 && own && !on ? this.put(p.id, slot) : this.pick(p.id)), slot >= 0 ? undefined : wide);
    if (leaves(p).length || wants(p).length || stops(p)) face.lastElementChild!.append(this.seals(s, p)); e.append(face); if (wide) e.append(this.detail(s, p)); return e;
  }
  /** Everything about one skill, under its own card: what kind it is, where it came from, what it leaves and wants, how far it has grown, and what putting it on would do. */
  private detail(s: Shelf, p: Page) {
    const own = s.known.includes(p.id), on = s.slots.includes(p.id), e = make('<div class="detail"></div>'), uses = s.uses[p.id] ?? 0, m = markOf(uses), K = KINDS[kindOf(p)], add = (html: string) => { const x = make(html); e.append(x); return x; };
    if (this.won === p.id) add(`<p class="won">Unlocked. ${on ? 'It went into his empty slot.' : 'He has it now.'}</p>`);
    if (p.line) add(`<p class="bk-quip">${p.line}</p>`);
    add(`<p><strong>${K.name}.</strong> ${K.does} ${own ? `${FROMS[p.from]}${p.from === 'always' || p.from === 'tree' ? '' : `: ${p.where.replace('From ', '')}`}.` : p.from === 'tree' ? `In the ${FILES[p.file].name} drawer, ${folderName(folderOf(p.id))}.` : `${p.where}.`}</p>`);
    // what it leaves and what it wants: pressing one gathers everything that shares it, here
    if (leaves(p).length || wants(p).length) { const why = [...leaves(p).map((t) => { const l = meets(p, t, 'leaves', s.slots); return l.length ? `${and(l.map((q) => q.name))} ${l.length > 1 ? 'hit' : 'hits'} harder on a ${TIES[t].name.toLowerCase()} foe.` : `Nothing on his belt uses a ${TIES[t].name.toLowerCase()} foe yet.`; }), ...wants(p).map((t) => { const l = meets(p, t, 'wants', s.slots); return l.length ? `${and(l.map((q) => q.name))} ${l.length > 1 ? 'leave' : 'leaves'} the foe ${TIES[t].name.toLowerCase()} for it.` : `Nothing on his belt leaves a foe ${TIES[t].name.toLowerCase()}.`; })]; e.append(this.seals(s, p, true)); add(`<p class="why">${why.join(' ')}</p>`); }
    if (own) { const kn = knackOf(p.skill), next = MARKS[m]; add(`<div class="grown"><p><b>Mark ${m}</b> of ${MARKS.length}. Used ${uses.toLocaleString('en-GB')} times${next ? `, ${(next - uses).toLocaleString('en-GB')} more to the next` : ''}. Every mark readies it a little sooner.</p><ol>${TWISTS[p.skill] ? `<li class="${m >= TWIST_AT ? 'got' : ''}"><b>${TWIST_AT}</b><span><strong>A twist.</strong> One of two ways to bend it. Changing it is free.</span></li>` : ''}${kn ? `<li class="${m >= KNACK_AT ? 'got' : ''}"><b>${KNACK_AT}</b><span><strong>${kn.name}.</strong> ${kn.text}</span></li>` : ''}<li class="${m >= MARKS.length ? 'got' : ''}"><b>${MARKS.length}</b><span><strong>Gilded.</strong> Its medal is framed in gold.</span></li></ol></div>`); }
    if (own && on) e.append(...this.h.more(p.id));
    const f = make('<div class="bk-acts"></div>');
    if (own && !on && !this.into(this.now, p.id, 0)) add(`<p class="ask">Needs ${GRIPS[needs(p.id)!].needs}, and he has none yet.</p>`);
    else if (own && !on) {
      const now = this.worth(this.now), to = s.slots.map((_, i) => this.into(this.now, p.id, i)!), all = to.map((w) => this.worth(w)), best = all.reduce((a, w, i) => (w.power > all[a].power ? i : a), 0), out = s.slots[best], his = out ? s.uses[out] ?? 0 : 0, box = add(`<div class="swapped"><small>Best in ${out ? `place of ${PAGE[out].name}` : 'his empty slot'}</small>${this.meters(all[best], now, true)}</div>`);
      if (out && m < markOf(his)) { const v = this.worth(to[best], 'all', (k) => (k === p.id ? his : s.uses[k] ?? 0)).power; if (!same(v, all[best].power) && v > all[best].power) box.append(make(`<small>He has not practised it much. With as much as ${PAGE[out].name}: power ${num('power', v)}.</small>`)); }
      const arm = this.wearing(this.now, to[best]); if (arm) box.append(make(`<small class="bk-bad">${arm}</small>`));
      f.append(act('gold', 'Put it there', () => this.put(p.id, best), { note: 'or press a slot below' })); const l = folderOf(p.id), last = LINE[l]?.[upNext(s, l) - 1]; if (last && 'skill' in last && last.skill === p.id) f.append(act('text', 'Give it back, get 1 point', () => this.give(l)));
    } else if (own) add('<p class="ask">On his belt. Press another of his four to trade places.</p>');
    else if (p.from === 'tree') { const limb = folderOf(p.id), i = LINE[limb].findIndex((x) => 'skill' in x && x.skill === p.id), next = standing(s, limb, i) === 'next', left = stepsLeft(s, p.id);
      if (!next && s.wanted !== p.id) f.append(act('gold', left <= spare(s) ? `Unlock it and what comes before: ${many(left, 'point')}` : `Work towards it: ${many(left, 'point')}`, () => this.want(p.id))); if (s.wanted === p.id) f.append(act('plain', 'Stop working towards it', () => this.want(null)));
      if (this.slot >= 0 || this.seal) f.append(act('plain', 'Open its drawer', () => this.folder(limb))); }
    if (f.children.length) e.append(f); return e;
  }
  /** One card in a folder's line. */
  private entry(s: Shelf, limb: string, e: Entry, i: number, n: number): HTMLElement {
    const st = standing(s, limb, i); if ('skill' in e && st === 'his') return this.tile(s, PAGE[e.skill], 'He has it');
    const g = 'rung' in e ? LIMBS[limb].rungs[e.rung] : null, p = 'skill' in e ? PAGE[e.skill] : null, kind = p ? KINDS[kindOf(p)].name : 'Habit', his = st === 'his', next = st === 'next', why = his ? (awake(s, treeOf(limb)) ? 'At work' : 'Asleep') : next ? 'Next' : `After ${(st as { after: string }).after}${(st as { folder?: string }).folder ? `, in ${(st as { folder?: string }).folder}` : ''}`;
    const art = p ? worn(p, 'cool') : '<span class="pip"></span>', c = make(`<article class="bk-card mc ${his ? 'his' : next ? 'next' : 'no'}${p && this.picked === p.id ? ' open' : ''}" data-card="${limb}:${i}"></article>`), text = `${art}<span><b>${p ? p.name : g!.name}</b><small class="bk-state">${kind}. ${why}</small><small>${p ? p.text : g!.text}</small>${g?.price ? `<small class="bk-bad">${butHe(g.price)}</small>` : ''}${g?.line ? `<small class="bk-quip">${g.line}</small>` : ''}</span>`;
    if (p) { c.dataset.skill = p.id; c.append(but('face', text, () => this.pick(p.id), this.picked === p.id)); } else c.append(make(`<div class="face">${text}</div>`));
    if (next) c.append(this.key(s, limb)); else if (his && i === n - 1) c.append(act('text', 'Give back', () => this.give(limb))); if (p && this.picked === p.id) c.append(this.detail(s, p)); return c;
  }
  /** The gold button that spends a point. */
  private key(s: Shelf, limb: string) { const can = spare(s) > 0; return act('gold', can ? 'Unlock' : 'Locked', () => this.spend(limb), { note: can ? '1 point' : 'Needs 1 point', off: !can }); }
  private spend(limb: string) {
    const s = this.h.get(), was = structuredClone(s), i = upNext(s, limb), e = unlock(s, limb); if (!e) { this.say('He has no points left. He gets one every level.'); return; } this.hush(); const left = spare(s), skill = 'skill' in e ? e.skill : null; this.h.keep(); this.picked = skill; this.won = skill; this.just = skill ?? `${limb}:${i}`; this.draw();
    if (!skill) this.say(`<b>${entryName(limb, e)} is his.</b> ${many(left, 'point')} left.`, () => { Object.assign(s, was); this.picked = null; this.h.keep(); this.draw(); });
  }
  private give(limb: string) { const s = this.h.get(), was = structuredClone(s), why = stuck(s, limb); if (why) { this.say(why); return; } const name = entryName(limb, LINE[limb][upNext(s, limb) - 1]); giveBack(s, limb); this.picked = null; this.h.keep(); this.draw(); this.say(`${name} given back. ${many(spare(s), 'point')} to spend.`, () => { Object.assign(s, was); this.h.keep(); this.draw(); }); }

  /** Everything he could have in one place, and what each would do to his power. */
  private arms(b: HTMLElement, s: Shelf, set: Set4, place: number, go: (to: Set4, name: string) => void) {
    const foe = this.here.at === 'choose' ? this.against : 'all', now = this.worth(set, foe).power, spot = SPOTS4[place], kind = placeOfSpot(spot), own = s.things.filter((k) => ITEMS[k].place === kind), wearing = set.kit[spot];
    const groups: [string, ItemId[]][] = place ? [['With a skill', own.filter((k) => ITEMS[k].rest)], ['Always at work', own.filter((k) => !ITEMS[k].rest)]] : (['one', 'two', 'fist'] as const).map((g) => [GRIPS[g].name, own.filter((k) => gripHeld(k) === g)]);
    for (const [title, l] of groups) { b.append(group(title)); if (!l.length) { b.append(note('Nothing yet.')); continue; } const box = make('<div class="cards"></div>');
      for (const id of l) { const it = ITEMS[id], to: Set4 = { ...set, kit: putOn(set.kit, spot, id) }, on = wearing === id, v = on ? now : this.worth(to, foe).power, idle = place ? [] : set.four.filter((k) => k && !works(k, id)).map((k) => PAGE[k!].name);
        box.append(but(`bk-card card his${on ? ' on' : ''}`, `${medal(itsIco(it), on ? 'on' : 'ready')}<span><b>${it.name}</b><small><strong>${it.gives}.</strong> ${it.says}${it.rest ? ` Rests ${it.rest} seconds.` : ''}</small>${on ? '<small class="bk-state">In use</small>' : ''}${s.broken.includes(id) ? '<small class="bk-bad">Broken. It gives him nothing until it is mended</small>' : ''}${idle.length ? `<small class="bk-bad">${idle.join(' and ')} would do nothing</small>` : ''}</span>${on ? '' : `<u class="${same(v, now) ? '' : v > now ? 'up' : 'down'}">${same(v, now) ? 'Same' : `${v > now ? '+' : '−'}${Math.round(Math.abs(v - now))}`}</u>`}`, () => { if (!on) go(to, `${it.name} on`); })); } b.append(box); }
  }

  /** What he can turn into, and where the rest are learnt. */
  private forms(b: HTMLElement, s: Shelf, set: Set4, go: (to: Set4) => void) {
    const his = FORM_IDS.filter((f) => canTurn(s, f)), box = make('<div class="cards"></div>');
    for (const f of [...his, null]) { const F = f && FORMS[f], on = set.form === f; if (!f && !his.length) continue;
      box.append(but(`bk-card card his${on ? ' on' : ''}`, `${medal(F ? F.ico : 'goblin', on ? 'on' : 'ready')}<span><b>${F ? F.name : 'None'}</b><small>${F ? `${F.fills} ${F.does}` : 'He stays the size he is.'}</small>${F?.skills ? `<small><strong>${F.skills.map((k) => k[0]).join(', ')}.</strong></small>` : ''}${F?.price ? `<small class="bk-bad">${butHe(F.price)}</small>` : ''}${on ? '<small class="bk-state">In use</small>' : ''}</span>`, () => { if (!on) go({ ...set, form: f }); })); }
    if (his.length) b.append(box); const chosen = set.form && FORMS[set.form];
    if (chosen?.skills) { b.append(group(`All he can do as a ${chosen.name}`)); const l = make('<div class="line-up"></div>'); for (const [n, x, kind, seal] of chosen.skills) l.append(make(`<article class="bk-card mc no"><div class="face">${plate(kind, medal(chosen.ico, 'cool'))}<span><b>${n}</b><small>${x}</small><small class="bk-state">${KINDS[kind].name}${seal ? `. ${seal}` : ''}</small></span></div></article>`)); b.append(l); }
    if (set.form && this.here.at === 'form') { b.append(group('When it is full')); const v = ways('When it is full', (Object.keys(AUTO) as Shelf['auto'][]).map((k) => ({ name: AUTO[k], on: s.auto === k, go: () => { s.auto = k; this.h.keep(); this.draw(); } }))); b.append(v, note(`${s.auto === 'tap' ? 'It waits until you press the medal over his head.' : s.auto === 'every' ? 'He turns by himself whenever it is full.' : 'He turns by himself against bosses. Any other time it waits for you.'}`)); }
    b.append(note('Power counts the form he wears, turning whenever the medal is full.')); const rest = FORM_IDS.filter((f) => !canTurn(s, f)); if (!rest.length) return; b.append(group('Not his yet')); const far = make('<div class="cards"></div>');
    for (const f of rest) { const F = FORMS[f]; far.append(make(`<div class="bk-card branch no lv2">${medal(F.ico, 'cool')}<span><b>${F.name}</b><small class="bk-state">${F.where}</small><small>${F.fills} ${F.does}</small>${F.price ? `<small class="bk-bad">${butHe(F.price)}</small>` : ''}</span></div>`)); } b.append(far);
  }

  // ---- the places themselves
  private studied(s: Shelf) { return make(`<p class="notes"><b>${s.notes}</b> study notes. Bosses and people teach him more.</p>`); }
  private place(s: Shelf, i: number, named = false) {
    const n = s.places[i], cost = placeCost(n), k = s.slots[i], short = s.notes < cost, e = make(`<section class="bk-card place">${named ? medal(k ? PAGE[k].ico : '') : ''}<div><b>${named ? `${['First', 'Second', 'Third', 'Fourth'][i]} slot` : 'This slot'}</b><small>${named && k ? `${PAGE[k].name} is in it.` : 'Whatever he puts here gets what the slot has.'}</small></div></section>`), body = e.lastElementChild!;
    for (const [at, b] of Object.entries(BREAKS)) body.append(make(`<small class="got${n >= +at ? '' : ' next'}"><strong>${b.name}.</strong> ${b.does}</small>`));
    if (n < PLACE_TOP) { const b = act(short ? 'plain' : 'gold', `${BREAKS[n + 1].name}: ${cost} notes`, () => { const was = this.worth(this.now).power; if (raise(s, i)) { this.h.keep(); this.draw(); this.say(`${BREAKS[n + 1].does} Power ${num('power', was)} to ${num('power', this.worth(this.now).power)}.`); } else this.say(`He has ${many(s.notes, 'note')}. The next boss teaches him more.`); }); const a = make('<div class="bk-acts"></div>'); a.append(b); body.append(a); }
    return e;
  }

  // ---- loadouts
  private wear(to: Set4) { this.set(to, 'Skills, gear, form and open drawers changed.'); }
  /** A kept set, less a form he has since given back. */
  private kept(k: Loadout): Set4 | null { return k.four && { four: k.four, kit: k.kit, form: hisForm(this.h.get(), k.form), kept: k.kept }; }
  private row(x: Set4, on = false) {
    const cell = (ico: string, name: string, state: 'on' | 'ready' | 'cool') => `<span>${medal(ico, state)}<small>${name}</small></span>`;
    return `<div class="row4">${x.four.map((k) => cell(k ? PAGE[k].ico : '', k ? PAGE[k].name : 'Empty', k && !works(k, x.kit.hand) ? 'cool' : on ? 'on' : 'ready')).join('')}</div><div class="row4 carried">${carried(x).map((c) => cell(c.ico, c.name, c.skill ? 'ready' : 'cool')).join('')}</div>${x.form ? `<div class="as">${medal(FORMS[x.form].ico, on ? 'on' : 'ready')}<small>Turns into <b>${FORMS[x.form].name}</b></small></div>` : ''}`;
  }
  private kit(s: Shelf, i: number) {
    const k = this.h.sets[i], own = this.kept(k), on = !!own && like(own, this.now), w = own && this.worth(own, k.boss ?? 'all'), e = make(`<article class="bk-card four${on ? ' his on' : ''}"><header><b>${k.boss ? BRIEFS[k.boss].name : k.name}</b>${w ? `<i>Power ${num('power', w.power)}${k.boss ? ' here' : ''}</i>` : ''}</header>${own ? this.row(own, on) : '<p>Nothing kept.</p>'}</article>`), a = make('<div class="bk-acts"></div>');
    if (on) a.append(make('<p>In use now</p>')); else if (own) a.append(act('gold', 'Use it', () => this.wear(own)), act('plain', 'Compare', () => { this.mock = [this.now, own]; this.against = k.boss ?? 'all'; this.go({ at: 'compare' }); }));
    if (!on) a.append(act('plain', k.four ? 'Replace with his four' : 'Keep his four here', () => { const was = [k.four, k.kit, k.form, k.kept] as const; Object.assign(k, this.now); this.h.keep(); this.draw(); this.say('Kept, gear, form, open drawers and all.', () => { [k.four, k.kit, k.form, k.kept] = was; this.h.keep(); this.draw(); }); }));
    if (k.boss && this.here.at !== 'brief') a.append(act('plain', 'Brief', () => this.go({ at: 'brief', id: k.boss! }))); e.append(a); return e;
  }
  private sets(b: HTMLElement, s: Shelf) {
    const now = make(`<article class="bk-card four now"><header><b>Now</b></header>${this.row(this.now, true)}${this.meters(this.worth(this.now))}<small>A full bar is enough for ${BRIEFS[placeOf(this.h.body()).boss as BossId].name}.</small></article>`), a = make('<div class="bk-acts"></div>'); a.append(act('gold', 'Try something against it', () => { this.mock = [this.now, this.now]; this.against = 'all'; this.go({ at: 'compare' }); })); now.append(a); b.append(front('Goblin', 'Everything he is, kept in sets. Changing sets is free.', this.h.him()), now, group('Kept'));
    this.h.sets.forEach((k, i) => { if (!k.boss) b.append(this.kit(s, i)); }); b.append(group('For bosses')); this.h.sets.forEach((k, i) => { if (k.boss) b.append(this.kit(s, i)); });
  }
  private compare(b: HTMLElement, s: Shelf) {
    const other = this.h.sets.map((k) => this.kept(k)).find((k) => k && !like(k, this.now)); this.mock ??= [this.now, other ?? this.now]; const m = this.mock, [x, y] = m.map((f) => this.worth(f, this.against));
    b.append(front('Side by side', 'Press any skill to try another. Nothing changes in the fight.', 'fight')); b.append(ways('Against', (['all', ...BOSS_IDS] as Against[]).map((g) => ({ name: g === 'all' ? 'In general' : BRIEFS[g].name.replace('The ', ''), on: this.against === g, go: () => { this.against = g; this.draw(); } })), true));
    const t = make('<div class="versus"></div>'); m.forEach((f, side) => { const c = make(`<div class="bk-card side"><b>${side ? 'Second' : 'First'}</b></div>`); f.four.forEach((k, slot) => { const other = m[1 - side].four.includes(k), idle = !!k && !works(k, f.kit.hand); c.append(but(other ? '' : 'odd', `${medal(k ? PAGE[k].ico : '', idle ? 'cool' : other ? 'ready' : 'on')}<span>${k ? PAGE[k].name : 'Empty'}${idle ? `<small>${GRIPS[needs(k!)!].name}</small>` : ''}</span>`, () => this.go({ at: 'choose', side: side as 0 | 1, slot }))); }); const mine = carried(f), theirs = carried(m[1 - side]), bag = make('<div class="bag"></div>'); mine.forEach((q, n) => { const b2 = but(theirs[n].name === q.name ? '' : 'odd', medal(q.ico, theirs[n].name === q.name ? (q.skill ? 'ready' : 'cool') : 'on'), () => this.go({ at: 'choose', side: side as 0 | 1, slot: -1 - n })); b2.setAttribute('aria-label', `${PLACES[n]}: ${q.name}`); bag.append(b2); }); const F = f.form && FORMS[f.form], b3 = but(`as${m[1 - side].form === f.form ? '' : ' odd'}`, `${medal(F ? F.ico : 'goblin', F ? (m[1 - side].form === f.form ? 'ready' : 'on') : 'cool')}<span>${F ? F.name : 'No form'}</span>`, () => this.go({ at: 'choose', side: side as 0 | 1, slot: -5 })); bag.append(b3); c.append(bag); const on = like(f, this.now); c.append(on ? make('<p>In use now</p>') : act('gold', 'Use these', () => this.wear(f))); t.append(c); }); b.append(t);
    b.append(make(`<table class="chart"><tbody>${(['power', ...PARTS] as const).map((k) => { const top = Math.max(x[k], y[k], 0.01), win = same(x[k], y[k]) ? 0 : x[k] > y[k] ? 1 : 2; return `<tr class="${k}"><td class="${win === 1 ? 'win' : ''}"><b>${num(k, x[k])}</b><i><s style="width:${(x[k] / top) * 100}%"></s></i></td><th>${PART[k]}</th><td class="${win === 2 ? 'win' : ''}"><b>${num(k, y[k])}</b><i><s style="width:${(y[k] / top) * 100}%"></s></i></td></tr>`; }).join('')}</tbody></table>`), this.how());
  }
  private how() { return make(`<p class="bk-note how">Damage and sustain are per second. Defence is how much he could soak up. All of it comes from fighting it out, six times over. Forms are not counted yet.</p>`); }
  private chosen(id: string) { const h = this.here; if (h.at !== 'choose' || !this.mock) return; const to = this.into(this.mock[h.side], id, h.slot); if (!to) { this.say(`${PAGE[id].name} needs ${GRIPS[needs(id)!].needs}, and he has none.`); return; } const said = this.wearing(this.mock[h.side], to); this.mock[h.side] = to; this.back(); if (said) this.say(said); }
  private brief(b: HTMLElement, s: Shelf, id: BossId) {
    const B = BRIEFS[id], i = this.h.sets.findIndex((k) => k.boss === id), kept = this.kept(this.h.sets[i]), on = !!kept && like(kept, this.now);
    b.append(front(B.name, B.says, 'boss'), make(`<ul class="does">${doesNow(this.h.body(), id).map((d) => `<li>${d}</li>`).join('')}</ul>`), make(`<blockquote>${B.word}</blockquote>`), group(`His four, against ${B.name.replace('The ', 'the ')}`));
    b.append(make(`<article class="bk-card four now">${this.row(this.now, true)}${this.meters(this.worth(this.now, id))}</article>`)); b.append(group('Kept for this fight'), this.kit(s, i)); if (!this.h.waiting(id)) return; const a = make('<div class="bk-acts end"></div>'); a.append(act('gold', on || !kept ? 'Fight it now' : 'Fight it with the kept four', () => { if (kept && !on) this.wear(kept); this.h.meet(); })); b.append(a);
  }

  /** A list of skills. slot: the slot they are being picked for, so each says what it would do there and pressing it puts it there. */
  private cards(b: HTMLElement, s: Shelf, list: Page[], _beside?: string[], slot = -1) {
    const g = make('<div class="line-up"></div>'), wait: [HTMLElement, string][] = [];
    for (const p of list) { const c = this.tile(s, p, '', this.here.at === 'choose' ? -1 : slot); g.append(c); if (s.known.includes(p.id) && !s.slots.includes(p.id) && slot >= 0) wait.push([c, p.id]); } b.append(g);
    // what each would do in that place, a few at a time so that the page never stops
    if (wait.length) { const mine = this.run, now = this.worth(this.now).power, some = () => { if (mine !== this.run) return; const t0 = performance.now(); while (wait.length && performance.now() - t0 < 10) { const [c, k] = wait.shift()!, to = this.into(this.now, k, slot); if (!to) continue; const v = this.worth(to).power; c.append(make(`<u class="${same(v, now) ? '' : v > now ? 'up' : 'down'}">${same(v, now) ? 'Same' : `${v > now ? '+' : '−'}${Math.round(Math.abs(v - now))}`}</u>`)); } if (wait.length) setTimeout(some, 0); }; setTimeout(some, 60); }
  }

  // ---- working towards one thing
  private want(id: string | null) {
    const s = this.h.get(), was = structuredClone(s), news = want(s, id), spent = spare(was) - spare(s); this.h.keep(); if (news.length) { this.learnt(news); return; } this.draw();
    this.say(id ? `Working towards ${PAGE[id].name}. His points go there by themselves.${spent ? ` ${many(spent, 'point')} spent on the way.` : ''}` : `He has stopped working towards ${was.wanted ? PAGE[was.wanted].name : 'it'}.`, () => { Object.assign(s, was); this.h.keep(); this.draw(); });
  }
  private learnt(news: string[]) { const k = news[news.length - 1]; this.open = true; this.folder(folderOf(k)); this.picked = k; this.just = k; this.won = k; this.draw(); }
  /** Something out in the world has taught him one. */
  taught(id: string) { const s = this.h.get(); if (learn(s, id)) { this.h.keep(); this.learnt([id]); } }
}
