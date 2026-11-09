/** The desktop's keyboard shortcuts. All use Alt. */
export interface Shortcut { code: string; shift?: boolean; keys: string; run: string; arg?: string; label: string }
const k = (code: string, key: string, run: string, arg: string | undefined, label: string, shift = false): Shortcut => ({ code, shift, keys: `Alt + ${shift ? 'Shift + ' : ''}${key}`, run, arg, label });
const app = (code: string, key: string, id: string, label: string, shift = false) => k(code, key, 'exec', id, `Open ${label}`, shift);
export const SHORTCUTS: Shortcut[] = [
  k('KeyD', 'D', 'launcher', undefined, 'Search apps'),
  app('Enter', 'Enter', 'terminal', 'Terminal'), app('KeyE', 'E', 'files', 'Files'), app('KeyH', 'H', 'keys', 'Shortcuts'),
  app('KeyW', 'W', 'wallpapers', 'Wallpapers'), app('KeyU', 'U', 'music', 'Spotify'),
  app('KeyA', 'A', 'about', 'About'), app('KeyB', 'B', 'projects', 'Projects'), app('KeyK', 'K', 'skills', 'Skills'),
  app('KeyX', 'X', 'experience', 'Experience'), app('KeyX', 'X', 'education', 'Education', true),
  app('KeyZ', 'Z', 'achievements', 'Achievements'), app('KeyM', 'M', 'contact', 'Contact'), app('KeyV', 'V', 'resume', 'Resume'),
  k('KeyQ', 'Q', 'killactive', undefined, 'Close window'), k('KeyF', 'F', 'fullscreen', undefined, 'Maximise or restore'),
  k('KeyN', 'N', 'notifications', undefined, 'Notifications'), k('KeyP', 'P', 'quicksettings', undefined, 'Quick settings'),
  k('KeyW', 'W', 'room', undefined, 'Back to the 3D room', true),
];
export const keysFor = (run: string, arg?: string) => SHORTCUTS.find((s) => s.run === run && s.arg === arg)?.keys;
