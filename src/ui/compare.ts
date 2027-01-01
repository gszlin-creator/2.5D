import { chart } from '../sim/depth';
import { type LOOKS, setLook } from './look';
import type { Panel } from './panel';
import type { Numbers } from './numbers';
import type { State } from '../sim/engine';
import type { Stage } from '../render/stage';
import { FLOURISH, SENDOFF, SKILLS } from '../sim/data';

/* Two interface looks beside each other while he fights, and the big moments on demand. Only in a copy built with VITE_COMPARE=1. */
export function compare({ state, panel, numbers, stage }: { state: State; panel: Panel; numbers: Numbers; stage: Stage }) {
  // rooms along the old road, which went through every place in turn
  const rooms = () => chart(Object.assign(state, { dives: undefined, place: undefined }));
  // a fresh visitor starts a little way in, so that there is something in every menu
  if (state.level === 1 && state.mile === 1) { Object.assign(state, { level: 9, mile: 5, kills: 2, gold: 260, grub: 14, scrap: 42, learnt: ['coals', 'skulls'], used: { kindle: 130, bonk: 74, guard: 22 } }); state.party[0].slots = [{ skill: 'kindle', rule: 'ready' }, { skill: 'bonk', rule: 'ready' }, { skill: 'guard', rule: 'counter' }, { skill: 'gale', rule: 'burning' }]; state.party[0].hp = 337; rooms(); }
  const e = document.createElement('div'); e.id = 'compare'; let n = 0;
  e.innerHTML = `<style>#compare{position:absolute;left:6px;top:112px;z-index:9;display:grid;gap:3px;width:72px}#compare button{font:700 14px/1 'Alegreya Sans',sans-serif;height:30px;border:0;background:#0b1210d9;color:#f3ead2;text-align:left;padding:0 8px;cursor:pointer}#compare button[aria-pressed=true]{background:#f3ead2;color:#0b1210}#compare hr{border:0;margin:2px}#compare button:focus-visible{outline:2px solid #f3ead2}[data-layout=strip] #compare{top:92px}[data-layout=strip] #compare button,[data-layout=rail] #compare button{height:26px}[data-layout=rail] #compare{top:100px}#game.open:is([data-layout=tall],[data-layout=strip],[data-layout=stack],[data-layout=rail]) #compare :is(hr,button:not([data-k])){display:none}#game.open[data-layout=strip] #compare{top:auto;bottom:3px;width:150px;grid-template-columns:1fr 1fr}</style>`;
  const add = (t: string, f: () => void, k?: string) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; if (k) b.dataset.k = k; e.append(b); };
  const pick = (k: keyof typeof LOOKS) => { setLook(k); panel.repaint(); for (const b of e.querySelectorAll<HTMLElement>('[data-k]')) b.setAttribute('aria-pressed', String(b.dataset.k === k)); };
  const clear = () => { if (matchMedia('(max-width: 599px)').matches) panel.open(null); }, view = document.getElementById('view')!;
  // a copy built with VITE_COMPARE=paid is for watching fights end, and has nothing else in it
  if (import.meta.env.VITE_COMPARE === 'paid') {
    let boss = 0, due = 0;
    const ripe = () => state.enemy && state.mode === 'fight'; const finish = (wait: number) => { clearInterval(due); const from = performance.now(); due = window.setInterval(() => { if (performance.now() - from > wait && ripe()) { state.enemy!.hp = Math.min(state.enemy!.hp, 1); } else if (performance.now() - from > wait + 800 && !state.enemy) clearInterval(due); }, 100); };
    const go = (mile: number, run: boolean) => { clear(); Object.assign(state, { mile, kills: 0, bossReady: false, bossRun: run, enemy: null, mode: 'walk', timer: run ? 3 : 0.8, job: 'fight' }); rooms(); state.bossRun = run; state.party[0].hp = 1e4; stage.restore(state); if (run) { stage.approachBoss(); panel.meet(); } };
    add('Creep', () => { if (state.bossRun || !state.enemy) go([1, 2, 3, 4, 6, 7, 8, 9, 12, 13][n++ % 10], false); finish(900); });
    add('Boss', () => { go([5, 10, 15, 20][boss++ % 4], true); finish(5200); });
    document.getElementById('game')!.append(e); return;
  }
  add('Live now', () => pick('mono'), 'mono'); add('Storybook', () => pick('fable'), 'fable'); e.append(document.createElement('hr'));
  add('Skill', () => { clear(); const own = state.party[0].slots.filter((x) => !!x); numbers.say(SKILLS[own[n++ % own.length]!.skill].name, 'call', 0, view.clientHeight); });
  add('Creep paid', () => { clear(); numbers.say(SENDOFF, 'paid', 0, 0); }); add('Boss paid', () => { clear(); numbers.say(FLOURISH, 'paidboss', 0, 0); });
  add('Boss', () => { clear(); panel.meet(); }); add('New place', () => { clear(); panel.arrive(state.place); });
  document.getElementById('game')!.append(e); pick(new URLSearchParams(location.search).get('look') === 'mono' ? 'mono' : 'fable');
}
