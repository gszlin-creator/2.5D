import { type Glyph, disc, thing } from './kit';
import { type Node, drawAll, drawRoot } from './roots';
import { type Word, WORDS, WORD_IDS, wordsIn, wordy } from './vocab';
import { MORE_SKILLS, MORE_THINGS } from './ideas';
import { trial } from './try';
import { JOBS, SKILLS, SKILL_IDS, WEAPONS, WEAPON_IDS, type SkillId } from '../sim/data';
import { type State, unlocked } from '../sim/engine';
import { DOOR_AT, GAINS, KNOTS, KNOT_IDS, type Knot, PEOPLE, ROOTS, ROOT_IDS, type RootId, TEMPERS, TEMPER_IDS, TEMPER_RULES, TRUST, type Temper, type TemperRule, aimAt, barred, canStep, doorShut, giveBack, hangsOn, has, knotsOf, points, reached, setTemper, stepsIn, takeStep, trusted, undone, wayTo } from '../sim/roots';

/* What the Goblin door opens onto besides his skills: his roots and his temper, and the page a pressed word leads to. */
const make = <T extends HTMLElement = HTMLElement>(html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as T; };
/** The roots appear with this level, so that the first few are only about skills. */
export const ROOTS_LEVEL = 4;
export type Shelf = 'skills' | 'roots' | 'temper';
export interface Hands { get(): State; act(ok: boolean): void; redraw(): void; go(where: 'jobs' | 'places' | 'skills'): void; sheet: HTMLElement; say(text: string): void }

const ICO: Record<string, Glyph> = { knuckles0: 'cleaver', knuckles1l: 'bonk', knuckles1r: 'frenzy', knuckles2: 'fight', knuckles3l: 'fight', knuckles3r: 'bite', knuckles4l: 'bonk', knuckles4r: 'boss', knuckles5l: 'fight', knuckles5r: 'frenzy', arm0: 'skulls', arm1l: 'sand', arm1r: 'frost', arm2: 'anchor', arm3l: 'kindle', arm3r: 'core', arm4l: 'coals', arm4r: 'junk', arm5l: 'kindle', arm5r: 'sack',
  thumbs0: 'tinker', thumbs1l: 'sharpen', thumbs1r: 'rummage', thumbs2: 'pick', thumbs3l: 'gale', thumbs3r: 'clock', thumbs4l: 'snack', thumbs4r: 'sack', thumbs5l: 'clock', thumbs5r: 'spade', hide0: 'coat', hide1l: 'guard', hide1r: 'snack', hide2: 'boss', hide3l: 'guard', hide3r: 'forage', hide4l: 'guard', hide4r: 'coat', hide5l: 'coat', hide5r: 'bite',
  nose0: 'change', nose1l: 'dig', nose1r: 'forage', nose2: 'sharpen', nose3l: 'change', nose3r: 'lantern', nose4l: 'boss', nose4r: 'skulls', nose5l: 'sock', nose5r: 'sack', blood0: 'puffed', blood1l: 'puffed', blood1r: 'gale', blood2: 'rummage', blood3l: 'hob', blood3r: 'fomor', blood4l: 'guard', blood4r: 'fomor', blood5l: 'hob', blood5r: 'core' };
