import { describe, expect, it } from 'vitest';
import { applyHomography, solveHomography, toMatrix3d, type Pt } from '../src/scene/homography';

describe('homography', () => {
  const src: Pt[] = [[0, 0], [1024, 0], [1024, 576], [0, 576]];
  it('maps the four corners exactly onto a skewed quad', () => {
    const dst: Pt[] = [[210, 80], [900, 120], [870, 520], [180, 470]];
    const h = solveHomography(src, dst)!;
    src.forEach((s, i) => {
      const [u, v] = applyHomography(h, s[0], s[1]);
      expect(u).toBeCloseTo(dst[i][0], 4);
      expect(v).toBeCloseTo(dst[i][1], 4);
    });
  });
  it('identity quad gives (near) identity matrix', () => {
    const h = solveHomography(src, src)!;
    expect(toMatrix3d(h)).toBe('matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)');
  });
  it('degenerate quad returns null', () => {
    expect(solveHomography(src, [[0, 0], [0, 0], [0, 0], [0, 0]])).toBeNull();
  });
});
