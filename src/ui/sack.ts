import './sack.css';
import { FOES, JOBS, JOBS_LEVEL, REGIONS, WEAPONS, type WeaponId, regionAt } from '../sim/data';
import { type State, clearedOf, keepFor, wear } from '../sim/engine';
import { GRIP_NAMES, ITEMS, ITEM_IDS, type Item, type ItemId, type Place, SPOTS4, type Spot, USES, placeOfSpot, putOn } from '../sim/hoard';
import { type Fought, against, fought } from '../sim/worth';
import { SUPPERS } from '../sim/work';
import { chips, find, thing } from './kit';
import { lasting } from './trades';
import { KEEPERS, sellerOf } from '../stroll/wares';
import PICS from './sack-pictures.json';

/* The Sack: what he has on him, and everything else he has found. Two levels and no more. The first page is him and his four places. Behind each place is
   one page of everything that fits it, with the four places as dividers along the top. The way back is always the top left corner and says where it goes.
   This file only shows things: what they do is in sim/hoard.ts and sim/engine.ts. */
const make = <T extends HTMLElement = HTMLElement>(html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as T; };
const but = (cls: string, html: string, go: () => void, on?: boolean) => { const b = make<HTMLButtonElement>(`<button class="${cls}"${on === undefined ? '' : ` aria-pressed="${on}"`}>${html}</button>`); b.onclick = go; return b; };
const pic = (id: ItemId | null, cls = '') => `<span class="k-pic ${cls}${id ? '' : ' k-empty'}">${id ? `<img alt="" src="${(PICS as Record<string, string>)[id]}">` : ''}</span>`;

const SPOT_NAMES: Record<Spot, string> = { hand: 'Weapon', wear: 'Clothing', sack1: 'Oddity', sack2: 'Oddity' };
const ABOUT: Record<Place, string> = { hand: 'What he hits with. It also decides which skills he can use.', wear: 'Hat and coat come together, as one set.', sack: 'He keeps two odd things within reach.' };
const PUT: Record<Place, string> = { hand: 'Hold it', wear: 'Wear it', sack: 'Pack it' };
const SORTS = { best: 'Strongest', new: 'Newest', name: 'A to Z' } as const;
type Sort = keyof typeof SORTS;
type Tab = 'on' | 'find' | 'left';
const TABS: Record<Tab, string> = { on: 'Gear', find: 'Find', left: 'Still out there' };
/** Pictures of him: a row for each set and a column for each weapon. */
const ROWS: (ItemId | null)[] = [null, 'merchant', 'watchman', 'knight', 'cook', 'smoke'], COLS = ['none', 'cleaver', 'spade', 'hook', 'sock', 'club', 'pick', 'fish', 'jotunn'];

export interface Hands {
  get(): State; /** After a change: save it. */ keep(): void;
  /** Back to the fight, unless it is in view already. */ close(): void; beside(): boolean;
  /** Start mending a weapon, or go and look for what that takes. */ mend(id: ItemId): void;
  /** What the bench has fitted to his weapons of this kind, by name. */ fitted(id: ItemId): string[];
  /** Whether a learnt skill can be used with this weapon. */ idle(id: ItemId): string[]; /** The kitchen. */ cook(): void;
}

