/* One small set of words runs through everything: a skill, a weapon, a temper and a knot that all say "burn" belong together. Pressing the word
   anywhere shows all of them, which is how anyone finds their way once there are hundreds of things. */
export type Word = 'burn' | 'trap' | 'stagger' | 'soften' | 'block' | 'heal' | 'lantern' | 'rest' | 'temper';
export const WORDS: Record<Word, { name: string; text: string; find: RegExp }> = {
  burn: { name: 'Burn', text: 'The foe takes fire damage every second until it goes out.', find: /\b(burn\w*|flames?|fire|alight)\b/i },
  trap: { name: 'Trap', text: 'Everything the foe does is 40% slower.', find: /\b(traps?|trapped)\b/i },
  stagger: { name: 'Stagger', text: 'The foe stands helpless and takes a third more. Answer a big move to cause it.', find: /\bstagger\w*\b/i },
  soften: { name: 'Soften', text: 'The foe’s next hit does 60% less.', find: /\b(soften\w*|60% less)\b/i },
  block: { name: 'Block', text: 'Stops most of a blow. Block a red cast to stagger the foe.', find: /\b(block\w*|red casts?)\b/i },
  heal: { name: 'Heal', text: 'Gives back health.', find: /\bheal(s|ing|ed)?\b/i },
  lantern: { name: 'Lantern', text: 'Fills as he fights. When it is full, Paid in Full is thrown.', find: /\b(lantern|Paid in Full)\b/i },
  rest: { name: 'Rest', text: 'How long before a skill can be used again.', find: /\b(rests?|ready|sooner)\b/i },
  temper: { name: 'Temper', text: 'Fills in a fight, and turns him into something else when it is full.', find: /\b(temper|turned|turning|turns)\b/i },
};
export const WORD_IDS = Object.keys(WORDS) as Word[];
export const wordsIn = (t: string) => WORD_IDS.filter((w) => WORDS[w].find.test(t));
/** The first time each word comes up, it can be pressed. */
export function wordy(t: string) {
  const at = WORD_IDS.flatMap((w) => { const m = WORDS[w].find.exec(t); return m ? [{ w, i: m.index, n: m[0] }] : []; }).sort((a, b) => a.i - b.i); let out = '', from = 0;
  for (const { w, i, n } of at) { if (i < from) continue; out += `${t.slice(from, i)}<button class="word" data-word="${w}">${n}</button>`; from = i + n.length; }
  return out + t.slice(from);
}
