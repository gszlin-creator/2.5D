import { BOSS_EVERY, FOES, SKILLS, bossFor } from '../sim/data';
import { type Event, type State, equip, jobOf, slotOpen, spotOpen, spotOf, unlocked } from '../sim/engine';
import { CELLS, type Go, type Join, NEST, PAIRS, PEOPLE, PERSON_IDS, type PersonId, WAYS, aboutOf, beside, bondOf, cellOf, digOut, digPrice, doneOf, dugOf, freeOf, house, joins, meet, metOf, nextUp, roomsOf, take, unhouse, wantOf, whereFor } from '../sim/people';
import { SPOTS } from '../sim/work';
import { chips, cut, find, thing } from './kit';
import type { PlaceId } from '../render/haunts';

/* The city and the Warren, as far as the hands go: names over people's heads, what they say, what they want, and who lives where.
   Every page here ends in one thing to do, and it always says where that leads. */

const make = <T extends HTMLElement = HTMLElement>(html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as T; };
const $ = (id: string) => document.getElementById(id)!;
type XY = readonly [number, number];
export interface Spots { folk: { id: PersonId; foot: XY; head: XY }[]; cells: { foot: XY; head: XY }[] }
export interface Hooks {
  get(): State; save(): void;
  /** Go somewhere: behind a curtain, and then whatever comes next. */
  visit(p: PlaceId | null, then?: () => void): void;
  go(g: Go): void;
  /** Draw the page again, or open and shut it. */
  draw(): void; show(on: boolean): void;
  arrange(): void; mug(id: PersonId): HTMLCanvasElement; card(title: string, over: string, under: string): void;
  spots(): Spots; hint(text: string, seconds: number): void; later(text: string): void;
}
export const PLACE: Record<PlaceId, { name: string; text: string; quip: string }> = {
  city: { name: 'Overhead', text: 'A city hung from the roof. People, and what they want.', quip: 'Mind the drop. It is mostly drop.' },
  warren: { name: 'The Warren', text: 'Six rooms cut into the lining of the sack.', quip: 'Bigger inside. Do not tell the landlord.' },
};
const MARKS = (id: PersonId) => ['Moves into the Warren', `Opens ${PEOPLE[id].root}, a root of the tree`, 'Beats a boss with you'];
const button = (text: string, main = true) => make<HTMLButtonElement>(`<button class="slab learn" data-cut="b" ${main ? 'data-fill="var(--green)" data-key="var(--bone)"' : 'data-fill="var(--soot2)"'} data-point="14">${text}</button>`);

export class Places {
  haunt: PlaceId | null = null;
  /** Whose page is open, or which room. */
  who: PersonId | null = null; private cell: number | null = null;
  /** How far he has listened, the first time. */
  private line = 0; private met = new Set<PersonId>();
  constructor(private h: Hooks) {
    $('next').onclick = () => { const n = nextUp(h.get()); if (this.hush && $('next').offsetWidth < 70) this.tell(); else if (n) h.go(n.go); };
  }
  open(p: PlaceId | null, who: PersonId | null = null) { this.haunt = p; this.who = who; this.cell = null; this.line = 0; }
  talkTo(id: PersonId) { this.talk(id); }
  private talk(id: PersonId) { this.who = id; this.cell = null; this.line = 0; const s = this.h.get(); if (!metOf(s, id)) { meet(s, id); this.met.add(id); this.h.save(); } this.h.show(true); }
  back() { this.who = null; this.cell = null; this.h.show(false); }

  /** What the page is called, and what is said under the title. */
  head(): [string, string] {
    if (this.haunt && this.who) return [PEOPLE[this.who].name, `${PEOPLE[this.who].trade}.`];
    if (this.haunt === 'warren' && this.cell !== null) return [this.cell === NEST ? 'The Nest' : dugOf(this.h.get()).includes(this.cell) ? 'Spare room' : 'Sewn up', this.cell === NEST ? 'Mine. The money is structural.' : dugOf(this.h.get()).includes(this.cell) ? 'Nobody in it. Suspicious.' : 'There is space behind here. I can hear it.'];
    if (this.haunt) return [PLACE[this.haunt].name, PLACE[this.haunt].quip];
    return ['Places', 'I know people. Regrettably.'];
  }
  draw(body: HTMLElement) {
    const s = this.h.get();
    if (this.haunt && this.who) this.drawPerson(body, s, this.who);
    else if (this.haunt === 'warren') this.drawRooms(body, s);
    else if (this.haunt) this.drawPeople(body, s);
    else this.drawDoors(body, s);
  }

