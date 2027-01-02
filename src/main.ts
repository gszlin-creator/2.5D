import './ui/style.css';
import './ui/look/look.css';
import './ui/look/fable.css';
import './ui/book/book.css';
import './ui/trades.css';
import './ui/cabinet/cabinet.css';
import './ui/joined.css';
import './ui/look/short.css';
import './ui/look/narrow.css';
import './ui/look/fit.css';
import './ui/look/form-medal.css';
import { medal, ready } from './ui/kit';
import { develop } from './ui/look/album';
import { TICK } from './sim/data';
import { foesAt, placeOf } from './sim/depth';
import { type Event, type State, catchUp, jobOf, looksOf, newGame, paceOf, settle, shapeOf, shouts, spotOpen, step } from './sim/engine';
import { SPOT_IDS } from './sim/work';
import { errandsFor } from './sim/errands';
import { here, want, wantAll } from './render/larder';
import { JUNK } from './render/props';
import { Stage } from './render/stage';
import type { ArmId } from './render/arms';
import { cloth, type SetId } from './render/wardrobe';
import { Panel } from './ui/panel';
import { Numbers } from './ui/numbers';
import { type Saved, further, pack, unpack } from './carry';
import { sound } from './sound';
import { ears } from './ui/ears';
import { lifted, told, turnAway, turnIn } from './ui/book/loading';

// The game's first working title. Kept, so that saves made before the rename still load.
// The trial copy keeps its own, and never touches the real one.
const TRIAL = !!import.meta.env.VITE_TRIAL || (import.meta.env.DEV && location.search.includes('trial')), KEY = TRIAL ? 'underdeep.jobs-trial.v1' : 'lanternroad.v2';

function load(): Saved | null {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return d?.state?.v === 2 ? d : null;
  } catch { return null; }
}
/** When he left the road for the city, or 0. The road waits, and is caught up when he is back, just as if the game had been shut. */
let inTown = 0;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ state, at: inTown || Date.now() })); } catch { /* private mode: play on without saving */ }
}

await told(0.3); await ready;
const saved = further(load(), unpack(location.hash));
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
if (saved) settle(saved.state);
const state: State = saved?.state ?? newGame((Math.random() * 2 ** 31) | 0);
const trial = TRIAL ? await import('./ui/trial') : null;
if (trial && !saved) trial.begin(state);
// whoever he may meet first, fetched while the rest is being set out
const first = [...(state.enemy ? [state.enemy.id] : []), ...foesAt(placeOf(state), state.mile)]; want(first);

const foe = document.getElementById('foe')!;
// clear of the foe's name and health, and elsewhere of his own
const numbers = new Numbers(document.getElementById('pops')!, (x) => (!foe.hidden && x > foe.offsetLeft - 20 ? foe.offsetTop + foe.offsetHeight + 4 : 96), () => {
  // the highest of whatever stands along the bottom, on the left where a skill's name comes in
  const view = document.getElementById('view')!.getBoundingClientRect(), tops = ['castbar', 'boss', 'skills', ...(view.height < 500 ? [] : ['hint'])].map((id) => document.getElementById(id)!.getBoundingClientRect()).filter((r) => r.height && r.top > view.top + view.height * 0.45 && r.left < view.left + view.width * 0.6).map((r) => r.top);
  return Math.min(view.bottom, ...tops) - view.top;
});
const stage = new Stage(document.getElementById('stage') as HTMLCanvasElement, (what, kind, x, y, o) => numbers.say(what, kind, x, y, o)); stage.medal = medal; stage.plate = (x) => { const v = document.getElementById('stage')!.getBoundingClientRect(), f = foe.getBoundingClientRect(); return !f.height || v.left + (x + 1) / 2 * v.width < f.left - 24 ? 1 : 1 - 2 * (f.bottom + 2 - v.top) / v.height; }; if (jobOf(state) === 'fight') stage.early();
// The controls lie over the view, so the stage is told what they cover and frames the fight in the rest.
const frameFight = () => {
  const view = document.getElementById('view')!.getBoundingClientRect(), skills = document.getElementById(stage.working ? 'castbar' : 'skills')!.getBoundingClientRect();
  const beside = skills.height > skills.width, over = skills.width > 0 && skills.left < view.right && skills.top < view.bottom;
  // on a phone held sideways the open panel stands over the right half
  const sheet = document.getElementById('sheet')!.getBoundingClientRect(), cover = sheet.height >= view.height - 1 && sheet.left > view.left + 60 && sheet.left < view.right ? view.right - sheet.left : 0;
  // the boss button lies along the bottom of the scene, except where it fits beside his health
  const boss = document.getElementById('boss')!.getBoundingClientRect(), under = boss.height && boss.top > view.top + view.height / 2 ? view.bottom - boss.top : 0;
  stage.inset(cover || (over && beside ? view.right - skills.left : 0), Math.max(under, over && !beside && skills.top > view.top + view.height / 2 ? view.bottom - skills.top : 0) * 0.85);
};
/** All there is to see of his gear. */
const seen = () => ({ ...looksOf(state), set: state.kit.wear as SetId | null, packed: [state.kit.sack1, state.kit.sack2] });
await told(0.5); await here(cloth(seen().set)); stage.wear(seen());
const panel = new Panel(Object.assign(document.createElement('canvas'), { width: 68, height: 68 }), (hand, pose) => stage.cutout(hand as ArmId, pose), () => state, () => { if (stage.working) stage.restore(state); stage.approachBoss(); }, () => stage.restore(state), save, () => requestAnimationFrame(frameFight));
panel.onHelp = (job) => stage.events([{ t: 'helped', job }]);
addEventListener('resize', () => panel.arrange());
// The phone can move its own strip (clock, camera) after the window has settled, so watch what is left between them too.
new ResizeObserver(() => panel.arrange()).observe(document.getElementById('safe')!);
new ResizeObserver(() => { stage.resize(); frameFight(); }).observe(document.getElementById('view')!);
stage.resize();
if (location.hash === '#screen') setTimeout(() => panel.report(), 500);

