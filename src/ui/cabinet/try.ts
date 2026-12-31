import '../style.css';
import '../look/look.css';
import '../look/fable.css';
import './cabinet.css';
import { ready } from '../kit';
import { hash } from '../look/dots';
import { type State, newGame } from '../../sim/engine';
import { FILE_IDS, LIMBS, LINE, PAGES, type Shelf, byLevel, learn, open, spare, unlock } from '../../sim/library';
import { type Kit, FIRST_THINGS, ITEM_IDS, firstKit } from '../../sim/hoard';
import { Cabinet, type Loadout } from './cabinet';

/* A copy for trying the cabinet away from the fight, at three levels. It keeps its own save and touches no other. */
const KEY = 'underdeep.cabinet.v6', PACE = [3, 12, 40];
interface Kept { shelf: Shelf; sets: Loadout[]; size: number }
const LEVEL: Record<number, Partial<State>> = { 3: { level: 3, mile: 3, gear: { blade: 1, sack: 1, coat: 1, lantern: 1 } }, 12: { level: 12, mile: 10, gear: { blade: 5, sack: 5, coat: 5, lantern: 5 } }, 40: { level: 40, mile: 45, gear: { blade: 19, sack: 19, coat: 19, lantern: 19 } } };
function start(size: number): Kept {
  const small = size < 12, all = size > 30, taught = PAGES.filter((p) => p.from === 'foe' || p.from === 'boss').map((p) => p.id), kit: Kit = small ? firstKit() : { hand: all ? 'jotunn' : 'cleaver', wear: 'watchman', sack1: 'orb', sack2: 'tin' };
  const shelf: Shelf = { known: [...byLevel(size), ...(small ? [] : all ? taught : taught.filter((k) => k === 'sharpen'))], fresh: [], slots: ['lit-bottle', 'headbutt', 'patched-bellows', 'pot-lid'], uses: {}, unlocked: [], points: size - 1, met: all ? ['arson'] : [], wanted: null, places: small ? [2, 1, 1, 1] : all ? [9, 7, 6, 4] : [4, 3, 3, 2], notes: small ? 40 : 260, rare: small ? [] : ['The Sexton’s Ledger'], kit, things: small ? [...FIRST_THINGS] : all ? [...ITEM_IDS] : [...FIRST_THINGS, 'watchman', 'orb', 'tin', 'nothing', 'sock', 'jotunn', 'spade'], broken: small || all ? [] : ['spade'], form: null, auto: 'tap' };
  for (const l of all ? Object.keys(LIMBS).flatMap((k) => LINE[k].map(() => k)) : small ? ['armed'] : ['unarmed', 'unarmed/battering-ram', 'armed', 'armed/one-handed/scrapping', 'armed/one-handed/scrapping', 'tinker', 'mend', 'hob']) if (spare(shelf) > 2 || small) unlock(shelf, l);
  shelf.fresh = shelf.known.slice(-1); shelf.known.forEach((k, i) => { shelf.uses[k] = Math.round((size * 100) / (1 + hash(i, 3) * 30)); }); for (const k of shelf.slots) shelf.uses[k!] = size * 100;
  const one = (name: string, four: Loadout['four'] = null, boss?: Loadout['boss']): Loadout => ({ name, four, kit, form: null, boss });
  return { shelf, size, sets: [{ ...one('For the road', [...shelf.slots]), form: shelf.form }, one('Something odd', small ? null : ['pocket-sand', 'jaw-trap', 'patched-bellows', 'lit-bottle'].map((k) => (shelf.known.includes(k) ? k : 'headbutt'))), one('Free'), one('', small ? null : ['lit-bottle', 'patched-bellows', 'pot-lid', 'quick-stitches'], 'watchman'), one('', null, 'ferryman'), one('', null, 'toad'), one('', null, 'moth')] };
}
let kept: Kept; try { kept = JSON.parse(localStorage.getItem(KEY)!) ?? start(12); } catch { kept = start(12); }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* private mode */ } };
await ready;
/** What a level brings: a point, and any skill that comes by itself. */
const up = () => { const s = kept.shelf; s.points++; for (const k of byLevel(s.points + 1)) learn(s, k); };
const root = document.getElementById('cab')!, q = new URLSearchParams(location.search); if (q.has('strip')) document.documentElement.style.setProperty('--sar', '84px');
const cab = new Cabinet(root, {
  get: () => kept.shelf, body: () => Object.assign(newGame(7), LEVEL[kept.size], { level: kept.shelf.points + 1 }), keep, get sets() { return kept.sets; },
  pretend() { up(); },
  foot() {
    const e = document.createElement('div'); e.className = 'trial'; e.innerHTML = '<p>Trial copy. Your real game is untouched. Start again with:</p><div></div>';
    for (const n of PACE) { const b = document.createElement('button'); b.textContent = `Level ${n}`; b.setAttribute('aria-pressed', String(kept.size === n)); b.onclick = () => { kept = start(n); keep(); cab.draw(); cab.say(`He is level ${n}.`); }; e.lastElementChild!.append(b); }
    { const b = document.createElement('button'); b.className = 'more'; b.textContent = 'Pretend he gained a level'; b.onclick = () => { up(); kept.shelf.points--; cab.level(); }; e.append(b); }
    const left = PAGES.filter((p) => p.from !== 'tree' && !p.level && open(kept.shelf, p.file) && !kept.shelf.known.includes(p.id)); if (left.length) { const b = document.createElement('button'); b.className = 'more'; b.textContent = 'Pretend a foe taught him something'; b.onclick = () => cab.taught(left[Math.floor(Math.random() * left.length)].id); e.append(b); }
    if (FILE_IDS.includes('arson') && !open(kept.shelf, 'arson')) { const b = document.createElement('button'); b.className = 'more'; b.textContent = 'Pretend he used a fire bottle and the bellows'; b.onclick = () => { kept.shelf.met.push('arson'); keep(); cab.draw(); cab.say('A new drawer, and a smell of smoke: Arsonist.'); }; e.append(b); }
    if (FILE_IDS.includes('gem') && !open(kept.shelf, 'gem')) { const b = document.createElement('button'); b.className = 'more'; b.textContent = 'Pretend he collected fifty kinds of rock'; b.onclick = () => { kept.shelf.met.push('gem'); keep(); cab.draw(); cab.say('A drawer nobody had mentioned: Gem Wizard.'); }; e.append(b); } return e;
  },
});
const arrange = () => { const side = parseFloat(getComputedStyle(document.getElementById('safe')!).right) || 0; if (side >= 40 && innerHeight > innerWidth) root.dataset.strip = '1'; else delete root.dataset.strip; };
new ResizeObserver(() => { arrange(); cab.draw(); }).observe(document.getElementById('safe')!);
if (q.get('n')) kept = start(+q.get('n')!);
arrange(); cab.draw(); Object.assign(window, { cab, kept: () => kept });
