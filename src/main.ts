import './ui/style.css';
import { TICK } from './sim/data';
import { type State, catchUp, newGame, settle, step } from './sim/engine';
import { Stage } from './render/stage';
import { Panel } from './ui/panel';
import { layoutFor } from './ui/layout';

// The game's first working title. Kept, so that saves made before the rename still load.
const KEY = 'lanternroad.v2';

function load(): { state: State; at: number } | null {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return d?.state?.v === 2 ? d : null;
  } catch { return null; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ state, at: Date.now() })); } catch { /* private mode: play on without saving */ }
}

const saved = load();
if (saved) settle(saved.state);
const state: State = saved?.state ?? newGame((Math.random() * 2 ** 31) | 0);

const pops = document.getElementById('pops')!;
const stage = new Stage(document.getElementById('stage') as HTMLCanvasElement, (text, kind, x, y) => {
  if (pops.childElementCount > 24) pops.firstElementChild!.remove();
  const n = document.createElement('span');
  n.textContent = text; n.className = kind;
  const half = kind.startsWith('call') || kind === 'word' ? text.length * 4.6 + 12 : 14;
  n.style.left = `${Math.max(half, Math.min(pops.clientWidth - half, x))}px`; n.style.top = `${Math.max(118, y)}px`;
  n.onanimationend = () => n.remove();
  pops.append(n);
});
const panel = new Panel(stage.face(), () => state, () => stage.approachBoss(), save);
addEventListener('resize', () => panel.arrange(layoutFor(innerWidth, innerHeight)));
new ResizeObserver(() => stage.resize()).observe(document.getElementById('view')!);
stage.resize();

function resume(at: number) {
  const gone = (Date.now() - at) / 1000;
  if (gone < 5 || state.bossRun) return;
  const a = catchUp(state, gone);
  stage.restore(state);
  if (gone > 60) panel.away(a);
}
if (saved) resume(saved.at); else panel.hint('The Merchant walks and fights alone. You decide how: open Rotation.', 9);
stage.restore(state);

let last = performance.now(), debt = 0, hiddenAt = 0, sinceSave = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); save(); }
  else { if (hiddenAt) resume(hiddenAt); last = performance.now(); debt = 0; }
});
addEventListener('pagehide', save);

function frame(now: number) {
  const dt = Math.max(0, Math.min(0.25, (now - last) / 1000));
  last = now; debt += dt;
  while (debt >= TICK) {
    debt -= TICK;
    const ev = step(state);
    if (ev.length) { stage.events(ev); panel.events(ev); }
  }
  stage.setFight(state.enemy, state.party[0]);
  stage.frame(dt);
  panel.frame();
  if ((sinceSave += dt) > 10) { sinceSave = 0; save(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (import.meta.env.DEV) Object.assign(window, { game: { state, stage, panel, step } });
