// Scratch: face variants for George to pick from. Not for the live game.
export const NOW = { r: 1, wide: 1, hex: 'ff1428', kind: 5, tilt: 0.5, low: 0.3, top: 0, bottom: 0, brow: 0, browY: 0, browK: 1, cock: 1, pupil: '', pr: 0.4, tall: 1, eyeX: 0, eyeY: 0, nl: 1, nw: 1, nd: 0, nhex: '2f5a40', tip: 0, curve: 0.1, skew: 0.034, sw: 0.18, sy: 0.03, st: 1, mx: 0, sock: 1, wing: 0, nr: 1 };
export const F = (): typeof NOW => ({ ...NOW, ...((globalThis as unknown as { FACE?: object }).FACE ?? {}) });
