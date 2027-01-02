import THINGS from './sack-pictures.json';
import type { FormId, MoveId } from '../sim/cards';
import { ITEMS, type ItemId } from '../sim/hoard';
import type { SkillId, WeaponId, GearId, JobId } from '../sim/data';
import { Sheet } from './look/dots';
import { type Board, type DiscState, type Role, look, place, seedOf, under } from './look';
import { MINOR } from './look/words';
import { bigIcon, learnIcons } from './look/icons';
import PICS from './look/pictures.json';
import PLACES from './look/job-pictures.json';
import type { FindId, KeepId, SpotId } from '../sim/work';
import type { KeepsakeId } from '../sim/keepsakes';
import { cue } from '../sound';

/* The kit. Cobbled together, but by someone with a sharp cleaver and a good eye: straight cuts from a few set
   angles, crisp outlines, and a few big fixings that each mean something. Everything is drawn here, so it stays
   sharp on any screen and needs no image files. */

const ROLES: Record<string, Role> = { 'var(--green)': 'hot', 'var(--bone)': 'card', 'var(--bone2)': 'card', 'var(--soot2)': 'dim', 'var(--red)': 'heavy', 'var(--violet)': 'channel' };
/** Draw the board behind a `.slab`, from its data attributes: fill (what it is for), key (the one loud thing), point (it
    sticks out to the right), wedge and alt (a second piece joined on, for a price), frac (his health instead). */
export function cut(e: HTMLElement) {
  const D = look.dot, bleed = look.bleed, w = Math.round(e.offsetWidth / D), h = Math.round(e.offsetHeight / D), d = e.dataset; if (!w || d.fill === 'transparent') { if (w) e.querySelector(':scope > canvas.cut')?.remove(); return; }
  const tag = look.snug && d.wedge ? e.querySelector<HTMLElement>(':scope > .price') : null;
  const s = new Sheet(w + bleed * 2 + Math.round(+(d.point ?? 0) * 1.2 / D), h + bleed * 2), what: Board['what'] = e.classList.contains('title') || e.classList.contains('bk-ribbon') ? 'title' : d.tab ? 'tab' : e.classList.contains('row') ? 'row' : e.classList.contains('item') || e.classList.contains('twist') ? 'card' : 'button';
  if (d.frac) look.health(s, w, h, +d.frac);
  else look.board(s, { w, h, what, loud: !!d.key, role: ROLES[d.fill ?? 'var(--bone)'] ?? 'card', point: +(d.point ?? 0) / D, side: Math.round((tag ? tag.offsetWidth + 12 : +(d.wedge ?? 0)) / D), sideRole: d.alt === 'var(--green)' ? 'hot' : d.x === '#6d6350' ? 'dim' : 'coin', seed: seedOf((d.tab ?? '') + (e.querySelector('b, h2')?.textContent ?? '') + what), n: +(e.style.getPropertyValue('--n') || { rotation: 0, gear: 1, jobs: 2 }[d.tab ?? ''] || 0) });
  place(under(e), s);
}
const fit = new ResizeObserver((es) => es.forEach((e) => cut(e.target as HTMLElement)));
export function cutAll(root: HTMLElement) { root.querySelectorAll<HTMLElement>('.slab').forEach((e) => fit.observe(e)); root.querySelectorAll<HTMLCanvasElement>('canvas.chip').forEach(chip); }