const SIGN: Record<RootId, Glyph> = { knuckles: 'fight', arm: 'skulls', thumbs: 'tinker', hide: 'coat', nose: 'change', blood: 'goblin' };
const about = (k: Knot) => [k.rule, k.price ?? '', k.gain ? GAINS[k.gain].text : ''].join(' ');
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export class Shelves {
  shelf: Shelf = 'skills'; root: RootId | null = null; knot: string | null = null; word: Word | null = null;
  /** What each list is narrowed to. */
  private narrow: Record<'skills' | 'things' | 'roots', Word | 'fits' | null> = { skills: null, things: null, roots: null };
  constructor(private h: Hands) {}
  reset() { this.shelf = 'skills'; this.root = this.knot = this.word = null; this.narrow = { skills: null, things: null, roots: null }; }

  /** The three shelves behind the Goblin door. Each shows once there is something on it. */
  bar(s: State) {
    const has_: [Shelf, string][] = [['skills', 'Skills'], ...(s.level >= ROOTS_LEVEL ? [['roots', 'Roots'] as [Shelf, string]] : []), ...(TEMPER_IDS.some((t) => has(s, TEMPERS[t].knot)) ? [['temper', 'Temper'] as [Shelf, string]] : [])];
    if (has_.length < 2) { this.shelf = 'skills'; return null; }
    if (!has_.some(([k]) => k === this.shelf)) this.shelf = 'skills';
    const e = make('<div class="shelves" role="tablist"></div>'), left = points(s);
    for (const [k, name] of has_) { const b = make<HTMLButtonElement>(`<button role="tab" aria-selected="${this.shelf === k}">${name}${k === 'roots' && left > 0 && !s.aim ? `<i>${left}</i>` : ''}</button>`); b.onclick = () => { if (this.shelf === k && k === 'roots') this.root = null; this.shelf = k; this.word = this.knot = null; this.h.redraw(); }; e.append(b); }
    return e;
  }

  /** Words to narrow a list by. Only words that some, but not all, of the list has. */
  chips(which: 'skills' | 'things' | 'roots', texts: string[], fits = false, lead = '') {
    const words = WORD_IDS.filter((w) => { const n = texts.filter((t) => WORDS[w].find.test(t)).length; return n > 1 && n < texts.length; }), e = make(`<div class="chips" role="group" aria-label="Narrow it down">${lead ? `<span>${lead}</span>` : ''}</div>`);
    for (const w of [...(fits ? ['fits' as const] : []), ...words]) { const on = this.narrow[which] === w, b = make<HTMLButtonElement>(`<button aria-pressed="${on}">${w === 'fits' ? 'Goes with these' : WORDS[w].name}</button>`); b.onclick = () => { this.narrow[which] = on ? null : w; this.h.redraw(); }; e.append(b); }
    // the one in use stays in sight
    requestAnimationFrame(() => { const on = e.querySelector<HTMLElement>('[aria-pressed=true]'); if (on) e.scrollLeft = on.offsetLeft - 60; });
    return e;
  }
  narrowed = (which: 'skills' | 'things' | 'roots') => this.narrow[which];

  /** Skills he knows and is not using, in their three kinds. With only a few, it is a plain list. */
  spare(body: HTMLElement, s: State, ids: SkillId[], mine: SkillId[], put: (id: SkillId) => void) {
    type One = { id?: SkillId; name: string; kind: string; ico: Glyph; text: string };
    const all: One[] = ids.map((id) => ({ id, name: SKILLS[id].name, kind: SKILLS[id].kind, ico: id as Glyph, text: SKILLS[id].text })); if (trial.crowded) all.push(...MORE_SKILLS.map(([name, kind, ico, text]) => ({ name, kind, ico, text })));
    const own = new Set(mine.flatMap((k) => wordsIn(SKILLS[k].text))), shared = (o: One) => wordsIn(o.text).filter((w) => own.has(w) && w !== 'rest').length, by = this.narrow.skills;
    const many = all.length > 7; if (many) body.append(this.chips('skills', all.map((o) => o.text), true));
    const list = !many || !by ? all : by === 'fits' ? all.filter(shared).sort((a, b) => shared(b) - shared(a)) : all.filter((o) => WORDS[by].find.test(o.text));
    for (const kind of many ? ['Brawling', 'Throwing', 'Tinkering'] : ['']) {
      const some = list.filter((o) => !kind || o.kind === kind); if (!some.length) continue; if (kind) body.append(make(`<h4>${kind}<small>${some.length}</small></h4>`));
      const bag = make('<div class="bag"></div>');
      for (const o of some) { const b = make<HTMLButtonElement>(`<button ${o.id ? `data-put="${o.id}"` : 'class="idea"'}>${disc(o.ico)}<span>${o.name}</span></button>`); b.onclick = () => (o.id ? put(o.id) : this.h.say(`${o.name}. ${o.text} (Made up, to fill the shelf.)`)); bag.append(b); }
      body.append(bag);
    }
    if (many && !list.length) body.append(make('<p class="info">Nothing here does that yet.</p>'));
  }
  /** Things the sack might hold one day. */
  ideas(hold: boolean) { return trial.crowded ? MORE_THINGS.map(([name, ico, held, thrown]) => ({ name, ico, text: hold ? held : thrown })) : []; }

  // ---- roots
  private node(s: State, k: Knot, way: Set<string>): Node { return { id: k.id, name: k.name, ico: ICO[k.id], x: k.x, y: k.y, needs: k.needs, steps: k.steps, taken: stepsIn(s, k.id), big: !!k.deep, open: canStep(s, k.id), way: way.has(k.id), aim: s.aim === k.id }; }
  private way = (s: State) => { const out = new Set(s.aim ? wayTo(s, s.aim).path : []); return out; };
  roots(body: HTMLElement, s: State) {
    const left = points(s), way = this.way(s), w = Math.floor(body.clientWidth - parseFloat(getComputedStyle(body).paddingLeft) * 2), purse = `<b class="pts">${left}</b> ${left === 1 ? 'point' : 'points'} to spend`;
    const aim = s.aim ? KNOTS[s.aim] : null, bar = aim && barred(s, aim.id);
    const top = make(`<div class="purseline"><p>${purse}</p></div>`);
    if (aim) { const b = make<HTMLButtonElement>(`<button class="aimed">${bar && bar.id === wayTo(s, aim.id).path[0] ? 'Waiting for' : 'Saving for'} <u>${aim.name}</u></button>`); b.onclick = () => { this.root = aim.root; this.knot = aim.id; this.h.redraw(); this.show(); }; top.append(b); }
    if (!this.root) {
      body.append(top);
      const by = this.narrow.roots as Word | null, hit = by ? new Set(KNOT_IDS.filter((k) => WORDS[by].find.test(about(KNOTS[k])))) : null;
      body.append(drawAll(w, ROOT_IDS.map((r) => { const ks = knotsOf(r); return { id: r, name: ROOTS[r].name, note: hit ? count(ks.filter((k) => hit.has(k.id)).length, 'knot') : `${ks.reduce((a, k) => a + stepsIn(s, k.id), 0)} of ${ks.reduce((a, k) => a + k.steps, 0)}`, nodes: ks.map((k) => this.node(s, k, way)) }; }), hit, (r) => { this.root = r as RootId; this.knot = null; this.h.redraw(); this.show(true); }));
      body.append(this.chips('roots', KNOT_IDS.map((k) => about(KNOTS[k])), false, 'Find'));
      if (hit) { const l = make('<div class="found"></div>'); for (const id of hit) l.append(this.line(s, KNOTS[id])); body.append(l); }
      else body.append(make(`<p class="info">A point with every level. Press a root to go down it, or a word to find what you are after. <q>Trees. I have only ever seen the one end.</q></p>`));
      return;
    }
    const r = ROOTS[this.root], strip = make('<div class="six" role="tablist"></div>');
    for (const k of ROOT_IDS) { const b = make<HTMLButtonElement>(`<button role="tab" aria-selected="${k === this.root}" aria-label="${ROOTS[k].name}">${disc(SIGN[k], k === this.root ? '' : 'cool')}<small>${ROOTS[k].name}</small></button>`); b.onclick = () => { this.root = k; this.knot = null; this.h.redraw(); this.show(true); }; strip.append(b); }
    const all = make<HTMLButtonElement>('<button class="aimed">See all six</button>'); all.onclick = () => { this.root = this.knot = null; this.h.redraw(); }; if (!aim) top.append(all);
    body.append(strip, top, make(`<p class="info rootsay">${r.about}. <q>${r.quip}</q></p>`));
    const p = PEOPLE[r.person], open = trusted(s, r.person), door = make<HTMLButtonElement>(`<button class="slab twist door" ${open ? 'aria-pressed="false"' : ''} data-fill="var(--soot2)">${thing('places').replace('thing', 'thing sig')}<span><b>${open ? `${p.name}’s door is open` : `${p.name} opens the rest`}</b><span>${open ? `${p.who[0].toUpperCase()}${p.who.slice(1)} who trusts him.` : `${p.who[0].toUpperCase()}${p.who.slice(1)}. Trust: ${s.bonds?.[r.person] ?? 0} of ${TRUST}`}</span></span></button>`);
    door.onclick = () => (open ? this.h.say(`${p.name} let him through.`) : this.h.go('places'));
    body.append(drawRoot(w, knotsOf(this.root).map((k) => this.node(s, k, way)), this.knot, (id) => { this.knot = this.knot === id ? null : id; this.h.redraw(); this.show(); }, { at: DOOR_AT, el: door }));
    if (this.knot) { this.h.sheet.append(this.card(s, KNOTS[this.knot])); requestAnimationFrame(() => this.show()); }
  }
  /** Bring the chosen knot clear of its card. */
  private show(top = false) { const b = this.h.sheet.querySelector<HTMLElement>('.body'), k = b?.querySelector<HTMLElement>('.knot[aria-pressed=true]'), c = this.h.sheet.querySelector<HTMLElement>('.knotcard'); if (top && b) b.scrollTop = 0; if (!b || !k || !c) return; const y = k.getBoundingClientRect(), room = c.getBoundingClientRect().top - 14, high = b.getBoundingClientRect().top + 50; if (y.bottom > room) b.scrollTop += y.bottom - room; else if (y.top < high) b.scrollTop -= high - y.top; }
  private line(s: State, k: Knot) { const n = stepsIn(s, k.id), b = make<HTMLButtonElement>(`<button class="hit">${disc(ICO[k.id], n >= k.steps ? '' : 'cool')}<span><b>${k.name}</b><small>${ROOTS[k.root].name}${n >= k.steps ? ', his' : `, ${count(wayTo(s, k.id).cost, 'point')} away`}</small><span>${k.rule}${k.price ? ` <em>${k.price}</em>` : ''}</span></span></button>`); b.onclick = () => { this.shelf = 'roots'; this.word = null; this.root = k.root; this.knot = k.id; this.h.redraw(); this.show(); }; return b; }

  private card(s: State, k: Knot) {
    const n = stepsIn(s, k.id), done = n >= k.steps, left = points(s), { cost, path } = wayTo(s, k.id), can = canStep(s, k.id), stop = barred(s, k.id), here = s.aim === k.id;
    const e = make(`<section class="slab item knotcard" data-cut="a"><button class="shut" aria-label="Close">Close</button><b>${k.name}</b>${k.steps > 1 ? `<span class="stat">${done ? 'All his' : n === k.steps - 1 ? 'The last step is the rule' : `${GAINS[k.gain!].text} a step, ${n} of ${k.steps} taken`}</span>` : `<span class="stat">${done ? 'All his' : 'One step, with a price'}</span>`}<p>${wordy(k.rule)}${k.price ? ` <em>${k.price}</em>` : ''}</p></section>`);
    e.querySelector<HTMLButtonElement>('.shut')!.onclick = () => { this.knot = null; this.h.redraw(); };
    const row = make('<div class="acts"></div>'), but = (t: string, f: () => void, loud = false) => { const b = make<HTMLButtonElement>(`<button class="${loud ? 'loud' : ''}">${t}</button>`); b.onclick = f; row.append(b); return b; };
    if (!done && stop) {
      const shut = doorShut(s, stop), p = ROOTS[stop.root].person, d = stop.deep, mine = stop.id === k.id ? '' : `${stop.name}: `;
      e.append(make(`<p class="bar">${shut ? `First, ${PEOPLE[p].name} has to trust him: ${s.bonds?.[p] ?? 0} of ${TRUST}.` : `${mine || 'First: '}${d!.text}. ${Math.min(d!.have(s), d!.need)} of ${d!.need}.`}</p>`));
      but(shut ? `Go to ${PEOPLE[p].name}` : d!.door === 'skills' ? 'Go to Skills' : d!.door === 'fight' ? 'Go and fight' : `Go and ${JOBS[d!.door].name.toLowerCase()}`, () => this.h.go(shut || d!.door === 'fight' ? 'places' : d!.door === 'skills' ? 'skills' : 'jobs'));
    }
    if (can && left > 0) { but('Take a step', () => { const ok = takeStep(s, k.id); this.h.act(ok); }, true); const all = Math.min(left, k.steps - n); if (all > 1) but(all === k.steps - n ? `Take all ${all}` : `Take ${all}`, () => { for (let i = 0; i < all; i++) takeStep(s, k.id); this.h.act(true); }); }
    else if (!done && !here && !(undone(s, k) && reached(s, k))) but(cost > left ? `Save for it: ${count(cost - left, 'level')} away` : path.length > 1 ? `Go all the way: ${count(cost, 'point')}` : 'Save for it', () => { this.h.act(aimAt(s, k.id)); this.show(); }, !stop);
    if (here) but('Stop saving', () => this.h.act(aimAt(s, null)));
    if (n) { const also = hangsOn(s, k.id); but(also.length ? `Give back, with ${count(also.length, 'knot')} below` : 'Give back', () => this.h.act(giveBack(s, [k.id]))); }
    if (done && k.temper) but('See his tempers', () => { this.shelf = 'temper'; this.h.redraw(); }, true);
    e.append(row); return e;
  }

  // ---- temper
  temper(body: HTMLElement, s: State) {
    const on = s.temper ? TEMPERS[s.temper] : null;
    if (on) {
      const row = make(`<div class="slab row sel" data-cut="b" data-fill="var(--green)" data-key="var(--bone)" data-point="20">${disc(on.id)}<div class="what"><b>${on.name}</b></div></div>`), sel = document.createElement('select'); sel.setAttribute('aria-label', `When ${on.name} happens`);
      for (const r of Object.keys(TEMPER_RULES) as TemperRule[]) sel.add(new Option(TEMPER_RULES[r], r, false, r === (s.temperRule ?? 'ready'))); sel.onchange = () => { s.temperRule = sel.value as TemperRule; this.h.act(true); }; row.querySelector('.what')!.append(sel);
      body.append(row, make(`<p class="info">${on.fills}. ${on.time ? `When it is full he turns, for ${on.time + (has(s, 'blood1l') ? 3 : 0) - (has(s, 'blood5r') ? 3 : 0)} seconds. ` : 'When it is full: '}${wordy(on.text)} ${on.price ? `<em>${on.price}</em>` : ''} <q>${on.quip}</q></p>`));
    } else body.append(make('<p class="info">One temper at a time. It is always at work, fills in a fight, and lets go when it is full.</p>'));
    body.append(make(`<h3>${on ? 'Swap it for' : 'Pick one'}</h3>`));
    const all = make('<div class="twists things"></div>');
    for (const t of TEMPER_IDS) { const T: Temper = TEMPERS[t], own = has(s, T.knot), k = KNOTS[T.knot]; if (t === s.temper) continue;
      const b = make<HTMLButtonElement>(`<button class="slab twist${own ? '' : ' far'}" data-fill="var(--soot2)"><b>${disc(t, own ? '' : 'cool')}${T.name}</b><span>${T.text}${T.price ? ` <em>${T.price}</em>` : ''}</span><small>${own ? T.fills : `Down in ${ROOTS[k.root].name}: ${count(wayTo(s, k.id).cost, 'point')} away`}</small></button>`);
      b.onclick = () => { if (own) { const ok = setTemper(s, t); if (ok && trial.on) s.party[0].fury = 90; this.h.act(ok); } else { this.shelf = 'roots'; this.root = k.root; this.knot = k.id; this.h.redraw(); this.show(); } }; all.append(b); }
    body.append(all);
  }

  /** Everything a word touches, wherever in the game it is kept. */
  about(body: HTMLElement, s: State, w: Word) {
    const W = WORDS[w], back = make<HTMLButtonElement>('<button class="aimed">Back</button>'); back.onclick = () => { this.word = null; this.h.redraw(); };
    const top = make(`<div class="purseline"><p><b class="pts">${W.name}</b></p></div>`); top.append(back); body.append(top, make(`<p class="info">${W.text}</p>`));
    const bit = (title: string, rows: HTMLElement[]) => { if (!rows.length) return; body.append(make(`<h4>${title}<small>${rows.length}</small></h4>`)); const l = make('<div class="found"></div>'); l.append(...rows); body.append(l); };
    bit('Skills', SKILL_IDS.filter((k) => W.find.test(SKILLS[k].text)).map((k) => { const own = unlocked(s, k), arm = SKILLS[k].arm; const b = make<HTMLButtonElement>(`<button class="hit">${disc(k, own ? '' : 'cool')}<span><b>${SKILLS[k].name}</b><small>${own ? s.party[0].slots.some((x) => x?.skill === k) ? 'In use' : 'Known' : arm ? `With the ${WEAPONS[arm].name}` : 'Not learnt yet'}</small><span>${SKILLS[k].text}</span></span></button>`); b.onclick = () => { this.word = null; this.shelf = 'skills'; this.h.redraw(); }; return b; }));
    bit('Things', WEAPON_IDS.filter((k) => W.find.test(`${WEAPONS[k].held} ${WEAPONS[k].thrown}`)).map((k) => make(`<div class="hit">${thing(k)}<span><b>${WEAPONS[k].name}</b><small>${W.find.test(WEAPONS[k].held) ? 'Held' : 'Thrown'}</small><span>${W.find.test(WEAPONS[k].held) ? WEAPONS[k].held : WEAPONS[k].thrown}</span></span></div>`)));
    bit('Roots', KNOT_IDS.filter((k) => W.find.test(`${KNOTS[k].rule} ${KNOTS[k].price ?? ''}`)).map((k) => this.line(s, KNOTS[k])));
  }
}
