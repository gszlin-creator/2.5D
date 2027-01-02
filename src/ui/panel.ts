import { TRAITS } from '../sim/creeps';
import {
  DOWN_NOTES, FOES, GEAR, JOBS, JOBS_LEVEL, type JobId, type WorkId, MARKS, LOOK_NOTES, NOTES, DEPTH_NOTES, RULES, SKILLS, TWISTS, TWIST_AT,
  type Grip, REGIONS, type RegionId, xpFor, type GearId, type Rule, type SkillId,
} from '../sim/data';
import { blocked, diveOf, openTo, placeOf, whereOf, winsFor } from '../sim/depth';
import { type Event, type State, type Away, dive, formOf, giftIn, looksOf, jobMarks, jobOf, paceOf, setJob, challenge, marks, maxHp, restOf, setRule, setTwist, slotOpen, stops, tap, tapForm, tapGift, tapMove, twist } from '../sim/engine';
import { FORM_RULES, MOVES, type MoveId } from '../sim/cards';
import { type Loadout, Cabinet } from './cabinet/cabinet';
import { FORMS, GRIPS, PAGE, needs, pageOf, spare as points, works as suits } from '../sim/library';
import { heldFor, shelfOf } from '../sim/shelf';
import { errandLines, toTell } from '../sim/errands';
import { ALTERS, FINDS, KEEPS, SPOTS, type Make, SUPPERS } from '../sim/work';
import { advise, bigMoves, newTricks } from '../sim/advice';
import { TRICKS, gone, noteOf } from '../sim/tricks';
import { findsOf, fit, goTo, help, missing, nextFind, priceOf, rackOf, ripe, spare, treeOpen, TRICKS_AT, spotOf, want } from '../sim/engine';
import { type Hands, type Part, Trades, foesMet, lacks, mendedSay, nameOf, standing, stock } from './trades';
import { Dives } from './dives';
import { act, flag, front, head as group, make, plunge, still, strip, unroll } from './book/book';
import { find, burst, chips, cut, cutAll, disc, itemIco, piece, lockup, slam, sweep, tally, thing } from './kit';
import { ITEMS, SPOTS4, type Kit } from '../sim/hoard';
import { Sack } from './sack';
import { Seeker } from './seek';
import type { To } from '../sim/seek';
import { look, place } from './look';
import { sealsOn, tellBoss, tellFoe, tellSkill } from './look/tells';
import { overture } from './card';
import { setMug } from './look/mono';
import { Sheet } from './look/dots';
import { type Layout, layoutFor, roomy } from './layout';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const short = (n: number) => (n < 10000 ? `${Math.floor(n)}` : n < 1e6 ? `${(n / 1000).toFixed(1)}k` : `${(n / 1e6).toFixed(1)}m`);

export type Pose = 'idle' | 'hone' | 'swing' | 'lamp';
type Hand = Kit['hand'];
type Tab = 'goblin' | 'sack' | 'jobs' | 'places';
const TABS: Record<Tab, string> = { goblin: 'Goblin', sack: 'Sack', jobs: 'Jobs', places: 'Places' };

export class Panel {
  private tab: Tab | null = null;
  private discs: { root: HTMLButtonElement; num: HTMLElement; key: string }[] = [];
  private gifts: { root: HTMLButtonElement; num: HTMLElement; key: string }[] = [];
  private hintUntil = 0;
  private seen = new Set<Tab>();
  private layout: Layout = 'tall';
  /** The panel is open only because there was room, not because the player asked. */
  private lent = false;