/** One soot picture on a scrap of bone. `var(--cut)` is the scrap showing through. */
const HOLE = 'fill="var(--cut,#f1e6cc)"', LINE = 'fill="none" stroke="var(--cut,#f1e6cc)"';
const COAT = `<path d="M17 3h14l12 8 2 17-7 1-1-8v24H11V21l-1 8-7-1 2-17z"/><path d="M24 9v36" ${LINE} stroke-width="2"/><path d="M14 30h7v7h-7zM28 17h6v6h-6z" ${HOLE}/>`;
const CLEAVER = `<path d="M3 6h31l3 4-3 3 3 3v11H14l-3-3-3 2-5-4z"/><path d="M32 29h6l7 13-6 4z"/><circle cx="30" cy="12" r="2.4" ${HOLE}/>`;
const LAMP = `<path d="M19 8a5 5 0 0 1 10 0h-3a2 2 0 0 0-4 0zM14 10h20l3 7H11zM13 19h22l-2 18H15zM12 39h24v4H12z"/><path d="M24 22c5 6 4 12 0 13-4-1-5-7 0-13z" ${HOLE}/>`;
const SACK = `<path d="M15 3l5 4 4-4 4 4 5-4-3 11H18zM17 17h14c8 6 12 13 12 19 0 7-7 10-19 10S5 43 5 36c0-6 4-13 12-19z"/>`;
export type Glyph = SkillId | GearId | JobId | WeaponId | 'junk' | 'core' | 'boss' | FormId | MoveId | 'goblin' | 'places';
const G: Record<Glyph, string> = {
  goblin: `<path d="M1 12l14 5c5-6 13-6 18 0l14-5-10 15c0 10-7 17-13 17S11 37 11 27z"/><path d="M15 25l7 3-6 2zM33 25l-7 3 6 2zM16 35h16l-3 3-2-2-3 3-3-3-2 2z" ${HOLE}/>`,
  places: `<path d="M4 46V22C4 9 13 2 24 2s20 7 20 20v24z"/><path d="M12 46V24c0-9 5-14 12-14s12 5 12 14v22z" ${HOLE}/><path d="M17 46V25c0-6 3-9 7-9s7 3 7 9v21z"/><path d="M27 30h3v5h-3z" ${HOLE}/>`,
  hob: `<path d="M10 20C10 9 16 3 24 3s14 6 14 17l9-6-6 14c0 11-8 18-17 18S7 39 7 28L1 14z"/><path d="M10 17h28v3H10zM13 24l8 3-7 3zM35 24l-8 3 7 3zM15 36h18v3H15z" ${HOLE}/><path d="M17 38l1-9 4 9zM31 38l-1-9-4 9z"/>`,
  fomor: `<path d="M9 14C5 11 3 6 4 0c4 5 8 6 13 6h14c5 0 9-1 13-6 1 6-1 11-5 14l5 14-3 18H7L4 28z"/><path d="M10 19h28l-3 5-8-1-3 3-3-3-8 1zM13 27l8 1-6 3zM35 27l-8 1 6 3zM12 36h24l-2 5-3-3-3 4-4-4-4 4-3-4-3 3z" ${HOLE}/>`,
  wait: `<path d="M7 5l19-2 15 13-6 13-14-6L8 45l-6-3 12-24z"/><path d="M37 32l8-3 1 3-8 3zM35 38l9 3-1 3-9-3z"/>`,
  belly: `<circle cx="24" cy="25" r="20"/><circle cx="24" cy="31" r="3" ${HOLE}/><path d="M10 17c4 4 8 5 14 5s10-1 14-5" ${LINE} stroke-width="2.6"/>`,
  stamp: `<path d="M13 2h17v22c8 2 15 6 15 14H13z"/><path d="M1 41h46v5H1zM31 31v7M37 32v6" /><path d="M31 30v8M37 31v7" ${LINE} stroke-width="2.2"/>`,
  sit: `<path d="M5 9h38c6 15 0 31-11 31-4 0-7-2-8-5-1 3-4 5-8 5C5 40-1 24 5 9z"/><path d="M24 15v19" ${LINE} stroke-width="3"/><path d="M4 44h40v3H4z"/>`,
  slam: `<path d="M3 8h17v22H6l-3-5zM28 8h17v17l-3 5H28z"/><path d="M8 9v9M14 9v9M34 9v9M40 9v9" ${LINE} stroke-width="2.2"/><path d="M8 46l4-11 5 7 7-10 7 10 5-7 4 11z"/>`,
  lift: `<path d="M24 1l14 14h-8v12H18V15h-8zM3 25l8 4v7h26v-7l8-4-3 18-7 4H13l-7-4z"/>`,
  beat: `<path d="M13 12h22l4 14-6 15H15L9 26z"/><path d="M24 14v25M15 25h18" ${LINE} stroke-width="2.4"/><path d="M5 12L1 26l4 14h3L4 26 8 12zM43 12l4 14-4 14h-3l4-14-4-14z"/>`,
  fight: `<path d="M12 9c4-5 8-3 9 0 3-3 7-2 8 1 3-2 7 0 7 4 4 0 6 3 5 8l-3 12v11H15V34C8 31 5 25 7 19c1-4 3-6 5-10z"/><path d="M21 9l1 10M29 10v9M36 14l-2 7M9 23c5-3 12-3 15 1s-1 8-6 7" ${LINE} stroke-width="2.4"/>`,
  forage: `<path d="M2 25C9 13 22 11 33 21l12-9-3 13 4 12-13-7C22 39 9 37 2 25z"/><circle cx="12" cy="23" r="2.8" ${HOLE}/><path d="M19 17c4 5 4 11 0 16" ${LINE} stroke-width="2.4"/>`,
  dig: '<path d="M3 17C13 5 31 1 46 9l-1 5c-6-2-11-2-15-1l4 5-5 5-6-6C15 20 9 21 5 23z"/><path d="M21 17l6 6L10 45l-7-6z"/>',
  cook: `<path d="M4 19h40v5h-3l-3 17c-1 3-3 4-6 4H16c-3 0-5-1-6-4L7 24H4z"/><path d="M13 28l2 11" ${LINE} stroke-width="2.6"/><path d="M31 1l5 2-7 15h-5zM12 15c-4-5 3-7 0-13 6 3 7 8 4 13z"/>`,
  tinker: '<path d="M13 5h21l9 8-4 4-6-4v7H13z"/><path d="M19 20h9l2 25h-13z"/>',
  core: LAMP, lantern: LAMP, blade: CLEAVER, coat: COAT, cleaver: CLEAVER, sack: SACK,
  junk: `<path d="M8 3h11l1 17 11 5c4 2 5 5 4 9H6z"/><path d="M8 26h11" ${LINE} stroke-width="2.4"/><path d="M31 3l12 3-3 14-9-2z"/><path d="M3 37l42 2-4 7H8z"/>`,
  spade: '<path d="M39 1l8 8-4 4-2-2-14 14-4-4L37 7l-2-2z"/><path d="M17 17l14 14-9 12C16 47 8 47 2 46 1 40 1 32 5 26z"/>',
  hook: '<path d="M44 1l3 3-25 26-4-4z"/><path d="M20 22l6 6-3 4c4 5 1 13-7 14C7 47 1 40 3 31l6 2c-1 5 2 8 6 7 3-1 4-4 1-6l-5-5z"/><path d="M15 26L2 17l5 14z"/>',
  sock: `<path d="M18 1l12 2-2 20 13 9c6 5 5 14-3 14-12 1-24-2-26-11C11 27 17 13 18 1z"/><path d="M17 9l12 2M15 17l13 2" ${LINE} stroke-width="2.6"/><circle cx="25" cy="35" r="4.4" ${HOLE}/><circle cx="35" cy="38" r="3.6" ${HOLE}/>`,
  club: '<path d="M4 47l-4-4 18-21C17 12 25 2 35 1c8 0 13 6 12 13-1 10-11 17-21 16z"/><path d="M19 8l-9-6 5 11zM14 20L3 17l9 8zM44 25l2 11-8-8zM31 31l-1 12-5-11zM28 3l1-3 4 2z"/>',
  pick: '<path d="M3 17C13 5 31 1 46 9l-1 5c-6-2-11-2-15-1l4 5-5 5-6-6C15 20 9 21 5 23z"/><path d="M21 17l6 6L10 45l-7-6z"/>',
  fish: `<path d="M47 3L36 20C32 34 22 42 5 45l-4-3 7-4-6-3C6 20 15 12 28 11z"/><path d="M33 3l11 11 3-11z"/><circle cx="12" cy="33" r="2.4" ${HOLE}/><path d="M18 26c4 2 6 5 6 9" ${LINE} stroke-width="2.4"/>`,
  grave: `<path d="M16 3h13l6 6v23H11V9z"/><path d="M20 10h4v4h4v4h-4v8h-4v-8h-4v-4h4z" ${HOLE}/><path d="M2 46c2-8 9-12 22-12s20 4 22 12z"/>`,
  reel: `<path d="M30 2h6v17c0 14-5 26-16 26C10 45 4 38 4 28l-3 2L8 15l10 12-6-1c0 7 3 11 8 11 7 0 10-7 10-18z"/><path d="M40 6l7 7-7 7zM40 24l7 7-7 7z"/>`,
  change: `<circle cx="15" cy="33" r="13"/><circle cx="33" cy="14" r="11"/><path d="M12 26h6v14h-6zM30 8h6v12h-6z" ${HOLE}/><path d="M34 31l12-4-3 8 4 6-12 2z"/>`,
  nail: `<path d="M2 13L13 2l6 6-4 4 30 30 1 5-5-1-30-30-4 4z"/><path d="M22 19l3 3M31 28l3 3" ${LINE} stroke-width="2.2"/>`,
  low: `<path d="M15 2h14v23l13 7c5 3 4 11-1 11H9c-3 0-4-3-3-6z"/><path d="M16 9h12M16 16h12" ${LINE} stroke-width="2.4"/><path d="M36 3l2 6 6 1-5 4 1 6-5-3-5 3 1-6-4-4 6-1z"/>`,
  keep: '<path d="M9 5a6 6 0 0 1 9 5l16 16a6 6 0 1 1 5 9 6 6 0 1 1-9 5L14 24a6 6 0 1 1-5-9 6 6 0 0 1 0-10z"/>',
  straw: `<path d="M3 46l-3-4 15-17 7 6z"/><path d="M28 20l-7-6L33 2c7-2 13 3 12 10z"/><path d="M17 16l7 2-4 4 8 1-5 6" ${LINE} stroke-width="2.4"/>`,
  rat: `<path d="M4 35c0-9 7-15 16-15 4 0 7 1 10 3l6-7 2 8 8 6-3 5H32c-2 5-7 7-14 7-9 0-14-3-14-7z"/><circle cx="37" cy="28" r="1.9" ${HOLE}/><path d="M17 20v-8h-5V3h14v9h-5v8z"/><path d="M16 6h6" ${LINE} stroke-width="2.4"/>`,
  glue: `<path d="M9 14h30v6h-3l3 22c0 3-2 5-5 5H14c-3 0-5-2-5-5l3-22H9z"/><path d="M30 1l5 2-7 13h-5z"/><path d="M15 27c3 3 6 3 9 0s6-3 9 0" ${LINE} stroke-width="2.6"/>`,
  eggs: `<path d="M13 8c5 0 9 7 9 14s-4 11-9 11-9-4-9-11S8 8 13 8zM33 15c6 0 11 8 11 16s-5 13-11 13-11-5-11-13 5-16 11-16z"/><path d="M27 29l4 3 3-4 4 4" ${LINE} stroke-width="2.4"/><path d="M12 2c2 2-2 3 0 5M20 1c2 2-2 3 0 5" stroke="currentColor" fill="none" stroke-width="2"/>`,
  wrong: `<path d="M19 2h10v9c6 3 9 7 9 13v18c0 3-2 5-5 5H15c-3 0-5-2-5-5V24c0-6 3-10 9-13z"/><path d="M19 26c0-7 10-7 10-1 0 4-5 4-5 8M24 37v3" ${LINE} stroke-width="3"/>`,
  kettle: `<path d="M8 24c0-6 6-10 15-10s15 4 15 10v13c0 4-3 7-7 7H15c-4 0-7-3-7-7z"/><path d="M37 26l9-7v9l-9 5z"/><path d="M12 15c0-11 22-11 22 0h-4c0-5-14-5-14 0z"/><path d="M14 30h18" ${LINE} stroke-width="2.6"/>`,
  screw: `<path d="M11 5h26v9H11z"/><path d="M19 14h10l-2 6 2 5-2 5 2 5-5 10-5-10 2-5-2-5 2-5z"/><path d="M15 9.500h18" ${LINE} stroke-width="2.4"/>`,
  run: `<path d="M3 10l14 14L3 38h9l14-14L12 10z"/><path d="M22 10l14 14-14 14h9l14-14-14-14z"/>`,
  next: `<path d="M5 11h38v9a4 4 0 000 8v9H5v-9a4 4 0 000-8z"/><path d="M19 17l9 7-9 7" ${LINE} stroke-width="3"/>`,
  alight: `<path d="M24 2c1 8 12 13 12 26 0 9-5 16-12 18-7-2-12-9-12-18 0-6 3-10 6-13 0 5 2 7 4 7 0-8-1-13 2-20z"/><circle cx="19.500" cy="31" r="2.2" ${HOLE}/><circle cx="28.500" cy="31" r="2.2" ${HOLE}/><path d="M19 39c3 2 7 2 10 0" ${LINE} stroke-width="2.4"/>`,
  douse: `<path d="M9 20h30l-4 24c0 1-1 2-3 2H16c-2 0-3-1-3-2z"/><path d="M8 20C8 8 40 8 40 20h-4c0-7-24-7-24 0z"/><path d="M15 28h18" ${LINE} stroke-width="2.6"/><path d="M24 2l3 5-3 4-3-4z"/>`,
  blaze: `<path d="M9 46C2 38 5 28 11 24c0 4 2 6 3 6 0-8 2-13 7-17 0 6 5 9 5 16 2-2 3-6 2-10 6 4 10 10 10 18 0 4-1 7-3 9z"/><path d="M35 3l2 5 5 1-4 3 1 5-4-3-5 3 2-5-4-3h5z"/>`,
  pepper: `<path d="M31 4c-4 2-6 6-6 10l5 2c0-3 2-6 4-8z"/><path d="M12 45C6 36 9 22 22 13l9 4c6 7 1 24-19 28z"/>`,
  log: `<path d="M4 30h34a6 6 0 010 12H4a6 6 0 010-12z"/><circle cx="38" cy="36" r="3" ${HOLE}/><path d="M20 27c-6-5-4-12 2-17 0 5 3 6 3 10 2-2 3-4 2-7 5 4 6 9 1 14z"/>`,
  hole: `<path d="M4 35c0-6 9-10 20-10s20 4 20 10-9 10-20 10S4 41 4 35z"/><path d="M12 35c0-3 5-5 12-5s12 2 12 5-5 5-12 5-12-2-12-5z" ${HOLE}/><path d="M20 2h8v9h6L24 22 14 11h6z"/>`,
  rites: `<path d="M5 8h16l3 3 3-3h16v31H27l-3 3-3-3H5z"/><path d="M24 12v27" ${LINE} stroke-width="2"/><path d="M34 14v13M29 19h10" ${LINE} stroke-width="2.8"/>`,
  shroom: `<path d="M3 25C3 12 13 4 24 4s21 8 21 21z"/><path d="M18 27h12l3 18H15z"/><circle cx="15" cy="16" r="3.2" ${HOLE}/><circle cx="28" cy="12" r="2.6" ${HOLE}/><circle cx="35" cy="19" r="2.2" ${HOLE}/>`,
  knock: `<path d="M16 3h16l8 13-6 29H14L8 16z"/><path d="M24 11v16M17 17h14" ${LINE} stroke-width="3"/>`,
  prop: `<path d="M2 3h44v9H2z"/><path d="M20 12h8v30h-8z"/><path d="M11 41h26v5H11z"/><path d="M6 15l5 6-6 5zM41 15l3 8-7 2z"/>`,
  seed: `<path d="M24 46c-7 0-11-5-11-11s5-9 11-9 11 3 11 9-4 11-11 11z"/><path d="M22 27V15c-6 1-11-2-13-10 7-1 12 2 15 8 3-6 8-9 15-8-2 8-7 11-13 10v12z"/>`,
  plate: `<path d="M2 34c0-5 10-9 22-9s22 4 22 9-10 10-22 10S2 39 2 34z"/><path d="M10 33c0-2 6-4 14-4s14 2 14 4-6 4-14 4-14-2-14-4z" ${HOLE}/><circle cx="24" cy="12" r="8"/><path d="M24 8v8" ${LINE} stroke-width="2.6"/>`,
  ringer: `<circle cx="24" cy="10" r="7.5"/><path d="M3 20h42v7H30v7l4 12h-6l-4-9-4 9h-6l4-12v-7H3z"/><path d="M19 9h3M26 9h3" ${LINE} stroke-width="2.2"/>`,
  miracle: `<path d="M11 8c0-3 6-6 13-6s13 3 13 6-6 6-13 6-13-3-13-6zm5 0c0 1 3 2 8 2s8-1 8-2-3-2-8-2-8 1-8 2z"/><circle cx="24" cy="25" r="8"/><path d="M15 27C8 22 4 24 1 31c4 0 6 2 7 6 3-2 6-2 9 0zM33 27c7-5 11-3 14 4-4 0-6 2-7 6-3-2-6-2-9 0z"/><path d="M17 35h14v11H17z"/>`,
  bigger: `<path d="M2 26C6 10 18 3 30 3c8 0 14 4 16 11L30 24l16 9c-2 8-10 12-18 12C16 45 6 39 2 26z"/><path d="M26 13l3 6 3-7 3 6 3-6M28 35l3-6 3 6 3-5" ${LINE} stroke-width="2.4"/><circle cx="14" cy="18" r="3" ${HOLE}/>`,
  jackpot: `<path d="M4 6h32v40H4z"/><path d="M8 15h24v13H8z" ${HOLE}/><circle cx="13" cy="21.5" r="2.8"/><circle cx="20" cy="21.5" r="2.8"/><circle cx="27" cy="21.5" r="2.8"/><path d="M36 24h5V13h4v16h-9z"/><circle cx="43" cy="10" r="4.5"/><path d="M12 35h16v5H12z" ${HOLE}/>`,
  swig: `<path d="M3 25l7-9 24-6 8-7 5 6-7 8-9 23-9 7z"/><path d="M14 22l14 13" ${LINE} stroke-width="2.6"/><path d="M8 34l-3 4 3 3 3-3zM3 42l-2 3 2 2 2-2z"/>`,
  bonk: `<path d="M2 13l13 4c5-6 13-6 18 0l13-4-9 14c0 10-7 16-13 16S11 37 11 27z"/><path d="M15 25l7 3-6 2zM33 25l-7 3 6 2zM16 35h16l-3 3-2-2-3 3-3-3-2 2z" ${HOLE}/><path d="M24 1l2 6h-4zM12 3l5 5-4 1zM36 3l-5 5 4 1z"/>`,
  kindle: `<path d="M17 21h14v5c5 2 6 5 6 8v11H11V34c0-3 1-6 6-8z"/><path d="M24 1c1 5 8 7 6 14-1 3-3 4-6 4s-6-2-6-6c0-3 3-4 3-7 2 1 3 2 3 4 1-3 1-6 0-9z"/><path d="M15 34h18v4H15z" ${HOLE}/>`,
  guard: `<path fill-rule="evenodd" d="M24 3a21 21 0 1 1 0 42 21 21 0 0 1 0-42zm0 5a16 16 0 1 0 0 32 16 16 0 0 0 0-32z"/><circle cx="24" cy="24" r="13"/><path d="M19 19h10v3l-3 2v5h-4v-5l-3-2zM33 9l4 7-6-2z" ${HOLE}/>`,
  gale: `<path d="M4 20L30 6c8 0 13 7 13 18S38 42 30 42L4 28z"/><path d="M27 12l3 24M20 15l2 18M34 11l2 26" ${LINE} stroke-width="2.6"/>`,
  snack: '<path d="M6 40L42 8M8 26l12 13M17 18l12 13M26 10l12 13" stroke="currentColor" stroke-width="5"/>',
  sand: '<path d="M5 25l12-3 5 4 9-1c4 0 4 5 0 6l12-5c4-1 5 3 2 5L29 43H15l-10-4z"/><circle cx="19" cy="14" r="3.4"/><circle cx="29" cy="17" r="2.6"/><circle cx="27" cy="7" r="3"/><circle cx="37" cy="12" r="3.4"/><circle cx="39" cy="3" r="2.2"/>',
  frost: '<path d="M3 30C3 12 13 4 24 4s21 8 21 26l-6-7-3 9-5-9-4 10h-6l-4-10-5 9-3-9z"/><path d="M3 34h42v5H3zM19 41h10v5H19z"/>',
  frenzy: `<path d="M9 13l-7-6 9 1-3-7 9 6h14l9-6-3 7 9-1-7 6 3 13-6 17H12L6 26z"/><path d="M13 17l8 5-7 3zM35 17l-8 5 7 3z" ${HOLE}/><path d="M14 31h20l-2 8H16z" ${HOLE}/><path d="M20 30v9M24 30v9M28 30v9" stroke="currentColor" stroke-width="2"/>`,
  coals: `<path d="M9 23h30l3 7-5 15H11L6 30z"/><path d="M15 29l6 3-2 7-6-3zM27 31l7-2-1 8-6 1z" ${HOLE}/><path d="M14 20c-4-6 3-8 1-14 5 3 7 8 4 14zM24 20c-4-8 4-10 2-19 7 6 8 13 4 19zM34 20c-1-4 3-6 2-10 5 4 5 8 2 10z"/>`,
  skulls: `<path d="M24 14c12 0 18 7 18 15 0 5-3 8-6 9v7H12v-7c-3-1-6-4-6-9 0-8 6-15 18-15z"/><path d="M12 27l9 2-2 6-7-1zM36 27l-9 2 2 6 7-1zM24 34l2 5h-4zM18 41h2v4h-2zM23 41h2v4h-2zM28 41h2v4h-2z" ${HOLE}/><path d="M8 3l4 7-5-3zM22 1h4l-1 9h-2zM40 3l-4 7 5-3z"/>`,
  sharpen: `<path d="M44 3L15 26l7 8L45 12zM13 28l7 8-9 10-7-7z"/><path d="M40 8L20 28" ${LINE} stroke-width="2.4"/><path d="M28 38l4-4 1 6 7-1-5 4 4 4-7-1-3 3-1-6z"/>`,
  bite: '<path d="M2 5h44v11l-5 9-5-9-5 11-5-11h-4l-5 11-5-11-5 9-5-9zM2 43h44V34l-5-7-6 7-5-8-5 8h-2l-5-8-5 8-6-7-5 7z"/>',
  anchor: '<path fill-rule="evenodd" d="M24 2a7 7 0 0 1 3 13v3h10v6H27v14c6-1 10-4 11-8l-5 1 9-11 4 13-4-2c-2 9-9 15-18 15S8 40 6 31l-4 2 4-13 9 11-5-1c1 4 5 7 11 8V24H11v-6h10v-3a7 7 0 0 1 3-13zm0 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/>',
  rummage: `${SACK}<path d="M15 27h18l-3 11H18z" ${HOLE}/><path d="M21 38V27l-3-4 3-1 3 5 3-5 3 1-3 4v11z"/>`,
  lean: `<path d="M22 1h5v46h-5z"/><path d="M19 1h11l-3 9h-5zM8 20c0-5 4-8 9-8l3 7v20H8l3-8z"/><path d="M34 14l10-4v12c0 7-4 11-10 14z"/><path d="M12 22l5 2-5 2z" ${HOLE}/>`,
  timber: `<path d="M17 2h14v22l10-2-17 24L7 22l10 2z"/><path d="M21 6v20M27 6v20" ${LINE} stroke-width="2.4"/><path d="M2 43l8-3M46 43l-8-3" stroke="currentColor" stroke-width="4"/>`,
  spin: `<path d="M24 4a20 20 0 0 1 19 14l4-2-3 14-11-9 5-2a14 14 0 0 0-27 3H5A20 20 0 0 1 24 4zM24 44A20 20 0 0 1 5 30l-4 2 3-14 11 9-5 2a14 14 0 0 0 27-3h6a20 20 0 0 1-19 18z"/><circle cx="24" cy="24" r="5"/>`,
  stuck: `<path d="M39 1l8 8-16 16-8-8z"/><path d="M25 15l8 8-7 7-8-8z"/><path d="M1 34c7-3 9-11 15-13l11 11c-2 7-9 8-12 15H1z"/><path d="M14 29l-4 4M20 35l-5 5" ${LINE} stroke-width="2.6"/>`,
  slaps: `<path d="M14 24V7c0-4 6-4 6 0V3c0-4 6-4 6 0v4c0-4 6-4 6 0v6c0-4 6-4 6 0v17c0 11-5 17-13 17-7 0-10-4-13-10L4 25c-2-4 3-7 6-4z"/><path d="M20 8v13M26 7v14M32 13v9" ${LINE} stroke-width="2"/><path d="M41 4l6-3M42 11l6 0" stroke="currentColor" stroke-width="3"/>`,
  still: `<path d="M16 20c2-4 14-4 16 0l4 13 9 7-3 6H6l-3-6 9-7z"/><circle cx="24" cy="10" r="8"/><path d="M17 9h5M26 9h5M14 38l10-4 10 4" ${LINE} stroke-width="2.4"/>`,
  drink: `<path d="M8 12h26v6h6c5 0 7 4 7 9s-3 10-9 10h-4v9H8zm26 11v9h3c3 0 5-2 5-5s-1-4-4-4z" fill-rule="evenodd"/><path d="M6 12c0-7 7-9 10-6 3-6 12-5 13 0 5-2 8 2 7 6z"/><path d="M15 22v18M22 22v18" ${LINE} stroke-width="2.6"/>`,
  wire: `<path d="M3 14h6v32H3zM39 14h6v32h-6z"/><path d="M6 20c12 7 24 7 36 0v4c-12 7-24 7-36 0z"/><path d="M20 26h8l3 12H17zM22 39h4v5h-4z"/>`,
  boss: `<path d="M24 12c11 0 17 6 17 14 0 5-3 8-6 9l-1 10H14l-1-10c-3-1-6-4-6-9 0-8 6-14 17-14z"/><path d="M9 19C2 17 0 9 3 1c2 6 6 9 13 10zM39 19c7-2 9-10 6-18-2 6-6 9-13 10z"/><path d="M12 25l10 4-3 6-7-2zM36 25l-10 4 3 6 7-2zM24 34l2 5h-4zM18 40h2v5h-2zM23 41h2v4h-2zM28 40h2v5h-2z" ${HOLE}/>`,
};

