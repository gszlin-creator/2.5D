import './walk.css';
import { cue, sound } from '../sound';
import type { Looks } from '../render/goblin-gear';
import { cutAll, lockup } from '../ui/kit';
import { Sheet } from '../ui/look/dots';
import { STOPS, type StopId } from './gloomreach';
import { type Ask, CROWD, WHO, type WhoId } from './people';
import { Stroll } from './stage';
import { type Shop, TILL } from './wares';
import type { Errands } from '../sim/errands';

/* A walk through Gloomreach. He keeps to the way; the player says where to, or taps somebody to go and talk to them. It is laid
   over whatever page asks for it, and when he leaves, all of it goes: the paper, the picture and the graphics memory. */

export interface Trip {
  /** What his gear looks like today. */ looks?: Looks;
  /** The people sell things only if there is a purse to sell to. */ shop?: Shop; /** And ask things of him only if there is somebody to keep count. */ errands?: Errands;
  /** The way out: where it goes, and what to do then. Called with the picture still up, so that the page under it can be made ready. */ back?: { text: string; go(): void };
}
const PAGE = `<canvas id="city" role="img" aria-label="The Merchant, a small goblin with a large sack, walking through a crooked, lamplit city underground"></canvas>
  <div id="names"></div><div id="arrive" aria-live="polite"></div><button id="quiet" type="button"></button>
  <div id="bar"><button id="where" class="slab" type="button" aria-expanded="false" data-cut="b" data-fill="var(--green)" data-key="var(--bone)" data-point="18"><b></b><small></small></button><button id="leave" class="slab" type="button" data-cut="b" data-fill="var(--bone)" hidden><b></b><small></small></button></div>
  <section id="map" class="paper" aria-label="Where to?" hidden></section><section id="talk" class="paper" aria-live="polite" hidden></section>
  <div id="wait"><p>Lighting the lamps</p><i><b></b></i></div>`;
const NOTE = ['.....#######', '...#########', '...#########', '...##.....##', '...##.....##', '...##.....##', '...##.....##', '...##.....##', '.####...####', '#####..#####', '#####..#####', '.###....###.'];

/** Opens the city and lets him walk about in it until he leaves. */
export async function visit(trip: Trip = {}) {
const town = document.createElement('main'); town.id = 'town'; town.innerHTML = PAGE; document.body.append(town);
const $ = <T extends HTMLElement>(id: string) => town.querySelector(`#${id}`) as T, over = new AbortController(), ORDER = Object.keys(STOPS) as StopId[], { shop, errands, back } = trip;
let walk: Stroll; try { walk = new Stroll($<HTMLCanvasElement>('city'), trip.looks); } catch (e) { town.remove(); throw e; }
const where = $<HTMLButtonElement>('where'), leave = $<HTMLButtonElement>('leave'), map = $('map'), talk = $('talk'), arrive = $('arrive'), quiet = $<HTMLButtonElement>('quiet');
let bound: StopId | null = null, meet: WhoId | null = null, open = false, shown = '', arrived = 0, gone = false;

/* Where to? */
function label() {
  const k = walk.walker, key = `${k.going}${k.hurry}${bound}${walk.here}${open}`; if (key === shown) return; shown = key;
  const b = where.querySelector('b')!, small = where.querySelector('small')!; b.innerHTML = lockup(open ? 'Never mind' : k.going && bound ? STOPS[bound].name : 'Go somewhere'); small.textContent = open ? 'Stay here' : k.going ? (k.hurry ? 'Hurrying there' : 'Tap the street to hurry') : walk.here ? `At ${STOPS[walk.here].name}` : 'Gloomreach';
  where.setAttribute('aria-expanded', String(open)); if (open) list();
}
/** The rows stay where they are and only their words change, so that a finger already on one still counts. */
function list() {
  if (!map.firstChild) map.innerHTML = `<h2>${lockup('Where to')}</h2><ol>${[...ORDER].reverse().map((id) => `<li><button type="button" data-go="${id}"><b>${lockup(STOPS[id].name)}</b><small></small></button></li>`).join('')}</ol>`;
  map.querySelectorAll<HTMLElement>('[data-go]').forEach((b) => { const id = b.dataset.go as StopId, at = walk.here === id, to = walk.walker.going && bound === id; b.parentElement!.className = at ? 'at' : to ? 'to' : ''; b.querySelector('small')!.textContent = at ? 'You are here' : to ? 'On his way' : STOPS[id].text; });
}
function menu(on: boolean) { if (on === open) return; open = on; map.hidden = !on; cue(on ? 'unroll' : 'page'); shown = ''; label(); }
function go(id: StopId, to: WhoId | null = null) { menu(false); hush(); meet = to; bound = id; walk.walker.hurry = false; if (walk.here === id) { if (to) say(to); else title(id); return; } walk.go(id); arrive.classList.remove('on'); label(); }
where.onclick = () => menu(!open);
map.onclick = (e) => { const id = (e.target as Element).closest<HTMLElement>('[data-go]')?.dataset.go as StopId | undefined; if (id) go(id); };
$('city').onclick = () => { if (open) return menu(false); if (walk.walker.going) { walk.walker.hurry = !walk.walker.hurry; label(); } };
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!talk.hidden) hush(); else menu(false); } }, { signal: over.signal });
function title(id: StopId) { arrive.innerHTML = `<b>${lockup(STOPS[id].name)}</b><small>${STOPS[id].text}</small>`; arrive.classList.add('on'); clearTimeout(arrived); arrived = window.setTimeout(() => arrive.classList.remove('on'), 3200); }

