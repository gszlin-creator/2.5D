import { expect, it } from 'vitest';
import { read, sheets } from '../tools/sheets.mjs';

/* What nobody uses gets in the way of whoever comes next, so it goes as soon as it is out of work. */
const code = import.meta.glob('../src/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const others = Object.values({ ...import.meta.glob(['./*.ts', '../tools/*.{html,mjs,ts}', '../*.{html,ts}', '../src/**/*.html'], { query: '?raw', import: 'default', eager: true }) as Record<string, string> }).join('\n');

it('has no function, value or type that nobody uses', () => {
  const idle: string[] = [], all = Object.entries(code).map(([f, s]) => [f, s.replace(/\/\*[\s\S]*?\*\/|\/\/ .*$/gm, '')] as const);
  for (const [f, s] of all) for (const [, name] of s.matchAll(/^export (?:async )?(?:const|let|function\*?|class|interface|type|enum) (\w+)/gm)) {
    const is = new RegExp(`\\b${name}\\b`, 'g'); if ((s.match(is)?.length ?? 0) < 2 && !is.test(others) && !all.some(([g, t]) => g !== f && new RegExp(`\\b${name}\\b`).test(t))) idle.push(`${f} ${name}`);
  }
  expect(idle).toEqual([]);
});

it('has no style for something that is never on a page', () => {
  const all = Object.values(code).join('\n') + others, idle: string[] = [];
  for (const f of sheets()) for (const name of new Set([...read(f).replace(/\/\*[\s\S]*?\*\/|url\([^)]*\)/g, '').matchAll(/[.#]([a-zA-Z][\w-]*)(?=[^{}]*\{)/g)].map((m) => m[1])))
    // a numbered one, such as lv3, is written `lv${n}`
    if (!new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(all) && !all.includes(name.replace(/\d+$/, '${'))) idle.push(`${f} ${name}`);
  expect(idle).toEqual([]);
});
