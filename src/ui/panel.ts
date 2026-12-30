import {
  CORE, DOWN_NOTES, FOES, GEAR, NOTES, PASSIVES, PASSIVE_IDS, PASSIVE_LEVELS, ROOM_NOTES, RULES, SKILLS, SKILL_IDS, SLOT_LEVELS, KILLS_PER_MILE,
  bossFor, gearCost, isBossMile, xpFor, type GearId, type PassiveId, type Rule, type SkillId,
  placeName, regionAt,
} from '../sim/data';
import { type Event, type State, type Away, bladePower, buyGear, challenge, equip, lanternPower, maxHp, passiveOpen, setRule, slotOpen, tap, togglePassive, unlocked } from '../sim/engine';
import { PASSIVE_ART, SKILL_ART } from '../render/sprites';
import type { Paint } from '../render/paint';
import { type Layout, layoutFor, roomy } from './layout';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const cache = new Map<Paint, HTMLCanvasElement>();
/** A fresh copy of a pixel icon. */
function art(p: Paint) {
  const src = cache.get(p) ?? p.canvas(); cache.set(p, src);
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.className = 'px';
  c.getContext('2d')!.drawImage(src, 0, 0);
  return c;
}
function el(tag: string, cls = '', ...kids: (Node | string)[]) { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; }
const short = (n: number) => (n < 10000 ? `${Math.floor(n)}` : n < 1e6 ? `${(n / 1000).toFixed(1)}k` : `${(n / 1e6).toFixed(1)}m`);

type Tab = 'rotation' | 'tricks' | 'gear';
const TABS: Record<Tab, string> = { rotation: 'Rotation', tricks: 'Tricks', gear: 'Gear' };

export class Panel {
  private tab: Tab | null = null;
  private slot = 0;
  private info: SkillId = 'kindle';
  private discs: { root: HTMLButtonElement; cd: HTMLElement; num: HTMLElement; key: string }[] = [];
  private hintUntil = 0;
  private seen = new Set<Tab>();
  private lastGold = -1;
  private layout: Layout = 'tall';
  /** The panel is open only because there was room, not because the player asked. */
  private lent = false;

