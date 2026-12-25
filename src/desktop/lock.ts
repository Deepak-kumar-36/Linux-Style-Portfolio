/** Lock screen. One plain screen: the wallpaper, the clock and date, the avatar and name, and "Press any key to start".
 *  Any key, a click or a tap logs in; there is no password. It is a layer inside the desktop, so it shows on the laptop display in the 3D room
 *  (where it is only a picture) and, once you enter, full-window. It is kept free of blur, scaling and repeating restyles because those flicker
 *  on a surface tilted in 3D: the wallpaper is set once when the screen locks and the clock text only changes when the minute does. */
import { ui } from './icons';
import { avatarInto } from './portfolio';

const el = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const MODS = ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'AltGraph', 'OS'];

export class LockScreen {
  readonly root = el('div', 'lock');
  /** Called once the screen has been unlocked (the shell uses it to show the welcome notification). */
  onUnlock?: () => void;
  /** Called whenever the lock is raised, dropped or unlocked (the 3D room uses it to swap the display between the painted lock screen and the desktop). */
  onChange?: () => void;
  private time = el('div', 'lktime'); private date = el('div', 'lkdate');
  private timer = 0; private on = false; private shown = '';

  /** Keys and clicks only count while the desktop is the page (entered); in the room the lock is just a picture on the display. */
  private get live() { return !!this.root.closest('.desk.live'); }
  private readonly key = (e: KeyboardEvent) => {
    if (!this.live) return;
    e.stopPropagation();                                           // the desktop never sees the key that wakes it
    if (MODS.includes(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;   // a lone modifier or a browser shortcut does not count
    e.preventDefault(); this.unlock();
  };

  /** `wallpaper` returns the current wallpaper's CSS `background-image` value. */
  constructor(private wallpaper: () => string, name: string, _role: string, photo = '') {
    this.root.setAttribute('role', 'dialog'); this.root.setAttribute('aria-label', 'Lock screen. Press any key to start.'); this.root.tabIndex = -1;
    const bg = el('div', 'lkbg'), tray = el('div', 'lktray'); tray.setAttribute('aria-hidden', 'true');
    for (const n of ['wifi', 'volume', 'battery']) tray.append(ui(n, 16));
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
    const av = el('div', 'lkavatar'); avatarInto(av, initials, photo); av.setAttribute('aria-hidden', 'true');
    const hint = el('p', 'lkhint'); const a = el('span', 'lklive', matchMedia('(pointer: coarse)').matches ? 'Tap to start' : 'Press any key to start'), b = el('span', 'lkroom', 'Click the screen to start'); hint.append(a, b);
    this.root.append(bg, tray, this.time, this.date, av, el('h2', 'lkname', name), hint);
    this.root.addEventListener('pointerdown', () => { if (this.live) this.unlock(); });
    this.root.hidden = true;
  }
  get locked() { return this.on; }
  wallpaperCss() { return this.wallpaper(); }

  /** While locked, the desktop underneath is out of reach of the keyboard and screen readers. */
  private cover(on: boolean) { for (const e of Array.from(this.root.parentElement?.children ?? [])) if (e !== this.root) (e as HTMLElement).inert = on; }

  /** Update the clock text, and only touch the page when the minute has changed. */
  private tick = () => {
    const d = new Date(), hm = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), day = d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
    if (hm + day === this.shown) return; this.shown = hm + day;
    this.time.textContent = hm.replace(/\s?[AaPp]\.?[Mm]\.?$/, ''); this.date.textContent = day;
  };

  lock() {
    if (this.on) return; this.on = true; this.shown = '';
    this.root.classList.remove('up'); this.tick();
    this.root.style.setProperty('--lkwall', this.wallpaper() || 'none');   // once per lock, not on a timer
    this.root.hidden = false; this.cover(true);
    this.timer = window.setInterval(this.tick, 5000);
    addEventListener('keydown', this.key, true);
    window.setTimeout(() => { if (this.live) this.root.focus({ preventScroll: true }); }, 50);
    this.onChange?.();
  }
  /** The wallpaper can finish loading after the screen has locked: paint it again. */
  refresh() {
    if (!this.on) return;
    this.root.style.setProperty('--lkwall', this.wallpaper() || 'none'); this.onChange?.();
  }
  /** Drop the lock at once, without the fade (used when the laptop is switched off). */
  dismiss() {
    if (!this.on) return; this.on = false; clearInterval(this.timer); removeEventListener('keydown', this.key, true); this.cover(false); this.root.hidden = true; this.root.classList.remove('up'); this.onChange?.();
  }
  unlock() {
    if (!this.on) return; this.on = false;
    clearInterval(this.timer); removeEventListener('keydown', this.key, true);
    this.root.classList.add('up'); this.cover(false);
    window.setTimeout(() => { if (!this.on) this.root.hidden = true; }, 220);
    this.onUnlock?.(); this.onChange?.();
  }
}