/** Every picture has to be learnt before it can be drawn small. */
export const ready = Promise.all([learnIcons(G, 40), document.fonts.load('25px "Underdeep Gothic Pixel"'), ...['Small', 'Middle', 'Large', 'Huge'].map((n) => document.fonts.load(`40px "Underdeep Poster ${n}"`))]).then(() => { document.querySelectorAll<HTMLCanvasElement>('canvas.chip').forEach(chip); });
/** A skill on its counter. Both its faces are drawn, at rest and ready, so that nothing is painted in a fight. */
const DISC = 34;
export const chips = (root: HTMLElement) => root.querySelectorAll<HTMLCanvasElement>('canvas.chip').forEach(chip);
/** A skill's medal on a canvas of its own, for the fight to hold up. */
export function medal(id: string) { const c = document.createElement('canvas'); c.dataset.id = id; c.dataset.state = 'ready'; chip(c); return c; }
function chip(c: HTMLCanvasElement) {
  const id = c.dataset.id || null, was = `${id}|${c.dataset.state}`; const s = new Sheet(DISC * 2 / look.dot, DISC * 2 / look.dot);
  if (c.dataset.bare) { const m = Math.round((s.w - 40) / 2); const [a, b] = c.closest('#boss') ? [0xff050806, 0xffe0fbf4] : [0xffe0fbf4, 0xff050806]; bigIcon(s, id!, m, m, a, b); } else look.disc(s, id, c.dataset.state as DiscState); s.to(c); c.dataset.was = was;
}
export const disc = (k: Glyph | null, cls = '') => `<span class="disc ${cls}">${(['cool', 'ready', 'on'] as DiscState[]).filter((x) => k || x === 'cool').map((x) => `<canvas class="chip ${x}" data-id="${k ?? ''}" data-state="${k ? x : 'empty'}"></canvas>`).join('')}</span>`;
/** A thing out of the sack, from its own model (the pictures come from the main game's thread). Anything else is a small drawing. */
const HAVE = PICS as Record<string, string>, ALIAS: Record<string, string> = { blade: 'cleaver', sack: 'junk' };
export const thing = (k: Glyph) => { const src = HAVE[k] ?? HAVE[ALIAS[k]]; return src ? `<img class="thing px" alt="" src="${src}" style="--w:${atob(src.slice(22, 54)).charCodeAt(19)}">` : `<span class="thing"><canvas class="chip bare" data-bare="1" data-id="${k}"></canvas></span>`; };
/** Something from the collection: its own picture, or that of its place until it has one. */
export const itemIco = (id: ItemId): Glyph => ITEMS[id].shape ?? ITEMS[id].like ?? ({ hand: 'fight', wear: 'coat', sack: 'junk' } as const)[ITEMS[id].place];
export const piece = (id: ItemId) => { const src = (THINGS as Record<string, string>)[id]; return src ? `<img class="thing px" alt="" src="${src}" style="--w:${atob(src.slice(22, 54)).charCodeAt(19)}">` : thing(itemIco(id)); };