  private drawDoors(body: HTMLElement, s: State) {
    const fresh = aboutOf(s).filter((id) => !metOf(s, id)).length, home = PERSON_IDS.filter((id) => cellOf(s, id) >= 0).length;
    (['city', 'warren'] as const).forEach((p, i) => {
      const say = p === 'city' ? (fresh ? `${fresh} you have not met` : `${aboutOf(s).length} people you know`) : home ? `${home} living here. ${joins(s).length || 'No'} ${joins(s).length === 1 ? 'pair' : 'pairs'} working` : 'Nobody in yet';
      const e = make(`<div class="slab item job gate" style="--n:${i}" data-cut="${'ab'[i]}" data-wedge="112" data-alt="var(--soot2)"><div><b>${PLACE[p].name}</b><span class="uses">${PLACE[p].text}</span><span class="stat">${say}</span></div><button class="price word" aria-label="Go to ${PLACE[p].name}">Go</button></div>`);
      e.querySelector('button')!.onclick = () => this.h.go({ to: p }); body.append(e);
    });
  }

  private pages = new Map<PersonId, HTMLCanvasElement>();
  portrait(id: PersonId) { let c = this.pages.get(id); if (!c) this.pages.set(id, c = this.h.mug(id)); return c; }
  /** Head and shoulders, small, for rows and the ribbon. */
  private chip(id: PersonId) { const src = this.portrait(id), n = Math.min(src.width, Math.round(src.height * 0.36)), c = make<HTMLCanvasElement>('<canvas class="mug px" aria-hidden="true"></canvas>'); c.width = c.height = n; c.getContext('2d')!.drawImage(src, Math.round((src.width - n) / 2), 0, n, n, 0, 0, n, n); return c; }

  private drawPeople(body: HTMLElement, s: State) {
    aboutOf(s).forEach((id, i) => {
      const p = PEOPLE[id], w = wantOf(s, id), knows = this.knows(s, id), b = make<HTMLButtonElement>(`<button class="slab twist folk" style="--n:${i}" data-cut="${'ac'[i % 2]}" data-fill="var(--soot2)"><span class="mugs"></span><span><b>${p.name}</b><span>${!metOf(s, id) ? p.trade : s.rider === id ? 'In the sack with you' : w ? w.text : 'An old friend'}</span>${knows ? `<small>Knows ${FOES[bossFor(s.mile)].name.replace('The ', 'the ')}</small>` : ''}</span></button>`);
      b.querySelector('.mugs')!.append(this.chip(id)); b.onclick = () => this.talk(id); body.append(b);
    });
  }
  private knows(s: State, id: PersonId) { const k = PEOPLE[id].knows; return k && s.mile <= BOSS_EVERY && bossFor(s.mile) === k.boss ? k : null; }

