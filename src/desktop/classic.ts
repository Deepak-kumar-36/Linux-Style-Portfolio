import type { Compositor } from './compositor';
import { APPS, DESKTOP_APPS, type AppDef } from './apps';
import { iconEl } from './icons';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

/** Apps matching a search. Empty query: all of them. Matches the title, category and keywords. */
export function searchApps(query: string, apps: AppDef[] = APPS): AppDef[] {
  const q = query.trim().toLowerCase(); if (!q) return apps;
  const hay = (a: AppDef) => (a.title + ' ' + a.keywords + ' ' + a.category).toLowerCase();
  return apps.filter((a) => q.split(/\s+/).every((t) => hay(a).includes(t))).sort((a, b) => Number(b.title.toLowerCase().startsWith(q)) - Number(a.title.toLowerCase().startsWith(q)));
}

/** Icons on the classic desktop. Double-click (or tap, or Enter) opens; a single click only selects. */
export interface DeskItem { id: string; title: string; open: () => void }
export function buildDesktopIcons(comp: Compositor, items: DeskItem[] = DESKTOP_APPS.map((a) => ({ id: a.id, title: a.title, open: () => comp.run('exec', a.id) }))) {
  const root = el('nav', 'dicons'), btns = new Map<string, HTMLButtonElement>(); let ptype = 'mouse';
  root.setAttribute('aria-label', 'Desktop');
  const select = (id: string | null) => btns.forEach((b, k) => b.classList.toggle('sel', k === id));
  const open = (id: string) => { select(null); items.find((i) => i.id === id)?.open(); };
  for (const a of items) {
    const b = el('button', 'dicon'); b.setAttribute('aria-label', a.title); b.dataset.app = a.id;
    b.append(iconEl(a.id, 40), el('span', 'dlabel', a.title));
    b.addEventListener('pointerdown', (e) => { ptype = e.pointerType; });
    b.addEventListener('click', (e) => { if (e.detail === 0 || ptype === 'touch' || ptype === 'pen' || comp.compact) open(a.id); else select(a.id); });
    b.addEventListener('dblclick', () => open(a.id));
    btns.set(a.id, b); root.append(b);
  }
  return { root, clear: () => select(null) };
}

export interface GridOpts { name: string; role: string; toRoom: () => void; lock?: () => void; onToggle?: (open: boolean) => void }

/** Show Applications: a full-screen grid of every app with a search box. Arrow keys move through the grid, Enter opens. */
export class AppGrid {
  root = el('div', 'appgrid'); open = false;
  private input = el('input'); private body = el('div', 'abody'); private sel = 0; private items: AppDef[] = [];
  constructor(private comp: Compositor, private o: GridOpts) {
    this.root.hidden = true; this.root.setAttribute('role', 'dialog'); this.root.setAttribute('aria-label', 'Applications');
    this.input.type = 'search'; this.input.placeholder = 'Type to search'; this.input.setAttribute('aria-label', 'Search apps'); this.input.spellcheck = false; this.input.autocomplete = 'off';
    const top = el('div', 'atop'), foot = el('div', 'afoot'), room = el('button', 'pbtn', '3D room'), lockBtn = el('button', 'pbtn', 'Lock');
    room.title = 'Back to the 3D room'; room.onclick = () => { this.close(); o.toRoom(); };
    lockBtn.title = 'Lock the screen'; lockBtn.onclick = () => { this.close(); o.lock?.(); };
    top.append(this.input); foot.append(el('span', 'dim', `${o.name} · ${o.role}`), el('span', 'sp'), lockBtn, room);
    this.root.append(top, this.body, foot);
    // clicking the empty background closes the grid, like GNOME
    this.root.addEventListener('pointerdown', (e) => { const t = e.target as HTMLElement; if (t === this.root || t === this.body || t.classList.contains('appgrid-in') || t === top) this.close(); });
    this.input.addEventListener('input', () => { this.sel = 0; this.paint(); });
    this.input.addEventListener('keydown', (e) => this.key(e));
  }
  toggle() { this.open ? this.close() : this.show(); }
  show() { this.open = true; this.root.hidden = false; this.input.value = ''; this.sel = 0; this.paint(); this.o.onToggle?.(true); if (!this.comp.compact) setTimeout(() => this.input.focus(), 0); }
  close() { if (!this.open) return; this.open = false; this.root.hidden = true; this.input.blur(); this.o.onToggle?.(false); }
  private cols() { const g = this.body.firstElementChild as HTMLElement | null; if (!g) return 1; return Math.max(1, getComputedStyle(g).gridTemplateColumns.split(' ').length); }
  private key(e: KeyboardEvent) {
    const n = this.items.length, c = this.cols(), go = (i: number) => { e.preventDefault(); this.sel = Math.max(0, Math.min(n - 1, i)); this.paint(); this.body.querySelector('.sel')?.scrollIntoView({ block: 'nearest' }); };
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.close(); }
    else if (e.key === 'ArrowRight') go(this.sel + 1); else if (e.key === 'ArrowLeft') go(this.sel - 1);
    else if (e.key === 'ArrowDown') go(this.sel + c); else if (e.key === 'ArrowUp') go(this.sel - c);
    else if (e.key === 'Enter') { e.preventDefault(); this.run(this.items[this.sel]?.id); }
  }
  private run(id?: string) { if (!id) return; this.close(); this.comp.run('exec', id); }
  private paint() {
    const q = this.input.value.trim(); this.body.textContent = ''; this.items = searchApps(q);
    if (!this.items.length) { this.body.append(el('p', 'dim snone', 'No matches')); return; }
    const grid = el('div', 'appgrid-in');
    this.items.forEach((a, i) => {
      const b = el('button', 'atile' + (i === this.sel ? ' sel' : '')); b.append(iconEl(a.id, 56), el('span', '', a.title)); b.title = a.category;
      b.onclick = () => this.run(a.id); b.onmousemove = () => { if (this.sel !== i) { this.body.querySelector('.sel')?.classList.remove('sel'); this.sel = i; b.classList.add('sel'); } };
      grid.append(b);
    });
    this.body.append(grid);
  }
}

/** A small right-click menu. */
export class ContextMenu {
  root = el('div', 'ctxmenu'); open = false;
  constructor() { this.root.hidden = true; this.root.setAttribute('role', 'menu'); }
  show(x: number, y: number, bounds: { w: number; h: number }, items: [string, () => void][]) {
    this.root.textContent = '';
    for (const [label, fn] of items) { const b = el('button', 'ctxitem', label); b.setAttribute('role', 'menuitem'); b.onclick = () => { this.hide(); fn(); }; this.root.append(b); }
    this.root.hidden = false; this.open = true;
    const w = 210, h = items.length * 32 + 12; this.root.style.left = Math.max(4, Math.min(x, bounds.w - w - 4)) + 'px'; this.root.style.top = Math.max(4, Math.min(y, bounds.h - h - 4)) + 'px';
  }
  hide() { this.open = false; this.root.hidden = true; }
}
