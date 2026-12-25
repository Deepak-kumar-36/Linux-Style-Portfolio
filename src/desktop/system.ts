import { wallpaperById } from './wallpaper';
import { DEFAULT_WALLPAPER } from './wallpaper';
import type { Compositor } from './compositor';
import { Notifier } from './notify';
import { Fs, HOME } from './fs';

/** User settings (quick settings). `wifi` and `bluetooth` are simulated; */
/** `theme`: 'auto' follows the browser's light/dark setting; 'light' and 'dark' are the visitor's own choice (the toggle in the top bar). */
export type Theme = 'auto' | 'light' | 'dark';
export interface Settings { brightness: number; volume: number; wallpaper: string; wifi: boolean; bluetooth: boolean; theme: Theme }
export const DEFAULT_SETTINGS: Settings = { brightness: 100, volume: 70, wallpaper: DEFAULT_WALLPAPER, wifi: true, bluetooth: false, theme: 'dark' };
const SKEY = 'workstation.settings';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const browserStore = (): Store | null => { try { return localStorage; } catch { return null; } };

/** Settings, notifications and files for the desktop. */
export class System {
  private subs = new Set<() => void>();
  notify = new Notifier();
  settings: Settings = { ...DEFAULT_SETTINGS };

  constructor(public comp: Compositor, private store: Store | null = browserStore(), public fs: Fs = new Fs()) {
    // drop the config folder that earlier versions saved, including after persisted files are restored
    const tidy = () => { try { fs.rm(HOME + '/.config/hypr', true); } catch { /* not there */ } };
    tidy(); fs.on((p) => { if (p === '/') tidy(); });
    try { const raw = store?.getItem(SKEY); if (raw) this.settings = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }; } catch { /* ignore */ }
    if (!['auto', 'light', 'dark'].includes(this.settings.theme)) this.settings.theme = DEFAULT_SETTINGS.theme;   // a damaged saved value follows the browser
  }
  subscribe(fn: () => void) { this.subs.add(fn); return () => this.subs.delete(fn); }
  /** Repaint without changing anything (the wallpaper pictures have arrived). */
  refresh() { this.subs.forEach((f) => f()); }
  /** Change a setting (persisted) and notify subscribers. */
  set<K extends keyof Settings>(k: K, v: Settings[K]) { this.settings[k] = v; if (k === 'wallpaper') this.settings.theme = wallpaperById(v as string).theme ?? 'dark'; try { this.store?.setItem(SKEY, JSON.stringify(this.settings)); } catch { /* ignore */ } this.subs.forEach((f) => f()); }
}
