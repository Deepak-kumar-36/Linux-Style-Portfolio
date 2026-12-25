import { describe, expect, it } from 'vitest';
import { BASE_H, MAX_ZOOM, SCREEN_ASPECT, UI_ZOOM, fullSize, isPhone, roomSize } from '../src/desktop/sizing';

describe('one desktop, two displays', () => {
  it('the room and the full-window desktop share the same logical height', () => {
    for (const [w, h] of [[1280, 720], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440], [3440, 1440]]) {
      expect(roomSize(w, h).h).toBe(fullSize(w, h).h);
    }
  });
  it('the room desktop always has the laptop display aspect, unscaled', () => {
    const r = roomSize(1440, 900);
    expect(r.scale).toBe(1);
    expect(Math.abs(r.w / r.h - SCREEN_ASPECT)).toBeLessThan(0.01);
  });
  it('small windows only get the 90% UI zoom and big ones are scaled at most MAX_ZOOM (times it)', () => {
    expect(fullSize(900, 600).scale).toBeCloseTo(UI_ZOOM);
    expect(fullSize(900, 600).h).toBe(Math.round(600 / UI_ZOOM));
    expect(fullSize(3840, 2160).scale).toBeCloseTo(MAX_ZOOM * UI_ZOOM);
  });
  it('the scaled desktop always fills the window', () => {
    for (const [w, h] of [[1366, 768], [1920, 1080], [2560, 1440], [1000, 500]]) {
      const f = fullSize(w, h);
      expect(Math.abs(f.w * f.scale - w)).toBeLessThan(f.scale);
      expect(Math.abs(f.h * f.scale - h)).toBeLessThan(f.scale);
    }
  });
  it('an ordinary laptop screen shows the base height at the UI zoom', () => {
    expect(fullSize(1280, 720).h).toBe(Math.round(BASE_H / UI_ZOOM));
  });
});

describe('phones', () => {
  it('counts small touch screens either way up, and never a mouse-driven window', () => {
    expect(isPhone(390, 844, true)).toBe(true);
    expect(isPhone(844, 390, true)).toBe(true);
    expect(isPhone(820, 1180, true)).toBe(false);
    expect(isPhone(390, 844, false)).toBe(false);
  });
});
