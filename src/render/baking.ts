import { pack } from './bake';
import { KEPT } from './clay';
import { goblin } from './goblin';

/** What the Merchant sets out in, worked out and packed. Run by a build, never by the game. */
export function bake(): Record<string, string> { goblin(); return Object.fromEntries([...KEPT].map(([n, g]) => [n, pack(g)])); }
