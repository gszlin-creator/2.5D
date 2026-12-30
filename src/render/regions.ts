import type { RegionId } from '../sim/data';

/* How each stretch of the underworld looks. A new region is one entry in REGIONS (src/sim/data.ts) for its name and
   notes, and one here. There is no sky anywhere: only vaulting, roots, chains and the dark. */

type C = string;
export interface Light { key: C; top: C; low: C; amb: C; gnd: C }
export interface Look {
  /** While the road's lamps are lit, and after they go out. */
  lit: Light; out: Light;
  dirt: [C, C]; moss: [C, C]; rock: C;
  /** How much of the ground grows, and in which colours. */
  growth: number; blades: [C, C];
  leaf: C[]; bushes: number;
  /** Shares of the tall things standing behind the road. */
  tall: { column: number; cap: number; root: number; rib: number; frame: number };
  /** Things hanging from the roof of the world, per stretch. */
  teeth: number; chains: number;
  graves: number; candles: number; fungus: number; ruins: boolean; houses: boolean;
  /** Skulls on shelves, and a paved floor. */
  shelves: boolean;
  /** What glows here when nothing else does. */
  spore: C;
  /** 0 a canal behind the road, 1 water up to the kerb. */
  flood: number;
}

export const LOOKS: Record<RegionId, Look> = {
  chapel: {
    lit: { key: 'f0a868', top: '0b0d16', low: '2c4646', amb: '6c7c8c', gnd: '3a3230' }, out: { key: '5c8cb0', top: '04060e', low: '143238', amb: '3c5c80', gnd: '161e2c' },
    dirt: ['4a4440', '6c645a'], moss: ['22302a', '46503a'], rock: '4c4a4c', growth: 0.3, blades: ['34402c', '5c6048'],
    leaf: ['28382c', '3a4430'], bushes: 4, tall: { column: 4, cap: 0, root: 1, rib: 3, frame: 0 }, teeth: 5, chains: 3, graves: 13, candles: 14, fungus: 8, ruins: true, houses: false, shelves: true, spore: '3cb89c', flood: 0,
  },
  undercroft: {
    lit: { key: 'b8c8a0', top: '060e16', low: '1e5258', amb: '5c8c98', gnd: '1e3034' }, out: { key: '4ca0b0', top: '03080e', low: '0f3a42', amb: '34708a', gnd: '101f28' },
    dirt: ['38423e', '5a6458'], moss: ['1a3430', '2e5446'], rock: '3c4c50', growth: 0.5, blades: ['1e443c', '4a7460'],
    leaf: ['1c3c38', '2a5044'], bushes: 3, tall: { column: 5, cap: 1, root: 1, rib: 0, frame: 0 }, teeth: 8, chains: 5, graves: 6, candles: 9, fungus: 12, ruins: true, houses: false, shelves: false, spore: '48d8e0', flood: 1,
  },
  pit: {
    lit: { key: 'ff9048', top: '120a0a', low: '50322a', amb: '8c6c64', gnd: '40281e' }, out: { key: 'c06038', top: '0a0608', low: '30201e', amb: '5c4c58', gnd: '241814' },
    dirt: ['443630', '705244'], moss: ['302a24', '4c3c30'], rock: '54443c', growth: 0.08, blades: ['3c3a28', '5c4830'],
    leaf: ['3c3424', '4c3c28'], bushes: 1, tall: { column: 3, cap: 0, root: 0, rib: 0, frame: 5 }, teeth: 6, chains: 8, graves: 2, candles: 5, fungus: 3, ruins: false, houses: true, shelves: false, spore: 'ff8838', flood: 0,
  },
  rootvault: {
    lit: { key: 'd8c080', top: '08100e', low: '2a4c3a', amb: '6c8c74', gnd: '283424' }, out: { key: '70a8a0', top: '050a0c', low: '18403a', amb: '3c7070', gnd: '14241e' },
    dirt: ['40382c', '645440'], moss: ['203c20', '4c6430'], rock: '404a3c', growth: 1, blades: ['284c24', '74803c'],
    leaf: ['24441e', '3c5820', '543c20'], bushes: 14, tall: { column: 1, cap: 5, root: 6, rib: 0, frame: 0 }, teeth: 2, chains: 1, graves: 4, candles: 5, fungus: 14, ruins: true, houses: false, shelves: false, spore: '78e0a0', flood: 0,
  },
};
