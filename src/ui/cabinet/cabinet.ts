import { chips, sign } from '../kit';
import { Sheet, hash, ramp } from '../look/dots';
import { ACTIVE, BREAKS, BRIEFS, type BossId, FILES, FILE_IDS, type FileId, FORMS, FORM_IDS, FROMS, GRIPS, GRIP_OF, GROWS, type Hand, LIMBS, type Limb, PAGE, PAGES, PLACE_TOP, THINGS, WORN, type Page, type Shelf, type Step, TIES, TIE_IDS, TREES, WISHES, answers, built, canTurn, fileOf, find, fits, gearSkills, giveRung, goes, gripOf, handFor, handName, held, hisForm, homeOf, inFile, learn, met, needs, open, packed, pathIn, pathTo, placeCost, playedBy, raise, reached, settle, shown, spare, stepsLeft, takeRung, takenIn, total, treeOf, under, upOf, want, withIn, work, working, works } from '../../sim/library';
import { type Against, BOSS_IDS, PLACE_GAIN, type Worth, measure } from '../../sim/measure';
import { WEAPONS, markOf } from '../../sim/data';
import type { State } from '../../sim/engine';
import type { TemperId } from '../../sim/roots';

/* Two halves, and nothing is in both. Use is the filing cabinet: skills he has, for picking his four. Learn is the trees: what he could have next.
   Everything scrolls one way and every branch is a page. The bar at the thumb is the game's own four places, and all of this is behind Goblin: its first page has Use, Learn and Loadouts along the top, and the top of every page below says where it is and goes back. This file only shows things: the rules are in
   sim/library.ts, and what four skills are worth comes from sim/measure.ts. */
const make = <T extends HTMLElement = HTMLElement>(html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as T; };
const medal = (ico: string, state: 'ready' | 'cool' | 'on' = 'ready') => `<span class="medal"><canvas class="chip" data-id="${ico}" data-state="${state}"></canvas></span>`;
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const but = (cls: string, html: string, go: () => void, on?: boolean) => { const b = make<HTMLButtonElement>(`<button class="${cls}"${on === undefined ? '' : ` aria-pressed="${on}"`}>${html}</button>`); b.onclick = go; return b; };

/** A price, said as one. */
const butHe = (t: string) => `But ${t[0].toLowerCase()}${t.slice(1)}`;
type Tab = 'use' | 'learn' | 'sets';
type Four = (string | null)[];
/** Four skills and the weapon they go with. */
export interface Set4 { four: Four; hand: Hand; /** His coat, and two from his sack. */ worn: Four; /** What he turns into. */ form: TemperId | null }
const like = (a: Set4, b: Set4) => a.hand === b.hand && a.form === b.form && a.worn.every((x, i) => x === b.worn[i]) && a.four.every((x, i) => x === b.four[i]);
const gripIco = (h: Hand) => (h === 'knuckles' ? 'fight' : h === 'jotunn' ? 'club' : h);
/** The four things he carries: what each is called, its picture, and what it brings. */
const carried = (x: Set4) => { const k = gearSkills(x.hand, x.worn); return [{ name: handName(x.hand), ico: gripIco(x.hand), skill: k[0], always: x.hand === 'knuckles' || x.hand === 'jotunn' || k[0] ? '' : WEAPONS[x.hand].held }, ...x.worn.map((id, i) => { const t = id ? THINGS[id] : null; return { name: t?.name ?? 'Nothing', ico: t?.ico ?? (i ? 'sack' : 'coat'), skill: k[i + 1], always: t?.always ?? '' }; })]; };
type Spot = { at: 'files' } | { at: 'file'; id: FileId } | { at: 'trees' } | { at: 'beside'; slot: number } | { at: 'with'; skill: string } | { at: 'places' } | { at: 'worn' } | { at: 'wear'; place: number } | { at: 'form' } | { at: 'limb'; id: string } | { at: 'wants' } | { at: 'wish'; id: string } | { at: 'sets' } | { at: 'brief'; id: BossId } | { at: 'compare' } | { at: 'choose'; side: 0 | 1; /** Below nothing for what he carries: -1 the weapon, then the coat and the sack, and -5 what he turns into. */ slot: number };
type View = 'files' | 'best' | 'new' | 'find';
const VIEWS: Record<View, string> = { files: 'By file', best: 'Best fit', new: 'Newest', find: 'Find' };
const ROOT: Record<Tab, Spot> = { use: { at: 'files' }, learn: { at: 'trees' }, sets: { at: 'sets' } };
const TABS: Record<Tab, [string, string]> = { use: ['Use', 'Skills he has. Pick his four.'], learn: ['Learn', 'Trees, for skills he hasn’t got.'], sets: ['Loadouts', 'Whole sets, kept for later.'] };
/** What a page is called on the way to it. */
const called = (at: Spot, s: Shelf): string => at.at === 'files' ? 'Use' : at.at === 'trees' ? 'Learn' : at.at === 'sets' ? 'Loadouts' : at.at === 'file' ? FILES[at.id].name : at.at === 'limb' ? LIMBS[at.id].name : at.at === 'beside' ? (s.slots[at.slot] ? PAGE[s.slots[at.slot]!].name : 'Best fit') : at.at === 'with' ? 'Goes together' : at.at === 'places' ? 'His slots' : at.at === 'worn' ? 'His gear' : at.at === 'form' ? 'His form' : at.at === 'wear' ? WORN[at.place] : at.at === 'wants' ? 'Wanted' : at.at === 'wish' ? WISHES.find((w) => w.id === at.id)!.say : at.at === 'brief' ? BRIEFS[at.id].name : at.at === 'compare' ? 'Side by side' : 'Pick one';
const PARTS = ['damage', 'defence', 'sustain'] as const, PART = { power: 'Power', damage: 'Damage', defence: 'Defence', sustain: 'Sustain' };
const num = (k: keyof Worth, v: number) => (k === 'sustain' && v < 100 && v >= 0.05 ? v.toFixed(1) : Math.round(v).toLocaleString('en-GB'));
/** Two fights are never quite alike, so anything under two parts in a hundred is no difference. */
const same = (a: number, b: number) => Math.abs(a - b) <= Math.max(a, b) * 0.02;
export interface Kit { name: string; four: Four | null; hand: Hand; worn: Four; form: TemperId | null; boss?: BossId }
/** The rest of the game's bar, which this trial does not hold. */
const ELSEWHERE = { Sack: 'The Sack', Jobs: 'Jobs', Places: 'Places' };
export interface Hands { get(): Shelf; /** Him, as strong as he is now. */ body(): State; keep(): void; sets: Kit[]; /** Only in a trial copy: stands in for going and doing it. */ pretend?(q: Step): void; foot?(): HTMLElement }

/** How deep a page is, and so what it is made of: lacquer, oak, velvet, then night. Whatever leads down wears the colour of where it goes, and the way back the colour above. */
const deep = (n: number) => `lv${Math.max(1, Math.min(4, n))}`;
/** What each level is made of, as small tiles of dots. */
const stuff = () => { const tile = (n: number, w: number, h: number, f: (x: number, y: number) => number) => { const c = document.createElement('canvas'); new Sheet(w, h).fill(f).to(c); document.documentElement.style.setProperty(`--stuff${n}`, `url(${c.toDataURL()})`); };
  const [groove, lit] = ramp('081814 0f2823'), [dark, grain] = ramp('1b0f06 301d0e'), [seam, sheen, stud] = ramp('1a0710 32121f 7a3049'), [far, near] = ramp('26357a 7f92de');
  tile(1, 24, 8, (x) => (x === 0 ? groove : x === 1 ? lit : 0)); tile(2, 96, 40, (x, y) => { const q = Math.floor(y / 20), v = y % 20; if (v === 0) return dark; if (v === 1) return grain; if ((x + q * 41) % 96 === 0) return dark; const wave = Math.round(Math.sin((x / 96) * Math.PI * 2 + q) * 1.4); return (v + wave) % 6 === 0 && hash(x >> 3, y, q) > 0.35 ? (hash(x >> 4, y) > 0.5 ? dark : grain) : 0; });
  tile(3, 24, 24, (x, y) => { const a = (x + y) % 24, b = (x - y + 24) % 24; return a === 0 && b === 0 ? stud : a === 0 || b === 0 ? seam : a === 1 || b === 1 ? sheen : 0; }); tile(4, 72, 72, (x, y) => (hash(x, y, 9) > 0.996 ? near : hash(x, y, 4) > 0.991 ? far : 0)); };

