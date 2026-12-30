import type { RegionId } from '../sim/data';
import type { Item } from './models';

/* How each stretch of the underworld looks. A new region is one entry in REGIONS (src/sim/data.ts) for its name and
   notes, one here, and a layout in DRESS (world.ts). There is no sky anywhere: only vaulting, roots, chains and the dark. */

type C = string;
export interface Light { key: C; top: C; low: C; amb: C; gnd: C }
export interface Look {
  /** While the road's lamps are lit, and after they go out. */
  lit: Light; out: Light;
  /** Colours of the ground, the paving, bare rock, and of everything built from stone. */
  dirt: C; moss: C; rock: C; paving: C; stone: C;
  /** How much of the paving is left, 0..1, and how far it reaches from the middle of the road. */
  pave: number; wide: number;
  /** How much of the ground grows, and in which colours. */
  growth: number; blades: [C, C];
  leaf: C[]; bushes: number;
  /** Clusters of stone teeth hanging from the roof. */
  teeth: number;
  /** Posts and chains along the road, how far back everything stands from it, and what lies about. */
  kerb: boolean; verge: number; litter: number; scraps: Item[];
  /** What glows here when nothing else does. */
  spore: C;
  /** flood: 0 a canal behind the road, 1 water up to the kerb. melt: 1 when the canal carries slag. */
  flood: number; melt: number;
  /** How much mist lies about, and how wet the stones are. */
  haze: number; wet: number;
}

export const LOOKS: Record<RegionId, Look> = {
  chapel: {
    lit: { key: 'f0a868', top: '0b0d16', low: '2c4646', amb: '6c7c8c', gnd: '3a3230' }, out: { key: '5c8cb0', top: '04060e', low: '143238', amb: '3c5c80', gnd: '161e2c' },
    dirt: '594e49', moss: '41493b', rock: '5e5961', paving: '757078', stone: '817a83', pave: 0.95, wide: 3.1, growth: 0.16, blades: ['3c4a38', '74745a'],
    leaf: ['34463a', '4a5440'], bushes: 2, teeth: 1, kerb: true, verge: 1.25, litter: 11, scraps: ['rubble0', 'rubble1', 'bones0', 'bones1', 'candles0', 'candles2', 'rubble1', 'tuft0'], spore: '3cb89c', flood: 0, melt: 0, haze: 0.75, wet: 0.12,
  },
  undercroft: {
    lit: { key: 'e0c498', top: '060e16', low: '1e5258', amb: '4c8c9c', gnd: '1e3034' }, out: { key: '4ca0b0', top: '03080e', low: '0f3a42', amb: '34708a', gnd: '101f28' },
    dirt: '46544d', moss: '315444', rock: '4b5f61', paving: '647c78', stone: '6b7f81', pave: 0.82, wide: 2.2, growth: 0.34, blades: ['26564a', '5a8a70'],
    leaf: ['24504a', '346654'], bushes: 3, teeth: 3, kerb: true, verge: 1, litter: 9, scraps: ['rubble0', 'rubble1', 'barrel', 'tuft0', 'candles0', 'boulder0', 'crate'], spore: '48d8e0', flood: 1, melt: 0, haze: 1, wet: 0.85,
  },
  pit: {
    lit: { key: 'ffa868', top: '0c0c12', low: '3a3432', amb: '5c7884', gnd: '3a2a22' }, out: { key: 'c06038', top: '060810', low: '1e2428', amb: '40586c', gnd: '20181a' },
    dirt: '685043', moss: '504134', rock: '6b554b', paving: '735e50', stone: '7e6459', pave: 0.42, wide: 1.5, growth: 0.07, blades: ['4c4a34', '7c6444'],
    leaf: ['4c4430', '5c4c34'], bushes: 1, teeth: 3, kerb: false, verge: 1, litter: 11, scraps: ['slag1', 'rubble0', 'rubble2', 'bones0', 'boulder1', 'crate', 'barrel', 'rubble1'], spore: 'ff8838', flood: 0, melt: 1, haze: 0.7, wet: 0,
  },
  rootvault: {
    lit: { key: 'ecc484', top: '08100e', low: '244c44', amb: '5c8c84', gnd: '2a3022' }, out: { key: '70a8a0', top: '050a0c', low: '18403a', amb: '3c7070', gnd: '14241e' },
    dirt: '594935', moss: '42592d', rock: '4d5748', paving: '686e5e', stone: '6e7564', pave: 0.55, wide: 1.5, growth: 1, blades: ['305a2c', '8c9a4c'],
    leaf: ['305a28', '4c7030', '6c5028'], bushes: 9, teeth: 1, kerb: true, verge: 1, litter: 13, scraps: ['tuft0', 'tuft1', 'cap2', 'boulder0', 'rubble1', 'tuft0', 'jar', 'bones1'], spore: '70e4b0', flood: 0, melt: 0, haze: 1, wet: 0.3,
  },
};
