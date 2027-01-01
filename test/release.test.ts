import { expect, test } from 'vitest';
import text from '../CHANGELOG.md?raw';
import { later, newest } from '../tools/release.mjs';

test('the list of versions runs downwards, with no number twice', () => {
  const all = [...text.matchAll(/^## (\S+) · /gm)].map((m) => m[1]);
  expect(newest(text).number).toBe(all[0]); expect(newest(text).notes).not.toBe('');
  all.slice(1).forEach((n, i) => expect(later(all[i], n), `${all[i]} above ${n}`).toBe(true));
});
test('numbers are compared as numbers', () => {
  expect(later('0.10', '0.9')).toBe(true); expect(later('0.14.1', '0.14')).toBe(true); expect(later('0.14', '0.14')).toBe(false); expect(later('0.14', '0.14.1')).toBe(false);
});
test('a list that does not start with a version is refused', () => expect(() => newest('# Versions\n\n## Soon\n')).toThrow());
