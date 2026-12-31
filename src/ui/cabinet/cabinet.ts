import { chips, sign } from '../kit';
import { Sheet, hash, ramp } from '../look/dots';
import { BREAKS, BRIEFS, type BossId, type Entry, FILES, FILE_IDS, type FileId, FORMS, FORM_IDS, FROMS, GRIPS, GRIP_OF, type Hand, LIMBS, LINE, PAGE, PAGES, PLACE_TOP, THINGS, WORN, type Page, type Shelf, type Step, TIES, TIE_IDS, TREES, WISHES, answers, built, canTurn, entryName, find, fits, folderName, folderOf, foldersOf, gearSkills, giveBack, goes, gripOf, handFor, handName, hisForm, inFile, learn, met, needs, open, packed, pathTo, placeCost, playedBy, raise, settle, shown, spare, standing, stepsLeft, stuck, takenIn, treeOf, unlock, want, withIn, working, works } from '../../sim/library';
import { type Against, BOSS_IDS, PLACE_GAIN, type Worth, measure } from '../../sim/measure';
import { WEAPONS, markOf } from '../../sim/data';
import type { State } from '../../sim/engine';
import type { TemperId } from '../../sim/roots';

/* One cabinet. A drawer for each sort of goblin he is, folders side by side in the drawer, and in each folder a line of cards: what he has, what he could
   unlock next and what is still locked. So there is one place to look for a skill, whether to use it or to unlock it. Loadouts sit beside the cabinet.
   The way back is always the top left corner, and says where it goes. This file only shows things: the rules are in sim/library.ts, and what four
   skills are worth comes from sim/measure.ts. */
const make = <T extends HTMLElement = HTMLElement>(html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as T; };
const medal = (ico: string, state: 'ready' | 'cool' | 'on' = 'ready') => `<span class="medal"><canvas class="chip" data-id="${ico}" data-state="${state}"></canvas></span>`;
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const but = (cls: string, html: string, go: () => void, on?: boolean) => { const b = make<HTMLButtonElement>(`<button class="${cls}"${on === undefined ? '' : ` aria-pressed="${on}"`}>${html}</button>`); b.onclick = go; return b; };

