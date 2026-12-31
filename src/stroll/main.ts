import '../ui/style.css';
import '../ui/look/look.css';
import '../ui/look/fable.css';
import './walk.css';
import * as THREE from 'three';
import { cue, sound } from '../sound';
import { cutAll, lockup, ready } from '../ui/kit';
import { Sheet } from '../ui/look/dots';
import { ground, STOPS, type StopId } from './gloomreach';
import { type Ask, CROWD, WHO, type WhoId } from './people';
import { Stroll } from './stage';

/* A walk through Gloomreach. He keeps to the way; the player says where to, or taps somebody to go and talk to them. */

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, walk = new Stroll($<HTMLCanvasElement>('stage')), where = $<HTMLButtonElement>('where'), map = $('map'), talk = $('talk'), arrive = $('arrive'), quiet = $<HTMLButtonElement>('quiet'), ORDER = Object.keys(STOPS) as StopId[];
let bound: StopId | null = null, meet: WhoId | null = null, open = false, shown = '', arrived = 0;

/* Where to? */
function label() {
  const k = walk.walker, key = `${k.going}${k.hurry}${bound}${walk.here}${open}`; if (key === shown) return; shown = key;
  const b = where.querySelector('b')!, small = where.querySelector('small')!; b.innerHTML = lockup(open ? 'Never mind' : k.going && bound ? STOPS[bound].name : 'Go somewhere'); small.textContent = open ? 'Stay here' : k.going ? (k.hurry ? 'Hurrying there' : 'On his way. Tap the street to hurry') : walk.here ? `At ${STOPS[walk.here].name}` : 'Gloomreach';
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
$('stage').onclick = () => { if (open) return menu(false); if (walk.walker.going) { walk.walker.hurry = !walk.walker.hurry; label(); } };
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!talk.hidden) hush(); else menu(false); } });
function title(id: StopId) { arrive.innerHTML = `<b>${lockup(STOPS[id].name)}</b><small>${STOPS[id].text}</small>`; arrive.classList.add('on'); clearTimeout(arrived); arrived = window.setTimeout(() => arrive.classList.remove('on'), 3200); }

/* Talk. */
const asked = new Set<Ask>(); let lines: string[] = [], then: (() => void) | null = null, leaving = false;
function say(id: WhoId) { meet = null; menu(false); walk.face(id); talk.hidden = false; $('bar').hidden = true; arrive.classList.remove('on'); talk.dataset.who = id; leaving = false; lines = [...WHO[id].hello]; then = null; cue('page'); draw(); talk.focus?.(); }
function draw() {
  const id = talk.dataset.who as WhoId, w = WHO[id], more = lines.length > 1;
  talk.innerHTML = `<h2>${lockup(w.name)}<small>${w.trade}</small></h2><p>${lines[0]}</p>${leaving ? '' : more ? '<button type="button" class="ask" data-next>Go on</button>' : w.asks.map((a, i) => `<button type="button" class="ask${asked.has(a) ? ' done' : ''}" data-ask="${i}">${a.ask}</button>`).join('') + '<button type="button" class="ask bye" data-bye>Good evening.</button>'}`;
  cover(); if (!more && then) { const f = then; then = null; setTimeout(f, 700); }
}
function cover() { const wide = innerWidth >= 800 && innerWidth > innerHeight; walk.under.foot = talk.hidden || wide ? 0 : talk.offsetHeight; walk.under.left = !talk.hidden && wide ? talk.offsetWidth : 0; }
function hush() { if (talk.hidden) return; talk.hidden = true; $('bar').hidden = false; walk.face(null); cover(); shown = ''; label(); }
talk.onclick = (e) => {
  const b = (e.target as Element).closest<HTMLElement>('button'), w = WHO[talk.dataset.who as WhoId]; if (leaving) return hush(); if (!b) { if (lines.length > 1) { lines.shift(); draw(); } return; } cue('tap');
  if ('next' in b.dataset) lines.shift(); else if ('bye' in b.dataset) { lines = [w.bye]; leaving = true; draw(); setTimeout(() => { if (leaving) hush(); }, 1500); return; } else { const a = w.asks[+b.dataset.ask!]; asked.add(a); lines = [...a.say]; if (a.then === 'fireworks') then = () => { hush(); walk.fireworks(); for (let i = 0; i < 6; i++) { cue('light', { wait: i * 0.75 }); cue('blaze', { wait: 0.8 + i * 0.75 }); } }; }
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
const NOTE = ['.....#######', '...#########', '...#########', '...##.....##', '...##.....##', '...##.....##', '...##.....##', '...##.....##', '.####...####', '#####..#####', '#####..#####', '.###....###.'];
function note() { const on = sound.levels.on, s = new Sheet(18, 18), c = quiet.querySelector('canvas') ?? quiet.appendChild(document.createElement('canvas')), ink = 0xff0c0d06; NOTE.forEach((r, y) => [...r].forEach((d, x) => { if (d === '#') s.set(x + 3, y + 3, on ? 0xff38a0d6 : 0xff98ae8c); })); if (!on) s.line(2, 15, 14, 3, ink, 3).line(2, 14, 15, 2, 0xffc0e8f8, 1); s.edge(ink); s.to(c); quiet.setAttribute('aria-label', on ? 'Turn the sound off' : 'Turn the sound on'); }
quiet.onclick = () => { sound.set({ on: !sound.levels.on }); note(); };

await ready; note(); cutAll(document.body); await walk.raise(CROWD, (k) => { ($('wait').querySelector('i > b') as HTMLElement).style.width = `${k * 100}%`; }); sound.open();
new ResizeObserver(() => { walk.resize(); cover(); }).observe($('stage'));
let last = performance.now(), was = false; function frame(now: number) {
  walk.frame((now - last) / 1000); last = now; if (was && !walk.walker.going) { walk.walker.hurry = false; const at = walk.here; if (at) { cue('page'); if (meet) say(meet); else title(at); } } was = walk.walker.going; label(); names(); sound.play('job'); requestAnimationFrame(frame);
}
requestAnimationFrame(frame); $('wait').classList.add('off'); go('water');
if (import.meta.env.DEV) { Object.assign(walk, { ground }); Object.assign(window, { walk, THREE3: THREE, talkTo: say }); }
