import { appById } from './apps';

export interface Rect { x: number; y: number; w: number; h: number }
export interface WinState { id: number; app: string; title: string; rect: Rect; z: number; arg?: string; minimized: boolean; maximized: boolean }
export interface Placed { win: WinState; rect: Rect; z: number; visible: boolean }
export const DOCK_W = 48;         // width kept free on the left for the dock (matches .dock in tty.css); none on compact screens
export const TOPBAR_H = 34;       // top bar height (matches --tb in classic.css)
export const COMPACT_W = 700;     // desktops narrower than this (phones) run every window maximised
export interface Hooks { launcher?: () => void; room?: () => void; notifications?: () => void; quicksettings?: () => void }

/** Window state and operations. No DOM. */
export class Compositor {
  wins = new Map<number, WinState>();
  size = { w: 1024, h: 576 };
  hooks: Hooks = {};
  phone = false;   // set on phones, which stay compact even when held sideways
  onOpen?: (w: WinState) => void;
  onClose?: (w: WinState) => void;
  private history: number[] = [];   // focus order, most recent last
  private nextId = 1; private zc = 10;
  private subs = new Set<() => void>();

  subscribe(fn: () => void) { this.subs.add(fn); return () => this.subs.delete(fn); }
  private emit() { this.subs.forEach((f) => f()); }

  get compact() { return this.phone || this.size.w < COMPACT_W; }
  get area(): Rect { const dw = this.compact ? 0 : DOCK_W; return { x: dw, y: TOPBAR_H, w: Math.max(0, this.size.w - dw), h: Math.max(0, this.size.h - TOPBAR_H) }; }
  get focused(): number | null {
    for (let i = this.history.length - 1; i >= 0; i--) { const w = this.wins.get(this.history[i]); if (w && !w.minimized) return w.id; }
    return null;
  }
  isVisible(w: WinState) { return !w.minimized; }
  setSize(w: number, h: number) { this.size = { w, h }; this.emit(); }
  /** The focused window is maximised: it covers the whole screen and the bars slide away. */
  get immersive(): boolean { const f = this.focused; return f !== null && !this.compact && this.wins.get(f)!.maximized; }

  place(): Placed[] {
    const area = this.area, full = { x: 0, y: 0, w: this.size.w, h: this.size.h }, imm = this.immersive;
    return [...this.wins.values()].map((w) => {
      const max = this.compact || w.maximized, rect = max ? { ...(imm && w.id === this.focused ? full : area) } : this.clamp(w.rect);
      return { win: w, rect, z: max ? 900 + w.z : w.z, visible: !w.minimized };
    });
  }
  /** Keep a window fully on the screen, below the top bar. */
  private clamp(r: Rect): Rect {
    const a = this.area, w = Math.min(r.w, a.w), h = Math.min(r.h, a.h);
    return { x: Math.min(Math.max(r.x, a.x), a.x + a.w - w), y: Math.min(Math.max(r.y, a.y), a.y + a.h - h), w, h };
  }

  open(appId: string, arg?: string): number | null {
    const app = appById(appId); if (!app) return null;
    if (app.single) { const ex = [...this.wins.values()].find((w) => w.app === appId); if (ex) { this.focus(ex.id); return ex.id; } }
    const size = app.size ?? { w: 560, h: 400 };
    const id = this.nextId++, a = this.area, k = [...this.wins.values()].filter((x) => !x.minimized).length % 7;
    const rect = this.clamp({ x: a.x + (a.w - size.w) / 2 - 100 + k * 30, y: a.y + (a.h - size.h) / 2 - 60 + k * 26, w: size.w, h: size.h });
    const w: WinState = { id, app: appId, arg, title: app.title, rect, z: ++this.zc, minimized: false, maximized: false };
    this.wins.set(id, w); this.history.push(id);
    this.onOpen?.(w); this.emit(); return id;
  }
  /** Turn an open window into another app; a single-instance app that is already open is focused instead. */
  navigate(id: number, appId: string): boolean {
    const w = this.wins.get(id), app = appById(appId); if (!w || !app) return false;
    if (w.app === appId) return true;
    if (app.single) { const ex = [...this.wins.values()].find((x) => x.id !== id && x.app === appId); if (ex) { this.focus(ex.id); return true; } }
    w.app = appId; w.title = app.title; w.arg = undefined; this.emit(); return true;
  }
  close(id: number) {
    const w = this.wins.get(id); if (!w) return;
    this.wins.delete(id); this.history = this.history.filter((x) => x !== id);
    this.onClose?.(w); this.emit();
  }
  focus(id: number) {
    const w = this.wins.get(id); if (!w) return;
    w.minimized = false; w.z = ++this.zc;
    this.history = [...this.history.filter((x) => x !== id), id]; this.emit();
  }
  minimize(id: number) { const w = this.wins.get(id); if (!w || w.minimized) return; w.minimized = true; this.emit(); }
  toggleMaximize(id: number) { const w = this.wins.get(id); if (!w) return; w.maximized = !w.maximized; this.focus(id); }
  taskbarClick(id: number) { const w = this.wins.get(id); if (!w) return; if (!w.minimized && this.focused === id) this.minimize(id); else this.focus(id); }
  setRect(id: number, r: Rect) { const w = this.wins.get(id); if (w) { w.rect = r; this.emit(); } }

  /** The single entry point for keybinds. Returns "ok" or an error message. */
  run(name: string, arg = ''): string {
    const f = this.focused;
    switch (name) {
      case 'exec': { const [id, ...more] = arg.trim().split(/\s+/); return this.open(id, more.join(' ') || undefined) !== null ? 'ok' : `unknown application '${id}'`; }
      case 'killactive': if (f === null) return 'no active window'; this.close(f); return 'ok';
      case 'fullscreen': if (f === null) return 'no active window'; this.toggleMaximize(f); return 'ok';
      case 'notifications': this.hooks.notifications?.(); return 'ok';
      case 'quicksettings': this.hooks.quicksettings?.(); return 'ok';
      case 'launcher': this.hooks.launcher?.(); return 'ok';
      case 'room': this.hooks.room?.(); return 'ok';
      default: return 'Invalid command';
    }
  }
  dispatch(name: string, arg = ''): boolean { return this.run(name, arg) === 'ok'; }
}
