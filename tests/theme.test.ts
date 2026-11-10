import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Compositor } from '../src/desktop/compositor';
import { DEFAULT_SETTINGS, System } from '../src/desktop/system';

const css = (f: string) => readFileSync(new URL(`../src/styles/${f}`, import.meta.url), 'utf8');
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };

describe('light and dark mode', () => {
  it('is dark by default to match the wallpaper and remembers the visitor\'s own choice', () => {
    expect(DEFAULT_SETTINGS.theme).toBe('dark');
    const store = mem(); const a = new System(new Compositor(), store); expect(a.settings.theme).toBe('dark');
    a.set('theme', 'light'); expect(new System(new Compositor(), store).settings.theme).toBe('light');
    a.set('theme', 'auto'); expect(new System(new Compositor(), store).settings.theme).toBe('auto');
  });
  it('a damaged saved theme falls back to the default', () => {
    const store = mem(); store.setItem('workstation.settings', JSON.stringify({ theme: 'purple' }));
    expect(new System(new Compositor(), store).settings.theme).toBe('dark');
  });
  it('the stylesheets draw with theme variables, so no fixed white overlays are left outside the lock screen', () => {
    for (const f of ['apps.css', 'classic.css', 'desktop.css', 'flat.css']) expect(css(f), f).not.toContain('rgba(255,255,255,');
    const theme = css('theme.css');
    expect(theme).toContain('.desk[data-theme="light"]'); expect(theme).toContain('--ov:0,0,0'); expect(theme).toContain('--ov:255,255,255');
  });
  it('every dark surface variable used by the stylesheets has a light value', () => {
    const used = new Set((['apps.css', 'classic.css', 'desktop.css', 'flat.css'].map(css).join('').match(/var\(--c[0-9a-f]{6}\)/g) ?? []).map((v) => v.slice(6, -1)));
    expect(used.size).toBeGreaterThan(5);
    const theme = css('theme.css'), light = theme.slice(theme.indexOf('.desk[data-theme="light"]{'));
    for (const v of used) { expect(theme.includes(`${v}:#`), `${v} dark`).toBe(true); expect(light.includes(`${v}:#`), `${v} light`).toBe(true); }
  });
});

describe('lock screen', () => {
  const lock = css('lock.css');
  it('has no password box and no effects that flicker on a tilted display', () => {
    const ts = readFileSync(new URL('../src/desktop/lock.ts', import.meta.url), 'utf8');
    expect(ts).toContain('Press any key to start'); expect(ts).not.toMatch(/placeholder|type = 'password'|lkentry/);
    expect(lock).not.toMatch(/filter\s*:|backdrop-filter|transform\s*:|container-type|animation\s*:/);
  });
});
