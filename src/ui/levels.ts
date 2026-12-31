import { Sheet, hash, ramp } from './look/dots';

/* How deep a page is, and so what it is made of: 1 green lacquer, 2 oak and gold, 3 wine velvet. Whatever leads down wears the colour of
   where it goes, the way back the colour above. The same looks as the skill cabinet's, so that the whole game has one set of levels. */
export function stuffs() {
  const tile = (n: number, w: number, h: number, f: (x: number, y: number) => number) => { const c = document.createElement('canvas'); new Sheet(w, h).fill(f).to(c); document.documentElement.style.setProperty(`--stuff${n}`, `url(${c.toDataURL()})`); };
  const [dark, grain] = ramp('1b0f06 301d0e'), [seam, sheen, stud] = ramp('1a0710 32121f 7a3049');
  tile(2, 96, 40, (x, y) => { const q = Math.floor(y / 20), v = y % 20; if (v === 0) return dark; if (v === 1) return grain; if ((x + q * 41) % 96 === 0) return dark; const wave = Math.round(Math.sin((x / 96) * Math.PI * 2 + q) * 1.4); return (v + wave) % 6 === 0 && hash(x >> 3, y, q) > 0.35 ? (hash(x >> 4, y) > 0.5 ? dark : grain) : 0; });
  tile(3, 24, 24, (x, y) => { const a = (x + y) % 24, b = (x - y + 24) % 24; return a === 0 && b === 0 ? stud : a === 0 || b === 0 ? seam : a === 1 || b === 1 ? sheen : 0; });
}
/** Down through the thing he pressed, or back out into it. `swap` changes what is on the sheet. */
export function dive(sheet: HTMLElement, way: 'dive' | 'rise', at: { x: number; y: number }, swap: () => void) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !sheet.childElementCount) return swap();
  sheet.querySelector(':scope > .ghost')?.remove();
  const box = sheet.getBoundingClientRect(), ghost = document.createElement('div'), slid = sheet.querySelector('.body')?.scrollTop ?? 0, deep = [...sheet.classList].find((c) => /^lv\d/.test(c)) ?? 'lv1', style = getComputedStyle(sheet);
  ghost.className = `ghost ${deep}`; ghost.inert = true; ghost.setAttribute('aria-hidden', 'true'); ghost.style.gridTemplateRows = style.gridTemplateRows; ghost.style.padding = style.padding; ghost.append(...sheet.childNodes);
  swap(); sheet.append(ghost); const body = ghost.querySelector('.body'); if (body) body.scrollTop = slid;
  sheet.style.setProperty('--ex', `${at.x - box.left}px`); sheet.style.setProperty('--ey', `${at.y - box.top}px`);
  sheet.classList.remove('dive', 'rise'); void sheet.offsetWidth; sheet.classList.add('moving', way);
  setTimeout(() => { ghost.remove(); if (!sheet.querySelector(':scope > .ghost')) sheet.classList.remove('moving', 'dive', 'rise'); }, 300);
}