/** One of the rare things his jobs turn up, and a picture of a place he works. Both made by tools/job-pictures.mjs. */
export const find = (id: FindId | KeepId | KeepsakeId) => `<img class="thing find px" alt="" src="${PLACES[id]}" style="--w:32">`;
export const shot = (id: SpotId) => `<img class="shot" alt="" src="${PLACES[id]}">`;

/** Ten strokes on a board, crossed off in fives. The tenth is gold. */
export const tally = (n: number) => `<svg class="marks" viewBox="0 0 150 34" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => {
  const five = i > 4 ? 78 : 0, k = i % 5, d = k === 4 ? `M${five + 1} 24L${five + 60} 7l2 5L${five + 3} 29z` : `M${five + 7 + k * 13} ${3 + (k % 2) * 2}l6-1 ${k % 2 ? 1 : -1} 28-5 1z`;
  return `<path${i >= n ? ' class="off"' : ''} d="${d}" fill="${i >= n ? '#4a4436' : i === 9 ? '#eab042' : '#b4cc3c'}"/>`;
}).join('')}</svg>`;

/** The answer to a cast bursts out of the row. */
export const burst = () => '<span class="burst"></span>';
export const edge = () => '';
/** What the Merchant stands against. */
/** A title, its letters climbing in whole dots, never turned: a turned dot is not a dot. */
export const sign = (t: string) => `<h2 aria-label="${t}">${[...t].map((c, i) => (c === ' ' ? '<i></i>' : `<span aria-hidden="true"${!i || (t[i - 1] === ' ' && c < 'a') ? ' class="cap"' : ''} data-t="${c}" style="--i:${i}">${c}</span>`)).join('')}</h2>`;
/** A name set like a playbill: a great first letter on each word, and the little words small. Only some looks make use of it. */
export const lockup = (t: string) => t.split(' ').map((w) => (MINOR.test(w) ? `<i class="lo">${w}</i>` : `<span class="cap">${w[0]}</span>${w.slice(1)}`)).join(' ');

