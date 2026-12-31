import {
  CORE, DOWN_NOTES, FOES, GEAR, JOBS, JOBS_LEVEL, type JobId, type WorkId, MARKS, LOOK_NOTES, NOTES, ROOM_NOTES, RULES, SKILLS, SKILL_IDS, SLOT_LEVELS, PERKS, REGIONS, BOSS_EVERY, killsFor, type RegionId, TWISTS, TWIST_AT,
  JUNK, WEAPONS, WEAPON_IDS, type LoadId, type WeaponId,
  bossFor, isBossMile, xpFor, type GearId, type Rule, type SkillId,
  placeName, regionAt,
} from '../sim/data';
import { type Event, type State, type Away, bladePower, clearedOf, placeOf, setPlace, carry, handOf, loadOf, looksOf, ownedOf, sackPower, jobMarks, jobOf, paceOf, setJob, buyGear, challenge, equip, lanternPower, marks, maxHp, restOf, setRule, setTwist, slotOpen, tap, twist, unlocked } from '../sim/engine';
import { ALTERS, FINDS, SPOTS, type Make, SUPPERS } from '../sim/work';
import { alteredOf, findsOf, goTo, help, nextFind, priceOf, ripe, spare, spotOf, want } from '../sim/engine';
import { ITEMS } from '../sim/hoard';
import { Trades, lacks, nameOf, standing } from './trades';
import { type Glyph, find, burst, chips, cut, cutAll, disc, shard, sign, lockup, slam, sweep, tally, thing } from './kit';
import { look, place } from './look';
import { overture } from './card';
import { type Go, type PersonId, aboutOf } from '../sim/people';
import { PLACE, Places, type Spots } from './places';
import type { PlaceId } from '../render/haunts';
import { setMug } from './look/mono';
import { Sheet } from './look/dots';
import { type Layout, layoutFor, roomy } from './layout';
import { KNOTS, ROOTS, TEMPERS, points, trusted } from '../sim/roots';
import { formOf, tapTemper, costOf, winsFor } from '../sim/engine';
import { ROOTS_LEVEL, Shelves } from './shelves';
import { type Word, WORDS, wordy } from './vocab';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
/** Build from markup. Everything passed in is our own text, never a player's. */
function make<T extends HTMLElement = HTMLElement>(html: string) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as T; }
const short = (n: number) => (n < 10000 ? `${Math.floor(n)}` : n < 1e6 ? `${(n / 1000).toFixed(1)}k` : n < 1e9 ? `${(n / 1e6).toFixed(1)}m` : n < 1e12 ? `${(n / 1e9).toFixed(1)}b` : `${(n / 1e12).toFixed(1)}t`);

export type Pose = 'idle' | 'hone' | 'swing' | 'lamp';
type Tab = 'rotation' | 'gear' | 'jobs' | 'places';
/** What the scene can do about people. */
export interface Town { visit(p: PlaceId | null): void; arrange(): void; mug(id: PersonId): HTMLCanvasElement; spots(): Spots }
/** Four doors and never a fifth: who he is, what he has, what he does, where he goes. Anything new is a shelf behind one of them. */
const TABS: Record<Tab, string> = { rotation: 'Goblin', gear: 'Sack', jobs: 'Jobs', places: 'Places' }, SIGNS: Record<Tab, Glyph> = { rotation: 'goblin', gear: 'sack', jobs: 'dig', places: 'places' };

export class Panel {
  private tab: Tab | null = null;
  private slot = 0;
  private discs: { root: HTMLButtonElement; num: HTMLElement; key: string }[] = [];
  private hintUntil = 0;
  private seen = new Set<Tab>();
  private lastPurse = '';
  private layout: Layout = 'tall';
  /** The panel is open only because there was room, not because the player asked. */
  private lent = false;

