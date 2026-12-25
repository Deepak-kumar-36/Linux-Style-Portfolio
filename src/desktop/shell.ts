import { Compositor, type Placed } from './compositor';
import { APPS, appById } from './apps';
import { type System } from './system';
import { WALLPAPERS, renderWallpaper } from './wallpaper';
import type { Notification } from './notify';
import { ContextMenu, buildDesktopIcons } from './classic';
import { openSection, SECTIONS } from './apps-me';
import { Dock } from './dock';
import { GLYPH, iconEl, setUi, ui } from './icons';
import { BUNDLED, photoUrl, loadPortfolio } from './portfolio';
import { LockScreen } from './lock';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

interface WinEl { app: string; root: HTMLElement; frame: HTMLElement; body: HTMLElement; visible: boolean; tab?: boolean; gsig?: string; cleanup?: () => void; tico: HTMLElement; ttl: HTMLElement; maxBtn: HTMLButtonElement; ticoApp: string; maxed?: boolean }
const DIRS = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const;
const MIN_W = 300, MIN_H = 180;     // smallest a classic window can be resized to

/** Renders the compositor into the DOM: panel, windows, launcher. One instance for the whole session. */
export class Shell {
  root = el('div', 'desk');
  /** CSS scale of the whole desktop (full-window view on a big screen). Pointer movement is divided by it. */
  scale = 1;
  private clock = el('span', 'clock');
  private layer = el('main', 'wins');
  private wall = el('div', 'wall');
  private toasts = el('div', 'toasts');
  private nhist = el('aside', 'nhist');
  private qs = el('div', 'qs');
  private qsBtn = el('button', 'pbtn qsbtn');
  private colorQuery = matchMedia('(prefers-color-scheme: light)');
  private qsWifi = el('span', 'qsi');
  private topbar = el('header', 'topbar');
  private actBtn = el('button', 'actbtn', 'apps');
  private tasks = el('div', 'tasks');
  private right = el('div', 'pright');
  private icons: ReturnType<typeof buildDesktopIcons>;
  private dock: Dock;
  private ctxMenu = new ContextMenu();
  private tsig = '';
  start!: Launcher;            // the launcher: both desktops search with the same box
  private nsig = '';
  private nOpen = false;
  private qsOpen = false;
  private styleSig = '';
  private wallSig = '';
  private wsMs = 200;
  private wels = new Map<number, WinEl>();
  onReturn?: () => void;
  launcher: Launcher;
  readonly lockScreen: LockScreen;

