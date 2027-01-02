import './album.css';
import type { FoeId, RegionId } from '../../sim/data';
import type { State } from '../../sim/engine';

/* Pictures for Places and Foes that nobody has to paint: a place's is taken from the fight as it is drawn there, and a foe's from its own model.
   So a new place or a new foe has its picture the first time he meets it. They are kept between visits; losing them costs nothing but a moment. */

const store = (key: string) => { try { return JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, string>; } catch { return {}; } };
const keep = (key: string, all: Record<string, string>) => { try { localStorage.setItem(key, JSON.stringify(all)); } catch { /* no room: they are taken again next time */ } };

// ---- places
const CARDS = 'underdeep.postcards', W = 160, H = 90;
const cards = store(CARDS), fresh = new Set<string>();
/** The picture of a place, if he has been there since pictures were taken. */
export const postcard = (id: RegionId) => (cards[id] ? `<img class="shot post" alt="" src="${cards[id]}">` : '');
/** A menu lies over the fight, as it does on anything but a wide screen. */
const covered = () => { const g = document.getElementById('game'); return !!g?.classList.contains('open') && g.dataset.layout !== 'book' && g.dataset.layout !== 'stack'; };
/** Called once the fight has been drawn: takes a place's picture, once a visit, when a foe has been standing there a moment and no menu is over it. */
export function develop(s: State) {
  const e = s.enemy; if (fresh.has(s.place) || s.mode !== 'fight' || s.bossRun || !e || e.age < 1.5 || e.age > 4 || covered()) return;
  const from = document.getElementById('stage') as HTMLCanvasElement | null; if (!from || from.width < W || from.height < H) return;
  // the widest 16 by 9 the view holds, about the fighters: they stand a little above the middle of a tall view
  const w = Math.min(from.width, (from.height * 16) / 9), h = (w * 9) / 16, x = (from.width - w) / 2, y = Math.max(0, Math.min(from.height - h, from.height * (from.height > from.width ? 0.36 : 0.5) - h / 2));
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; g.drawImage(from, x, y, w, h, 0, 0, W, H);
  // a frame that has not been drawn yet comes out empty
  const d = g.getImageData(0, 0, W, H).data; let lit = 0; for (let i = 0; i < d.length; i += 64) lit += d[i] + d[i + 1] + d[i + 2]; if (lit < 2000) return;
  fresh.add(s.place); cards[s.place] = c.toDataURL('image/jpeg', 0.82); keep(CARDS, cards);
}

// ---- foes
/* Drawing a foe up for its portrait takes a second or more, so they are made ahead by tools/mugs.mjs and fetched the first time the page is opened. */
let mugs: Record<string, string> | null = null, asked = false;
const img = (id: string) => (mugs?.[id] ? `<img alt="" src="${mugs[id]}">` : '');
/** Room for a foe's portrait. It is there at once if they have come; otherwise `hang` brings it. */
export const mug = (id: FoeId) => `<span class="mug" data-mug="${id}">${img(id)}</span>`;
/** Fills the portraits a page is waiting for, fetching them the first time. */
export function hang(root: ParentNode) {
  const fill = (from: ParentNode) => from.querySelectorAll<HTMLElement>('.mug:empty').forEach((e) => { e.innerHTML = img(e.dataset.mug!) || '<i></i>'; });
  if (mugs) return fill(root); if (asked) return; asked = true;
  fetch(new URL('mugs.json', document.baseURI)).then((r) => r.json()).then((m: Record<string, string>) => { mugs = m; fill(document); }).catch(() => { asked = false; });
}
