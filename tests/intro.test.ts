import { describe, expect, it } from 'vitest';
import { introDuration, introKeys, orbitPos, sampleIntro } from '../src/scene/intro';

const laptop: [number, number, number] = [0, 7.525, 0.4];
const look: [number, number, number] = [0, 8.525, 0.1];
const end = { pos: orbitPos(look, 7.6, 1.2, 0.4), look, fov: 32 };
const keys = introKeys(laptop, end);

describe('first-person intro', () => {
  it('starts wide and low-FOV-free of the end pose, and lands exactly on the orbit view', () => {
    const a = sampleIntro(keys, 0), z = sampleIntro(keys, introDuration(keys));
    expect(a.done).toBe(false); expect(a.fov).toBeGreaterThan(50);
    expect(z.done).toBe(true); expect(z.pos).toEqual(end.pos); expect(z.fov).toBe(32);
  });
  it('moves smoothly and stays inside the room', () => {
    let prev = sampleIntro(keys, 0);
    for (let t = 0.05; t <= introDuration(keys); t += 0.05) {
      const s = sampleIntro(keys, t);
      expect(Math.hypot(s.pos[0] - prev.pos[0], s.pos[1] - prev.pos[1], s.pos[2] - prev.pos[2])).toBeLessThan(0.5);
      expect(s.pos[2]).toBeLessThan(13.5); expect(s.pos[1]).toBeGreaterThan(9);
      prev = s;
    }
  });
});
