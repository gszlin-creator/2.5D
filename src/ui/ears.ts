import { cue, sound } from '../sound';
import type { Cue } from '../sound/cues';
import { Sheet } from './look/dots';

/* Everything a finger does makes a small storybook sound, and a little note by his health opens the volume. It listens to the
   whole page from one place, so a new button has a sound without being told to. */

const NOTE = ['.....#######', '...#########', '...#########', '...##.....##', '...##.....##', '...##.....##', '...##.....##', '...##.....##', '.####...####', '#####..#####', '#####..#####', '.###....###.'];
/** Which game this is, for anyone reporting something. */
const version = typeof __VERSION__ === 'string' ? __VERSION__ : '';
/** Two quavers in gold. Struck out when there is nothing to hear. */
export function quavers(c: HTMLCanvasElement, on: boolean) {
  const s = new Sheet(18, 18), ink = 0xff0c0d06, gold = on ? 0xff38a0d6 : 0xff98ae8c; NOTE.forEach((r, y) => [...r].forEach((d, x) => { if (d === '#') s.set(x + 3, y + 3, gold); }));
  if (!on) s.line(2, 15, 14, 3, ink, 3).line(2, 14, 15, 2, 0xffc0e8f8, 1); s.edge(ink); s.to(c);
}

/** What was touched, from the most particular to the least. Curtains and pages that move have their own sounds. */
const TOUCH: readonly (readonly [string, Cue])[] = [
  ['.gear .price', 'coins'], ['[data-put], .things .twist', 'choose'], ['.twist, .learn', 'quill'], ['.row, .pocket', 'parchment'], ['button, [role=button]', 'tap'],
];
export const touched = (e: Pick<Element, 'closest'>): Cue | null => TOUCH.find(([q]) => e.closest(q))?.[1] ?? null;

export function ears(game: HTMLElement, me: HTMLElement) {
  document.addEventListener('click', (ev) => { const t = ev.target as Element, b = t.closest('button'); if (b?.disabled || b?.id === 'note') return; const c = touched(t); if (c) cue(c); }, true);
  document.addEventListener('change', (ev) => { if (ev.target instanceof HTMLSelectElement) cue('quill'); }, true);

  const b = document.createElement('button'), pic = document.createElement('canvas'); b.id = 'note'; b.append(pic); (me.querySelector('.hp p') ?? me).append(b); // after his health, however long that gets
  const show = () => { const { on, music, effects } = sound.levels, any = on && music + effects > 0; quavers(pic, any); b.setAttribute('aria-label', any ? 'Sound' : 'Sound, off'); };
  let sheet: HTMLElement | null = null;
  const away = (ev: Event) => { if (sheet && !sheet.contains(ev.target as Node) && !b.contains(ev.target as Node)) close(); }, esc = (ev: KeyboardEvent) => { if (ev.key === 'Escape') { close(); b.focus(); } };
  function close() { sheet?.remove(); sheet = null; b.setAttribute('aria-expanded', 'false'); removeEventListener('pointerdown', away, true); removeEventListener('keydown', esc); }
  b.setAttribute('aria-expanded', 'false');
  b.onclick = () => {
    if (sheet) { cue('page'); return close(); }
    const { on, music, effects } = sound.levels, e = sheet = document.createElement('div'); e.id = 'volume'; e.className = 'bk bk-slip cream'; e.setAttribute('role', 'group'); e.setAttribute('aria-label', 'Sound');
    e.innerHTML = `<label>Music<input type="range" min="0" max="100" step="5" value="${Math.round(music * 100)}"></label><label>Effects<input type="range" min="0" max="100" step="5" value="${Math.round(effects * 100)}"></label><button type="button" class="bk-do line" aria-pressed="${!on}"><span>${on ? 'Silence' : 'Sound on'}</span></button><small>A phone set to silent stays silent.</small>${version ? `<small class="version">Underdeep ${version}</small>` : ''}`;
    const [m, f] = e.querySelectorAll('input'), q = e.querySelector('button')!, word = q.firstElementChild!, fill = () => { for (const i of [m, f]) i.style.setProperty('--at', `${i.value}%`); e.classList.toggle('off', !sound.levels.on); };
    const turn = (to: boolean) => { sound.set({ on: to }); word.textContent = to ? 'Silence' : 'Sound on'; q.setAttribute('aria-pressed', String(!to)); };
    m.oninput = () => { if (!sound.levels.on) turn(true); sound.set({ music: +m.value / 100 }); fill(); show(); };
    f.oninput = () => { if (!sound.levels.on) turn(true); sound.set({ effects: +f.value / 100 }); fill(); show(); }; f.onchange = () => cue('chop');
    q.onclick = () => { turn(!sound.levels.on); fill(); show(); };
    fill(); game.append(e); cue('parchment'); b.setAttribute('aria-expanded', 'true'); addEventListener('pointerdown', away, true); addEventListener('keydown', esc);
  };
  show();
}
