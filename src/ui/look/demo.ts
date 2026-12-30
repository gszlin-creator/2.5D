import type { State } from '../../sim/engine';
import { LOOKS, look, wear } from './index';

/* Only for the comparison copy: starts him somewhere with everything to see, and lets you change looks as you play. */
export const demo = {
  start(s: State) {
    Object.assign(s, { level: 9, mile: 5, kills: 4, gold: 260, bossReady: true, grub: 14, scrap: 42, gear: { ...s.gear, blade: 4, coat: 5, lantern: 3, sack: 2 }, learnt: ['coals', 'skulls'], used: { kindle: 130, bonk: 74, guard: 22 }, twists: {} });
    s.party[0].slots = [{ skill: 'kindle', rule: 'ready' }, { skill: 'bonk', rule: 'ready' }, { skill: 'guard', rule: 'counter' }, { skill: 'gale', rule: 'burning' }]; s.party[0].energy = 70; s.party[0].hp = 1e9;
  },
  bar(host: HTMLElement, get: () => State, save: () => void) {
    const n = document.createElement('div'); n.id = 'looks'; n.setAttribute('role', 'group'); n.setAttribute('aria-label', 'Which look');
    LOOKS.forEach((l, i) => { const b = document.createElement('button'); b.textContent = `${i + 1}`; b.setAttribute('aria-label', l.name); b.title = l.name; b.onclick = () => { const book = host.dataset.layout === 'book', to = LOOKS[i] === look && !book ? (i + 1) % LOOKS.length : i; wear(to); mark(); said.textContent = look.name; said.classList.remove('gone'); void said.offsetWidth; said.classList.add('gone'); save(); }; n.append(b); });
    const f = document.createElement('button'); f.className = 'full'; f.textContent = '!'; f.title = 'Fill the lantern: his biggest move'; f.setAttribute('aria-label', f.title); f.onclick = () => { get().party[0].energy = 100; }; n.append(f);
    const said = document.createElement('b'); said.className = 'which'; n.append(said);
    const mark = () => n.querySelectorAll('button:not(.full)').forEach((b, i) => b.setAttribute('aria-pressed', `${LOOKS[i] === look}`)); mark(); host.append(n);
  },
};