  private drawPerson(body: HTMLElement, s: State, id: PersonId) {
    const p = PEOPLE[id], n = bondOf(s, id), w = wantOf(s, id), riding = s.rider === id, live = cellOf(s, id) >= 0, first = this.met.has(id);
    const say = (them: string, him = '') => body.append(make(`<div class="says"><p>${them}</p>${him ? `<p class="his">${him}</p>` : ''}</div>`));
    // the first time, a line at a time; he gets the last word
    if (first && this.line < p.hello.length) {
      say(p.hello[this.line], this.line === p.hello.length - 1 ? p.answer : ''); const b = button('Go on'); b.onclick = () => { this.line++; if (this.line >= p.hello.length) this.met.delete(id); this.h.draw(); }; body.append(b);
      body.append(make(`<p class="dots" aria-hidden="true">${p.hello.map((_, i) => `<i class="${i <= this.line ? 'on' : ''}"></i>`).join('')}</p>`)); return;
    }
    if (n > 0 && !live) say(p.wants[n - 1].done, p.wants[n - 1].reply); else if (w && riding) say(p.ride); else if (w) say(w.ask); else say(p.home);

    const act = (text: string, f: () => void, main = true) => { const b = button(text, main); b.onclick = f; body.append(b); return b; };
    let led = false; const lead = () => { const m = !led; led = true; return m; };
    const k = this.knows(s, id);
    if (k) {
      const has = s.party[0].slots.some((x, i) => x?.skill === k.skill && slotOpen(s, i)), can = unlocked(s, k.skill);
      body.append(make(`<div class="tip"><b>${SKILLS[k.skill].name}</b><span>${k.text}</span></div>`));
      if (!has && can) act(`Take ${SKILLS[k.skill].name} along`, () => { this.swapIn(s, k.skill); this.h.save(); this.h.hint(`${SKILLS[k.skill].name} is in a slot now.`, 4); this.h.draw(); }, lead());
      else if (has) body.append(make('<p class="info done">It is in a slot already.</p>'));
    }
    if (riding && nextUp(s)?.go.to === 'boss') act(`Back to ${FOES[bossFor(s.mile)].name.replace('The ', 'the ')}`, () => this.h.go({ to: 'boss' }), lead());
    if (n > 0 && !live && freeOf(s).length) act('Give them a room', () => this.h.go({ to: 'warren', who: id }), lead());
    if (w) {
      const got = doneOf(s, id); body.append(make(`<div class="want"><small>${riding ? 'You are after' : 'Wants'}</small><b>${w.text}</b>${w.n > 1 ? `<span class="bar"><i style="width:${(got / w.n) * 100}%"></i></span><small>${got} of ${w.n}</small>` : ''}</div>`));
      const at = whereFor(s, w), shut = at !== 'fight' && !spotOpen(s, at) ? SPOTS[at] : null;
      if (!riding) act(`Come along, ${p.name.replace('Widow ', '')}`, () => { const ev: Event[] = []; if (take(s, id, ev)) { this.h.save(); this.h.arrange(); this.h.draw(); } }, lead());
      else {
        if (shut) body.append(make(`<p class="info">${shut.name} is not open yet. ${shut.after ? `Beat ${FOES[shut.after].name.replace('The ', 'the ')} first.` : ''}</p>`));
        else act(at === 'fight' ? (w.deed === 'boss' ? 'Back to the road' : 'Go and fight') : `Go to ${SPOTS[at].name}`, () => this.h.go(at === 'fight' ? { to: 'job', job: 'fight' } : { to: 'job', job: SPOTS[at].job, at }), lead());
        act('Stay here for now', () => { take(s, null); this.h.save(); this.h.arrange(); this.h.draw(); }, false);
      }
    } else if (!riding) act(`Come along, ${p.name.replace('Widow ', '')}`, () => { take(s, id); this.h.save(); this.h.arrange(); this.h.draw(); }, lead());
    const with_ = joins(s).filter((j) => j.a === id || j.b === id); if (with_.length) body.append(...[...make(`<div>${this.pairs(with_)}</div>`).children]);
    // what being friends comes to
    body.append(make(`<ol class="bond" aria-label="${n} of 3 marks">${MARKS(id).map((t, i) => `<li class="${i < n ? 'on' : ''}">${t}</li>`).join('')}</ol>`));
    body.append(make(`<p class="info">Good at: ${WAYS[p.way].toLowerCase()}. In the Warren: ${p.room.name}, and some ${p.job === 'forage' ? 'grub' : 'scrap'} while he fights.</p>`));
    if (live) act('Move out of the Warren', () => { unhouse(s, id); this.h.save(); this.h.arrange(); this.h.draw(); }, false);
  }
  /** An empty slot if there is one, or else whatever has the least to do with bosses. */
  private swapIn(s: State, skill: 'guard' | 'sand' | string) { const slots = s.party[0].slots, open = slots.map((_, i) => i).filter((i) => slotOpen(s, i)), at = open.find((i) => !slots[i]) ?? open.filter((i) => slots[i]!.skill !== 'snack').pop() ?? open[0]; equip(s, at, skill as never); }

