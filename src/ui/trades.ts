import { type Glyph, find, shot, tally } from './kit';
import { type Node, drawRoot } from './roots';
import { FOES, JOBS, WEAPONS, type WeaponId, type WorkId } from '../sim/data';
import { type State, jobAimAt, alteredOf, canMake, findsOf, handOf, jobMarks, jobOf, nextFind, ownedOf, priceOf, rule, spare, spotOf, spotOpen, jobSteps, stepsTo, uproot } from '../sim/engine';
import { ALTERS, COOK, FINDS, type FindId, type Knot, type KnotId, type Make, ROOTS, SPOTS, SPOT_IDS, type SpotId, SUPPERS, knotOf, wayTo } from '../sim/work';

/* One page for each job: where to do it, what comes of it, and its root. Everything a job brings home says what it is for, and the
   button beside it goes there. Holds no rules. */
const make = <T extends HTMLElement = HTMLElement>(html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as T; };
export interface Hands { get(): State; act(ok: boolean): void; redraw(top?: boolean): void; /** Off to a place of work, behind the curtain. */ go(id: SpotId): void; want(m: Make): void; sheet: HTMLElement }

const ICO: Record<KnotId, Glyph> = { patience: 'forage', wrists: 'fish', keepnet: 'sack', small: 'change', lunch: 'snack', seconds: 'coat', bait: 'bite', elbow: 'dig', crack: 'pick', cart: 'junk', props: 'grave', gravel: 'sand', shored: 'guard', digsin: 'boss', fiddle: 'tinker', glow: 'kindle', offcuts: 'sock', two: 'rummage', repairs: 'gale', straps: 'hook', string: 'reel' };
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
export const nameOf = (m: Make) => (m.what === 'supper' ? SUPPERS[m.id]!.name : `${ALTERS[m.id]!.name} ${WEAPONS[m.weapon].name}`);
/** What still has to be got for something. */
export function lacks(s: State, m: Make) {
  const p = priceOf(s, m), out: string[] = [], grub = p.grub - (s.grub ?? 0), scrap = p.scrap - (s.scrap ?? 0), finds = p.finds - findsOf(s, m.id);
  if (finds > 0) out.push(finds === 1 ? `1 ${FINDS[m.id].name}` : `${finds} ${plural(m.id)}`); if (grub > 0) out.push(`${grub} grub`); if (scrap > 0) out.push(`${scrap} scrap`);
  return out.join(' and ');
}
export const plural = (id: FindId) => (id === 'penny' ? 'Old Pennies' : `${FINDS[id].name}s`);
const use = (id: FindId): { job: string; name: string } => (SUPPERS[id] ? { job: 'Cook', name: SUPPERS[id]!.name } : { job: 'Fit', name: ALTERS[id]!.name });

export class Trades {
  job: WorkId | null = null; private knot: KnotId | null = null; private weapon: WeaponId | null = null;
  constructor(private h: Hands) {}
  open(job: WorkId | null) { this.job = job; this.knot = null; }

  page(body: HTMLElement, s: State) {
    const job = this.job!, top = make(`<div class="jobbar"><button class="aimed back">All jobs</button><b>${JOBS[job].name}</b>${tally(jobMarks(s, job))}</div>`);
    top.querySelector<HTMLButtonElement>('.back')!.onclick = () => { this.open(null); this.h.redraw(true); }; body.append(top);
    if (job === 'tinker') this.bench(body, s); else this.places(body, s, job);
    this.root(body, s, job);
  }

  /** Three pictures. One tap and he is there. */
  private places(body: HTMLElement, s: State, job: WorkId) {
    const here = spotOf(s, job), at = jobOf(s) === job, all = make('<div class="spots" role="group" aria-label="Where"></div>');
    for (const id of SPOT_IDS.filter((k) => SPOTS[k].job === job)) {
      const p = SPOTS[id], open = spotOpen(s, id), on = at && here === id, f = p.find!;
      const b = make<HTMLButtonElement>(`<button class="spot${on ? ' on' : ''}" aria-pressed="${on}" ${open ? '' : 'disabled'}>${shot(id)}<b>${p.name}</b><span>${open ? `${find(f)}${FINDS[f].name}` : `Beat ${FOES[p.after!].name.replace('The ', 'the ')}`}</span><i>${open ? (on ? 'Here now' : 'Go') : 'Shut'}</i></button>`);
      b.onclick = () => { if (!on) this.h.go(id); }; all.append(b);
    }
    body.append(all);
    for (const id of SPOT_IDS.filter((k) => SPOTS[k].job === job && spotOpen(s, k))) {
      const f = SPOTS[id].find!, u = use(f), have = findsOf(s, f), left = nextFind(s, id);
      const e = make(`<div class="yield">${find(f)}<p><b>${have ? `${have} ` : ''}${have > 1 ? plural(f) : FINDS[f].name}</b> ${have ? 'in the sack' : `in ${count(left, job === 'dig' ? 'load' : 'haul')}`}<small>For ${u.name}: ${(SUPPERS[f] ?? ALTERS[f])!.text}</small></p><button class="aimed">${u.job}</button></div>`);
      e.querySelector('button')!.onclick = () => { this.open('tinker'); this.h.redraw(true); this.h.sheet.querySelector(`[data-for=${f}]`)?.scrollIntoView({ block: 'center' }); }; body.append(e);
    }
  }