/* Talk, and what they sell. */
const asked = new Set<Ask>(); let lines: string[] = [], then: (() => void) | null = null, leaving = false, stall = false, held: string | null = null;
function say(id: WhoId) { meet = null; menu(false); walk.face(id); talk.hidden = false; $('bar').hidden = true; arrive.classList.remove('on'); talk.dataset.who = id; leaving = stall = false; held = null; lines = [...WHO[id].hello]; then = null; cue('page'); draw(); talk.focus?.(); }
const button = (data: string, text: string, cls = '') => `<button type="button" class="ask${cls}" ${data}>${text}</button>`, coins = (n: number) => `<span class="cost"><i class="coin"></i>${n.toLocaleString('en-GB')}</span>`;
function draw() {
  const id = talk.dataset.who as WhoId, w = WHO[id], more = lines.length > 1, wares = shop?.wares(id) ?? [], it = wares.find((x) => x.id === held);
  const rows = leaving ? '' : more ? button('data-next', 'Go on')
    : it ? `<div class="ware"><b>${it.gives}</b>${it.says}<small>${it.goes}</small></div>${it.his ? '<p class="his">He has this already.</p>' : button('data-buy', `Buy the ${it.name}${coins(it.cost)}`, it.can ? '' : ' poor')}${button('data-stall', 'Something else', ' bye')}`
    : stall ? wares.map((x) => button(`data-ware="${x.id}"`, `<b>${x.name}</b>${x.his ? '<span class="cost">His</span>' : coins(x.cost)}<small>${x.gives}</small>`, x.his ? ' done' : x.can ? '' : ' poor')).join('') + button('data-chat', 'Never mind', ' bye')
    : (wares.length ? button('data-stall', TILL[id].ask, ' sells') : '') + (errands?.topic(id) ? button('data-errand', errands.topic(id)!, ' sells') : '') + w.asks.map((a, i) => button(`data-ask="${i}"`, a.ask, asked.has(a) ? ' done' : '')).join('') + button('data-bye', 'Good evening.', ' bye');
  talk.innerHTML = `<h2>${lockup(it ? it.name : w.name)}<small>${it ? w.name : w.trade}</small></h2>${stall && shop ? `<span class="purse" aria-label="His gold">${coins(shop.gold())}</span>` : ''}<p>${lines[0]}</p>${rows}`;
  cover(); if (!more && then) { const f = then; then = null; setTimeout(f, 700); }
}
function cover() { const wide = innerWidth >= 800 && innerWidth > innerHeight; walk.under.foot = talk.hidden || wide ? 0 : talk.offsetHeight; walk.under.left = !talk.hidden && wide ? talk.offsetWidth : 0; }
function hush() { if (talk.hidden) return; talk.hidden = true; $('bar').hidden = false; walk.face(null); cover(); shown = ''; label(); }
talk.onclick = (e) => {
  const b = (e.target as Element).closest<HTMLElement>('button'), w = WHO[talk.dataset.who as WhoId]; if (leaving) return hush(); if (!b) { if (lines.length > 1) { lines.shift(); draw(); } return; } cue('tap'); const d = b.dataset, id = talk.dataset.who as WhoId;
  if ('next' in d) lines.shift(); else if ('stall' in d) { stall = true; held = null; lines = ['Take your time.']; } else if ('errand' in d) { const done = errands!.topic(id) === 'It is done.'; lines = errands!.raise(id); if (done) cue('jingle'); } else if ('chat' in d) { stall = false; lines = [w.hello[w.hello.length - 1]]; }
  else if (d.ware) { held = d.ware; lines = [shop!.wares(id).find((x) => x.id === held)!.say]; } else if ('buy' in d) { const ok = shop!.buy(held as never); if (ok) cue('jingle'); lines = [ok ? TILL[id].sold : TILL[id].poor]; if (ok) { held = null; } }
  else if ('bye' in b.dataset) { lines = [w.bye]; leaving = true; draw(); setTimeout(() => { if (leaving) hush(); }, 1500); return; } else { const a = w.asks[+b.dataset.ask!]; asked.add(a); lines = [...a.say]; if (a.then === 'fireworks') then = () => { hush(); walk.fireworks(); for (let i = 0; i < 6; i++) { cue('light', { wait: i * 0.75 }); cue('blaze', { wait: 0.8 + i * 0.75 }); } }; }
  draw(); talk.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
};