  /** What pairs there would be with this person in this room. */
  private would(s: State, id: PersonId, c: number): Join[] { const t = { ...s, rooms: [...roomsOf(s)] }; house(t, id, c); return joins(t).filter((j) => j.a === id || j.b === id); }
  private pairs(list: Join[]) { return list.map((j) => `<div class="tip pair"><b>${PAIRS[j.id].name}</b><span>${PAIRS[j.id].text}</span><small>${PEOPLE[j.a].name} beside ${PEOPLE[j.b].name}</small></div>`).join(''); }
  private drawRooms(body: HTMLElement, s: State) {
    const c = this.cell, rooms = roomsOf(s), friends = PERSON_IDS.filter((id) => bondOf(s, id) > 0);
    if (c !== null && c !== NEST && !dugOf(s).includes(c)) {
      const cost = digPrice(s), can = (s.scrap ?? 0) >= cost; body.append(make('<p class="info">Unpick the stitches and there is room for one more. More neighbours, more pairs.</p>'));
      const b = button(can ? `Unpick it for ${cost} scrap` : `Needs ${cost} scrap. You have ${s.scrap ?? 0}`, can); if (can) b.onclick = () => { if (digOut(s, c)) { this.h.save(); this.h.arrange(); this.h.draw(); } }; else b.onclick = () => this.h.go({ to: 'job', job: 'dig', at: spotOf(s, 'dig') }); if (!can) body.append(b, make('<p class="info done">Tap to go and dig for it.</p>')); else body.append(b); return;
    }
    if (c !== null && c !== NEST) {
      const ready = friends.filter((id) => rooms[c] !== id);
      if (!ready.length) { body.append(make('<p class="info">Rooms are for friends. Take somebody along and get them what they want, and they will move in.</p>')); const b = button('See who is about'); b.onclick = () => this.h.go({ to: 'city' }); body.append(b); return; }
      body.append(make('<h3>Who gets it?</h3>'));
      ready.forEach((id, i) => { const w = this.would(s, id, c), b = make<HTMLButtonElement>(`<button class="slab twist folk" style="--n:${i}" data-cut="${'ac'[i % 2]}" data-fill="var(--soot2)"><span class="mugs"></span><span><b>${PEOPLE[id].name}</b><span>${PEOPLE[id].room.name}. ${PEOPLE[id].room.text}</span>${w.map((j) => `<small>${PAIRS[j.id].name}: ${PAIRS[j.id].text}</small>`).join('') || (cellOf(s, id) >= 0 ? '<small>Lives here already. This would move them.</small>' : '')}</span></button>`); b.querySelector('.mugs')!.append(this.chip(id)); b.onclick = () => this.settle(s, id, c); body.append(b); });
      return;
    }
    const on = joins(s); body.append(make(`<h3>${on.length ? 'Working now' : 'Nothing joined up yet'}</h3>`));
    if (on.length) body.append(...[...make(`<div>${this.pairs(on)}</div>`).children]);
    body.append(make(`<p class="info">Neighbours join what they are good at. Whoever rides along stands in the nest, and joins with whoever lives beside it${s.rider ? `. That is ${PEOPLE[s.rider].name} now` : ''}.</p>`));
    // what else is one move away
    const could = PERSON_IDS.filter((id) => metOf(s, id) && id !== s.rider).flatMap((id) => joins({ ...s, rider: id }).filter((j) => (j.a === id || j.b === id) && !on.some((x) => x.id === j.id)).slice(0, 1).map((j) => ({ id, j }))).slice(0, 3);
    if (could.length) { body.append(make('<h3>If you took along</h3>')); could.forEach(({ id, j }, i) => { const b = make<HTMLButtonElement>(`<button class="slab twist folk" style="--n:${i}" data-cut="${'ac'[i % 2]}" data-fill="var(--soot2)"><span class="mugs"></span><span><b>${PEOPLE[id].name}</b><small>${PAIRS[j.id].name}: ${PAIRS[j.id].text}</small></span></button>`); b.querySelector('.mugs')!.append(this.chip(id)); b.onclick = () => { take(s, id); this.h.save(); this.h.arrange(); this.h.draw(); this.boast(s, on); }; body.append(b); }); }
  }
  private settle(s: State, id: PersonId, c: number) { const was = joins(s); if (!house(s, id, c)) return; this.h.save(); this.h.arrange(); this.back(); this.boast(s, was, id); }
  /** A new pair is announced the way a new place is. */
  private boast(s: State, was: Join[], id?: PersonId) { const j = joins(s).find((x) => !was.some((y) => y.id === x.id)); if (j) this.h.card(PAIRS[j.id].name, `${PEOPLE[j.a].name} beside ${PEOPLE[j.b].name}`, PAIRS[j.id].text); else if (id) this.h.card(PEOPLE[id].room.name, `${PEOPLE[id].name} has moved in`, PEOPLE[id].home); }

