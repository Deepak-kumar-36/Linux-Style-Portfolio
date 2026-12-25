import { DEFAULT_WALLPAPER, loadCustomWallpapers } from './desktop/wallpaper';
import './styles/base.css';
import './styles/desktop.css';
import './styles/classic.css';
import './styles/apps.css';
import './styles/flat.css';
import './styles/theme.css';
import './styles/lock.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-600.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import './styles/tty.css';   // last: the desktop's identity
import { Compositor } from './desktop/compositor';
import { Shell } from './desktop/shell';
import { Fs, idbPersist } from './desktop/fs';
import { System } from './desktop/system';
import { installKeybinds } from './desktop/keybinds';
import { DESK_FILL, fullSize, isPhone, phoneSize, roomSize } from './desktop/sizing';

const room = roomSize(innerWidth, innerHeight, DESK_FILL);   // logical desktop size while it is shown on the laptop display (same height as the full-window desktop)

/* ---- the desktop (one instance for the whole session) ---- */
const phone = isPhone(innerWidth, innerHeight, matchMedia('(pointer: coarse)').matches);
if (phone) document.body.classList.add('phone');
const comp = new Compositor(); comp.phone = phone; comp.setSize(room.w, room.h);
const fs = new Fs(typeof indexedDB !== 'undefined' ? idbPersist() : null); void fs.init();
const sys = new System(comp, undefined, fs);
const shell = new Shell(comp, sys);
/** Centre the entered desktop in the window (it fills DESK_FILL of it). */
const place = (f: { w: number; h: number; scale: number }) => { shell.root.style.left = Math.round((innerWidth - f.w * f.scale) / 2) + 'px'; shell.root.style.top = Math.round((innerHeight - f.h * f.scale) / 2) + 'px'; };
void loadCustomWallpapers(new URL('wallpapers/', document.baseURI).href).then((def) => {
  // a wallpaper marked "default" is applied once per visitor; after that their own choice wins
  let first = true; try { first = localStorage.getItem('ws.defwall') !== def; if (def && first) localStorage.setItem('ws.defwall', def); } catch { /* storage blocked */ }
  const old = ['aubergine', 'mocha'].includes(sys.settings.wallpaper);   // earlier default themes, never picked by the visitor
  const next = def && first ? def : old ? DEFAULT_WALLPAPER : sys.settings.wallpaper;
  if (next !== sys.settings.wallpaper) sys.set('wallpaper', next); else sys.refresh();   // setting it again would undo a light/dark choice
});
comp.hooks.launcher = () => shell.toggleLauncher();
if (comp.wins.size === 0) comp.run('exec', 'me');   // greet visitors with the About window
document.body.prepend(shell.root);
const booted = () => document.getElementById('boot')?.remove();   // the loading screen in index.html
shell.root.style.width = room.w + 'px'; shell.root.style.height = room.h + 'px';

function startFlat(reason: string) {
  document.body.dataset.mode = 'flat'; shell.root.style.visibility = 'visible';
  const fit = () => { const f = phone ? phoneSize(innerWidth, innerHeight) : fullSize(innerWidth, innerHeight, DESK_FILL); shell.scale = f.scale; shell.root.style.width = f.w + 'px'; shell.root.style.height = f.h + 'px'; place(f); comp.setSize(f.w, f.h); shell.root.style.transform = f.scale === 1 ? 'none' : `scale(${f.scale})`; };
  fit(); addEventListener('resize', fit); shell.root.classList.add('on', 'live'); shell.lockScreen.lock();
  installKeybinds(sys, { active: () => true });
  (window as unknown as Record<string, unknown>).__ws = { comp, sys, get mode() { return 'flat'; } };
  booted();
  if (phone) return;   // the note would sit on top of the content
  const n = document.createElement('div'); n.style.cssText = 'position:fixed;z-index:9;right:12px;bottom:10px;color:#7b7f8c;font:12px ui-monospace,monospace'; n.textContent = reason; document.body.append(n);
}

/* The 3D room (and three.js) is downloaded only on screens that show it. */
const SMALL = '2D desktop: the 3D room is skipped on small screens.';
if (phone || innerWidth < 700) startFlat(SMALL);
else import('./scene/start')
  .then(({ startRoom }) => { const err = startRoom(shell, comp, sys); if (err === null) booted(); else startFlat('2D desktop: WebGL is unavailable' + (err ? ' (' + err + ')' : '') + '.'); })
  .catch(() => startFlat('2D desktop: the 3D room could not be loaded.'));
