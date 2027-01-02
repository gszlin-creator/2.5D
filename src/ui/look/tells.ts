import './tells.css';
import type { State } from '../../sim/engine';
import { has } from '../../sim/cards';
import { TRAITS } from '../../sim/creeps';
import { FOES, type SkillId } from '../../sim/data';
import { SEALS, TIES, kindOf, pageOf, wants, type Seal } from '../../sim/library';

/* What a fight says about his four while it is going on, so that the set-ups the cabinet talks about can be watched happening:
   the states the foe is in, under its health; the plate behind each skill, as in the menus; and gold on a skill that wants a state the foe is in now.
   Nothing here touches the rules. A new seal shows by itself once it is in SEALS and `holds` can tell when it is on. */

/** Seconds a boss keeps the great lettering once it has stepped in. After that its name is as quiet as anyone's. */
const GRAND = 4;

const holds: Record<Seal, (s: State) => boolean> = {
  burn: (s) => s.enemy!.burn > 0, trap: (s) => s.enemy!.slow > 0, stagger: (s) => s.enemy!.stagger > 0, sharp: (s) => (s.party[0].sharp ?? 0) > 0,
};
/** The states the foe in front of him is in. */
export const sealsOn = (s: State): Seal[] => (s.enemy ? SEALS.filter((k) => holds[k](s)) : []);

/** What a skill's button wears in a fight: its plate, and `wants` while the foe is in a state it cashes in on. */
export function tellSkill(s: State, id: SkillId, on: Seal[]): string {
  const p = pageOf(id); if (!p) return '';
  const now = wants(p).some((t) => on.includes(t)) || (id === 'bonk' && on.includes('trap') && has(s, 'not-fair'));
  return ` k-${kindOf(p)}${now ? ' wants' : ''}`;
}

/** The foe's name plate: loud for a boss as it arrives, and under its health the trait it shares with its place and the states it is in. */
export function tellFoe(box: HTMLElement, s: State, on: Seal[]) {
  const e = s.enemy; if (!e) return;
  const grand = !!FOES[e.id].boss && e.age < GRAND; if (box.classList.contains('grand') !== grand) box.classList.toggle('grand', grand);
  let row = box.querySelector<HTMLElement>('.tells'); if (!row) { row = document.createElement('span'); row.className = 'tells'; box.append(row); }
  const key = `${e.trait} ${on.join(' ')}`; if (row.dataset.k === key) return;
  row.dataset.k = key; row.innerHTML = (e.trait ? `<i class="trait ${e.trait}">${TRAITS[e.trait].name}</i>` : '') + on.map((t) => `<i>${TIES[t].name}</i>`).join('');
}

/** On the boss's ribbon, before he goes in: each kind of big move it has, and whether anything in his four answers it as he stands. */
export function tellBoss(box: HTMLElement, moves: { kind: 'heavy' | 'channel'; name: string; met: boolean; turned?: boolean }[], tricks: { name: string; hint: string; met: boolean }[] = []) {
  const line = box.querySelector('small'); if (!line) return; const key = moves.map((m) => `${m.kind}${+m.met}${+!!m.turned}`).join(' ') + tricks.map((t) => t.name + +t.met).join(); if (line.dataset.k === key) return;
  line.dataset.k = key; line.querySelectorAll('i').forEach((e) => e.remove());
  const say = (m: (typeof moves)[number]) => { const e = document.createElement('i'); e.className = `omen ${m.kind}${m.met ? ' met' : ''}`; e.textContent = `${m.kind === 'heavy' ? 'Red' : 'Violet'} ${m.met ? 'answered' : m.turned ? 'only when turned' : 'unanswered'}`; e.title = m.name; line.append(e); };
  // what he lacks first, then what it has learnt down here, the newest first: what there is no room for is left out whole, and was said as it came into view
  moves.filter((m) => !m.met).forEach(say);
  for (const t of [...tricks].reverse()) { const e = document.createElement('i'); e.className = 'omen met trick'; e.textContent = t.met ? `${t.name} answered` : t.name; e.title = t.hint; line.append(e); }
  moves.filter((m) => m.met).forEach(say);
}