  /* ---- Over the scene ---- */
  private tags = new Map<string, HTMLButtonElement>(); private ribbon = '';
  /** Every frame: the ribbon, and names under feet. */
  private hush = 0;
  /** On a short screen the ribbon says its piece, then folds down to a face so the fight has the room. */
  private tell() { const g = document.getElementById('game')!; clearTimeout(this.hush); g.classList.remove('hushed'); cut($('next')); this.hush = window.setTimeout(() => { if ($('next').querySelector('.mugs')!.childElementCount) { g.classList.add('hushed'); cut($('next')); } }, 8000); }
  frame(busy: boolean) {
    const s = this.h.get(), n = nextUp(s), e = $('next'), boss = !$('boss').hidden, hide = !n || busy || (n.go.to === 'boss' && (boss || s.bossRun)) || s.bossRun || (!this.haunt && n.go.to === 'job' && n.go.job === jobOf(s) && !n.need);
    const have = n?.have !== undefined && n.need! > 1 ? `${n.have} of ${n.need}` : '', key = hide ? '' : [n!.text, n!.who, have, n!.note, s.rider, n!.find].join('|');
    if (key !== this.ribbon) {
      this.ribbon = key; e.hidden = !key; document.getElementById('game')!.classList.toggle('led', !!key);
      if (key) { e.classList.toggle('count', !!have); e.querySelector('b')!.textContent = n!.text; e.querySelector('small')!.textContent = have || n!.note; const m = e.querySelector('.mugs')!; m.replaceChildren(...(n!.who ? [this.chip(n!.who)] : [])); if (!n!.who) m.innerHTML = n!.find ? find(n!.find) : n!.go.to === 'roots' ? thing('goblin') : ''; chips(m as HTMLElement); this.tell(); }
    }
    if (!this.haunt || busy) { if (this.tags.size) { this.tags.forEach((b) => b.remove()); this.tags.clear(); } return; }
    const { folk, cells } = this.h.spots(), seen = new Set<string>(), view = $('view');
    const put = (k: string, x: number, y: number, w: number, h: number, html: string, cls: string, f: () => void) => {
      seen.add(k); let b = this.tags.get(k); if (!b) { b = make<HTMLButtonElement>('<button class="tag"></button>'); this.tags.set(k, b); view.append(b); }
      if (b.dataset.html !== html) { b.dataset.html = html; b.innerHTML = html; } b.className = `tag ${cls}`; b.onclick = f; const at = `${Math.round(x - w / 2)}px,${Math.round(y)}px,${Math.round(w)}px,${Math.round(h)}px`; if (b.dataset.at !== at) { b.dataset.at = at; Object.assign(b.style, { left: `${Math.round(x - w / 2)}px`, top: `${Math.round(y)}px`, width: `${Math.round(w)}px`, height: `${Math.round(h)}px` }); }
    };
    const home = this.haunt === 'warren';
    if (home) cells.forEach(({ foot, head }, c) => { if (c >= CELLS) return; const w = cells[1].foot[0] - cells[0].foot[0], who = roomsOf(s)[c], open = dugOf(s).includes(c), near = this.moving(s) && open && !who; put(`c${c}`, foot[0], head[1], w * 0.88, foot[1] - head[1], who || c === NEST ? '' : open ? '<span>Spare</span>' : `<span class="dim">Sewn up</span>`, `cell${near ? ' ready' : ''}${beside(c, NEST) ? ' near' : ''}`, () => { if (who) this.talk(who); else { const w = this.moving(s); if (w && near) this.settle(s, w, c); else { this.who = null; this.cell = c; this.h.show(true); } } }); });
    for (const { id, foot, head } of folk) { const h = foot[1] - head[1], w = Math.max(64, h * 0.62), hot = n?.who === id && s.rider !== id; put(id, foot[0] + (id === 'peep' ? -14 : id === 'hob' ? 14 : 0) * (home ? 0 : 1), head[1], w, h, `<span${hot ? ' class="hot"' : ''}>${PEOPLE[id].name}</span>`, 'who', () => this.talk(id)); }
    for (const [k, b] of this.tags) if (!seen.has(k)) { b.remove(); this.tags.delete(k); }
  }
  /** Whoever is waiting for a room. */
  private moving(s: State) { return PERSON_IDS.find((id) => bondOf(s, id) > 0 && cellOf(s, id) < 0) ?? null; }

  events(ev: Event[]) {
    for (const e of ev) if (e.t === 'mile') { const fresh = PERSON_IDS.filter((id) => PEOPLE[id].after === e.mile - 1 && PEOPLE[id].after); if (fresh.length) this.h.later(`${fresh.map((id) => PEOPLE[id].name).join(' and ')} ${fresh.length > 1 ? 'have' : 'has'} turned up in Overhead.`); } else if (e.t === 'bond') { const p = PEOPLE[e.id], w = p.wants[e.mark - 1]; this.h.card(p.name, ['Wants to move in', `Opens ${p.root}`, 'A friend for life'][e.mark - 1], w.done); }
  }
}