const calm = matchMedia('(prefers-reduced-motion: reduce)');
let going = 0;
/** Something crosses `host`, `then` happens behind it, and it goes. secs: how long each way. cell: the size of its dots. */
export function sweep(host: HTMLElement, then: () => void, secs: [number, number], cell: number) {
  const mine = ++going; cue(calm.matches ? 'page' : secs[1] > 0.4 ? 'curtain' : 'drape'); if (calm.matches) { host.replaceChildren(); then(); return; }
  const c = document.createElement('canvas'), W = Math.ceil(host.clientWidth / cell), H = Math.ceil(host.clientHeight / cell), s = new Sheet(W, H); c.style.width = `${W * cell}px`; c.style.height = `${H * cell}px`; host.replaceChildren(c);
  let t0 = performance.now(), out = false, held = 0, was = t0;
  const step = (now: number) => {
    if (mine !== going) { if (!out) then(); c.remove(); return; }
    const gap = now - was; was = now; if (held) { if (--held && gap > 50) { requestAnimationFrame(step); return; } held = 0; t0 = now; }
    const u = Math.max(0, now - t0) / 1000 / secs[+out]; s.d.fill(0); look.wipe(s, Math.min(1, u), out); s.to(c);
    if (u >= 1) { if (out) { c.remove(); return; } out = true; then(); held = 5; }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
/** Kept for the big moments: the whole screen. */
export const slam = (host: HTMLElement, then: () => void) => sweep(host, then, [0.34, 0.5], innerWidth >= 1100 ? 4 : 3);