export class Cabinet {
  open = false; tab: Tab = 'use'; private stacks: Record<Tab, Spot[]> = { use: [ROOT.use], learn: [ROOT.learn], sets: [ROOT.sets] };
  private mock: [Set4, Set4] | null = null; private against: Against = 'all'; private cache = new Map<string, Worth>(); private run = 0;
  private view: View = 'files'; private picked: string | null = null; private all = false; private words = ''; private tie: string | null = null; private scrolls = new Map<Spot, number>(); private last = 0; private hinted = -1;
  /** How many presses since it was opened, for measuring. */ taps = 0;
  private press = { x: innerWidth / 2, y: innerHeight / 2 }; private doors = new Map<Spot, { x: number; y: number }>(); private eye = this.press;
  constructor(private root: HTMLElement, private h: Hands) {
    stuff(); root.addEventListener('click', (e) => { const r = (e.target as HTMLElement).closest('button')?.getBoundingClientRect(); if (r) this.press = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, true);
    root.addEventListener('click', () => this.taps++, true);
    let x = 0, y = 0; root.addEventListener('touchstart', (e) => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    root.addEventListener('touchend', (e) => { const t = e.changedTouches[0]; if (this.open && x > 28 && t.clientX - x > 80 && Math.abs(t.clientY - y) < 44) this.back(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.open) this.back(); }); addEventListener('resize', () => this.draw());
  }
  private hush() { document.getElementById('said')?.remove(); }
  private get stack() { return this.stacks[this.tab]; }
  private get here() { return this.stack[this.stack.length - 1]; }
  private get wide() { return this.root.clientWidth >= 800 && this.root.clientWidth > this.root.clientHeight; }
  go(spot: Spot, tab = this.tab) { this.mark(); this.hush(); if (this.open) this.tab = tab; else { this.open = true; this.tab = tab; } this.picked = null; const was = this.stack.length, from = this.root.className; this.reach(spot); if (!this.doors.has(this.here)) this.doors.set(this.here, this.press); this.eye = this.press; this.draw(!from.includes(`in-${this.tab}`) || this.stack.length <= was ? 'swap' : 'dive'); }
  /** Up to a page above, back out through the door he came in by. */
  private rise(n: number) { this.eye = this.doors.get(this.stack[n]) ?? this.press; this.stack.length = n; this.draw('rise'); }
  /** A file or a branch always sits under what it belongs to, however he got there, so that going back goes up. */
  private reach(spot: Spot) {
    if (spot.at === 'limb') this.tab = 'learn'; if (spot.at === 'file') this.tab = 'use'; const was = this.stack, same = (x: Spot) => was.find((y) => JSON.stringify(x) === JSON.stringify(y)) ?? x;
    if (spot.at === ROOT[this.tab].at) was.length = 1; else if (spot.at === 'file') this.stacks.use = [was[0], same(spot)];
    else if (spot.at === 'limb') { const up: Spot[] = []; for (let l: string | null = spot.id; l; l = upOf(l)) up.unshift(same({ at: 'limb', id: l })); this.stacks.learn = [was[0], ...up]; } else was.push(spot);
  }
  private home() { this.mark(); this.hush(); this.picked = null; this.open = false; this.draw(); }
  back() { this.hush(); if (this.picked) { this.picked = null; this.draw(); return; } if (this.stack.length > 1) { this.mark(); this.rise(this.stack.length - 1); } else { this.open = false; this.draw(); } }
  private turn(tab: Tab) { this.mark(); this.hush(); this.picked = null; if (this.open && this.tab === tab) this.stack.length = 1; this.tab = tab; this.open = true; this.draw('swap'); }
  private mark() { const b = this.root.querySelector<HTMLElement>('.page:last-of-type .leafs'); if (b && this.open) this.scrolls.set(this.here, b.scrollTop); }

  /** What four skills are worth to him as he stands. Remembered, since the answer never changes until he does. */
  private worth(set: Set4, against: Against = 'all', uses?: (k: string, i: number) => number): Worth {
    const s = this.h.get(), four = working(set.four, set.hand), body = this.h.body(), extra = gearSkills(set.hand, set.worn), all = playedBy([...four, ...extra]), play = all.slice(0, 4), gear = all.slice(4).map((k) => k && { skill: k }); body.hand = set.hand === 'knuckles' || set.hand === 'jotunn' ? 'sock' : set.hand; const ins = four.map((k, i) => k && play[i] && { skill: play[i]!, uses: uses ? uses(k, i) : s.uses[k] ?? 0, level: s.places[i] }).map((x) => x || null);
    const key = [against, set.hand, body.level, body.mile, ...Object.values(body.gear), ...ins.map((x) => (x ? `${x.skill}${markOf(x.uses)}/${x.level}` : '-')), ...extra, set.form].join('|'); let w = this.cache.get(key); if (!w) { if (this.cache.size > 900) this.cache.clear(); this.cache.set(key, w = measure(body, ins, against, gear, set.form)); } return w;
  }

  private get now(): Set4 { const s = this.h.get(); return { four: [...s.slots], hand: s.hand, worn: [...s.worn], form: s.form }; }
  /** A set with a skill put in it, and whatever that skill has to be held with. Null when he owns nothing that will do. */
  private into(set: Set4, id: string, slot: number): Set4 | null { const hand = handFor(this.h.get().owned, set.hand, id); return hand && { four: withIn(set.four, id, slot), hand, worn: set.worn, form: set.form }; }
  /** What stops working on the way from one set to another. */
  private lost(a: Set4, b: Set4) { return b.four.filter((k) => k && a.four.includes(k) && works(k, a.hand) && !works(k, b.hand)).map((k) => PAGE[k!].name); }
  private wearing(a: Set4, b: Set4) { const l = this.lost(a, b); return a.hand === b.hand ? '' : `Takes up the ${handName(b.hand)}${l.length ? `, so ${l.join(' and ')} ${l.length > 1 ? 'do' : 'does'} nothing` : ''}.`; }
  private set(to: Set4, told: string) { const s = this.h.get(), was = this.now, before = this.worth(was).power; s.slots = [...to.four]; s.hand = to.hand; s.worn = [...to.worn]; s.form = hisForm(s, to.form); this.h.keep(); this.draw(); this.say(`${told} Power ${num('power', before)} to ${num('power', this.worth(to).power)}.`, () => { s.slots = was.four; s.hand = was.hand; s.worn = was.worn; s.form = was.form; this.h.keep(); this.draw(); }); }

  draw(how?: 'dive' | 'rise' | 'swap') {
    const s = this.h.get(), r = this.root, old = how && how !== 'swap' && !matchMedia('(prefers-reduced-motion: reduce)').matches ? r.querySelector<HTMLElement>('.page:last-of-type') : null, box = old?.getBoundingClientRect(), slid = old?.querySelector('.leafs')?.scrollTop ?? 0; this.run++; if (!how) this.mark();
    r.className = `${this.open ? 'open' : 'shut'}${this.wide ? ' wide' : ''} in-${this.tab}${r.dataset.strip ? ' strip' : ''}`; r.replaceChildren();
    const bar = this.bar(s), rack = make('<div class="racks"></div>'), wearing = this.open && !this.picked && (this.here.at === 'worn' || this.here.at === 'wear'); if (!wearing) rack.append(this.rack(s)); if (wearing || !this.open) rack.append(this.carry(wearing));
    if (!this.open) { r.append(this.fight(s), rack, bar); chips(r); this.overHim(); return; }
    const pages = make('<div class="pages"></div>'), show = this.wide && this.stack.length > 1 ? [this.stack[0], this.here] : [this.here];
    for (const spot of show) { const p = this.page(s, spot); if (how && spot === this.here) p.classList.add(how); p.classList.add(deep(this.stack.indexOf(spot) + 1)); p.prepend(this.trail(s, spot)); pages.append(p); }
    if (this.wide && show.length < 2) { const p = this.page(s, this.tab === 'use' ? { at: 'beside', slot: -1 } : this.tab === 'sets' ? { at: 'compare' } : { at: 'wish', id: 'mates' }); p.classList.add('lv1'); p.prepend(make('<div class="trail blank"></div>')); pages.append(p); }
    r.append(pages); if (this.picked) r.append(this.tray(s, PAGE[this.picked])); r.append(rack, bar); chips(r);
    // measured only once everything is in place
    r.style.setProperty('--foot', `${rack.offsetHeight + bar.offsetHeight + 8}px`);
    r.querySelectorAll<HTMLElement>('.limb').forEach((e) => this.wood(s, e)); show.forEach((spot, i) => { const b = pages.children[i].querySelector<HTMLElement>('.leafs'); if (b) b.scrollTop = this.scrolls.get(spot) ?? 0; });
    if (how === 'dive' || how === 'rise') { // the page he leaves rushes past, or shrinks back into the thing it came out of
      const p = pages.lastElementChild as HTMLElement, q = p.getBoundingClientRect(); for (const [e, z] of [[p, q], [old, box]] as const) if (e && z) { e.style.setProperty('--ex', `${this.eye.x - z.left}px`); e.style.setProperty('--ey', `${this.eye.y - z.top}px`); }
      if (old && box) { const o = pages.getBoundingClientRect(); old.className = old.className.replace(/ (dive|rise|swap)\b/g, ''); old.classList.add('ghost', how); old.inert = true; old.setAttribute('aria-hidden', 'true'); Object.assign(old.style, { left: `${box.left - o.left}px`, top: '0', width: `${box.width}px`, height: `${box.height}px` }); pages.prepend(old); old.querySelector('.leafs')!.scrollTop = slid; setTimeout(() => old.remove(), 360); }
    }
    if (this.picked) { const c = r.querySelector<HTMLElement>(`[data-skill="${this.picked}"]`), t = r.querySelector<HTMLElement>('.tray')!, b = c?.closest<HTMLElement>('.leafs'); if (c && b) { b.style.paddingBottom = `${t.offsetHeight + 12}px`; const over = c.getBoundingClientRect().bottom - t.getBoundingClientRect().top + 10; if (over > 0) b.scrollTop += over; } }
  }
  /** Puts the medal over his head, wherever the picture has been cropped to. */
  private overHim() {
    const e = this.root.querySelector<HTMLElement>('.fight'), m = e?.querySelector<HTMLElement>('.turning'); if (!e || !m) return; const W = e.clientWidth, H = e.clientHeight, z = Math.max(W / 446, H / 440), x = (W - 446 * z) * 0.45 + 140 * z, y = (H - 440 * z) * 0.78 + 232 * z, top = e.querySelector<HTMLElement>('.stand')!.offsetTop;
    m.style.left = `${Math.max(6, Math.min(W - m.offsetWidth - 6, x - m.offsetWidth / 2))}px`; m.style.top = `${Math.max(6, Math.min(y, top - 6) - m.offsetHeight)}px`;
  }
  say(text: string, undo?: () => void) { document.getElementById('said')?.remove(); const e = make(`<div id="said" role="status"><span>${text}</span></div>`); if (undo) e.append(but('', 'Undo', () => { undo(); e.remove(); })); this.root.parentElement!.append(e); clearTimeout(this.last); this.last = window.setTimeout(() => e.remove(), 4200); }

  // ---- always there
  private bar(s: Shelf) {
    const e = make('<nav class="thumb"></nav>'), n = s.fresh.length + this.points(s); e.append(but('', `<span>Goblin</span>${n ? `<em>${n}</em>` : ''}`, () => { if (!this.open) this.tab = 'use'; this.turn(this.tab); }, this.open));
    for (const [k, name] of Object.entries(ELSEWHERE)) e.append(but('off', `<span>${k}</span>`, () => this.say(`${name} ${name === 'The Sack' ? 'is' : 'are'} not in this trial. The button is here to show where it sits.`)));
    return e;
  }
  private points(s: Shelf) { return FILE_IDS.reduce((m, f) => m + (met(s, f) && takenIn(s, TREES[f]) < total(TREES[f]) ? spare(s, f) : 0), 0); }
  /** The first page of each half: back to the fight, and the three halves side by side. */
  private halves(s: Shelf) {
    const e = make('<nav class="trail halves"></nav>'), row = make('<div role="group" aria-label="Goblin"></div>'), b = but('goback', '<i></i><span>Fight</span>', () => this.home()); b.setAttribute('aria-label', 'Go back to the fight'); e.append(b, row);
    for (const k of Object.keys(TABS) as Tab[]) { const n = k === 'use' ? s.fresh.length : k === 'learn' ? this.points(s) : 0; row.append(but('', `<span>${TABS[k][0]}</span>${n ? `<em${k === 'learn' ? ' class="pt"' : ''}>${n}</em>` : ''}`, () => this.turn(k), this.tab === k)); } return e;
  }
  /** The top of a page: everything above it, and the way back. */
  private trail(s: Shelf, spot: Spot) {
    const at = this.stack.indexOf(spot); if (at < 1) return this.halves(s);
    const e = make('<nav class="trail deep" aria-label="Where this is"></nav>'), ways = make('<div></div>'), up = called(this.stack[at - 1], s); const b = but(`goback ${deep(at)}`, '<i></i><span>Back</span>', () => this.back()); b.setAttribute('aria-label', `Go back to ${up}`); e.append(b, ways);
    this.stack.slice(0, at + 1).forEach((x, i) => { const n = called(x, s); ways.append(i === at ? make(`<b aria-current="page">${n}</b>`) : but(deep(i + 1), n, () => { this.mark(); this.hush(); this.picked = null; this.rise(i + 1); })); }); return e;
  }
  /** His four. With a skill held up, each place says what putting it there would do to his power. */
  private rack(s: Shelf) {
    const p = this.picked && s.known.includes(this.picked) ? this.picked : null, e = make(`<div class="rack${p ? ' ask' : ''}" role="group" aria-label="His four"></div>`), now = p ? this.worth(this.now).power : 0;
    s.slots.forEach((k, i) => { const q = k ? PAGE[k] : null, idle = !!k && !works(k, s.hand), to = p && p !== k ? this.into(this.now, p, i) : null, then = to ? this.worth(to).power : 0, d = then - now, tag = then ? `<u class="${same(then, now) ? '' : d > 0 ? 'up' : 'down'}">${same(then, now) ? 'Same' : `${d > 0 ? '+' : '−'}${Math.round(Math.abs(d))}`}</u>` : idle && !p ? `<u class="down">${GRIPS[needs(k!)!].name}</u>` : s.places[i] > 1 && !p ? `<sup>${s.places[i]}</sup>` : '';
      const b = but('', `${medal(q?.ico ?? '', p === k || this.hinted === i ? 'on' : idle ? 'cool' : 'ready')}<span>${q?.name ?? 'Empty'}</span>${tag}`, () => (p ? this.put(p, i) : this.beside(i))); b.setAttribute('aria-label', p ? `Put ${PAGE[p].name} in place of ${q?.name ?? 'nothing'}, power ${Math.round(then || now)}` : `${q?.name}: see what could go here`); e.append(b); });
    return e;
  }
  /** The second row: what he carries, and the skill each brings. Pictures alone in a fight, with names where he chooses them. */
  private carry(named: boolean) {
    const e = make(`<div class="rack carry${named ? ' named' : ''}" role="group" aria-label="What his gear does"></div>`); carried(this.now).forEach((c, i) => { const p = c.skill ? PAGE[c.skill] : null, b = but('', `${medal(p?.ico ?? c.ico, p ? 'ready' : 'cool')}${named ? `<span>${p?.name ?? (c.always ? 'Passive' : 'Nothing')}</span>` : ''}`, () => this.go(this.open ? { at: 'wear', place: i } : { at: 'worn' }, 'use')); b.setAttribute('aria-label', `${WORN[i]}: ${c.name}${p ? `, ${p.name}` : ''}`); e.append(b); }); return e;
  }
  /** Power, and what it is made of. was: what to hold it up against. */
  private meters(w: Worth, was?: Worth, small = false) {
    const top = { damage: Math.max(w.damage, was?.damage ?? 0) * 1.15, defence: Math.max(w.defence, was?.defence ?? 0) * 1.15, sustain: Math.max(w.sustain, was?.sustain ?? 0, w.damage * 0.03) * 1.15 };
    const d = (k: keyof Worth) => (!was ? '' : same(w[k], was[k]) ? '<u>same</u>' : `<u class="${w[k] > was[k] ? 'up' : 'down'}">${w[k] > was[k] ? '+' : '−'}${num(k, Math.abs(w[k] - was[k]))}</u>`);
    return `<div class="worth${small ? ' small' : ''}"><p class="power"><small>Power</small><b>${num('power', w.power)}</b>${d('power')}</p><dl>${PARTS.map((k) => `<div><dt>${PART[k]}</dt><dd><i><s style="width:${Math.min(100, (w[k] / top[k]) * 100)}%"></s>${was ? `<q style="left:${Math.min(100, (was[k] / top[k]) * 100)}%"></q>` : ''}</i><b>${num(k, w[k])}</b>${d(k)}</dd></div>`).join('')}</dl></div>`;
  }
  private beside(slot: number) { this.tab = 'use'; this.open = true; this.stacks.use.length = 1; this.hinted = slot; this.go({ at: 'beside', slot }); }
  private put(id: string, slot: number) {
    const s = this.h.get(), was = this.now, out = s.slots[slot]; if (out === id) { this.picked = null; this.draw(); return; }
    const to = this.into(was, id, slot); if (!to) { this.say(`${PAGE[id].name} needs ${GRIPS[needs(id)!].needs}, and he has none.`); return; }
    s.fresh = s.fresh.filter((k) => k !== id); this.picked = null; this.hinted = -1; this.set(to, `${PAGE[id].name} in${out && !to.four.includes(out) ? `, ${PAGE[out].name} out` : ''}. ${this.wearing(was, to)}`);
    this.root.querySelectorAll('.rack button')[slot]?.classList.add('landed');
  }
  private pick = (id: string) => { if (this.here.at === 'choose') { this.chosen(id); return; } this.picked = this.picked === id ? null : id; this.draw(); };

  // ---- pages
  private page(s: Shelf, at: Spot): HTMLElement {
    const p = make('<section class="page"><div class="leafs"></div></section>'), b = p.firstElementChild as HTMLElement;
    const head = (t: string, note: string, extra = '') => b.append(make(`<header>${sign(t)}<p>${note}</p>${extra}</header>`));
    if (at === ROOT[this.tab]) b.append(make(`<p class="which">${TABS[this.tab][1]}</p>`));
    if (at.at === 'files') this.files(b, s);
    else if (at.at === 'file') {
      const F = FILES[at.id], own = inFile(at.id).filter((k) => s.known.includes(k.id)), n = met(s, at.id) ? spare(s, at.id) : 0;
      p.classList.add('drawn'); head(F.name, `${F.about} He has ${many(own.length, 'skill')}.`); b.append(but('cross lv2', `<span>Learn more in the ${F.name} tree</span>${n ? `<em class="pt">${n} to spend</em>` : ''}`, () => this.go({ at: 'limb', id: at.id })));
      if (!own.length) b.append(make(`<p class="none">Nothing in here yet. ${met(s, at.id) ? 'Its tree has some to give.' : `${TREES[at.id].teacher} could start him off.`}</p>`));
      const of = (k: Page) => (homeOf(k.id)?.split('/').slice(0, 2).join('/') ?? at.id), limbs = [at.id as string, ...TREES[at.id].limbs.map((l) => l.id)];
      if (own.length < 7) this.cards(b, s, this.sorted(s, own)); else for (const l of limbs) { const q = own.filter((k) => of(k) === l); if (!q.length) continue; if (l !== at.id) b.append(make(`<h3>${LIMBS[l].name}</h3>`)); this.cards(b, s, this.sorted(s, q)); }
    } else if (at.at === 'beside') {
      const k = s.slots[at.slot], others = s.slots.filter((x, i) => x && i !== at.slot) as string[], score = (q: Page) => others.filter((o) => goes(PAGE[o], q)).length;
      if (k) { head(PAGE[k].name, PAGE[k].text); b.append(this.facts(s, PAGE[k]), this.place(s, at.slot)); b.append(make('<h3>Or in its slot</h3>')); } else head('Best fit', 'What goes with the most of his four.');
      this.cards(b, s, s.known.filter((x) => !s.slots.includes(x)).map((x) => PAGE[x]).map((q) => ({ q, n: score(q) })).sort((a, c) => c.n - a.n).slice(0, 16).map((x) => x.q), others, k ? at.slot : undefined);
    } else if (at.at === 'with') {
      const a = PAGE[at.skill]; head('Goes together', `What works with ${a.name}, and why.`);
      for (const his of [true, false]) { const l = PAGES.filter((q) => s.known.includes(q.id) === his && shown(s, q) && goes(a, q)); if (!l.length) continue; b.append(make(`<h3>${his ? 'He has' : 'Not his yet'}</h3>`)); if (!his) l.sort((x, y) => stepsLeft(s, x.id) - stepsLeft(s, y.id)); this.cards(b, s, l, [a.id]); }
    } else if (at.at === 'places') { head('His four slots', 'Each slot grows, and whatever is in it hits and heals harder.'); b.append(this.studied(s)); s.slots.forEach((_, i) => b.append(this.place(s, i, true))); }
    else if (at.at === 'worn') {
      head('What he carries', 'Each place brings one big skill with a long rest, or something small that is always at work.'); const g = make('<div class="cards"></div>');
      carried(this.now).forEach((c, i) => { const q = c.skill ? PAGE[c.skill] : null; g.append(but('branch flat lv3', `${medal(q?.ico ?? c.ico, q ? 'ready' : 'cool')}<span><small class="in">${WORN[i]}</small><b>${c.name}</b><small>${q ? `<strong>${q.name}.</strong> ${q.text}` : c.always || 'Empty.'}</small></span><u></u>`, () => this.go({ at: 'wear', place: i }))); }); b.append(g);
    } else if (at.at === 'form') { head('His form', 'One at a time. It fills up in a fight and goes off by itself.'); this.forms(b, s, this.now, (to) => this.set(to, to.form ? `He turns into ${FORMS[to.form].name} now.` : 'He stays small.')); }
    else if (at.at === 'wear') { head(WORN[at.place], at.place ? 'Its skill only works while he has it on him.' : 'It brings a skill, and decides which of the armed branches work.'); this.arms(b, s, this.now, at.place, (to, name) => this.set(to, `${this.wearing(this.now, to) || `${name}.`}`)); }
    else if (at.at === 'limb') { const l = LIMBS[at.id], up = upOf(l.id), own = inFile(treeOf(l.id)).filter((k) => s.known.includes(k.id)).length; head(l.name, up ? `A branch of ${LIMBS[up].name}.${l.about === 'To be written' ? '' : ` ${l.about}`}` : `A tree. ${l.about}`); this.limb(b, s, l); if (!up && own) b.append(but('cross end lv2', `<span>Use the ${own} he has</span>`, () => this.go({ at: 'file', id: treeOf(l.id) }))); }
    else if (at.at === 'trees') this.trees(b, s);
    else if (at.at === 'wants') { if (s.wanted) this.path(b, s, s.wanted); else this.wants(b, s); }
    else if (at.at === 'wish') {
      const w = WISHES.find((x) => x.id === at.id)!, l = answers(s, w.id); head(w.say, 'Skills the trees can give him, the nearest first.');
      this.cards(b, s, l.map((x) => x.p)); if (!l.length) b.append(make('<p class="none">He has all of them.</p>'));
    } else if (at.at === 'sets') this.sets(b, s);
    else if (at.at === 'brief') this.brief(b, s, at.id);
    else if (at.at === 'compare') this.compare(b, s);
    else if (at.slot === -5) { head('His form', `For ${at.side ? 'the second' : 'the first'} set. Nothing changes in the fight.`); this.forms(b, s, this.mock![at.side], (to) => { this.mock![at.side] = to; this.back(); }); }
    else if (at.slot < 0) { head(WORN[-1 - at.slot], `For ${at.side ? 'the second' : 'the first'} set. Nothing changes in the fight.`); this.arms(b, s, this.mock![at.side], -1 - at.slot, (to) => { this.mock![at.side] = to; this.back(); }); }
    else { head('Pick one', `For ${at.side ? 'the second' : 'the first'} set. Nothing changes in the fight.`); const four = this.mock![at.side].four.filter((x, i) => x && i !== at.slot) as string[]; this.cards(b, s, s.known.map((x) => PAGE[x]).filter((q) => !this.mock![at.side].four.includes(q.id)).sort((a, c) => four.filter((o) => goes(PAGE[o], c)).length - four.filter((o) => goes(PAGE[o], a)).length), four); }
    return p;
  }
  private sorted(s: Shelf, l: Page[]) { return [...l].sort((a, b) => +s.slots.includes(b.id) - +s.slots.includes(a.id) || fits(s, b) - fits(s, a) || (s.uses[b.id] ?? 0) - (s.uses[a.id] ?? 0)); }
  private files(b: HTMLElement, s: Shelf) {
    b.append(make(this.meters(this.worth(this.now))));
    const v = make('<div class="views" role="group" aria-label="How to look through it"></div>'); for (const k of Object.keys(VIEWS) as View[]) v.append(but('', VIEWS[k], () => { this.view = k; this.scrolls.delete(this.here); this.draw(); if (k === 'find') this.root.querySelector<HTMLInputElement>('input')?.focus(); }, this.view === k)); b.append(v);
    if (this.view === 'best') this.cards(b, s, s.known.filter((k) => !s.slots.includes(k)).map((k) => PAGE[k]).filter((p) => fits(s, p)).sort((x, y) => fits(s, y) - fits(s, x)).slice(0, 16));
    else if (this.view === 'new') this.cards(b, s, [...s.fresh, ...[...s.known].reverse().filter((k) => !s.fresh.includes(k))].slice(0, 16).map((k) => PAGE[k]));
    else if (this.view === 'find') this.finder(b, s);
    else {
      const g = make('<div class="chest"></div>');
      for (const f of FILE_IDS.filter((k) => open(s, k))) { const own = inFile(f).filter((p) => s.known.includes(p.id)), fresh = own.filter((p) => s.fresh.includes(p.id)).length; g.append(but(`drawer lv2${own.length ? '' : ' none-yet'}`, `${medal(FILES[f].ico, s.active.includes(f) ? 'on' : own.length ? 'ready' : 'cool')}<span><b>${FILES[f].name}</b><small>${own.length ? many(own.length, 'skill') : 'None yet'}</small></span>${fresh ? `<em>${fresh} new</em>` : ''}`, () => this.go({ at: 'file', id: f }))); }
      b.append(g, make('<h3>What else makes him stronger</h3>')); const h = make('<div class="chest"></div>'); const ready = s.places.some((n) => s.notes >= placeCost(n) && (!BREAKS[n + 1] || s.rare.includes(BREAKS[n + 1].thing))); h.append(but('drawer lv2', `${medal('sharpen')}<span><b>His slots</b><small>${s.places.join(', ')}</small></span>${ready ? '<em class="pt">Raise</em>' : ''}`, () => this.go({ at: 'places' }))); h.append(but('drawer lv2', `${medal(gripIco(s.hand))}<span><b>His gear</b><small>${many(gearSkills(s.hand, s.worn).filter(Boolean).length, 'skill')}</small></span>`, () => this.go({ at: 'worn' }))); h.append(but('drawer lv2 broad', `${medal(s.form ? FORMS[s.form].ico : 'hob', s.form ? 'ready' : 'cool')}<span><b>His form</b><small>${s.form ? `Turns into ${FORMS[s.form].name}` : 'None yet. What he turns into in a fight'}</small></span>`, () => this.go({ at: 'form' }))); b.append(h);
    }
    const foot = this.view === 'files' && this.h.foot?.(); if (foot) b.append(foot);
  }

  /** Everything he could have in one place, and what each would do to his power. */
  private arms(b: HTMLElement, s: Shelf, set: Set4, place: number, go: (to: Set4, name: string) => void) {
    const foe = this.here.at === 'choose' ? this.against : 'all', now = this.worth(set, foe).power, groups: [string, Set4[]][] = place ? [['With a skill', []], ['Always at work', []]] : (['one', 'two', 'fist'] as const).map((g) => [GRIPS[g].name, s.owned.filter((h) => GRIP_OF[h] === g).map((hand) => ({ ...set, hand }))]);
    if (place) for (const id of s.things.filter((k) => (THINGS[k].place === 'coat') === (place === 1))) groups[THINGS[id].skill ? 0 : 1][1].push({ ...set, worn: packed(set.worn, place - 1, id) });
    for (const [title, l] of groups) { b.append(make(`<h3>${title}</h3>`)); if (!l.length) { b.append(make('<p class="none">Nothing yet.</p>')); continue; } const box = make('<div class="cards"></div>');
      for (const to of l) { const on = like(to, set), c = carried(to)[place], q = c.skill ? PAGE[c.skill] : null, v = on ? now : this.worth(to, foe).power, idle = to.hand === set.hand ? [] : set.four.filter((k) => k && !works(k, to.hand)).map((k) => PAGE[k!].name), mate = q && (set.four.filter(Boolean) as string[]).map((k) => goes(PAGE[k], q)).find(Boolean);
        const x = but(`card${on ? ' on' : ''}`, `${medal(q?.ico ?? c.ico, on ? 'on' : 'ready')}<span><b>${c.name}</b><small>${q ? `<strong>${q.name}.</strong> ${q.text}` : c.always}</small>${on ? '<i>In use</i>' : mate ? `<i>${mate.then === q ? `${mate.first.name} sets it up` : `Sets up ${mate.then.name}`}</i>` : ''}${idle.length ? `<i class="grip">${idle.join(' and ')} would do nothing</i>` : ''}</span>${on ? '' : `<u class="${same(v, now) ? '' : v > now ? 'up' : 'down'}">${same(v, now) ? 'Same' : `${v > now ? '+' : '−'}${Math.round(Math.abs(v - now))}`}</u>`}`, () => { if (!on) go(to, `${c.name} on`); }); box.append(x); } b.append(box); }
  }

  /** What he can turn into, and where the rest are learnt. */
  private forms(b: HTMLElement, s: Shelf, set: Set4, go: (to: Set4) => void) {
    const foe = this.here.at === 'choose' ? this.against : 'all', now = this.worth(set, foe).power, his = FORM_IDS.filter((f) => canTurn(s, f)), box = make('<div class="cards"></div>');
    for (const f of [...his, null]) { const F = f && FORMS[f], on = set.form === f, v = on ? now : this.worth({ ...set, form: f }, foe).power; if (!f && !his.length) continue;
      box.append(but(`card${on ? ' on' : ''}`, `${medal(F ? F.ico : 'goblin', on ? 'on' : 'ready')}<span><b>${F ? F.name : 'None'}</b><small>${F ? `${F.fills} ${F.does}` : 'He stays the size he is.'}</small>${F?.price ? `<small class="in-price">${butHe(F.price)}</small>` : ''}${on ? '<i>In use</i>' : ''}</span>${on ? '' : `<u class="${same(v, now) ? '' : v > now ? 'up' : 'down'}">${same(v, now) ? 'Same' : `${v > now ? '+' : '−'}${Math.round(Math.abs(v - now))}`}</u>`}`, () => { if (!on) go({ ...set, form: f }); })); }
    if (his.length) b.append(box); const rest = FORM_IDS.filter((f) => !canTurn(s, f)); if (!rest.length) return; b.append(make('<h3>Not his yet</h3>')); const far = make('<div class="cards"></div>');
    for (const f of rest) { const F = FORMS[f]; far.append(but(`branch flat ${deep(F.limb.split('/').length + 1)}`, `${medal(F.ico, 'cool')}<span><b>${F.name}</b><small class="in">Learnt in the Hobgoblin tree</small><small>${F.fills} ${F.does}</small>${F.price ? `<small class="in-price">${butHe(F.price)}</small>` : ''}</span><u></u>`, () => this.go({ at: 'limb', id: F.limb }, 'learn'))); } b.append(far);
  }

  // ---- the places themselves
  private studied(s: Shelf) { return make(`<p class="notes"><b>${s.notes}</b> notes from studying${s.rare.length ? `. Kept: ${s.rare.join(', ')}` : ''}</p>`); }
  private place(s: Shelf, i: number, named = false) {
    const n = s.places[i], cost = placeCost(n), k = s.slots[i], next = BREAKS[n + 1], short = s.notes < cost, lacks = next && !s.rare.includes(next.thing), e = make(`<section class="place">${named ? medal(k ? PAGE[k].ico : '') : ''}<div><b>${named ? `${['First', 'Second', 'Third', 'Fourth'][i]} slot` : `This slot, level ${n}`}</b><small>${named ? `Level ${n}. ${k ? `${PAGE[k].name} is in it.` : ''} ` : ''}${n > 1 ? `Whatever is here is ${Math.round(PLACE_GAIN * (n - 1) * 100)}% stronger.` : 'Nothing added yet.'}</small></div></section>`), body = e.lastElementChild!;
    for (const [at, b] of Object.entries(BREAKS)) if (n >= +at) body.append(make(`<small class="got">${b.does}</small>`)); if (next) body.append(make(`<small class="got next">Level ${n + 1}: ${next.does} Needs ${next.thing}. ${next.from}.</small>`));
    if (n < PLACE_TOP) { const b = but(short || lacks ? '' : 'loud', short || lacks ? (lacks && !short ? 'Needs the rare thing' : `Raise it: ${cost} notes`) : `Raise it for ${cost}`, () => { const was = this.worth(this.now).power; if (raise(s, i)) { this.h.keep(); this.draw(); this.say(`Level ${n + 1}. Power ${num('power', was)} to ${num('power', this.worth(this.now).power)}.`); } else this.say(lacks ? `${next.thing}: ${next.from.toLowerCase()}.` : `He has ${s.notes} notes. Studying gets more.`); }); const a = make('<div class="acts"></div>'); a.append(b); body.append(a); }
    return e;
  }

  // ---- loadouts
  private wear(to: Set4) { this.set(to, 'Skills, gear and form changed.'); }
  /** A kept set, less a form he has since given back. */
  private kept(k: Kit): Set4 | null { return k.four && { four: k.four, hand: k.hand, worn: k.worn, form: hisForm(this.h.get(), k.form) }; }
  private row(x: Set4, on = false) {
    const cell = (ico: string, name: string, state: 'on' | 'ready' | 'cool') => `<span>${medal(ico, state)}<small>${name}</small></span>`;
    return `<div class="row4">${x.four.map((k) => cell(k ? PAGE[k].ico : '', k ? PAGE[k].name : 'Empty', k && !works(k, x.hand) ? 'cool' : on ? 'on' : 'ready')).join('')}</div><div class="row4 carried">${carried(x).map((c) => { const q = c.skill ? PAGE[c.skill] : null; return cell(q?.ico ?? c.ico, c.name, q ? 'ready' : 'cool'); }).join('')}</div>${x.form ? `<div class="as">${medal(FORMS[x.form].ico, on ? 'on' : 'ready')}<small>Turns into <b>${FORMS[x.form].name}</b></small></div>` : ''}`;
  }
  private kit(s: Shelf, i: number) {
    const k = this.h.sets[i], own = this.kept(k), on = !!own && like(own, this.now), w = own && this.worth(own, k.boss ?? 'all'), e = make(`<article class="four${on ? ' on' : ''}"><header><b>${k.boss ? BRIEFS[k.boss].name : k.name}</b>${w ? `<i>Power ${num('power', w.power)}${k.boss ? ' here' : ''}</i>` : ''}</header>${own ? this.row(own, on) : '<p>Nothing kept.</p>'}</article>`), a = make('<div class="acts"></div>');
    if (on) a.append(make('<p>In use now</p>')); else if (own) a.append(but('loud', 'Use it', () => this.wear(own)), but('lv2', 'Compare', () => { this.mock = [this.now, own]; this.against = k.boss ?? 'all'; this.go({ at: 'compare' }); }));
    if (!on) a.append(but('', k.four ? 'Replace with his four' : 'Keep his four here', () => { const was = [k.four, k.hand, k.worn, k.form] as const; Object.assign(k, this.now); this.h.keep(); this.draw(); this.say('Kept, gear, form and all.', () => { [k.four, k.hand, k.worn, k.form] = was; this.h.keep(); this.draw(); }); }));
    if (k.boss && this.here.at !== 'brief') a.append(but('lv2', 'Brief', () => this.go({ at: 'brief', id: k.boss! }))); e.append(a); return e;
  }
  private sets(b: HTMLElement, s: Shelf) {
    const now = make(`<article class="four now"><header><b>Now</b></header>${this.row(this.now, true)}${this.meters(this.worth(this.now))}</article>`), a = make('<div class="acts"></div>'); a.append(but('loud', 'Try something against it', () => { this.mock = [this.now, this.now]; this.against = 'all'; this.go({ at: 'compare' }); })); now.append(a); b.append(now, make('<h3>Kept</h3>'));
    this.h.sets.forEach((k, i) => { if (!k.boss) b.append(this.kit(s, i)); }); b.append(make('<h3>For bosses</h3>')); this.h.sets.forEach((k, i) => { if (k.boss) b.append(this.kit(s, i)); });
  }
  private compare(b: HTMLElement, s: Shelf) {
    const other = this.h.sets.map((k) => this.kept(k)).find((k) => k && !like(k, this.now)); this.mock ??= [this.now, other ?? this.now]; const m = this.mock, [x, y] = m.map((f) => this.worth(f, this.against));
    b.append(make(`<header>${sign('Side by side')}<p>Press any skill to try another. Nothing changes in the fight.</p></header>`)); const foes = make('<div class="ties foes"></div>'); for (const g of ['all', ...BOSS_IDS] as Against[]) foes.append(but('', g === 'all' ? 'In general' : BRIEFS[g].name.replace('The ', ''), () => { this.against = g; this.draw(); }, this.against === g)); b.append(foes);
    const t = make('<div class="versus"></div>'); m.forEach((f, side) => { const c = make(`<div class="side"><b>${side ? 'Second' : 'First'}</b></div>`); f.four.forEach((k, slot) => { const other = m[1 - side].four.includes(k), idle = !!k && !works(k, f.hand); c.append(but(other ? '' : 'odd', `${medal(k ? PAGE[k].ico : '', idle ? 'cool' : other ? 'ready' : 'on')}<span>${k ? PAGE[k].name : 'Empty'}${idle ? `<small>${GRIPS[needs(k!)!].name}</small>` : ''}</span>`, () => this.go({ at: 'choose', side: side as 0 | 1, slot }))); }); const mine = carried(f), theirs = carried(m[1 - side]), bag = make('<div class="bag"></div>'); mine.forEach((q, n) => { const b2 = but(theirs[n].name === q.name ? '' : 'odd', medal(q.skill ? PAGE[q.skill].ico : q.ico, theirs[n].name === q.name ? (q.skill ? 'ready' : 'cool') : 'on'), () => this.go({ at: 'choose', side: side as 0 | 1, slot: -1 - n })); b2.setAttribute('aria-label', `${WORN[n]}: ${q.name}`); bag.append(b2); }); const F = f.form && FORMS[f.form], b3 = but(`as${m[1 - side].form === f.form ? '' : ' odd'}`, `${medal(F ? F.ico : 'goblin', F ? (m[1 - side].form === f.form ? 'ready' : 'on') : 'cool')}<span>${F ? F.name : 'No form'}</span>`, () => this.go({ at: 'choose', side: side as 0 | 1, slot: -5 })); bag.append(b3); c.append(bag); const on = like(f, this.now); c.append(on ? make('<p>In use now</p>') : but('use', 'Use these', () => this.wear(f))); t.append(c); }); b.append(t);
    b.append(make(`<table class="chart"><tbody>${(['power', ...PARTS] as const).map((k) => { const top = Math.max(x[k], y[k], 0.01), win = same(x[k], y[k]) ? 0 : x[k] > y[k] ? 1 : 2; return `<tr class="${k}"><td class="${win === 1 ? 'win' : ''}"><b>${num(k, x[k])}</b><i><s style="width:${(x[k] / top) * 100}%"></s></i></td><th>${PART[k]}</th><td class="${win === 2 ? 'win' : ''}"><b>${num(k, y[k])}</b><i><s style="width:${(y[k] / top) * 100}%"></s></i></td></tr>`; }).join('')}</tbody></table>`), this.how(m.flatMap((f) => f.four)));
  }
  private how(ids: Four) { const n = ids.filter((k) => k && !built(k)).length; return make(`<p class="none how">Damage and sustain are per second. Defence is how much he could soak up. All of it comes from fighting it out, six times over.${n ? ' Some of these skills are not built yet, so a built one stands in for each.' : ''} Passives are not counted yet.</p>`); }
  private chosen(id: string) { const h = this.here; if (h.at !== 'choose' || !this.mock) return; const to = this.into(this.mock[h.side], id, h.slot); if (!to) { this.say(`${PAGE[id].name} needs ${GRIPS[needs(id)!].needs}, and he has none.`); return; } const said = this.wearing(this.mock[h.side], to); this.mock[h.side] = to; this.back(); if (said) this.say(said); }
  private brief(b: HTMLElement, s: Shelf, id: BossId) {
    const B = BRIEFS[id], i = this.h.sets.findIndex((k) => k.boss === id), kept = this.kept(this.h.sets[i]), on = !!kept && like(kept, this.now);
    b.append(make(`<header class="boss">${sign(B.name)}<p>${B.says}</p></header>`), make(`<ul class="does">${B.does.map((d) => `<li>${d}</li>`).join('')}</ul>`), make(`<blockquote>${B.word}</blockquote>`), make(`<h3>His four, against ${B.name.replace('The ', 'the ')}</h3>`));
    b.append(make(`<article class="four now">${this.row(this.now, true)}${this.meters(this.worth(this.now, id))}</article>`)); b.append(make('<h3>Kept for this fight</h3>'), this.kit(s, i)); const a = make('<div class="acts end"></div>'); a.append(but('loud', on || !kept ? 'Go in' : 'Go in with the kept four', () => { if (kept && !on) this.wear(kept); this.say('In the game, this starts the fight.'); })); b.append(a);
  }

  /** Index cards. beside: whom to explain them by, his four if not said. */
  private cards(b: HTMLElement, s: Shelf, list: Page[], beside = s.slots.filter(Boolean) as string[], slot?: number) {
    const g = make('<div class="cards"></div>'), wait: [HTMLElement, string][] = [];
    for (const p of list) {
      const own = s.known.includes(p.id), on = s.slots.includes(p.id), mate = beside.map((k) => goes(PAGE[k], p)).find(Boolean), left = own ? 0 : stepsLeft(s, p.id);
      const grip = needs(p.id), off = grip && grip !== GRIP_OF[s.hand] ? `<i class="grip">Needs ${GRIPS[grip].needs}</i>` : ''; const why = mate ? (mate.then === p ? `${mate.first.name} sets it up` : `Sets up ${mate.then.name}`) : '';
      const c = but(`card${own ? '' : ' far'}${on ? ' on' : ''}`, `${medal(p.ico, on ? 'on' : own ? 'ready' : 'cool')}<span><b>${p.name}</b>${s.fresh.includes(p.id) ? '<em>new</em>' : ''}<small>${p.text}</small>${on ? '<i>In use</i>' : why || !own ? `<i>${[own ? '' : s.wanted === p.id ? 'Wanted' : many(left, 'step') + ' away', why].filter(Boolean).join('. ')}</i>` : ''}${off}</span>`, () => this.pick(p.id), this.picked === p.id); c.dataset.skill = p.id; g.append(c); if (own && !on && slot !== undefined) wait.push([c, p.id]);
    } b.append(g);
    // what each would do in that place, a few at a time so that the page never stops
    if (wait.length) { const mine = this.run, now = this.worth(this.now).power, some = () => { if (mine !== this.run) return; const t0 = performance.now(); while (wait.length && performance.now() - t0 < 10) { const [c, k] = wait.shift()!, to = this.into(this.now, k, slot!); if (!to) continue; const v = this.worth(to).power; c.append(make(`<u class="${same(v, now) ? '' : v > now ? 'up' : 'down'}">${same(v, now) ? 'Same' : `${v > now ? '+' : '−'}${Math.round(Math.abs(v - now))}`}</u>`)); } if (wait.length) setTimeout(some, 0); }; setTimeout(some, 60); }
  }
  private facts(s: Shelf, p: Page) {
    const e = make('<div class="facts"></div>'), n = PAGES.filter((q) => s.known.includes(q.id) && goes(p, q)).length; if (n) e.append(but(deep(this.stack.length + 1), `Goes with ${n}`, () => this.go({ at: 'with', skill: p.id })));
    return e;
  }
  private tray(s: Shelf, p: Page) {
    const own = s.known.includes(p.id), on = s.slots.includes(p.id), e = make(`<section class="tray" aria-label="${p.name}">${medal(p.ico, on ? 'on' : own ? 'ready' : 'cool')}<div><b>${p.name}</b><p>${p.text}</p>${p.line ? `<p class="quip">${p.line}</p>` : ''}${p.line || p.open ? `<p class="quip"><small>${[p.line ? 'This line is a draft.' : 'Where he learns it is still open.', built(p.id) ? '' : 'Its power is a stand-in until it is built.'].filter(Boolean).join(' ')}</small></p>` : ''}</div></section>`), side = e.lastElementChild!, f = this.facts(s, p); const shut = but('shut-it', '<i></i>', () => this.back()); shut.setAttribute('aria-label', 'Close'); e.append(shut);
    if (own && !on && !this.into(this.now, p.id, 0)) e.append(make(`<p class="ask">Needs ${GRIPS[needs(p.id)!].needs}, and he has none yet.</p>`), f);
    else if (own && !on) {
      const now = this.worth(this.now), ways = s.slots.map((_, i) => this.into(this.now, p.id, i)!), all = ways.map((w) => this.worth(w)), best = this.hinted >= 0 ? this.hinted : all.reduce((a, w, i) => (w.power > all[a].power ? i : a), 0), out = s.slots[best]!, mine = s.uses[p.id] ?? 0, his = s.uses[out] ?? 0;
      e.append(make(`<div class="swapped"><small>${this.hinted >= 0 ? 'In' : 'Best in'} place of ${PAGE[out].name}</small>${this.meters(all[best], now, true)}</div>`));
      if (markOf(mine) < markOf(his)) { const v = this.worth(ways[best], 'all', (k) => (k === p.id ? his : s.uses[k] ?? 0)).power; if (!same(v, all[best].power) && v > all[best].power) e.lastElementChild!.append(make(`<small>He has not practised it much. With as much as ${PAGE[out].name}: power ${num('power', v)}.</small>`)); }
      const arm = this.wearing(this.now, ways[best]); if (arm) e.lastElementChild!.append(make(`<small class="grip">${arm}</small>`));
      e.append(f); e.append(make('<p class="ask">Press one of his four to swap it in.</p>'));
    } else if (own) { side.append(make(`<small>Used ${(s.uses[p.id] ?? 0).toLocaleString('en-GB')} times. ${FROMS[p.from]}${p.from === 'always' || p.from === 'tree' ? '' : `: ${p.where}`}.</small>`)); e.append(f, make('<p class="ask">In use. Press another of his four to trade places.</p>')); }
    else { side.append(make(`<small>Grows in ${LIMBS[GROWS[p.id].limb].name}${GROWS[p.id].limb.includes('/') ? `, under ${TREES[treeOf(GROWS[p.id].limb)].name}` : ''}.</small>`)); e.append(f);
      if (s.wanted === p.id) { f.prepend(but('loud', 'See the way there', () => { this.stacks.learn.length = 1; this.go({ at: 'wants' }, 'learn'); })); f.append(but('', 'Stop wanting it', () => this.want(null))); } else f.prepend(but('loud', `Want it: ${many(stepsLeft(s, p.id), 'step')}`, () => this.want(p.id))); }
    return e;
  }

  // ---- the trees
  private trees(b: HTMLElement, s: Shelf) {
    const p = s.wanted ? PAGE[s.wanted] : null; b.append(but('cross lv2', p ? `${medal(p.ico, 'on')}<span><small>Working towards</small><b>${p.name}</b><small>${many(stepsLeft(s, p.id), 'step')} left</small></span>` : `${medal('goblin')}<span><b>Pick one to work towards</b><small>Everything else is put away until he has it</small></span>`, () => this.go({ at: 'wants' })));
    const e = make('<div class="limb grove"></div>'), rank = (f: FileId) => (s.active.includes(f) ? 0 : met(s, f) ? 1 : 2);
    for (const f of FILE_IDS.filter((k) => open(s, k)).sort((x, y) => rank(x) - rank(y))) { const T = TREES[f], has = met(s, f), n = has ? spare(s, f) : 0, done = takenIn(s, T), all = total(T); const r = but(`branch lv2${has ? '' : ' far'}`, `${medal(FILES[f].ico, s.active.includes(f) ? 'on' : has ? 'ready' : 'cool')}<span><b>${T.name}</b>${n && done < all ? `<em class="pt">${n} to spend</em>` : ''}<small class="in">${!has ? `Shut until he meets ${T.teacher}` : `${done} of ${all} steps${s.active.includes(f) ? '. At work' : ''}`}</small><small>${T.limbs.map((l) => l.name).join(', ')}</small></span><u></u>`, () => this.go({ at: 'limb', id: f })); r.dataset.k = has ? (done ? '2' : '1') : '0'; e.append(r); }
    b.append(e);
  }

  // ---- wanting one thing
  private want(id: string | null) { const s = this.h.get(), was = s.wanted, name = id && PAGE[id].name; const news = want(s, id); this.all = false; this.picked = null; this.h.keep(); this.stacks.learn = [this.stacks.learn[0], { at: 'wants' }]; this.tab = 'learn'; this.open = true; this.draw('swap'); if (news.length) { this.learnt(news); return; } this.say(id ? `Wanted: ${name}. Everything else is put away.` : `He has stopped looking for ${was ? PAGE[was].name : 'it'}.`); }
  private learnt(news: string[]) { const k = news[0]; this.tab = 'use'; this.stacks.use.length = 1; this.view = 'files'; this.hinted = -1; this.stacks.use.push({ at: 'file', id: fileOf(PAGE[k]) as FileId }); this.picked = k; this.draw('swap'); this.say(`<b>${PAGE[k].name} is his.</b> Pick where it goes.`); }
  /** Something out in the world has taught him one. */
  taught(id: string) { const s = this.h.get(); if (learn(s, id)) { this.h.keep(); this.open = true; this.learnt([id]); } }
  private did(q: Step) { const s = this.h.get(); this.h.pretend!(q); const news = settle(s); this.h.keep(); if (news.length) this.learnt(news); else this.draw(); }
  private words_(q: Step): { name: string; how: string } { if (q.do === 'meet') return { name: `Meet ${TREES[q.tree].teacher}`, how: `In Gloomreach. They open the ${TREES[q.tree].name} tree.` }; const g = LIMBS[q.limb].rungs[q.n - 1]; return { name: g.name, how: g.text }; }
  /** Only the way there. What is behind him folds up, what is next stands out, the rest waits. */
  private path(b: HTMLElement, s: Shelf, id: string) {
    const p = PAGE[id], all = pathTo(s, id), left = all.filter((q) => !q.done), done = all.length - left.length, tree = treeOf(GROWS[id].limb), T = TREES[tree];
    b.append(make(`<div class="poster"><small>Wanted</small>${medal(p.ico, 'on')}<b>${p.name}</b><p>${p.text}</p><i>${many(left.length, 'step')} left</i></div>`));
    const e = make('<ol class="path"></ol>'); if (done) e.append(make(`<li class="past"><b>${many(done, 'step')} behind him</b></li>`));
    left.forEach((q, i) => { const w = this.words_(q), now = !i, li = make(`<li class="${now ? 'now' : ''}"><b>${w.name}</b><span>${w.how}</span>${now && q.do === 'rung' ? `<em class="how">Needs one more level of ${T.name}. ${T.about}</em>` : ''}</li>`);
      if (now) { const a = make('<div class="acts"></div>'); a.append(but('loud', q.do === 'meet' ? 'Go to Gloomreach' : 'Go and do it', () => this.say('In the game this would take him there.'))); if (this.h.pretend) a.append(but('', 'Pretend he did', () => this.did(q))); li.append(a); } e.append(li); });
    e.append(make(`<li class="prize"><b>${p.name}</b></li>`)); b.append(e, make('<p class="none">Every level he earns in this tree is spent on the way there by itself.</p>'));
    const a = make('<div class="acts end"></div>'); a.append(but('', 'See the whole tree', () => { this.all = true; this.go({ at: 'limb', id: tree }, 'learn'); }), but('', 'Want something else', () => { this.want(null); })); b.append(a);
  }
  private wants(b: HTMLElement, s: Shelf) {
    b.append(make(`<header>${sign('Wanted')}<p>Pick one thing for him to work towards. The rest is put away until he has it.</p></header>`)); const g = make('<div class="wishes"></div>'); for (const w of WISHES) g.append(but('lv3', `${medal(w.ico)}<span>${w.say}</span>`, () => this.go({ at: 'wish', id: w.id }))); b.append(make('<h3>What is he after?</h3>'), g);
    b.append(make('<h3>Nearest</h3>')); const near = PAGES.filter((p) => p.from === 'tree' && !s.known.includes(p.id)).sort((x, y) => stepsLeft(s, x.id) - stepsLeft(s, y.id) || fits(s, y) - fits(s, x)); this.cards(b, s, near.slice(0, 5)); if (!near.length) b.append(make('<p class="none">The trees have nothing left to give.</p>'));
  }

  /** One limb, read downwards: a rung, what grows beside it, and any branch that leaves there. */
  private limb(b: HTMLElement, s: Shelf, l: Limb) {
    const t = treeOf(l.id), T = TREES[t], up = upOf(l.id), has = met(s, t), n = has ? spare(s, t) : 0, way = s.wanted && treeOf(GROWS[s.wanted].limb) === t ? pathIn(s, s.wanted) : null, only = !!way && !this.all && !!way[l.id], got = s.taken[l.id] ?? 0, can = has && reached(s, l.id);
    const top = make(`<div class="spend"><p>${!has ? `Shut until he meets ${T.teacher}.` : `<b>${n}</b> to spend. `}</p></div>`); b.append(top);
    if (!up && has) {
      if (s.active.includes(t)) top.append(make('<i>At work</i>'));
      else if (s.active.length < ACTIVE) top.append(but('', 'Put it to work', () => { work(s, t); this.h.keep(); this.draw(); }));
      else { const w = make(`<div class="instead"><p>Resting. Put it to work instead of</p></div>`); for (const o of s.active) w.append(but('', TREES[o].name, () => { const was = [...s.active]; work(s, t, o); this.h.keep(); this.draw(); this.say(`${T.name} is at work. ${TREES[o].name} rests.`, () => { s.active = was; this.h.keep(); this.draw(); }); })); b.append(w); }
    }
    if (way?.[l.id]) { const v = make('<div class="views two"></div>'); v.append(but('', `Only the way to ${PAGE[s.wanted!].name}`, () => { this.all = false; this.draw(); }, only), but('', 'Everything', () => { this.all = true; this.draw(); }, !only)); b.append(v); }
    if (up && !can && has) b.append(make(`<p class="none">Opens after ${LIMBS[up].rungs[l.after - 1].name}. Have a look round.</p>`));
    const grip = up && gripOf(l.id); if (grip && GRIP_OF[s.hand] !== grip) { const w = s.owned.find((h) => GRIP_OF[h] === grip), n = make(`<div class="instead"><p>Works with ${GRIPS[grip].needs}. ${w ? '' : 'He has none yet.'}</p></div>`); if (w) n.append(but('', `Take up the ${handName(w)}`, () => { const to = { ...this.now, hand: w }; this.set(to, this.wearing(this.now, to)); })); b.append(n); } else if (grip) b.append(make(`<p class="none">Works with ${GRIPS[grip].needs}, as he has now.</p>`));
    const e = make('<div class="limb"></div>'); e.dataset.id = l.id; let skipped = 0;
    l.rungs.forEach((g, i) => {
      const at = i + 1, his = got >= at, next = can && got === i, on = way && at <= (way[l.id] ?? 0); if (only && !on) { skipped++; return; }
      const row = make(`<div class="rung${his ? ' his' : next && n > 0 ? ' next' : ''}${on ? ' way' : ''}" data-k="${his ? 2 : on ? 1 : 0}">${g.form ? medal(FORMS[g.form].ico, his ? 'ready' : 'cool') : ''}<span><b>${g.name}</b>${g.form ? `<small class="kind">Form${his ? (s.form === g.form ? '. In use' : '. He has it') : ''}</small>` : ''}<small>${g.text}</small>${g.price ? `<small class="in-price">${butHe(g.price)}</small>` : ''}${g.line ? `<small class="quip">${g.line}</small>` : ''}</span></div>`);
      if (next && n > 0) row.append(but('take', 'Take it', () => { takeRung(s, l.id); const news = settle(s); this.h.keep(); if (news.length) this.learnt(news); else this.draw(); }));
      else if (his && got === at && !held(s, l.id)) row.append(but('give', 'Give back', () => { giveRung(s, l.id); this.h.keep(); this.draw(); })); e.append(row);
      for (const f of l.fruit.filter((x) => x.after === at && shown(s, PAGE[x.skill]))) { if (only && f.skill !== s.wanted) { skipped++; continue; } const p = PAGE[f.skill], own = s.known.includes(p.id); const r = but(`fruit${own ? ' his' : ''}${s.wanted === p.id ? ' way' : ''}`, `${medal(p.ico, own ? 'ready' : s.wanted === p.id ? 'on' : 'cool')}<span><b>${p.name}</b><small class="kind">Skill${own ? '. He has it' : ''}</small><small>${p.text}</small></span>`, () => this.pick(p.id), this.picked === p.id); r.dataset.skill = p.id; e.append(r); }
      for (const q of l.limbs.filter((x) => x.after === at)) { const w = way && under(q).some((x) => way[x.id]); if (only && !w) { skipped++; continue; } const kids = under(q).flatMap((x) => x.fruit).filter((x) => shown(s, PAGE[x.skill])), prize = kids.find((x) => !s.known.includes(x.skill)); const r = but(`branch ${deep(l.id.split('/').length + 2)}${w ? ' way' : ''}${reached(s, q.id) && has ? '' : ' far'}`, `<span><b>${q.name}</b>${gripOf(q.id) && gripOf(q.id) !== gripOf(l.id) && gripOf(q.id) !== GRIP_OF[s.hand] ? `<small class="grip">Needs ${GRIPS[gripOf(q.id)!].needs}</small>` : ''}<small class="in">Branch, ${takenIn(s, q)} of ${total(q)} steps${prize ? `. Gives ${PAGE[prize.skill].name}` : ''}</small>${q.about === 'To be written' ? '' : `<small>${q.about}</small>`}</span><u></u>`, () => this.go({ at: 'limb', id: q.id })); r.dataset.k = w ? '1' : takenIn(s, q) ? '2' : '0'; e.append(r); }
    });
    b.append(e); if (l.rungs.some((g, i) => g.form && got > i)) b.append(but('cross end lv2', '<span>Choose his form</span>', () => this.go({ at: 'form' }, 'use'))); if (l.rungs.some((g) => g.written)) b.append(make('<p class="none">The names, rules and lines of these steps are drafts, and power does not count them yet, forms aside.</p>')); if (skipped) b.append(but('quiet', `${skipped} put away. Show everything`, () => { this.all = true; this.draw(); }));
  }
  /** The wood itself: one trunk down the left, a twig to each skill, a bough to each branch. */
  private wood(s: Shelf, e: HTMLElement) {
    const css = getComputedStyle(e), v = (k: string) => css.getPropertyValue(k).trim().slice(1), [INK, BOTTLE, SAGE, VERDI, CREAM] = ramp(`060d0c ${v('--bottle')} ${v('--sage')} ${v('--verdi')} f8e8c0`), [BRASS, GOLD, BRIGHT] = ramp('7a4e1a d6a038 ffdf8a'), H = e.offsetHeight, c = document.createElement('canvas'), w = new Sheet(64, H), rows = [...e.children] as HTMLElement[]; void s;
    const X = (y: number) => 17 + Math.sin(y / 23) * 3.4 + Math.sin(y / 9.3) * 1.2, tone = (k: number) => (k === 2 ? [BRASS, GOLD, BRIGHT] : k === 1 ? [SAGE, VERDI, CREAM] : [BOTTLE, SAGE, SAGE]);
    const seg = (y0: number, y1: number, k: number) => { const [d, m, l] = tone(k); for (const [g, col] of [[2, INK], [0, d]] as const) for (let y = Math.max(0, y0); y < y1; y++) { const r = 5 + g + Math.sin(y / 13) * 0.8; for (let x = X(y) - r; x <= X(y) + r; x++) w.set(x, y, col); } for (let y = Math.max(0, y0); y < y1; y++) { w.set(X(y) - 2, y, m); w.set(X(y) - 1, y, m); if (hash(y >> 2, 3) > 0.4) w.set(X(y) - 3, y, l); } };
    const mid = (r: HTMLElement) => Math.round(r.offsetTop + r.offsetHeight / 2); let y = 0;
    for (const r of rows) { if (!r.classList.contains('rung')) continue; const m = mid(r); seg(y, m, +r.dataset.k!); y = m; } const lastRung = [...rows].reverse().find((r) => r.classList.contains('rung')); seg(y, Math.min(H, Math.max(lastRung ? mid(lastRung) + 30 : 0, rows.length ? mid(rows[rows.length - 1]) - 16 : 0)), 0);
    for (const r of rows) { const m = mid(r), k = r.classList.contains('his') ? 2 : r.classList.contains('way') ? 1 : +(r.dataset.k ?? 0), [d, md] = tone(k);
      if (r.classList.contains('rung')) { for (const [q, col] of [[11, INK], [9, k ? md : SAGE], [6, k === 2 ? BRIGHT : INK]] as const) w.fill((a, b) => (Math.abs(a - X(m)) + Math.abs(b - m) <= q ? col : 0), 0, m - 13, 40, m + 14); continue; }
      const fat = r.classList.contains('branch') ? 5 : 2; for (const [g, col] of [[2, INK], [0, d]] as const) for (let i = 0; i <= 46; i++) { const u = i / 46, yy = m - 22 + 22 * Math.sin(u * 1.57), f = fat + g - u * (fat > 3 ? 1 : 0); for (let j = -f / 2; j <= f / 2; j++) w.set(X(m - 22) + u * 34, yy + j, col); } }
    c.className = 'wood'; w.to(c); c.style.height = `${H}px`; e.prepend(c);
  }

  // ---- finding
  private finder(b: HTMLElement, s: Shelf) {
    const box = make<HTMLInputElement>(`<input type="search" placeholder="A name, a person, a foe, a word" aria-label="Find a skill" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">`), ties = make('<div class="ties"></div>'), out = make('<div></div>'); box.value = this.words;
    const fill = () => {
      ties.hidden = !!this.words.trim() && !this.tie; ties.replaceChildren(...TIE_IDS.map((t) => but('', TIES[t].name, () => { this.tie = this.tie === t ? null : t; fill(); }, this.tie === t))); out.replaceChildren();
      const seen = PAGES.filter((p) => shown(s, p)); let l = this.words.trim() ? find(this.words, seen) : this.tie ? seen : []; if (this.tie) l = l.filter((p) => ([...p.gives, ...p.takes] as string[]).includes(this.tie!));
      if (!this.words.trim() && !this.tie) out.append(make('<p class="none">Type a few letters, or press a word above. </p>')); else if (!l.length) out.append(make('<p class="none">Nothing by that name.</p>'));
      const mine = l.filter((p) => s.known.includes(p.id)), rest = l.filter((p) => !s.known.includes(p.id)).sort((x, y) => stepsLeft(s, x.id) - stepsLeft(s, y.id)); if (this.words.trim()) { const order = new Map(l.map((p, i) => [p, i])); rest.sort((x, y) => order.get(x)! - order.get(y)!); }
      for (const [t, q] of [['He has', mine], ['Not his yet', rest]] as const) if (q.length) { out.append(make(`<h3>${t}</h3>`)); this.cards(out, s, q.slice(0, 24)); } chips(out);
    };
    box.oninput = () => { this.words = box.value; fill(); }; b.append(box, ties, out); fill();
  }

  /** What is left on the screen while he fights: his four, and the one thing he is after. */
  private fight(s: Shelf) {
    const e = make('<div class="fight"></div>'), box = make('<div class="stand"></div>'), boss = but('door', `${medal('boss')}<span><b>The Sexton</b><small>At the door. Read the brief</small></span>`, () => { this.open = true; this.tab = 'sets'; this.stacks.sets.length = 1; this.go({ at: 'brief', id: 'watchman' }, 'sets'); }); e.append(box);
    if (!s.wanted) box.append(but('hunt none', '<span><b>Nothing wanted</b><small>Pick a skill to work towards</small></span>', () => { this.stacks.learn.length = 1; this.go({ at: 'wants' }, 'learn'); }));
    else { const p = PAGE[s.wanted], all = pathTo(s, p.id), left = all.filter((q) => !q.done), w = this.words_(left[0]); box.append(but('hunt', `${medal(p.ico, 'on')}<span><b>${p.name}</b><small>Next: ${w.name}</small><u><s style="width:${(1 - left.length / all.length) * 100}%"></s></u></span>`, () => { this.stacks.learn.length = 1; this.go({ at: 'wants' }, 'learn'); })); }
    box.append(boss);
    if (s.form) { const F = FORMS[s.form], m = but('turning', `${medal(F.ico)}<span>${F.name}</span><u><s></s></u>`, () => this.go({ at: 'form' }, 'use')); m.setAttribute('aria-label', `${F.name}: ${F.fills} Choose his form`); e.append(m); }
    return e;
  }
}