  constructor(public comp: Compositor, public sys: System) {
    this.root.setAttribute('aria-label', 'Desktop'); {
      const c = sys.fs ? this.links(sys) : [];
      this.icons = buildDesktopIcons(comp, [{ id: 'me', title: 'About Me', open: () => openSection(comp, 'about') }, { id: 'projects', title: 'Projects', open: () => openSection(comp, 'projects') }, { id: 'resume', title: 'Resume', open: () => openSection(comp, 'resume') }, { id: 'contact', title: 'Contact Me', open: () => openSection(comp, 'contact') }, ...c]);
    } this.dock = new Dock(comp, () => this.start.toggle());
    const back = el('button', 'pbtn room', 'Room'); back.title = 'Back to the room (Alt+Shift+W)'; back.onclick = () => this.onReturn?.();
    this.qsBtn.title = 'System menu'; this.qsBtn.setAttribute('aria-label', 'System menu'); this.qsBtn.onclick = () => this.toggleQs();
    { const lbl = el('span', 'qslabel', 'Settings'), ic = el('span', 'qsicons'); setUi(this.qsWifi, 'wifi'); const bat = el('span', 'qsi'); bat.append(ui('battery')); ic.append(this.qsWifi, bat, ui('power')); this.qsBtn.append(lbl, ic); }
    this.clock.append(el('b'), el('small'));
    const right = this.right; right.append(this.clock, this.qsBtn, back);
    this.root.classList.add('classic');
    // classic desktop: top bar (apps, open windows, centred clock, system tray), app menu, greeting, right-click menu
    this.actBtn.title = 'apps: search and open'; this.actBtn.setAttribute('aria-haspopup', 'dialog');
    this.actBtn.onclick = () => this.start.toggle(); this.tasks.setAttribute('aria-label', 'Open windows');
    this.topbar.append(this.actBtn, this.tasks, this.clock, right);
    const pf = BUNDLED.profile;
    this.launcher = new Launcher(() => [
      ...APPS.filter((a) => !a.hidden).map((a) => ({ icon: a.id, title: a.title, tag: a.category, words: a.keywords, run: () => { comp.run('exec', a.id); } })),
      ...SECTIONS.filter(([id]) => id !== 'about').map(([id, label]) => ({ icon: id, title: label, tag: 'section', words: id + ' portfolio', run: () => openSection(comp, id) })),
      ...this.links(sys).map((l) => ({ icon: l.id, title: l.title, tag: 'link', words: 'social profile', run: l.open })),
      { icon: 'me', title: 'Lock screen', tag: 'action', words: 'logout', run: () => this.lockScreen.lock() },
      { icon: 'wallpapers', title: 'Back to the 3D room', tag: 'action', words: 'laptop exit', run: () => this.onReturn?.() },
    ], (o) => { this.actBtn.classList.toggle('on', o); this.dock.setGridOpen(o); });
    this.start = this.launcher;
    this.nhist.hidden = true; this.nhist.setAttribute('aria-label', 'Notification history'); this.qs.hidden = true; this.qs.setAttribute('aria-label', 'Quick settings');
    this.live.setAttribute('role', 'status');
    this.root.append(this.live, this.wall, this.icons.root, this.layer, this.dock.root, this.topbar, this.toasts, this.nhist, this.qs, this.start.root, this.ctxMenu.root, this.launcher.root);
    this.lockScreen = new LockScreen(() => this.wall.style.backgroundImage, pf.name, pf.role, photoUrl(pf)); this.root.append(this.lockScreen.root);
    this.root.addEventListener('pointermove', (e) => {   // bars are hidden while a window fills the screen: touch the top or bottom edge to peek, move away to hide
      if (!this.root.classList.contains('bare')) return;
      const r = this.root.getBoundingClientRect(), x = (e.clientX - r.left) / (this.scale || 1), y = (e.clientY - r.top) / (this.scale || 1), peek = this.root.classList.contains('peek');
      if (!peek && (y < 5 || x < 5)) this.root.classList.add('peek');
      else if (peek && y > 46 && x > 76) this.root.classList.remove('peek');
    });
    this.lockScreen.onUnlock = () => this.tour();   // a layer on top of the desktop: seen on the laptop screen in the room and full-window after entering
    this.wall.addEventListener('contextmenu', (e) => this.desktopMenu(e));
    this.wall.addEventListener('pointerdown', () => this.icons.clear());
    comp.hooks.notifications = () => this.toggleHistory(); comp.hooks.quicksettings = () => this.toggleQs();
    this.colorQuery.addEventListener('change', () => this.paintTheme());   // the browser's light/dark setting changed while the desktop is open
    sys.subscribe(() => { this.render(); this.paintTheme(); }); sys.notify.subscribe(() => this.paintNotify()); this.paintTheme();
    addEventListener('pointerdown', (e) => { const t = e.target as Node; if (this.start.open && !this.start.root.contains(t) && !this.actBtn.contains(t) && !this.dock.grid.contains(t)) this.start.close(); if (this.ctxMenu.open && !this.ctxMenu.root.contains(t)) this.ctxMenu.hide(); if (this.qsOpen && !this.qs.contains(t) && !this.qsBtn.contains(t)) this.toggleQs(false); if (this.nOpen && !this.nhist.contains(t)) this.toggleHistory(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (this.start.open) this.start.close(); this.ctxMenu.hide(); if (this.qsOpen) this.toggleQs(false); if (this.nOpen) this.toggleHistory(false); } });

    comp.onClose = (w) => this.removeWin(w.id);
    // dragging fires many times per frame: draw at most once per frame
    let queued = false;
    comp.subscribe(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; this.render(); }); });
    const tick = () => { const d = new Date(); this.clock.children[0].textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); this.clock.children[1].textContent = d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }); }; tick(); setInterval(tick, 15000);
    this.layer.addEventListener('pointerdown', (e) => this.pointer(e));
    this.layer.addEventListener('contextmenu', (e) => { if (e.altKey) e.preventDefault(); });
    this.render();
  }

  /** Mount the window's app into its body. An app that throws never takes down the shell (error boundary). */
  private mountApp(w: WinEl, p: Placed) {
    w.cleanup?.(); w.cleanup = undefined; w.body.textContent = ''; w.app = p.win.app;
    try { w.cleanup = appById(p.win.app)?.mount(w.body, { windowId: p.win.id, arg: p.win.arg, focusWindow: () => this.comp.focus(p.win.id), close: () => this.comp.close(p.win.id), navigate: (a) => { this.comp.navigate(p.win.id, a); }, sys: this.sys }) as (() => void) | undefined; }
    catch (err) { w.body.textContent = ''; const m = el('div', 'app-pad'); m.append(el('h2', '', 'This app crashed'), el('p', 'dim', String(err))); w.body.append(m); }
  }
  private ensure(p: Placed): WinEl {
    let w = this.wels.get(p.win.id);
    if (w) { if (w.app !== p.win.app) this.mountApp(w, p); return w; }          // the window was navigated to another app
    const root = el('div', 'win'), frame = el('div', 'frame opening'), body = el('div', 'wbody'), id = p.win.id;
    const bar = el('div', 'titlebar'), tico = el('span', 'tico'), ttl = el('span', 'ttl'), ctl = el('div', 'wctl');
    const wc = (cls: string, label: string, glyph: SVGElement, fn: () => void) => { const b = el('button', 'wc ' + cls); b.type = 'button'; b.title = label; b.setAttribute('aria-label', label); b.append(glyph); b.onclick = (e) => { e.stopPropagation(); fn(); }; return b; };
    const maxBtn = wc('wmax', 'Maximize', GLYPH.max(), () => this.comp.toggleMaximize(id));
    ctl.append(wc('wmin', 'Minimize', GLYPH.min(), () => this.comp.minimize(id)), maxBtn, wc('wclose', 'Close', GLYPH.close(), () => this.comp.close(id)));
    bar.append(tico, ttl, ctl);
    bar.addEventListener('pointerdown', (e) => this.dragTitle(e, id));
    bar.addEventListener('dblclick', (e) => { if (!(e.target as HTMLElement).closest('.wctl') && !this.comp.compact) this.comp.toggleMaximize(id); });
    frame.append(bar, body); root.append(frame); root.dataset.id = String(id);
    for (const dir of DIRS) { const h = el('div', 'rz rz-' + dir); h.addEventListener('pointerdown', (e) => this.resizeWin(e, id, dir)); root.append(h); }
    this.layer.append(root);
    w = { app: p.win.app, root, frame, body, visible: p.visible, tico, ttl, maxBtn, ticoApp: '' }; this.wels.set(id, w); this.mountApp(w, p);
    root.style.transform = `translate(${p.rect.x}px,${p.rect.y}px)`; root.style.width = p.rect.w + 'px'; root.style.height = p.rect.h + 'px';
    requestAnimationFrame(() => requestAnimationFrame(() => frame.classList.remove('opening')));
    return w;
  }
  private removeWin(id: number) {
    const w = this.wels.get(id); if (!w) return;
    this.wels.delete(id); w.cleanup?.(); w.frame.classList.add('closing'); setTimeout(() => w.root.remove(), 220);
  }

  render() {
    this.applyStyle();
    const c = this.comp, placed = c.place();
    this.root.classList.toggle('compact', c.compact);
    this.root.classList.toggle('bare', c.immersive); if (!c.immersive) this.root.classList.remove('peek');   // a full-screen window hides the bars; the screen edges bring them back
    placed.forEach((p) => {
      const w = this.ensure(p), r = p.rect;
      w.root.style.transform = `translate(${r.x}px,${r.y}px)`; w.root.style.width = r.w + 'px'; w.root.style.height = r.h + 'px'; w.root.style.zIndex = String(p.z);
      w.frame.classList.toggle('focus', p.visible && p.win.id === c.focused);
      const maxed = p.win.maximized || c.compact;
      w.frame.classList.toggle('fs', maxed); w.root.classList.toggle('max', maxed);
      if (w.ttl.textContent !== p.win.title) { w.ttl.textContent = p.win.title; w.root.setAttribute('role', 'group'); w.root.setAttribute('aria-label', `${p.win.title} window`); }
      if (w.ticoApp !== p.win.app) { w.ticoApp = p.win.app; w.tico.textContent = ''; w.tico.append(iconEl(p.win.app, 20)); }
      if (w.maxed !== maxed) { w.maxed = maxed; w.maxBtn.textContent = ''; w.maxBtn.append(maxed ? GLYPH.restore() : GLYPH.max()); const l = maxed ? 'Restore' : 'Maximize'; w.maxBtn.title = l; w.maxBtn.setAttribute('aria-label', l); }
      if (p.visible !== w.visible) {
        w.visible = p.visible;
        if (p.visible) {
          w.root.classList.remove('hidden'); w.frame.style.transition = 'none'; w.frame.style.transform = 'translateY(30px) scale(.92)'; w.frame.style.opacity = '0';
          void w.frame.offsetWidth; w.frame.style.transition = ''; w.frame.style.transitionDuration = this.wsMs + 'ms'; w.frame.style.transform = ''; w.frame.style.opacity = '';
          setTimeout(() => { w.frame.style.transitionDuration = ''; }, this.wsMs + 20);
        } else {
          w.frame.style.transitionDuration = this.wsMs + 'ms'; w.frame.style.transform = 'translateY(30px) scale(.92)'; w.frame.style.opacity = '0';
          setTimeout(() => { if (!w.visible) { w.root.classList.add('hidden'); w.frame.style.transform = ''; w.frame.style.opacity = ''; } w.frame.style.transitionDuration = ''; }, this.wsMs + 20);
        }
      } else if (!p.visible) w.root.classList.add('hidden');
    });
    this.paintNotify(); this.paintTasks(); this.dock.paint();
    this.qsWifi.classList.toggle('off', !this.sys.settings.wifi);
  }


  /** Paint the wallpaper, its accent colour and the brightness. */
  private applyStyle() {
    const set = this.sys.settings;
    let r: ReturnType<typeof renderWallpaper> | undefined; try { r = renderWallpaper(set.wallpaper); } catch { /* no canvas: keep the flat background */ }
    // compare the picture, not its id: the same id shows a new picture once wallpapers.json has loaded
    const sig = `${r?.url}|${set.wallpaper}|${set.brightness}`;
    if (sig === this.styleSig) return;
    this.styleSig = sig; const st = this.root.style, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    st.filter = set.brightness < 100 ? `brightness(${set.brightness / 100})` : '';
    const wall = r?.url ?? '';
    if (wall === this.wallSig) return;   // the brightness slider must not reload the picture
    this.wallSig = wall;
    const accent = r?.accent ?? '#1793d1'; if (r) this.wall.style.backgroundImage = `url("${r.url}")`;
    this.lockScreen?.refresh();
    for (const [k, v] of [['--bw', '1px'], ['--r', '6px'], ['--accent', accent], ['--col-active', accent], ['--col-inactive', 'rgba(38,41,50,1)'], ['--dur', reduced ? '0ms' : '240ms'], ['--ease', 'cubic-bezier(0.2,0.8,0.2,1)']]) st.setProperty(k, v);
    this.wsMs = reduced ? 0 : 200;
  }
  // ---- classic desktop -------------------------------------------------------------------------------------
  /** Taskbar buttons, one per window. */
  private paintTasks() {
    const c = this.comp, wins = [...c.wins.values()].sort((a, b) => a.id - b.id), fid = c.focused;
    const sig = wins.map((w) => w.id + w.title + (w.minimized ? 'm' : '') + (w.id === fid ? 'f' : '')).join('|');
    if (sig === this.tsig) return; this.tsig = sig; this.tasks.textContent = '';
    wins.forEach((w) => {
      const b = el('button', 'task' + (w.id === fid ? ' on' : '') + (w.minimized ? ' min' : '')); b.type = 'button'; b.title = w.title;
      b.setAttribute('aria-pressed', String(w.id === fid)); b.append(iconEl(w.app, 22), el('span', '', w.title)); b.onclick = () => c.taskbarClick(w.id); this.tasks.append(b);
    });
  }
  private announced = 0;
  private live = el('div', 'sr-only');   // toasts are redrawn as a group, so new ones are read out from here
  private toured = false;
  /** One welcome notification with the basics, the first time the desktop is opened (it also stays in the notification history). */
  private tour() {
    if (this.toured) return; this.toured = true;
    window.setTimeout(() => this.sys.notify.push({ app: 'Welcome', title: 'Welcome: a quick tour', ttl: 16000,
      body: this.comp.phone ? 'Everything about me is in About Me. Tap apps (top left) to open more.' : 'Everything about me is in the About Me window. Click apps (top left) to search, or use the dock.' }), 500);
  }
  /** The launcher hook: the apps menu on the classic desktop, the Rofi-style launcher on the tiling one. */
  /** External profile links from the portfolio data; only https ones are offered. */
  private links(sys: System) {
    let ct = BUNDLED.profile.contact; try { ct = loadPortfolio(sys.fs).profile.contact; } catch { /* bundled */ }
    return ([['github', 'GitHub', ct.github], ['linkedin', 'LinkedIn', ct.linkedin]] as const).filter(([, , u]) => u?.startsWith('https://')).map(([id, title, u]) => ({ id: id as string, title: title as string, open: () => { window.open(u, '_blank', 'noopener'); } }));
  }
  toggleLauncher() { this.launcher.toggle(); }
  /** Close every popup (used when leaving the desktop). */
  closeMenus() { this.launcher.close(); this.start.close(); this.ctxMenu.hide(); }
  private desktopMenu(e: MouseEvent) {
    e.preventDefault(); this.start.close();
    const r = this.root.getBoundingClientRect(), c = this.comp, area = c.area;
    const items: [string, () => void][] = [['Show Applications', () => this.start.show()], ['Open Terminal', () => c.run('exec', 'terminal')], ['Open Files', () => c.run('exec', 'files')], ['Change wallpaper…', () => c.run('exec', 'wallpapers')], ['Quick settings', () => this.toggleQs(true)], ['Lock screen', () => this.lockScreen.lock()]];
    if (document.body.dataset.mode !== 'flat') items.push(['Back to the 3D room', () => this.onReturn?.()]);
    this.ctxMenu.show((e.clientX - r.left) / this.scale, (e.clientY - r.top) / this.scale, { w: area.x + area.w, h: area.y + area.h }, items);
  }
  /** Drag a classic window by its title bar. A maximised window comes loose under the pointer. */
  private dragTitle(e: PointerEvent, id: number) {
    const c = this.comp, w = c.wins.get(id); if (e.button !== 0 || (e.target as HTMLElement).closest('.wctl') || c.compact || !w) return;
    c.focus(id); e.preventDefault();
    const root = this.wels.get(id)?.root, sx = e.clientX, sy = e.clientY; let start: { x: number; y: number; w: number; h: number } | null = w.rect ? { ...w.rect } : null, moved = false;
    const move = (m: PointerEvent) => {
      const dx = (m.clientX - sx) / this.scale, dy = (m.clientY - sy) / this.scale;
      if (!moved) {
        if (Math.abs(dx) + Math.abs(dy) < 4) return; moved = true; root?.classList.add('dragging');
        if (w.maximized && w.rect) { const a = c.area, fx = (sx / this.scale - a.x) / a.w; c.toggleMaximize(id); start = { ...w.rect, x: sx / this.scale - w.rect.w * fx, y: a.y }; }
      }
      if (start) c.setRect(id, { ...start, x: start.x + dx, y: Math.max(c.area.y, start.y + dy) });
    };
    const up = () => { root?.classList.remove('dragging'); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  /** Resize a classic window from an edge or corner handle. */
  private resizeWin(e: PointerEvent, id: number, dir: (typeof DIRS)[number]) {
    const c = this.comp, w = c.wins.get(id); if (e.button !== 0 || !w?.rect || w.maximized || c.compact) return;
    c.focus(id); e.preventDefault(); e.stopPropagation();
    const root = this.wels.get(id)?.root, s = { ...w.rect }, sx = e.clientX, sy = e.clientY, a = c.area; root?.classList.add('dragging');
    const move = (m: PointerEvent) => {
      const dx = (m.clientX - sx) / this.scale, dy = (m.clientY - sy) / this.scale; let { x, y, w: nw, h: nh } = s;
      if (dir.includes('e')) nw = Math.min(Math.max(MIN_W, s.w + dx), a.x + a.w - s.x);
      if (dir.includes('s')) nh = Math.min(Math.max(MIN_H, s.h + dy), a.y + a.h - s.y);
      if (dir.includes('w')) { nw = Math.min(Math.max(MIN_W, s.w - dx), s.x + s.w - a.x); x = s.x + s.w - nw; }
      if (dir.includes('n')) { nh = Math.min(Math.max(MIN_H, s.h - dy), s.y + s.h - a.y); y = s.y + s.h - nh; }
      c.setRect(id, { x, y, w: nw, h: nh });
    };
    const up = () => { root?.classList.remove('dragging'); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }


  /** The theme in use: the visitor's choice, or the browser's colour scheme when it is on auto. */
  get theme(): 'light' | 'dark' { const t = this.sys.settings.theme; return t === 'auto' ? (this.colorQuery.matches ? 'light' : 'dark') : t; }
  private paintTheme() {
    const t = this.theme; this.root.dataset.theme = t;
  }
  // ---- notifications -------------------------------------------------------------------------------------
  private toggleHistory(open = !this.nOpen) {
    this.nOpen = open; if (open) this.toggleQs(false);
    if (open) this.sys.notify.markAllRead(); this.paintNotify();
  }
  private paintNotify() {
    const n = this.sys.notify, unread = n.unread;
    const sig = this.nOpen + '|' + unread + '|' + n.items.map((x) => x.id + (x.toast ? 't' : '')).join(',');
    if (sig === this.nsig) return; this.nsig = sig;
    this.toasts.textContent = '';
    const latest = n.toasts[n.toasts.length - 1]; if (latest && latest.id > this.announced) { this.announced = latest.id; this.live.textContent = `${latest.title}. ${latest.body}`; }
    n.toasts.slice(-4).forEach((x) => {
      const t = el('button', 'toast ' + x.urgency); t.append(el('b', '', x.title), el('span', 'dim', x.body)); t.title = `${x.app} · click to dismiss`;
      t.onclick = () => n.dismissToast(x.id); this.toasts.append(t);
    });
    this.nhist.hidden = !this.nOpen; if (!this.nOpen) return;
    this.nhist.textContent = '';
    const head = el('div', 'nhead'), clear = el('button', 'pbtn', 'Clear'); clear.onclick = () => n.clear();
    head.append(el('b', '', 'Notifications'), clear); this.nhist.append(head);
    if (!n.items.length) this.nhist.append(el('p', 'dim nempty', 'Nothing here.'));
    [...n.items].reverse().forEach((x: Notification) => {
      const row = el('div', 'nitem ' + x.urgency), when = new Date(x.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      row.append(el('div', 'dim', `${x.app} · ${when}`), el('b', '', x.title)); if (x.body) row.append(el('div', '', x.body)); this.nhist.append(row);
    });
  }

  // ---- quick settings ------------------------------------------------------------------------------------
  private toggleQs(open = !this.qsOpen) {
    this.qsOpen = open; if (open) this.toggleHistory(false);
    const inside = this.qs.contains(document.activeElement);
    this.qs.hidden = !open; this.qsBtn.setAttribute('aria-expanded', String(open));
    if (open) { this.buildQs(); this.qs.querySelector('button')?.focus({ preventScroll: true }); } else if (inside) this.qsBtn.focus({ preventScroll: true });
  }
  private buildQs() {
    const sys = this.sys, st = sys.settings, held = this.qs.contains(document.activeElement) ? document.activeElement!.getAttribute('aria-label') : null;
    this.qs.textContent = '';
    const btn = (cls: string, label: string, fn: () => void, ...kids: (Node | string)[]) => { const b = el('button', cls); b.type = 'button'; b.title = label; b.setAttribute('aria-label', label); b.append(...kids); b.onclick = fn; return b; };
    const section = (title: string, ...kids: Node[]) => { const d = el('div', 'qsec'); d.append(el('span', 'qhead', title), ...kids); this.qs.append(d); };

    const tile = (name: string, on: boolean, set: (v: boolean) => void, glyph: 'wifi' | 'bluetooth') => {
      const text = el('span', 'qtext'); text.append(el('b', '', name), el('small', '', on ? 'On' : 'Off'));
      const b = btn('qtile' + (on ? ' on' : ''), name, () => { set(!on); this.buildQs(); }, ui(glyph), text); b.setAttribute('aria-pressed', String(on)); return b;
    };
    const tiles = el('div', 'qtiles'); tiles.append(tile('Wi-Fi', st.wifi, (v) => sys.set('wifi', v), 'wifi'), tile('Bluetooth', st.bluetooth, (v) => sys.set('bluetooth', v), 'bluetooth')); this.qs.append(tiles);

    const slider = (name: string, key: 'brightness' | 'volume', min: number) => {
      const r = el('input'); r.type = 'range'; r.min = String(min); r.max = '100'; r.value = String(st[key]); r.setAttribute('aria-label', name); r.oninput = () => sys.set(key, +r.value); section(name, r);
    };
    slider('Volume', 'volume', 0); slider('Brightness', 'brightness', 30);

    const seg = el('div', 'qseg'); ([['light', 'Light'], ['dark', 'Dark'], ['auto', 'Auto']] as const).forEach(([v, l]) => { const b = btn('qtog' + (st.theme === v ? ' on' : ''), v === 'auto' ? 'Follow the browser setting' : `${l} mode`, () => { sys.set('theme', v); this.buildQs(); }, l); b.setAttribute('aria-pressed', String(st.theme === v)); seg.append(b); });
    section('Appearance', seg);

    const sw = el('div', 'qsws'); WALLPAPERS.forEach((wp) => { let a = '#888'; try { a = wp.accent ?? renderWallpaper(wp.id, 96, 54).accent; } catch { /* no canvas */ } const b = btn('qsw' + (st.wallpaper === wp.id ? ' on' : ''), `Wallpaper ${wp.name}`, () => { sys.set('wallpaper', wp.id); this.buildQs(); }); b.style.background = a; sw.append(b); });
    const more = btn('qlink', 'All wallpapers', () => { this.toggleQs(false); this.comp.run('exec', 'wallpapers'); }, 'All wallpapers');
    section('Wallpaper', sw);
    const foot = el('div', 'qfoot');
    foot.append(more, btn('qicon', 'Lock screen', () => { this.toggleQs(false); this.lockScreen.lock(); }, ui('lock')), btn('qicon', 'Restart', () => location.reload(), ui('power')));
    this.qs.append(foot);
    if (held) Array.from(this.qs.querySelectorAll<HTMLElement>('[aria-label]')).find((e) => e.getAttribute('aria-label') === held)?.focus({ preventScroll: true });   // rebuilding keeps your place
  }


  /** `bindm` lines (default Alt+drag / Alt+right-drag) move and resize floating windows; any press focuses. */
  private pointer(e: PointerEvent) {
    const t = (e.target as HTMLElement).closest('.win') as HTMLElement | null; if (!t) return;
    const id = +t.dataset.id!, w = this.comp.wins.get(id); if (!w) return;
    this.comp.focus(id);
    
    if (!e.altKey || (e.button !== 0 && e.button !== 2) || w.maximized) return;
    e.preventDefault();
    const start = { ...w.rect }, sx = e.clientX, sy = e.clientY, resize = e.button === 2, root = t;
    root.classList.add('dragging');
    const move = (m: PointerEvent) => {
      const dx = (m.clientX - sx) / this.scale, dy = (m.clientY - sy) / this.scale;
      this.comp.setRect(id, resize ? { ...start, w: Math.max(240, start.w + dx), h: Math.max(160, start.h + dy) } : { ...start, x: start.x + dx, y: start.y + dy });
    };
    const up = () => { root.classList.remove('dragging'); removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  }
}

/** Rofi-style launcher generated from the app registry. */
export interface Entry { icon: string; title: string; tag: string; words: string; run: () => void }
/** Rofi-style search: one box for apps, portfolio sections, links and actions. Type, arrows (or Tab), Enter. */
export class Launcher {
  root = el('div', 'launcher'); private input = el('input'); private list = el('ul'); private count = el('small', 'lcount'); private sel = 0; private items: Entry[] = [];
  open = false;
  constructor(private entries: () => Entry[], private onToggle: (open: boolean) => void) {
    this.root.hidden = true; this.root.setAttribute('role', 'dialog'); this.root.setAttribute('aria-label', 'Search');
    this.input.placeholder = 'type to search…'; this.input.setAttribute('aria-label', 'Search apps, sections and actions'); this.input.spellcheck = false;
    this.list.id = 'run-list'; this.list.setAttribute('role', 'listbox'); this.input.setAttribute('role', 'combobox'); this.input.setAttribute('aria-controls', 'run-list'); this.input.setAttribute('aria-expanded', 'true');
    const head = el('div', 'lhead'); head.append(el('span', 'lprompt', 'run'), this.input, this.count);
    const box = el('div', 'lbox'); box.append(head, this.list, el('div', 'lfoot', '↑↓ select   ↵ open   esc close')); this.root.append(box);
    this.root.addEventListener('pointerdown', (e) => { if (e.target === this.root) this.close(); });
    this.input.addEventListener('input', () => { this.sel = 0; this.paint(); });
    this.input.addEventListener('keydown', (e) => {
      const n = this.items.length, down = e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey), up = e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey);
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.close(); }
      else if (down || up) { e.preventDefault(); if (n) { this.sel = (this.sel + (down ? 1 : n - 1)) % n; this.paint(); } }
      else if (e.key === 'Enter') { e.preventDefault(); this.run(this.items[this.sel]); }
    });
  }
  toggle() { this.open ? this.close() : this.show(); }
  show() { this.open = true; this.root.hidden = false; this.input.value = ''; this.sel = 0; this.paint(); this.onToggle(true); setTimeout(() => this.input.focus(), 0); }
  close() { if (!this.open) return; this.open = false; this.root.hidden = true; this.input.blur(); this.onToggle(false); }
  private run(e?: Entry) { if (!e) return; this.close(); e.run(); }
  private paint() {
    const words = this.input.value.trim().toLowerCase().split(/\s+/), all = this.entries();
    this.items = all.filter((a) => words.every((w) => `${a.title} ${a.tag} ${a.words}`.toLowerCase().includes(w)))
      .sort((a, b) => (words[0] ? Number(b.title.toLowerCase().startsWith(words[0])) - Number(a.title.toLowerCase().startsWith(words[0])) : 0));
    this.count.textContent = `${this.items.length}/${all.length}`; this.list.textContent = '';
    if (!this.items.length) { this.input.removeAttribute('aria-activedescendant'); this.list.append(el('li', 'none', 'no matches')); return; }
    this.items.forEach((a, i) => {
      const li = el('li', i === this.sel ? 'sel' : ''); li.id = 'run-' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', String(i === this.sel)); li.append(iconEl(a.icon, 22), el('span', '', a.title), el('small', '', a.tag));
      li.onclick = () => this.run(a); li.onmousemove = () => { if (this.sel === i) return; this.list.children[this.sel]?.classList.remove('sel'); this.list.children[this.sel]?.setAttribute('aria-selected', 'false'); this.sel = i; li.classList.add('sel'); li.setAttribute('aria-selected', 'true'); this.input.setAttribute('aria-activedescendant', li.id); }; this.list.append(li);
    });
    this.input.setAttribute('aria-activedescendant', 'run-' + this.sel);
    this.list.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
  }
}
