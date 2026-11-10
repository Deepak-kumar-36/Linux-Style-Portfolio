/** Maps an element's four corners onto four arbitrary screen points using a CSS matrix3d (a planar homography). */
export type Pt = [number, number];

/** Solve the 3x3 homography taking src[i] -> dst[i] (4 point pairs). Returns [h11..h32] (h33 = 1). */
export function solveHomography(src: Pt[], dst: Pt[]): number[] | null {
  const A: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-12) return null;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k];
    }
  }
  return A.map((row, i) => row[8] / row[i]);
}

/** CSS matrix3d() string (column-major) for transform-origin 0 0. */
export function toMatrix3d(h: number[]): string {
  const [a, b, c, d, e, f, g, i] = h;
  const m = [a, d, 0, g, b, e, 0, i, 0, 0, 1, 0, c, f, 0, 1];
  return 'matrix3d(' + m.map((n) => +n.toFixed(6)).join(',') + ')';
}

export function applyHomography(h: number[], x: number, y: number): Pt {
  const w = h[6] * x + h[7] * y + 1;
  return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w];
}
