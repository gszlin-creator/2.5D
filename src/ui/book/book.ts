import './book.css';
import { cutAll, sign } from '../kit';
import { hang } from './art';
import { scenery } from './scene';

/* The pieces every page is built from. A page brings the words and says which piece they go on; how a piece looks and moves is decided here
   and in book.css, and nowhere else. The rules for using them are in GUIDELINE.md, under Interface. */
hang(); setTimeout(scenery, 0);

/** Build from markup. Everything passed in is our own text, never a player's. */
export const make = <T extends HTMLElement = HTMLElement>(html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as T; };
/** A bare button. `on` makes it one of several, pressed or not. */
export const but = (cls: string, html: string, go: () => void, on?: boolean) => { const b = make<HTMLButtonElement>(`<button type="button" class="${cls}"${on === undefined ? '' : ` aria-pressed="${on}"`}>${html}</button>`); b.onclick = go; return b; };

/** How deep a page is, and so what it is made of: 1 lacquer, 2 oak, 3 velvet, 4 night. Whatever leads down wears the colour of where it goes. */
export const level = (n: number) => `lv${Math.max(1, Math.min(4, n))}`;
/** A card's states: `his` he has it, `next` he can have it now, `no` not yet, and plain for anything else. `on` is added when it is in use. */
export type State = '' | 'his' | 'next' | 'no';

/** What a button does. `gold` is the one thing worth pressing, and no card has two; `plain` is anything else; `line` is plain on a cream card; `text` takes something back. */
export type Kind = 'gold' | 'plain' | 'line' | 'text';
/** A plaque: pressing it does something here. */
export const act = (kind: Kind, word: string, go: () => void, o: { note?: string; off?: boolean; label?: string } = {}) => {
  const b = but(`bk-do ${kind}`, `<span>${word}</span>${o.note ? `<small>${o.note}</small>` : ''}`, go); b.disabled = !!o.off; if (o.label) b.setAttribute('aria-label', o.label); return b;
};
/** A pennant: pressing it takes him somewhere. `here` hangs the cream one, for where he is already. */
export const flag = (word: string, go: () => void, o: { here?: boolean; off?: boolean; label?: string } = {}) => {
  const b = but(`bk-go${o.here ? ' here' : ''}${word.length > 2 ? ' small' : ''}`, `<span>${word}</span>`, go); b.disabled = !!(o.off || o.here); if (o.label) b.setAttribute('aria-label', o.label); return b;
};

/** One of several, side by side. */
export interface Choice { name: string; note?: string; on: boolean; /** Something new or worth having is behind it. */ ready?: boolean; go(): void }
const choices = (e: HTMLElement, list: Choice[]) => { for (const x of list) { const b = but('', `<span>${x.name}</span>${x.note ? `<small>${x.note}</small>` : ''}${x.ready ? stud : ''}`, x.go, x.on); if (x.ready) b.setAttribute('aria-label', `${x.name}${x.note ? `, ${x.note.replace(/<[^>]+>/g, '')}` : ''}, something to be had`); e.append(b); } return e; };
/** The gold diamond. It means one thing everywhere: there is something for him here. */
export const stud = '<i class="bk-stud" title="Something to be had"></i>';
/** A medal on the plate that says what kind of skill it is: a square sets something up, a diamond cashes it in, a shield answers a big move, a ring keeps him going. `gilt` frames one that is as good as it gets. */
const PLATES = { setup: 'k-setup', payoff: 'k-payoff', answer: 'k-answer', keep: 'k-keep' };
export const plate = (kind: keyof typeof PLATES, medal: string, gilt = false) => `<span class="bk-kind ${PLATES[kind]}${gilt ? ' gilt' : ''}">${medal}</span>`;
/** A seal: a state a foe can be left in. `lit` when something he has on answers it. With `go` it can be pressed. */
export const seal = (word: string, lit: boolean, go?: () => void) => { const cls = `bk-seal${lit ? ' lit' : ''}`; return go ? but(cls, `<span>${word}</span>`, go) : make(`<i class="${cls}">${word}</i>`); };
/** Folders in a drawer: the parts of what is on this page. */
export const folders = (label: string, list: Choice[], per = list.length) => choices(make(`<div class="bk-folders" role="group" aria-label="${label}" style="--per:${per}"></div>`), list);
/** Different ways to look at the same things, or a setting with a few values. `loose` lets them wrap, for a long list of words. */
export const ways = (label: string, list: Choice[], loose = false) => choices(make(`<div class="bk-ways${loose ? ' loose' : ''}" role="group" aria-label="${label}"></div>`), list);

/** A number he can set, from 1 to the most there is, by ones and by tens. */
export function steps(word: string, n: number, most: number, set: (n: number) => void) {
  const e = make(`<div class="bk-steps" role="group" aria-label="${word}"><p aria-live="polite">${word} <b>${n}</b></p></div>`), by = (k: number) => act('line', `${k < 0 ? '\u2212' : '+'}${Math.abs(k)}`, () => set(Math.max(1, Math.min(most, n + k))), { off: k < 0 ? n <= 1 : n >= most, label: `${word}: ${Math.abs(k)} ${k < 0 ? 'less' : 'more'}` }), ten = most > 10;
  e.prepend(...(ten ? [-10, -1] : [-1]).map(by)); e.append(...(ten ? [1, 10] : [1]).map(by)); return e;
}

