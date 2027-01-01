import './loading/city.css';

/* The loading page. Its picture and its movement are in loading/, and stand at the top of index.html, so it is there before this is. It says
   how far along things are by lighting lamps, and is turned over like a page when there is something to see. */
const page = document.getElementById('loading'), lamps = [...(page?.querySelectorAll('.on-lamps i') ?? [])];
const TURN = { in: 520, off: 760 }, wait = (ms: number) => new Promise<void>((f) => setTimeout(f, ms));
let up = !!page, after: (() => void)[] = [];

/** How far along it is, from 0 to 1. Lets the page be drawn before going on. */
export const told = (k: number) => { lamps.forEach((l, i) => l.classList.toggle('lit', i === 0 || i < Math.round(k * lamps.length))); return up && !document.hidden ? Promise.race([wait(200), new Promise<void>((f) => requestAnimationFrame(() => setTimeout(f)))]) : Promise.resolve(); };
/** Does this once the page is out of the way: at once if it is already. */
export const lifted = (f: () => void) => { if (up) after.push(f); else f(); };
/** Turns the page in, for the city, and waits until it covers everything. */
export async function turnIn() { if (!page) return; up = true; page.className = 'city in'; page.hidden = false; void told(0); await wait(TURN.in); page.classList.remove('in'); }
/** Turns it away. */
export function turnAway() {
  if (!up || !page || page.classList.contains('off')) return; void told(1); page.classList.add('off');
  void wait(TURN.off).then(() => { page.hidden = true; page.classList.remove('off'); up = false; const all = after; after = []; for (const f of all) f(); });
}