  constructor(face: HTMLElement, private cut: (hand: WeaponId, pose: Pose) => HTMLCanvasElement, private get: () => State, onBoss: (moved: boolean) => void, private onJob: () => void, private save: () => void, private onArrange: () => void, private town: Town) {
    $('face').append(face); this.had = looksOf(this.get());
    (Object.keys(TABS) as Tab[]).forEach((t, i) => {
      const b = make<HTMLButtonElement>(`<button class="slab" data-tab="${t}" data-cut="n" data-fill="${i === 1 ? 'var(--bone2)' : 'var(--bone)'}" aria-expanded="false" aria-controls="sheet" aria-label="${TABS[t]}"><span>${TABS[t]}</span><canvas class="chip bare tabico" data-bare="1" data-id="${SIGNS[t]}"></canvas></button>`);
      b.dataset.rest = b.dataset.fill;
      b.onclick = () => { this.lent = false; this.turn(this.tab === t && !this.wide ? null : t); };
      $('tabs').append(b);
    });
    let hold = 0; const mug = $('face'), drop = () => clearTimeout(hold); mug.oncontextmenu = (ev) => ev.preventDefault();
    mug.onpointerdown = () => { drop(); hold = window.setTimeout(() => this.report(), 700); }; for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) mug.addEventListener(ev, drop);
    $('bossFace').innerHTML = thing('boss'); chips($('boss'));
    $('boss').onclick = () => { if (get().bossReady && !get().bossRun) slam($('boards'), () => { const moved = !!get().place; if (challenge(get())) { this.open(null); onBoss(moved); this.work(); this.hint(''); this.meet(get().mile); } }); };
    this.shelves = new Shelves({ get, act: (ok) => this.act(ok), redraw: () => this.draw(), say: (x) => this.toast(x), sheet: $('sheet'), go: (w) => { if (w === 'skills') { this.shelves.shelf = 'skills'; if (this.tab === 'rotation') this.draw(); else this.turn('rotation'); } else { const r = this.shelves.root, who = r && ROOTS[r].person; if (w === 'places' && who && !trusted(get(), who) && aboutOf(get()).includes(who)) this.go({ to: 'city', who }); else this.turn(w); } } });
    $('sheet').addEventListener('click', (ev) => { const w = (ev.target as HTMLElement).closest?.<HTMLElement>('.word')?.dataset.word as Word | undefined; if (!w || !WORDS[w]) return; ev.stopPropagation(); this.shelves.word = w; if (this.tab !== 'rotation') this.open('rotation'); else { this.draw(); $('sheet').querySelector('.body')!.scrollTop = 0; } });
    for (let i = 0; i < 6; i++) {
      const root = make<HTMLButtonElement>('<button class="skill"></button>');
      this.discs.push({ root, num: document.createElement('em'), key: '' });
      root.onclick = () => {
        const s = get(), x = s.party[0].slots[i - 1];
        if (i === 5) { if (!s.temper) { this.shelves.shelf = 'temper'; this.turn('rotation'); } else if (!tapTemper(s)) { const T = TEMPERS[s.temper]; this.hint(`${T.name}. ${T.fills}.`, 4); } return; }
        if (i === 0) { const load = this.thing(loadOf(s)); this.hint(`${CORE.name} throws the ${load.name}. ${load.thrown}`, 5); }
        else if (!x) { if (slotOpen(s, i - 1)) { this.slot = i - 1; this.turn('rotation'); } else this.hint(`This slot opens at level ${SLOT_LEVELS[i - 1]}.`, 3); }
        else if (jobOf(s) !== 'fight') return;
        else if (!tap(s, x.skill) && s.mode === 'fight') this.hint(`${SKILLS[x.skill].name} is not ready yet.`, 1.5);
      };
      $('skills').append(root);
    }
    this.places = new Places({
      get, save, visit: (p) => this.visit(p), go: (g) => this.go(g), draw: () => this.draw(), arrange: () => town.arrange(), mug: (id) => town.mug(id), spots: () => town.spots(), hint: (t, n) => this.hint(t, n), later: (t) => { this.queue(t, 6); this.seen.add('places'); },
      show: (on) => { if (on) { this.lent = false; if (this.tab === 'places') this.draw(true); else this.open('places'); } else if (this.wide) this.draw(true); else this.open(null); }, card: (a, b, c) => overture($('view'), a, b, c, false, 3.6),
    });
    // anywhere in the picture will do: he is not to be aimed at
    $('view').addEventListener('pointerdown', (ev) => { if (!(ev.target as HTMLElement).closest('button')) this.lend(); });
    addEventListener('keydown', (ev) => { if (ev.key === ' ' && ev.target === document.body) this.lend(); });
    this.open(null); $('game').classList.toggle('working', jobOf(get()) !== 'fight');
    this.arrange();
    cutAll($('game'));
  }
  /** Only a trial copy has one: what stands at the bottom of Places. */
  foot: HTMLElement | null = null;
  readonly places: Places;
  get haunt() { return this.places?.haunt ?? null; }
  /** Off to see people, or back again. The road waits where he left it. */
  visit(p: PlaceId | null, then?: () => void) {
    slam($('boards'), () => {
      this.places.open(p); this.town.visit(p); $('game').classList.toggle('visiting', !!p); this.hint(''); this.ways();
      if (!p) { this.open(null); this.work(); } else { this.open(null); this.onArrange(); if (this.wide) this.open('places'); overture($('view'), PLACE[p].name, p === 'city' ? 'A city, upside down' : 'Home, more or less', PLACE[p].quip); }
      then?.();
    });
  }
  /** The ways out of a place, where the tabs are otherwise. */
  private ways() {
    const w = $('ways'), h = this.haunt; w.hidden = !h; $('tabs').hidden = !!h; if (!h) { w.replaceChildren(); return; }
    const to = h === 'city' ? 'warren' as const : 'city' as const, a = make<HTMLButtonElement>(`<button class="slab" data-tab="rotation" data-cut="n" data-fill="var(--bone)">Leave</button>`), b = make<HTMLButtonElement>(`<button class="slab" data-tab="gear" data-cut="n" data-fill="var(--bone2)">${to === 'city' ? 'City' : 'Warren'}</button>`);
    a.onclick = () => { if (this.tab && !this.wide) this.places.back(); else this.visit(null); }; b.onclick = () => this.visit(to); w.replaceChildren(a, b); cutAll(w);
  }
  /** Straight there, whatever is in the way. */
  go(g: Go) {
    if (g.to === 'city' || g.to === 'warren') { const who = 'who' in g ? g.who ?? null : null; if (this.haunt === g.to) { if (who && g.to === 'city') this.places.talkTo(who); else this.places.back(); } else this.visit(g.to); return; }
    if (g.to === 'make') { if (this.haunt) this.visit(null, () => this.wish(g.make)); else this.wish(g.make); return; }
    if (g.to === 'roots') { const show = () => { this.lent = false; this.shelves.shelf = 'roots'; this.shelves.word = null; if (this.tab === 'rotation') this.draw(); else this.turn('rotation'); }; if (this.haunt) this.visit(null, show); else show(); return; }
    const s = this.get(), at = g.to === 'job' && g.job !== 'fight' ? g.at : null, work = !!at && (jobOf(s) !== SPOTS[at].job || spotOf(s, SPOTS[at].job) !== at), fight = !at && jobOf(s) !== 'fight';
    const off = () => { if (work) goTo(s, at!); else if (fight) setJob(s, 'fight'); if (work || fight) { this.onJob(); this.save(); } this.work(); this.hint(''); this.open(null); this.draw(); };
    if (this.haunt) this.visit(null, off); else if (work || fight) slam($('boards'), off); else this.open(null);
  }
  private shelves!: Shelves;
  /** Something short, said over the open panel. */
  toast(text: string) { document.getElementById('toast')?.remove(); const e = make(`<p id="toast" role="status">${text}</p>`); $('game').append(e); setTimeout(() => e.remove(), 3600); }
  /** Another save has been put in place of this one. */
  reset() { this.shelves.reset(); this.trades.open(null); this.had = looksOf(this.get()); this.open(null); this.work(); this.arrange(); this.slot = 0; this.pocket = null; this.newly = []; this.waiting = []; this.hint(''); this.discs.forEach((d) => (d.key = '')); this.draw(); }
  private get wide() { return roomy(this.layout); }

  /** A tap at the right moment helps him along. */
  onHelp: (job: WorkId) => void = () => {};
  private lend() { const s = this.get(), job = jobOf(s); if (!this.haunt && job !== 'fight' && help(s)) this.onHelp(job); }
  private trades = new Trades({ get: () => this.get(), act: (ok) => this.act(ok), redraw: (top) => { this.draw(); if (top) $('sheet').querySelector('.body')!.scrollTop = 0; }, go: (id) => this.leave(() => goTo(this.get(), id), () => `${SPOTS[id].quip}`), want: (m) => this.wish(m), sheet: $('sheet') });
  /** Behind the curtain, and off. */
  private leave(f: () => unknown, say: () => string) { slam($('boards'), () => { if (!f()) return; this.onJob(); this.work(); this.save(); this.hint(say(), 6); this.open(null); this.draw(); }); }
  /** Make it if he can, or go and get what is missing. Either way one tap. */
  private wish(m: Make) {
    let got: ReturnType<typeof want> = null; const short_ = lacks(this.get(), m), p = priceOf(this.get(), m);
    this.leave(() => (got = want(this.get(), m)), () => (got === 'gathering' ? `He needs ${short_} for ${nameOf(m)}. Tap as each haul comes in to lend a hand.` : `${p.blows} ${m.what === 'supper' ? 'stirs' : 'blows'}, and then straight back to the fight.`));
  }
  /** The page of one job, from anywhere. */
  trade(job: WorkId) { this.trades.open(job); if (this.tab === 'jobs') { this.draw(); $('sheet').querySelector('.body')!.scrollTop = 0; } else this.turn('jobs'); }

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
    if (this.wide && !this.tab) { this.lent = true; this.open(this.haunt ? 'places' : 'rotation'); }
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
  get showing() { return this.tab; }
  open(t: Tab | null) {
    if (t === null && this.wide) t = this.haunt ? 'places' : this.tab ?? 'rotation';
    const fresh = t !== this.tab, s = this.get();
    if (fresh && t === 'gear') { this.newly = s.fresh ?? []; s.fresh = []; if (this.newly.length) this.pocket = 'sack'; }
    this.tab = t; if (t !== 'jobs') this.trades.open(null);
    if (t) this.seen.delete(t);
    for (const b of $('tabs').querySelectorAll('button')) {
      const on = b.dataset.tab === t;
      b.setAttribute('aria-expanded', String(on)); b.dataset.fill = on ? 'var(--green)' : b.dataset.rest; if (on) b.dataset.key = 'var(--bone)'; else delete b.dataset.key;
      cut(b); chips(b);
    }
    $('sheet').hidden = !t; $('game').classList.toggle('open', !!t);
    this.draw(fresh);
    if (fresh) this.onArrange();
  }

  events(ev: Event[]) {
    const s = this.get(); this.places.events(ev);
    for (const e of ev) switch (e.t) {
      case 'level':
        if (e.unlocked.length) {
          this.hint(`Level ${e.level}. New: ${e.unlocked.join(' and ')}.`, 6);
          if (SKILL_IDS.some((k) => SKILLS[k].unlock === e.level)) this.seen.add('rotation');
        } else if (SLOT_LEVELS.includes(e.level)) this.hint(`Level ${e.level}. A new slot is open.`, 6);
        if (e.level === JOBS_LEVEL) { this.queue('There is other work going, and a city overhead. See Jobs and Places.', 7); this.seen.add('jobs'); this.seen.add('places'); }
        if (e.level === ROOTS_LEVEL) { this.queue('Every level now brings a point for his roots. See Goblin.', 7); this.seen.add('rotation'); }
        this.draw(); break;
      case 'job': slam($('boards'), () => { this.onJob(); this.work(); this.draw(); }); if (!ev.some((x) => x.t === 'made')) this.hint('Nothing left to do here. Back to the usual.', 5); break;
      case 'made': { const m = e.make, it = m.what === 'supper' ? SUPPERS[m.id]! : ALTERS[m.id]!; this.hint(`${nameOf(m)}. ${it.text}`, 9); this.draw(); break; }
      case 'rare': this.queue(`${FINDS[e.id].name}. “${FINDS[e.id].quip}”`, 5); if (this.tab) this.draw(); break;
      case 'jobMark': { const n = spare(s, e.job); if (n > 0) { this.queue(`${JOBS[e.job].name} has taught him something. ${n === 1 ? 'A mark' : `${n} marks`} to spend, under Jobs.`, 7); this.seen.add('jobs'); } this.draw(); break; }
      case 'haul': if (this.tab === 'jobs' || (this.tab === 'gear' && e.job !== 'forage')) this.draw(); break;
      case 'bossReady': this.hint(`${FOES[bossFor(s.mile)].name} blocks the way. Fight it when you are ready.`, 8); break;
      case 'down': this.hint(e.boss ? this.advice() : DOWN_NOTES[Math.floor(Math.random() * DOWN_NOTES.length)], e.boss ? 12 : 4); break;
      case 'mile': { const region = regionAt(e.mile), note = region !== regionAt(e.mile - 1) ? `${region.name}. ${region.quip}` : ROOM_NOTES[e.mile] ?? ''; if (note) this.queue(note, 5); if (e.mile === BOSS_EVERY + 1) { this.queue('He can go back to places he has cleared. See Places.', 8); this.seen.add('places'); } if (region !== regionAt(e.mile - 1)) this.due = e.mile; break; }
      case 'mark': if (e.mark === TWIST_AT) { this.queue(`${SKILLS[e.id].name} has had some practice. Pick a twist for it.`, 7); } if (this.tab === 'rotation') this.draw(); break;
      case 'find': { const w = WEAPONS[e.id]; this.queue(`Found: ${w.name}. “${w.quip}” Hold it or throw it, under Sack.`, 7); if (this.tab === 'gear') { this.newly = [...this.newly, e.id]; s.fresh = []; } this.draw(); break; }
      case 'thing': { const k = ITEMS[e.id]; this.queue(`Found: ${k.name}. ${s.broken?.includes(k.id) ? 'It’s broken. Mend it at the bench.' : `${k.gives}: ${k.says}`}`, 7); if (this.tab === 'gear') this.draw(); break; }
      case 'notes': this.queue(`Nothing left to find here. ${e.amount} study material and ${e.gold} gold instead.`, 5); break;
      case 'turn': this.hint(`${TEMPERS[e.id].quip}`, 3); break;
      case 'rooted': this.queue(`${KNOTS[e.id].name} is his. ${KNOTS[e.id].rule}`, 7); if (this.tab === 'rotation') this.draw(); break;
      case 'learn': { const k = SKILLS[e.id]; this.queue(`New skill: ${k.name}. “${k.said}”`, 7); this.seen.add('rotation'); this.draw(); break; }
    }
  }

  /** Title cards, in a look that has them. */
  arrive(mile: number) { const r = regionAt(mile), n = Math.ceil(mile / 5); overture($('view'), r.name, `Room ${mile}, the ${['first', 'second', 'third', 'fourth'][(n - 1) % 4]} deep`, r.quip); }
  meet(mile: number) { const id = bossFor(mile); overture($('view'), FOES[id].name, `${regionAt(mile).name}, last room`, NOTES[id][0], true, 2.3); }

  /** After a lost boss fight, name the thing that was missing. */
  private advice() {
    const s = this.get(), foe = FOES[bossFor(s.mile)], mine = s.party[0].slots.filter((x, i) => x && slotOpen(s, i)).map((x) => x!.skill);
    if (foe.casts.some((c) => c.kind === 'channel') && !mine.includes('sand')) return `Its violet cast drains you. ${SKILLS.sand.name} breaks it.`;
    if (foe.casts.some((c) => c.kind === 'heavy') && !mine.includes('guard')) return `Its red cast is the killer. Take ${SKILLS.guard.name} to block it.`;
    if (foe.hoard) return 'Its coins turn blows until it staggers. Block the red cast, and save your big hits for then: set them to While the foe staggers.';
    if (foe.regrow && !mine.includes('kindle')) return `It grows back unless it burns. Take a ${SKILLS.kindle.name}.`;
    if (foe.regrow && mine.includes('gale') && twist(s, 'gale') !== 0) return `${SKILLS.gale.name} puts the fire out, and then it grows back. Keep it burning.`;
    if (!mine.includes('snack')) return `So close. More gear would help, or a ${SKILLS.snack.name}.`;
    if (clearedOf(s).length) return 'Not yet. Go back somewhere to get stronger: see Places.';
    return 'So close. Tap a counter yourself for a longer stagger, or throw something else.';
  }

  /** The top of a panel: him, the edge he leans over, the painted title and his remark. */
  private head(title: string, say: string, pose: Pose) {
    const h = make(`<header class="head">${shard()}<div class="slab title${title.length > 6 ? ' long' : ''}" data-fill="var(--green)" data-key="var(--bone)">${sign(title)}</div><p class="say">${say}</p></header>`);
    const c = make<HTMLCanvasElement>('<canvas class="pose px" aria-hidden="true"></canvas>');
    this.paste(c, pose); h.querySelector('.shard')!.after(c);
    return h;
  }
  private had: Record<GearId, number>;
  /** His gear has changed how he looks: new pictures of him everywhere, and a word about it if it is something earned. */
  dressed(face: HTMLElement) {
    const now = looksOf(this.get()), won = (Object.keys(GEAR) as GearId[]).filter((id) => now[id] > this.had[id]); this.had = now;
    $('face').querySelector('canvas')?.replaceWith(face); this.cuts.clear(); this.walls.clear(); this.paid = false;
    document.querySelectorAll<HTMLCanvasElement>('canvas.pose').forEach((c) => this.paste(c, c.dataset.pose as Pose)); if (this.tab) this.arrange(); else this.pay();
    if (won.length) this.queue(won.length > 1 ? 'New things to wear. He has put them all on.' : LOOK_NOTES[won[0]][now[won[0]] - 1], 5);
  }
  private cuts = new Map<string, HTMLCanvasElement>();
  /** Him as he stands now, with whatever he is holding. Each picture is drawn the first time it is wanted. */
  private paste(c: HTMLCanvasElement, pose: Pose) {
    const hand = handOf(this.get()), key = hand + pose; let src = this.cuts.get(key); if (!src) this.cuts.set(key, src = this.cut(hand, pose));
    c.width = src.width; c.height = src.height; c.style.aspectRatio = `${src.width} / ${src.height}`; c.getContext('2d')!.drawImage(src, 0, 0); c.dataset.pose = pose; c.style.setProperty('--taller', src.dataset.taller ?? '1');
  }

  away(a: Away) {
    const d = $<HTMLDialogElement>('away'), h = Math.floor(a.seconds / 3600), m = Math.floor((a.seconds % 3600) / 60);
    const time = [h && `${h} hour${h > 1 ? 's' : ''}`, m && `${m} minute${m > 1 ? 's' : ''}`].filter(Boolean).join(' and ');
    const body = make(`<div class="body tally">${a.gold ? `<b class="big">+${short(a.gold)}</b><span>gold in ${time || 'no time at all'}</span>` : `<b class="big">${JOBS[jobOf(this.get())].doing}</b><span>for ${time || 'no time at all'}</span>`}<ul>${([['Foes beaten', a.kills], ['Rooms cleared', a.miles], ['Levels gained', a.levels], ['Grub', a.grub], ['Scrap', a.scrap], ['Suppers and alterations', a.made]] as [string, number][]).filter(([, v]) => v > 0).map(([k, v]) => [k, short(v)]).concat(a.found.map((k) => ['Found', WEAPONS[k].name]), [...new Set(a.rare)].map((k) => [FINDS[k].name, `${a.rare.filter((x) => x === k).length}`])).map(([k, v], i) => `<li style="--n:${i + 1}">${k} <b>${v}</b></li>`).join('')}</ul></div>`);
    const b = make<HTMLButtonElement>('<button class="slab go main" data-cut="b" data-fill="var(--green)" data-key="var(--bone)" data-point="14">Back to business</button>');
    b.onclick = () => slam(d.querySelector('[data-boards]')!, () => d.close());
    body.append(b);
    d.replaceChildren(this.head('Still alive', 'You were gone. I kept a tab.', 'lamp'), body, make('<div data-boards aria-hidden="true"></div>'));
    d.setAttribute('aria-label', 'While you were away'); d.dataset.layout = this.layout;
    d.tabIndex = -1; if (!d.open) d.showModal();
    d.focus();
    this.back(d); cutAll(d); this.enter(d);
    this.draw();
  }

  /** The wall behind a panel and the light behind him, which depend on the room there is. */
  private back(host: HTMLElement) {
    const flush = roomy(this.layout) || this.layout === 'rail' && innerHeight < 500, DOT = look.dot, over = flush ? 0 : 52 / DOT, w = Math.ceil(host.clientWidth / DOT), h = Math.ceil(host.clientHeight / DOT) + over; if (!w) return;
    const src = this.cuts.get(handOf(this.get()) + 'swing') ?? this.cut(handOf(this.get()), 'swing'); this.cuts.set(handOf(this.get()) + 'swing', src);
    const him = new Sheet(src.width, src.height), d = src.getContext('2d')?.getImageData(0, 0, src.width, src.height); if (d) him.d.set(new Uint32Array(d.data.buffer)); this.pay();
    const id = `${w}|${h}|${over}`; let s = this.walls.get(id); if (!s) { if (this.walls.size > 5) this.walls.clear(); this.walls.set(id, s = look.ground(w, h, over, him)); }
    let c = host.querySelector<HTMLCanvasElement>(':scope > canvas.wall'); if (!c) { c = document.createElement('canvas'); c.className = 'wall'; host.prepend(c); } place(c, s, 0); c.style.top = `${-over * DOT}px`;
    const m = host.querySelector<HTMLCanvasElement>('canvas.shard'); if (m?.clientWidth) look.shard(Math.round(m.clientWidth / DOT), Math.round(m.clientHeight / DOT)).to(m);
    host.querySelector('.rim')?.remove(); if (m?.clientWidth && look.rim) { const r = document.createElement('canvas'); r.className = 'shard rim'; m.parentElement!.querySelector('.pose')!.after(r); look.rim(Math.round(m.clientWidth / DOT), Math.round(m.clientHeight / DOT)).to(r); }
  }
  /** Everything again, after a change of look. */
  repaint() { this.walls.clear(); cutAll($('game')); $('game').querySelectorAll<HTMLElement>('.slab').forEach(cut); chips($('game')); this.arrange(); }
  /** His face for the finisher's call, ready before it is wanted. */
  pay() { const src = this.cut(handOf(this.get()), 'swing'), c = document.createElement('canvas'); if (this.paid) return; this.paid = true; c.width = src.width; c.height = src.height; c.getContext('2d')!.drawImage(src, 0, 0); const m = new Sheet(c.width, c.height); m.d.set(new Uint32Array(c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.buffer)); setMug(m); }
  private paid = false;
  private walls = new Map<string, Sheet>();
  /** Rows shoot in, once, when a panel opens. */
  private enter(e: HTMLElement) { e.classList.remove('enter'); void e.offsetWidth; e.classList.add('enter'); setTimeout(() => e.classList.remove('enter'), 700); }
  private act(ok: boolean) { if (ok) this.save(); this.draw(); }

  /** Which page was drawn last, so that a new one starts at its top. */
  private where_ = '';
  /** Rebuild the open sheet. Called on changes only, never per frame. */
  private draw(fresh = false) {
    const s = this.get(), sheet = $('sheet'), at = `${this.tab}|${this.shelves.shelf}|${this.shelves.word}|${this.shelves.root}`, top = fresh || at !== this.where_ ? 0 : sheet.querySelector('.body')?.scrollTop ?? 0; this.where_ = at;
    if (!this.tab) { sheet.replaceChildren(); $('game').classList.remove('deep'); return; }
    const body = make('<div class="body"></div>');
    const deep = this.tab === 'rotation' && (this.shelves.shelf !== 'skills' || !!this.shelves.word) && s.level >= ROOTS_LEVEL; $('game').classList.toggle('deep', deep);
    sheet.replaceChildren(this.tab === 'rotation' ? this.head('Goblin', 'All of this is me. Most of it on purpose.', 'hone')
      : this.tab === 'places' ? this.placeHead()
      : this.tab === 'jobs' ? this.head('Jobs', s.level < JOBS_LEVEL ? `Too busy being bitten. Ask at level ${JOBS_LEVEL}.` : s.grub || s.scrap ? `In the sack: ${this.stockOf(s, 'forage')}, ${this.stockOf(s, 'dig')}.` : 'One at a time. I have two hands.', 'lamp')
      : this.head('Sack', 'Everything in it has a use. Most have two.', 'swing'), body);
    if (this.tab === 'rotation') { const bar = this.shelves.bar(s); if (bar) body.append(bar); const S = this.shelves; if (S.word) S.about(body, s, S.word); else if (S.shelf === 'roots') S.roots(body, s); else if (S.shelf === 'temper') S.temper(body, s); else this.drawRotation(body, s); } else if (this.tab === 'places') { this.places.draw(body); if (!this.haunt) queueMicrotask(() => this.foot && this.tab === 'places' && !this.haunt && body.append(this.foot)); if (!this.haunt) { body.append(make('<h3>Where to fight</h3>')); this.drawPlaces(body, s); } } else if (this.tab === 'jobs') this.drawJobs(body, s); else this.drawGear(body, s);
    this.back(sheet); cutAll(sheet); body.scrollTop = top; this.bought = null;
    if (fresh) this.enter(sheet);
  }

  /** Whoever is being talked to leans over the top of the page, where he does otherwise. */
  private placeHead() {
    const [title, say] = this.places.head(), h = this.head(title, say, 'lamp'), who = this.haunt && this.places.who; if (!who) return h;
    const c = h.querySelector<HTMLCanvasElement>('.pose')!, src = this.town.mug(who); c.classList.add('them'); c.width = src.width; c.height = src.height; c.style.aspectRatio = `${src.width} / ${src.height}`; c.getContext('2d')!.drawImage(src, 0, 0); return h;
  }
  private drawRotation(body: HTMLElement, s: State) {
    const f = s.party[0], here = f.slots[this.slot];
    // with a long shelf below, the four stand side by side and only the one being looked at says anything
    const long = SKILL_IDS.filter((id) => unlocked(s, id)).length > 11, four = long ? make('<div class="four" role="tablist"></div>') : null;
    if (four) { f.slots.forEach((x, i) => { if (!slotOpen(s, i)) return; const b = make<HTMLButtonElement>(`<button role="tab" aria-selected="${i === this.slot}" aria-label="${x ? SKILLS[x.skill].name : 'Empty slot'}">${disc(x ? x.skill : null)}</button>`); b.onclick = () => { this.slot = i; this.draw(); }; four.append(b); }); body.append(four); }
    f.slots.forEach((x, i) => {
      if (!slotOpen(s, i) || (long && i !== this.slot)) return;
      const on = i === this.slot, k = x && SKILLS[x.skill];
      const row = make(`<div class="slab row${on ? ' sel' : ''}" style="--n:${i}" ${on ? 'data-cut="b" data-fill="var(--green)" data-key="var(--bone)" data-point="20"' : 'data-fill="transparent" role="button" tabindex="0"'}>
        ${disc(x ? x.skill : null)}<div class="what"><b>${k ? k.name : 'Empty'}</b>${x && !on ? `<small>${RULES[x.rule]}${marks(s, x.skill) >= TWIST_AT ? `<i>${twist(s, x.skill) === undefined ? 'Pick a twist' : TWISTS[x.skill][twist(s, x.skill)!].name}</i>` : ''}</small>` : k ? '' : '<small>Pick a skill below</small>'}</div></div>`);
      if (x && k && on) {
        const sel = document.createElement('select');
        sel.id = `rule${i}`; sel.setAttribute('aria-label', `When to use ${k.name}`);
        for (const r of k.rules) sel.add(new Option(RULES[r], r, false, r === x.rule));
        sel.onchange = () => this.act(setRule(s, i, sel.value as Rule));
        row.querySelector('.what')!.append(sel);
      }
      if (!on) {
        row.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); row.click(); } };
        row.onclick = () => { this.slot = i; this.draw(); };
      }
      body.append(row);
      if (on && here) { const k = SKILLS[here.skill]; body.append(make(`<p class="info">${wordy(k.text)}${k.arm ? ` Only while he holds the ${WEAPONS[k.arm].name}.` : ''} <span>${+restOf(s, k.id).toFixed(1)} s rest.</span> <q>${k.quip}</q></p>`)); this.drawPractice(body, s, k.id); }
    });
    // what he knows and is not using, then what he could learn next. The rest stays a surprise.
    const near = (id: SkillId) => { const { from, unlock, arm } = SKILLS[id]; return arm ? false : from ? REGIONS.some((r, i) => i * BOSS_EVERY < s.mile && (r.foes.includes(from) || r.boss === from)) : unlock <= s.level + 2 || SKILL_IDS.find((k) => SKILLS[k].unlock > s.level) === id; };
    const spare = SKILL_IDS.filter((id) => unlocked(s, id) && !f.slots.some((x, i) => x?.skill === id && slotOpen(s, i))), next = SKILL_IDS.filter((id) => !unlocked(s, id) && near(id));
    if (spare.length || next.length) body.append(make(`<h3>${spare.length ? here ? `Swap ${SKILLS[here.skill].name} for` : 'Pick one' : 'Still to learn'}</h3>`));
    this.shelves.spare(body, s, spare, f.slots.flatMap((x, i) => (x && i !== this.slot && slotOpen(s, i) ? [x.skill] : [])), (id) => this.act(equip(s, this.slot, id)));
    if (!next.length) return;
    const bag = make('<div class="bag learnt"></div>');
    for (const id of next) { const { from, unlock, name, wins } = SKILLS[id]; bag.append(make(`<div class="later">${disc(id, 'cool')}<span>${from ? `Beat ${FOES[from].name.replace('The ', '')}${wins ? `<br>${s.beaten?.[from] ?? 0} of ${winsFor(s, id)}` : ''}` : `Level ${unlock}`}</span><span class="sr">to learn ${name}</span></div>`)); }
    body.append(bag);
  }

  private practice(id: SkillId) { const n = this.get().used?.[id] ?? 0, next = MARKS.find((m) => n < m); return next ? `Used ${short(n)} of ${short(next)} times` : `Used ${short(n)} times`; }
  /** How practised a skill is, and once it is, which of its two twists it has. */
  private drawPractice(body: HTMLElement, s: State, id: SkillId) {
    const n = marks(s, id), on = twist(s, id);
    body.append(make(`<div class="practice">${tally(n)}<span><b id="uses">${this.practice(id)}</b>${n < TWIST_AT ? `<small>The ${['first', 'second', 'third'][TWIST_AT - 1]} mark brings a twist.</small>` : on === undefined ? '<small>Pick a twist. Changing it is free.</small>' : ''}</span></div>`));
    if (n < TWIST_AT) return;
    const two = make('<div class="twists" role="group" aria-label="Twist"></div>');
    TWISTS[id].forEach((t, i) => {
      const b = make<HTMLButtonElement>(`<button class="slab twist" aria-pressed="${on === i}" data-cut="${'ac'[i]}" ${on === i ? 'data-fill="var(--green)" data-key="var(--bone)"' : 'data-fill="var(--soot2)"'}><b>${t.name}</b><span>${t.text}</span></button>`);
      b.onclick = () => this.act(setTwist(s, id, i as 0 | 1));
      two.append(b);
    });
    body.append(two);
  }

  private put(job: JobId) {
    const s = this.get(); if (s.level < JOBS_LEVEL || job === jobOf(s)) return;
    slam($('boards'), () => { if (!setJob(this.get(), job)) return; this.onJob(); this.work(); this.save(); this.hint(''); this.open(null); this.draw(); });
  }
  /** Hide what belongs to fighting while he does something else. */
  private work() { $('game').classList.toggle('working', jobOf(this.get()) !== 'fight'); this.onArrange(); }
  private stockOf(s: State, j: WorkId) { return j === 'forage' ? `${short(s.grub ?? 0)} grub` : `${short(s.scrap ?? 0)} scrap`; }
  private drawJobs(body: HTMLElement, s: State) {
    if (this.trades.job) { this.trades.page(body, s); return; }
    (Object.keys(JOBS) as JobId[]).forEach((id, i) => {
      const j = JOBS[id], on = jobOf(s) === id, can = s.level >= JOBS_LEVEL, now = id === 'fight' ? null : standing(s, id), left = id === 'fight' || !can ? 0 : spare(s, id), idle = id === 'tinker' && !s.making;
      const e = make(`<div class="slab item job" style="--n:${i}" data-cut="${'abca'[i]}" data-wedge="112" data-alt="${on ? 'var(--green)' : 'var(--soot2)'}" data-x="${on ? '#16130f' : can ? '#f1e6cc' : '#6d6350'}"><span class="ico">${thing(id)}</span><div><b>${j.name}${id === 'fight' ? '' : tally(jobMarks(s, id))}</b>${now && can ? '' : `<span class="uses">${j.text}</span>`}${now && can ? `<button class="pocket"><small>${now.note}</small><b>${now.name}</b></button>${left > 0 ? `<span class="more">${left === 1 ? 'A mark' : `${left} marks`} to spend</span>` : ''}` : id === 'fight' && clearedOf(s).length ? `<button class="pocket" aria-label="Choose where"><small>Where</small><b>${this.where(s)}</b></button>` : id === 'fight' ? `<span class="stat">${s.bossReady && !on ? `${FOES[bossFor(s.mile)].name} is waiting` : placeName(s.mile)}</span>` : ''}</div>
        <button class="price word${on ? ' on' : can ? '' : ' no'}" aria-pressed="${on}" aria-label="${on ? `${j.name}, doing this now` : j.name}" ${can || on ? '' : 'disabled'}>${on ? 'Busy' : can ? (idle ? 'Look' : 'Go') : `Level ${JOBS_LEVEL}`}</button></div>`);
      e.querySelector<HTMLButtonElement>('.price')!.onclick = () => (idle && !on ? this.trade('tinker') : this.put(id));
      const more = e.querySelector<HTMLButtonElement>('.pocket'); if (more) more.onclick = () => (id === 'fight' ? this.turn('places') : this.trade(id));
      body.append(e);
    });
  }

  private where(s: State) { return s.place ? placeOf(s).name : placeName(s.mile); }
  /** The way on, and every cleared region: what it is good for, and what there is still to learn there. */
  private drawPlaces(body: HTMLElement, s: State) {
    body.append(make('<p class="info places">Foes are as tough everywhere as in your deepest room, and pay as well. Only the way on clears rooms.</p>'));
    const all = make('<div class="twists things" role="group" aria-label="Where to fight"></div>');
    [regionAt(s.mile), ...clearedOf(s)].forEach((r, i) => {
      const id: RegionId | null = i ? r.id : null, on = (s.place ?? null) === id;
      const lesson = SKILL_IDS.filter((k) => { const f = SKILLS[k].from; return f && r.foes.includes(f) && !unlocked(s, k); })
        .map((k) => `<small>${SKILLS[k].name}: beat ${FOES[SKILLS[k].from!].name}, ${s.beaten?.[SKILLS[k].from!] ?? 0} of ${winsFor(s, k)}</small>`).join('');
      const b = make<HTMLButtonElement>(`<button class="slab twist" aria-pressed="${on}" data-cut="${'ac'[i % 2]}" ${on ? 'data-fill="var(--green)" data-key="var(--bone)"' : 'data-fill="var(--soot2)"'}><b>${id ? r.name : 'Push on'}</b><span>${id ? '' : `${placeName(s.mile)}. `}${PERKS[r.perk].text}</span>${lesson}</button>`);
      b.onclick = () => { if (on) return; slam($('boards'), () => { if (!setPlace(this.get(), id)) return; this.onJob(); this.work(); this.save(); this.hint(''); this.open(null); this.draw(); }); };
      all.append(b);
    });
    body.append(all);
  }

  private bought: GearId | null = null;
  /** Which of the two places a weapon can go is laid open, and what has turned up since he last looked. */
  private pocket: 'blade' | 'sack' | null = null;
  private newly: WeaponId[] = [];
  private thing(id: LoadId): { name: string; quip: string; thrown: string; held?: string } { return id === 'junk' ? JUNK : WEAPONS[id]; }
  /** Everything he owns, and what each would do in the place that is open. */
  private drawPocket(body: HTMLElement, s: State) {
    const hold = this.pocket === 'blade', hand = handOf(s), load = loadOf(s), here = hold ? hand : load, say = (id: LoadId) => { const w = this.thing(id), k = id !== 'junk' && hold ? WEAPONS[id].skill : undefined; return k ? `Skill: ${SKILLS[k].name}. ${SKILLS[k].text}` : hold ? w.held! : w.thrown; };
    body.append(make(`<p class="info">${hold ? 'What he hits with. Some teach a skill while he holds them.' : `What ${CORE.name} throws. He always goes back for it.`} <q>${this.thing(here).quip}</q></p>`));
    const skill = hold ? WEAPONS[hand].skill : undefined;
    if (skill && !s.party[0].slots.some((x, i) => x?.skill === skill && slotOpen(s, i))) { const b = make<HTMLButtonElement>(`<button class="slab learn" data-cut="b" data-fill="var(--green)" data-key="var(--bone)" data-point="14">Give ${SKILLS[skill].name} a slot</button>`); b.onclick = () => this.open('rotation'); body.append(b); }
    const all = make('<div class="twists things" role="group"></div>'); all.setAttribute('aria-label', hold ? 'In his hand' : 'To throw');
    const every = [...(hold ? [] : ['junk' as const]), ...ownedOf(s)], texts = every.map(say), many = texts.length > 8; if (many) body.append(this.shelves.chips('things', texts));
    const by = many ? this.shelves.narrowed('things') : null, fit = (t: string) => !by || by === 'fits' || WORDS[by].find.test(t);
    every.filter((id) => id === here || fit(say(id))).forEach((id, i) => {
      const on = id === here, there = id === (hold ? load : hand), stuck = there && !hold && load === 'junk';
      const b = make<HTMLButtonElement>(`<button class="slab twist" aria-pressed="${on}" ${stuck ? 'disabled' : ''} data-cut="${'ac'[i % 2]}" ${on ? 'data-fill="var(--green)" data-key="var(--bone)"' : 'data-fill="var(--soot2)"'}><b>${thing(id)}${this.thing(id).name}</b><span>${say(id)}</span>${there ? `<small>${stuck ? 'In his hand' : hold ? 'On the sack now. They would trade places.' : 'In his hand now. They would trade places.'}</small>` : id !== 'junk' && this.newly.includes(id) ? '<small>New</small>' : ''}</button>`);
      b.onclick = () => { this.act(carry(s, hold ? 'hand' : 'sack', id)); document.querySelectorAll<HTMLCanvasElement>('canvas.pose').forEach((c) => this.paste(c, c.dataset.pose as Pose)); };
      all.append(b);
    });
    // what he could find next, and where
    if (!by)     for (const id of WEAPON_IDS) {
      const w = WEAPONS[id]; if (ownedOf(s).includes(id) || (w.job ? s.level < JOBS_LEVEL : w.foe !== regionAt(s.mile).boss)) continue;
      all.append(make(`<div class="later">${w.foe ? `Beat ${FOES[w.foe].name.replace('The ', 'the ')} for something new` : `${JOBS[w.job!].name}: something will turn up. ${s.worked?.[w.job!] ?? 0} of ${w.hauls} hauls`}</div>`));
    }
    body.append(all);
  }
  private drawGear(body: HTMLElement, s: State) {
    if (s.level >= JOBS_LEVEL) {
      const eat = s.suppers ?? [], e = make(`<div class="slab item gear" data-cut="a" data-wedge="112" data-alt="var(--soot2)" data-x="#f1e6cc"><span class="ico">${eat.length ? find(eat[0].id) : thing('forage')}</span><div><b>${eat.map((m) => SUPPERS[m.id]!.name).join(' and ') || 'No supper'}</b><span class="stat">${eat.length ? `${eat.map((m) => m.left).join(' and ')} fights left` : 'He is running on nothing'}</span><span class="uses">${eat.map((m) => SUPPERS[m.id]!.text).join(' ') || 'A supper helps in every fight for a while.'}</span></div><button class="price word">Cook</button></div>`);
      e.querySelector<HTMLButtonElement>('.price')!.onclick = () => this.trade('tinker'); body.append(e);
    }
    const stat: Record<GearId, [string, (s: State) => number]> = { blade: ['grip', bladePower], sack: ['throw', sackPower], coat: ['health', maxHp], lantern: ['lantern power', lanternPower] };
    (Object.keys(GEAR) as GearId[]).forEach((id, i) => {
      const cost = costOf(s, id), no = s.gold < cost, [word, of] = stat[id], then = { ...s, gear: { ...s.gear, [id]: s.gear[id] + 1 } };
      const holds: LoadId | null = id === 'blade' ? handOf(s) : id === 'sack' ? loadOf(s) : null, open = this.pocket === id;
      const e = make(`<div class="slab item gear${this.bought === id ? ' fresh' : ''}" style="--n:${i}" data-cut="${'abca'[i]}" data-wedge="112" data-alt="var(--soot2)" data-x="${no ? '#6d6350' : '#b4cc3c'}"><span class="ico">${thing(holds ?? id)}${s.gear[id] ? `<span class="patch">+${s.gear[id]}</span>` : ''}</span><div>${holds ? `<button class="pocket" aria-expanded="${open}"><small>${id === 'blade' ? 'In his hand' : 'To throw'}</small><b>${this.thing(holds).name}</b></button>` : `<b>${GEAR[id].name}</b>`}<span class="stat">${short(of(s))} to ${short(of(then))} ${word}</span>${GEAR[id].text ? `<span class="uses">${GEAR[id].text}</span>` : ''}${id === 'blade' && s.level >= JOBS_LEVEL ? `<button class="patched">${alteredOf(s, handOf(s)).map((k) => ALTERS[k]!.name).join(' and ') || 'Have it altered'}</button>` : `<q>${GEAR[id].quip}</q>`}</div>
        <button class="price go${no ? ' no' : ''}" ${no ? 'disabled' : ''} aria-label="Improve ${GEAR[id].name} for ${cost} gold"><i class="coin"></i>${short(cost)}</button></div>`);
      const bench = e.querySelector<HTMLButtonElement>('.patched'); if (bench) bench.onclick = () => this.trade('tinker');
      e.querySelector<HTMLButtonElement>('.price')!.onclick = () => { const ok = buyGear(s, id); if (ok) this.bought = id; this.act(ok); };
      const swap = e.querySelector<HTMLButtonElement>('.pocket'); if (swap) swap.onclick = () => { this.pocket = open ? null : id as 'blade' | 'sack'; this.draw(); $('sheet').querySelector(`.pocket[aria-expanded=true]`)?.closest('.item')?.scrollIntoView({ block: 'start' }); };
      body.append(e);
      if (open) this.drawPocket(body, s);
    });
  }

  private foeMax = 1;
  /** A new place, to be announced once the boss has been seen to fall and its receipt is out of the way. */
  private due = 0;
  /** Per-frame readouts: text and widths only. */
  /** owed: damage and healing the rules have settled but the eye has not seen land yet. */
  frame(owed = { foe: 0, hero: 0, dying: false, bill: false }) {
    const s = this.get(), f = s.party[0], e = s.enemy, full = maxHp(s), life = Math.max(0, f.hp - owed.hero);
    const w = (id: string, k: number) => { $(id).style.width = `${Math.max(0, Math.min(1, k)) * 100}%`; };
    const txt = (id: string, v: string) => { const n = $(id); if (n.textContent !== v) n.textContent = v; }, title = (id: string, v: string) => { const n = $(id); if (n.textContent !== v) n.innerHTML = lockup(v); };
    // in fortieths, so the slats are redrawn when a splinter flies and not sixty times a second
    const share = String(Math.max(0, Math.min(1, Math.ceil((life / full) * 40) / 40))), hp = $('hp');
    if (hp.dataset.frac !== share) { hp.dataset.frac = share; cut(hp); }
    txt('hpNow', short(Math.max(0, Math.ceil(life)))); txt('hpMax', `/ ${short(full)}`); w('xp', s.xp / xpFor(s.level)); txt('level', `${s.level}`); txt('gold', short(s.gold)); txt('mile', this.haunt ? PLACE[this.haunt].name : jobOf(s) === 'fight' ? this.where(s) : SPOTS[spotOf(s, jobOf(s) as WorkId)].name);
    const pips = `${s.mile}:${s.kills}:${s.bossReady}:${s.place}`;
    if ($('pips').dataset.k !== pips) {
      $('pips').dataset.k = pips;
      // always five to a room, however many wins each stands for. A place he has gone back to has none.
      const each = killsFor(s.mile) / 5;
      $('pips').replaceChildren(...Array.from({ length: s.place ? 0 : 5 + +isBossMile(s.mile) }, (_, i) => make(`<i class="${i === 5 ? `boss${s.bossReady ? ' on' : ''}` : s.bossReady || i < Math.floor(s.kills / each) ? 'on' : ''}"></i>`)));
    }
    $('boss').hidden = !!this.haunt || !s.bossReady || jobOf(s) !== 'fight' || s.bossRun || s.mode === 'down' || (!!this.tab && !this.wide);
    if (s.bossReady) { const name = FOES[bossFor(s.mile)].name; title('bossName', `Fight ${name.replace('The ', 'the ')}`); }
    const ready = !$('boss').hidden; if ($('game').classList.contains('ready') !== ready) { $('game').classList.toggle('ready', ready); this.fitBoss(); this.onArrange(); }

    if (this.due && !owed.dying && (s.mode !== 'walk' || !owed.bill) && (s.mode !== 'walk' || s.timer < 2.7)) { if (s.mode === 'walk' && this.due === s.mile) this.arrive(this.due); this.due = 0; }
    // the last foe keeps its name until it has been seen to fall
    $('foe').hidden = !!this.haunt || (!e && !owed.dying); if (owed.dying) w('foeHp', owed.foe / this.foeMax); else if (e) this.foeMax = e.maxHp;
    if (e && !owed.dying) {
      const spec = FOES[e.id], c = e.cast ? spec.casts[e.cast.i] : null;
      title('foeName', spec.name); w('foeHp', (Math.max(0, e.hp) + owed.foe) / e.maxHp); const trick = spec.trick?.[+(spec.hoard ? e.stagger > 0 : e.burn > 0)]; txt('foeNote', trick ?? NOTES[e.id][s.beaten?.[e.id] ? 1 : 0]); $('foeNote').classList.toggle('trick', !!trick);
      $('foe').classList.toggle('long', spec.name.length > 13);
      if (c) {
        const heavy = c.kind === 'heavy', bar = $('castbar'), fill = heavy ? 'var(--red)' : 'var(--violet)', skill = heavy ? 'guard' : 'sand';
        title('castName', c.name); bar.classList.toggle('long', c.name.length > 9); w('castFill', e.cast!.left / c.time);
        txt('castTip', f.slots.some((x, i) => x?.skill === skill && slotOpen(s, i)) ? `${heavy ? 'Block' : 'Break'} it with ${SKILLS[skill].name}` : heavy ? 'This will hurt' : 'It is feeding on you');
        if (bar.dataset.fill !== fill || bar.hidden) { bar.dataset.fill = fill; bar.hidden = false; cut(bar); }
      }
    }
    const job = jobOf(s); this.places.frame(!!this.tab && !this.wide);
    if (this.haunt) $('castbar').hidden = true; else if (job !== 'fight') {
      const spot = SPOTS[spotOf(s, job)], bar = $('castbar'), k = 1 - (s.work ?? 0) / paceOf(s, job), m = s.making, now = ripe(s), fill = now || s.helped ? 'var(--green)' : 'var(--bone)', short_ = s.goal && job !== 'tinker' ? lacks(s, s.goal) : '';
      title('castName', s.under ? 'Under the roof' : now ? 'Tap!' : s.helped ? 'Nicely' : spot.doing); w('castFill', k); bar.classList.toggle('now', now || !!s.helped);
      txt('castTip', s.under ? `Out in ${Math.ceil(s.under)}` : job === 'tinker' ? (m ? `${nameOf(m)}, ${Math.floor(m.done)} of ${m.paid.blows}` : '') : s.goal ? (short_ ? `${short_} to go` : 'That is everything') : `${findsOf(s, spot.find!) ? `${findsOf(s, spot.find!)} ${FINDS[spot.find!].name}, next` : FINDS[spot.find!].name} in ${nextFind(s, spot.id)}. ${this.stockOf(s, job)}`);
      if (bar.dataset.fill !== fill || bar.hidden) { bar.dataset.fill = fill; bar.hidden = false; cut(bar); }
    } else if (!e?.cast) $('castbar').hidden = true;
    txt('stock', job === 'fight' && s.grub ? `${short(s.grub)} grub` : '');

    const T = s.temper ? TEMPERS[s.temper] : null, six = $('skills').classList.contains('six'); if (six !== !!T) { $('skills').classList.toggle('six', !!T); this.onArrange(); }
    this.discs.forEach((d, i) => {
      if (i === 5) {
        if (d.root.hidden !== !T) d.root.hidden = !T; if (!T) return;
        if (d.key !== T.id) { d.key = T.id; d.root.innerHTML = disc(T.id); d.root.querySelector('.disc')!.append(d.num); chips(d.root); d.root.setAttribute('aria-label', `His temper: ${T.name}`); }
        const out = f.turned ?? 0, full = (f.fury ?? 0) >= 100, k = `${Math.round(out > 0 ? (out / T.time) * 50 : (f.fury ?? 0) / 2) * 2}%`; if (d.root.dataset.k !== k) { d.root.dataset.k = k; d.root.style.setProperty('--k', k); }
        const n = out > 0 ? `${Math.ceil(out)}` : ''; if (d.num.textContent !== n) d.num.textContent = n;
        const cls = `skill lamp temper${full && !out ? ' queued' : ''}${formOf(s) ? ' cast' : ''}`; if (d.root.className !== cls) d.root.className = cls; return;
      }
      const x = i ? f.slots[i - 1] : null, room = !i || slotOpen(s, i - 1), shut = i > 0 && (!x || !room), id = i === 0 ? 'core' : x?.skill;
      const key = shut ? (room ? 'empty' : 'shut') : id!;
      if (d.key !== key) {
        d.key = key;
        d.root.innerHTML = (shut ? '' : burst()) + disc(shut ? null : id!);
        d.root.querySelector('.disc')!.append(d.num); chips(d.root);
        d.root.setAttribute('aria-label', shut ? (room ? 'Empty slot' : `Slot opens at level ${SLOT_LEVELS[i - 1]}`) : i ? `Use ${SKILLS[id as SkillId].name} next` : CORE.name);
      }
      const left = shut || !i ? 0 : f.cds[id as SkillId] ?? 0, open = left <= 0.05;
      if (!i) d.root.style.setProperty('--k', `${Math.round(f.energy / CORE.energy * 50) * 2}%`);
      if (i && !shut) { const cd = `${Math.round((1 - left / Math.max(0.1, restOf(s, id as SkillId))) * 17) / 17}`; if (d.root.dataset.cd !== cd) { d.root.dataset.cd = cd; d.root.style.setProperty('--cd', cd); } }
      const n = shut ? (room ? '+' : '') : i && !open ? `${Math.ceil(left)}` : '';
      if (d.num.textContent !== n) d.num.textContent = n;
      const c = e?.cast ? FOES[e.id].casts[e.cast.i] : null;
      const answer = !!c && !shut && open && ((id === 'guard' && c.kind === 'heavy') || (id === 'sand' && c.kind === 'channel'));
      const cls = `skill${i ? '' : ' lamp'}${shut ? ' shut' : open ? '' : ' cool'}${f.casting && f.casting.id === id ? ' cast' : ''}${i && !shut && f.queued === id ? ' queued' : ''}${answer ? ` answer ${c!.kind}` : ''}`;
      if (d.root.className !== cls) d.root.className = cls;
    });

    const afford = (Object.keys(GEAR) as GearId[]).some((g) => s.gold >= costOf(s, g));
    const choice = f.slots.some((x, i) => x && slotOpen(s, i) && marks(s, x.skill) >= TWIST_AT && twist(s, x.skill) === undefined);
    for (const b of $('tabs').querySelectorAll('button')) b.classList.toggle('dot', b.dataset.tab !== this.tab && (b.dataset.tab === 'gear' ? afford || !!s.fresh?.length : b.dataset.tab === 'jobs' ? this.seen.has('jobs') : b.dataset.tab === 'places' ? this.seen.has('places') : this.seen.has('rotation') || choice || (points(s) > 0 && !s.aim && s.level >= ROOTS_LEVEL)));
    // only when something becomes affordable, or stops being
    const purse = (Object.keys(GEAR) as GearId[]).map((g) => +(s.gold >= costOf(s, g))).join('');
    if (this.tab === 'gear' && this.lastPurse !== purse) this.draw();
    this.lastPurse = purse;
    const mine = f.slots[this.slot]; if (this.tab === 'rotation' && mine && document.getElementById('uses')) txt('uses', this.practice(mine.skill));
    if (this.hintUntil && performance.now() > this.hintUntil) { const n = this.waiting.shift(); if (n) this.hint(...n); else { $('hint').style.opacity = '0'; this.hintUntil = 0; } }
  }
}
