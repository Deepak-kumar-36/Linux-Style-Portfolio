import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('room models', () => {
  it('ships every model the room asks for', () => {
    const src = readFileSync(new URL('../src/scene/props.ts', import.meta.url), 'utf8');
    const files = [...src.matchAll(/swapIn\('([^']+)'/g)].map((m) => m[1]);
    expect(files).toHaveLength(5);
    for (const f of files) expect(existsSync(new URL(`../public/models/${f}`, import.meta.url)), f).toBe(true);
  });
});