export class Sack {
  readonly root = make('<div class="sack"></div>');
  private tab: Tab = 'on'; private spot: Spot | null = null; private sort: Sort = 'best'; private only: string | null = null; private words = ''; private picked: ItemId | null = null;
  private slid = 0; private press = { x: 190, y: 260 }; private eye = this.press; private put: Spot | null = null; private cache = new Map<string, Fought>(); private told = 0;
  /** Things he had not looked at when this page was opened, so they stay marked while it is. */ private marked = new Set<ItemId>();
  constructor(private h: Hands) {
    this.root.addEventListener('click', (e) => { const r = (e.target as HTMLElement).closest('button')?.getBoundingClientRect(); if (r) this.press = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, true);
    this.root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.spot) { e.stopPropagation(); this.back(); } });
  }
  /** From the top, as when he opens it again. */
  reset(newly: ItemId[] = []) { this.tab = 'on'; this.spot = null; this.picked = null; this.only = null; this.words = ''; this.marked = new Set(newly); }
  private back() { this.spot = null; this.picked = null; this.only = null; this.draw('rise'); }
  private into(spot: Spot, how?: 'dive' | 'swap') { if (!this.spot) { this.eye = { ...this.press }; this.slid = this.leafs?.scrollTop ?? 0; } this.spot = spot; this.picked = null; this.only = null; this.draw(how); }
  private get leafs() { return this.root.querySelector<HTMLElement>('.k-page:not(.k-ghost) .k-leafs'); }

  /** How he fights with this on him. Remembered until something about him changes. */
  private worth(s: State, kit = s.kit!): Fought | undefined {
    const f = s.party[0], key = JSON.stringify([kit, s.level, s.mile, f.slots, s.twists, s.broken, s.racks, s.cards, s.steps, s.form, s.suppers?.map((m) => m.id)]), w = this.cache.get(key);
    if (!w && !this.queue.has(key)) { if (this.cache.size > 300) this.cache.clear(); const at = structuredClone(s); this.queue.set(key, () => this.cache.set(key, fought(at, kit))); if (this.queue.size === 1) setTimeout(() => this.work(), 30); } return w;
  }
  /** Fights still to be tried out. Each takes a moment, so they are done a few at a time and never while he waits for a page. */
  private queue = new Map<string, () => void>();
  private work() {
    const until = performance.now() + 12; for (const [k, go] of this.queue) { go(); this.queue.delete(k); if (performance.now() > until) break; }
    if (this.queue.size) setTimeout(() => this.work(), 8); else if (this.root.isConnected && (this.spot || this.tab === 'find')) this.draw();
  }
  private gain(s: State, id: ItemId, spot: Spot) { const now = this.worth(s), then = this.worth(s, putOn(s.kit!, spot, id)); return now && then ? against(then, now) : { hits: 0, hurt: 0 }; }
  private tags(g: { hits: number; hurt: number }) {
    return [g.hits && `<u class="${g.hits > 0 ? 'k-up' : 'k-down'}">Hits ${Math.abs(g.hits)}% ${g.hits > 0 ? 'harder' : 'softer'}</u>`, g.hurt && `<u class="${g.hurt < 0 ? 'k-up' : 'k-down'}">Hurt ${Math.abs(g.hurt)}% ${g.hurt < 0 ? 'less' : 'more'}</u>`].filter(Boolean).join('');
  }
  private act(ok: boolean) { if (ok) this.h.keep(); return ok; }
  private say(text: string, undo?: () => void) {
    this.root.querySelector('.k-said')?.remove(); const e = make(`<div class="k-said" role="status"><span>${text}</span></div>`); if (undo) e.append(but('', 'Undo', () => { undo(); e.remove(); }));
    this.root.append(e); clearTimeout(this.told); this.told = window.setTimeout(() => e.remove(), 5000);
  }

  draw(how?: 'dive' | 'rise' | 'swap') {
    const s = this.h.get(), old = how === 'dive' || how === 'rise' ? (matchMedia('(prefers-reduced-motion: reduce)').matches ? null : this.root.querySelector<HTMLElement>('.k-page:not(.k-ghost)')) : null, was = old?.querySelector('.k-leafs')?.scrollTop ?? 0, stay = !how ? this.leafs?.scrollTop ?? 0 : how === 'rise' ? this.slid : 0, typing = document.activeElement instanceof HTMLInputElement && this.root.contains(document.activeElement), said = this.root.querySelector('.k-said');
    for (const k of s.freshThings ?? []) this.marked.add(k);
    const p = make(`<section class="k-page k-lv${this.spot ? 2 : 1} ${how ? `k-${how}` : ''}"><div class="k-leafs"></div></section>`), b = p.firstElementChild as HTMLElement; p.prepend(this.top());
    if (this.spot) this.fits(b, s, this.spot); else if (this.tab === 'find') this.finder(b, s); else if (this.tab === 'left') this.left(b, s); else this.him(b, s);
    this.root.replaceChildren(p); chips(p); if (said && !how) this.root.append(said); b.scrollTop = stay; this.put = null;
    if (typing) { const q = this.root.querySelector('input'); q?.focus(); q?.setSelectionRange(99, 99); }
    if (old) { // the page he leaves rushes past, or shrinks back into the thing it came out of
      const r = this.root.getBoundingClientRect(); for (const x of [p, old]) { x.style.setProperty('--ex', `${this.eye.x - r.left}px`); x.style.setProperty('--ey', `${this.eye.y - r.top}px`); }
      old.classList.remove('k-dive', 'k-rise', 'k-swap'); old.classList.add('k-ghost', `k-${how}`); old.inert = true; old.setAttribute('aria-hidden', 'true'); this.root.prepend(old); old.querySelector('.k-leafs')!.scrollTop = was; setTimeout(() => old.remove(), 340);
    }
  }

  /** The same on every page: the way back in the corner, and on the first page what sits beside it. */
  private top() {
    const e = make('<nav class="k-top"></nav>');
    if (this.spot) { e.append(but('k-goback', `<i></i><span>${TABS[this.tab] === 'Gear' ? 'All his gear' : TABS[this.tab]}</span>`, () => this.back())); return e; }
    if (!this.h.beside()) e.append(but('k-goback k-out', '<i></i><span>Fight</span>', () => this.h.close()));
    for (const t of Object.keys(TABS) as Tab[]) e.append(but('', `<span>${TABS[t]}</span>`, () => { this.tab = t; this.picked = null; this.draw('swap'); }, this.tab === t)); return e;
  }

  /** Him, dressed, with his four places round him. */
  private him(b: HTMLElement, s: State) {
    for (const p of SPOTS4) for (const id of s.things!) if (ITEMS[id].place === placeOfSpot(p) && !s.broken?.includes(id)) this.gain(s, id, p); // tried out now, so they are known by the time he looks
    const kit = s.kit!, m = make('<div class="k-mirror"><div class="k-flank"></div><div class="k-mid"></div><div class="k-flank"></div></div>'), sides = m.querySelectorAll('.k-flank'), row = Math.max(0, ROWS.indexOf(kit.wear)), col = Math.max(0, COLS.indexOf(kit.hand));
    m.querySelector('.k-mid')!.append(make(`<div class="k-him" role="img" aria-label="The Merchant, dressed" style="--col:${col};--row:${row}"></div>`));
    SPOTS4.forEach((p, i) => {
      const id = kit[p], k = id && ITEMS[id], off = !!id && !!s.broken?.includes(id), fresh = p !== 'sack2' && [...this.marked].some((x) => ITEMS[x].place === placeOfSpot(p));
      sides[i < 2 ? 0 : 1].append(but(`k-spot${this.put === p ? ' k-landed' : ''}`, `<span class="k-what">${SPOT_NAMES[p]}</span>${pic(id)}<b>${k ? k.name : 'Empty'}</b>${k ? off ? '<small class="k-off">Broken</small>' : `<small>${this.kind(k)} ${k.gives}</small>` : '<small>Room for one more</small>'}${fresh ? '<em>New</em>' : ''}`, () => this.into(p, 'dive')));
    });
    b.append(m); if (s.level >= JOBS_LEVEL) { const eat = s.suppers ?? []; b.append(but('k-supper', `<span>${eat.length ? find(SUPPERS[eat[0].id].needs[0]) : thing('cook')}</span><span><b>${eat.map((x) => SUPPERS[x.id].name).join(' and ') || 'No supper'}</b><small>${eat.length ? `${lasting(eat.map((x) => x.bosses))}. ${eat.map((x) => SUPPERS[x.id].text).join(' ')}` : 'A supper helps until he next beats a boss.'}</small></span><u>Cook</u>`, () => this.h.cook())); }
    const l = SPOTS4.flatMap((p) => kit[p] ?? []);
    b.append(make('<h3>What that gives him</h3>'), make(`<ul class="k-gives">${l.map((id) => `<li${s.broken?.includes(id) ? ' class="k-off"' : ''}><b>${ITEMS[id].gives}</b> ${this.kind(ITEMS[id])}<p>${s.broken?.includes(id) ? 'Nothing until it’s mended.' : ITEMS[id].says}</p></li>`).join('')}</ul>`));
  }
  private kind(k: Item) { return `<i class="k-kind${k.rest ? ' k-used' : ''}">${k.rest ? 'Skill' : 'Effect'}</i>`; }

  /** Everything that fits one place, on one page. */
  private fits(b: HTMLElement, s: State, spot: Spot) {
    const kit = s.kit!, place = placeOfSpot(spot), all = s.things!.filter((id) => ITEMS[id].place === place), names: Record<string, string> = place === 'hand' ? GRIP_NAMES : USES, key = (id: ItemId) => (place === 'hand' ? ITEMS[id].grip! : ITEMS[id].use);
    const tabs = make('<div class="k-dividers" role="group" aria-label="His four places"></div>'); for (const p of SPOTS4) tabs.append(but('', `<span>${SPOT_NAMES[p]}</span><small>${kit[p] ? ITEMS[kit[p]!].name : 'Empty'}</small>`, () => { if (p !== spot) this.into(p, 'swap'); }, p === spot)); b.append(tabs, make(`<p class="k-about">${ABOUT[place]}</p>`));
    if (kit[spot]) { b.append(make(`<h3>${place === 'sack' ? 'Packed here now' : 'On him now'}</h3>`)); this.cards(b, s, [kit[spot]!], spot); }
    const rest = all.filter((id) => id !== kit[spot]); if (!rest.length) { b.append(make('<p class="k-none">Nothing else yet. See Still out there for where to look.</p>')); return; }
    const have = Object.keys(names).filter((k) => rest.some((id) => key(id) === k)); if (rest.length > 1) b.append(this.sorter());
    if (rest.length > 6 && have.length > 1) { const c = make('<div class="k-chips" role="group" aria-label="Show"></div>'); c.append(but('', `All ${rest.length}`, () => { this.only = null; this.draw(); }, !this.only)); for (const k of have) c.append(but('', names[k], () => { this.only = this.only === k ? null : k; this.draw(); }, this.only === k)); b.append(c); }
    for (const k of have) { if (this.only && this.only !== k) continue; b.append(make(`<h3>${names[k]}</h3>`)); this.cards(b, s, this.sorted(s, rest.filter((id) => key(id) === k), spot), spot); }
  }
  private sorter() { const e = make('<div class="k-sorts" role="group" aria-label="Sort"></div>'); for (const k of Object.keys(SORTS) as Sort[]) e.append(but('', SORTS[k], () => { this.sort = k; this.draw(); }, this.sort === k)); return e; }
  private sorted(s: State, l: ItemId[], spot: Spot) {
    if (this.sort === 'name') return [...l].sort((a, b) => ITEMS[a].name.localeCompare(ITEMS[b].name, 'en')); if (this.sort === 'new') return [...l].sort((a, b) => s.things!.indexOf(b) - s.things!.indexOf(a));
    const of = new Map(l.map((id) => { const g = this.gain(s, id, spot); return [id, s.broken?.includes(id) ? -999 : g.hits - g.hurt]; })); return [...l].sort((a, b) => of.get(b)! - of.get(a)!);
  }
  /** One card to a thing, and one button on it. Pressing the card itself opens the rest of what there is to say. */
  private cards(b: HTMLElement, s: State, l: ItemId[], spot?: Spot) {
    const kit = s.kit!, e = make('<div class="k-cards"></div>'); for (const id of l) {
      const k = ITEMS[id], at = SPOTS4.find((p) => kit[p] === id), to = spot ?? at ?? (k.place === 'sack' ? (kit.sack1 && !kit.sack2 ? 'sack2' : 'sack1') : (k.place as Spot)), here = at === to, off = !!s.broken?.includes(id), open = this.picked === id, idle = k.place === 'hand' && !here ? this.h.idle(id) : [];
      const c = make(`<article class="k-gcard${here ? ' k-his' : ''}${open ? ' k-open' : ''}" data-id="${id}"></article>`), g = !here && !off ? this.tags(this.gain(s, id, to)) : '';
      const face = but('k-face', `${pic(id)}<span><b>${k.name}</b>${this.marked.has(id) ? '<em>New</em>' : ''}<small>${this.kind(k)} <strong>${k.gives}.</strong> ${k.says}</small>${off ? `<small class="k-off">Broken. ${here ? 'He can swing it, but it' : 'It'} gives him nothing until it’s mended.</small>` : ''}${g ? `<span class="k-tags">${g}</span>` : ''}${idle.length ? `<small class="k-off">${idle.join(' and ')} won’t work with it.</small>` : ''}</span>`, () => { this.picked = open ? null : id; this.marked.delete(id); s.freshThings = s.freshThings?.filter((x) => x !== id); this.h.keep(); this.draw(); }); face.setAttribute('aria-expanded', String(open)); c.append(face);
      const hold = () => { const was = { ...kit }, out = kit[to]; if (!this.act(wear(s, to, id))) return; this.marked.delete(id); this.put = to; this.picked = null; this.eye = this.press; if (this.spot) this.back(); else { this.tab = 'on'; this.draw('swap'); } this.say(`${k.name} on him${out && out !== id ? `, ${ITEMS[out].name} back in the sack` : ''}.`, () => { for (const p of SPOTS4) wear(s, p, was[p]); this.h.keep(); this.draw(); }); };
      if (off) c.append(but('k-do k-gold', 'Mend it', () => this.h.mend(id))); else if (here) c.append(k.place === 'hand' ? make('<span class="k-do k-on">In his hand</span>') : but('k-do', 'Take off', () => { if (this.act(wear(s, to, null))) { this.draw(); this.say(`${k.name} back in the sack.`, () => { wear(s, to, id); this.h.keep(); this.draw(); }); } })); else c.append(but('k-do', at ? 'Move here' : PUT[k.place], hold));
      if (open) c.append(this.more(s, k, id, to, off && !here ? hold : null)); e.append(c);
    }
    b.append(e);
  }
  private more(s: State, k: Item, id: ItemId, to: Spot, hold: (() => void) | null) {
    const e = make('<div class="k-details"></div>'), out = s.kit![to], rack = k.grip ? this.h.fitted(id) : [], rows: [string, string][] = [];
    rows.push(['In a fight', k.rest ? `${s.keeps?.[to] && out === id ? 'He keeps it for bosses' : 'He uses it himself'}, then it rests for ${k.rest} seconds. Tap it in the fight to use it at once.` : 'It works all the time. There’s nothing to press.']);
    if (k.grip) rows.push(['Kind', `${GRIP_NAMES[k.grip]}${rack.length ? `, with ${rack.join(' and ')} fitted` : ''}`]);
    rows.push(['From', whence(k)]); if (out && out !== id) rows.push(['In place of', `${ITEMS[out].name}. ${ITEMS[out].gives}: ${ITEMS[out].says}`]);
    e.append(make(`<dl>${rows.map(([a, t]) => `<div><dt>${a}</dt><dd>${t}</dd></div>`).join('')}</dl>`)); if (k.rest && out === id) { const on = !!s.keeps?.[to]; e.append(but('k-do k-wide', on ? 'Use it on any foe' : 'Keep it for bosses', () => { keepFor(s, to, !on); this.h.keep(); this.draw(); })); }
    if (hold) e.append(but('k-do k-wide', 'Hold it anyway', hold)); return e;
  }

  private finder(b: HTMLElement, s: State) {
    const i = make<HTMLInputElement>('<input type="search" placeholder="A name, or a word like gold" autocomplete="off" aria-label="Find a thing">'), out = make('<div></div>'), KIND: Record<string, [string, (k: Item) => boolean]> = { hand: ['Weapons', (k) => k.place === 'hand'], wear: ['Clothing', (k) => k.place === 'wear'], sack: ['Oddities', (k) => k.place === 'sack'], skill: ['Skills', (k) => !!k.rest], effect: ['Effects', (k) => !k.rest], ...Object.fromEntries(Object.entries(USES).map(([u, n]) => [u, [n, (k: Item) => k.use === u]])) };
    const show = () => { const w = this.words.trim().toLowerCase(), l = [...s.things!].reverse().filter((id) => { const k = ITEMS[id]; return (!w || `${k.name} ${k.gives} ${k.says}`.toLowerCase().includes(w)) && (!this.only || KIND[this.only][1](k)); }); out.replaceChildren(make(`<h3>${w || this.only ? `${l.length} found` : `All ${l.length}, newest first`}</h3>`)); if (l.length) this.cards(out, s, l); };
    i.value = this.words; i.oninput = () => { this.words = i.value; show(); }; const c = make('<div class="k-chips" role="group" aria-label="Only"></div>'); for (const k in KIND) c.append(but('', KIND[k][0], () => { this.only = this.only === k ? null : k; this.draw(); }, this.only === k)); b.append(i, c, out); show();
  }

  /** Where the rest of it is. Each thing comes from one place only. */
  private left(b: HTMLElement, s: State) {
    b.append(make('<p class="k-about">Everything comes from one place only: a shop, a foe, a boss or a job.</p>')); const been = [...new Set([...clearedOf(s), regionAt(s.mile)])];
    for (const r of REGIONS.filter((x) => been.includes(x))) {
      const all = ITEM_IDS.filter((id) => ITEMS[id].land === r.id || (ITEMS[id].foe && (r.boss === ITEMS[id].foe || r.foes.includes(ITEMS[id].foe!)))), has = all.filter((id) => s.things!.includes(id)), e = make(`<section class="k-land"><h3>${r.name}<span>${has.length} of ${all.length}</span></h3><div class="k-bar"><s style="width:${(has.length / all.length) * 100}%"></s></div></section>`);
      const g = make('<ul class="k-stamps"></ul>'); for (const id of [...has, ...all.filter((x) => !has.includes(x))]) { const k = ITEMS[id], own = has.includes(id); g.append(make(`<li class="${own ? '' : 'k-gone'}">${pic(own ? id : null)}<span>${own ? k.name : k.foe ? `Beat ${k.wins ? `${k.wins} of ` : ''}${FOES[k.foe].name.replace('The ', 'the ')}` : 'Not yet'}</span></li>`)); }
      e.append(g); b.append(e);
    }
    const shops = ITEM_IDS.filter((id) => ITEMS[id].price).sort((x, y) => ITEMS[x].price! - ITEMS[y].price!), his = shops.filter((id) => s.things!.includes(id));
    b.append(make(`<section class="k-land"><h3>Gloomreach<span>${his.length} of ${shops.length}</span></h3><div class="k-bar"><s style="width:${(his.length / shops.length) * 100}%"></s></div><ul class="k-stamps">${[...his, ...shops.filter((x) => !his.includes(x))].map((id) => { const own = his.includes(id); return `<li class="${own ? '' : 'k-gone'}">${pic(own ? id : null)}<span>${own ? ITEMS[id].name : `${KEEPERS[sellerOf(id)!]}, ${gold(ITEMS[id].price!)} gold`}</span></li>`; }).join('')}</ul></section>`));
    const jobs = ITEM_IDS.filter((id) => ITEMS[id].job && !s.things!.includes(id)); if (jobs.length) b.append(make('<h3>From his jobs</h3>'), make(`<ul class="k-gives">${jobs.map((id) => { const j = ITEMS[id].job!; return `<li><b>${JOBS[j].name}</b><p>Something turns up in the end. ${s.worked?.[j] ?? 0} of ${WEAPONS[id as WeaponId].hauls} hauls.</p></li>`; }).join('')}</ul>`));
  }
}
const gold = (n: number) => (n < 1e5 ? n.toLocaleString('en-GB') : n < 1e6 ? `${Math.round(n / 1000)}k` : `${n / 1e6}m`);
function whence(k: Item) { return k.price ? `Bought from ${KEEPERS[sellerOf(k.id)!].replace('The ', 'the ')} in Gloomreach` : k.foe ? (k.wins ? `${k.wins} wins over ${FOES[k.foe].name.replace('The ', 'the ')}` : `The first win over ${FOES[k.foe].name.replace('The ', 'the ')}`) : k.job ? JOBS[k.job].name : k.land ? REGIONS.find((r) => r.id === k.land)!.name : 'He has always had it'; }
