import { describe, expect, it } from 'vitest';
import { appById } from '../src/desktop/apps';
import { SHORTCUTS } from '../src/desktop/shortcuts';

describe('keyboard shortcuts', () => {
  it('are unique and only open apps that exist', () => {
    expect(new Set(SHORTCUTS.map((s) => `${s.shift}|${s.code}`)).size).toBe(SHORTCUTS.length);
    for (const s of SHORTCUTS) if (s.run === 'exec') expect(appById(s.arg!), s.arg).toBeDefined();
  });
});
