import './seek.css';
import { REGIONS, SKILLS, SKILL_IDS } from '../sim/data';
import type { State } from '../sim/engine';
import { KEEPSAKES } from '../sim/keepsakes';
import { FILES, PAGE, treeOf } from '../sim/library';
import { type Entry, KINDS, type Kind, type To, everything, seek } from '../sim/seek';
import { ALTERS, SUPPERS } from '../sim/work';
import { act, but, front, head, make, note, strip, ways } from './book/book';
import { type Glyph, chips, cutAll, disc, find, piece, shot } from './kit';

/* The one search, behind the glass in the corner of all four menus. It knows every skill, thing, foe and place he knows of, and pressing one
   goes to the page it is filed on. What can be found, and how well it fits, is sim/seek.ts. */
/** Something to press for anyone who does not know what to type. */
const WORDS = ['Burn', 'Trap', 'Stagger', 'Soften', 'Bleed', 'Heal', 'Gold'];
/** How many of a kind are shown before he asks for the rest. */
const FEW = 6;
const medal = (ico: string, his: boolean) => disc(ico as Glyph, his ? 'ready' : 'cool');
function picture(to: To, his: boolean): string {
  switch (to.at) {
    case 'skill': return medal(PAGE[to.id].ico, his);
    case 'passive': return medal(FILES[treeOf(to.limb)].ico, his);
    case 'thing': return piece(to.id);
    case 'find': case 'keep': return find(to.id);
    case 'keepsake': return find(KEEPSAKES[to.id]!.id);
    case 'supper': return find(SUPPERS[to.id].needs[0]);
    case 'upgrade': return find(ALTERS[to.id].find);
    case 'foe': return medal(SKILL_IDS.find((k) => SKILLS[k].from === to.id) ?? (REGIONS.some((r) => r.boss === to.id) ? 'boss' : 'fight'), his);
    case 'spot': return shot(to.id);
    default: return medal('places', his);
  }
}

export interface Hands { get(): State; /** To the page of something. */ to(at: To): void; /** Back to the menu he came from. */ back(): void }
export class Seeker {
  on = false; private words = ''; private whole = new Set<Kind>(); private known: Entry[] = [];
  private box = make<HTMLInputElement>('<input type="search" placeholder="A skill, a thing, a foe, a place" aria-label="Find anything" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search">');
  private out = make('<div class="found" aria-live="polite"></div>'); private body = make('<div class="body seek"></div>');
  constructor(private h: Hands) {
    this.box.oninput = () => { this.words = this.box.value; this.whole.clear(); this.fill(); this.up(); };
    this.box.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.h.back(); } if (e.key === 'Enter') this.box.blur(); };
  }
  /** The whole page. `from` is the menu it was opened over. */
  page(from: string): HTMLElement[] {
    this.known = everything(this.h.get()); this.body.replaceChildren(front('Find', 'It is in here somewhere.', 'sack'), this.box, this.out); this.fill();
    return [strip({ level: 2, back: { to: from, level: 1, go: () => this.h.back() }, title: 'Find' }), this.body];
  }
  /** Ready to type in. Has to happen while he is still pressing, or a phone keeps its keys to itself. */
  ready() { this.box.value = this.words; this.box.focus({ preventScroll: true }); this.box.select(); }
  /** Once there is something to read, the picture makes room for it. */
  private up() { if (this.words.trim()) this.body.scrollTop += Math.max(0, this.box.getBoundingClientRect().top - this.body.getBoundingClientRect().top - 18); }
  private fill() {
    const found = seek(this.words, this.known); this.out.replaceChildren();
    if (!this.words.trim()) this.out.append(note('Type a few letters, or press a word.'), ways('Words to try', WORDS.map((w) => ({ name: w, on: false, go: () => { this.box.value = this.words = w; this.fill(); this.up(); } })), true));
    else if (!found.length) this.out.append(note('Nothing by that name. Not yet, anyway.'));
    for (const { kind, list } of found) {
      const some = this.whole.has(kind) || list.length <= FEW + 1 ? list : list.slice(0, FEW); this.out.append(head(KINDS[kind], `${list.length}`));
      for (const e of some) this.out.append(but(`bk-card hit${e.his ? ' his' : ''}`, `<span class="pic">${picture(e.to, e.his)}</span><span><b>${e.name}</b><small class="bk-state">${e.note}</small><small>${e.text}</small></span>`, () => this.h.to(e.to)));
      if (some.length < list.length) this.out.append(act('plain', `All ${list.length}`, () => { this.whole.add(kind); this.fill(); }, { label: `Show all ${list.length} under ${KINDS[kind]}` }));
    }
    chips(this.out); cutAll(this.out);
  }
}