/* Names over heads. */
const tags = new Map<string, HTMLButtonElement>();
function names() {
  const quietNow = open || !talk.hidden, laid: [number, number, number][] = [], all = walk.names(); for (const [id, b] of tags) if (!all.some((n) => n.id === id)) b.style.visibility = 'hidden'; for (const n of all) {
    let b = tags.get(n.id); if (!b) { b = document.createElement('button'); b.type = 'button'; b.innerHTML = `${n.name.replace('The ', '')}<i>Talk</i>`; b.onclick = () => go(n.stop, n.id as WhoId); $('names').append(b); tags.set(n.id, b); }
    const [x, y] = n.head, on = !quietNow && n.ahead && n.off < 17 && x > 30 && x < innerWidth - 30 && y > 20 && y < innerHeight - 80; b.style.visibility = on ? 'visible' : 'hidden'; if (!on) continue; b.classList.toggle('near', n.off < 5.5 && !walk.walker.going);
    const w = b.offsetWidth, X = Math.round(Math.max(4, Math.min(innerWidth - w - 4, x - w / 2))); let Y = Math.round(y - b.offsetHeight); for (const [a, c, l] of laid) if (X < c && X + w > a && Math.abs(Y - l) < 24) Y = l - 24; laid.push([X, X + w, Y]); b.style.transform = `translate(${X}px, ${Y}px)`;
  }
}

/* Sound, and a way to have none. */
function note() { const on = sound.levels.on, s = new Sheet(18, 18), c = quiet.querySelector('canvas') ?? quiet.appendChild(document.createElement('canvas')), ink = 0xff0c0d06; NOTE.forEach((r, y) => [...r].forEach((d, x) => { if (d === '#') s.set(x + 3, y + 3, on ? 0xff38a0d6 : 0xff98ae8c); })); if (!on) s.line(2, 15, 14, 3, ink, 3).line(2, 14, 15, 2, 0xffc0e8f8, 1); s.edge(ink); s.to(c); quiet.setAttribute('aria-label', on ? 'Turn the sound off' : 'Turn the sound on'); }
quiet.onclick = () => { sound.set({ on: !sound.levels.on }); note(); };

if (back) { leave.hidden = false; leave.querySelector('b')!.innerHTML = lockup('Leave'); leave.querySelector('small')!.textContent = back.text; }
/** Out of the city for good. */
function end() {
  if (gone) return; gone = true; over.abort(); eye.disconnect(); clearTimeout(arrived); back?.go();
  town.style.pointerEvents = 'none'; town.classList.add('off'); setTimeout(() => { walk.dispose(); town.remove(); }, 380);
}
leave.onclick = () => { cue('curtain'); end(); };

note(); cutAll(town); const eye = new ResizeObserver(() => { walk.resize(); cover(); });
await walk.raise(CROWD, (k) => { ($('wait').querySelector('i > b') as HTMLElement).style.width = `${k * 100}%`; }); eye.observe($('city'));
let last = performance.now(), was = false; function frame(now: number) {
  if (gone) return; walk.frame((now - last) / 1000); last = now; if (was && !walk.walker.going) { walk.walker.hurry = false; const at = walk.here; if (at) { cue('page'); if (meet) say(meet); else title(at); } } was = walk.walker.going; label(); names(); sound.play('job'); requestAnimationFrame(frame);
}
requestAnimationFrame(frame); $('wait').classList.add('off'); go('water');
return { walk, say, end };
}
