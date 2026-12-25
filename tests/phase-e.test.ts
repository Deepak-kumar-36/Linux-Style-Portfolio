import { beforeEach, describe, expect, it } from 'vitest';
import { COMPACT_W, Compositor, TOPBAR_H } from '../src/desktop/compositor';
import { APPS, DESKTOP_APPS, appById } from '../src/desktop/apps';
import { DEFAULT_SETTINGS } from '../src/desktop/system';
import { ICONS, iconDef } from '../src/desktop/icons';
import { searchApps } from '../src/desktop/classic';
import { WALLPAPERS } from '../src/desktop/wallpaper';

let c: Compositor;
const rect = (id: number) => c.place().find((p) => p.win.id === id)!.rect;
const vis = (id: number) => c.place().find((p) => p.win.id === id)!.visible;
const classic = (w = 1280, h = 720) => { const k = new Compositor(); k.setSize(w, h); return k; };
beforeEach(() => { c = classic(); });

describe('classic desktop: windows', () => {
  it('minimise hides a window and hands focus to the next; focus() (or the taskbar) restores it', () => {
    const a = c.open('terminal')!, b = c.open('files')!;
    c.minimize(b); expect(vis(b)).toBe(false); expect(c.focused).toBe(a);
    c.taskbarClick(b); expect(vis(b)).toBe(true); expect(c.focused).toBe(b);
  });
  it('taskbar click: focused window minimises, background window comes to the front', () => {
    const a = c.open('terminal')!, b = c.open('files')!;
    c.taskbarClick(a); expect(c.focused).toBe(a); expect(vis(a)).toBe(true);
    c.taskbarClick(a); expect(vis(a)).toBe(false); expect(c.focused).toBe(b);
    c.minimize(b); expect(c.focused).toBe(null);
  });
  it('opening a single-instance app that is minimised restores it instead of making another', () => {
    const a = c.open('about')!; c.minimize(a); expect(c.open('about')).toBe(a); expect(vis(a)).toBe(true); expect(c.wins.size).toBe(1);
  });
  it('maximise fills the area above the taskbar and restores to the old rectangle', () => {
    const id = c.open('terminal')!, before = { ...rect(id) };
    c.toggleMaximize(id); expect(rect(id)).toEqual({ x: 0, y: 0, w: 1280, h: 720 }); c.toggleMaximize(id); expect(rect(id)).toEqual(before);
  });
  it('the bars hide only while the focused window is maximised, and a maximised window behind another stays clear of them', () => {
    const a = c.open('terminal')!, b = c.open('files')!;
    expect(c.immersive).toBe(false);
    c.toggleMaximize(b); expect(c.immersive).toBe(true);
    c.focus(a); expect(c.immersive).toBe(false); expect(rect(b)).toEqual(c.area);
    c.focus(b); expect(c.immersive).toBe(true); c.minimize(b); expect(c.immersive).toBe(false);
  });
  it('phone width never hides the bars', () => { const k = new Compositor(); k.setSize(COMPACT_W - 1, 800); k.open('terminal'); expect(k.immersive).toBe(false); });
  it('the fullscreen dispatcher maximises in classic mode', () => {
    const id = c.open('terminal')!; expect(c.run('fullscreen')).toBe('ok'); expect(c.wins.get(id)!.maximized).toBe(true); expect(rect(id)).toEqual({ x: 0, y: 0, w: 1280, h: 720 });
  });
  it('a window dragged off the bottom or under the top bar is pulled back', () => {
    const id = c.open('terminal')!; c.setRect(id, { x: 50, y: 900, w: 400, h: 300 }); expect(rect(id).y + rect(id).h).toBeLessThan(721);
    c.setRect(id, { x: 50, y: -80, w: 400, h: 300 }); expect(rect(id).y).toBe(TOPBAR_H);
  });
  it('on a phone-width screen every window is maximised', () => {
    const k = classic(COMPACT_W - 1, 800); expect(k.compact).toBe(true); expect(k.area.x).toBe(0);
    const a = k.open('about')!, b = k.open('files')!; for (const id of [a, b]) expect(k.place().find((p) => p.win.id === id)!.rect).toEqual(k.area);
    expect(classic(COMPACT_W, 800).compact).toBe(false);
  });
});

describe('classic desktop: switching styles', () => {
  it('closing windows in classic mode works and refocuses the next one', () => {
    const a = c.open('terminal')!, b = c.open('files')!; c.close(b); expect(c.wins.size).toBe(1); expect(c.focused).toBe(a);
  });
});


describe('classic desktop: icons, apps and wallpapers', () => {
  it('every desktop app has its own icon, a unique position and a default window size', () => {
    expect(DESKTOP_APPS.map((a) => a.id)).toEqual(['me', 'files', 'terminal', 'music', 'wallpapers']);
    expect(APPS.filter((a) => a.hidden).length).toBe(8);   // the portfolio sections live inside the About window
    expect(new Set(DESKTOP_APPS.map((a) => a.desk)).size).toBe(DESKTOP_APPS.length);
    for (const a of APPS) { expect(ICONS[a.id]).toBeDefined(); expect(a.size.w).toBeGreaterThan(300); expect(a.size.h).toBeGreaterThan(200); }
  });
  it('icon colours are valid hex pairs and an unknown app still gets an icon', () => {
    for (const d of Object.values(ICONS)) { expect(d.c[0]).toMatch(/^#[0-9a-f]{6}$/i); expect(d.c[1]).toMatch(/^#[0-9a-f]{6}$/i); expect(d.g.length).toBeGreaterThan(10); }
    expect(iconDef('nope').g.length).toBeGreaterThan(5);
  });
  it('window titles are friendly and unique, and every app opens', () => {
    expect(new Set(APPS.map((a) => a.title)).size).toBe(APPS.length);
    for (const a of APPS) { const k = classic(); expect(k.open(a.id)).not.toBe(null); expect(appById(a.id)!.title).toBe(a.title); }
  });
  it('Start-menu search matches titles, categories and keywords, best title match first', () => {
    expect(searchApps('').length).toBe(APPS.length);
    expect(searchApps('term')[0].id).toBe('terminal'); expect(searchApps('cv').map((a) => a.id)).toContain('resume');
    expect(searchApps('portfolio').length).toBeGreaterThan(6); expect(searchApps('zzzz')).toHaveLength(0);
    expect(searchApps('git hub').map((a) => a.id)).toContain('projects');
  });
  it('wallpaper ids are unique, the new ones are present, and the default exists', () => {
    const ids = WALLPAPERS.map((w) => w.id); expect(new Set(ids).size).toBe(ids.length); expect(ids).toContain('aurora'); expect(ids).toContain('dunes'); expect(ids).toContain(DEFAULT_SETTINGS.wallpaper); expect(DEFAULT_SETTINGS.wallpaper).toBe('img-nord');
  });
});