  constructor(face: HTMLElement, private cut: (hand: Hand, pose: Pose) => HTMLCanvasElement, private get: () => State, onBoss: () => void, private onJob: () => void, private save: () => void, private onArrange: () => void) {
    $('face').append(face); this.had = looksOf(this.get());
    (Object.keys(TABS) as Tab[]).forEach((t, i) => {
      const b = make<HTMLButtonElement>(`<button class="slab" data-tab="${t}" data-cut="n" data-fill="${i === 1 ? 'var(--bone2)' : 'var(--bone)'}" aria-expanded="false" aria-controls="sheet">${TABS[t]}</button>`);
      b.dataset.rest = b.dataset.fill;
      b.onclick = () => { this.lent = false; this.turn(this.tab === t && !this.wide ? null : t); };
      $('tabs').append(b);
    });
    let hold = 0; const mug = $('face'), drop = () => clearTimeout(hold); mug.oncontextmenu = (ev) => ev.preventDefault();
    mug.onpointerdown = () => { drop(); hold = window.setTimeout(() => this.report(), 700); }; for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) mug.addEventListener(ev, drop);
    $('bossFace').innerHTML = thing('boss'); chips($('boss'));
    $('boss').onclick = () => { if (get().bossReady && !get().bossRun) slam($('boards'), () => { if (challenge(get())) { this.open(null); onBoss(); this.work(); this.hint(''); this.meet(); } }); };
    for (let i = 0; i < 5; i++) {
      const root = make<HTMLButtonElement>('<button class="skill"></button>');
      this.discs.push({ root, num: document.createElement('em'), key: '' });
      root.onclick = () => {
        const s = get(), form = formOf(s);
        if (i === 0) { if (!s.form) return; const F = FORMS[s.form]; if (jobOf(s) !== 'fight') return; if (form) this.hint(`${F.name} for ${Math.ceil(s.party[0].turned!)} more seconds.`, 2); else if (!tapForm(s)) this.hint((s.party[0].fury ?? 0) < 100 ? `${F.name}. ${F.fills}` : 'Not until there is something to fight.', 4); return; }
        if (form) { const m = FORM_RULES[form].moves[i - 1]; if (m && !tapMove(s, m)) this.hint(`${MOVES[m].name} is not ready yet.`, 1.5); return; }
        const x = s.party[0].slots[i - 1];
        if (!x) this.turn('goblin');
        else if (jobOf(s) !== 'fight') return;
        else if (!heldFor(s, x.skill)) this.hint(`${SKILLS[x.skill].name} needs ${GRIPS[needs(pageOf(x.skill)!.id)!].needs}. See the Sack.`, 4);
        else if (!tap(s, x.skill) && s.mode === 'fight') this.hint(`${SKILLS[x.skill].name} is not ready yet.`, 1.5);
      };
      $('skills').append(root);
    }
    // the second row: what he has on him. Small, and pictures only
    const row = make('<div id="gifts" role="group" aria-label="His gear"></div>'); $('skills').append(row);
    SPOTS4.forEach((spot) => {
      const root = make<HTMLButtonElement>('<button class="gift"></button>'), num = document.createElement('em'); this.gifts.push({ root, num, key: '' }); row.append(root);
      root.onclick = () => {
        const s = get(), id = s.kit[spot]; if (!id || jobOf(s) !== 'fight') { this.turn('sack'); return; } const it = ITEMS[id];
        if (s.broken?.includes(id)) this.hint(`${it.name} is broken. Mend it under Jobs, at the bench.`, 4);
        else if (!it.rest) this.hint(`${it.name}. ${it.gives}: ${it.says}`, 5);
        else if (!tapGift(s, spot) && s.mode === 'fight') this.hint(`${it.gives} is not ready yet.`, 1.5);
      };
    });
    $('next').onclick = () => { const n = advise(get()); if (!n) return; if ('to' in n) { if (n.to === 'points' || n.to === 'slots' || n.to === 'form') { this.cabinet.go({ at: n.to === 'slots' ? 'places' : n.to === 'form' ? 'form' : 'files' }, 'use'); return this.turn('goblin'); } return this.reveal('sack', () => this.sack.at(n.to as 'sack1', n.item)); } if (n.push) return this.fight(get().place); if (n.make) return this.wish(n.make); if (n.skill && !n.hold) this.cabinet.lead(pageOf(n.skill)!.id); else if (n.skill) return this.reveal('sack', () => this.sack.at('hand')); else this.cabinet.lay(); this.turn('goblin'); };
    $('sheet').addEventListener('pointerdown', (ev) => { this.press = { x: ev.clientX, y: ev.clientY }; }, true);
    // anywhere in the picture will do: he is not to be aimed at
    $('view').addEventListener('pointerdown', (ev) => { if (!(ev.target as HTMLElement).closest('button')) this.lend(); });
    addEventListener('keydown', (ev) => { if (ev.key === ' ' && ev.target === document.body) this.lend(); });
    this.open(null); $('game').classList.toggle('working', jobOf(get()) !== 'fight');
    this.arrange();
    cutAll($('game'));
  }
  private get wide() { return roomy(this.layout); }

  onPlaces: () => void = () => {};
  /** A tap at the right moment helps him along. */
  onHelp: (job: WorkId) => void = () => {};
  private lend() { if ($('game').inert) return; const s = this.get(), job = jobOf(s); if (job !== 'fight' && help(s)) this.onHelp(job); }
  private room = make('<div id="cab"></div>');
  private cabinet = this.file();
  private file() { const kept = (): Loadout[] => { const s = this.get(), one = (name: string, boss?: Loadout['boss']): Loadout => ({ name, four: null, kit: s.kit, form: null, boss }); return (s.sets ??= [one('For the road'), one('Something odd'), one('Spare'), ...(['watchman', 'ferryman', 'toad', 'moth'] as const).map((b) => one('', b))]); }; return new Cabinet(this.room, { get: () => shelfOf(this.get()), body: () => structuredClone(this.get()), keep: () => { this.save(); this.restand(); }, get sets() { return kept(); }, him: () => this.him('idle'), waiting: (id) => { const s = this.get(); return s.bossReady && !s.bossRun && jobOf(s) === 'fight' && placeOf(s).boss === id; }, meet: () => $('boss').click(), out: () => { if (this.wide) this.cabinet.draw(); else this.turn(null); }, more: (page) => this.inUse(page), seek: () => this.search() }); }
  private sack = new Sack({ get: () => this.get(), keep: () => { this.save(); this.restand(); }, close: () => this.turn(null), beside: () => this.wide, him: () => this.him('swing'), mend: (id) => this.wish({ what: 'mend', id }), cook: () => this.trade('cook'), seek: () => this.search(),
    fitted: (id) => rackOf(this.get(), ITEMS[id].grip!).map((k) => ALTERS[k].name), idle: (id) => this.get().party[0].slots.flatMap((x) => { const p = x && pageOf(x.skill); return p && !suits(p.id, id) ? p.name : []; }) });
  /** Every picture of him again, with what he now holds. */
  private restand() { document.querySelectorAll<HTMLCanvasElement>('canvas.pose').forEach((c) => this.paste(c, c.dataset.pose as Pose)); }
  private trades = new Trades(this.hands());
  private dives = new Dives(this.hands());
  private hands(): Hands { return {
    get: () => this.get(), act: (ok) => this.act(ok), sheet: $('sheet'), want: (m) => this.wish(m), fit: (id) => this.act(fit(this.get(), id)), weapon: (id) => this.reveal('sack', () => this.sack.show(id)),
    redraw: (way) => { const top = () => { this.draw(); if (way) { const b = $('sheet').querySelector('.body'); if (b) b.scrollTop = way === 'rise' ? this.slid : 0; } }; if (way === 'dive') this.slid = $('sheet').querySelector('.body')?.scrollTop ?? 0; if (way === 'dive' || way === 'rise') { if (way === 'dive') this.eyes.push(this.press); this.plunge(way, way === 'rise' ? this.eyes.pop() ?? this.press : this.press, top); } else top(); },
    go: (id) => this.leave(() => goTo(this.get(), id), () => `${SPOTS[id].quip}`),
    fight: (id, stay) => this.fight(id, stay),
  }; }
  /** Down into a job's page, or back out of it: everything on the sheet goes with the page he leaves. */
  private plunge(way: 'dive' | 'rise', at: { x: number; y: number }, swap: () => void) {
    const sheet = $('sheet'); if (still() || !sheet.childElementCount) return swap();
    sheet.querySelector(':scope > .bk-gone')?.remove(); const slid = sheet.querySelector('.body')?.scrollTop ?? 0, deep = this.level, style = getComputedStyle(sheet), old = make(`<div class="${deep > 1 ? 'bk-page ' : ''}lv${deep}"></div>`);
    Object.assign(old.style, { inset: '0', display: 'grid', gridTemplateRows: style.gridTemplateRows, padding: style.padding }); old.append(...sheet.childNodes); swap(); const fresh = [...sheet.children] as HTMLElement[]; sheet.append(old);
    const body = old.querySelector('.body'); if (body) body.scrollTop = slid; plunge(sheet, fresh, old, way, at);
  }
  /** Where he last pressed, and where each level was gone into, so that the way back shrinks into the same thing. */
  private press = { x: innerWidth / 2, y: innerHeight * 0.6 }; private eyes: { x: number; y: number }[] = []; private slid = 0;
  /** Give him his orders for a place. If that is just where he is, there is nowhere to go and no curtain. */
  private fight(id: RegionId, stay?: number) { const s = this.get(); if (jobOf(s) === 'fight' && !s.bossRun && s.place === id && s.mile === (stay ?? diveOf(s).deep)) return this.act(dive(s, id, stay)); const r = REGIONS.find((x) => x.id === id)!, went = s.place !== id; this.leave(() => dive(s, id, stay), () => (went ? r.quip : '')); }
  /** Behind the curtain, and off. */
  private leave(f: () => unknown, say: () => string) { slam($('boards'), () => { if (!f()) return; this.onJob(); this.work(); this.save(); this.hint(say(), 6); this.open(null); this.draw(); }); }
  /** Make it if he can, or go and get what is missing. Either way one tap. */
  private wish(m: Make) {
    let got: ReturnType<typeof want> = null; const short_ = lacks(this.get(), m), p = priceOf(this.get(), m);
    this.leave(() => (got = want(this.get(), m)), () => (got === 'gathering' ? `He needs ${short_} for ${nameOf(m)}. Tap as each haul comes in to lend a hand.` : `${p.blows} ${m.what === 'supper' ? 'stirs' : 'blows'}, and then straight back to the fight.`));
  }
  /** Somebody has changed everything at once. */
  reset() { this.trades.open(null); this.had = looksOf(this.get()); this.open(null); this.work(); this.arrange(); this.draw(); }
  /** The page of one job, from anywhere. */
  trade(job: WorkId, part?: Part, weapon?: Grip, show?: string) {
    if (this.tab !== 'jobs' || this.seeker.on) { this.eyes = []; this.reveal('jobs', () => this.trades.open(job, part, weapon, show)); return; }
    this.eyes = [this.press]; this.slid = $('sheet').querySelector('.body')?.scrollTop ?? 0; this.plunge('dive', this.press, () => { this.trades.open(job, part, weapon); this.draw(); });
  }

  /** What the phone keeps back at each edge for its clock, camera and so on. */
  private kept() { const c = getComputedStyle($('safe')), n = (v: string) => parseFloat(v) || 0; return { top: n(c.top), right: n(c.right), bottom: n(c.bottom), left: n(c.left) }; }

  /** What this screen tells the game about itself, to be read off a phone that cannot be tested here. Opened by holding the portrait, or with #screen in the address. */
  report() {
    const k = this.kept(), alone = matchMedia('(display-mode: standalone)').matches || !!(navigator as { standalone?: boolean }).standalone;
    const rows = [['Page', `${innerWidth} x ${innerHeight}`], ['Screen', `${screen.width} x ${screen.height}`], ['Window', `${outerWidth} x ${outerHeight}`], ['Pixels to a point', `${+devicePixelRatio.toFixed(3)}`], ['Zoom', `${+(visualViewport?.scale ?? 1).toFixed(3)}`], ['Kept back, top', k.top], ['Kept back, right', k.right], ['Kept back, bottom', k.bottom], ['Kept back, left', k.left], ['Opened from', alone ? 'Home screen' : 'Browser'], ['Layout', this.layout]];
    const e = make<HTMLButtonElement>(`<button id="report"><b>This screen</b>${rows.map(([a, b]) => `<span>${a}<i>${b}</i></span>`).join('')}<small>Tap to close</small></button>`);
    document.getElementById('report')?.remove(); e.onclick = () => e.remove(); $('game').append(e);
  }

  /** Called on every resize. Folding the phone moves the furniture and touches nothing in the fight. */
  arrange() {
    const l = layoutFor(innerWidth, innerHeight, this.kept().right), before = this.wide; this.layout = l; $('game').dataset.layout = l;
    if (this.wide && !this.tab) { this.lent = true; this.open('goblin'); }
    else if (before && !this.wide && this.lent) this.open(null);
    if (this.tab) this.back($('sheet')); this.fitBoss(); this.onArrange();
  }

  /** The boss's name is made to fit its button, whatever the phone leaves for it. */
  private fitBoss() { const b = $('bossName'), room = b.parentElement!.clientWidth; b.style.fontSize = ''; if (room && b.scrollWidth > room) b.style.fontSize = `${Math.floor((parseFloat(getComputedStyle(b).fontSize) * room) / b.scrollWidth)}px`; }

  hint(text: string, seconds = 6) { $('hint').textContent = text; $('hint').style.opacity = text ? '1' : '0'; this.hintUntil = performance.now() + seconds * 1000; }

  /** Said when whatever is being said has finished. */
  private queue(text: string, seconds: number) { if (performance.now() > this.hintUntil) this.hint(text, seconds); else this.waiting = [...this.waiting.slice(-2), [text, seconds]]; }
  private waiting: [string, number][] = [];

  /** What the player asks for goes behind something first, and is there when that has gone. */
  turn(t: Tab | null) {
    if (t === this.tab) return;
    // where the panel has a page of its own, only that page is crossed; anywhere else, the whole screen
    sweep($(this.wide ? 'curtain' : 'boards'), () => this.open(t), [0.19, 0.34], 3);
  }
  /** What a tab is to open at, if not at its top. */
  private aim: (() => void) | null = null;
  /** Opens a tab at something in it, whatever is open now. */
  private reveal(t: Tab, at: () => void) { this.aim = at; if (t === this.tab) sweep($(this.wide ? 'curtain' : 'boards'), () => this.open(t), [0.19, 0.34], 3); else this.turn(t); }
  /** The one search, over whichever menu he is in, and back to that menu from it. */
  private seeker = new Seeker({ get: () => this.get(), to: (at) => this.lead(at), back: () => { this.plunge('rise', this.eyes.pop() ?? this.press, () => { this.seeker.on = false; this.draw(); const b = $('sheet').querySelector(':is(.body, .leafs, .k-leafs)'); if (b) b.scrollTop = this.slid; }); } });
  private search() { this.eyes = [this.press]; this.slid = $('sheet').querySelector(':is(.body, .leafs, .k-leafs)')?.scrollTop ?? 0; this.plunge('dive', this.press, () => { this.seeker.on = true; this.draw(); }); this.seeker.ready(); }
  /** To the page of something he has found by searching. */
  private lead(to: To) {
    switch (to.at) {
      case 'skill': return this.reveal('goblin', () => this.cabinet.lead(to.id));
      case 'passive': return this.reveal('goblin', () => this.cabinet.folder(to.limb));
      case 'thing': return this.reveal('sack', () => this.sack.show(to.id));
      case 'find': return this.trade(SPOTS[FINDS[to.id].from].job, 'kept', undefined, to.id);
      case 'keep': return this.trade(SPOTS[to.spot].job, 'kept', undefined, to.id);
      case 'keepsake': return this.trade('tinker', 'kept', undefined, to.id);
      case 'supper': return this.trade('cook', 'where', undefined, to.id);
      case 'upgrade': return this.trade('tinker', 'where', ALTERS[to.id].grip, to.id);
      case 'spot': return this.trade(SPOTS[to.id].job, 'where', undefined, to.id);
      default: return this.reveal('places', () => { this.foes = to.at === 'foe'; this.lit = to.at === 'city' ? 'city' : to.id; });
    }
  }
  /** What Places is to open at. */
  private lit: string | null = null;
  /** How deep the page on the sheet is. */
  private get level() { return this.seeker.on ? 2 : this.tab === 'jobs' ? this.trades.level : 1; }
  get showing() { return this.tab; }
  open(t: Tab | null) {
    if (t === null && this.wide) t = this.tab ?? 'goblin';
    const fresh = t !== this.tab, s = this.get();
    const aim = this.aim; this.aim = null; this.seeker.on = false; if (fresh) this.foes = false; if (fresh && t === 'sack') { this.sack.reset(s.freshThings); s.freshThings = []; }
    if (t !== 'jobs' || (fresh && this.tab === 'jobs')) this.trades.open(null); this.tab = t; aim?.();
    if (t) this.seen.delete(t);
    for (const b of $('tabs').querySelectorAll<HTMLElement>('[aria-controls]')) {
      const on = b.dataset.tab === t;
      b.setAttribute('aria-expanded', String(on)); b.dataset.fill = on ? 'var(--green)' : b.dataset.rest; if (on) b.dataset.key = 'var(--bone)'; else delete b.dataset.key;
      cut(b);
    }
    $('sheet').hidden = !t; $('game').classList.toggle('open', !!t);
    this.draw(fresh || !!aim);
    if (fresh) this.onArrange();
  }

  events(ev: Event[]) {
    const s = this.get(); if (ev.some((e) => e.t === 'kill' || e.t === 'haul')) this.tell(s);
    for (const e of ev) switch (e.t) {
      case 'level':
        if (e.unlocked.length) {
          this.hint(`Level ${e.level}. New: ${e.unlocked.join(' and ')}.${e.put.length ? ` He had an empty slot, so ${e.put.length < e.unlocked.length ? `${e.put.join(' and ')} went` : e.put.length > 1 ? 'they went' : 'it went'} in.` : ''}`, 6);
          this.seen.add('goblin');
        }
        if (e.level === JOBS_LEVEL) { this.queue('There is other work going. See Jobs.', 7); this.seen.add('jobs'); }
        this.draw(); break;
      case 'job': slam($('boards'), () => { this.onJob(); this.work(); this.draw(); }); if (!ev.some((x) => x.t === 'made')) this.hint('Nothing left to do here. Back to the usual.', 5); break;
      case 'made': { const m = e.make; this.hint(m.what === 'mend' ? mendedSay(m.id) : `${nameOf(m)}. ${(m.what === 'supper' ? SUPPERS[m.id] : ALTERS[m.id]).text}`, 9); this.draw(); break; }
      case 'rare': this.queue(`${FINDS[e.id].name}. “${FINDS[e.id].quip}”`, 5); if (this.tab) this.draw(); break;
      case 'kept': this.queue(`${KEEPS[e.id].name}, for the collection. “${KEEPS[e.id].quip}”${e.last ? ` That is all of ${SPOTS[e.from].name}.` : ''}`, 6); if (this.tab) this.draw(); break;
      case 'jobMark': { const n = spare(s, e.job); if (n > 0 && treeOpen(s, e.job)) { this.queue(e.mark === TRICKS_AT ? `He is getting good at this. There are tricks to learn, under Jobs, ${JOBS[e.job].name}.` : `${JOBS[e.job].name} has taught him something. ${n === 1 ? 'A mark' : `${n} marks`} to spend, under Jobs.`, 7); this.seen.add('jobs'); } this.draw(); break; }
      case 'haul': if (this.tab === 'jobs' || (this.tab === 'sack' && e.job !== 'forage')) this.draw(); break;
      case 'bossReady': { const learnt = newTricks(s, placeOf(s).boss); this.hint(`${FOES[placeOf(s).boss].name} blocks the way. Fight it when you are ready.`, 8); for (const t of learnt) this.queue(`${t.name}. ${t.hint}`, 7); break; }
      case 'down': this.hint(e.boss ? this.advice() : DOWN_NOTES[Math.floor(Math.random() * DOWN_NOTES.length)], e.boss ? 12 : 4); if (!e.boss && this.tab === 'places') this.draw(); break;
      case 'deeper': { const note = DEPTH_NOTES[s.place][e.depth]; if (note) this.queue(note, 5); if (this.tab === 'places') this.draw(); break; }
      case 'landed': this.queue(`He can start from depth ${e.depth} here whenever he likes.`, 5); if (e.opens) { this.due = e.opens; this.queue(`${REGIONS.find((r) => r.id === e.opens)!.name} is open. See Places.`, 8); this.seen.add('places'); } break;
      case 'mark': if (e.mark === TWIST_AT) { this.queue(`${SKILLS[e.id].name} has had some practice. Pick a twist for it.`, 7); } if (this.tab === 'goblin') this.draw(); break;
      case 'thing': { const k = ITEMS[e.id]; this.queue(`Found: ${k.name}. ${s.broken?.includes(k.id) ? 'It is broken. Mend it under Jobs, at the bench.' : `${k.gives}: ${k.says}`}`, 7); this.draw(); break; }
      case 'notes': this.queue(`${e.amount} study notes. They improve his skill slots, under Goblin.`, 5); break;
      case 'form': this.queue(`He can turn into ${FORMS[e.id].name === 'Hobgoblin' ? 'a hobgoblin' : 'a Fomorelin'} now. ${FORMS[e.id].fills} See His form, under Goblin.`, 7); this.draw(); break;
      case 'learn': { const k = SKILLS[e.id]; this.queue(`New skill: ${k.name}. “${k.said}”${e.put ? ' It went into his empty slot.' : ''}`, 7); this.seen.add('goblin'); this.draw(); break; }
    }
  }

  private asked: string | undefined;
  /** Somebody in the city is waiting to hear that he has done what they asked. Said once. */
  private tell(s: State) { const id = toTell(s), key = id && `${id}${s.errands?.[id]?.step}`; if (key && key !== this.asked) { this.queue(errandLines(s).find((l) => l.includes('done'))! + ' See Places.', 7); this.seen.add('places'); } this.asked = key; }

  /** Title cards, in a look that has them. */
  arrive(id: RegionId) { const r = REGIONS.find((x) => x.id === id)!; overture($('view'), r.name, 'A new place', r.quip); }
  meet() { const s = this.get(), r = placeOf(s); overture($('view'), FOES[r.boss].name, `${r.name}, depth ${s.mile}`, NOTES[r.boss][0], true, 2.3); }

  /** After a lost boss fight, name the thing that was missing. */
  private advice() {
    const s = this.get(), foe = FOES[placeOf(s).boss], mine = s.party[0].slots.filter((x, i) => x && slotOpen(s, i)).map((x) => x!.skill);
    const gap = missing(s, foe.id), grip = gap && needs(pageOf(gap.skill)!.id);
    if (gap) return `${gap.kind === 'channel' ? 'Its violet cast drains you' : 'Its red cast is the killer'}. ${SKILLS[gap.skill].name} ${gap.kind === 'channel' ? 'breaks' : 'blocks'} it${grip && !heldFor(s, gap.skill) ? `, with ${GRIPS[grip].needs}` : ''}.`;
    if (foe.hoard) return 'Its coins turn blows until it staggers. Block the red cast, and save your big hits for then: set them to While the foe staggers.';
    if (foe.regrow && !mine.includes('kindle')) return `It grows back unless it burns. Take a ${SKILLS.kindle.name}.`;
    if (foe.regrow && mine.includes('gale') && twist(s, 'gale') !== 0) return `${SKILLS.gale.name} puts the fire out, and then it grows back. Keep it burning.`;
    if (!mine.includes('snack')) return `So close. A stronger skill slot would help, or a ${SKILLS.snack.name}.`;
    if (openTo(s).length > 1) return 'Not yet. Go somewhere else for a while to get stronger: see Places.';
    return 'So close. Tap a counter yourself for a longer stagger, or change what he carries.';
  }

  /** Him, for the picture at the head of a page. */
  private him(pose: Pose) { const c = make<HTMLCanvasElement>('<canvas class="pose px" aria-hidden="true"></canvas>'); this.paste(c, pose); return c; }
  private had: Record<GearId, number>;
  /** His gear has changed how he looks: new pictures of him everywhere, and a word about it if it is something earned. */
  dressed(face: HTMLElement) {
    const now = looksOf(this.get()), won = (Object.keys(GEAR) as GearId[]).filter((id) => now[id] > this.had[id]); this.had = now;
    $('face').querySelector('canvas')?.replaceWith(face); this.cuts.clear(); this.walls.clear(); this.paid = false;
    document.querySelectorAll<HTMLCanvasElement>('canvas.pose').forEach((c) => this.paste(c, c.dataset.pose as Pose)); if (this.tab) this.arrange(); else this.pay();
    if (won.length) this.queue(won.length > 1 ? 'He has smartened himself up. It is only for show.' : LOOK_NOTES[won[0]][now[won[0]] - 1], 5);
  }
  private cuts = new Map<string, HTMLCanvasElement>();
  /** Him as he stands now, with whatever he is holding. Each picture is drawn the first time it is wanted. */
  private paste(c: HTMLCanvasElement, pose: Pose) {
    const hand = this.get().kit.hand, key = hand + pose; let src = this.cuts.get(key); if (!src) this.cuts.set(key, src = this.cut(hand, pose));
    c.width = src.width; c.height = src.height; c.style.aspectRatio = `${src.width} / ${src.height}`; c.getContext('2d')!.drawImage(src, 0, 0); c.dataset.pose = pose; c.style.setProperty('--taller', src.dataset.taller ?? '1');
  }

  away(a: Away) {
    const d = $<HTMLDialogElement>('away'), h = Math.floor(a.seconds / 3600), m = Math.floor((a.seconds % 3600) / 60);
    const s = this.get(), job = jobOf(s), was = job === 'fight' ? JOBS.fight.doing : SPOTS[spotOf(s, job)].doing;
    const time = [h && `${h} hour${h > 1 ? 's' : ''}`, m && `${m} minute${m > 1 ? 's' : ''}`].filter(Boolean).join(' and ');
    const all = ([['Foes beaten', a.kills], ['Depths gained', a.depths], ['Levels gained', a.levels], ['Grub', a.grub], ['Scrap', a.scrap], ['Suppers and upgrades', a.made], ['Study notes', a.notes]] as [string, number][]).filter(([, v]) => v > 0).map(([k, v]) => [k, short(v)]), found = [...a.found.map((k) => [ITEMS[k].name, '1']), ...[...new Set(a.rare)].map((k) => [FINDS[k].name, `${a.rare.filter((x) => x === k).length}`]), ...a.kept.map((k) => [KEEPS[k].name, '1'])];
    const list = (l: string[][]) => make(`<ul class="tally">${l.map(([k, v]) => `<li class="bk-card"><b>${k}</b><span>${v}</span></li>`).join('')}</ul>`), body = make('<div class="body bk lv1"></div>');
    body.append(front('Still alive', 'You were gone. I kept a tab.', this.him('lamp')), make(`<p class="sum">${a.gold ? `<b>+${short(a.gold)}</b> gold in` : `<b>${was}</b> for`} ${time || 'no time at all'}</p>`)); if (all.length) body.append(list(all)); if (found.length) body.append(group('What he found'), list(found)); if (a.learnt.length) body.append(group('What he learnt'), list(a.learnt.map((k) => [k, 'New'])));
    const tip = advise(s); if (tip) body.append(group('What next'), make(`<p class="bk-note">${tip.say}: <b>${tip.name}</b>.</p>`));
    const end = make('<div class="bk-acts end"></div>'); end.append(act('gold', 'Back to business', () => slam(d.querySelector('[data-boards]')!, () => d.close()))); body.append(end);
    d.className = 'panel'; d.replaceChildren(body, make('<div data-boards aria-hidden="true"></div>'));
    d.setAttribute('aria-label', 'While you were away'); d.dataset.layout = this.layout;
    d.tabIndex = -1; if (!d.open) d.showModal();
    d.focus();
    cutAll(d); unroll(d);
    this.draw();
  }

  /** The wall behind a panel and the light behind him, which depend on the room there is. */
  private back(host: HTMLElement) {
    const DOT = look.dot, w = Math.ceil(host.clientWidth / DOT), h = Math.ceil(host.clientHeight / DOT); if (!w) return;
    const src = this.cuts.get(this.get().kit.hand + 'swing') ?? this.cut(this.get().kit.hand, 'swing'); this.cuts.set(this.get().kit.hand + 'swing', src);
    const him = new Sheet(src.width, src.height), d = src.getContext('2d')?.getImageData(0, 0, src.width, src.height); if (d) him.d.set(new Uint32Array(d.data.buffer)); this.pay();
    const id = `${w}|${h}`; let s = this.walls.get(id); if (!s) { if (this.walls.size > 5) this.walls.clear(); this.walls.set(id, s = look.ground(w, h, 0, him)); }
    let c = host.querySelector<HTMLCanvasElement>(':scope > canvas.wall'); if (!c) { c = document.createElement('canvas'); c.className = 'wall'; host.prepend(c); } place(c, s, 0); c.style.top = '0';
  }
  /** Everything again, after a change of look. */
  repaint() { this.walls.clear(); cutAll($('game')); $('game').querySelectorAll<HTMLElement>('.slab').forEach(cut); chips($('game')); this.arrange(); }
  /** His face for the finisher's call, ready before it is wanted. */
  pay() { if (this.paid) return; this.paid = true; const src = this.cut(this.get().kit.hand, 'swing'), c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d')!.drawImage(src, 0, 0); const m = new Sheet(c.width, c.height); m.d.set(new Uint32Array(c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.buffer)); setMug(m); }
  private paid = false;
  private walls = new Map<string, Sheet>();
  private act(ok: boolean) { if (ok) this.save(); this.draw(); }

  /** Rebuild the open sheet. Called on changes only, never per frame. */
  private draw(fresh = false) {
    const s = this.get(), sheet = $('sheet'), top = fresh ? 0 : sheet.querySelector('.body')?.scrollTop ?? 0;
    $('game').classList.toggle('sacked', this.tab === 'sack' && !this.seeker.on); $('game').classList.toggle('goblin', this.tab === 'goblin' && !this.seeker.on); if (!this.tab) { sheet.replaceChildren(); return; }
    const deep = this.level; sheet.classList.remove('lv1', 'lv2', 'bk-page'); sheet.classList.add(`lv${deep}`); if (deep > 1) sheet.classList.add('bk-page');
    if (this.seeker.on) { if (!sheet.querySelector(':scope > .seek')) { sheet.replaceChildren(...this.seeker.page(TABS[this.tab])); cutAll(sheet); chips(sheet); } return; }
    if (deep > 1) { const width = sheet.querySelector('.body')?.clientWidth; sheet.replaceChildren(...this.trades.page(s)); if (width === undefined) sheet.replaceChildren(...this.trades.page(s)); cutAll(sheet); chips(sheet); this.trades.after(); sheet.querySelector('.body')!.scrollTop = top; if (fresh) unroll(sheet); return; }
    if (this.tab === 'goblin' || this.tab === 'sack') {
      const e = this.tab === 'goblin' ? this.room : this.sack.root; if (e.parentElement !== sheet) sheet.replaceChildren(e); if (!sheet.querySelector(':scope > .wall')) this.back(sheet);
      if (e === this.room) { this.cabinet.open = true; this.cabinet.draw(); if (fresh) unroll(this.room); } else this.sack.draw(fresh ? 'open' : undefined); return;
    }
    const body = make('<div class="body"></div>'), places = this.tab === 'places', back = this.wide ? undefined : { to: 'Fight', level: 0, go: () => this.turn(null) };
    const part = (foes: boolean, name: string) => ({ name, on: this.foes === foes, go: () => { this.foes = foes; this.draw(); sheet.querySelector('.body')!.scrollTop = 0; } });
    sheet.replaceChildren(strip({ level: 1, back, ...(places ? { parts: { label: 'Places', list: [part(false, 'Roads'), part(true, 'Foes')] } } : { title: 'Jobs', count: s.level < JOBS_LEVEL ? [] : stock(s, 'grub', 'scrap') }), seek: () => this.search() }), body);
    if (places) { const [n, of] = foesMet(s); body.append(front('Places', this.foes ? `He has beaten ${n} of the ${of} there are. Some of them teach him something.` : 'Everywhere has a back door.', this.him('lamp'))); if (this.foes) this.trades.foes(body, s); else this.drawPlaces(body, s); }
    else { body.append(front('Jobs', s.level < JOBS_LEVEL ? `Too busy being bitten. Ask at level ${JOBS_LEVEL}.` : 'One at a time. I have two hands.', this.him('swing'))); this.drawJobs(body, s); }
    this.back(sheet); cutAll(sheet); chips(sheet); body.scrollTop = top; if (fresh) unroll(sheet);
    if (this.lit) { const e = body.querySelector<HTMLElement>(`[data-for="${this.lit}"]`); this.lit = null; if (e) { body.scrollTop += e.getBoundingClientRect().top - body.getBoundingClientRect().top - 40; e.classList.add('bk-landed'); } }
  }
  /** Places is open at its second part, what he has fought, and not at its first, where he can go. */
  private foes = false;

  private practice(id: SkillId) { const n = this.get().used?.[id] ?? 0, next = MARKS.find((m) => n < m); return next ? `Used ${short(n)} of ${short(next)} times` : `Used ${short(n)} times`; }
  /** Beside a skill in use: when he uses it, how practised he is, and which of its two twists it has. */
  private inUse(page: string): HTMLElement[] {
    const s = this.get(), id = PAGE[page].skill, i = s.party[0].slots.findIndex((x) => x?.skill === id); if (i < 0) return [];
    const k = SKILLS[id], x = s.party[0].slots[i]!, n = marks(s, id), on = twist(s, id), out: HTMLElement[] = [], did = (ok: boolean) => { if (ok) this.save(); this.cabinet.draw(); };
    const when = make(`<label class="when"><span>When he uses it</span><select id="rule${i}"></select></label>`), sel = when.querySelector('select')!; for (const r of k.rules) sel.add(new Option(RULES[r], r, false, r === x.rule)); sel.onchange = () => did(setRule(s, i, sel.value as Rule)); out.push(when);
    out.push(make(`<div class="practice">${tally(n)}<span><b id="uses">${this.practice(id)}</b>${!TWISTS[id] ? '' : n < TWIST_AT ? `<small>The ${['first', 'second', 'third'][TWIST_AT - 1]} mark brings a twist.</small>` : on === undefined ? '<small>Pick a twist. Changing it is free.</small>' : ''}</span></div>`)); this.watched = id;
    if (n >= TWIST_AT && TWISTS[id]) { const two = make('<div class="cards twin" role="group" aria-label="Twist"></div>'); TWISTS[id]!.forEach((t, j) => { const b = make<HTMLButtonElement>(`<button class="bk-card card his${on === j ? ' on' : ''}" aria-pressed="${on === j}"><span><b>${t.name}</b><small>${t.text}</small>${on === j ? '<small class="bk-state">In use</small>' : ''}</span></button>`); b.onclick = () => did(setTwist(s, id, j as 0 | 1)); two.append(b); }); out.push(two); }
    return out;
  }
  private watched: SkillId | null = null;

  /** Hide what belongs to fighting while he does something else. */
  private work() { $('game').classList.toggle('working', jobOf(this.get()) !== 'fight'); this.onArrange(); }
  private stockOf(s: State, j: WorkId) { return j === 'forage' ? `${short(s.grub ?? 0)} grub` : `${short(s.scrap ?? 0)} scrap`; }
  private drawJobs(body: HTMLElement, s: State) {
    (Object.keys(JOBS) as JobId[]).forEach((id, i) => {
      const j = JOBS[id], on = jobOf(s) === id, can = s.level >= JOBS_LEVEL || id === 'fight', left = id === 'fight' || !can || !treeOpen(s, id) ? 0 : spare(s, id);
      const now = id === 'fight' ? (s.bossReady && !on ? `${FOES[placeOf(s).boss].name} is waiting` : whereOf(s)) : can ? standing(s, id) : '';
      const e = make(`<div class="slab item job" style="--n:${i}" data-cut="${'abcab'[i]}" data-wedge="112" data-alt="var(--soot2)" data-x="${can ? '#f1e6cc' : '#6d6350'}"><span class="ico">${thing(id)}</span><div><b>${j.name}${id === 'fight' ? '' : tally(jobMarks(s, id))}${on ? '<em>Now</em>' : ''}</b><span class="stat">${now || j.text}</span></div>
        <button class="price word lv2${can ? '' : ' no'}" aria-label="${can ? (id === 'fight' && on ? 'Fighting now' : `Go to ${j.name}`) : `${j.name} opens at level ${JOBS_LEVEL}`}" ${can && !(id === 'fight' && on) ? '' : 'disabled'}>${can ? `${id === 'fight' && on ? 'Here' : 'Go'}${left > 0 ? `<small>${left === 1 ? '1 mark' : `${left} marks`}</small>` : ''}` : `Level ${JOBS_LEVEL}`}</button></div>`);
      const go = () => { if (id !== 'fight') this.trade(id); else if (!on) this.leave(() => setJob(s, 'fight'), () => ''); else if (!this.wide) this.turn(null); }; e.querySelector<HTMLButtonElement>('.price')!.onclick = (ev) => { ev.stopPropagation(); go(); }; if (can) e.onclick = go;
      body.append(e);
    });
  }

  /** Where he can go: the city, and everywhere he can fight. */
  private drawPlaces(body: HTMLElement, s: State) {
    const city = make(`<section class="bk-card card road city" data-for="city"><div><b>Gloomreach</b><i>A city, mostly the right way up</i><span>People to talk to, and things to buy with gold. He has ${short(s.gold)}.</span>${errandLines(s).map((l) => `<span class="errand">${l}</span>`).join('')}</div></section>`), go = flag('Go', () => slam($('boards'), () => { this.open(null); this.onPlaces(); }), { off: s.bossRun, label: 'Go to Gloomreach' });
    city.append(go); body.append(city, group('The Deeps')); this.dives.draw(body, s);
  }

  private had2 = ['', false] as [string, boolean];
  /** Whether he has points to spend and has not said what on. Asked every frame, so it is only worked out when it could have changed. */
  private unspent(s: State) { const k = `${s.level}|${s.cards?.length}|${s.wanted}`; if (this.had2[0] !== k) this.had2 = [k, !s.wanted && points(shelfOf(s)) > 0]; return this.had2[1]; }
  private foeMax = 1;
  /** A new place, to be announced once the boss has been seen to fall and its receipt is out of the way. */
  private due: RegionId | null = null;
  /** Per-frame readouts: text and widths only. */
  /** owed: damage and healing the rules have settled but the eye has not seen land yet. */
  frame(owed = { foe: 0, hero: 0, dying: false, bill: false }) {
    const s = this.get(), f = s.party[0], e = s.enemy, full = maxHp(s), life = Math.max(0, f.hp - owed.hero), on = sealsOn(s);
    const w = (id: string, k: number) => { $(id).style.width = `${Math.max(0, Math.min(1, k)) * 100}%`; };
    const txt = (id: string, v: string) => { const n = $(id); if (n.textContent !== v) n.textContent = v; }, title = (id: string, v: string) => { const n = $(id); if (n.textContent !== v) n.innerHTML = lockup(v); };
    // in fortieths, so the slats are redrawn when a splinter flies and not sixty times a second
    const share = String(Math.max(0, Math.min(1, Math.ceil((life / full) * 40) / 40))), hp = $('hp');
    if (hp.dataset.frac !== share) { hp.dataset.frac = share; cut(hp); }
    txt('hpNow', short(Math.max(0, Math.ceil(life)))); txt('hpMax', `/ ${short(full)}`); w('xp', s.xp / xpFor(s.level)); txt('level', `${s.level}`); txt('gold', short(s.gold)); txt('mile', jobOf(s) === 'fight' ? whereOf(s, !this.wide) : SPOTS[spotOf(s, jobOf(s) as WorkId)].name);
    const pips = `${s.place}:${s.mile}:${s.kills}:${s.bossReady}:${diveOf(s).stay}:${winsFor(s)}`;
    if ($('pips').dataset.k !== pips) {
      $('pips').dataset.k = pips;
      // always five to a depth, however many wins each stands for. While he stays there are none.
      const each = winsFor(s) / 5;
      $('pips').replaceChildren(...Array.from({ length: diveOf(s).stay ? 0 : 5 + +blocked(s) }, (_, i) => make(`<i class="${i === 5 ? `boss${s.bossReady ? ' on' : ''}` : s.bossReady || i < Math.floor(s.kills / each) ? 'on' : ''}"></i>`)));
    }
    $('boss').hidden = !s.bossReady || jobOf(s) !== 'fight' || s.bossRun || s.mode === 'down' || (!!this.tab && !this.wide);
    if (s.bossReady) { const name = FOES[placeOf(s).boss].name; title('bossName', `Fight ${name.replace('The ', 'the ')}`); tellBoss($('boss'), bigMoves(s, placeOf(s).boss), newTricks(s, placeOf(s).boss)); }
    // one ribbon, in one place, and only ever one thing on it
    const next = s.mode === 'down' || (!!this.tab && !this.wide) ? null : advise(s), ribbon = $('next'), tag = next ? `${next.say}|${next.name}` : '';
    if (ribbon.dataset.k !== tag) { ribbon.dataset.k = tag; ribbon.hidden = !next; if (next) { ribbon.innerHTML = `${'to' in next ? (next.item ? piece(next.item) : disc(next.to === 'slots' ? 'sharpen' : next.to === 'form' ? 'hob' : 'goblin', 'on')) : !next.make ? disc(next.skill ?? (next.push ? 'fight' : 'boss'), 'on') : next.make.what === 'supper' ? find(SUPPERS[next.make.id].needs[0]) : next.make.what === 'mend' ? piece(next.make.id) : find(ALTERS[next.make.id].find)}<span><small>${next.say}</small><b>${next.name}</b></span>`; chips(ribbon); cut(ribbon); } $('game').classList.toggle('next', !!next); this.onArrange(); }
    const ready = !$('boss').hidden; if ($('game').classList.contains('ready') !== ready) { $('game').classList.toggle('ready', ready); this.fitBoss(); this.onArrange(); }

    if (this.due && !owed.dying && !owed.bill && (s.mode !== 'walk' || s.timer < 2.7)) { this.arrive(this.due); this.due = null; }
    // the last foe keeps its name until it has been seen to fall
    $('foe').hidden = !e && !owed.dying; if (owed.dying) w('foeHp', owed.foe / this.foeMax); else if (e) this.foeMax = e.maxHp;
    if (e && !owed.dying) {
      const spec = FOES[e.id], c = e.cast ? spec.casts[e.cast.i] : null;
      title('foeName', spec.name); w('foeHp', (Math.max(0, e.hp) + owed.foe) / e.maxHp); const trick = noteOf(s.party[0], e) ?? spec.trick?.[+(spec.hoard ? e.stagger > 0 : e.burn > 0)]; txt('foeNote', trick ?? (e.trait ? TRAITS[e.trait].text : NOTES[e.id][s.beaten?.[e.id] ? 1 : 0])); $('foeNote').classList.toggle('trick', !!trick);
      $('foe').classList.toggle('long', spec.name.length > 13); tellFoe($('foe'), s, on);
      if (c) {
        const heavy = c.kind === 'heavy', bar = $('castbar'), fill = heavy ? 'var(--red)' : 'var(--violet)', skill = f.slots.find((x, i) => x && stops(s, x.skill, c.kind) && slotOpen(s, i) && heldFor(s, x.skill))?.skill;
        title('castName', c.name); bar.classList.toggle('long', c.name.length > 9); w('castFill', e.cast!.left / c.time);
        txt('castTip', skill ? `${!heavy ? 'Break' : skill === 'hole' ? 'Dodge' : 'Block'} it with ${SKILLS[skill].name}` : (c.trick && TRICKS[c.trick].warn) ?? (heavy ? 'This will hurt' : 'It is feeding on you'));
        if (bar.dataset.fill !== fill || bar.hidden) { bar.dataset.fill = fill; bar.hidden = false; cut(bar); }
      }
    }
    const job = jobOf(s);
    if (job !== 'fight') {
      const spot = SPOTS[spotOf(s, job)], bar = $('castbar'), k = 1 - (s.work ?? 0) / paceOf(s, job), m = s.making, now = ripe(s), fill = now || s.helped ? 'var(--green)' : 'var(--bone)', short_ = s.goal && !m ? lacks(s, s.goal) : '';
      title('castName', s.under ? 'Under the roof' : now ? 'Tap!' : s.helped ? 'Nicely' : spot.doing); w('castFill', k); bar.classList.toggle('now', now || !!s.helped);
      txt('castTip', s.under ? `Out in ${Math.ceil(s.under)}` : job === 'tinker' || job === 'cook' ? (m ? `${nameOf(m)}, ${Math.floor(m.done)} of ${m.paid.blows}` : '') : s.goal ? (short_ ? `${short_} to go` : 'That is everything') : `${findsOf(s, spot.find!) ? `${findsOf(s, spot.find!)} ${FINDS[spot.find!].name}, next` : FINDS[spot.find!].name} in ${nextFind(s, spot.id)}. ${this.stockOf(s, job)}`);
      if (bar.dataset.fill !== fill || bar.hidden) { bar.dataset.fill = fill; bar.hidden = false; cut(bar); }
    } else if (!e?.cast) $('castbar').hidden = true;
    txt('stock', job === 'fight' && s.grub ? `${short(s.grub)} grub` : '');

    const form = formOf(s), casting = e?.cast ? FOES[e.id].casts[e.cast.i] : null;
    this.discs.forEach((d, i) => {
      const lost = !!i && !form && s.mode === 'fight' && gone(f, i - 1), x = i && !form && !lost ? f.slots[i - 1] : null, m: MoveId | undefined = i && form ? FORM_RULES[form].moves[i - 1] : undefined, id = i ? m ?? x?.skill : s.form ?? undefined;
      const hide = i ? !!form && !m : !s.form; if (d.root.hidden !== hide) d.root.hidden = hide; if (hide) return;
      const key = id ?? (lost ? 'lost' : 'empty');
      if (d.key !== key) {
        d.key = key; d.root.innerHTML = (id ? burst() : '') + disc(id ?? null); d.root.querySelector('.disc')!.append(d.num); chips(d.root);
        d.root.setAttribute('aria-label', lost ? 'Taken. Stagger the boss to get it back.' : !id ? 'Empty slot' : !i ? `Turn into the ${FORMS[s.form!].name}` : `Use ${m ? MOVES[m].name : SKILLS[id as SkillId].name} next`);
      }
      if (!i) { const k = `${Math.round((form ? f.turned! / FORM_RULES[form].time : (f.fury ?? 0) / 100) * 50) * 2}%`; if (d.root.dataset.k !== k) { d.root.dataset.k = k; d.root.style.setProperty('--k', k); } }
      const left = !i || !id ? 0 : m ? f.rested?.[m] ?? 0 : f.cds[id as SkillId] ?? 0, idle = !!x && !heldFor(s, x.skill), open = left <= 0.05 && !idle, full = !i || !id ? 1 : m ? MOVES[m].rest : restOf(s, id as SkillId);
      if (i && id) { const cd = `${Math.round((1 - left / Math.max(0.1, full)) * 17) / 17}`; if (d.root.dataset.cd !== cd) { d.root.dataset.cd = cd; d.root.style.setProperty('--cd', cd); } }
      const n = lost ? '!' : !id ? '+' : !i ? (form ? `${Math.ceil(f.turned!)}` : '') : open || idle ? '' : `${Math.ceil(left)}`; if (d.num.textContent !== n) d.num.textContent = n;
      const c = casting, answer = !!c && !!id && open && !!i && ((!m && stops(s, id as SkillId, c.kind)) || (m === 'belly' && c.kind === 'heavy') || m === 'lift'), full100 = !i && !form && (f.fury ?? 0) >= 100;
      const cls = `skill${i ? '' : ' lamp'}${id ? idle ? ' cool idle' : open ? '' : ' cool' : ' shut'}${f.casting && f.casting.id === id ? ' cast' : ''}${i && id && (f.queued === id || f.told === id) || full100 ? ' queued' : ''}${answer ? ` answer ${c!.kind}` : ''}${x ? tellSkill(s, x.skill, on) : ''}${full100 ? ' full' : !i && form ? ' turned' : ''}`;
      if (d.root.className !== cls) d.root.className = cls;
    });
    const row = $('gifts'), none = !!form; if (row.classList.contains('away') !== none) row.classList.toggle('away', none);
    this.gifts.forEach((d, i) => {
      const spot = SPOTS4[i], id = s.kit[spot], gift = giftIn(s, spot), off = !!id && !!s.broken?.includes(id), key = `${id}|${off}`;
      if (d.key !== key) { d.key = key; d.root.innerHTML = `<canvas class="chip" data-id="${id ? itemIco(id) : ''}" data-state="${id ? 'ready' : 'empty'}"></canvas>`; d.root.append(d.num); chips(d.root); d.root.setAttribute('aria-label', !id ? 'Nothing here' : `${ITEMS[id].name}, ${ITEMS[id].gives}`); }
      const left = gift ? f.rests?.[gift] ?? 0 : 0, n = off ? '!' : left > 0.05 ? `${Math.ceil(left)}` : ''; if (d.num.textContent !== n) d.num.textContent = n;
      const cls = `gift${!id ? ' none' : off ? ' off' : !gift ? ' still' : left > 0.05 ? ' cool' : ' set'}${f.asked === spot ? ' asked' : ''}`; if (d.root.className !== cls) d.root.className = cls;
    });

    const choice = f.slots.some((x, i) => x && slotOpen(s, i) && marks(s, x.skill) >= TWIST_AT && twist(s, x.skill) === undefined);
    for (const b of $('tabs').querySelectorAll<HTMLElement>('[aria-controls]')) b.classList.toggle('dot', b.dataset.tab !== this.tab && (b.dataset.tab === 'sack' ? !!s.freshThings?.length : b.dataset.tab === 'jobs' ? this.seen.has('jobs') : b.dataset.tab === 'places' ? this.seen.has('places') : this.seen.has('goblin') || choice || this.unspent(s)));
    if (this.tab === 'goblin' && this.watched && document.getElementById('uses')) txt('uses', this.practice(this.watched));
    if (this.hintUntil && performance.now() > this.hintUntil) { const n = this.waiting.shift(); if (n) this.hint(...n); else { $('hint').style.opacity = '0'; this.hintUntil = 0; } }
  }
}
