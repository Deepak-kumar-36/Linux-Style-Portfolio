/** Small self-playing games on the contribution grid. They only repaint cell classes; the data is untouched. */
export const MODES = ['Grid', 'Snake', 'Pac-Man', 'Invaders', 'Tetris'] as const;
export type Mode = (typeof MODES)[number];

export function play(grid: HTMLElement, mode: Mode): () => void {
  const cells = [...grid.children] as HTMLElement[], base = cells.map((c) => c.className), W = Math.floor(cells.length / 7);
  const filled = (i: number) => /l[1-4]/.test(base[i]);
  const paint = (x: number, y: number, cls: string) => { const c = cells[x * 7 + y]; if (c) c.className = 'ghc ' + cls; };
  const reset = () => cells.forEach((c, i) => (c.className = base[i]));
  if (mode === 'Grid' || !W) return reset;

  let eaten = new Set<number>(), trail: number[] = [], t = 0, ship = 0, shot: [number, number] | null = null;
  const targets = () => cells.map((_, i) => i).filter((i) => i < W * 7 && filled(i) && !eaten.has(i));
  const wipe = () => eaten.forEach((i) => (cells[i].className = 'ghc l0'));

  const step = () => {
    t++; reset(); wipe();
    if (mode === 'Tetris') {                      // weeks drop into place one after another
      const col = Math.floor(t / 7) % (W + 6), drop = t % 7;
      for (let x = col; x < W; x++) for (let y = 0; y < 7; y++) paint(x, y, 'l0');
      if (col < W) for (let y = 0; y <= drop; y++) { const from = col * 7 + 6 - drop + y; if (filled(from)) paint(col, y, base[from].split(' ')[1]); }
      return;
    }
    let left = targets();
    if (!left.length) { eaten = new Set(); trail = []; left = targets(); if (!left.length) return; }
    if (mode === 'Invaders') {                    // a ship on the bottom row shoots the nearest column
      const aim = Math.floor(left.reduce((a, b) => (Math.abs(Math.floor(a / 7) - ship) <= Math.abs(Math.floor(b / 7) - ship) ? a : b)) / 7);
      if (!shot) { if (ship === aim) shot = [ship, 6]; else ship += Math.sign(aim - ship); }
      if (shot) { const [x, y] = shot, i = x * 7 + y; if (filled(i) && !eaten.has(i)) { eaten.add(i); shot = null; } else { paint(x, y, 'shot'); shot = y ? [x, y - 1] : null; } }
      paint(ship, 6, 'ship'); return;
    }
    // Snake and Pac-Man walk one cell at a time towards the closest contribution
    const head = trail[0] ?? 0, hx = Math.floor(head / 7), hy = head % 7;
    const dist = (i: number) => Math.abs(Math.floor(i / 7) - hx) + Math.abs((i % 7) - hy);
    const goal = left.reduce((a, b) => (dist(a) <= dist(b) ? a : b)), gx = Math.floor(goal / 7), gy = goal % 7;
    const next = gx !== hx ? head + 7 * Math.sign(gx - hx) : head + Math.sign(gy - hy);
    eaten.add(next); trail = [next, ...trail].slice(0, 14); wipe();
    const at = (i: number, cls: string) => paint(Math.floor(i / 7), i % 7, cls);
    if (mode === 'Snake') trail.slice(0, 7).forEach((i, n) => at(i, n ? 'snake' : 'snake head'));
    else { at(next, t % 2 ? 'pac' : 'pac shut'); if (trail[6] !== undefined) at(trail[6], 'ghost'); }
  };
  const timer = setInterval(() => (grid.isConnected ? step() : clearInterval(timer)), 90);
  return () => { clearInterval(timer); reset(); };
}
