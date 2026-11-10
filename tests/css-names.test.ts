import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The full-screen app grid once reused `.agrid`, the Achievements card grid's class, and each broke the other (v1.8.0 fix).
const css = (f: string) => readFileSync(new URL(`../src/styles/${f}`, import.meta.url), 'utf8');
const has = (src: string, cls: string) => new RegExp(`\\.${cls}(?![\\w-])`).test(src);

describe('css class names', () => {
  it('keeps the app grid and the Achievements grid apart', () => {
    for (const cls of ['appgrid', 'appgrid-in', 'atop', 'abody', 'atile', 'afoot']) {
      for (const other of ['apps.css', 'desktop.css', 'flat.css', 'base.css']) expect(has(css(other), cls), `.${cls} in ${other}`).toBe(false);
    }
    expect(has(css('classic.css'), 'agrid')).toBe(false);
    expect(has(css('apps.css'), 'agrid')).toBe(true);
  });
});

describe('new app class names', () => {
  it('keeps the music player root `.spx` apart from the `.sp` flex spacer used by toolbars', () => {
    expect(has(css('flat.css'), 'spx')).toBe(true);
    expect(/\.sp\{[^}]*position:absolute/.test(css('flat.css'))).toBe(false);
  });
});