  /** The pot and the bench: what can be made, what it takes, and what is missing. */
  private bench(body: HTMLElement, s: State) {
    const now = s.making, line = (m: Make, open: boolean) => {
      const it = (m.what === 'supper' ? SUPPERS[m.id] : ALTERS[m.id])!, p = priceOf(s, m), busy = !!now && now.what === m.what && now.id === m.id && (m.what === 'supper' || (now.what === 'alter' && now.weapon === m.weapon)), eaten = m.what === 'supper' ? s.suppers?.find((x) => x.id === m.id)?.left : 0, on = m.what === 'alter' && alteredOf(s, m.weapon).includes(m.id), can = open && canMake(s, m), have = findsOf(s, m.id);
      const [word, cls] = busy ? ['Busy', ' on'] : on ? ['On it', ' on'] : !open ? ['Later', ' no'] : can ? [m.what === 'supper' ? 'Cook' : 'Fit', ''] : ['Get it', ''];
      const needs = [`${have < p.finds ? `<u>${have} of ${p.finds}</u>` : p.finds} ${p.finds === 1 ? FINDS[m.id].name : plural(m.id)}`, p.grub ? ((s.grub ?? 0) < p.grub ? `<u>${s.grub ?? 0} of ${p.grub}</u> grub` : `${p.grub} grub`) : (s.scrap ?? 0) < p.scrap ? `<u>${s.scrap ?? 0} of ${p.scrap}</u> scrap` : `${p.scrap} scrap`].join(', ');
      const note = busy ? `${now!.done} of ${now!.paid.blows} ${m.what === 'supper' ? 'stirs' : 'blows'}` : eaten ? `Eaten. Lasts ${count(eaten, 'more fight')}` : on ? 'He is using it' : open ? needs : `Beat ${FOES[SPOTS[FINDS[m.id].from].after!].name.replace('The ', 'the ')} first`;
      const e = make(`<div class="slab item trade" data-for="${m.id}" data-cut="a" data-wedge="112" data-alt="${cls === ' on' ? 'var(--green)' : 'var(--soot2)'}" data-x="${cls === ' no' ? '#6d6350' : '#f1e6cc'}"><span class="ico">${find(m.id)}</span><div><b>${it.name}</b><span class="uses">${it.text}</span><span class="stat">${note}</span></div><button class="price word${cls}" ${busy || on || !open ? 'disabled' : ''} aria-label="${word}: ${it.name}">${word}</button></div>`);
      e.querySelector<HTMLButtonElement>('.price')!.onclick = () => this.h.want(m); body.append(e);
    };
    body.append(make(`<div class="lead">${shot('bell')}<p><b>${SPOTS.bell.name}</b>${rule(s, 'seconds') ? 'Two suppers' : 'One supper'} at a time. Each lasts ${COOK.lasts} fights, and suits some skills more than others.</p></div>`));
    for (const id of Object.keys(SUPPERS) as FindId[]) line({ what: 'supper', id }, spotOpen(s, FINDS[id].from));
    const mine = ownedOf(s), w = this.weapon && mine.includes(this.weapon) ? this.weapon : handOf(s), pick = make<HTMLSelectElement>(`<select aria-label="Weapon to alter">${mine.map((k) => `<option value="${k}" ${k === w ? 'selected' : ''}>${WEAPONS[k].name}</option>`).join('')}</select>`);
    pick.onchange = () => { this.weapon = pick.value as WeaponId; this.h.redraw(); };
    const lead = make(`<div class="lead">${shot('den')}<p><b>${SPOTS.den.name}</b>${rule(s, 'two') ? 'Two alterations' : 'One alteration'} to a weapon, at work while he holds it.</p></div>`); lead.querySelector('p')!.append(pick); body.append(lead);
    for (const id of Object.keys(ALTERS) as FindId[]) line({ what: 'alter', id, weapon: w }, spotOpen(s, FINDS[id].from));
  }

