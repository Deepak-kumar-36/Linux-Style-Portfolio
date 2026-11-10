import type { Compositor } from './compositor';
import { APPS, DESKTOP_APPS } from './apps';
import { iconEl, setUi } from './icons';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

/**
 * The dock of the classic desktop: a floating bar along the bottom with the pinned apps first, then any other running app, and the
 * Show Applications button at the end. A dot under an icon marks an app that has a window open.
 * Click opens, raises, or minimises the app's top window; middle-click opens a new window.
 */
export class Dock {
  root = el('nav', 'dock');
  private list = el('div', 'dlist'); readonly grid = el('button', 'dgrid'); private tip = el('div', 'dtip');
  private sig = '';
  constructor(private comp: Compositor, onGrid: () => void) {
    this.root.setAttribute('aria-label', 'Dock'); this.list.style.position = 'relative';this.tip.hidden = true; this.tip.setAttribute('role', 'tooltip');
    this.grid.type = 'button'; this.grid.setAttribute('aria-label', 'Show applications'); this.grid.setAttribute('aria-haspopup', 'dialog'); setUi(this.grid, 'apps');
    this.grid.onclick = onGrid; this.grid.onpointerenter = () => this.showTip(this.grid, 'Show Applications'); this.grid.onpointerleave = () => this.hideTip();
    this.root.append(this.list, this.grid, this.tip);
    this.list.addEventListener('scroll', () => this.hideTip());
  }
  setGridOpen(o: boolean) { this.grid.classList.toggle('on', o); this.grid.setAttribute('aria-expanded', String(o)); }
  /** Rebuild the icons when the set of windows, their state, or the focus changes. */
  paint() {
    const c = this.comp, wins = [...c.wins.values()], fid = c.focused;
    const fapp = wins.find((w) => w.id === fid)?.app;
    const ids = [...DESKTOP_APPS.map((a) => a.id)];
    for (const w of wins) if (!ids.includes(w.app)) ids.push(w.app);
    const sig = ids.map((id) => { const ws = wins.filter((w) => w.app === id); return id + ws.length + ws.map((w) => (w.minimized ? 'm' : '')).join('') + (id === fapp ? 'f' : ''); }).join('|');
    if (sig === this.sig) return; this.sig = sig; this.hideTip(); this.list.textContent = '';
    for (const id of ids) {
      const app = APPS.find((a) => a.id === id); if (!app) continue;
      const mine = wins.filter((w) => w.app === id), b = el('button', 'ditem' + (mine.length ? ' open' : '') + (id === fapp ? ' on' : '')); b.type = 'button';
      b.setAttribute('aria-label', app.title + (mine.length ? ` (${mine.length} open)` : '')); b.setAttribute('aria-pressed', String(id === fapp));
      b.append(iconEl(id, 32));
      b.onclick = () => this.activate(id);
      b.addEventListener('auxclick', (e) => { if (e.button === 1) { e.preventDefault(); c.run('exec', id); } });
      b.onpointerenter = () => this.showTip(b, app.title); b.onpointerleave = () => this.hideTip(); b.onfocus = () => this.showTip(b, app.title); b.onblur = () => this.hideTip();
      this.list.append(b);
    }
  }
  private activate(id: string) {
    const c = this.comp, mine = [...c.wins.values()].filter((w) => w.app === id).sort((a, b) => b.z - a.z);
    if (!mine.length) { c.run('exec', id); return; }
    c.taskbarClick((mine.find((w) => !w.minimized) ?? mine[0]).id);
  }
  private showTip(b: HTMLElement, text: string) {
    const inList = b.parentElement === this.list;
    const x = inList ? this.list.offsetLeft + b.offsetLeft - this.list.scrollLeft + b.offsetWidth / 2 : b.offsetLeft + b.offsetWidth / 2;
    this.tip.textContent = text;
    if (this.root.offsetHeight > this.root.offsetWidth) { this.tip.style.left = ''; this.tip.style.top = (inList ? this.list.offsetTop - this.list.scrollTop : 0) + b.offsetTop + b.offsetHeight / 2 + 'px'; }   // vertical dock: tip to the right
    else { this.tip.style.top = ''; this.tip.style.left = x + 'px'; }
    this.tip.hidden = false;
  }
  private hideTip() { this.tip.hidden = true; }
}