function resume(at: number) {
  const gone = (Date.now() - at) / 1000;
  if (gone < 5 || state.bossRun) return;
  const a = catchUp(state, gone);
  stage.restore(state);
  if (gone > 60) lifted(() => panel.away(a));
}
await told(0.75); await here(first);
if (saved) resume(saved.at); else if (trial) panel.hint(trial.opening, 14); else panel.hint('The Merchant walks and fights alone. You decide how: open Goblin.', 9);
stage.restore(state); await stage.light();

// Only in a copy built to send players on to a new address: a link that takes the save along.
const moved: string | undefined = import.meta.env.VITE_MOVED_TO;
if (moved) {
  const a = Object.assign(document.createElement('a'), { id: 'moved', target: '_blank', rel: 'noopener', textContent: 'We have moved. Bring your save.' });
  const fill = () => { a.href = moved + pack({ state, at: Date.now() }); };
  fill(); for (const e of ['pointerdown', 'focus', 'click']) a.addEventListener(e, fill);
  document.getElementById('foot')!.prepend(a);
}

trial?.offer({ state, panel, again: () => { stage.wear(seen()); stage.restore(state); save(); } });

ears(document.getElementById('game')!, document.querySelector<HTMLElement>('.me')!); sound.open();
panel.onPlaces = async () => {
  if (inTown) return; inTown = Date.now(); save(); const game = document.getElementById('game')!, job = jobOf(state); game.inert = true; await turnIn(); stage.rest();
  const home = () => { const at = inTown; inTown = 0; game.inert = false; hiddenAt = 0; stage.wake(); resume(at); save(); last = performance.now(); debt = 0; requestAnimationFrame(frame); };
  try {
    const [{ visit }, { shopFor }] = await Promise.all([import('./stroll/visit'), import('./stroll/wares')]), told: Event[] = [];
    await visit({ looks: seen(), hand: state.kit.hand as ArmId, shop: shopFor(state, save), errands: errandsFor(state, (ev) => { told.push(...ev); save(); }), back: { text: job === 'fight' ? 'To the road' : 'To work', go: () => { home(); panel.events(told); } } });
  } catch (e) { console.error(e); document.getElementById('town')?.remove(); turnAway(); home(); panel.hint('The road to Gloomreach is shut. Try again in a moment.', 5); }
};
let last = performance.now(), debt = 0, hiddenAt = 0, sinceSave = 0, drawn = 0;
document.addEventListener('visibilitychange', () => {
  if (inTown) return save();
  if (document.hidden) { hiddenAt = Date.now(); save(); }
  else { if (hiddenAt) resume(hiddenAt); last = performance.now(); debt = 0; }
});
addEventListener('pagehide', save);
wantAll('heavy-'); want([...JUNK, 'bottle', 'jar', 'trap', 'candle', 'pit'].map((k) => 'prop-' + k)); setTimeout(() => wantAll('prop-'), 15000);

function frame(now: number) {
  if (inTown) return;
  const dt = Math.max(0, Math.min(0.25, (now - last) / 1000));
  last = now; debt += dt;
  while (debt >= TICK) {
    debt -= TICK;
    const ev = step(state);
    if (ev.length) { stage.events(ev); panel.events(ev); }
  }
  { const hand = shapeOf(state), out = !!hand && (state.enemy?.stuck ?? 0) > 0; stage.arm(out ? 'fists' : state.kit.hand as ArmId); stage.lodge(out ? hand : null); }
  if (stage.wear(seen())) panel.dressed(stage.face());
  stage.setFight(state, debt);
  if (state.job && state.job !== 'fight') stage.setWork(1 - (state.work ?? 0) / paceOf(state, state.job));
  stage.hurry = panel.showing === 'jobs'; stage.maybe = stage.hurry ? SPOT_IDS.filter((k) => spotOpen(state, k)) : [];
  stage.frame(dt);
  develop(state);
  if (drawn < 3 && ++drawn === 3) { turnAway(); requestAnimationFrame(() => { panel.dressed(stage.face()); panel.pay(); }); } // his pictures take a moment, so they are taken while the page turns
  numbers.resize(...stage.grid); if (drawn === 3) numbers.expect(shouts(state)); numbers.frame(dt);
  panel.frame(stage.owed);
  sound.play(state.bossRun ? 'boss' : jobOf(state) === 'fight' ? 'road' : 'job', state.bossReady ? 'boss' : undefined);
  if ((sinceSave += dt) > 10) { sinceSave = 0; save(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Only in a copy built to compare interface looks.
if (import.meta.env.VITE_COMPARE || (import.meta.env.DEV && !TRIAL)) void import('./ui/compare').then((m) => m.compare({ state, panel, numbers, stage }));

if (import.meta.env.DEV) Object.assign(window, { game: { state, stage, panel, numbers, step, sound } });