  constructor(face: HTMLElement, private get: () => State, onBoss: () => void, private save: () => void) {
    $('face').append(face);
    for (const t of Object.keys(TABS) as Tab[]) {
      const b = el('button', '', TABS[t]) as HTMLButtonElement;
      b.dataset.tab = t; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'sheet');
      b.onclick = () => { this.lent = false; this.open(this.tab === t && !this.wide ? null : t); };
      $('tabs').append(b);
    }
    $('boss').className = 'go';
    $('boss').onclick = () => { if (challenge(get())) { this.open(null); onBoss(); this.hint(''); } };
    for (let i = 0; i < 5; i++) {
      const cd = el('span', 'cd'), num = el('em'), root = el('button', 'skill') as HTMLButtonElement;
      this.discs.push({ root, cd, num, key: '' });
      root.onclick = () => {
        const s = get(), x = s.party[0].slots[i - 1];
        if (i === 0) this.hint(CORE.text, 3);
        else if (!x) { if (slotOpen(s, i - 1)) { this.slot = i - 1; this.open('rotation'); } else this.hint(`This slot opens at level ${SLOT_LEVELS[i - 1]}.`, 3); }
        else if (!tap(s, x.skill) && s.mode === 'fight') this.hint(`${SKILLS[x.skill].name} is not ready yet.`, 1.5);
      };
      $('skills').append(root);
    }
    this.open(null);
    this.arrange(layoutFor(innerWidth, innerHeight));
  }
  private get wide() { return roomy(this.layout); }

  /** Called on every resize. Folding the phone moves the furniture and touches nothing in the fight. */
  arrange(l: Layout) {
    const before = this.wide; this.layout = l; $('game').dataset.layout = l;
    if (this.wide && !this.tab) { this.lent = true; this.open('rotation'); }
    else if (before && !this.wide && this.lent) this.open(null);
  }

  hint(text: string, seconds = 6) { $('hint').textContent = text; $('hint').style.opacity = text ? '1' : '0'; this.hintUntil = performance.now() + seconds * 1000; }

  /** Said when whatever is being said has finished. */
  private queue(text: string, seconds: number) { if (performance.now() > this.hintUntil) this.hint(text, seconds); else this.waiting = [...this.waiting.slice(-2), [text, seconds]]; }
  private waiting: [string, number][] = [];

  open(t: Tab | null) {
    if (t === null && this.wide) t = this.tab ?? 'rotation';
    this.tab = t;
    if (t) this.seen.delete(t);
    for (const b of $('tabs').querySelectorAll('button')) b.setAttribute('aria-expanded', String(b.dataset.tab === t));
    $('sheet').hidden = !t;
    this.draw();
  }

  events(ev: Event[]) {
    const s = this.get();
    for (const e of ev) switch (e.t) {
      case 'level':
        if (e.unlocked.length) {
          this.hint(`Level ${e.level}. New: ${e.unlocked.join(' and ')}.`, 6);
          if (SKILL_IDS.some((k) => SKILLS[k].unlock === e.level)) this.seen.add('rotation');
          if (PASSIVE_IDS.some((k) => PASSIVES[k].unlock === e.level)) this.seen.add('tricks');
        } else if (SLOT_LEVELS.includes(e.level) || PASSIVE_LEVELS.includes(e.level)) this.hint(`Level ${e.level}. A new slot is open.`, 6);
        this.draw(); break;
      case 'bossReady': this.hint(`${FOES[bossFor(s.mile)].name} blocks the way. Challenge it when you are ready.`, 8); break;
      case 'down': this.hint(e.boss ? this.advice() : DOWN_NOTES[Math.floor(Math.random() * DOWN_NOTES.length)], e.boss ? 12 : 4); break;
      case 'mile': { const region = regionAt(e.mile), note = region !== regionAt(e.mile - 1) ? `${region.name}. ${region.quip}` : ROOM_NOTES[e.mile] ?? ''; if (note) this.queue(note, 5); break; }
      case 'relic': { const k = SKILLS[e.id]; this.queue(`${k.relic!.name}. “${k.relic!.said}” New skill: ${k.name}.`, 7); this.seen.add('rotation'); this.draw(); break; }
    }
  }

  /** After a lost boss fight, name the thing that was missing. */
  private advice() {
    const s = this.get(), foe = FOES[bossFor(s.mile)], mine = s.party[0].slots.filter((x, i) => x && slotOpen(s, i)).map((x) => x!.skill);
    if (foe.casts.some((c) => c.kind === 'channel') && !mine.includes('sand')) return `Its violet cast drains you. ${SKILLS.sand.name} breaks it.`;
    if (foe.casts.some((c) => c.kind === 'heavy') && !mine.includes('guard')) return `Its red cast is the killer. Put ${SKILLS.guard.name} in your rotation to block it.`;
    if (!mine.includes('snack')) return `So close. More gear would help, or a ${SKILLS.snack.name}.`;
    return 'So close. Tap a counter yourself for a longer stagger, or buy gear.';
  }

  away(a: Away) {
    const d = $<HTMLDialogElement>('away'), h = Math.floor(a.seconds / 3600), m = Math.floor((a.seconds % 3600) / 60);
    const dl = el('dl');
    for (const [k, v] of [['Foes beaten', short(a.kills)], ['Gold', short(a.gold)], ['Levels', `+${a.levels}`], ['Rooms', `+${a.miles}`]]) dl.append(el('dt', '', k), el('dd', '', v));
    const b = el('button', 'go', 'Back to business') as HTMLButtonElement; b.onclick = () => d.close();
    d.replaceChildren(el('h2', '', 'While you were away'), el('p', '', `The Merchant kept working for ${h ? `${h} h ` : ''}${m} min.`), dl, el('p', 'quip', 'You were gone. I kept a tab.'), b);
    if (!d.open) d.showModal();
    this.draw();
  }

  private act(ok: boolean) { if (ok) this.save(); this.draw(); }

  /** Rebuild the open sheet. Called on changes only, never per frame. */
  draw() {
    const s = this.get(), f = s.party[0], sheet = $('sheet'), top = sheet.scrollTop;
    if (!this.tab) return;
    sheet.replaceChildren();
    if (this.tab === 'rotation') {
      sheet.append(el('p', '', 'Read from the top. The first skill that may fire, does.'));
      f.slots.forEach((x, i) => {
        if (!slotOpen(s, i)) return;
        const row = el('div', `row${i === this.slot ? ' on' : ''}`), pick = el('div', 'icon');
        pick.append(x ? art(SKILL_ART[x.skill]) : '');
        const body = el('div');
        if (x && i !== this.slot) body.append(el('b', '', SKILLS[x.skill].name), el('small', '', RULES[x.rule]));
        else if (x) {
          body.append(el('b', '', SKILLS[x.skill].name));
          const sel = document.createElement('select');
          sel.id = `rule${i}`; sel.setAttribute('aria-label', `When to use ${SKILLS[x.skill].name}`);
          for (const r of SKILLS[x.skill].rules) sel.add(new Option(RULES[r], r, false, r === x.rule));
          sel.onchange = () => this.act(setRule(s, i, sel.value as Rule));
          sel.onclick = (e) => e.stopPropagation();
          body.append(sel);
        } else body.append(el('b', '', 'Empty slot'), el('small', '', 'Pick a skill below'));
        const nudge = el('div', 'nudge');
        for (const [d, sign, word] of [[-1, '▲', 'earlier'], [1, '▼', 'later']] as const) {
          const b = el('button', '', sign) as HTMLButtonElement, j = i + d;
          b.setAttribute('aria-label', `Move ${word}`); b.disabled = !(j in f.slots) || !slotOpen(s, j);
          b.onclick = (e) => { e.stopPropagation(); [f.slots[i], f.slots[j]] = [f.slots[j], f.slots[i]]; this.slot = j; this.act(true); };
          nudge.append(b);
        }
        row.append(el('span', 'n', `${i + 1}`), pick, body, i === this.slot ? nudge : '');
        row.tabIndex = 0; row.setAttribute('role', 'button'); row.setAttribute('aria-pressed', String(i === this.slot));
        row.onkeydown = (ev) => { if (ev.target === row && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); row.click(); } };
        row.onclick = () => { if (i === this.slot) return; this.slot = i; if (x) this.info = x.skill; this.draw(); };
        sheet.append(row);
      });
      const grid = el('div', 'grid'), k = SKILLS[this.info];
      for (const id of SKILL_IDS) {
        const open = unlocked(s, id), on = f.slots.some((x, i) => x?.skill === id && slotOpen(s, i)), ic = el('div', 'icon');
        ic.append(art(SKILL_ART[id]));
        const b = el('button', open ? '' : 'shut', ic, open ? SKILLS[id].name : SKILLS[id].relic ? (s.beaten?.[SKILLS[id].relic.from] || regionAt(s.mile).foes.includes(SKILLS[id].relic.from) || regionAt(s.mile).boss === SKILLS[id].relic.from ? `Beat ${FOES[SKILLS[id].relic.from].name.replace('The ', '')}` : 'Relic') : `Level ${SKILLS[id].unlock}`) as HTMLButtonElement;
        b.setAttribute('aria-pressed', String(on));
        b.onclick = () => { this.info = id; this.act(open && equip(s, this.slot, id)); };
        grid.append(b);
      }
      sheet.append(el('h2', '', `Put in slot ${this.slot + 1}`), grid,
        el('p', 'info', el('b', '', k.name), ' ', el('span', 'tag', k.tag), ` · ${k.cd} s cooldown${k.relic ? ` · ${k.relic.name}` : ''}`, document.createElement('br'), k.text), el('p', 'quip', k.quip));
    } else if (this.tab === 'tricks') {
      const open = PASSIVE_LEVELS.filter((_, i) => passiveOpen(s, i)).length;
      sheet.append(el('h2', '', 'Tricks of the trade'), el('p', '', open ? `Always on. You can use ${open === 1 ? 'one' : 'two'} at a time${open === 1 ? `, and two from level ${PASSIVE_LEVELS[1]}` : ''}.` : `Always on. The first opens at level ${PASSIVE_LEVELS[0]}.`));
      for (const id of PASSIVE_IDS) {
        const p = PASSIVES[id], can = s.level >= p.unlock, on = f.passives.includes(id), ic = el('div', 'icon'); ic.append(art(PASSIVE_ART[id as PassiveId]));
        const b = el('button', 'go', on ? 'Using' : can ? 'Use' : `Level ${p.unlock}`) as HTMLButtonElement;
        b.disabled = !can || !open; b.setAttribute('aria-pressed', String(on));
        b.onclick = () => this.act(togglePassive(s, id));
        const row = el('div', `row${on ? ' on' : ''}`, ic, el('div', '', el('b', '', p.name), el('small', '', p.text), el('small', 'quip', p.quip)), b);
        row.style.gridTemplateColumns = '44px minmax(0,1fr) auto';
        sheet.append(row);
      }
    } else {
      sheet.append(el('h2', '', 'Gear'), el('p', '', 'Gold makes it easier. A better rotation makes it shorter.'));
      const now: Record<GearId, string> = { blade: `${bladePower(s).toFixed(0)} blade power`, coat: `${maxHp(s)} health`, lantern: `${lanternPower(s).toFixed(0)} lantern power` };
      for (const id of Object.keys(GEAR) as GearId[]) {
        const cost = gearCost(s.gear[id]), b = el('button', 'go', `${short(cost)} gold`) as HTMLButtonElement;
        b.disabled = s.gold < cost; b.setAttribute('aria-label', `Improve ${GEAR[id].name} for ${cost} gold`);
        b.onclick = () => this.act(buyGear(s, id));
        sheet.append(el('div', 'row gear', el('div', '', el('b', '', `${GEAR[id].name} +${s.gear[id]}`), el('small', '', GEAR[id].text), el('small', '', now[id]), el('small', 'quip', GEAR[id].quip)), b));
      }
    }
    sheet.scrollTop = top;
  }

  /** Per-frame readouts: text and widths only. */
  frame() {
    const s = this.get(), f = s.party[0], e = s.enemy, full = maxHp(s);
    const w = (id: string, k: number) => { $(id).style.width = `${Math.max(0, Math.min(1, k)) * 100}%`; };
    const txt = (id: string, v: string) => { const n = $(id); if (n.textContent !== v) n.textContent = v; };
    w('hp', f.hp / full); txt('hpText', `${Math.ceil(f.hp)} / ${full}`); w('xp', s.xp / xpFor(s.level)); txt('level', `${s.level}`); txt('gold', short(s.gold)); txt('mile', placeName(s.mile));
    const pips = `${s.mile}:${s.kills}:${s.bossReady}`;
    if ($('pips').dataset.k !== pips) {
      $('pips').dataset.k = pips;
      $('pips').replaceChildren(...Array.from({ length: KILLS_PER_MILE + +isBossMile(s.mile) }, (_, i) => el('i', i === KILLS_PER_MILE ? `boss${s.bossReady ? ' on' : ''}` : s.bossReady || i < s.kills ? 'on' : '')));
    }
    $('boss').hidden = !s.bossReady || s.bossRun || s.mode === 'down' || (!!this.tab && !this.wide);
    if (s.bossReady) txt('boss', `Challenge ${FOES[bossFor(s.mile)].name}`);

    $('foe').hidden = !e;
    if (e) {
      const spec = FOES[e.id], c = e.cast ? spec.casts[e.cast.i] : null;
      txt('foeName', spec.name); w('foeHp', e.hp / e.maxHp); txt('foeText', short(Math.max(0, e.hp)));
      $('castbar').hidden = !c; $('foeNote').hidden = !!c; txt('foeNote', NOTES[e.id][s.beaten?.[e.id] ? 1 : 0]);
      if (c) { txt('castName', c.name); w('castFill', c.kind === 'heavy' ? 1 - e.cast!.left / c.time : e.cast!.left / c.time); $('castbar').className = `${c.kind}${c.kind === 'channel' || e.cast!.left <= 0.75 ? ' now' : ''}`; }
    }

    this.discs.forEach((d, i) => {
      const x = i ? f.slots[i - 1] : null, shut = i > 0 && (!x || !slotOpen(s, i - 1)), id = i === 0 ? 'core' : x?.skill;
      const key = `${shut ? (slotOpen(s, i - 1) ? 'empty' : 'shut') : id}`;
      if (d.key !== key) {
        d.key = key;
        const disc = el('span', 'disc');
        if (!shut) disc.append(art(SKILL_ART[id!]));
        disc.append(d.cd, d.num);
        d.root.replaceChildren(disc, el('small', '', shut ? (key === 'empty' ? 'Empty' : `Level ${SLOT_LEVELS[i - 1]}`) : i ? SKILLS[id as SkillId].name : CORE.name));
        d.root.setAttribute('aria-label', shut ? 'Empty slot' : i ? `Use ${SKILLS[id as SkillId].name} next` : CORE.name);
      }
      const left = shut || !i ? 0 : f.cds[id as SkillId] ?? 0, k = i ? left / (shut ? 1 : SKILLS[id as SkillId].cd) : 1 - f.energy / CORE.energy;
      d.cd.style.setProperty('--k', shut ? '0' : k.toFixed(3));
      const n = shut ? '' : i ? (left > 0.05 ? `${Math.ceil(left)}` : '') : '';
      if (d.num.textContent !== n) d.num.textContent = n;
      const c = e?.cast ? FOES[e.id].casts[e.cast.i] : null, open = left <= 0;
      const answer = !!c && open && ((id === 'guard' && c.kind === 'heavy' && e!.cast!.left < 0.75) || (id === 'sand' && c.kind === 'channel'));
      d.root.className = `skill${shut ? ' shut' : ''}${!shut && open && k <= 0 ? ' ready' : ''}${f.casting && f.casting.id === id ? ' cast' : ''}${i && f.queued === id ? ' queued' : ''}${answer ? ' answer' : ''}`;
    });

    const afford = (Object.keys(GEAR) as GearId[]).some((g) => s.gold >= gearCost(s.gear[g]));
    for (const b of $('tabs').querySelectorAll('button')) b.classList.toggle('dot', b.dataset.tab !== this.tab && (b.dataset.tab === 'gear' ? afford : this.seen.has(b.dataset.tab as Tab)));
    if (this.tab === 'gear' && this.lastGold !== s.gold) this.draw();
    this.lastGold = s.gold;
    if (this.hintUntil && performance.now() > this.hintUntil) { const n = this.waiting.shift(); if (n) this.hint(...n); else { $('hint').style.opacity = '0'; this.hintUntil = 0; } }
  }
}
