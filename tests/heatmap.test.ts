import { describe, expect, it } from 'vitest';
import { buildWeeks, loadLive, parseLive, streaks, tipText } from '../src/desktop/heatmap';

const day = (date: string, count: number) => ({ date, count, level: count ? 1 : 0 });
// 2026-11-01 is a Sunday
const days = ['2026-10-31', '2026-11-01', '2026-11-02', '2026-11-03', '2026-11-08'].map((d, i) => day(d, [0, 2, 1, 0, 5][i]));

describe('github heatmap', () => {
  it('lays days out in Sunday-first week columns', () => {
    const { weeks } = buildWeeks(days);
    expect(weeks).toHaveLength(3); expect(weeks[0][6]?.date).toBe('2026-10-31'); expect(weeks[1][0]?.date).toBe('2026-11-01'); expect(weeks[1][2]?.date).toBe('2026-11-03');
  });
  it('puts month labels on the weeks that start a month', () => {
    const { months } = buildWeeks(days); expect(months.map((m) => m.label)).toEqual(['Oct', 'Nov']);
  });
  it('counts streaks', () => {
    expect(streaks(days)).toEqual({ longest: 2, current: 1 });
    expect(streaks([day('2026-11-01', 1), day('2026-11-02', 0)]).current).toBe(1);
  });
  it('words the tooltip', () => {
    expect(tipText(day('2026-11-03', 0))).toBe('No contributions on Nov 3, 2026'); expect(tipText(day('2026-11-03', 1))).toBe('1 contribution on Nov 3, 2026');
  });
  it('parses and validates the live API response', () => {
    const rows = Array.from({ length: 30 }, (_, i) => ({ date: `2026-10-${String(i + 1).padStart(2, '0')}`, count: i % 3, level: i % 3 }));
    const ok = parseLive('u', { contributions: [...rows, { date: 'bad', count: 1, level: 1 }] });
    expect(ok?.days).toHaveLength(30); expect(ok?.total).toBe(rows.reduce((s, r) => s + r.count, 0));
    expect(parseLive('u', {})).toBeNull(); expect(parseLive('u', { contributions: rows.slice(0, 5) })).toBeNull();
  });
  it('returns null (keeps the snapshot) when the request fails', async () => {
    expect(await loadLive('u', (async () => { throw new Error('offline'); }) as unknown as typeof fetch)).toBeNull();
    expect(await loadLive('u', (async () => ({ ok: false })) as unknown as typeof fetch)).toBeNull();
  });
});
