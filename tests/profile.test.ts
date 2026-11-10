import { describe, expect, it } from 'vitest';
import { BUNDLED, safeHref, seedFiles } from '../src/desktop/portfolio';
import { ICONS } from '../src/desktop/icons';

describe('profile contact links', () => {
  it('has an Instagram link that is safe to open and is listed in about.txt', () => {
    const c = BUNDLED.profile.contact;
    expect(safeHref(c.instagram ?? '')).toBe('https://www.instagram.com/deepak__36___');
    expect(seedFiles()['/home/deepak/about.txt']).toContain('instagram.com/deepak__36___');
  });
});

describe('app icons', () => {
  it('share one muted palette instead of per-app colours', () => {
    expect(new Set(Object.values(ICONS).map((d) => d.c.join())).size).toBe(1);
  });
});
