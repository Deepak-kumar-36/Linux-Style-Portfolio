import { SHORTCUTS } from './shortcuts';
import type { System } from './system';

/** Alt shortcuts work whatever app has focus. */
export function installKeybinds(sys: System, opts: { active: () => boolean }) {
  addEventListener('keydown', (e) => {
    if (!opts.active() || !e.altKey || e.ctrlKey || e.metaKey) return;
    const s = SHORTCUTS.find((x) => x.code === e.code && !!x.shift === e.shiftKey);
    if (!s) return;
    e.preventDefault();
    sys.comp.run(s.run, s.arg);
  });
}
