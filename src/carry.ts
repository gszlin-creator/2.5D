import { best } from './sim/depth';
import type { State } from './sim/engine';

export interface Saved { state: State; at: number }

const MARK = '#save=';

/** A save lives in the browser under one web address. This packs it into a link, so it can follow him to another.
    The part after the # stays in the browser: it is never sent to the server. */
export const pack = (d: Saved) => MARK + encodeURIComponent(btoa(JSON.stringify(d)));

/** The save in a link, if there is a sound one. Anyone can write a link, so nothing that could carry markup gets in. */
export function unpack(hash: string): Saved | null {
  if (!hash.startsWith(MARK)) return null;
  try {
    const text = atob(decodeURIComponent(hash.slice(MARK.length))), d = JSON.parse(text);
    const sound = !/[<>&\\]|__proto__/.test(text) && d.state.v === 2 && [d.at, d.state.level, d.state.xp, d.state.gold, d.state.mile].every(Number.isFinite) && Array.isArray(d.state.party) && d.state.party.length > 0;
    return sound ? d : null;
  } catch { return null; }
}

/** The deepest a save has been. Before the places had depths of their own, its room said so. */
const deepest = (s: State) => (s.dives ? best(s) : s.mile);
/** Which of two saves has come further. The one already here wins a tie. */
export const further = (here: Saved | null, sent: Saved | null) =>
  !here || (sent && (deepest(sent.state) - deepest(here.state) || sent.state.level - here.state.level || sent.state.xp - here.state.xp) > 0) ? sent ?? here : here;
