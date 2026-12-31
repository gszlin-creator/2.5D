import { type LOOKS, setLook } from './look';
import type { Panel } from './panel';
import type { Numbers } from './numbers';
import type { State } from '../sim/engine';
import { SKILLS } from '../sim/data';

/* Two interface looks beside each other while he fights, and the big moments on demand. Only in a copy built with VITE_COMPARE=1. */
export function compare({ state, panel, numbers }: { state: State; panel: Panel; numbers: Numbers }) {
  // a fresh visitor starts a little way in, so that there is something in every menu
  if (state.level === 1 && state.mile === 1) { Object.assign(state, { level: 9, mile: 5, kills: 2, gold: 260, grub: 14, scrap: 42, gear: { ...state.gear, blade: 4, coat: 5, lantern: 3, sack: 2 }, learnt: ['coals', 'skulls'], used: { kindle: 130, bonk: 74, guard: 22 } }); state.party[0].slots = [{ skill: 'kindle', rule: 'ready' }, { skill: 'bonk', rule: 'ready' }, { skill: 'guard', rule: 'counter' }, { skill: 'gale', rule: 'burning' }]; state.party[0].hp = 337; }
  const e = document.createElement('div'); e.id = 'compare'; let n = 0;
  e.innerHTML = `<style>#compare{position:absolute;left:6px;top:112px;z-index:9;display:grid;gap:3px;width:72px}#compare button{font:700 14px/1 'Alegreya Sans',sans-serif;height:30px;border:0;background:#0b1210d9;color:#f3ead2;text-align:left;padding:0 8px;cursor:pointer}#compare button[aria-pressed=true]{background:#f3ead2;color:#0b1210}#compare hr{border:0;margin:2px}#compare button:focus-visible{outline:2px solid #f3ead2}[data-layout=strip] #compare{top:92px}[data-layout=strip] #compare button,[data-layout=rail] #compare button{height:26px}[data-layout=rail] #compare{top:100px}#game.open:is([data-layout=tall],[data-layout=strip],[data-layout=stack],[data-layout=rail]) #compare :is(hr,button:not([data-k])){display:none}#game.open[data-layout=strip] #compare{top:auto;bottom:3px;width:150px;grid-template-columns:1fr 1fr}</style>`;
  const add = (t: string, f: () => void, k?: string) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; if (k) b.dataset.k = k; e.append(b); };
  const pick = (k: keyof typeof LOOKS) => { setLook(k); panel.repaint(); for (const b of e.querySelectorAll<HTMLElement>('[data-k]')) b.setAttribute('aria-pressed', String(b.dataset.k === k)); };
  const clear = () => { if (matchMedia('(max-width: 599px)').matches) panel.open(null); }, view = document.getElementById('view')!;
  add('Live now', () => pick('mono'), 'mono'); add('Storybook', () => pick('fable'), 'fable'); e.append(document.createElement('hr'));
  add('Skill', () => { clear(); const own = state.party[0].slots.filter((x) => !!x); numbers.say(SKILLS[own[n++ % own.length]!.skill].name, 'call', 0, view.clientHeight); });
  add('Finisher', () => { clear(); numbers.say('Paid in Full', 'callcore', 0, 0); });
  add('Boss', () => { clear(); panel.meet(state.mile); }); add('New place', () => { clear(); panel.arrive(state.mile); });
  document.getElementById('game')!.append(e); pick(new URLSearchParams(location.search).get('look') === 'mono' ? 'mono' : 'fable');
}