/** The strip across the top of every page. The way back is always its left corner, and says where it goes; then the page's name, or its parts; then what there is to spend; and on the first page of a menu, the glass that finds anything, in the other corner. */
export function strip(o: { /** Where back goes, how deep that is (0 is the fight), and how. */ back?: { to: string; level: number; go(): void }; level: number; title?: string; /** Hang the page's name beside the way back as a ribbon, always in sight, so the corner reads as the way down to here. */ here?: boolean; parts?: { label: string; list: Choice[] }; count?: { n: number | string; word: string }[]; seek?(): void }) {
  const e = make(`<nav class="bk-strip ${level(o.level)}"></nav>`);
  if (o.back) { const b = but(`bk-back ${o.back.level ? level(o.back.level) : 'out'}`, `<i></i><span>${o.back.to}</span>`, o.back.go); b.setAttribute('aria-label', o.back.level ? `Back to ${o.back.to}` : 'Back to the fight'); e.append(b); }
  if (o.title) e.append(make(`<h2${o.here ? ' class="bk-here"' : ''}>${o.title}</h2>`)); if (o.parts) e.append(choices(make(`<div role="group" aria-label="${o.parts.label}"></div>`), o.parts.list));
  for (const c of o.count ?? []) e.append(make(`<p class="bk-count${+c.n === 0 ? ' none' : ''}"><b>${c.n}</b> ${c.word}</p>`));
  if (o.seek) { const b = but('bk-find', '<i></i>', o.seek); b.setAttribute('aria-label', 'Find anything'); e.append(b); } return e;
}
/** The picture at the head of every page, straight under the strip: where he is, painted, with its name on a ribbon and his word on it below.
    `who` is him, on the first page of a tab; anything else is a medal, the same one that was pressed to get here. It goes up with the page; the strip stays. */
export function front(title: string, say: string, who: HTMLElement | string) {
  const him = typeof who !== 'string', e = make(`<header class="bk-front${him ? ' his' : ''}"><div class="bk-scene"><i class="bk-sun"></i><span class="bk-who">${him ? '' : `<canvas class="chip bare" data-id="${who}" data-state="ready"></canvas>`}</span>${him ? '<i class="bk-moon"></i>' : ''}<div class="slab bk-ribbon${title.length > 7 ? ' long' : ''}" data-fill="var(--green)" data-key="var(--bone)">${sign(title)}</div></div>${say ? `<p>${say}</p>` : ''}</header>`);
  if (him) e.querySelector('.bk-who')!.append(who); cutAll(e);
  // once the ribbon has gone up with the page, the strip says its name instead
  new IntersectionObserver(([x]) => e.closest('.page:has(> .bk-strip), .pages, .k-page, #sheet')?.querySelector('.bk-strip')?.classList.toggle('bk-named', !x.isIntersecting && e.isConnected)).observe(e.querySelector('.bk-ribbon')!); return e;
}
/** The parts of a page that has a name of its own in the strip: a second strip under the first. */
export const parts = (label: string, list: Choice[], n: number) => choices(make(`<div class="bk-parts ${level(n)}" role="group" aria-label="${label}"></div>`), list);

/** A heading between groups, with how many there are of it if that is worth knowing. */
export const head = (text: string, note = '') => make(`<h3><span>${text}</span>${note ? `<small>${note}</small>` : ''}</h3>`);
/** A line or two in the page's own voice. */
export const note = (text: string) => make(`<p class="bk-note">${text}</p>`);
/** How far along something is, from 0 to 1. */
export const bar = (k: number) => `<span class="bk-bar"><s style="width:${Math.max(0, Math.min(1, k)) * 100}%"></s></span>`;

let told = 0;
/** Says what has just been done, at the top of a page, and offers to take it back. */
export function tell(host: HTMLElement, text: string, undo?: () => void) {
  hushed(); const e = make(`<div class="bk-said" role="status"><span>${text}</span></div>`); if (undo) e.append(act('plain', 'Undo', () => { undo(); e.remove(); })); host.append(e); clearTimeout(told); told = window.setTimeout(() => e.remove(), 5000);
}
export const hushed = () => document.querySelectorAll('.bk-said').forEach((e) => e.remove());

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The one way between levels: down through the thing he pressed, or back out into it. `fresh` is the page that comes, `old` the one that goes, already out of the way in `host`. */
export function plunge(host: HTMLElement, fresh: HTMLElement[], old: HTMLElement, way: 'dive' | 'rise', at: { x: number; y: number }) {
  const from = (e: HTMLElement) => { const r = e.getBoundingClientRect(); e.style.setProperty('--ex', `${at.x - r.left}px`); e.style.setProperty('--ey', `${at.y - r.top}px`); };
  old.classList.remove('bk-dive', 'bk-rise', 'bk-swap'); old.classList.add('bk-gone', `bk-${way}`); old.inert = true; old.setAttribute('aria-hidden', 'true'); host.classList.add('bk-moving'); from(old);
  for (const e of fresh) { from(e); e.classList.add(`bk-${way}`); }
  setTimeout(() => { old.remove(); for (const e of fresh) e.classList.remove(`bk-${way}`); if (!host.querySelector(':scope > .bk-gone')) host.classList.remove('bk-moving'); }, 320);
}
/** A page that has just been opened: its cards unroll one after another, as far as can be seen. */
export function unroll(page: HTMLElement) {
  if (still()) return; page.querySelectorAll<HTMLElement>(':is(.bk-card, .item, .bk-tile)').forEach((e, i) => { if (i < 9) e.style.setProperty('--n', `${i}`); }); page.classList.remove('bk-open'); void page.offsetWidth; page.classList.add('bk-open'); setTimeout(() => page.classList.remove('bk-open'), 900);
}
