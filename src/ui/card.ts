import { look } from './look';
import { Sheet } from './look/dots';
import { cue } from '../sound';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
let going = 0;
/** A title card over the scene while he walks: a new place, or a boss at the door. Looks without one show nothing. */
export function overture(host: HTMLElement, title: string, over: string, under: string, boss = false, life = 2.7) {
  document.getElementById('card')?.remove(); if (!look.card) return; cue(boss ? 'unroll' : 'card');
  const mine = ++going, side = document.getElementById('skills')!.getBoundingClientRect(), w = side.height > side.width ? side.left - host.getBoundingClientRect().left : host.clientWidth, view = host.clientHeight, d = w >= 1100 ? 2 : 1, h = Math.min(view * 0.62, w < 700 ? 290 : 320 * d), s = new Sheet(w / d, h / d), c = document.createElement('canvas'), e = document.createElement('div'); e.id = 'card';
  const line = (t: string, cls: string, y: number) => { const p = document.createElement('p'); p.className = cls; p.textContent = t; p.style.top = `${h * y}px`; return p; };
  c.style.width = `${s.w * d}px`; c.style.height = `${s.h * d}px`; e.style.width = `${w}px`; e.style.top = `${Math.max(view < 640 ? 40 : 90, view * 0.38 - h / 2)}px`; e.setAttribute('role', 'status'); e.append(c, ...(h < 260 ? [] : [line(over, 'over', 0.735)]), line(under, 'sub', h < 260 ? 0.845 : 0.81)); host.append(e);
  const t0 = performance.now(), step = (now: number) => {
    const t = Math.max(0, now - t0) / 1000; if (mine !== going || t >= life) { e.remove(); return; }
    if (t > life - 0.5) e.classList.add('gone'); s.d.fill(0); look.card?.(s, title, boss, calm.matches ? 1.6 : t, calm.matches ? 9 : life); s.to(c); requestAnimationFrame(step);
  }; requestAnimationFrame(step);
}