  // ---- what the job has taught him
  private root(body: HTMLElement, s: State, job: WorkId) {
    const R = ROOTS[job], left = spare(s, job), aim = s.jobAim?.[job], way = new Set(aim ? wayTo(aim).map((k) => k.id) : []), full = (k: Knot) => jobSteps(s, k.id) >= k.steps.length, any = R.knots.some((k) => jobSteps(s, k.id));
    body.append(make(`<h3>What it has taught him</h3>`));
    const top = make(`<div class="purseline"><p><b class="pts">${left}</b> ${left === 1 ? 'mark' : 'marks'} to spend</p></div>`);
    if (aim) { const b = make<HTMLButtonElement>(`<button class="aimed">Growing towards <u>${knotOf(aim)!.knot.name}</u></button>`); b.onclick = () => this.choose(aim); top.append(b); }
    else if (any) { const b = make<HTMLButtonElement>(`<button class="aimed" ${s.bossRun ? 'disabled' : ''}>Take it all back</button>`); b.onclick = () => this.h.act(uproot(s, job)); top.append(b); }
    body.append(top);
    const X = { trunk: 0, watch: -0.82, fight: 0.82 }, deep = (k: Knot): number => (k.needs ? deep(knotOf(k.needs)!.knot) + 1 : 0);
    const nodes: Node[] = R.knots.map((k) => ({ id: k.id, name: k.name, ico: ICO[k.id], x: X[k.side], y: deep(k), needs: k.needs ? [k.needs] : [], steps: k.steps.length, taken: jobSteps(s, k.id), big: !!k.price, open: !full(k) && (!k.needs || full(knotOf(k.needs)!.knot)), way: way.has(k.id), aim: aim === k.id }));
    const st = getComputedStyle(body), e = drawRoot(Math.floor(body.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight)), nodes, this.knot, (id) => this.choose(this.knot === id ? null : id));
    e.append(make(`<span class="side l">${R.watch}<small>pays when you tap</small></span>`), make(`<span class="side r">${R.fight}<small>pays in a fight</small></span>`)); body.append(e);
    if (this.knot) { this.h.sheet.append(this.card(s, knotOf(this.knot)!.knot)); requestAnimationFrame(() => this.show()); }
  }
  private choose(id: KnotId | null) { this.knot = id; this.h.redraw(); }
  /** Bring the chosen knot clear of its card. */
  private show() { const b = this.h.sheet.querySelector<HTMLElement>('.body'), k = b?.querySelector<HTMLElement>('.knot[aria-pressed=true]'), c = this.h.sheet.querySelector<HTMLElement>('.knotcard'); if (!b || !k || !c) return; const y = k.getBoundingClientRect(), room = c.getBoundingClientRect().top - 14, high = b.getBoundingClientRect().top + 20; if (y.bottom > room) b.scrollTop += y.bottom - room; else if (y.top < high) b.scrollTop -= high - y.top; }
  private card(s: State, k: Knot) {
    const n = jobSteps(s, k.id), done = n >= k.steps.length, need = stepsTo(s, k.id), job = knotOf(k.id)!.job, left = spare(s, job), aim = s.jobAim?.[job] === k.id;
    const e = make(`<section class="slab item knotcard" data-cut="a"><button class="shut" aria-label="Close">Close</button><b>${k.name}</b><ol>${k.steps.map((t, i) => `<li class="${i < n ? 'has' : ''}">${t}</li>`).join('')}</ol>${k.price ? `<p class="cost">The price: ${k.price}</p>` : ''}<div class="acts"></div></section>`);
    e.querySelector<HTMLButtonElement>('.shut')!.onclick = () => this.choose(null);
    const row = e.querySelector('.acts')!;
    if (done) row.append(make('<span class="stat">All his.</span>'));
    else if (aim) row.append(make(`<span class="stat">He is growing towards this. ${count(need - left, 'more mark')} to go.</span>`));
    else { const b = make<HTMLButtonElement>(`<button class="loud">${left >= need ? `Take it: ${count(need, 'mark')}` : left > 0 ? `Grow this way: ${count(need, 'mark')}, he has ${left}` : `Grow this way: ${count(need, 'mark')}`}</button>`); b.onclick = () => this.h.act(jobAimAt(s, k.id)); row.append(b); }
    return e;
  }
}
/** What the Jobs list says a job is up to. */
export const standing = (s: State, job: WorkId) => {
  if (job !== 'tinker') { const id = spotOf(s, job); return { name: SPOTS[id].name, note: `${FINDS[SPOTS[id].find!].name} in ${count(nextFind(s, id), job === 'dig' ? 'load' : 'haul')}` }; }
  const m = s.making; return m ? { name: nameOf(m), note: `${m.done} of ${m.paid.blows} done` } : { name: 'The pot and the bench', note: 'Suppers and alterations' };
};