/** A price, said as one. */
const butHe = (t: string) => `But ${t[0].toLowerCase()}${t.slice(1)}`;
type Tab = 'use' | 'sets';
type Four = (string | null)[];
/** Four skills and the weapon they go with. */
export interface Set4 { four: Four; hand: Hand; /** His coat, and two from his sack. */ worn: Four; /** What he turns into. */ form: TemperId | null }
const like = (a: Set4, b: Set4) => a.hand === b.hand && a.form === b.form && a.worn.every((x, i) => x === b.worn[i]) && a.four.every((x, i) => x === b.four[i]);
const gripIco = (h: Hand) => (h === 'knuckles' ? 'fight' : h === 'jotunn' ? 'club' : h);
/** The four things he carries: what each is called, its picture, and what it brings. */
const carried = (x: Set4) => { const k = gearSkills(x.hand, x.worn); return [{ name: handName(x.hand), ico: gripIco(x.hand), skill: k[0], always: x.hand === 'knuckles' || x.hand === 'jotunn' || k[0] ? '' : WEAPONS[x.hand].held }, ...x.worn.map((id, i) => { const t = id ? THINGS[id] : null; return { name: t?.name ?? 'Nothing', ico: t?.ico ?? (i ? 'sack' : 'coat'), skill: k[i + 1], always: t?.always ?? '' }; })]; };
type Spot = { at: 'files' } | { at: 'file'; id: FileId } | { at: 'beside'; slot: number } | { at: 'with'; skill: string } | { at: 'places' } | { at: 'wear'; place: number } | { at: 'form' } | { at: 'wants' } | { at: 'sets' } | { at: 'brief'; id: BossId } | { at: 'compare' } | { at: 'choose'; side: 0 | 1; /** Below nothing for what he carries: -1 the weapon, then the coat and the sack, and -5 what he turns into. */ slot: number };
type View = 'files' | 'best' | 'new' | 'find';
const VIEWS: Record<View, string> = { files: 'Drawers', best: 'Best fit', new: 'Newest', find: 'Find' };
const ROOT: Record<Tab, Spot> = { use: { at: 'files' }, sets: { at: 'sets' } };
const TABS: Record<Tab, string> = { use: 'Skills', sets: 'Loadouts' };
/** What the way back to a page says. */
const called = (at: Spot): string => at.at === 'files' ? 'All drawers' : at.at === 'sets' ? 'Loadouts' : at.at === 'file' ? FILES[at.id].name : at.at === 'beside' ? 'His slot' : at.at === 'with' ? 'Goes together' : at.at === 'places' ? 'His slots' : at.at === 'form' ? 'His form' : at.at === 'wear' ? 'His gear' : at.at === 'wants' ? 'Work towards' : at.at === 'brief' ? BRIEFS[at.id].name : at.at === 'compare' ? 'Side by side' : 'Pick one';
const AUTO: Record<Shelf['auto'], string> = { tap: 'Wait for me', every: 'On every foe', boss: 'Only on bosses' };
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
  open = false; tab: Tab = 'use'; private stacks: Record<Tab, Spot[]> = { use: [ROOT.use], sets: [ROOT.sets] }; /** The folder each drawer was left at. */ private left = new Map<FileId, string>(); private wish = 'mates'; private just: string | null = null; /** The skill he has only just been given. */ private won: string | null = null;
  private mock: [Set4, Set4] | null = null; private against: Against = 'all'; private cache = new Map<string, Worth>(); private run = 0;
  private view: View = 'files'; private picked: string | null = null; private words = ''; private tie: string | null = null; private scrolls = new Map<Spot, number>(); private last = 0; private hinted = -1;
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
  /** A drawer always sits under the cabinet, however he got there, so that going back goes up. */
  private reach(spot: Spot) {
    if (spot.at === 'file') this.tab = 'use'; const was = this.stack; if (spot.at === ROOT[this.tab].at) was.length = 1; else if (spot.at === 'file') this.stacks.use = [was[0], was.find((y) => JSON.stringify(y) === JSON.stringify(spot)) ?? spot]; else was.push(spot);
  }
  /** Opens a drawer at one folder. */
  private folder(limb: string) { const id = treeOf(limb); this.left.set(id, limb); this.stacks.use.forEach((x) => { if (x.at === 'file' && x.id === id) this.scrolls.delete(x); }); this.go({ at: 'file', id }, 'use'); }
  private home() { this.mark(); this.hush(); this.picked = null; this.open = false; this.draw(); }
  back() { this.hush(); if (this.picked) { this.picked = null; this.draw(); return; } if (this.stack.length > 1) { this.mark(); this.rise(this.stack.length - 1); } else { this.open = false; this.draw(); } }
  private turn(tab: Tab) { this.mark(); this.hush(); this.picked = null; if (this.open && this.tab === tab) this.stack.length = 1; this.tab = tab; this.open = true; this.draw('swap'); }
  private mark() { const b = this.root.querySelector<HTMLElement>('.page:last-of-type .leafs'); if (b && this.open) this.scrolls.set(this.here, b.scrollTop); }

  /** What four skills are worth to him as he stands. Remembered, since the answer never changes until he does. */
  private worth(set: Set4, against: Against = 'all', uses?: (k: string, i: number) => number): Worth {
    const s = this.h.get(), four = working(set.four, set.hand), body = this.h.body(), extra = gearSkills(set.hand, set.worn), all = playedBy([...four, ...extra]), play = all.slice(0, 4), gear = all.slice(4).map((k) => k && { skill: k }); body.hand = set.hand === 'knuckles' || set.hand === 'jotunn' ? 'sock' : set.hand; const ins = four.map((k, i) => k && play[i] && { skill: play[i]!, uses: uses ? uses(k, i) : s.uses[k] ?? 0, level: s.places[i] }).map((x) => x || null);
    const key = [against, set.hand, body.level, body.mile, ...Object.values(body.gear), ...ins.map((x) => (x ? `${x.skill}${markOf(x.uses)}/${x.level}` : '-')), ...extra, set.form].join('|'); let w = this.cache.get(key); if (!w) { if (this.cache.size > 900) this.cache.clear(); this.cache.set(key, w = measure(body, ins, against, gear, set.form && FORMS[set.form].skills ? null : set.form)); } return w;
  }

  private get now(): Set4 { const s = this.h.get(); return { four: [...s.slots], hand: s.hand, worn: [...s.worn], form: s.form }; }
  /** A set with a skill put in it, and whatever that skill has to be held with. Null when he owns nothing that will do. */
  private into(set: Set4, id: string, slot: number): Set4 | null { const hand = handFor(this.h.get().owned, set.hand, id); return hand && { four: withIn(set.four, id, slot), hand, worn: set.worn, form: set.form }; }
  /** What stops working on the way from one set to another. */
  private lost(a: Set4, b: Set4) { return b.four.filter((k) => k && a.four.includes(k) && works(k, a.hand) && !works(k, b.hand)).map((k) => PAGE[k!].name); }
  private wearing(a: Set4, b: Set4) { const l = this.lost(a, b); return a.hand === b.hand ? '' : `Takes up the ${handName(b.hand)}${l.length ? `, so ${l.join(' and ')} ${l.length > 1 ? 'do' : 'does'} nothing` : ''}.`; }
  private set(to: Set4, told: string) { const s = this.h.get(), was = this.now, before = this.worth(was).power; s.slots = [...to.four]; s.hand = to.hand; s.worn = [...to.worn]; s.form = hisForm(s, to.form); this.h.keep(); this.draw(); const odd = [was, to].some((x) => x.form && FORMS[x.form].skills) && was.form !== to.form; this.say(`${told}${odd ? '' : ` Power ${num('power', before)} to ${num('power', this.worth(to).power)}.`}`, () => { s.slots = was.four; s.hand = was.hand; s.worn = was.worn; s.form = was.form; this.h.keep(); this.draw(); }); }

  draw(how?: 'dive' | 'rise' | 'swap') {
    const s = this.h.get(), r = this.root, old = how && how !== 'swap' && !matchMedia('(prefers-reduced-motion: reduce)').matches ? r.querySelector<HTMLElement>('.page:last-of-type') : null, box = old?.getBoundingClientRect(), slid = old?.querySelector('.leafs')?.scrollTop ?? 0; this.run++; if (!how) this.mark();
    r.className = `${this.open ? 'open' : 'shut'}${this.wide ? ' wide' : ''} in-${this.tab}${this.open && this.here.at === 'file' ? ' in-drawer' : ''}${r.dataset.strip ? ' strip' : ''}`; r.replaceChildren();
    const bar = this.bar(s), rack = make('<div class="racks"></div>'), wearing = this.open && !this.picked && this.here.at === 'wear'; if (!wearing) rack.append(this.rack(s)); if (wearing || !this.open) rack.append(this.carry(wearing));
    if (!this.open) { r.append(this.fight(s), rack, bar); chips(r); this.overHim(); return; }
    const pages = make('<div class="pages"></div>'), top = this.wide ? this.trail(s, this.here) : null, show = this.wide && this.stack.length > 1 ? [this.stack[0], this.here] : [this.here];
    for (const spot of show) { const p = this.page(s, spot); if (how && spot === this.here) p.classList.add(how); p.classList.add(deep(this.stack.indexOf(spot) + 1)); if (!top) p.prepend(this.trail(s, spot)); pages.append(p); } if (top) { top.classList.add(deep(this.stack.length)); pages.prepend(top); }
    if (this.wide && show.length < 2) { const p = this.page(s, this.tab === 'use' ? { at: 'beside', slot: -1 } : { at: 'compare' }); p.classList.add('lv1'); pages.append(p); }
    r.append(pages); if (this.picked) r.append(this.tray(s, PAGE[this.picked])); r.append(rack, bar); chips(r);
    // measured only once everything is in place
    r.style.setProperty('--foot', `${rack.offsetHeight + bar.offsetHeight + 8}px`);
    show.forEach((spot, i) => { const b = pages.querySelectorAll(':scope > .page')[i].querySelector<HTMLElement>('.leafs'); if (b) b.scrollTop = this.scrolls.get(spot) ?? 0; });
    if (how === 'dive' || how === 'rise') { // the page he leaves rushes past, or shrinks back into the thing it came out of
      const p = pages.lastElementChild as HTMLElement, q = p.getBoundingClientRect(); for (const [e, z] of [[p, q], [old, box]] as const) if (e && z) { e.style.setProperty('--ex', `${this.eye.x - z.left}px`); e.style.setProperty('--ey', `${this.eye.y - z.top}px`); }
      if (old && box) { const o = pages.getBoundingClientRect(); old.className = old.className.replace(/ (dive|rise|swap)\b/g, ''); old.classList.add('ghost', how); old.inert = true; old.setAttribute('aria-hidden', 'true'); Object.assign(old.style, { left: `${box.left - o.left}px`, top: `${box.top - o.top}px`, width: `${box.width}px`, height: `${box.height}px` }); pages.prepend(old); old.querySelector('.leafs')!.scrollTop = slid; setTimeout(() => old.remove(), 360); }
    }
    if (this.picked) { const c = r.querySelector<HTMLElement>(`[data-skill="${this.picked}"]`), t = r.querySelector<HTMLElement>('.tray')!, b = c?.closest<HTMLElement>('.leafs'); if (c && b) { b.style.paddingBottom = `${t.offsetHeight + 12}px`; const over = c.getBoundingClientRect().bottom - t.getBoundingClientRect().top + 10; if (over > 0) b.scrollTop += over; } }
    if (this.just) { r.querySelector(`[data-card="${this.just}"]`)?.classList.add('landed'); this.just = null; }
  }
  /** Puts the medal over his head, wherever the picture has been cropped to. */
  private overHim() {
    const e = this.root.querySelector<HTMLElement>('.fight'), m = e?.querySelector<HTMLElement>('.turning'); if (!e || !m) return; const W = e.clientWidth, H = e.clientHeight, z = Math.max(W / 446, H / 440), x = (W - 446 * z) * 0.45 + 140 * z, y = (H - 440 * z) * 0.78 + 232 * z, top = e.querySelector<HTMLElement>('.stand')!.offsetTop;
    m.style.left = `${Math.max(6, Math.min(W - m.offsetWidth - 6, x - m.offsetWidth / 2))}px`; m.style.top = `${Math.max(6, Math.min(y, top - 6) - m.offsetHeight)}px`;
  }
  say(text: string, undo?: () => void) { document.getElementById('said')?.remove(); const e = make(`<div id="said" role="status"><span>${text}</span></div>`); if (undo) e.append(but('', 'Undo', () => { undo(); e.remove(); })); this.root.parentElement!.append(e); clearTimeout(this.last); this.last = window.setTimeout(() => e.remove(), 4200); }

  // ---- always there
  private bar(s: Shelf) {
    const e = make('<nav class="thumb"></nav>'), n = spare(s); e.append(but('', `<span>Goblin</span>${n > 0 ? `<em>${n}</em>` : ''}`, () => { if (!this.open) this.tab = 'use'; this.turn(this.tab); }, this.open));
    for (const [k, name] of Object.entries(ELSEWHERE)) e.append(but('off', `<span>${k}</span>`, () => this.say(`${name} ${name === 'The Sack' ? 'is' : 'are'} not in this trial. The button is here to show where it sits.`)));
    return e;
  }
  /** The top of a page: the way back in the corner, and what he has to spend. On a first page the way back is to the fight, and the cabinet and the loadouts sit beside it. */
  private trail(s: Shelf, spot: Spot) {
    const at = this.stack.indexOf(spot), e = make('<nav class="trail"></nav>'), n = spare(s), up = at < 1 ? 'Fight' : called(this.stack[at - 1]), b = but(`goback ${at < 1 ? 'out' : deep(at)}`, `<i></i><span>${up}</span>`, () => (at < 1 ? this.home() : this.back())); b.setAttribute('aria-label', at < 1 ? 'Back to the fight' : `Back to ${up}`); e.append(b);
    if (at < 1) { const row = make('<div role="group" aria-label="Goblin"></div>'); for (const k of Object.keys(TABS) as Tab[]) row.append(but('', `<span>${TABS[k]}</span>`, () => this.turn(k), this.tab === k)); e.append(row); }
    if (this.tab === 'use') e.append(make(`<p class="pts${n > 0 ? ' some' : ''}"><b>${n}</b> ${n === 1 ? 'point' : 'points'}</p>`)); return e;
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
    const e = make(`<div class="rack carry${named ? ' named' : ''}" role="group" aria-label="What his gear does"></div>`); carried(this.now).forEach((c, i) => { const p = c.skill ? PAGE[c.skill] : null, b = but('', `${medal(p?.ico ?? c.ico, p ? 'ready' : 'cool')}${named ? `<span>${p?.name ?? (c.always ? 'Passive' : 'Nothing')}</span>` : ''}`, () => { if (this.here.at === 'wear' && this.open) { this.stack[this.stack.length - 1] = { at: 'wear', place: i }; this.draw(); } else this.go({ at: 'wear', place: i }, 'use'); }); b.setAttribute('aria-label', `${WORN[i]}: ${c.name}${p ? `, ${p.name}` : ''}`); e.append(b); }); return e;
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
  private pick = (id: string) => { this.won = null; if (this.here.at === 'choose') { this.chosen(id); return; } this.picked = this.picked === id ? null : id; this.draw(); };

  // ---- pages
  private page(s: Shelf, at: Spot): HTMLElement {
    const p = make('<section class="page"><div class="leafs"></div></section>'), b = p.firstElementChild as HTMLElement;
    const head = (t: string, note: string, extra = '') => b.append(make(`<header>${sign(t)}<p>${note}</p>${extra}</header>`));
    if (at.at === 'files') this.files(b, s);
    else if (at.at === 'file') { this.drawer(p, b, s, at.id);
    } else if (at.at === 'beside') {
      const k = s.slots[at.slot], others = s.slots.filter((x, i) => x && i !== at.slot) as string[], score = (q: Page) => others.filter((o) => goes(PAGE[o], q)).length;
      if (k) { head(PAGE[k].name, PAGE[k].text); b.append(this.facts(s, PAGE[k]), this.place(s, at.slot)); b.append(make('<h3>Or in its slot</h3>')); } else head('Best fit', 'What goes with the most of his four.');
      this.cards(b, s, s.known.filter((x) => !s.slots.includes(x)).map((x) => PAGE[x]).map((q) => ({ q, n: score(q) })).sort((a, c) => c.n - a.n).slice(0, 16).map((x) => x.q), others, k ? at.slot : undefined);
    } else if (at.at === 'with') {
      const a = PAGE[at.skill]; head('Goes together', `What works with ${a.name}, and why.`);
      for (const his of [true, false]) { const l = PAGES.filter((q) => s.known.includes(q.id) === his && shown(s, q) && goes(a, q)); if (!l.length) continue; b.append(make(`<h3>${his ? 'He has' : 'Not his yet'}</h3>`)); if (!his) l.sort((x, y) => stepsLeft(s, x.id) - stepsLeft(s, y.id)); this.cards(b, s, l, [a.id]); }
    } else if (at.at === 'places') { head('His four slots', 'Each slot grows, and whatever is in it hits and heals harder.'); b.append(this.studied(s)); s.slots.forEach((_, i) => b.append(this.place(s, i, true))); }
    else if (at.at === 'wear') {
      head('His gear', 'Each place brings one big skill with a long rest, or something small that is always at work.'); this.dividers(b, carried(this.now).map((c, i) => ({ name: WORN[i], small: c.name, on: at.place === i, go: () => { this.stack[this.stack.length - 1] = { at: 'wear', place: i }; this.draw(); } })));
      this.arms(b, s, this.now, at.place, (to, name) => this.set(to, `${this.wearing(this.now, to) || `${name}.`}`));
    } else if (at.at === 'form') { head('His form', 'One at a time. It fills up in a fight.'); this.forms(b, s, this.now, (to) => this.set(to, to.form ? `He turns into ${FORMS[to.form].name} now.` : 'He stays small.')); }
    else if (at.at === 'wants') { if (s.wanted) this.path(b, s, s.wanted); else this.wants(b, s);
    } else if (at.at === 'sets') this.sets(b, s);
    else if (at.at === 'brief') this.brief(b, s, at.id);
    else if (at.at === 'compare') this.compare(b, s);
    else if (at.slot === -5) { head('His form', `For ${at.side ? 'the second' : 'the first'} set. Nothing changes in the fight.`); this.forms(b, s, this.mock![at.side], (to) => { this.mock![at.side] = to; this.back(); }); }
    else if (at.slot < 0) { head(WORN[-1 - at.slot], `For ${at.side ? 'the second' : 'the first'} set. Nothing changes in the fight.`); this.arms(b, s, this.mock![at.side], -1 - at.slot, (to) => { this.mock![at.side] = to; this.back(); }); }
    else { head('Pick one', `For ${at.side ? 'the second' : 'the first'} set. Nothing changes in the fight.`); const four = this.mock![at.side].four.filter((x, i) => x && i !== at.slot) as string[]; this.cards(b, s, s.known.map((x) => PAGE[x]).filter((q) => !this.mock![at.side].four.includes(q.id)).sort((a, c) => four.filter((o) => goes(PAGE[o], c)).length - four.filter((o) => goes(PAGE[o], a)).length), four); }
    return p;
  }
  private files(b: HTMLElement, s: Shelf) {
    b.append(make(this.meters(this.worth(this.now)))); const w = s.wanted ? PAGE[s.wanted] : null, aim = () => but('cross lv2', w ? `${medal(w.ico, 'on')}<span><small>Working towards</small><b>${w.name}</b><small>${many(stepsLeft(s, w.id), 'point')} to go</small></span>` : `${medal('goblin')}<span><b>Pick one to work towards</b><small>His points then go there by themselves</small></span>`, () => this.go({ at: 'wants' })); if (w) b.append(aim());
    const v = make('<div class="views" role="group" aria-label="How to look through it"></div>'); for (const k of Object.keys(VIEWS) as View[]) v.append(but('', VIEWS[k], () => { this.view = k; this.scrolls.delete(this.here); this.draw(); if (k === 'find') this.root.querySelector<HTMLInputElement>('input')?.focus(); }, this.view === k)); b.append(v);
    if (this.view === 'best') this.cards(b, s, s.known.filter((k) => !s.slots.includes(k)).map((k) => PAGE[k]).filter((p) => fits(s, p)).sort((x, y) => fits(s, y) - fits(s, x)).slice(0, 16));
    else if (this.view === 'new') this.cards(b, s, [...s.fresh, ...[...s.known].reverse().filter((k) => !s.fresh.includes(k))].slice(0, 16).map((k) => PAGE[k]));
    else if (this.view === 'find') this.finder(b, s);
    else {
      const g = make('<div class="chest"></div>');
      for (const f of FILE_IDS.filter((k) => open(s, k))) { const own = inFile(f).filter((p) => s.known.includes(p.id)), fresh = own.filter((p) => s.fresh.includes(p.id)).length, here = this.wide && this.here.at === 'file' && this.here.id === f; g.append(but(`drawer lv2${own.length ? '' : ' none-yet'}${here ? ' pulled' : ''}`, `${medal(FILES[f].ico, here ? 'on' : own.length ? 'ready' : 'cool')}<span><b>${FILES[f].name}</b><small>${!met(s, f) ? 'Shut' : own.length ? many(own.length, 'skill') : 'None yet'}</small></span>${fresh ? `<em>${fresh} new</em>` : ''}${foldersOf(f).some((l) => this.can(s, l.id)) ? '<i title="Something to unlock"></i>' : ''}`, () => this.go({ at: 'file', id: f }))); }
      b.append(g, make('<h3>What else makes him stronger</h3>')); const h = make('<div class="chest"></div>'); const ready = s.places.some((n) => s.notes >= placeCost(n) && (!BREAKS[n + 1] || s.rare.includes(BREAKS[n + 1].thing))); h.append(but('drawer lv2', `${medal('sharpen')}<span><b>His slots</b><small>${s.places.join(', ')}</small></span>${ready ? '<em class="pt">Raise</em>' : ''}`, () => this.go({ at: 'places' }))); h.append(but('drawer lv2', `${medal(gripIco(s.hand))}<span><b>His gear</b><small>${many(gearSkills(s.hand, s.worn).filter(Boolean).length, 'skill')}</small></span>`, () => this.go({ at: 'wear', place: 0 }))); h.append(but('drawer lv2 broad', `${medal(s.form ? FORMS[s.form].ico : 'hob', s.form ? 'ready' : 'cool')}<span><b>His form</b><small>${s.form ? `Turns into ${FORMS[s.form].name}` : 'None yet. What he turns into in a fight'}</small></span>`, () => this.go({ at: 'form' }))); b.append(h); if (!w) b.append(aim());
    }
    const foot = this.view === 'files' && this.h.foot?.(); if (foot) b.append(foot);
  }

  /** Whether a point would unlock something in a folder now. */
  private can(s: Shelf, limb: string) { const n = s.taken[limb] ?? 0; return spare(s) > 0 && n < LINE[limb].length && standing(s, limb, n) === 'next'; }
  /** Tabs along the top of a drawer, one to a folder. */
  private dividers(b: HTMLElement, list: { name: string; small?: string; open?: boolean; on: boolean; go: () => void }[]) {
    const n = list.length, per = this.wide ? n : this.root.dataset.strip ? (n === 4 ? 2 : Math.min(n, 3)) : n > 4 ? 3 : n, e = make(`<div class="dividers" role="group" aria-label="Folders" style="--per:${per}"></div>`); for (const x of list) e.append(but('', `<span>${x.name}</span>${x.small ? `<small>${x.small}</small>` : ''}${x.open ? '<i title="Something to unlock"></i>' : ''}`, x.go, x.on)); b.append(e);
  }
  /** One drawer: its folders side by side, and the open one's cards from top to bottom. */
  private drawer(p: HTMLElement, b: HTMLElement, s: Shelf, id: FileId) {
    const F = FILES[id], list = foldersOf(id), at = LIMBS[this.left.get(id) ?? id], line = LINE[at.id], n = s.taken[at.id] ?? 0, filed = inFile(id).filter((q) => folderOf(q.id) === at.id && q.from !== 'tree'), born = filed.filter((q) => q.from === 'always'), did = filed.filter((q) => q.from !== 'always' && s.known.includes(q.id)), more = filed.length - born.length - did.length;
    p.classList.add('drawn'); b.append(make(`<header>${sign(F.name)}<p>${F.about}</p></header>`)); this.dividers(b, list.map((l) => ({ name: folderName(l.id), small: `${takenIn(s, { ...l, limbs: [] })} of ${LINE[l.id].length}`, open: this.can(s, l.id), on: l === at, go: () => { this.left.set(id, l.id); this.picked = null; this.hush(); this.scrolls.delete(this.here); this.root.querySelector('.page:last-of-type .leafs')!.scrollTop = 0; this.draw(); } })));
    if (!met(s, id)) b.append(make(`<p class="shutter">Shut until he meets ${TREES[id].teacher} in Gloomreach. Have a look round.</p>`)); const about = at.id !== id && at.about !== 'To be written' ? at.about : '';
    const grip = gripOf(at.id); if (about || grip) { const fits = !grip || GRIP_OF[s.hand] === grip, w = grip && s.owned.find((h) => GRIP_OF[h] === grip), e = make(`<div class="instead"><p>${[about, grip ? `Works with ${GRIPS[grip].needs}${fits ? ', as he has now' : ''}.${!fits && !w ? ' He has none yet.' : ''}` : ''].filter(Boolean).join(' ')}</p></div>`); if (!fits && w) e.append(but('', `Take up the ${handName(w)}`, () => { const to = { ...this.now, hand: w }; this.set(to, this.wearing(this.now, to)); })); b.append(e); }
    const g = make('<div class="line-up"></div>'); for (const q of born) g.append(this.skill(s, q, 'Born with it')); line.forEach((e, i) => g.append(this.entry(s, at.id, e, i, n))); b.append(g);
    if (did.length) { const h = make('<div class="line-up"></div>'); for (const q of did) h.append(this.skill(s, q, q.where)); b.append(make('<h3>Earned, not bought</h3>'), h); }
    if (more) b.append(make(`<p class="shutter">${more} more in here that points can’t buy. He has to do something first.</p>`)); if (at.rungs.some((x) => x.written)) b.append(make('<p class="none">The names, rules and lines of these passives are drafts, and power does not count them yet.</p>'));
  }
  /** A card for a skill he has. */
  private skill(s: Shelf, p: Page, how: string) {
    const on = s.slots.includes(p.id), idle = !works(p.id, s.hand), mate = (s.slots.filter((k) => k && k !== p.id) as string[]).map((k) => goes(PAGE[k], p)).find(Boolean), e = make(`<article class="mc his${on ? ' on' : ''}" data-skill="${p.id}" data-card="${p.id}"></article>`);
    e.append(but('face', `${medal(p.ico, on ? 'on' : 'ready')}<span><b>${p.name}</b>${s.fresh.includes(p.id) ? '<em>new</em>' : ''}<small class="st">Skill. ${how}</small><small>${p.text}</small>${mate && !on ? `<small class="mate">${mate.then === p ? `${mate.first.name} sets it up` : `Sets up ${mate.then.name}`}</small>` : ''}${idle ? `<small class="grip">Needs ${GRIPS[needs(p.id)!].needs}</small>` : ''}</span>`, () => this.pick(p.id), this.picked === p.id)); e.append(on ? make('<i class="inuse">In use</i>') : but('useit', 'Use it', () => { this.picked = null; this.pick(p.id); })); return e;
  }
  /** One card in a folder's line. */
  private entry(s: Shelf, limb: string, e: Entry, i: number, n: number): HTMLElement {
    const st = standing(s, limb, i); if ('skill' in e && st === 'his') return this.skill(s, PAGE[e.skill], 'He has it');
    const g = 'rung' in e ? LIMBS[limb].rungs[e.rung] : null, p = 'skill' in e ? PAGE[e.skill] : null, kind = p ? 'Skill' : g!.form ? 'Form' : 'Passive', his = st === 'his', next = st === 'next', why = his ? (g!.form ? (s.form === g!.form ? 'In use' : 'He has it') : 'Always on') : next ? 'Next' : (st as { after: string; folder?: string; meet?: boolean }).meet ? `Once he meets ${(st as { after: string }).after}` : `After ${(st as { after: string }).after}${(st as { folder?: string }).folder ? `, in ${(st as { folder?: string }).folder}` : ''}`;
    const art = p ? medal(p.ico, 'cool') : g!.form ? medal(FORMS[g!.form].ico, his ? 'ready' : 'cool') : '<span class="pip"></span>', c = make(`<article class="mc ${his ? 'his' : next ? 'next' : 'no'}" data-card="${limb}:${i}"></article>`), text = `${art}<span><b>${p ? p.name : g!.name}</b><small class="st">${kind}. ${why}</small><small>${p ? p.text : g!.text}</small>${g?.price ? `<small class="in-price">${butHe(g.price)}</small>` : ''}${g?.line ? `<small class="quip">${g.line}</small>` : ''}</span>`;
    if (p) { c.dataset.skill = p.id; c.append(but('face', text, () => this.pick(p.id), this.picked === p.id)); } else c.append(make(`<div class="face">${text}</div>`));
    if (next) c.append(this.key(s, limb)); else if (his && g!.form) c.append(but('useit', s.form === g!.form ? 'His form' : 'Use it', () => this.go({ at: 'form' }, 'use'))); else if (his && i === n - 1) c.append(but('give', 'Give back', () => this.give(limb))); return c;
  }
  /** The gold button that spends a point. */
  private key(s: Shelf, limb: string) { const can = spare(s) > 0; return but(`unlock${can ? '' : ' poor'}`, can ? 'Unlock<small>1 point</small>' : 'Locked<small>Needs 1 point</small>', () => this.spend(limb)); }
  private spend(limb: string) {
    const s = this.h.get(), was = structuredClone(s), i = s.taken[limb] ?? 0, e = unlock(s, limb); if (!e) { this.say('He has no points left. He gets one every level.'); return; } this.hush(); const left = spare(s), skill = 'skill' in e ? e.skill : null; this.h.keep(); this.picked = skill; this.won = skill; this.hinted = -1; this.just = skill ?? `${limb}:${i}`; this.draw();
    if (!skill) this.say(`<b>${entryName(limb, e)} is his.</b> ${many(left, 'point')} left.`, () => { Object.assign(s, was); this.picked = null; this.h.keep(); this.draw(); });
  }
  private give(limb: string) { const s = this.h.get(), was = structuredClone(s), why = stuck(s, limb); if (why) { this.say(why); return; } const name = entryName(limb, LINE[limb][s.taken[limb] - 1]); giveBack(s, limb); this.picked = null; this.h.keep(); this.draw(); this.say(`${name} given back. ${many(spare(s), 'point')} to spend.`, () => { Object.assign(s, was); this.h.keep(); this.draw(); }); }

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
      box.append(but(`card${on ? ' on' : ''}`, `${medal(F ? F.ico : 'goblin', on ? 'on' : 'ready')}<span><b>${F ? F.name : 'None'}</b><small>${F ? `${F.fills} ${F.does}` : 'He stays the size he is.'}</small>${F?.skills ? `<small><strong>${F.skills.map((k) => k[0]).join(', ')}.</strong></small>` : ''}${F?.price ? `<small class="in-price">${butHe(F.price)}</small>` : ''}${on ? '<i>In use</i>' : ''}</span>${on || F?.skills ? '' : `<u class="${same(v, now) ? '' : v > now ? 'up' : 'down'}">${same(v, now) ? 'Same' : `${v > now ? '+' : '−'}${Math.round(Math.abs(v - now))}`}</u>`}`, () => { if (!on) go({ ...set, form: f }); })); }
    if (his.length) b.append(box); const chosen = set.form && FORMS[set.form];
    if (chosen?.skills) { b.append(make(`<h3>All he can do as a ${chosen.name}</h3>`)); const l = make('<div class="line-up"></div>'); for (const [n, x] of chosen.skills) l.append(make(`<article class="mc no"><div class="face">${medal(chosen.ico, 'cool')}<span><b>${n}</b><small>${x}</small></span></div></article>`)); b.append(l, make('<p class="none">These names are drafts, and power does not count this form until its skills are built.</p>')); }
    if (set.form && this.here.at === 'form') { b.append(make('<h3>When it is full</h3>')); const v = make('<div class="views sides three" role="group"></div>'); for (const k of Object.keys(AUTO) as Shelf['auto'][]) v.append(but('', AUTO[k], () => { s.auto = k; this.h.keep(); this.draw(); }, s.auto === k)); b.append(v, make(`<p class="none">${s.auto === 'tap' ? 'It waits until you press the medal over his head.' : s.auto === 'every' ? 'He turns by himself whenever it is full.' : 'He turns by himself against bosses. Any other time it waits for you.'}</p>`)); }
    const rest = FORM_IDS.filter((f) => !canTurn(s, f)); if (!rest.length) return; b.append(make('<h3>Not his yet</h3>')); const far = make('<div class="cards"></div>');
    for (const f of rest) { const F = FORMS[f]; far.append(but('branch flat lv2', `${medal(F.ico, 'cool')}<span><b>${F.name}</b><small class="in">${folderName(F.limb) === 'Basics' ? 'In the Hobgoblin drawer' : `In the Hobgoblin drawer, ${folderName(F.limb)}`}</small><small>${F.fills} ${F.does}</small>${F.price ? `<small class="in-price">${butHe(F.price)}</small>` : ''}</span><u></u>`, () => this.folder(F.limb))); } b.append(far);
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
      const c = but(`card${own ? '' : ' far'}${on ? ' on' : ''}`, `${medal(p.ico, on ? 'on' : own ? 'ready' : 'cool')}<span><b>${p.name}</b>${s.fresh.includes(p.id) ? '<em>new</em>' : ''}<small>${p.text}</small>${on ? '<i>In use</i>' : why || !own ? `<i>${[own ? '' : s.wanted === p.id ? 'Wanted' : many(left, 'point') + ' away', why].filter(Boolean).join('. ')}</i>` : ''}${off}</span>`, () => this.pick(p.id), this.picked === p.id); c.dataset.skill = p.id; g.append(c); if (own && !on && slot !== undefined) wait.push([c, p.id]);
    } b.append(g);
    // what each would do in that place, a few at a time so that the page never stops
    if (wait.length) { const mine = this.run, now = this.worth(this.now).power, some = () => { if (mine !== this.run) return; const t0 = performance.now(); while (wait.length && performance.now() - t0 < 10) { const [c, k] = wait.shift()!, to = this.into(this.now, k, slot!); if (!to) continue; const v = this.worth(to).power; c.append(make(`<u class="${same(v, now) ? '' : v > now ? 'up' : 'down'}">${same(v, now) ? 'Same' : `${v > now ? '+' : '−'}${Math.round(Math.abs(v - now))}`}</u>`)); } if (wait.length) setTimeout(some, 0); }; setTimeout(some, 60); }
  }
  private facts(s: Shelf, p: Page) {
    const e = make('<div class="facts"></div>'), n = PAGES.filter((q) => s.known.includes(q.id) && goes(p, q)).length; if (n) e.append(but(deep(this.stack.length + 1), `Goes with ${n}`, () => this.go({ at: 'with', skill: p.id })));
    return e;
  }
  private tray(s: Shelf, p: Page) {
    const own = s.known.includes(p.id), on = s.slots.includes(p.id), e = make(`<section class="tray" aria-label="${p.name}">${medal(p.ico, on ? 'on' : own ? 'ready' : 'cool')}<div>${this.won === p.id ? '<small class="won">Unlocked. He has it now.</small>' : ''}<b>${p.name}</b><p>${p.text}</p>${p.line ? `<p class="quip">${p.line}</p>` : ''}${p.line || p.open ? `<p class="quip"><small>${[p.line ? 'Draft line.' : 'Where he learns it is still open.', built(p.id) ? '' : 'Stand-in power.'].filter(Boolean).join(' ')}</small></p>` : ''}</div></section>`), side = e.lastElementChild!, f = this.facts(s, p); const shut = but('shut-it', '<i></i>', () => this.back()); shut.setAttribute('aria-label', 'Close'); e.append(shut);
    if (own && !on && !this.into(this.now, p.id, 0)) e.append(make(`<p class="ask">Needs ${GRIPS[needs(p.id)!].needs}, and he has none yet.</p>`), f);
    else if (own && !on) {
      const now = this.worth(this.now), ways = s.slots.map((_, i) => this.into(this.now, p.id, i)!), all = ways.map((w) => this.worth(w)), best = this.hinted >= 0 ? this.hinted : all.reduce((a, w, i) => (w.power > all[a].power ? i : a), 0), out = s.slots[best]!, mine = s.uses[p.id] ?? 0, his = s.uses[out] ?? 0;
      e.append(make(`<div class="swapped"><small>${this.hinted >= 0 ? 'In' : 'Best in'} place of ${PAGE[out].name}</small>${this.meters(all[best], now, true)}</div>`));
      if (markOf(mine) < markOf(his)) { const v = this.worth(ways[best], 'all', (k) => (k === p.id ? his : s.uses[k] ?? 0)).power; if (!same(v, all[best].power) && v > all[best].power) e.lastElementChild!.append(make(`<small>He has not practised it much. With as much as ${PAGE[out].name}: power ${num('power', v)}.</small>`)); }
      const arm = this.wearing(this.now, ways[best]); if (arm) e.lastElementChild!.append(make(`<small class="grip">${arm}</small>`));
      { const l = folderOf(p.id), last = LINE[l][(s.taken[l] ?? 0) - 1]; if (last && 'skill' in last && last.skill === p.id) f.append(but('', 'Give it back, get 1 point', () => this.give(l))); } e.append(f); e.append(make('<p class="ask">Press one of his four to swap it in.</p>'));
    } else if (own) { side.append(make(`<small>Used ${(s.uses[p.id] ?? 0).toLocaleString('en-GB')} times. ${FROMS[p.from]}${p.from === 'always' || p.from === 'tree' ? '' : `: ${p.where}`}.</small>`)); e.append(f, make('<p class="ask">In use. Press another of his four to trade places.</p>')); }
    else { const limb = folderOf(p.id), i = LINE[limb].findIndex((x) => 'skill' in x && x.skill === p.id), next = standing(s, limb, i) === 'next', left = stepsLeft(s, p.id); side.append(make(`<small>In the ${FILES[treeOf(limb)].name} drawer, ${folderName(limb)}.</small>`)); e.append(f);
      if (next) f.prepend(this.key(s, limb)); else if (s.wanted === p.id) f.prepend(but('loud', 'See the way there', () => { this.stacks.use.length = 1; this.go({ at: 'wants' }, 'use'); })); else f.prepend(but('loud', left <= spare(s) && met(s, treeOf(limb)) ? `Unlock it and what comes before: ${many(left, 'point')}` : `Work towards it: ${many(left, 'point')}`, () => this.want(p.id)));
      if (s.wanted === p.id) f.append(but('', 'Stop working towards it', () => this.want(null))); if (this.here.at !== 'file') f.append(but('', 'Open its drawer', () => this.folder(limb))); }
    return e;
  }

  // ---- working towards one thing
  private want(id: string | null) {
    const s = this.h.get(), was = structuredClone(s), news = want(s, id), spent = spare(was) - spare(s); this.picked = null; this.h.keep(); if (news.length) { this.learnt(news); return; } if (id) { this.stacks.use = [this.stacks.use[0], { at: 'wants' }]; this.tab = 'use'; this.open = true; } this.draw('swap');
    this.say(id ? `Working towards ${PAGE[id].name}.${spent ? ` ${many(spent, 'point')} spent on the way.` : ''}` : `He has stopped working towards ${was.wanted ? PAGE[was.wanted].name : 'it'}.`, () => { Object.assign(s, was); this.h.keep(); this.draw(); });
  }
  private learnt(news: string[]) { const k = news[news.length - 1]; this.open = true; this.folder(folderOf(k)); this.hinted = -1; this.picked = k; this.just = k; this.won = k; this.draw(); }
  /** Something out in the world has taught him one. */
  taught(id: string) { const s = this.h.get(); if (learn(s, id)) { this.h.keep(); this.learnt([id]); } }
  /** A level, and the point that comes with it. */
  level() { const s = this.h.get(); s.points++; const news = settle(s); this.h.keep(); if (news.length) this.learnt(news); else { this.draw(); this.say(`He gained a level. ${many(spare(s), 'point')} to spend.`); } }
  private did(q: Step) { const s = this.h.get(); this.h.pretend!(q); const news = settle(s); this.h.keep(); if (news.length) this.learnt(news); else this.draw(); }
  private words_(q: Step): { name: string; how: string } { if (q.do === 'meet') return { name: `Meet ${TREES[q.file].teacher}`, how: `In Gloomreach. They open the ${FILES[q.file].name} drawer.` }; const e = LINE[q.limb][q.n], g = 'rung' in e ? LIMBS[q.limb].rungs[e.rung] : null; return { name: entryName(q.limb, e), how: `${g ? 'Passive' : 'Skill'}. ${g ? g.text : PAGE[(e as { skill: string }).skill].text}` }; }
  /** Only the way there. What is behind him folds up, what is next stands out, the rest waits. */
  private path(b: HTMLElement, s: Shelf, id: string) {
    const p = PAGE[id], all = pathTo(s, id), left = all.filter((q) => !q.done), done = all.length - left.length;
    b.append(make(`<div class="poster"><small>Working towards</small>${medal(p.ico, 'on')}<b>${p.name}</b><p>${p.text}</p><i>${many(stepsLeft(s, id), 'point')} to go</i></div>`));
    const e = make('<ol class="path"></ol>'); if (done) e.append(make(`<li class="past"><b>${many(done, 'card')} behind him</b></li>`));
    left.forEach((q, i) => { const w = this.words_(q), now = !i, li = make(`<li class="${now ? 'now' : ''}${i === left.length - 1 ? ' prize' : ''}"><b>${w.name}</b>${i === left.length - 1 ? '' : `<span>${w.how}</span>`}${now && q.do === 'unlock' ? '<em class="how">Unlocks by itself with his next point. He gets one every level.</em>' : ''}</li>`);
      if (now && this.h.pretend) { const a = make('<div class="acts"></div>'); a.append(but('', q.do === 'meet' ? 'Pretend he did' : 'Pretend he gained a level', () => this.did(q))); li.append(a); } e.append(li); });
    b.append(e); const a = make('<div class="acts end"></div>'); a.append(but('', 'Open its drawer', () => this.folder(folderOf(id))), but('', 'Work towards something else', () => { this.want(null); })); b.append(a);
  }
  private wants(b: HTMLElement, s: Shelf) {
    b.append(make(`<header>${sign('Work towards')}<p>Pick one skill, and his points go there by themselves. What is he after?</p></header>`)); const g = make('<div class="ties"></div>'); for (const w of WISHES) g.append(but('', w.say, () => { this.wish = w.id; this.draw(); }, this.wish === w.id)); b.append(g);
    const l = answers(s, this.wish); this.cards(b, s, l.map((x) => x.p)); if (!l.length) b.append(make('<p class="none">He has all of them.</p>'));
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
    if (!s.wanted) box.append(but('hunt none', '<span><b>Nothing in mind</b><small>Pick a skill to work towards</small></span>', () => { this.stacks.use.length = 1; this.go({ at: 'wants' }, 'use'); }));
    else { const p = PAGE[s.wanted], all = pathTo(s, p.id), left = all.filter((q) => !q.done), w = this.words_(left[0]); box.append(but('hunt', `${medal(p.ico, 'on')}<span><b>${p.name}</b><small>Next: ${w.name}</small><u><s style="width:${(1 - left.length / all.length) * 100}%"></s></u></span>`, () => { this.stacks.use.length = 1; this.go({ at: 'wants' }, 'use'); })); }
    box.append(boss);
    if (s.form) { const F = FORMS[s.form], m = but('turning', `${medal(F.ico)}<span>${F.name}</span><u><s></s></u>`, () => this.go({ at: 'form' }, 'use')); m.setAttribute('aria-label', `${F.name}: ${F.fills} Choose his form`); e.append(m); }
    return e;
  }
}
